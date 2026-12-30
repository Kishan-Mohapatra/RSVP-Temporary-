import { NextResponse } from "next/server";
import { startSession } from "../../../lib/server/guest";
import { configured } from "../../../lib/server/supabase";

// A link preview must not change anything, so this only reads the invitation
// and mints a session cookie. The token never appears in the redirect target.
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const invitationId = configured() ? await startSession(token) : null;
  const target = new URL(
    invitationId ? "/invitation" : "/invalid",
    request.url,
  );
  const response = NextResponse.redirect(target, 303);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
