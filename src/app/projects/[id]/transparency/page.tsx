import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { CheckCircle2, Circle, FileText } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { loadProject } from "../data";
import { SafeImg } from "@/components/safe-img";
import { Progress, TestBadge } from "@/components/ui";
import { ActionForm, Submit } from "@/components/action-form";
import { addExpense, addMilestone, addPhoto, completeMilestone } from "@/app/actions/projects";
import { money, pct, fmtDate } from "@/lib/format";

export const metadata = { title: "Financial transparency" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const { p, stats, canManage } = await loadProject((await params).id, me);
  const [exp, ms, photos, recent, byMode] = await Promise.all([
    db.select().from(schema.expenses).where(eq(schema.expenses.projectId, p.id)).orderBy(desc(schema.expenses.spentOn)),
    db.select().from(schema.milestones).where(eq(schema.milestones.projectId, p.id)).orderBy(schema.milestones.targetDate),
    db.select().from(schema.projectPhotos).where(eq(schema.projectPhotos.projectId, p.id)),
    db.execute(sql`select c.id, c.amount_cents "amountCents", c.mode, c.confirmed_at "confirmedAt",
        case when c.anonymous or not (u.privacy->>'showContributions')::boolean then null else u.name end name
      from contributions c join users u on u.id=c.user_id where c.project_id=${p.id} and c.status='confirmed' order by c.confirmed_at desc limit 12`) as unknown as Promise<{ id: number; amountCents: number; mode: string; confirmedAt: Date; name: string | null }[]>,
    db.execute(sql`select mode, sum(amount_cents)::int total from contributions where project_id=${p.id} and status='confirmed' group by mode`) as unknown as Promise<{ mode: string; total: number }[]>,
  ]);
  const balance = stats.raised - stats.spent;
  return (
    <div className="space-y-8">
      <div>
        <Link href={`/projects/${p.id}`} className="link text-sm">← {p.title}</Link>
        <h1 className="h1 mt-2">Where the money goes</h1>
        <p className="muted mt-1">A full, itemized account of what’s been raised and spent on {p.title}.</p>
      </div>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[["Original funding goal", p.goalCents], ["Total collected", stats.raised], ["Spent so far", stats.spent], ["Remaining balance", balance]].map(([l, v]) => (
          <div key={l as string} className="card p-5"><p className="muted text-sm">{l}</p><p className="mt-1 text-2xl font-semibold">{money(v as number)}</p></div>
        ))}
      </section>
      <div className="card p-5">
        <div className="mb-2 flex justify-between text-sm"><span>Spent {pct(stats.spent, stats.raised)}% of funds collected</span><span className="muted">{pct(stats.raised, p.goalCents)}% of goal collected</span></div>
        <Progress value={pct(stats.spent, Math.max(stats.raised, 1))} />
        {byMode.some((m) => m.mode !== "live") && (
          <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-amber-900">
            Breakdown by payment type: {byMode.map((m) => <span key={m.mode} className="inline-flex items-center gap-1"><TestBadge mode={m.mode} />{m.mode === "live" && <span className="chip bg-forest-light text-forest">Real</span>} {money(m.total)}</span>)}
          </p>
        )}
      </div>
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-8">
          <section className="card overflow-hidden">
            <h2 className="h2 p-5 pb-3">Itemized expenses</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-mist text-left text-xs uppercase text-charcoal/60"><tr><th className="px-5 py-2">Date</th><th className="px-2 py-2">Item</th><th className="px-2 py-2">Vendor</th><th className="px-2 py-2 text-right">Amount</th><th className="px-5 py-2">Receipt</th></tr></thead>
                <tbody className="divide-y divide-black/5">
                  {exp.map((e) => (
                    <tr key={e.id}>
                      <td className="whitespace-nowrap px-5 py-3">{fmtDate(e.spentOn)}</td>
                      <td className="px-2 py-3">{e.description} {e.isSample && <TestBadge mode="sample" />}</td>
                      <td className="muted px-2 py-3">{e.vendor ?? "—"}</td>
                      <td className="px-2 py-3 text-right font-medium">{money(e.amountCents)}</td>
                      <td className="px-5 py-3">{e.receiptUrl ? <a href={e.receiptUrl} target="_blank" className="link inline-flex items-center gap-1"><FileText size={14} /> View</a> : <span className="muted text-xs">{e.isSample ? "Sample (none)" : "Missing"}</span>}</td>
                    </tr>
                  ))}
                  {!exp.length && <tr><td colSpan={5} className="muted px-5 py-6 text-center">No expenses yet.</td></tr>}
                </tbody>
                {exp.length > 0 && <tfoot><tr className="border-t border-black/10 font-semibold"><td className="px-5 py-3" colSpan={3}>Total spent</td><td className="px-2 py-3 text-right">{money(stats.spent)}</td><td /></tr></tfoot>}
              </table>
            </div>
          </section>
          {photos.length > 0 && (
            <section>
              <h2 className="h2 mb-3">Photos: before, after and completion</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {photos.map((ph) => (
                  <figure key={ph.id} className="card overflow-hidden">
                    <SafeImg src={ph.url} alt={ph.caption ?? `${ph.kind} photo`} className="aspect-[4/3] w-full object-cover" />
                    <figcaption className="p-3 text-sm"><span className="chip mr-2 bg-forest-light capitalize text-forest">{ph.kind}</span>{ph.caption}</figcaption>
                  </figure>
                ))}
              </div>
            </section>
          )}
          <section className="card p-5">
            <h2 className="h2 mb-3">Recent contributions</h2>
            <p className="muted mb-3 text-xs">Names appear only for residents who chose to show their contributions publicly.</p>
            <ul className="divide-y divide-black/5 text-sm">
              {recent.map((c) => <li key={c.id} className="flex items-center justify-between gap-2 py-2"><span>{c.name ?? "A neighbor"}</span><span className="flex items-center gap-2"><TestBadge mode={c.mode} /> <span className="font-medium">{money(c.amountCents)}</span> <span className="muted text-xs">{fmtDate(c.confirmedAt)}</span></span></li>)}
            </ul>
          </section>
        </div>
        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="h2 mb-3">Milestones</h2>
            <ol className="space-y-3">
              {ms.map((m) => (
                <li key={m.id} className="flex items-start gap-2 text-sm">
                  {canManage ? <form action={completeMilestone.bind(null, m.id)}><button aria-label={m.completedAt ? "Mark not done" : "Mark done"}>{m.completedAt ? <CheckCircle2 size={18} className="text-forest" /> : <Circle size={18} className="text-charcoal/30" />}</button></form>
                    : m.completedAt ? <CheckCircle2 size={18} className="text-forest" /> : <Circle size={18} className="text-charcoal/30" />}
                  <div><p className={m.completedAt ? "font-medium" : ""}>{m.title}</p><p className="muted text-xs">{m.completedAt ? `Done ${fmtDate(m.completedAt)}` : `Target ${fmtDate(m.targetDate)}`}</p></div>
                </li>
              ))}
              {!ms.length && <p className="muted text-sm">No milestones yet.</p>}
            </ol>
          </section>
          {canManage && (
            <section id="manage" className="space-y-4">
              <ActionForm action={addExpense} resetOnSuccess className="card space-y-2 p-5">
                <h3 className="font-semibold">Record an expense</h3>
                <input type="hidden" name="projectId" value={p.id} />
                <input name="description" className="input" placeholder="What was purchased" required />
                <input name="vendor" className="input" placeholder="Vendor" />
                <div className="grid grid-cols-2 gap-2"><input name="amount" type="number" step="0.01" min="0.01" className="input" placeholder="Amount $" required /><input name="spentOn" type="date" className="input" required /></div>
                <label className="label !mb-0 !mt-1">Receipt or invoice (required)</label>
                <input name="receipt" type="file" accept="image/*,application/pdf" className="text-sm" required />
                <Submit className="btn-primary w-full">Add expense</Submit>
              </ActionForm>
              <ActionForm action={addMilestone} resetOnSuccess className="card space-y-2 p-5">
                <h3 className="font-semibold">Add a milestone</h3>
                <input type="hidden" name="projectId" value={p.id} />
                <input name="title" className="input" placeholder="e.g. Permits approved" required />
                <input name="targetDate" type="date" className="input" />
                <Submit className="btn-secondary w-full">Add milestone</Submit>
              </ActionForm>
              <ActionForm action={addPhoto} resetOnSuccess className="card space-y-2 p-5">
                <h3 className="font-semibold">Add a project photo</h3>
                <input type="hidden" name="projectId" value={p.id} />
                <select name="kind" className="input"><option value="before">Before</option><option value="after">After</option><option value="completion">Completion</option></select>
                <input name="caption" className="input" placeholder="Caption" />
                <input name="photo" type="file" accept="image/*" className="text-sm" required />
                <Submit className="btn-secondary w-full">Upload photo</Submit>
              </ActionForm>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
