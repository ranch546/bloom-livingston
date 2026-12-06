import "server-only";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "./schema";
import { ensureLivingBlock } from "./ensure";

const dataDir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".pglite-data");
const g = globalThis as unknown as { __pglite?: PGlite };
const client = g.__pglite ?? new PGlite(dataDir);
if (process.env.NODE_ENV !== "production") g.__pglite = client;

const raw = drizzle(client, { schema, casing: "snake_case" });
const origExecute = raw.execute.bind(raw);

/** PGlite returns { rows }; postgres-js returned a row array. Normalize so existing queries keep working. */
raw.execute = (async (query: Parameters<typeof origExecute>[0]) => {
  const res = await origExecute(query);
  if (Array.isArray(res)) return res;
  return ((res as { rows?: unknown[] }).rows ?? []) as unknown as typeof res;
}) as typeof raw.execute;

let ready: Promise<void> | null = null;
export function readyDb() {
  ready ??= ensureLivingBlock(client).catch((err) => {
    ready = null;
    throw err;
  });
  return ready;
}

export const db = raw;
export { schema };
