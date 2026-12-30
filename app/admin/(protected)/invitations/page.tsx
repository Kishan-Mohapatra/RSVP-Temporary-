import InviteConsole, {
  type InviteRow,
} from "../../../../components/admin/InviteConsole";
import { db } from "../../../../lib/server/supabase";

export const dynamic = "force-dynamic";

export default async function Invitations({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; state?: string }>;
}) {
  const { q = "", state = "all" } = await searchParams;

  let query = db()
    .from("invitations")
    .select(
      "id, external_id, display_name, relationship, subgroup, side, active, invitation_events(allowed_count, events!inner(slug, title))",
    )
    .order("display_name");
  if (q) query = query.ilike("display_name", `%${q}%`);
  if (state === "active") query = query.eq("active", true);
  if (state === "revoked") query = query.eq("active", false);

  const [{ data: invitations }, { data: submissions }] = await Promise.all([
    query,
    db().from("rsvp_submissions").select("invitation_id"),
  ]);
  const answered = new Set((submissions ?? []).map((s) => s.invitation_id));

  const rows: InviteRow[] = (invitations ?? []).map((invitation) => {
    const permitted = (invitation.invitation_events ?? []) as unknown as {
      allowed_count: number;
      events: { slug: string; title: string };
    }[];
    return {
      id: invitation.id,
      externalId: invitation.external_id,
      name: invitation.display_name,
      group: [invitation.relationship, invitation.subgroup, invitation.side]
        .filter(Boolean)
        .join(" · "),
      permitted:
        permitted
          .map((p) => `${p.events.title} ×${p.allowed_count}`)
          .join(", ") || "none",
      answered: answered.has(invitation.id),
      active: invitation.active,
    };
  });

  return (
    <>
      <h1>Invitations</h1>
      <form className="filters">
        <label>
          Search name
          <input name="q" defaultValue={q} />
        </label>
        <label>
          Status
          <select name="state" defaultValue={state}>
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="revoked">Revoked</option>
          </select>
        </label>
        <button type="submit">Apply</button>
      </form>
      <InviteConsole rows={rows} />
      <p className="note">
        A reissue shows the new link once and stops the old one straight away.
        Reissued and revoked links cannot be recovered.
      </p>
    </>
  );
}
