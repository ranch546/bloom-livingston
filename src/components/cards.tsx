import Link from "next/link";
import { MapPin, CalendarDays, Users, Clock, Star } from "lucide-react";
import { SafeImg } from "./safe-img";
import { Progress, StatusChip, VerifiedBadge, CommunityBadge, Stars } from "./ui";
import { money, pct, fmtDate } from "@/lib/format";
import type { ProjectCard as P } from "@/lib/queries";
import type { RankedProvider } from "@/lib/providers";

export function ProjectCard({ p }: { p: P }) {
  const percent = pct(p.raisedCents, p.goalCents);
  return (
    <Link href={`/projects/${p.id}`} className="card group flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="relative aspect-[4/3] overflow-hidden">
        <SafeImg src={p.imageUrl} alt={p.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <div className="absolute left-3 top-3"><StatusChip status={p.status} /></div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-medium text-forest">{p.category}</p>
        <h3 className="mt-1 font-semibold leading-snug">{p.title}</h3>
        <p className="muted mt-1 line-clamp-2 text-sm">{p.summary}</p>
        <p className="muted mt-2 flex items-center gap-1 text-xs"><MapPin size={12} /> {p.location}</p>
        <div className="mt-auto pt-4">
          <Progress value={percent} />
          <div className="mt-2 flex items-baseline justify-between text-sm">
            <span><b>{money(p.raisedCents)}</b> <span className="muted">of {money(p.goalCents)}</span></span>
            <span className="font-semibold text-forest">{percent}%</span>
          </div>
          <div className="muted mt-1 flex justify-between text-xs">
            <span>{p.goalCents > p.raisedCents ? `${money(p.goalCents - p.raisedCents)} to go` : "Fully funded 🎉"}</span>
            <span>{p.status === "completed" ? "Completed" : `Est. ${fmtDate(p.estCompletion)}`}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function ProviderCard({ p }: { p: RankedProvider }) {
  return (
    <Link href={`/helper/providers/${p.id}`} className="card group flex gap-4 p-4 transition hover:shadow-lg">
      <SafeImg src={p.imageUrl} alt={p.name} className="h-20 w-20 shrink-0 rounded-xl object-cover" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <h3 className="font-semibold leading-tight group-hover:underline">{p.name}</h3>
        </div>
        <p className="muted text-xs">{p.category} · {p.serviceArea}</p>
        <div className="mt-1 flex items-center gap-1.5 text-sm">
          {p.reviewCount ? <><Stars value={p.avgRating} /> <b>{p.avgRating.toFixed(1)}</b> <span className="muted">({p.reviewCount})</span></> : <span className="muted text-xs">No reviews yet</span>}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {p.tags?.includes("sheet-recommended") && <span className="chip border border-black/15 bg-white">Sheet: recommended</span>}
          {p.recCount > 0 && <CommunityBadge n={p.recCount} />}
          {p.verified && <VerifiedBadge note={p.verificationNote} />}
        </div>
      </div>
    </Link>
  );
}

export function EventCard({ e }: { e: { id: number; title: string; imageUrl: string | null; startsAt: Date; location: string; rsvpCount: number; going: boolean; type: string; status?: string } }) {
  const d = new Date(e.startsAt);
  return (
    <Link href={`/community/events/${e.id}`} className="card group flex flex-col overflow-hidden transition hover:shadow-lg">
      <div className="relative aspect-[16/9] overflow-hidden">
        <SafeImg src={e.imageUrl} alt={e.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <div className="absolute left-3 top-3 rounded-xl bg-white/95 px-2.5 py-1 text-center shadow">
          <p className="text-[10px] font-semibold uppercase text-red-500">{d.toLocaleString("en-US", { month: "short" })}</p>
          <p className="text-lg font-semibold leading-none">{d.getDate()}</p>
        </div>
        {e.going && <span className="chip absolute right-3 top-3 bg-forest text-white">You’re going</span>}
        {e.status === "pending" && <span className="chip absolute right-3 top-3 bg-amber-100 text-amber-800">Awaiting approval</span>}
      </div>
      <div className="p-4">
        <p className="text-xs font-medium text-forest">{e.type}</p>
        <h3 className="mt-0.5 font-semibold">{e.title}</h3>
        <p className="muted mt-1 flex items-center gap-1 text-xs"><CalendarDays size={12} /> {fmtDate(e.startsAt, true)}</p>
        <p className="muted flex items-center gap-1 text-xs"><MapPin size={12} /> {e.location}</p>
        <p className="muted mt-2 flex items-center gap-1 text-xs"><Users size={12} /> {e.rsvpCount} going</p>
      </div>
    </Link>
  );
}

export function VolunteerCard({ v }: { v: { id: number; title: string; imageUrl: string | null; startsAt: Date; hours: number; location: string; spots: number; signedUp: number; myStatus: string | null } }) {
  return (
    <Link href={`/community/volunteer/${v.id}`} className="card group flex gap-3 overflow-hidden p-3 transition hover:shadow-lg">
      <SafeImg src={v.imageUrl} alt={v.title} className="h-20 w-24 shrink-0 rounded-xl object-cover" />
      <div className="min-w-0">
        <h3 className="font-semibold leading-snug group-hover:underline">{v.title}</h3>
        <p className="muted flex items-center gap-1 text-xs"><CalendarDays size={12} /> {fmtDate(v.startsAt, true)}</p>
        <p className="muted flex items-center gap-1 text-xs"><Clock size={12} /> {v.hours}h · {Math.max(0, v.spots - v.signedUp)} spots left</p>
        {v.myStatus === "signed_up" && <span className="chip mt-1 bg-forest-light text-forest">Signed up</span>}
      </div>
    </Link>
  );
}

export { Star };
