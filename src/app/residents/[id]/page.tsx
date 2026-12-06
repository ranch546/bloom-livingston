import Link from "next/link";
import { notFound } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { Lock, MessageCircle } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { feedPosts } from "@/lib/queries";
import { Avatar, Stars } from "@/components/ui";
import { PostCard } from "@/components/post-card";
import { ActionForm, Submit } from "@/components/action-form";
import { appreciate } from "@/app/actions/profile";
import { blockUser } from "@/app/actions/community";
import { ReportButton } from "@/components/report-button";
import { fmtDate } from "@/lib/format";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const u = await db.query.users.findFirst({ where: eq(schema.users.id, id) });
  if (!u || u.status !== "active") notFound();
  const self = u.id === me.id;
  const visible = self || me.role === "admin" || u.privacy.profileVisibility === "everyone" || (u.privacy.profileVisibility === "neighbors" && u.neighborhood === me.neighborhood);
  const canMsg = !self && (u.privacy.whoCanMessage === "everyone" || (u.privacy.whoCanMessage === "neighbors" && u.neighborhood === me.neighborhood));
  // Never expose email, phone, or contribution amounts here.
  if (!visible) return (
    <div className="card mx-auto max-w-md p-8 text-center"><Avatar name={u.name} size={72} /><h1 className="mt-3 text-xl font-semibold">{u.name}</h1><p className="muted mt-2 flex items-center justify-center gap-1 text-sm"><Lock size={14} /> This profile is private.</p></div>
  );
  const showAct = self || u.privacy.showActivity;
  const [badges, projectsSupported, reviews, volunteer, posts] = await Promise.all([
    showAct ? db.execute(sql`select a.icon, a.name, a.description from user_achievements ua join achievements a on a.id=ua.achievement_id where ua.user_id=${id}`) as unknown as Promise<{ icon: string; name: string; description: string }[]> : Promise.resolve([]),
    self || u.privacy.showContributions ? db.execute(sql`select distinct p.id, p.title from contributions c join projects p on p.id=c.project_id where c.user_id=${id} and c.status='confirmed' and not c.anonymous`) as unknown as Promise<{ id: number; title: string }[]> : Promise.resolve([]),
    showAct ? db.execute(sql`select r.rating, r.body, p.id, p.name from reviews r join providers p on p.id=r.provider_id where r.user_id=${id} and r.status='visible' order by r.created_at desc limit 5`) as unknown as Promise<{ rating: number; body: string; id: number; name: string }[]> : Promise.resolve([]),
    showAct ? db.execute(sql`select coalesce(sum(hours_logged),0)::int h, count(*)::int n from volunteer_signups where user_id=${id} and status='completed'`) as unknown as Promise<{ h: number; n: number }[]> : Promise.resolve([{ h: 0, n: 0 }]),
    showAct ? feedPosts(me.id, { authorId: id, limit: 5 }) : Promise.resolve([]),
  ]);
  return (
    <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
      <aside className="space-y-4">
        <div className="card p-6 text-center">
          <div className="flex justify-center"><Avatar name={u.name} src={u.avatarUrl} size={96} /></div>
          <h1 className="mt-3 text-xl font-semibold">{u.name}</h1>
          <p className="muted text-sm">{u.neighborhood}{u.blockNumber ? ` · Block ${u.blockNumber}` : ""}{u.residencyStatus === "resident" ? " · Confirmed resident" : ""}</p>
          <p className="muted text-xs">Neighbor since {fmtDate(u.createdAt)}</p>
          {u.bio && <p className="mt-3 text-sm">{u.bio}</p>}
          {canMsg && <Link href={`/messages/new?to=${u.id}`} className="btn-primary mt-4 w-full"><MessageCircle size={16} /> Message</Link>}
          {!self && <div className="mt-3 flex justify-center gap-3 text-xs"><form action={blockUser.bind(null, u.id)}><button className="muted hover:text-red-600">Block</button></form><ReportButton type="user" id={u.id} className="muted hover:text-red-600" /></div>}
        </div>
        {!self && (
          <ActionForm action={appreciate} resetOnSuccess className="card space-y-2 p-5">
            <p className="font-semibold">💚 Say thanks to {u.name.split(" ")[0]}</p>
            <input type="hidden" name="toUserId" value={u.id} />
            <textarea name="message" className="input" rows={2} maxLength={300} placeholder="Thanks for…" required />
            <Submit className="btn-secondary w-full">Send thank-you</Submit>
          </ActionForm>
        )}
      </aside>
      <div className="space-y-6">
        {showAct ? (
          <>
            <section className="card p-5"><h2 className="font-semibold">Community participation</h2>
              <div className="mt-3 grid grid-cols-3 gap-3 text-center"><div><p className="text-2xl font-semibold">{volunteer[0]?.h ?? 0}</p><p className="muted text-xs">volunteer hours</p></div><div><p className="text-2xl font-semibold">{projectsSupported.length}</p><p className="muted text-xs">projects supported</p></div><div><p className="text-2xl font-semibold">{reviews.length}</p><p className="muted text-xs">reviews</p></div></div>
              {badges.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{badges.map((b) => <span key={b.name} className="chip bg-beige !px-3 !py-1" title={b.description}>{b.icon} {b.name}</span>)}</div>}
            </section>
            {projectsSupported.length > 0 && <section className="card p-5"><h2 className="mb-2 font-semibold">Projects supported</h2><ul className="space-y-1 text-sm">{projectsSupported.map((p) => <li key={p.id}><Link className="link" href={`/projects/${p.id}`}>{p.title}</Link></li>)}</ul></section>}
            {reviews.length > 0 && <section className="card p-5"><h2 className="mb-2 font-semibold">Reviews written</h2><ul className="space-y-3 text-sm">{reviews.map((r, i) => <li key={i}><Link className="font-medium hover:underline" href={`/helper/providers/${r.id}`}>{r.name}</Link> <Stars value={r.rating} size={12} /><p className="muted">{r.body}</p></li>)}</ul></section>}
            <section className="space-y-4"><h2 className="h2">Recent posts</h2>{posts.map((p) => <PostCard key={p.id} post={p} me={me} compact />)}{!posts.length && <p className="muted text-sm">No posts yet.</p>}</section>
          </>
        ) : <div className="card p-6 text-sm"><p className="muted flex items-center gap-1"><Lock size={14} /> {u.name.split(" ")[0]} keeps their activity private.</p></div>}
      </div>
    </div>
  );
}
