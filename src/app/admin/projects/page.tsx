import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { StatusChip, Empty } from "@/components/ui";
import { SafeImg } from "@/components/safe-img";
import { reviewProject } from "@/app/actions/projects";
import { money, fmtDate, pct } from "@/lib/format";

export default async function Page() {
  const pending = (await db.execute(sql`select p.*, p.image_url "imageUrl", p.goal_cents "goalCents", p.budget_cents "budgetCents", p.est_completion "estCompletion", u.name organizer from projects p join users u on u.id=p.organizer_id where p.status='pending' order by p.created_at`)) as unknown as { id: number; title: string; summary: string; description: string; category: string; location: string; imageUrl: string | null; goalCents: number; budgetCents: number; timeline: string; estCompletion: Date; benefits: string; organizer: string }[];
  const all = (await db.execute(sql`select p.id, p.title, p.status, p.goal_cents "goalCents", p.budget_cents "budgetCents",
    coalesce((select sum(amount_cents) from contributions c where c.project_id=p.id and c.status='confirmed'),0)::int raised,
    coalesce((select sum(amount_cents) from contributions c where c.project_id=p.id and c.status='confirmed' and c.mode='live'),0)::int live,
    coalesce((select sum(amount_cents) from expenses e where e.project_id=p.id),0)::int spent,
    (select count(*)::int from expenses e where e.project_id=p.id and e.receipt_url is null and not e.is_sample) missing,
    (select count(*)::int from expenses e where e.project_id=p.id) "expCount"
    from projects p where p.status<>'pending' order by p.created_at desc`)) as unknown as { id: number; title: string; status: string; goalCents: number; budgetCents: number; raised: number; live: number; spent: number; missing: number; expCount: number }[];
  return (
    <div className="space-y-8">
      <section>
        <h2 className="h2 mb-3">Proposals awaiting review ({pending.length})</h2>
        {!pending.length && <Empty title="No proposals waiting" />}
        <div className="space-y-4">{pending.map((p) => (
          <div key={p.id} className="card grid gap-4 p-5 md:grid-cols-[200px_1fr]">
            <SafeImg src={p.imageUrl} alt="" className="aspect-[4/3] w-full rounded-xl object-cover" />
            <div>
              <p className="text-xs font-medium text-forest">{p.category} · by {p.organizer}</p>
              <Link href={`/projects/${p.id}`} className="text-lg font-semibold hover:underline">{p.title}</Link>
              <p className="muted text-sm">{p.summary}</p>
              <div className="mt-2 grid gap-2 text-sm sm:grid-cols-4"><span><span className="muted">Budget</span><br />{money(p.budgetCents)}</span><span><span className="muted">Goal</span><br />{money(p.goalCents)}</span><span><span className="muted">Timeline</span><br />{p.timeline}</span><span><span className="muted">Est. done</span><br />{fmtDate(p.estCompletion)}</span></div>
              {p.goalCents > p.budgetCents * 1.15 && <p className="mt-2 rounded-lg bg-amber-50 px-2 py-1 text-xs text-amber-900">Funding goal is more than 15% above the estimated budget. Check before approving.</p>}
              <p className="mt-2 text-sm"><b>Benefits:</b> {p.benefits}</p>
              <form className="mt-3 flex flex-wrap gap-2" action={reviewProject.bind(null, p.id, "approve")}>
                <input name="note" className="input !w-auto flex-1 !py-1.5" placeholder="Note to organizer (optional)" />
                <select name="status" className="input !w-auto !py-1.5"><option value="ongoing">Approve as ongoing</option><option value="upcoming">Approve as upcoming</option></select>
                <button className="btn-primary !py-1.5">Approve</button>
                <button formAction={reviewProject.bind(null, p.id, "reject")} className="btn-danger !py-1.5">Reject</button>
              </form>
            </div>
          </div>))}</div>
      </section>
      <section className="card overflow-hidden">
        <h2 className="h2 p-5 pb-3">All projects: contributions & spending</h2>
        <div className="overflow-x-auto"><table className="w-full text-sm">
          <thead className="bg-mist text-left text-xs uppercase text-charcoal/60"><tr><th className="px-5 py-2">Project</th><th className="px-2">Status</th><th className="px-2 text-right">Goal</th><th className="px-2 text-right">Raised (real)</th><th className="px-2 text-right">Spent</th><th className="px-2 text-right">Balance</th><th className="px-5">Docs</th></tr></thead>
          <tbody className="divide-y divide-black/5">{all.map((p) => (
            <tr key={p.id}>
              <td className="px-5 py-2.5"><Link className="hover:underline" href={`/projects/${p.id}/transparency`}>{p.title}</Link></td><td className="px-2"><StatusChip status={p.status} /></td>
              <td className="px-2 text-right">{money(p.goalCents)}</td><td className="px-2 text-right">{money(p.raised)} <span className="muted">({money(p.live)})</span><br /><span className="muted text-xs">{pct(p.raised, p.goalCents)}%</span></td>
              <td className={`px-2 text-right ${p.spent > p.raised ? "text-red-600" : ""}`}>{money(p.spent)}</td><td className="px-2 text-right">{money(p.raised - p.spent)}</td>
              <td className="px-5 text-xs">{p.expCount} expenses{p.missing > 0 && <span className="text-red-600"> · {p.missing} missing receipts</span>}</td>
            </tr>))}</tbody>
        </table></div>
      </section>
    </div>
  );
}
