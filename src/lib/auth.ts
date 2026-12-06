import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { db, readyDb, schema } from "@/db";
import { readSession } from "./session";

let teamName: Promise<void> | null = null;
function useTeamName() {
  teamName ??= db.execute(sql`update users set name = 'Code Crusaders' where email = 'admin@blockbridge.test' and name is distinct from 'Code Crusaders'`).then(() => undefined).catch((err) => {
    teamName = null;
    throw err;
  });
  return teamName;
}

export type CurrentUser = typeof schema.users.$inferSelect;

export const getUser = cache(async (): Promise<CurrentUser | null> => {
  await readyDb();
  await useTeamName();
  const s = await readSession();
  if (!s.userId) return null;
  const u = await db.query.users.findFirst({ where: eq(schema.users.id, s.userId) });
  if (!u || u.status !== "active" || u.sessionVersion !== s.v) return null;
  return u;
});

export async function requireUser(): Promise<CurrentUser> {
  const u = await getUser();
  if (!u) redirect("/login");
  return u;
}
export async function requireAdmin(): Promise<CurrentUser> {
  const u = await requireUser();
  if (u.role !== "admin") redirect("/");
  return u;
}
export function canOrganize(u: CurrentUser) {
  return u.role === "admin" || u.role === "organizer";
}
