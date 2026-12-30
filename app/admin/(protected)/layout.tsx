import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAdmin } from "../../../lib/server/admin";
import { configured } from "../../../lib/server/supabase";

export const dynamic = "force-dynamic";

export default async function Protected({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!configured()) redirect("/admin/login?error=config");
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  return (
    <>
      <header className="admin-bar">
        <nav>
          <Link href="/admin">Overview</Link>
          <Link href="/admin/invitations">Invitations</Link>
          <Link href="/admin/responses">Responses</Link>
        </nav>
        <span>{admin.email}</span>
      </header>
      <main>{children}</main>
    </>
  );
}
