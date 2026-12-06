import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { openSlots, parseHours, type OpenSlot } from "./hours";

export async function withOpenSlots<T extends { id: number; hours?: unknown }>(rows: T[], opts?: { limit?: number }) {
  const ids = rows.map((r) => r.id);
  const takenRows = ids.length
    ? (await db.execute(sql`select provider_id "providerId", requested_slot slot from appointments where status in ('requested','confirmed') and provider_id in ${ids} and requested_slot is not null`)) as unknown as { providerId: number; slot: string }[]
    : [];
  const taken = new Map<number, Set<string>>();
  for (const row of takenRows) {
    const id = Number(row.providerId);
    const set = taken.get(id) ?? new Set<string>();
    if (row.slot) set.add(row.slot);
    taken.set(id, set);
  }
  return rows.map((row) => ({
    ...row,
    openSlots: openSlots(parseHours(row.hours), taken.get(row.id) ?? new Set()).slice(0, opts?.limit ?? 36) as OpenSlot[],
  }));
}
