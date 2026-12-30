import "server-only";
import { cookies } from "next/headers";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";
import { db } from "./supabase";
import { hashSecret, newSecret } from "./tokens";
import { toCelebration, type EventRow } from "./events";
import { blankResponse, type Invitation, type ResponseDraft } from "../types";

export const GUEST_COOKIE = "mk_guest";

const ttl = () =>
  Number(process.env.GUEST_SESSION_TTL_SECONDS ?? 60 * 60 * 24 * 30);

export type GuestContext = {
  invitationId: string;
  invite: Invitation;
  saved: ResponseDraft | null;
  version: number;
  deadlinePassed: boolean;
};

/** Exchanges a raw invitation token for a fresh scoped session. */
export async function startSession(token: string) {
  const { data: invitation } = await db()
    .from("invitations")
    .select("id, active")
    .eq("token_hash", hashSecret(token))
    .maybeSingle();
  if (!invitation || !invitation.active) return null;

  const secret = newSecret();
  const { error } = await db()
    .from("guest_sessions")
    .insert({
      session_hash: hashSecret(secret),
      invitation_id: invitation.id,
      expires_at: new Date(Date.now() + ttl() * 1000).toISOString(),
    });
  if (error) return null;

  const jar = await cookies();
  jar.set(GUEST_COOKIE, secret, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ttl(),
  });
  return invitation.id as string;
}

/** Resolves the current cookie to an invitation, or null. Checked on every read and write. */
export async function currentInvitationId() {
  const jar = await cookies();
  const secret = jar.get(GUEST_COOKIE)?.value;
  if (!secret) return null;
  const { data } = await db()
    .from("guest_sessions")
    .select("invitation_id, expires_at, revoked_at, invitations(active)")
    .eq("session_hash", hashSecret(secret))
    .maybeSingle();
  if (!data || data.revoked_at) return null;
  if (new Date(data.expires_at as string).getTime() < Date.now()) return null;
  const invitation = data.invitations as { active: boolean } | null;
  if (!invitation?.active) return null;
  return data.invitation_id as string;
}

/**
 * Loads only what this invitation is allowed to see. An event with no
 * invitation_events row never reaches the page, the payload or the exports.
 */
export async function loadInvitation(
  invitationId: string,
): Promise<GuestContext | null> {
  const { data: invitation } = await db()
    .from("invitations")
    .select("id, display_name, active, deadline_at")
    .eq("id", invitationId)
    .maybeSingle();
  if (!invitation || !invitation.active) return null;

  const { data: permitted } = await db()
    .from("invitation_events")
    .select(
      "allowed_count, events!inner(slug, title, starts_at, ends_at, venue, location, maps_url, description, published, sort_order)",
    )
    .eq("invitation_id", invitationId)
    .eq("events.published", true);

  const events = (permitted ?? [])
    .map(
      (row: {
        allowed_count: number;
        events: EventRow & { sort_order: number };
      }) => toCelebration(row.events, row.allowed_count),
    )
    .sort((a, b) => a.start.localeCompare(b.start));
  if (!events.length) return null;

  const { data: submission } = await db()
    .from("rsvp_submissions")
    .select("*")
    .eq("invitation_id", invitationId)
    .maybeSingle();
  const { data: answers } = await db()
    .from("event_responses")
    .select("event_id, status, attendee_count, events!inner(slug)")
    .eq("invitation_id", invitationId);

  const invite: Invitation = {
    name: invitation.display_name as string,
    events,
    outingTip: outingTip(events.length > 1),
  };

  let saved: ResponseDraft | null = null;
  if (submission) {
    const phone = submission.whatsapp_e164
      ? parsePhoneNumberFromString(submission.whatsapp_e164 as string)
      : undefined;
    saved = {
      ...blankResponse(invite),
      name: submission.name as string,
      phone: (submission.whatsapp_e164 as string | null) ?? "",
      country: phone?.country ?? "IN",
      email: (submission.calendar_email as string | null) ?? "",
      consent: Boolean(submission.calendar_opt_in),
      arrival: (submission.arrival_date as string | null) ?? "",
      departure: (submission.departure_date as string | null) ?? "",
    };
    for (const row of answers ?? []) {
      const slug = (row.events as { slug: string }).slug;
      if (!events.some((e) => e.id === slug)) continue;
      saved.answers[slug] = row.status === "accepted" ? "yes" : "no";
      saved.counts[slug] = Math.max(1, Number(row.attendee_count) || 1);
    }
  }

  return {
    invitationId,
    invite,
    saved,
    version: submission ? Number(submission.version) : 0,
    deadlinePassed: Boolean(
      invitation.deadline_at &&
      new Date(invitation.deadline_at as string).getTime() < Date.now(),
    ),
  };
}

function outingTip(bothEvents: boolean) {
  return bothEvents
    ? "For a longer outing, consider 29 January or 1 February. On 30 January, leave time to return before the afternoon celebration."
    : "Consider 29 or 30 January, or 1 February if you’re staying after the wedding.";
}
