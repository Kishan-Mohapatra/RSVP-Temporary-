"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { audit, currentAdmin } from "../../lib/server/admin";
import { db } from "../../lib/server/supabase";
import { hashSecret, newSecret } from "../../lib/server/tokens";

export type ConsoleState = {
  message: string;
  problems: string[];
  links: string[];
};

export const emptyConsole: ConsoleState = {
  message: "",
  problems: [],
  links: [],
};

const RELATIONSHIPS = ["friend", "relative", "other"] as const;
const SIDES = ["bride", "groom", "mutual"] as const;

async function origin() {
  if (process.env.APP_ORIGIN) return process.env.APP_ORIGIN.replace(/\/$/, "");
  const head = await headers();
  const host = head.get("host") ?? "localhost:3000";
  return (head.get("x-forwarded-proto") ?? "http") + "://" + host;
}

/**
 * Every admin mutation goes through here, so the allowlist check and the audit
 * entry cannot be forgotten on one of them.
 */
export async function manageInvitations(
  _previous: ConsoleState,
  form: FormData,
): Promise<ConsoleState> {
  const admin = await currentAdmin();
  if (!admin)
    return { ...emptyConsole, message: "Your admin session has expired." };

  const intent = String(form.get("intent") ?? "");
  if (intent === "import")
    return importRows(admin.email, String(form.get("rows") ?? ""));
  if (intent === "reissue")
    return reissue(admin.email, String(form.get("id") ?? ""));
  if (intent === "revoke" || intent === "restore")
    return setActive(
      admin.email,
      String(form.get("id") ?? ""),
      intent === "restore",
    );
  return { ...emptyConsole, message: "Unknown action." };
}

async function importRows(actor: string, text: string): Promise<ConsoleState> {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.toLowerCase().startsWith("external_id"));
  if (!lines.length)
    return { ...emptyConsole, message: "Paste at least one row." };

  const { data: events } = await db().from("events").select("id, slug");
  const eventId = new Map((events ?? []).map((e) => [e.slug, e.id]));
  const wedding = eventId.get("wedding");
  if (!wedding)
    return {
      ...emptyConsole,
      message: "The wedding event is missing from the database.",
    };

  const problems: string[] = [];
  const links: string[] = [];
  const base = await origin();

  for (const [index, line] of lines.entries()) {
    const row = index + 1;
    const [
      externalId,
      name,
      relationship,
      subgroup,
      side,
      weddingCap,
      haldiCap,
    ] = line.split(",").map((cell) => cell.trim());

    if (!externalId || !name) {
      problems.push(`Row ${row}: an id and a name are required.`);
      continue;
    }
    const weddingAllowed = Number(weddingCap || 1);
    const haldiAllowed = Number(haldiCap || 0);
    if (!Number.isInteger(weddingAllowed) || weddingAllowed < 1) {
      problems.push(`Row ${row}: wedding capacity must be 1 or more.`);
      continue;
    }
    if (!Number.isInteger(haldiAllowed) || haldiAllowed < 0) {
      problems.push(`Row ${row}: Haldi capacity must be a whole number.`);
      continue;
    }

    const { data: existing } = await db()
      .from("invitations")
      .select("id")
      .eq("external_id", externalId)
      .maybeSingle();
    if (existing) {
      problems.push(
        `Row ${row}: ${externalId} already exists and was skipped.`,
      );
      continue;
    }

    const secret = newSecret();
    const { data: created, error } = await db()
      .from("invitations")
      .insert({
        external_id: externalId,
        token_hash: hashSecret(secret),
        display_name: name,
        relationship: (RELATIONSHIPS as readonly string[]).includes(
          relationship,
        )
          ? (relationship as (typeof RELATIONSHIPS)[number])
          : "other",
        subgroup: subgroup || null,
        side: (SIDES as readonly string[]).includes(side)
          ? (side as (typeof SIDES)[number])
          : null,
        active: true,
        deadline_at: null,
      })
      .select("id")
      .single();
    if (error || !created) {
      problems.push(`Row ${row}: could not be saved.`);
      continue;
    }

    // Wedding by default. Haldi only when this row asked for it.
    const permissions = [
      {
        invitation_id: created.id,
        event_id: wedding,
        allowed_count: weddingAllowed,
      },
    ];
    const haldi = eventId.get("haldi");
    if (haldiAllowed > 0 && haldi)
      permissions.push({
        invitation_id: created.id,
        event_id: haldi,
        allowed_count: haldiAllowed,
      });
    await db().from("invitation_events").insert(permissions);
    await audit(actor, "invitation.create", created.id, { externalId });
    links.push(`${externalId},${name},${base}/i/${secret}`);
  }

  revalidatePath("/admin/invitations");
  return {
    message: `${links.length} invitation${links.length === 1 ? "" : "s"} created. Copy the links now — they are not shown again.`,
    problems,
    links,
  };
}

async function reissue(actor: string, id: string): Promise<ConsoleState> {
  if (!id) return { ...emptyConsole, message: "Missing invitation." };
  const secret = newSecret();
  const { data, error } = await db()
    .from("invitations")
    .update({
      token_hash: hashSecret(secret),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("external_id, display_name")
    .single();
  if (error || !data)
    return { ...emptyConsole, message: "Could not reissue that link." };

  // The old link and every session opened with it stop working immediately.
  await db()
    .from("guest_sessions")
    .update({ revoked_at: new Date().toISOString() })
    .eq("invitation_id", id)
    .is("revoked_at", null);
  await audit(actor, "invitation.reissue", id);

  revalidatePath("/admin/invitations");
  return {
    message: "New link issued. The previous link no longer works.",
    problems: [],
    links: [
      `${data.external_id},${data.display_name},${await origin()}/i/${secret}`,
    ],
  };
}

async function setActive(
  actor: string,
  id: string,
  active: boolean,
): Promise<ConsoleState> {
  if (!id) return { ...emptyConsole, message: "Missing invitation." };
  await db()
    .from("invitations")
    .update({ active, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (!active)
    await db()
      .from("guest_sessions")
      .update({ revoked_at: new Date().toISOString() })
      .eq("invitation_id", id)
      .is("revoked_at", null);
  await audit(actor, active ? "invitation.restore" : "invitation.revoke", id);
  revalidatePath("/admin/invitations");
  return {
    ...emptyConsole,
    message: active ? "Invitation restored." : "Invitation revoked.",
  };
}
