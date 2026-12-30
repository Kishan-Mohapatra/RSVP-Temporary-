import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "../../../../lib/server/supabase";
import {
  PUBLIC_CAPACITY,
  haldiFor,
  isTestNumber,
  nameKey,
} from "../../../../lib/server/public";
import {
  NO_STORE,
  clientKey,
  fail,
  rateLimited,
  sameOrigin,
} from "../../../../lib/server/guard";
import { normalisePhone } from "../../../../lib/validation/rsvp";

export const dynamic = "force-dynamic";

const answer = z
  .object({
    attending: z.boolean(),
    count: z.number().int().min(0).max(PUBLIC_CAPACITY),
  })
  .strict();

const payload = z
  .object({
    name: z.string().trim().min(1).max(60),
    surname: z.string().trim().min(1).max(60),
    relationship: z.string().trim().min(1).max(60),
    whatsapp: z.string().trim().max(32).nullable(),
    calendarEmail: z.string().trim().max(254).nullable(),
    calendarOptIn: z.boolean(),
    wedding: answer,
    haldi: answer.nullable(),
    stay: z.enum(["family", "hotel", "undecided"]).nullable(),
    arrivalDate: z.string().date().nullable(),
    departureDate: z.string().date().nullable(),
  })
  .strict();

// Guests on one mobile carrier often share a single address, so this is a
// brake on scripted abuse rather than a per-person quota.
const LIMIT = 30;

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail(403, "bad_origin", "Request blocked.");
  if (rateLimited("rsvp:" + clientKey(request), LIMIT))
    return fail(
      429,
      "rate_limited",
      "Too many attempts. Wait a minute and try again.",
    );

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "bad_request", "Could not read the response.");
  }
  const parsed = payload.safeParse(body);
  if (!parsed.success)
    return fail(
      400,
      "invalid_payload",
      "Some details need a change.",
      parsed.error.issues.map((i) => ({
        field: String(i.path[0] ?? "form"),
        message: i.message,
      })),
    );
  const data = parsed.data;

  const attending = data.wedding.attending || Boolean(data.haldi?.attending);
  let phone: string | null = null;
  if (data.whatsapp) {
    phone = normalisePhone(data.whatsapp);
    if (!phone)
      return fail(400, "invalid_payload", "Check the WhatsApp number.", [
        { field: "whatsapp", message: "Enter a valid number." },
      ]);
  }
  if (attending && !phone)
    return fail(400, "contact_required", "A WhatsApp number is needed.", [
      { field: "whatsapp", message: "Enter a valid number." },
    ]);
  if (data.wedding.attending && data.wedding.count < 1)
    return fail(400, "count_out_of_range", "Choose how many are coming.");
  if (
    data.arrivalDate &&
    data.departureDate &&
    data.departureDate < data.arrivalDate
  )
    return fail(400, "invalid_payload", "Check the travel dates.", [
      { field: "departureDate", message: "Depart on or after arrival." },
    ]);

  // The client is never believed about the Haldi. Eligibility is looked up
  // again here, so a crafted request cannot record an answer for a celebration
  // the guest was never invited to.
  const invited = Boolean(await haldiFor(data.name, data.relationship));
  if (data.haldi && !invited)
    return fail(
      403,
      "event_not_permitted",
      "That celebration is not part of your invitation.",
    );
  if (data.haldi?.attending && data.haldi.count < 1)
    return fail(400, "count_out_of_range", "Choose how many are coming.");

  const row = {
    name: data.name,
    surname: data.surname,
    name_key: nameKey(data.name + " " + data.surname),
    relationship: data.relationship,
    whatsapp_e164: phone,
    attending,
    wedding_count: data.wedding.attending ? data.wedding.count : 0,
    haldi_invited: invited,
    haldi_attending: data.haldi ? data.haldi.attending : null,
    haldi_count: data.haldi?.attending ? data.haldi.count : 0,
    calendar_email: data.calendarEmail || null,
    calendar_opt_in: Boolean(data.calendarEmail && data.calendarOptIn),
    stay: data.wedding.attending ? data.stay : null,
    arrival_date: data.wedding.attending ? data.arrivalDate : null,
    departure_date: data.wedding.attending ? data.departureDate : null,
    is_test: await isTestNumber(phone),
    updated_at: new Date().toISOString(),
  };

  // A number and a name together identify the guest, so answering again
  // corrects that person's earlier answer. Two people may share one number:
  // each keeps an entry, and the number groups them as a household. A decline
  // carries no number and is simply recorded.
  const { error } = phone
    ? await db()
        .from("public_rsvps")
        .upsert(row, { onConflict: "whatsapp_e164,name_key" })
    : await db().from("public_rsvps").insert(row);

  if (error) return fail(500, "save_failed", "We couldn’t save that.");
  return NextResponse.json({ saved: true }, { headers: NO_STORE });
}
