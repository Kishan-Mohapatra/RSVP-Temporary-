import { NextResponse } from "next/server";
import { z } from "zod";
import { haldiFor } from "../../../lib/server/public";
import {
  NO_STORE,
  clientKey,
  fail,
  rateLimited,
  sameOrigin,
} from "../../../lib/server/guard";

export const dynamic = "force-dynamic";

const lookup = z
  .object({
    name: z.string().trim().min(1).max(120),
    relationship: z.string().trim().min(1).max(60),
  })
  .strict();

// Tighter than the RSVP budget: this endpoint answers "is this person on the
// Haldi list", so repeated guessing is the thing worth slowing down.
const LIMIT = 30;

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail(403, "bad_origin", "Request blocked.");
  if (rateLimited("haldi:" + clientKey(request), LIMIT))
    return fail(
      429,
      "rate_limited",
      "Too many attempts. Wait a minute and try again.",
    );

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail(400, "bad_request", "Could not read the request.");
  }
  const parsed = lookup.safeParse(body);
  if (!parsed.success) return fail(400, "invalid_payload", "Check the details.");

  const haldi = await haldiFor(parsed.data.name, parsed.data.relationship);
  // A guest who is not on the list gets the same shape as one who is, minus the
  // celebration, so the response never describes what was missed.
  return NextResponse.json({ haldi }, { headers: NO_STORE });
}
