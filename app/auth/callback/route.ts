import { NextResponse } from "next/server";
import { authClient } from "../../../lib/server/admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (!code) return NextResponse.redirect(new URL("/admin/login?error=1", url));
  const supabase = await authClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  const target = new URL(error ? "/admin/login?error=1" : "/admin", url);
  const response = NextResponse.redirect(target);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
