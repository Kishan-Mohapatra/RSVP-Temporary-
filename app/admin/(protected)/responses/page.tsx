import { db } from "../../../../lib/server/supabase";
import type {
  PublicRsvpHistoryRecord,
  PublicRsvpRecord,
} from "../../../../lib/server/database.types";

const STAY_LABEL: Record<string, string> = {
  family: "With family",
  hotel: "Hotel",
  undecided: "Deciding",
};
const CHANGE_LABEL: Record<string, string> = {
  insert: "First answer",
  update: "Replaced an earlier answer",
  delete: "Removed",
};
function who(row: PublicRsvpHistoryRecord) {
  const source = row.new_row ?? row.old_row ?? {};
  return [source.name, source.surname].filter(Boolean).join(" ") || "\u2014";
}
function answerOf(row: Record<string, unknown> | null) {
  if (!row) return "\u2014";
  const coming = row.attending ? "Coming" : "Not coming";
  const count = row.attending ? " \u00b7 " + String(row.wedding_count) : "";
  const stay = row.stay ? " \u00b7 " + STAY_LABEL[String(row.stay)] : "";
  return coming + count + stay;
}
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

  // The public link is answered by number, and one number may carry more
  // than one person, so entries are grouped under it rather than merged.
  const { data: publicRows } = await db()
    .from("public_rsvps")
    .select("*")
    .order("whatsapp_e164", { ascending: true })
    .order("updated_at", { ascending: false });
  const households = new Map<string, PublicRsvpRecord[]>();
  for (const row of publicRows ?? [])
    households.set(row.whatsapp_e164 ?? "", [
      ...(households.get(row.whatsapp_e164 ?? "") ?? []),
      row,
    ]);

  // Active invitations are the only denominator on this page: the public link
  // has no guest list behind it, so nobody there can be counted as missing.
  const { count: invited } = await db()
    .from("invitations")
    .select("id", { count: "exact", head: true })
    .eq("active", true);

  const real = (publicRows ?? []).filter((row) => !row.is_test);
  const coming = real.filter((row) => row.attending);
  const heads = coming.reduce((n, row) => n + (row.wedding_count ?? 0), 0);
  const haldiHeads = coming.reduce((n, row) => n + (row.haldi_count ?? 0), 0);
  const answered = submissions?.length ?? 0;
  const waiting = Math.max((invited ?? 0) - answered, 0);

  // An upsert replaces a row in place, so without this the previous answer
  // was gone. Newest first; the last fifty are enough to settle an argument.
  const { data: history } = await db()
    .from("public_rsvp_history")
    .select("*")
    .order("changed_at", { ascending: false })
    .limit(50);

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
      <section className="tally" aria-labelledby="tally-heading">
        <h2 id="tally-heading">Where the replies stand</h2>
        <div>
          <h3>Public link</h3>
          <div className="tally-row">
            <div>
              <b>{real.length}</b>
              <span>Replied</span>
            </div>
            <div>
              <b>{coming.length}</b>
              <span>Coming</span>
            </div>
            <div>
              <b>{real.length - coming.length}</b>
              <span>Not coming</span>
            </div>
            <div>
              <b>{heads}</b>
              <span>Guests expected at the wedding</span>
            </div>
            <div>
              <b>{haldiHeads}</b>
              <span>Guests expected at the Haldi</span>
            </div>
          </div>
          <p className="tally-note">
            Anyone with the link can answer, so there is no list to be missing
            from. Test entries are left out of these figures.
          </p>
        </div>
        <div>
          <h3>Invitation links</h3>
          <div className="tally-row">
            <div>
              <b>{invited ?? 0}</b>
              <span>Invitations sent</span>
            </div>
            <div>
              <b>{answered}</b>
              <span>Answered</span>
            </div>
            <div>
              <b>{waiting}</b>
              <span>Yet to answer</span>
            </div>
          </div>
        </div>
      </section>
      <h2>Public RSVPs</h2>
      <p>
        Grouped by WhatsApp number. Someone answering again with the same name
        and number replaces their own entry; a second name on the same number
        is a second person in the same household.
      </p>
      {households.size === 0 ? (
        <p className="note">Nobody has answered through the public link yet.</p>
      ) : (
        [...households.entries()].map(([phone, people]) => (
          <table key={phone || "no-number"}>
            <caption>
              {phone || "No number — declines"}
              {people.length > 1 ? " · " + people.length + " people" : ""}
            </caption>
            <thead>
              <tr>
                <th>Name</th>
                <th>How we know them</th>
                <th>Wedding</th>
                <th>Haldi</th>
                <th>Staying</th>
                <th>Arrival</th>
                <th>Departure</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {people.map((row) => (
                <tr key={row.id} className={row.is_test ? "muted" : ""}>
                  <td>
                    {row.name} {row.surname}
                    {row.is_test ? " (test)" : ""}
                  </td>
                  <td>{row.relationship}</td>
                  <td>{row.wedding_count > 0 ? row.wedding_count : "no"}</td>
                  <td>
                    {!row.haldi_invited
                      ? "—"
                      : row.haldi_attending
                        ? row.haldi_count
                        : "no"}
                  </td>
                  <td>{STAY_LABEL[row.stay ?? ""] ?? "—"}</td>
                  <td>{row.arrival_date ?? "—"}</td>
                  <td>{row.departure_date ?? "—"}</td>
                  <td>{new Date(row.updated_at).toLocaleString("en-GB")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ))
      )}
      <h2>Recent changes</h2>
      <p>
        Every answer that was written, replaced or removed, newest first. An
        entry that replaced an earlier one shows what it held before.
      </p>
      {(history ?? []).length === 0 ? (
        <p>Nothing has changed yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>When</th>
              <th>What happened</th>
              <th>Who</th>
              <th>Before</th>
              <th>After</th>
            </tr>
          </thead>
          <tbody>
            {(history ?? []).map((row) => (
              <tr key={row.id}>
                <td>{new Date(row.changed_at).toLocaleString("en-GB")}</td>
                <td>{CHANGE_LABEL[row.action]}</td>
                <td>{who(row)}</td>
                <td>{answerOf(row.old_row)}</td>
                <td>{answerOf(row.new_row)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <h2>Invitation links</h2>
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
