import "server-only";
import { notFound } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { CurrentUser } from "@/lib/auth";

export async function loadProject(idStr: string, me: CurrentUser) {
  const id = Number(idStr);
  if (!Number.isInteger(id)) notFound();
  const p = await db.query.projects.findFirst({ where: eq(schema.projects.id, id) });
  if (!p) notFound();
  const canManage = p.organizerId === me.id || me.role === "admin";
  if (["pending", "rejected"].includes(p.status) && !canManage) notFound();
  const [stats] = (await db.execute(sql`
    select coalesce(sum(amount_cents) filter (where status='confirmed'),0)::int raised,
      coalesce(sum(amount_cents) filter (where status='confirmed' and mode<>'live'),0)::int "nonLive",
      count(distinct user_id) filter (where status='confirmed')::int backers,
      (select coalesce(sum(amount_cents),0)::int from expenses where project_id=${id}) spent
    from contributions where project_id=${id}`)) as unknown as { raised: number; nonLive: number; backers: number; spent: number }[];
  const organizer = await db.query.users.findFirst({ where: eq(schema.users.id, p.organizerId), columns: { id: true, name: true, avatarUrl: true } });
  return { p, stats, organizer: organizer!, canManage };
}
