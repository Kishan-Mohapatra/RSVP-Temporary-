import { notFound } from "next/navigation";
import { previewsEnabled, sampleInvitation } from "../../../lib/fixtures";
import InvitationPage from "../../../components/InvitationPage";
export default async function Preview({
  params,
}: {
  params: Promise<{ variant: string }>;
}) {
  const { variant } = await params;
  const invite = previewsEnabled ? sampleInvitation(variant) : undefined;
  if (!invite) notFound();
  return <InvitationPage key={variant} invite={invite} />;
}
