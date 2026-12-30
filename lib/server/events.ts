import "server-only";
import type { Celebration } from "../types";

const ZONE = "Asia/Kolkata";
const part = (date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, ...options }).format(date);

// Calendar exports use a UTC basic-format stamp, which is what both the .ics
// file and the Google Calendar template link expect.
const stamp = (date: Date) =>
  date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");

export type EventRow = {
  slug: string;
  title: string;
  starts_at: string;
  ends_at: string;
  venue: string | null;
  location: string | null;
  maps_url: string | null;
  description: string | null;
};

export function toCelebration(row: EventRow, capacity: number): Celebration {
  const start = new Date(row.starts_at);
  const end = new Date(row.ends_at);
  const time =
    part(start, { hour: "numeric", minute: "2-digit", hour12: true }) +
    " – " +
    part(end, { hour: "numeric", minute: "2-digit", hour12: true });
  return {
    id: row.slug,
    title: row.title,
    day: part(start, { day: "numeric" }),
    month: part(start, { month: "long" }),
    weekday: part(start, { weekday: "long" }),
    dateLabel: part(start, { weekday: "long", day: "numeric", month: "long" }),
    time,
    start: stamp(start),
    end: stamp(end),
    venue: row.venue ?? "Venue to be confirmed",
    location: row.location ?? undefined,
    mapsUrl: row.maps_url ?? undefined,
    description: row.description ?? "",
    capacity,
  };
}
