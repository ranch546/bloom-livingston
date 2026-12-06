import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { MapPin, CalendarDays, Users, Receipt, MessageCircle, Send, CheckCircle2, Circle } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { loadProject } from "./data";
import { SafeImg } from "@/components/safe-img";
import { Progress, StatusChip, Avatar, TestBadge } from "@/components/ui";
import { ContributeBox } from "@/components/contribute-box";
import { ActionForm, Submit } from "@/components/action-form";
import { postUpdate, setProjectStatus } from "@/app/actions/projects";
import { joinDiscussion } from "@/app/actions/messages";
import { money, pct, fmtDate, timeAgo } from "@/lib/format";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ submitted?: string }> }) {
  const me = await requireUser();
  const { p, stats, organizer, canManage } = await loadProject((await params).id, me);
  const sp = await searchParams;
  const [updates, ms] = await Promise.all([
    db.select({ u: schema.projectUpdates, name: schema.users.name, avatar: schema.users.avatarUrl }).from(schema.projectUpdates).innerJoin(schema.users, eq(schema.users.id, schema.projectUpdates.authorId)).where(eq(schema.projectUpdates.projectId, p.id)).orderBy(desc(schema.projectUpdates.createdAt)),
    db.select().from(schema.milestones).where(eq(schema.milestones.projectId, p.id)).orderBy(schema.milestones.targetDate),
  ]);
  const percent = pct(stats.raised, p.goalCents);
  const fundable = ["ongoing", "upcoming"].includes(p.status);
  return (
    <div className="space-y-8">
      {sp.submitted && <div className="rounded-2xl bg-forest-light px-4 py-3 text-sm text-forest">Thanks! Your proposal was submitted. An admin will review it before it opens for contributions.</div>}
      {p.status === "pending" && <div className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">This proposal is awaiting admin approval and isn’t visible to other residents yet.</div>}
      {p.status === "rejected" && <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">This proposal wasn’t approved.{p.reviewNote && ` Admin note: ${p.reviewNote}`}</div>}
      <Link href="/projects" className="link text-sm">← All projects</Link>
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <div className="overflow-hidden rounded-3xl"><SafeImg src={p.imageUrl} alt={p.title} className="aspect-[16/9] w-full object-cover" /></div>
          <div>
            <div className="flex flex-wrap items-center gap-2"><StatusChip status={p.status} /><span className="text-sm font-medium text-forest">{p.category}</span></div>
            <h1 className="h1 mt-2">{p.title}</h1>
            <div className="muted mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
              <span className="flex items-center gap-1"><MapPin size={14} /> {p.location}</span>
              <span className="flex items-center gap-1"><CalendarDays size={14} /> {p.status === "completed" ? "Completed" : `Est. completion ${fmtDate(p.estCompletion)}`}</span>
              <span className="flex items-center gap-1"><Users size={14} /> {stats.backers} supporters</span>
            </div>
            <Link href={`/residents/${organizer.id}`} className="mt-4 inline-flex items-center gap-2 text-sm"><Avatar name={organizer.name} src={organizer.avatarUrl} size={28} /> Organized by <b>{organizer.name}</b></Link>
          </div>
          <div className="card p-6">
            <h2 className="h2 mb-2">About this project</h2>
            <p className="whitespace-pre-line leading-relaxed">{p.description}</p>
            <div className="mt-5 grid gap-4 border-t border-black/5 pt-5 sm:grid-cols-3 text-sm">
              <div><p className="muted">Estimated budget</p><p className="font-semibold">{money(p.budgetCents)}</p></div>
              <div><p className="muted">Timeline</p><p className="font-semibold">{p.timeline ?? "—"}</p></div>
              <div><p className="muted">Community benefits</p><p>{p.benefits}</p></div>
            </div>
          </div>
          {ms.length > 0 && (
            <div className="card p-6">
              <h2 className="h2 mb-3">Milestones</h2>
              <ol className="space-y-2">{ms.map((m) => <li key={m.id} className="flex items-center gap-2 text-sm">{m.completedAt ? <CheckCircle2 size={18} className="text-forest" /> : <Circle size={18} className="text-charcoal/30" />}<span className={m.completedAt ? "" : "muted"}>{m.title}</span><span className="muted ml-auto text-xs">{fmtDate(m.completedAt ?? m.targetDate)}</span></li>)}</ol>
            </div>
          )}
          <div className="card p-6">
            <h2 className="h2 mb-4">Organizer updates</h2>
            {canManage && (
              <ActionForm action={postUpdate} resetOnSuccess className="mb-6 space-y-2 rounded-2xl bg-mist p-4">
                <input type="hidden" name="projectId" value={p.id} />
                <textarea name="body" className="input" rows={3} placeholder="Share progress with supporters…" required />
                <div className="flex items-center gap-2"><input type="file" name="image" accept="image/*" className="text-sm" /><Submit className="btn-primary ml-auto">Post update</Submit></div>
              </ActionForm>
            )}
            <div className="space-y-5">
              {updates.map(({ u, name, avatar }) => (
                <article key={u.id} className="flex gap-3">
                  <Avatar name={name} src={avatar} size={36} />
                  <div className="min-w-0"><p className="text-sm"><b>{name}</b> <span className="muted">· {timeAgo(u.createdAt)}</span></p><p className="mt-1 whitespace-pre-line">{u.body}</p>{u.imageUrl && <SafeImg src={u.imageUrl} alt="Project update photo" className="mt-2 max-h-72 rounded-xl object-cover" />}</div>
                </article>
              ))}
              {!updates.length && <p className="muted text-sm">No updates yet.</p>}
            </div>
          </div>
        </div>
        <aside className="space-y-4">
          <div className="card sticky top-20 p-6">
            <p className="text-3xl font-semibold">{money(stats.raised)}</p>
            <p className="muted text-sm">raised of {money(p.goalCents)} goal</p>
            <Progress value={percent} className="mt-3" />
            <div className="mt-2 flex justify-between text-sm"><span className="font-semibold text-forest">{percent}% funded</span><span className="muted">{p.goalCents > stats.raised ? `${money(p.goalCents - stats.raised)} remaining` : "Goal reached"}</span></div>
            {stats.nonLive > 0 && <div className="mt-3"><TestBadge mode="sample" /> <span className="muted text-xs">{money(stats.nonLive)} of this total is sample/test money, not real funds.</span></div>}
            {fundable ? <ContributeBox projectId={p.id} /> : <p className="muted mt-4 rounded-xl bg-mist p-3 text-sm">{p.status === "completed" ? "This project is complete — thank you to everyone who helped!" : "This project isn’t accepting contributions yet."}</p>}
            <div className="mt-4 grid gap-2">
              <Link href={`/projects/${p.id}/transparency`} className="btn-secondary"><Receipt size={16} /> Where the money goes</Link>
              {fundable || p.status === "completed" ? <form action={joinDiscussion.bind(null, "project", p.id)}><button className="btn-secondary w-full"><MessageCircle size={16} /> Join project discussion</button></form> : null}
              <Link href={`/messages/new?shareType=project&shareId=${p.id}`} className="btn-ghost"><Send size={16} /> Share with a neighbor</Link>
            </div>
            {canManage && !["pending", "rejected"].includes(p.status) && (
              <div className="mt-4 border-t border-black/5 pt-4">
                <p className="muted mb-2 text-xs font-medium uppercase">Organizer tools</p>
                <div className="flex flex-wrap gap-2">
                  {(["upcoming", "ongoing", "completed"] as const).filter((s) => s !== p.status).map((s) => <form key={s} action={setProjectStatus.bind(null, p.id, s)}><button className="btn-secondary !py-1.5 text-xs capitalize">Mark {s}</button></form>)}
                  <Link href={`/projects/${p.id}/transparency#manage`} className="btn-secondary !py-1.5 text-xs">Add expense / milestone</Link>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
