"use client";

import { useActionState } from "react";
import { emptyConsole, manageInvitations } from "../../app/admin/actions";

export type InviteRow = {
  id: string;
  externalId: string;
  name: string;
  group: string;
  permitted: string;
  answered: boolean;
  active: boolean;
};

// Import, reissue and revoke share one action state so a newly issued link is
// shown in the same place, once, whichever button produced it.
export default function InviteConsole({ rows }: { rows: InviteRow[] }) {
  const [state, action, pending] = useActionState(
    manageInvitations,
    emptyConsole,
  );

  return (
    <>
      <section className="panel">
        <h2>Add invitations</h2>
        <p className="note">
          One row per invitation:{" "}
          <code>
            id,name,relationship,subgroup,side,wedding seats,haldi seats
          </code>
          . Leave the Haldi column blank or 0 for a wedding-only invitation.
          Relationship is friend, relative or other. Side is bride, groom or
          mutual.
        </p>
        <form action={action}>
          <input type="hidden" name="intent" value="import" />
          <label>
            Rows
            <textarea
              name="rows"
              rows={6}
              placeholder={
                "r-101,Asha Rao,friend,college,groom,2,\nr-102,Nabin Patnaik,relative,maternal,bride,4,2"
              }
            />
          </label>
          <button type="submit" disabled={pending}>
            {pending ? "Working…" : "Create invitations"}
          </button>
        </form>
      </section>

      {state.message && <p className="flash">{state.message}</p>}
      {state.problems.length > 0 && (
        <ul className="problems">
          {state.problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}
      {state.links.length > 0 && (
        <label className="panel">
          New links — copy them now, only the hash is stored
          <textarea
            readOnly
            rows={Math.min(10, state.links.length + 1)}
            value={state.links.join("\n")}
          />
        </label>
      )}

      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Id</th>
            <th>Group</th>
            <th>Permitted</th>
            <th>RSVP</th>
            <th>Link</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className={row.active ? "" : "muted"}>
              <td>{row.name}</td>
              <td>{row.externalId}</td>
              <td>{row.group}</td>
              <td>{row.permitted}</td>
              <td>{row.answered ? "answered" : "pending"}</td>
              <td className="row-actions">
                <form action={action}>
                  <input type="hidden" name="id" value={row.id} />
                  <input type="hidden" name="intent" value="reissue" />
                  <button type="submit" disabled={pending}>
                    Reissue
                  </button>
                </form>
                <form action={action}>
                  <input type="hidden" name="id" value={row.id} />
                  <input
                    type="hidden"
                    name="intent"
                    value={row.active ? "revoke" : "restore"}
                  />
                  <button type="submit" disabled={pending}>
                    {row.active ? "Revoke" : "Restore"}
                  </button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
