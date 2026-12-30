import InvitationPage from "../components/InvitationPage";
import { configured } from "../lib/server/supabase";
import {
  publicCelebrations,
  relationshipOptions,
} from "../lib/server/public";

// The invitation is the same for every visitor, so it is cached and rebuilt a
// few times an hour rather than rendered per request. Nothing personal is in
// it: the guest's own answers never reach this page.
export const revalidate = 300;

export default async function Home() {
  if (!configured())
    return (
      <main className="entry">
        <p className="wordmark">Megha &amp; Kishan</p>
        <h1>Your wedding invitation</h1>
        <p>The invitation is not available right now. Please try again later.</p>
      </main>
    );

  const [events, relationships] = await Promise.all([
    publicCelebrations(),
    relationshipOptions(),
  ]);

  if (!events.length)
    return (
      <main className="entry">
        <p className="wordmark">Megha &amp; Kishan</p>
        <h1>Your wedding invitation</h1>
        <p>Details are being finalised. Please check back soon.</p>
      </main>
    );

  return (
    <InvitationPage
      invite={{
        name: "",
        events,
        outingTip:
          "Consider 29 or 30 January, or 1 February if you’re staying after the wedding.",
      }}
      live
      publicRsvp
      relationships={relationships}
    />
  );
}
