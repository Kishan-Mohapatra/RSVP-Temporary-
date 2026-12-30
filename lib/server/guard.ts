import "server-only";
import { NextResponse } from "next/server";

export const NO_STORE = { "Cache-Control": "private, no-store" };

// shortcut: per-instance counter, so a serverless fan-out multiplies the
// allowance. Move to a database or edge counter if abuse ever shows up.
const attempts = new Map<string, number[]>();
const WINDOW = 60_000;

// The public link is shared in one broadcast, so many guests can arrive from a
// single mobile network at once. The key is still the address, but the budget
// is generous enough that a family on one connection is never blocked.
export function rateLimited(key: string, limit: number) {
  const now = Date.now();
  const recent = (attempts.get(key) ?? []).filter((t) => now - t < WINDOW);
  recent.push(now);
  attempts.set(key, recent);
  if (attempts.size > 5000) attempts.clear();
  return recent.length > limit;
}

export function clientKey(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  return forwarded.split(",")[0]?.trim() || "unknown";
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const expected = process.env.APP_ORIGIN || new URL(request.url).origin;
  return !origin || origin === expected;
}

export function fail(
  status: number,
  code: string,
  message: string,
  fields?: { field: string; message: string }[],
) {
  return NextResponse.json(
    { code, message, fields },
    { status, headers: NO_STORE },
  );
}
