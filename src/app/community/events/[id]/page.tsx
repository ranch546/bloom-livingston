import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq, sql } from "drizzle-orm";
import { CalendarDays, MapPin, Users, MessageCircle, Send } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { SafeImg } from "@/components/safe-img";
import { Avatar, StatusChip } from "@/components/ui";
import { ToggleButton } from "@/components/toggle-button";
import { ActionForm, Submit, ConfirmSubmit } from "@/components/action-form";
import { toggleRsvp, addEventPhoto, cancelEvent } from "@/app/actions/events";
import { joinDiscussion } from "@/app/actions/messages";
import { fmtDate } from "@/lib/format";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const e = await db.query.events.findFirst({ where: eq(schema.events.id, id) });
  if (!e || (e.status !== "approved" && e.status !== "cancelled" && e.organizerId !== me.id && me.role !== "admin")) notFound();
  const organizer = (await db.query.users.findFirst({ where: eq(schema.users.id, e.organizerId) }))!;
  const going = (await db.execute(sql`select u.id, u.name, u.avatar_url "avatarUrl", (u.privacy->>'showActivity')::boolean "public" from rsvps r join users u on u.id=r.user_id where r.event_id=${id} order by r.created_at`)) as unknown as { id: number; name: string; avatarUrl: string | null; public: boolean }[];
  const mine = going.some((g) => g.id === me.id);
  const photos = await db.select().from(schema.eventPhotos).where(eq(schema.eventPhotos.eventId, id));
  const past = new Date(e.startsAt) < new Date();
  const shown = going.filter((g) => g.public || g.id === me.id);
  const gcal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title)}&dates=${e.startsAt.toISOString().replace(/[-:]|\.\d{3}/g, "")}/${(e.endsAt ?? new Date(+e.startsAt + 7200_000)).toISOString().replace(/[-:]|\.\d{3}/g, "")}&location=${encodeURIComponent(e.location)}`;
  return (
    <div className="space-y-6">
      <Link href="/community/events" className="link text-sm">← All events</Link>
      {e.status !== "approved" && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">Status: <StatusChip status={e.status} /> {e.status === "pending" && "An admin will review this event before it’s published."}</p>}
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <SafeImg src={e.imageUrl} alt={e.title} className="aspect-[16/9] w-full rounded-3xl object-cover" />
          <div>
            <p className="text-sm font-medium text-forest">{e.type}</p>
            <h1 className="h1 mt-1">{e.title}</h1>
            <Link href={`/residents/${organizer.id}`} className="mt-3 inline-flex items-center gap-2 text-sm"><Avatar name={organizer.name} src={organizer.avatarUrl} size={28} /> Hosted by <b>{organizer.name}</b></Link>
          </div>
          <p className="card whitespace-pre-line p-6 leading-relaxed">{e.description}</p>
          <section className="card p-6">
            <h2 className="h2 mb-3">Photos</h2>
            {photos.length ? <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{photos.map((p) => <SafeImg key={p.id} src={p.url} alt="Event photo" className="aspect-square w-full rounded-xl object-cover" />)}</div> : <p className="muted text-sm">No photos yet.{past ? " Were you there? Share one!" : ""}</p>}
            <ActionForm action={addEventPhoto} resetOnSuccess className="mt-4 flex items-center gap-2">
              <input type="hidden" name="eventId" value={id} />
              <input type="file" name="photo" accept="image/*" required className="text-sm" />
              <Submit className="btn-secondary ml-auto">Upload photo</Submit>
            </ActionForm>
          </section>
        </div>
        <aside className="space-y-4">
          <div className="card space-y-3 p-5 text-sm">
            <p className="flex items-center gap-2"><CalendarDays size={16} className="text-forest" /> {fmtDate(e.startsAt, true)}{e.endsAt && ` – ${new Date(e.endsAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`}</p>
            <p className="flex items-center gap-2"><MapPin size={16} className="text-forest" /> {e.location}</p>
            <p className="flex items-center gap-2"><Users size={16} className="text-forest" /> {going.length} going{e.capacity && ` · ${Math.max(0, e.capacity - going.length)} spots left`}</p>
            {e.status === "approved" && !past && <ToggleButton action={toggleRsvp.bind(null, id)} on={mine} onLabel="✓ You’re going · Cancel RSVP" offLabel="RSVP" />}
            {mine && !past && <p className="muted text-xs">We’ll send you a reminder the day before.</p>}
            <div className="grid grid-cols-2 gap-2">
              <a href={gcal} target="_blank" rel="noopener noreferrer" className="btn-secondary !text-xs">Add to calendar</a>
              <Link href={`/messages/new?shareType=event&shareId=${id}`} className="btn-secondary !text-xs"><Send size={14} /> Share</Link>
            </div>
            {e.status === "approved" && <form action={joinDiscussion.bind(null, "event", id)}><button className="btn-ghost w-full"><MessageCircle size={16} /> Event discussion</button></form>}
            {(e.organizerId === me.id || me.role === "admin") && e.status !== "cancelled" && <form action={cancelEvent.bind(null, id)}><ConfirmSubmit className="btn-ghost w-full text-red-600" message="Cancel this event and notify everyone who RSVP’d?">Cancel event</ConfirmSubmit></form>}
          </div>
          <div className="card p-5">
            <p className="mb-3 font-semibold">Who’s going</p>
            <div className="flex flex-wrap gap-2">{shown.map((g) => <Link key={g.id} href={`/residents/${g.id}`} title={g.name}><Avatar name={g.name} src={g.avatarUrl} size={36} /></Link>)}</div>
            {going.length > shown.length && <p className="muted mt-2 text-xs">+{going.length - shown.length} neighbors who keep their activity private</p>}
          </div>
        </aside>
      </div>
    </div>
  );
}
