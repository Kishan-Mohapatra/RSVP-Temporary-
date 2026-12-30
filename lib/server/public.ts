import "server-only";
import { db } from "./supabase";
import { toCelebration, type EventRow } from "./events";
import type { Celebration } from "../types";

// How many people one public RSVP may bring. The private invitations carried a
// per-guest allowance; a broadcast link has nobody to look it up for, so this
// is a ceiling rather than a personal number.
export const PUBLIC_CAPACITY = 10;

const COLUMNS =
  "slug, title, starts_at, ends_at, venue, location, maps_url, description";

// Names are typed by hand on a phone, so compare them loosely: case, padding,
// repeated spaces and punctuation all collapse away before matching.
export function nameKey(value: string) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

// Everything the public page may render. The Haldi is unpublished, so it can
// never arrive through here.
export async function publicCelebrations(): Promise<Celebration[]> {
  const { data } = await db()
    .from("events")
    .select(COLUMNS)
    .eq("published", true)
    .order("sort_order");
  return (data ?? []).map((row) =>
    toCelebration(row as EventRow, PUBLIC_CAPACITY),
  );
}

// The relationships a guest may pick. Fixed rather than derived from the Haldi
// list, because a wedding-only guest must still find their own wording, and a
// list of options that grew with the Haldi list would hint at who is on it.
export const RELATIONSHIPS = ["Friend", "Relatives", "Work", "Others"];

export async function relationshipOptions(): Promise<string[]> {
  return RELATIONSHIPS;
}

// The Haldi, but only for a guest the family listed. Returns null for everyone
// else, so the celebration never reaches a page that should not show it.
export async function haldiFor(
  name: string,
  relationship: string,
): Promise<Celebration | null> {
  const key = nameKey(name);
  if (!key) return null;
  const { data: match } = await db()
    .from("haldi_guests")
    .select("id")
    .eq("name_key", key)
    .eq("relationship", relationship)
    .maybeSingle();
  if (!match) return null;
  const { data: event } = await db()
    .from("events")
    .select(COLUMNS)
    .eq("slug", "haldi")
    .maybeSingle();
  return event ? toCelebration(event as EventRow, PUBLIC_CAPACITY) : null;
}

// The organisers answer their own invitation while checking it. Those rows are
// marked rather than refused, so the real counts stay clean and the test
// answers are still there to look at.
export async function isTestNumber(phone: string | null) {
  if (!phone) return false;
  const { data } = await db()
    .from("test_numbers")
    .select("phone_e164")
    .eq("phone_e164", phone)
    .maybeSingle();
  return Boolean(data);
}
