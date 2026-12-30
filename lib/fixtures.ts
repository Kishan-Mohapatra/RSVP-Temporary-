import type { Celebration, Invitation } from "./types";

// The sample invitations name the Haldi, so they must not be reachable on a
// production deployment unless the organiser deliberately turns them on.
export const previewsEnabled =
  process.env.NODE_ENV !== "production" || process.env.PREVIEW_ROUTES === "on";

// Only the selected synthetic fixture is passed from the page to the client.
const wedding: Celebration = {
  id: "wedding",
  title: "Wedding",
  day: "31",
  month: "January",
  weekday: "Sunday",
  dateLabel: "Sunday, 31 January",
  time: "9:00 AM – 3:30 PM",
  start: "20270131T033000Z",
  end: "20270131T100000Z",
  venue: "Prafulla Palace",
  location: "Khordha Jatni Bypass",
  mapsUrl: "https://maps.app.goo.gl/qewGCJwThFxg8mev5",
  description: "Join us for the wedding ceremony and lunch.",
  capacity: 2,
};
const haldi: Celebration = {
  id: "haldi",
  title: "Haldi",
  day: "30",
  month: "January",
  weekday: "Saturday",
  dateLabel: "Saturday, 30 January",
  time: "3:00 PM – 5:00 PM",
  start: "20270130T093000Z",
  end: "20270130T113000Z",
  venue: "Venue to be confirmed",
  description: "A joyful afternoon in yellow, with our closest people.",
  capacity: 2,
};
export function sampleInvitation(variant: string): Invitation | undefined {
  if (variant === "weekend")
    return {
      name: "Asha Rao",
      events: [{ ...wedding, capacity: 4 }, haldi],
    };
  if (variant === "wedding" || variant === "individual")
    return {
      name: "Asha Rao",
      events: [{ ...wedding, capacity: variant === "individual" ? 1 : 2 }],
    };
}
