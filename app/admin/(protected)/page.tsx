import { db } from "../../../lib/server/supabase";

export const dynamic = "force-dynamic";

export default async function Overview() {
  const [
    { data: invitations },
    { data: permissions },
    { data: answers },
    { data: submissions },
  ] = await Promise.all([
    db().from("invitations").select("id, active"),
    db().from("invitation_events").select("invitation_id, event_id"),
    db()
      .from("event_responses")
      .select(
        "invitation_id, status, attendee_count, events!inner(slug, title)",
      ),
    db()
      .from("rsvp_submissions")
      .select("invitation_id, arrival_date, departure_date"),
  ]);

  const active = (invitations ?? []).filter((i) => i.active);
  const answered = new Set((submissions ?? []).map((s) => s.invitation_id));
  const byEvent = new Map<
    string,
    { title: string; invites: number; people: number; declined: number }
  >();

  for (const row of answers ?? []) {
    const event = row.events as unknown as { slug: string; title: string };
    const entry = byEvent.get(event.slug) ?? {
      title: event.title,
      invites: 0,
      people: 0,
      declined: 0,
    };
    if (row.status === "accepted") {
      entry.invites += 1;
      entry.people += row.attendee_count;
    } else entry.declined += 1;
    byEvent.set(event.slug, entry);
  }

  // An invitation counts as declined only when every event it may see is a no.
  const permittedCount = new Map<string, number>();
  for (const row of permissions ?? [])
    permittedCount.set(
      row.invitation_id,
      (permittedCount.get(row.invitation_id) ?? 0) + 1,
    );
  const declinedCount = new Map<string, number>();
  for (const row of answers ?? [])
    if (row.status === "declined")
      declinedCount.set(
        row.invitation_id,
        (declinedCount.get(row.invitation_id) ?? 0) + 1,
      );
  const fullyDeclined = [...declinedCount].filter(
    ([id, count]) => count === permittedCount.get(id),
  ).length;

  const missingTravel = (submissions ?? []).filter(
    (s) =>
      answered.has(s.invitation_id) && !s.arrival_date && !s.departure_date,
  ).length;

  return (
    <>
      <h1>Overview</h1>
      <dl className="kpis">
        <div>
          <dt>Active invitations</dt>
          <dd>{active.length}</dd>
        </div>
        <div>
          <dt>Answered</dt>
          <dd>{answered.size}</dd>
        </div>
        <div>
          <dt>Not answered</dt>
          <dd>{Math.max(0, active.length - answered.size)}</dd>
        </div>
        <div>
          <dt>Declined everything</dt>
          <dd>{fullyDeclined}</dd>
        </div>
      </dl>

      <h2>Per celebration</h2>
      <table>
        <thead>
          <tr>
            <th>Celebration</th>
            <th>Invitations attending</th>
            <th>People attending</th>
            <th>Declined</th>
          </tr>
        </thead>
        <tbody>
          {[...byEvent].map(([slug, entry]) => (
            <tr key={slug}>
              <td>{entry.title}</td>
              <td>{entry.invites}</td>
              <td>{entry.people}</td>
              <td>{entry.declined}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="note">
        People attending is the sum of guest counts for that celebration. Do not
        add the rows together: the same guest may be at both.
      </p>
      <p className="note">
        {missingTravel} answered invitations have no travel dates.
      </p>
    </>
  );
}
