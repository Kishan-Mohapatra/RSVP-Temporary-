export type Celebration = {
  id: string;
  title: string;
  day: string;
  month: string;
  weekday: string;
  dateLabel: string;
  time: string;
  start: string;
  end: string;
  venue: string;
  location?: string;
  mapsUrl?: string;
  description: string;
  capacity: number;
};
export type Invitation = {
  name: string;
  events: Celebration[];
};
export type ResponseDraft = {
  answers: Record<string, "yes" | "no">;
  counts: Record<string, number>;
  name: string;
  surname: string;
  relationship: string;
  phone: string;
  country: string;
  email: string;
  consent: boolean;
  arrival: string;
  departure: string;
  stay: string;
};
export function blankResponse(invite: Invitation): ResponseDraft {
  return {
    answers: {},
    counts: Object.fromEntries(invite.events.map((e) => [e.id, 1])),
    name: invite.name,
    surname: "",
    relationship: "",
    phone: "",
    country: "IN",
    email: "",
    consent: false,
    arrival: "",
    departure: "",
    stay: "",
  };
}
