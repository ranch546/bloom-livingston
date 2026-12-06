import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";

const dataDir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".pglite-data");
const sqlPath = path.join(process.cwd(), "drizzle/0000_cynical_harrier.sql");

async function main() {
  const pg = new PGlite(dataDir);
  await pg.waitReady;
  const already = await pg.query<{ n: number }>(
    `select count(*)::int as n from information_schema.tables where table_schema = 'public' and table_name = 'users'`,
  );
  if (already.rows[0]?.n) {
    console.log("PGlite schema already present.");
    await pg.close();
    return;
  }
  if (!existsSync(sqlPath)) throw new Error(`Missing ${sqlPath}`);
  const stmts = readFileSync(sqlPath, "utf8")
    .split("--> statement-breakpoint")
    .map((s) => s.trim())
    .filter(Boolean);
  for (const stmt of stmts) {
    await pg.exec(stmt);
  }
  console.log(`Applied ${stmts.length} migration statements to ${dataDir}`);
  await pg.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
