import { NextResponse } from "next/server";
import { audit, currentAdmin } from "../../../../lib/server/admin";
import { db } from "../../../../lib/server/supabase";

export const dynamic = "force-dynamic";

// A value starting with one of these is read as a formula by Excel, Numbers and
// Sheets, so it is prefixed before it reaches the file.
const RISKY = /^[=+\-@\t\r]/;

function cell(value: unknown) {
  const text = value === null || value === undefined ? "" : String(value);
  const safe = RISKY.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export async function GET() {
  const admin = await currentAdmin();
  if (!admin) return NextResponse.json({ code: "forbidden" }, { status: 403 });

  const [{ data: submissions }, { data: answers }] = await Promise.all([
    db()
      .from("rsvp_submissions")
      .select(
        "*, invitations!inner(external_id, display_name, relationship, subgroup, side)",
      )
      .order("updated_at", { ascending: false }),
    db()
      .from("event_responses")
      .select("invitation_id, status, attendee_count, events!inner(slug)"),
  ]);

  const perEvent = new Map<string, Map<string, string>>();
  for (const row of answers ?? []) {
    const slug = (row.events as unknown as { slug: string }).slug;
    const entry = perEvent.get(row.invitation_id) ?? new Map<string, string>();
    entry.set(
      slug,
      row.status === "accepted" ? String(row.attendee_count) : "declined",
    );
    perEvent.set(row.invitation_id, entry);
  }

  const header = [
    "external_id",
    "name",
    "relationship",
    "subgroup",
    "side",
    "wedding",
    "haldi",
    "whatsapp",
    "calendar_email",
    "calendar_opt_in",
    "arrival",
    "departure",
    "version",
    "updated_at",
  ];
  const lines = [header.map(cell).join(",")];

  for (const row of submissions ?? []) {
    const invitation = row.invitations as unknown as {
      external_id: string;
      display_name: string;
      relationship: string;
      subgroup: string | null;
      side: string | null;
    };
    const events = perEvent.get(row.invitation_id) ?? new Map<string, string>();
    lines.push(
      [
        invitation.external_id,
        row.name,
        invitation.relationship,
        invitation.subgroup,
        invitation.side,
        events.get("wedding") ?? "",
        events.get("haldi") ?? "",
        row.whatsapp_e164,
        row.calendar_email,
        row.calendar_opt_in ? "yes" : "no",
        row.arrival_date,
        row.departure_date,
        row.version,
        row.updated_at,
      ]
        .map(cell)
        .join(","),
    );
  }

  // Invitation tokens are never part of an ordinary export.
  await audit(admin.email, "responses.export", null, {
    rows: lines.length - 1,
  });

  return new NextResponse("\uFEFF" + lines.join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="wedding-responses.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
