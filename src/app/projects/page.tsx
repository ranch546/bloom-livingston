import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { projectCards, fundTotals } from "@/lib/queries";
import { ProjectCard } from "@/components/cards";
import { ProjectTabs } from "@/components/section-tabs";
import { PageHeader, Progress, Empty } from "@/components/ui";
import { money, pct } from "@/lib/format";
import { PROJECT_CATEGORIES } from "@/lib/constants";
import { paymentConfig } from "@/lib/payments";

export const metadata = { title: "Projects" };
const sorts = [{ k: "popular", l: "Most popular" }, { k: "newest", l: "Newest" }, { k: "progress", l: "Funding progress" }];
const statuses = [{ k: "active", l: "Ongoing & upcoming", v: ["ongoing", "upcoming"] }, { k: "ongoing", l: "Ongoing", v: ["ongoing"] }, { k: "upcoming", l: "Upcoming", v: ["upcoming"] }, { k: "completed", l: "Completed", v: ["completed"] }, { k: "all", l: "All", v: ["ongoing", "upcoming", "completed"] }];

export default async function Page({ searchParams }: { searchParams: Promise<{ sort?: string; category?: string; status?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const sort = sp.sort ?? "popular";
  const st = statuses.find((s) => s.k === sp.status) ?? statuses[0];
  const category = PROJECT_CATEGORIES.find((c) => c === sp.category);
  const [list, t] = await Promise.all([projectCards({ status: st.v, category, sort }), fundTotals()]);
  const mode = paymentConfig().mode;
  const qs = (o: Record<string, string | undefined>) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries({ sort, category, status: st.k, ...o })) if (v) p.set(k, v); return `/projects?${p}`; };
  return (
    <div>
      <PageHeader title="Community Fund" subtitle="Neighbor-led projects, funded together, with every dollar accounted for." />
      <ProjectTabs active="discover" />
      {mode !== "live" && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <b>Test mode.</b> {mode === "simulated" ? "No payment provider is connected yet, so contributions go through a clearly-labeled simulator. No money moves." : "Payments run through Stripe in test mode. Use test card 4242 4242 4242 4242 — no real money moves."} Totals below include sample data.
        </div>
      )}
      <section className="card mb-8 grid gap-6 p-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="text-sm text-forest font-medium">Raised for active projects</p>
          <p className="text-3xl font-semibold">{money(t.raised_open)} <span className="muted text-base font-normal">of {money(t.goal_open)}</span></p>
          <Progress value={pct(t.raised_open, t.goal_open)} className="mt-3" />
        </div>
        <div><p className="muted text-sm">Spent with receipts</p><p className="text-2xl font-semibold">{money(t.spent)}</p></div>
        <div><p className="muted text-sm">Supporters · Completed</p><p className="text-2xl font-semibold">{t.backers} · {t.completed}</p></div>
      </section>
      <div className="mb-6 space-y-3">
        <div className="flex flex-wrap gap-2">
          {statuses.map((s) => <Link key={s.k} href={qs({ status: s.k })} className={`chip !px-3 !py-1.5 !text-sm border ${st.k === s.k ? "border-forest bg-forest text-white" : "border-black/10 bg-white"}`}>{s.l}</Link>)}
          <span className="mx-1 hidden w-px bg-black/10 md:block" />
          {sorts.map((s) => <Link key={s.k} href={qs({ sort: s.k })} className={`chip !px-3 !py-1.5 !text-sm border ${sort === s.k ? "border-forest bg-forest text-white" : "border-forest/15 bg-white"}`}>{s.l}</Link>)}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Link href={qs({ category: undefined })} className={`chip shrink-0 !px-3 !py-1.5 !text-sm ${!category ? "bg-forest-light text-forest" : "bg-white border border-black/10"}`}>All categories</Link>
          {PROJECT_CATEGORIES.map((c) => <Link key={c} href={qs({ category: c })} className={`chip shrink-0 !px-3 !py-1.5 !text-sm ${category === c ? "bg-forest-light text-forest" : "bg-white border border-black/10"}`}>{c}</Link>)}
        </div>
      </div>
      {list.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{list.map((p) => <ProjectCard key={p.id} p={p} />)}</div> : <Empty title="No projects match these filters" />}
    </div>
  );
}
