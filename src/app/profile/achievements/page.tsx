import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireUser } from "@/lib/auth";
import { checkAchievements } from "@/lib/services";
import { ProfileTabs } from "@/components/section-tabs";
import { PageHeader, Avatar } from "@/components/ui";
import { fmtDate, timeAgo } from "@/lib/format";

export const metadata = { title: "Achievements" };
export default async function Page() {
  const me = await requireUser();
  await checkAchievements(me.id);
  const all = (await db.execute(sql`select a.id, a.icon, a.name, a.description, ua.awarded_at "awardedAt" from achievements a left join user_achievements ua on ua.achievement_id=a.id and ua.user_id=${me.id} order by ua.awarded_at is null, a.id`)) as unknown as { id: number; icon: string; name: string; description: string; awardedAt: Date | null }[];
  const thanks = (await db.execute(sql`select a.message, a.created_at "createdAt", u.id, u.name, u.avatar_url "avatarUrl" from appreciations a join users u on u.id=a.from_user_id where a.to_user_id=${me.id} order by a.created_at desc`)) as unknown as { message: string; createdAt: Date; id: number; name: string; avatarUrl: string | null }[];
  // Monthly highlights: participation only (posts, comments, volunteer hours, RSVPs, reviews, thank-yous received). Money is never counted.
  const highlights = (await db.execute(sql`
    select u.id, u.name, u.avatar_url "avatarUrl",
      (select count(*) from posts p where p.author_id=u.id and p.created_at>date_trunc('month', now()) and p.status='visible')
      + (select count(*) from comments c where c.author_id=u.id and c.created_at>date_trunc('month', now()) and c.status='visible')
      + 3*(select coalesce(sum(hours_logged),0) from volunteer_signups s where s.user_id=u.id and s.status='completed' and s.created_at>date_trunc('month', now()) - interval '60 days')
      + (select count(*) from rsvps r where r.user_id=u.id and r.created_at>date_trunc('month', now()))
      + 2*(select count(*) from reviews r where r.user_id=u.id and r.created_at>date_trunc('month', now()))
      + 2*(select count(*) from appreciations a where a.to_user_id=u.id) score
    from users u where u.status='active' and (u.privacy->>'showActivity')::boolean order by score desc limit 3`)) as unknown as { id: number; name: string; avatarUrl: string | null; score: number }[];
  const earned = all.filter((a) => a.awardedAt).length;
  return (
    <div>
      <PageHeader title="Achievements" subtitle="Recognition for showing up, helping out and sharing ideas. Never for how much you give." />
      <ProfileTabs active="achievements" />
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <section>
          <p className="muted mb-3 text-sm">{earned} of {all.length} earned</p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {all.map((a) => (
              <div key={a.id} className={`card p-5 text-center ${a.awardedAt ? "" : "opacity-50 grayscale"}`}>
                <div className="text-4xl">{a.icon}</div>
                <p className="mt-2 font-semibold">{a.name}</p>
                <p className="muted text-sm">{a.description}</p>
                <p className="mt-2 text-xs text-forest">{a.awardedAt ? `Earned ${fmtDate(a.awardedAt)}` : "Not yet earned"}</p>
              </div>
            ))}
          </div>
        </section>
        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="font-semibold">🌟 This month’s community contributors</h2>
            <p className="muted mb-3 text-xs">Based on posts, helpful comments, volunteer hours, events and thank-yous. Not money.</p>
            <ol className="space-y-3">{highlights.map((h, i) => <li key={h.id}><Link href={`/residents/${h.id}`} className="flex items-center gap-3"><span className="w-4 text-sm font-semibold text-forest">{i + 1}</span><Avatar name={h.name} src={h.avatarUrl} size={36} /><span className="font-medium">{h.name}</span></Link></li>)}</ol>
          </section>
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">💚 Thank-yous from neighbors</h2>
            <div className="space-y-3">
              {thanks.map((t, i) => <div key={i} className="rounded-xl bg-forest-light p-3 text-sm"><p>“{t.message}”</p><p className="muted mt-1 text-xs">— {t.name}, {timeAgo(t.createdAt)}</p></div>)}
              {!thanks.length && <p className="muted text-sm">When neighbors thank you, their notes appear here.</p>}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
