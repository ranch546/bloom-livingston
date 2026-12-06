import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireUser } from "@/lib/auth";
import { upcomingEvents } from "@/lib/queries";
import { CommunityTabs } from "@/components/section-tabs";
import { PageHeader, Empty } from "@/components/ui";
import { EventCard } from "@/components/cards";
import { EVENT_TYPES } from "@/lib/constants";
import { Plus } from "lucide-react";

export const metadata = { title: "Events" };
export default async function Page({ searchParams }: { searchParams: Promise<{ type?: string; month?: string }> }) {
  const me = await requireUser();
  const sp = await searchParams;
  const type = EVENT_TYPES.find((t) => t === sp.type);
  const all = await upcomingEvents(me.id, 100, true);
  const list = type ? all.filter((e) => e.type === type) : all;
  const base = sp.month ? new Date(sp.month + "-01T12:00:00") : new Date();
  const y = base.getFullYear(), m = base.getMonth();
  const first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate();
  const monthEvents = (await db.execute(sql`select id, title, starts_at "startsAt" from events where status='approved' and starts_at >= ${first.toISOString()} and starts_at < ${new Date(y, m + 1, 1).toISOString()}`)) as unknown as { id: number; title: string; startsAt: Date }[];
  const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  return (
    <div>
      <PageHeader title="Events" subtitle="Gatherings, meetings, fundraisers and celebrations near you."><Link href="/community/events/new" className="btn-primary"><Plus size={16} /> Create event</Link></PageHeader>
      <CommunityTabs active="events" />
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div>
          <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
            <Link href="/community/events" className={`chip shrink-0 !px-3 !py-1.5 !text-sm ${!type ? "bg-forest text-white" : "border border-black/10 bg-white"}`}>All</Link>
            {EVENT_TYPES.map((t) => <Link key={t} href={`/community/events?type=${encodeURIComponent(t)}`} className={`chip shrink-0 !px-3 !py-1.5 !text-sm ${type === t ? "bg-forest text-white" : "border border-black/10 bg-white"}`}>{t}</Link>)}
          </div>
          {list.length ? <div className="grid gap-4 sm:grid-cols-2">{list.map((e) => <EventCard key={e.id} e={e} />)}</div> : <Empty title="No upcoming events" />}
        </div>
        <aside className="card h-fit p-4">
          <div className="mb-3 flex items-center justify-between">
            <Link href={`/community/events?month=${ym(new Date(y, m - 1, 1))}`} className="btn-ghost !px-2" aria-label="Previous month">‹</Link>
            <p className="font-semibold">{first.toLocaleString("en-US", { month: "long", year: "numeric" })}</p>
            <Link href={`/community/events?month=${ym(new Date(y, m + 1, 1))}`} className="btn-ghost !px-2" aria-label="Next month">›</Link>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i} className="muted py-1">{d}</span>)}
            {Array.from({ length: first.getDay() }).map((_, i) => <span key={`b${i}`} />)}
            {Array.from({ length: days }).map((_, i) => {
              const ev = monthEvents.filter((e) => new Date(e.startsAt).getDate() === i + 1);
              const today = new Date().toDateString() === new Date(y, m, i + 1).toDateString();
              return ev.length ? (
                <Link key={i} href={`/community/events/${ev[0].id}`} title={ev.map((e) => e.title).join(", ")} className="grid aspect-square place-items-center rounded-lg bg-forest font-semibold text-white hover:bg-forest-dark">{i + 1}</Link>
              ) : <span key={i} className={`grid aspect-square place-items-center rounded-lg ${today ? "ring-1 ring-forest" : ""}`}>{i + 1}</span>;
            })}
          </div>
          <ul className="mt-4 space-y-1 text-sm">{monthEvents.sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt)).map((e) => <li key={e.id}><Link href={`/community/events/${e.id}`} className="hover:text-forest"><b>{new Date(e.startsAt).getDate()}</b> · {e.title}</Link></li>)}</ul>
        </aside>
      </div>
    </div>
  );
}
