import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireUser, canOrganize } from "@/lib/auth";
import { volunteerList } from "@/lib/queries";
import { CommunityTabs } from "@/components/section-tabs";
import { PageHeader, Empty, StatusChip } from "@/components/ui";
import { SafeImg } from "@/components/safe-img";
import { ActionForm, Submit } from "@/components/action-form";
import { createOpportunity } from "@/app/actions/events";
import { fmtDate } from "@/lib/format";
import { Clock, MapPin, Users } from "lucide-react";

export const metadata = { title: "Volunteering" };
export default async function Page() {
  const me = await requireUser();
  const list = await volunteerList(me.id, 50);
  const history = (await db.execute(sql`select s.id, s.status, s.hours_logged "hours", o.id "oppId", o.title, o.starts_at "startsAt" from volunteer_signups s join volunteer_opps o on o.id=s.opp_id where s.user_id=${me.id} and s.status<>'cancelled' order by o.starts_at desc`)) as unknown as { id: number; status: string; hours: number | null; oppId: number; title: string; startsAt: Date }[];
  const total = history.reduce((a, h) => a + (h.status === "completed" ? h.hours ?? 0 : 0), 0);
  return (
    <div>
      <PageHeader title="Volunteering" subtitle="Lend a hand. Every hour makes the neighborhood a little better." />
      <CommunityTabs active="volunteer" />
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {list.map((v) => (
            <Link key={v.id} href={`/community/volunteer/${v.id}`} className="card flex flex-col overflow-hidden transition hover:shadow-lg sm:flex-row">
              <SafeImg src={v.imageUrl} alt={v.title} className="aspect-[16/9] w-full object-cover sm:aspect-auto sm:w-56" />
              <div className="flex-1 p-5">
                <div className="flex items-start justify-between gap-2"><h3 className="text-lg font-semibold">{v.title}</h3>{v.myStatus === "signed_up" && <StatusChip status="signed_up" />}</div>
                <p className="muted mt-1 line-clamp-2 text-sm">{v.description}</p>
                <div className="muted mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  <span>{fmtDate(v.startsAt, true)}</span><span className="flex items-center gap-1"><Clock size={12} /> {v.hours}h</span>
                  <span className="flex items-center gap-1"><MapPin size={12} /> {v.location}</span><span className="flex items-center gap-1"><Users size={12} /> {Math.max(0, v.spots - v.signedUp)} of {v.spots} spots left</span>
                </div>
              </div>
            </Link>
          ))}
          {!list.length && <Empty title="No open opportunities right now" />}
        </div>
        <aside className="space-y-4">
          <div className="card p-5">
            <p className="muted text-sm">Your volunteer hours</p>
            <p className="text-3xl font-semibold">{total}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {history.map((h) => <li key={h.id} className="flex items-center justify-between gap-2"><Link href={`/community/volunteer/${h.oppId}`} className="truncate hover:underline">{h.title}</Link>{h.status === "completed" ? <span className="text-xs text-forest">{h.hours}h ✓</span> : <StatusChip status={h.status} />}</li>)}
              {!history.length && <li className="muted">Your volunteering history will appear here.</li>}
            </ul>
          </div>
          {canOrganize(me) && (
            <details className="card p-5">
              <summary className="cursor-pointer font-semibold">Post an opportunity</summary>
              <ActionForm action={createOpportunity} resetOnSuccess className="mt-3 space-y-2">
                <input name="title" className="input" placeholder="Title" required />
                <textarea name="description" className="input" rows={3} placeholder="What will volunteers do?" required />
                <input name="requirements" className="input" placeholder="Requirements (optional)" />
                <input name="location" className="input" placeholder="Location" required />
                <input name="startsAt" type="datetime-local" className="input" required />
                <div className="grid grid-cols-2 gap-2"><input name="hours" type="number" min={1} max={24} className="input" placeholder="Hours" required /><input name="spots" type="number" min={1} className="input" placeholder="Spots" required /></div>
                <input name="image" type="file" accept="image/*" className="text-sm" />
                <Submit className="btn-primary w-full">Post</Submit>
              </ActionForm>
            </details>
          )}
        </aside>
      </div>
    </div>
  );
}
