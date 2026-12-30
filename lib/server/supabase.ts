import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

// The elevated client bypasses row-level security, so it must never be given a
// guest or admin token and every caller has to prove its own scope first.
let client: ReturnType<typeof createClient<Database>> | null = null;

export function db() {
  if (!client) {
    const url = required("NEXT_PUBLIC_SUPABASE_URL");
    const key = required("SUPABASE_SECRET_KEY");
    client = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

export function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error("Missing environment variable " + name);
  return value;
}

export function configured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SECRET_KEY,
  );
}
