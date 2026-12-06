import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { TestBadge } from "@/components/ui";
import { money, fmtDate } from "@/lib/format";

export default async function Page({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const mode = (await searchParams).mode;
  const modes = ["live", "test", "simulated", "sample"];
  const m = modes.includes(mode ?? "") ? mode : undefined;
  const summary = (await db.execute(sql`select mode, kind, count(*)::int n, sum(amount_cents)::int total from transactions group by mode, kind order by mode, kind`)) as unknown as { mode: string; kind: string; n: number; total: number }[];
  const rows = (await db.execute(sql`select t.id, t.kind, t.amount_cents "amountCents", t.mode, t.created_at "createdAt", t.note, t.contribution_id "cid", t.expense_id "eid", p.id pid, p.title, u.name actor from transactions t join projects p on p.id=t.project_id left join users u on u.id=t.actor_id ${m ? sql`where t.mode=${m}` : sql``} order by t.id desc limit 300`)) as unknown as { id: number; kind: string; amountCents: number; mode: string; createdAt: Date; note: string | null; cid: number | null; eid: number | null; pid: number; title: string; actor: string | null }[];
  const pending = (await db.execute(sql`select count(*)::int n from contributions where status='pending' and created_at < now() - interval '1 hour'`)) as unknown as { n: number }[];
  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-4">
        {modes.map((md) => { const c = summary.filter((s) => s.mode === md); const inn = c.find((x) => x.kind === "contribution")?.total ?? 0; const out = c.find((x) => x.kind === "expense")?.total ?? 0; return (
          <Link key={md} href={`/admin/finance?mode=${md}`} className={`card p-5 hover:shadow-lg ${m === md ? "ring-2 ring-forest" : ""}`}>
            <p className="text-sm font-semibold capitalize">{md === "live" ? "Real money" : md}</p>
            <p className="mt-1 text-sm">In: <b>{money(inn)}</b></p><p className="text-sm">Out: <b>{money(out)}</b></p>
          </Link>); })}
      </section>
      {pending[0]?.n > 0 && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">{pending[0].n} contribution(s) have been pending for over an hour. These are not counted in any totals.</p>}
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 p-5 pb-3">
          <h2 className="h2">Transaction ledger</h2>
          <span className="muted text-xs">Append-only. Every confirmed contribution and expense is recorded here.</span>
          <div className="ml-auto flex gap-2"><Link href="/admin/finance" className="btn-ghost !py-1 text-xs">All</Link><a href={`/admin/finance/export${m ? `?mode=${m}` : ""}`} className="btn-secondary !py-1 text-xs">Export CSV</a></div>
        </div>
        <div className="overflow-x-auto"><table className="w-full text-sm">
          <thead className="bg-mist text-left text-xs uppercase text-charcoal/60"><tr><th className="px-5 py-2">#</th><th className="px-2">Date</th><th className="px-2">Project</th><th className="px-2">Type</th><th className="px-2">Mode</th><th className="px-2 text-right">Amount</th><th className="px-5">By / note</th></tr></thead>
          <tbody className="divide-y divide-black/5">{rows.map((t) => (
            <tr key={t.id}>
              <td className="muted px-5 py-2">{t.id}</td><td className="px-2 whitespace-nowrap">{fmtDate(t.createdAt, true)}</td>
              <td className="px-2"><Link className="hover:underline" href={`/projects/${t.pid}/transparency`}>{t.title}</Link></td>
              <td className="px-2 capitalize">{t.kind}</td><td className="px-2">{t.mode === "live" ? <span className="chip bg-forest-light text-forest">Real</span> : <TestBadge mode={t.mode} />}</td>
              <td className={`px-2 text-right font-medium ${t.kind === "expense" ? "text-red-600" : "text-forest"}`}>{t.kind === "expense" ? "−" : "+"}{money(t.amountCents)}</td>
              <td className="muted px-5 text-xs">{t.actor}{t.note && ` · ${t.note}`}</td>
            </tr>))}</tbody>
        </table></div>
      </section>
    </div>
  );
}
