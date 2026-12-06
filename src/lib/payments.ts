import "server-only";
import Stripe from "stripe";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { notify, notifyMany, checkAchievements, audit } from "./services";
import { money } from "./format";

const { contributions, transactions, projects } = schema;

/** Payment mode: Stripe (test or live) when a key is configured, otherwise the built-in simulator. */
export function paymentConfig() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return { provider: "simulator" as const, mode: "simulated" as const };
  const live = key.startsWith("sk_live_");
  if (live && process.env.ALLOW_LIVE_PAYMENTS !== "true") throw new Error("Live Stripe key found but ALLOW_LIVE_PAYMENTS is not 'true'. Refusing to take real payments.");
  return { provider: "stripe" as const, mode: live ? ("live" as const) : ("test" as const) };
}
export function stripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY!);
}

/** Idempotently confirm a pending contribution and write the ledger entry. */
export async function confirmContribution(id: number, providerRef?: string) {
  const [c] = await db.update(contributions).set({ status: "confirmed", confirmedAt: new Date(), providerRef: providerRef ?? undefined })
    .where(and(eq(contributions.id, id), eq(contributions.status, "pending"))).returning();
  if (!c) return null; // already handled
  await db.insert(transactions).values({ projectId: c.projectId, kind: "contribution", amountCents: c.amountCents, mode: c.mode, contributionId: c.id, actorId: c.userId, note: `${c.provider} ${providerRef ?? ""}`.trim() });
  await audit(c.userId, "contribution.confirmed", "contribution", c.id, `${c.mode} ${c.amountCents}`);
  const p = await db.query.projects.findFirst({ where: eq(projects.id, c.projectId) });
  if (p) {
    await notify(c.userId, "funding", `Thank you! Your ${money(c.amountCents)} contribution is confirmed`, c.mode === "live" ? p.title : `${p.title} (${c.mode} payment — no real money moved)`, `/projects/${p.id}/confirmation/${c.id}`);
    await notify(p.organizerId, "funding", `New contribution to ${p.title}`, c.anonymous ? "An anonymous neighbor contributed." : undefined, `/projects/${p.id}/transparency`);
    // Funding milestone notifications to backers at 50% and 100%
    const [{ total }] = (await db.execute(sql`select coalesce(sum(amount_cents),0)::int total from contributions where project_id=${p.id} and status='confirmed'`)) as unknown as { total: number }[];
    const before = total - c.amountCents;
    for (const pctMark of [50, 100]) {
      const mark = (p.goalCents * pctMark) / 100;
      if (before < mark && total >= mark) {
        const backers = (await db.execute(sql`select distinct user_id id from contributions where project_id=${p.id} and status='confirmed'`)) as unknown as { id: number }[];
        await notifyMany(backers.map((b) => b.id), "funding", pctMark === 100 ? `${p.title} is fully funded! 🎉` : `${p.title} is halfway funded`, undefined, `/projects/${p.id}`);
      }
    }
  }
  await checkAchievements(c.userId);
  return c;
}

export async function failContribution(id: number) {
  await db.update(contributions).set({ status: "failed" }).where(and(eq(contributions.id, id), eq(contributions.status, "pending")));
}
