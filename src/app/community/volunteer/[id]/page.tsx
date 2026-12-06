import Link from "next/link";
import { notFound } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { SafeImg } from "@/components/safe-img";
import { Avatar, StatusChip } from "@/components/ui";
import { ToggleButton } from "@/components/toggle-button";
import { toggleSignup, logHours } from "@/app/actions/events";
import { fmtDate } from "@/lib/format";
import { Clock, MapPin, Users, ClipboardCheck } from "lucide-react";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const v = await db.query.volunteerOpps.findFirst({ where: eq(schema.volunteerOpps.id, id) });
  if (!v) notFound();
  const roster = (await db.execute(sql`select s.id, s.status, s.hours_logged "hours", u.id "userId", u.name, u.avatar_url "avatarUrl" from volunteer_signups s join users u on u.id=s.user_id where s.opp_id=${id} and s.status<>'cancelled' order by s.created_at`)) as unknown as { id: number; status: string; hours: number | null; userId: number; name: string; avatarUrl: string | null }[];
  const mine = roster.find((r) => r.userId === me.id);
  const manage = v.organizerId === me.id || me.role === "admin";
  const project = v.projectId ? await db.query.projects.findFirst({ where: eq(schema.projects.id, v.projectId) }) : null;
  return (
    <div className="space-y-6">
      <Link href="/community/volunteer" className="link text-sm">← Volunteering</Link>
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <SafeImg src={v.imageUrl} alt={v.title} className="aspect-[16/9] w-full rounded-3xl object-cover" />
          <h1 className="h1">{v.title}</h1>
          {project && <p className="text-sm">Supports <Link className="link" href={`/projects/${project.id}`}>{project.title}</Link></p>}
          <div className="card space-y-4 p-6">
            <p className="leading-relaxed">{v.description}</p>
            {v.requirements && <div className="rounded-xl bg-beige p-4 text-sm"><p className="flex items-center gap-1.5 font-semibold"><ClipboardCheck size={16} /> Requirements</p><p className="mt-1">{v.requirements}</p></div>}
          </div>
          {manage && (
            <section className="card p-6">
              <h2 className="h2 mb-3">Roster & hours</h2>
              <ul className="divide-y divide-black/5">
                {roster.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-3 py-2.5">
                    <Avatar name={r.name} src={r.avatarUrl} size={32} /><span className="flex-1 text-sm font-medium">{r.name}</span>
                    {r.status === "completed" ? <span className="text-sm text-forest">{r.hours}h logged ✓</span> : (
                      <form action={logHours.bind(null, r.id)} className="flex items-center gap-2"><input name="hours" type="number" min={0} max={24} defaultValue={v.hours} className="input !w-20 !py-1.5" aria-label="Hours" /><button className="btn-primary !py-1.5 text-xs">Mark completed</button></form>
                    )}
                  </li>
                ))}
                {!roster.length && <li className="muted py-2 text-sm">No sign-ups yet.</li>}
              </ul>
            </section>
          )}
        </div>
        <aside className="card h-fit space-y-3 p-5 text-sm">
          <p>{fmtDate(v.startsAt, true)}</p>
          <p className="flex items-center gap-2"><Clock size={16} className="text-forest" /> {v.hours} hours</p>
          <p className="flex items-center gap-2"><MapPin size={16} className="text-forest" /> {v.location}</p>
          <p className="flex items-center gap-2"><Users size={16} className="text-forest" /> {roster.length} of {v.spots} spots filled</p>
          {mine?.status === "completed" ? <StatusChip status="completed" /> : new Date(v.startsAt) > new Date() && <ToggleButton action={toggleSignup.bind(null, id)} on={!!mine} onLabel="✓ Signed up · Cancel" offLabel="Sign up" />}
          {mine && mine.status !== "completed" && <p className="muted text-xs">We’ll remind you the day before. The organizer logs your hours afterward.</p>}
        </aside>
      </div>
    </div>
  );
}
