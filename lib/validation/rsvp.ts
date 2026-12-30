import { z } from "zod";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// .strict() rejects unknown keys. The invitation and actor are taken from the
// server session, so they are deliberately absent here.
export const rsvpPayload = z
  .object({
    expectedVersion: z.number().int().min(0).max(10_000),
    idempotencyKey: z.string().regex(UUID, "Invalid request id"),
    name: z.string().trim().min(1).max(120),
    whatsapp: z.string().trim().max(32).nullable().optional(),
    calendarEmail: z.string().trim().max(254).nullable().optional(),
    calendarOptIn: z.boolean(),
    eventResponses: z
      .array(
        z.object({
          event: z.string().min(1).max(40),
          status: z.enum(["accepted", "declined"]),
          attendeeCount: z.number().int().min(0).max(50),
        }),
      )
      .min(1)
      .max(10),
    stay: z.enum(["family", "hotel", "undecided"]).nullable().optional(),
    arrivalDate: z.string().regex(DATE).nullable().optional(),
    departureDate: z.string().regex(DATE).nullable().optional(),
  })
  .strict();

export type RsvpPayload = z.infer<typeof rsvpPayload>;

export type FieldIssue = { field: string; message: string };

/** Checks what the schema cannot: phone shape, email shape, date order, duplicate events. */
export function checkPayload(payload: RsvpPayload): FieldIssue[] {
  const issues: FieldIssue[] = [];
  const accepted = payload.eventResponses.filter(
    (r) => r.status === "accepted",
  );

  const slugs = new Set(payload.eventResponses.map((r) => r.event));
  if (slugs.size !== payload.eventResponses.length)
    issues.push({
      field: "eventResponses",
      message: "Duplicate event answer.",
    });

  if (accepted.length) {
    const phone = payload.whatsapp
      ? parsePhoneNumberFromString(payload.whatsapp)
      : undefined;
    if (!phone?.isValid())
      issues.push({
        field: "whatsapp",
        message: "Enter a valid WhatsApp number.",
      });
  }
  if (payload.calendarEmail && !EMAIL.test(payload.calendarEmail))
    issues.push({
      field: "calendarEmail",
      message: "Enter a valid email address.",
    });
  if (payload.calendarOptIn && !payload.calendarEmail)
    issues.push({
      field: "calendarEmail",
      message: "An email is needed for a calendar invitation.",
    });
  if (
    payload.arrivalDate &&
    payload.departureDate &&
    payload.departureDate < payload.arrivalDate
  )
    issues.push({
      field: "departureDate",
      message: "Departure must be on or after arrival.",
    });

  return issues;
}

/** Normalises to E.164 so the database stores one shape per number. */
export function normalisePhone(value: string | null | undefined) {
  if (!value) return null;
  const phone = parsePhoneNumberFromString(value);
  return phone?.isValid() ? phone.number : null;
}
