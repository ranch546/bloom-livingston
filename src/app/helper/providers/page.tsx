import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { rankProviders } from "@/lib/providers";
import { HelperTabs } from "@/components/section-tabs";
import { PageHeader, Empty } from "@/components/ui";
import { ProviderCard } from "@/components/cards";
import { ActionForm, Submit } from "@/components/action-form";
import { suggestProvider } from "@/app/actions/providers";
import { PROVIDER_CATEGORIES } from "@/lib/constants";
import { Search } from "lucide-react";

export const metadata = { title: "Service directory" };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; sort?: string; stars?: string }> }) {
  const me = await requireUser();
  const sp = await searchParams;
  const category = PROVIDER_CATEGORIES.find((c) => c === sp.category);
  const sort = sp.sort === "score" || sp.sort === "recs" ? sp.sort : "rating";
  const stars = [1, 2, 3, 4, 5].find((n) => String(n) === sp.stars);
  const list = await rankProviders({ userId: me.id, category, q: sp.q, sort, stars });
  const qs = (o: Record<string, string | undefined>) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries({ q: sp.q, category, sort: sp.sort, stars: stars ? String(stars) : undefined, ...o })) if (v) p.set(k, v); return `/helper/providers?${p}`; };
  return (
    <div>
      <PageHeader title="RosyReviews" subtitle="The Livingston neighbor sheet. Phones are as shared. Demo ratings from 1 to 5 fill the shelf so you can filter. They are not the neighbor sheet. Plumbers shown here are labeled examples. Gynecologists and dermatologists stay empty until someone real is added." />
      <HelperTabs active="directory" />
      <form className="relative mb-4" action="/helper/providers">
        <Search size={18} className="muted absolute left-4 top-1/2 -translate-y-1/2" />
        <input name="q" defaultValue={sp.q} className="input !rounded-full !py-3 !pl-11" placeholder="Search plumbers, tutors, dog walkers…" />
        {category && <input type="hidden" name="category" value={category} />}
      </form>
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        <Link href={qs({ category: undefined })} className={`chip shrink-0 !px-3 !py-1.5 !text-sm ${!category ? "bg-forest text-white" : "border border-black/10 bg-white"}`}>All</Link>
        {PROVIDER_CATEGORIES.map((c) => <Link key={c} href={qs({ category: c })} className={`chip shrink-0 !px-3 !py-1.5 !text-sm ${category === c ? "bg-forest text-white" : "border border-black/10 bg-white"}`}>{c}</Link>)}
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="muted">Rating:</span>
        <Link href={qs({ stars: undefined })} className={`rounded-full px-3 py-1 ${!stars ? "bg-forest text-white" : "hover:bg-forest-light"}`}>Any</Link>
        {[5, 4, 3, 2, 1].map((n) => <Link key={n} href={qs({ stars: String(n) })} className={`rounded-full px-3 py-1 ${stars === n ? "bg-forest text-white" : "hover:bg-forest-light"}`}>{n} star{n === 1 ? "" : "s"}</Link>)}
      </div>
      <div className="mb-6 flex flex-wrap items-center gap-2 text-sm">
        <span className="muted">Sort:</span>
        {[["rating", "Highest rated"], ["score", "Best match"], ["recs", "Most recommended"]].map(([k, l]) => <Link key={k} href={qs({ sort: k === "rating" ? undefined : k })} className={`rounded-full px-3 py-1 ${sort === k ? "bg-forest text-white" : "hover:bg-forest-light"}`}>{l}</Link>)}
        <details className="ml-auto">
          <summary className="link cursor-pointer">How ranking works</summary>
          <div className="card absolute right-4 z-10 mt-2 max-w-sm p-4 text-xs leading-relaxed md:right-auto">
            <p className="font-semibold">Best match score</p>
            <p className="mt-1">45% community rating (smoothed so a single review can’t dominate), 25% number of neighbor recommendations (capped at 10), 15% share of reviews from the last 6 months, 15% relevance to your search.</p>
            <p className="mt-2"><b>Neighbor recs</b> and <b>reviews</b> come from residents. A “Sheet: recommended” chip is the yes-mark from the shared list, not a star rating. The <b>Verified</b> badge means a Bloom admin confirmed details. Businesses can’t pay for placement.</p>
          </div>
        </details>
      </div>
      {list.length ? <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{list.map((p) => <ProviderCard key={p.id} p={p} />)}</div> : <Empty title="No providers found">Try a different search, or suggest one below.</Empty>}
      <details className="card mt-10 p-5">
        <summary className="cursor-pointer font-semibold">Know a great local business that isn’t listed? Suggest it</summary>
        <ActionForm action={suggestProvider} resetOnSuccess className="mt-4 grid gap-3 md:grid-cols-2">
          <input name="name" className="input" placeholder="Business name" required />
          <select name="category" className="input">{PROVIDER_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          <textarea name="description" className="input md:col-span-2" rows={2} placeholder="What do they do? Why do you recommend them?" required />
          <input name="serviceArea" className="input" placeholder="Service area" required />
          <input name="phone" className="input" placeholder="Phone (optional)" />
          <input name="email" className="input" placeholder="Email (optional)" />
          <input name="website" className="input" placeholder="Website (optional)" />
          <div className="md:col-span-2 flex items-center gap-3"><input type="file" name="image" accept="image/*" className="text-sm" /><Submit className="btn-primary ml-auto">Suggest provider</Submit></div>
        </ActionForm>
      </details>
    </div>
  );
}
