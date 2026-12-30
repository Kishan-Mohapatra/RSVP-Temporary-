import { NextResponse } from "next/server";
import { currentInvitationId } from "../../../lib/server/guest";
import { db } from "../../../lib/server/supabase";
import { fingerprint } from "../../../lib/server/tokens";
import {
  checkPayload,
  normalisePhone,
  rsvpPayload,
} from "../../../lib/validation/rsvp";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };

// shortcut: per-instance counter, so a serverless fan-out multiplies the
// allowance. Move to a database or edge counter if abuse ever shows up.
const attempts = new Map<string, number[]>();
const WINDOW = 60_000;
const LIMIT = 12;

function rateLimited(key: string) {
  const now = Date.now();
  const recent = (attempts.get(key) ?? []).filter((t) => now - t < WINDOW);
  recent.push(now);
  attempts.set(key, recent);
  return recent.length > LIMIT;
}

// Database error codes raised by public.rsvp_submit.
const FAILURES: Record<
  string,
  { status: number; code: string; message: string }
> = {
  P0002: {
    status: 410,
    code: "invitation_unavailable",
    message: "This invitation is no longer active.",
  },
  P0003: {
    status: 410,
    code: "rsvp_closed",
    message: "RSVPs are closed. Please contact the family.",
  },
  P0004: {
    status: 409,
    code: "idempotency_conflict",
    message: "This response was already submitted differently.",
  },
  P0005: {
    status: 409,
    code: "stale_version",
    message: "Your RSVP was updated elsewhere. Reload to see the latest.",
  },
  P0006: {
    status: 403,
    code: "event_not_permitted",
    message: "That celebration is not part of your invitation.",
  },
  P0007: {
    status: 400,
    code: "count_out_of_range",
    message: "That number of guests is more than your invitation allows.",
  },
  P0008: {
    status: 400,
    code: "incomplete_answers",
    message: "Answer every celebration before confirming.",
  },
  P0009: {
    status: 400,
    code: "contact_required",
    message: "A name and WhatsApp number are needed to confirm.",
  },
};

function fail(status: number, code: string, message: string, fields?: unknown) {
  return NextResponse.json(
    { code, message, fields },
    { status, headers: NO_STORE },
  );
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const expected = process.env.APP_ORIGIN || new URL(request.url).origin;
  if (origin && origin !== expected)
    return fail(403, "bad_origin", "Request blocked.");

  const invitationId = await currentInvitationId();
  if (!invitationId)
    return fail(
      401,
      "no_session",
      "Open your invitation link again to continue.",
    );

  if (rateLimited(invitationId))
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

  const parsed = rsvpPayload.safeParse(body);
  if (!parsed.success)
    return fail(
      400,
      "invalid_payload",
      "Some details need a change.",
      parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      })),
    );

  const issues = checkPayload(parsed.data);
  if (issues.length)
    return fail(400, "invalid_payload", "Some details need a change.", issues);

  const payload = parsed.data;
  const accepted = payload.eventResponses.some((r) => r.status === "accepted");
  const { idempotencyKey, ...signed } = payload;

  const { data, error } = await db().rpc("rsvp_submit", {
    p_invitation: invitationId,
    p_expected_version: payload.expectedVersion,
    p_idempotency_key: idempotencyKey,
    p_fingerprint: fingerprint(signed),
    p_name: payload.name,
    p_whatsapp: accepted ? normalisePhone(payload.whatsapp) : null,
    p_calendar_email: accepted ? (payload.calendarEmail ?? null) : null,
    p_calendar_opt_in: accepted && payload.calendarOptIn,
    p_arrival: accepted ? (payload.arrivalDate ?? null) : null,
    p_departure: accepted ? (payload.departureDate ?? null) : null,
    p_responses: payload.eventResponses,
  });

  if (!error && payload.stay !== undefined)
    await db()
      .from("rsvp_submissions")
      .update({ stay: accepted ? (payload.stay ?? null) : null })
      .eq("invitation_id", invitationId);

  if (error) {
    const known = FAILURES[error.code ?? ""];
    if (known) return fail(known.status, known.code, known.message);
    console.error("rsvp_submit failed", error.code);
    return fail(503, "unavailable", "We couldn’t save that. Please try again.");
  }

  return NextResponse.json(data, { headers: NO_STORE });
}
