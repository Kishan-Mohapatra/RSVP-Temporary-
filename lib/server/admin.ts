import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { db, required } from "./supabase";
import type { Json } from "./database.types";

export type Admin = { email: string; subject: string; role: string };

/**
 * The auth client holds the organiser's own session. It is deliberately
 * separate from the elevated data client, which must never carry a user token.
 */
export async function authClient() {
  const jar = await cookies();
  return createServerClient(
    required("NEXT_PUBLIC_SUPABASE_URL"),
    required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll: (list) => {
          for (const { name, value, options } of list) {
            try {
              jar.set(name, value, options);
            } catch {
              // Called from a Server Component render; the middleware-free
              // flow refreshes on the next request instead.
            }
          }
        },
      },
    },
  );
}

/**
 * Verifies the signed-in user against the allowlist on every admin request.
 * An authenticated Google account that is not listed is rejected.
 */
export async function currentAdmin(): Promise<Admin | null> {
  const supabase = await authClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const email = user?.email?.toLowerCase();
  if (!user || !email) return null;

  const { data: row } = await db()
    .from("admin_users")
    .select("email, subject, role, active")
    .eq("email", email)
    .maybeSingle();

  if (!row) {
    const bootstrap = process.env.ADMIN_BOOTSTRAP_EMAIL?.toLowerCase();
    if (!bootstrap || bootstrap !== email) return null;
    const { count } = await db()
      .from("admin_users")
      .select("email", { count: "exact", head: true });
    if (count) return null;
    await db().from("admin_users").insert({
      email,
      subject: user.id,
      role: "owner",
      active: true,
      created_at: new Date().toISOString(),
    });
    await audit(email, "admin.bootstrap", email);
    return { email, subject: user.id, role: "owner" };
  }

  if (!row.active) return null;
  if (row.subject && row.subject !== user.id) return null;
  if (!row.subject)
    await db()
      .from("admin_users")
      .update({ subject: user.id })
      .eq("email", email);
  return { email, subject: user.id, role: row.role };
}

export async function audit(
  actor: string,
  action: string,
  entityId?: string | null,
  metadata: Json = {},
) {
  await db()
    .from("admin_audit")
    .insert({ actor, action, entity_id: entityId ?? null, metadata });
}
