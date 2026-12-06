import { sql } from "drizzle-orm";
import { db } from "@/db";
import { getUser } from "@/lib/auth";

export async function GET(req: Request) {
  const u = await getUser();
  if (!u || u.role !== "admin") return new Response("Forbidden", { status: 403 });
  const mode = new URL(req.url).searchParams.get("mode");
  const rows = (await db.execute(sql`select t.id, t.created_at, p.title project, t.kind, t.mode, t.amount_cents, t.contribution_id, t.expense_id, t.actor_id, t.note from transactions t join projects p on p.id=t.project_id ${mode ? sql`where t.mode=${mode}` : sql``} order by t.id`)) as unknown as Record<string, unknown>[];
  const esc = (v: unknown) => { const s = v == null ? "" : v instanceof Date ? v.toISOString() : String(v); return /[",\n]/.test(s) || /^[=+\-@]/.test(s) ? `"${s.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"` : s; };
  const head = ["id", "created_at", "project", "kind", "mode", "amount_cents", "contribution_id", "expense_id", "actor_id", "note"];
  const csv = [head.join(","), ...rows.map((r) => head.map((h) => esc(r[h])).join(","))].join("\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv", "Content-Disposition": `attachment; filename="blockbridge-ledger${mode ? `-${mode}` : ""}.csv"` } });
}
