import { db } from "../../../../lib/server/supabase";

export const dynamic = "force-dynamic";

export default async function Responses() {
  const [{ data: submissions }, { data: answers }] = await Promise.all([
    db()
      .from("rsvp_submissions")
      .select("*, invitations!inner(external_id, display_name, active)")
      .order("updated_at", { ascending: false }),
    db()
      .from("event_responses")
      .select("invitation_id, status, attendee_count, events!inner(title)"),
  ]);

  const byInvitation = new Map<string, string[]>();
  for (const row of answers ?? []) {
    const event = row.events as unknown as { title: string };
    const label =
      row.status === "accepted"
        ? `${event.title}: ${row.attendee_count}`
        : `${event.title}: no`;
    byInvitation.set(row.invitation_id, [
      ...(byInvitation.get(row.invitation_id) ?? []),
      label,
    ]);
  }

  return (
    <>
      <h1>Responses</h1>
      <p>
        <a href="/api/admin/export">Download CSV</a> — private data, keep it off
        shared drives.
      </p>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Id</th>
            <th>Answers</th>
            <th>WhatsApp</th>
            <th>Calendar</th>
            <th>Arrival</th>
            <th>Departure</th>
            <th>Version</th>
            <th>Updated</th>
          </tr>
        </thead>
        <tbody>
          {(submissions ?? []).map((row) => {
            const invitation = row.invitations as unknown as {
              external_id: string;
              display_name: string;
              active: boolean;
            };
            return (
              <tr
                key={row.invitation_id}
                className={invitation.active ? "" : "muted"}
              >
                <td>{row.name}</td>
                <td>{invitation.external_id}</td>
                <td>
                  {(byInvitation.get(row.invitation_id) ?? []).join(", ")}
                </td>
                <td>{row.whatsapp_e164 ?? "—"}</td>
                <td>
                  {row.calendar_email ?? "—"}
                  {row.calendar_opt_in ? " (invite requested)" : ""}
                </td>
                <td>{row.arrival_date ?? "—"}</td>
                <td>{row.departure_date ?? "—"}</td>
                <td>{row.version}</td>
                <td>{new Date(row.updated_at).toLocaleString("en-GB")}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="note">
        An invitation with no row here has not answered. That is different from
        a decline, which appears with every celebration marked no.
      </p>
    </>
  );
}
