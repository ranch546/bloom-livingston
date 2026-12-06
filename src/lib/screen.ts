import "server-only";
import { eq, sql } from "drizzle-orm";
import { db, readyDb, schema } from "@/db";
import { moderateText } from "./moderate";
import { audit, notifyMany } from "./services";

export type Gate = { publish: true; status: "visible" | "held"; note?: string } | { publish: false; error: string };

async function strikes(userId: number) {
  const rows = (await db.execute(sql`select count(*)::int n from audit_log where actor_id=${userId} and action='moderation.block' and created_at > now() - interval '30 days'`)) as unknown as { n: number }[];
  return Number(rows[0]?.n ?? 0);
}

async function tellAdmins(title: string, link = "/admin/moderation") {
  const admins = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.role, "admin"));
  await notifyMany(admins.map((a) => a.id), "admin", title, undefined, link);
}

/** Check user-generated text before it is public. Does not store images. */
export async function screen(userId: number, text: string, surface: string, hold: "store" | "drop" = "store"): Promise<Gate> {
  await readyDb();
  const result = moderateText(text);
  const excerpt = text.replace(/\s+/g, " ").slice(0, 180);
  if (result.action === "allow") return { publish: true, status: "visible" };

  if (result.action === "warn") {
    await audit(userId, "moderation.warn", surface, undefined, `${result.category}: ${excerpt}`);
    return { publish: true, status: "visible", note: result.userMessage };
  }

  if (result.action === "support") {
    await audit(userId, "moderation.support", surface, undefined, `${result.category}: ${excerpt}`);
    await tellAdmins("A resident may need support. This is not a penalty.");
    return { publish: false, error: result.userMessage };
  }

  if (result.action === "hold") {
    await audit(userId, "moderation.hold", surface, undefined, `${result.category}: ${excerpt}`);
    await tellAdmins("Iris held something for review.");
    if (hold === "drop") return { publish: false, error: result.userMessage };
    return { publish: true, status: "held", note: result.userMessage };
  }

  await audit(userId, "moderation.block", surface, undefined, `${result.severity} ${result.category}: ${excerpt}`);
  const n = await strikes(userId);
  if (n >= 3) await tellAdmins(`Repeat blocks for a resident (${n} in 30 days). A person decides any suspension.`);
  return { publish: false, error: `${result.userMessage}${n >= 3 ? ` This is block ${n} in 30 days.` : ""} Appeal at the trust desk.` };
}
