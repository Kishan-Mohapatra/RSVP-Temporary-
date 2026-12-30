import { notFound } from "next/navigation";
import InvitationPage from "../../components/InvitationPage";
import { currentInvitationId, loadInvitation } from "../../lib/server/guest";

export const dynamic = "force-dynamic";

export default async function Invitation() {
  const invitationId = await currentInvitationId();
  if (!invitationId) notFound();
  const context = await loadInvitation(invitationId);
  if (!context) notFound();
  return (
    <InvitationPage
      invite={context.invite}
      initial={context.saved}
      version={context.version}
      locked={context.deadlinePassed}
      live
    />
  );
}
