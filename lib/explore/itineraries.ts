import { byId, VENUE_ORIGIN, type Destination } from "./destinations";

// Plans reference destination ids rather than repeating them, so a correction
// to a distance or a closing day only has to be made in one place.
//
// Each day stays on one corridor out of the venue. That is the whole point of
// the sequence: a guest who follows it never drives the same stretch twice.

export const BANDS = [
  "2–3 hours",
  "Half day",
  "1 day",
  "2 days",
  "3 or more days",
] as const;

export type Band = (typeof BANDS)[number];
export type Pace = "Relaxed" | "Moderate" | "Packed";

export type Stop = { id: string; at: string; note?: string };
export type Day = { label: string; stops: Stop[] };

export type Itinerary = {
  id: string;
  name: string;
  band: Band;
  pace: Pace;
  km: number;
  duration: string;
  summary: string;
  days: Day[];
};

export const ITINERARIES: Itinerary[] = [
  {
    id: "caves-morning",
    name: "The caves before lunch",
    band: "2–3 hours",
    pace: "Relaxed",
    km: 40,
    duration: "about 3 hours",
    summary:
      "The shortest thing worth doing. Two hills of rock-cut cells, then back for lunch.",
    days: [
      {
        label: "Morning",
        stops: [
          { id: "khandagiri", at: "9:00 am", note: "Climb Udayagiri first; it has the carving." },
        ],
      },
    ],
  },
  {
    id: "half-day-city-edge",
    name: "Caves and the peace pagoda",
    band: "Half day",
    pace: "Relaxed",
    km: 55,
    duration: "about 5 hours",
    summary:
      "Both sit on the near edge of Bhubaneswar, so this stays close to the venue.",
    days: [
      {
        label: "Morning into afternoon",
        stops: [
          { id: "khandagiri", at: "9:00 am" },
          { id: "dhauli", at: "11:30 am", note: "The light is better later, if you can wait." },
        ],
      },
    ],
  },
  {
    id: "day-city",
    name: "The temple city in a day",
    band: "1 day",
    pace: "Packed",
    km: 95,
    duration: "about 9 hours",
    summary:
      "Runs south-west to north-east across Bhubaneswar, picking things up in the order they appear. Not a Monday: two of these are shut.",
    days: [
      {
        label: "One full day",
        stops: [
          { id: "khandagiri", at: "8:30 am", note: "First, while it is cool." },
          { id: "lingaraj", at: "10:30 am" },
          { id: "mukteshwar", at: "12:00 pm" },
          { id: "kalabhoomi", at: "2:00 pm", note: "After lunch in the city." },
          { id: "nandankanan", at: "4:00 pm", note: "Gates close well before dark; check the hour first." },
        ],
      },
    ],
  },
  {
    id: "day-coast",
    name: "The coast road",
    band: "1 day",
    pace: "Packed",
    km: 190,
    duration: "about 11 hours",
    summary:
      "One road out and the marine drive back. A long day, so start before the sun does.",
    days: [
      {
        label: "One long day",
        stops: [
          { id: "pipili", at: "7:30 am", note: "Twenty-five minutes from the venue; an easy first stop." },
          { id: "raghurajpur", at: "9:00 am" },
          { id: "puri", at: "11:00 am", note: "Lunch here." },
          { id: "konark", at: "3:00 pm", note: "Home along the marine drive." },
        ],
      },
    ],
  },
  {
    id: "two-day-coast",
    name: "Two days by the sea",
    band: "2 days",
    pace: "Relaxed",
    km: 215,
    duration: "2 days, one night in Puri",
    summary:
      "The same road as the long day, taken at a pace that leaves room for the beach.",
    days: [
      {
        label: "Day one",
        stops: [
          { id: "pipili", at: "9:00 am" },
          { id: "raghurajpur", at: "10:30 am" },
          { id: "puri", at: "1:00 pm", note: "Stay the night. The beach is best at dawn." },
        ],
      },
      {
        label: "Day two",
        stops: [
          { id: "konark", at: "9:00 am" },
          { id: "dhauli", at: "3:00 pm", note: "On the way back, if there is light left." },
        ],
      },
    ],
  },
  {
    id: "three-day",
    name: "Three days, city to lake",
    band: "3 or more days",
    pace: "Moderate",
    km: 345,
    duration: "3 days",
    summary:
      "One corridor a day: the city, then the coast, then Chilika. Nothing doubles back.",
    days: [
      {
        label: "Day one, the city",
        stops: [
          { id: "khandagiri", at: "9:00 am" },
          { id: "lingaraj", at: "11:00 am" },
          { id: "kalabhoomi", at: "2:00 pm" },
        ],
      },
      {
        label: "Day two, the coast",
        stops: [
          { id: "pipili", at: "8:00 am" },
          { id: "raghurajpur", at: "9:30 am" },
          { id: "puri", at: "11:30 am", note: "Night in Puri." },
          { id: "konark", at: "4:00 pm" },
        ],
      },
      {
        label: "Day three, the lake",
        stops: [
          { id: "satapada", at: "8:00 am", note: "Nearer from Puri than from the venue." },
          { id: "barkul", at: "2:00 pm", note: "Or skip Satapada and take Barkul straight from the venue." },
        ],
      },
    ],
  },
];

export const stopsOf = (i: Itinerary) => i.days.flatMap((d) => d.stops);

export function placesOf(i: Itinerary): Destination[] {
  return stopsOf(i)
    .map((s) => byId(s.id))
    .filter((d): d is Destination => Boolean(d));
}

// A multi-stop Directions link: the venue out, the last stop as the
// destination, everything between as waypoints in order.
export function routeUrl(i: Itinerary) {
  const places = placesOf(i).map((d) => d.place);
  if (!places.length) return "";
  const last = places[places.length - 1];
  const waypoints = places.slice(0, -1);
  const url = new URL("https://www.google.com/maps/dir/");
  url.searchParams.set("api", "1");
  url.searchParams.set("origin", VENUE_ORIGIN);
  url.searchParams.set("destination", last);
  if (waypoints.length) url.searchParams.set("waypoints", waypoints.join("|"));
  url.searchParams.set("travelmode", "driving");
  return url.toString();
}
