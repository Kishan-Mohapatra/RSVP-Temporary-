import type { Celebration } from "../lib/types";
function downloadCalendar(e: Celebration, location: string) {
  const escape = (value: string) =>
    value
      .replaceAll("\\", "\\\\")
      .replaceAll(",", "\\,")
      .replaceAll(";", "\\;");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Megha and Kishan//Invitation//EN",
    "BEGIN:VEVENT",
    "UID:" + e.id + "-202701@megha-kishan.local",
    "DTSTAMP:" +
      new Date()
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\.\d{3}/, ""),
    "DTSTART:" + e.start,
    "DTEND:" + e.end,
    "SUMMARY:" + escape("Megha & Kishan · " + e.title),
    "LOCATION:" + escape(location),
    ...(e.mapsUrl ? ["DESCRIPTION:" + escape(e.mapsUrl)] : []),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];
  const url = URL.createObjectURL(
    new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = e.id + ".ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function EventActions({ event }: { event: Celebration }) {
  const location = [event.venue, event.location].filter(Boolean).join(", ");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: "Megha & Kishan · " + event.title,
    dates: event.start + "/" + event.end,
    ctz: "Asia/Kolkata",
    location,
    ...(event.mapsUrl ? { details: event.mapsUrl } : {}),
  });
  return (
    <div className="event-actions">
      {event.mapsUrl && (
        <a href={event.mapsUrl} target="_blank" rel="noreferrer">
          Open in Google Maps ↗
        </a>
      )}
      <details>
        <summary>Add to calendar</summary>
        <div className="calendar-links">
          <a
            target="_blank"
            rel="noreferrer"
            href={"https://calendar.google.com/calendar/render?" + params}
          >
            Google Calendar ↗
          </a>
          <button
            type="button"
            className="text-action"
            onClick={() => downloadCalendar(event, location)}
          >
            Download .ics
          </button>
        </div>
      </details>
    </div>
  );
}
