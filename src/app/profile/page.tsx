import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireUser } from "@/lib/auth";
import { ProfileTabs } from "@/components/section-tabs";
import { Avatar, StatusChip, TestBadge, Stars } from "@/components/ui";
import { money, fmtDate, timeAgo } from "@/lib/format";
import { Settings, Eye } from "lucide-react";

export const metadata = { title: "Your profile" };
type Row = Record<string, unknown>;
export default async function Page() {
  const me = await requireUser();
  const q = (s: ReturnType<typeof sql>) => db.execute(s) as unknown as Promise<Row[]>;
  const [contribs, saved, appts, posts, comments, reviews, proposals, rsvps, notes, badges, hours] = await Promise.all([
    q(sql`select c.id, c.amount_cents a, c.mode, c.status, c.created_at t, p.title, p.id pid from contributions c join projects p on p.id=c.project_id where c.user_id=${me.id} order by c.created_at desc limit 5`),
    q(sql`select p.id, p.name, s.list_name l from saved_contacts s join providers p on p.id=s.provider_id where s.user_id=${me.id} order by s.created_at desc limit 5`),
    q(sql`select a.id, a.status, p.name, a.updated_at t from appointments a join providers p on p.id=a.provider_id where a.user_id=${me.id} order by a.updated_at desc limit 5`),
    q(sql`select id, body, created_at t from posts where author_id=${me.id} and status='visible' order by created_at desc limit 5`),
    q(sql`select c.id, c.body, c.post_id pid, c.created_at t from comments c where c.author_id=${me.id} and c.status='visible' order by c.created_at desc limit 5`),
    q(sql`select r.id, r.rating, p.name, p.id pid from reviews r join providers p on p.id=r.provider_id where r.user_id=${me.id} and r.status='visible' order by r.created_at desc limit 5`),
    q(sql`select id, title, status from projects where organizer_id=${me.id} order by created_at desc limit 5`),
    q(sql`select e.id, e.title, e.starts_at t from rsvps r join events e on e.id=r.event_id where r.user_id=${me.id} and e.starts_at>now() order by e.starts_at limit 5`),
    q(sql`select id, title, link, read_at r, created_at t from notifications where user_id=${me.id} order by created_at desc limit 5`),
    q(sql`select a.icon, a.name from user_achievements ua join achievements a on a.id=ua.achievement_id where ua.user_id=${me.id}`),
    q(sql`select coalesce(sum(hours_logged),0)::int h from volunteer_signups where user_id=${me.id} and status='completed'`),
  ]);
  return (
    <div>
      <div className="card mb-6 flex flex-col items-center gap-4 p-6 text-center md:flex-row md:text-left">
        <Avatar name={me.name} src={me.avatarUrl} size={88} />
        <div className="flex-1">
          <h1 className="text-2xl font-semibold">{me.name}</h1>
          <p className="muted text-sm">{me.neighborhood}{me.blockNumber ? ` · Block ${me.blockNumber}` : ""} · {me.residencyStatus === "resident" ? "Residency confirmed" : me.residencyStatus === "preliminary" ? "Browser check only" : "Residency not checked"} · since {fmtDate(me.createdAt)}</p>
          {me.bio && <p className="mt-2 max-w-xl">{me.bio}</p>}
          <div className="mt-2 flex flex-wrap justify-center gap-1 md:justify-start">{badges.map((b) => <span key={String(b.name)} className="chip bg-beige" title={String(b.name)}>{String(b.icon)} {String(b.name)}</span>)}</div>
        </div>
        <div className="flex flex-wrap gap-2"><Link href={`/residents/${me.id}`} className="btn-secondary"><Eye size={16} /> Public view</Link><Link href="/verify" className="btn-secondary">Privacy shield</Link><Link href="/profile/settings" className="btn-secondary"><Settings size={16} /> Edit</Link></div>
      </div>
      <ProfileTabs active="dashboard" />
      <p className="muted mb-4 text-sm">Your private dashboard. Only you can see this page.</p>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <section className="card p-5 md:col-span-2">
          <h2 className="font-semibold">About me</h2>
          <p className="mt-2 max-w-2xl leading-relaxed">{me.bio || "You have not written an about-me yet. A short bio is enough. Leave the street out."}</p>
          <Link href="/profile/settings#about" className="btn-secondary mt-4">Edit about me</Link>
        </section>
        <Box title="My contributions" href="/projects/mine" empty={!contribs.length}>{contribs.map((c) => <li key={String(c.id)} className="flex items-center justify-between gap-2"><Link href={`/projects/${c.pid}`} className="relative z-10 truncate hover:underline">{String(c.title)}</Link><span className="relative z-10 flex shrink-0 items-center gap-1"><TestBadge mode={String(c.mode)} /> {money(Number(c.a))}</span></li>)}</Box>
        <Box title="Saved providers" href="/helper/saved" empty={!saved.length}>{saved.map((s) => <li key={String(s.id)}><Link href={`/helper/providers/${s.id}`} className="relative z-10 hover:underline">{String(s.name)}</Link> <span className="muted">· {String(s.l)}</span></li>)}</Box>
        <Box title="Appointments" href="/helper/appointments" empty={!appts.length}>{appts.map((a) => <li key={String(a.id)} className="flex justify-between gap-2"><span className="truncate">{String(a.name)}</span><StatusChip status={String(a.status)} /></li>)}</Box>
        <Box title="Upcoming RSVPs" href="/community/events" empty={!rsvps.length}>{rsvps.map((r) => <li key={String(r.id)}><Link href={`/community/events/${r.id}`} className="relative z-10 hover:underline">{String(r.title)}</Link> <span className="muted">· {fmtDate(r.t as Date)}</span></li>)}</Box>
        <Box title="My posts" empty={!posts.length}>{posts.map((p) => <li key={String(p.id)}><Link href={`/community/post/${p.id}`} className="line-clamp-1 hover:underline">{String(p.body)}</Link></li>)}</Box>
        <Box title="My comments" empty={!comments.length}>{comments.map((c) => <li key={String(c.id)}><Link href={`/community/post/${c.pid}`} className="line-clamp-1 hover:underline">“{String(c.body)}”</Link></li>)}</Box>
        <Box title="My reviews" empty={!reviews.length}>{reviews.map((r) => <li key={String(r.id)} className="flex items-center justify-between"><Link href={`/helper/providers/${r.pid}`} className="hover:underline">{String(r.name)}</Link><Stars value={Number(r.rating)} size={12} /></li>)}</Box>
        <Box title="Project submissions" href="/projects/mine" empty={!proposals.length}>{proposals.map((p) => <li key={String(p.id)} className="flex justify-between gap-2"><Link href={`/projects/${p.id}`} className="relative z-10 truncate hover:underline">{String(p.title)}</Link><StatusChip status={String(p.status)} /></li>)}</Box>
        <Box title="Notifications" href="/notifications" empty={!notes.length}>{notes.map((n) => <li key={String(n.id)}><Link href={String(n.link ?? "/notifications")} className={`relative z-10 ${n.r ? "muted" : "font-medium"}`}>{String(n.title)}</Link> <span className="muted text-xs">{timeAgo(n.t as Date)}</span></li>)}</Box>
        <section className="card p-5"><h2 className="font-semibold">Volunteer hours</h2><p className="mt-2 text-3xl font-semibold">{Number(hours[0]?.h ?? 0)}</p><Link href="/community/volunteer" className="link text-sm">Find opportunities</Link></section>
        <section className="card p-5"><h2 className="font-semibold">Account settings</h2><p className="muted mt-1 text-sm">About me, privacy, notification settings, and deleting the account.</p><Link href="/profile/settings" className="btn-secondary mt-3">Open settings</Link></section>
      </div>
    </div>
  );
}

function Box({ title, href, children, empty }: { title: string; href?: string; children: React.ReactNode; empty: boolean }) {
  return (
    <section className="card relative p-5 transition hover:shadow-lg">
      {href && <Link href={href} className="absolute inset-0 rounded-3xl" aria-label={title} />}
      <div className="relative mb-3 flex items-center justify-between"><h2 className="font-semibold">{title}</h2>{href && <span className="text-sm font-semibold text-forest">Open</span>}</div>
      {empty ? <p className="relative muted text-sm">Nothing here yet.</p> : <ul className="relative space-y-2 text-sm">{children}</ul>}
    </section>
  );
}
