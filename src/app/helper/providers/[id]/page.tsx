import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, sql } from "drizzle-orm";
import { Phone, Mail, Globe, MapPin, Clock, ThumbsUp, Send, BadgeCheck, Users } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { rankProviders } from "@/lib/providers";
import { SafeImg } from "@/components/safe-img";
import { Stars, Avatar, TestBadge } from "@/components/ui";
import { ActionForm, Submit } from "@/components/action-form";
import { submitReview, saveContact, removeContact, toggleRecommend, requestAppointment } from "@/app/actions/providers";
import { ReportButton } from "@/components/report-button";
import { StarInput } from "@/components/star-input";
import { timeAgo } from "@/lib/format";
import { withOpenSlots } from "@/lib/calendar";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const p = await db.query.providers.findFirst({ where: eq(schema.providers.id, id) });
  if (!p || (p.status !== "active" && me.role !== "admin")) notFound();
  const [[stats], revs, saved, recd, myReview] = await Promise.all([
    rankProviders({ userId: me.id, ids: [id], limit: 1 }).then((r) => r.length ? r : [null]),
    db.execute(sql`select r.id, r.rating, r.body, r.created_at "createdAt", u.id "userId", u.name, u.avatar_url "avatarUrl" from reviews r join users u on u.id=r.user_id where r.provider_id=${id} and r.status='visible' order by r.created_at desc`) as unknown as Promise<{ id: number; rating: number; body: string; createdAt: Date; userId: number; name: string; avatarUrl: string | null }[]>,
    db.query.savedContacts.findFirst({ where: and(eq(schema.savedContacts.providerId, id), eq(schema.savedContacts.userId, me.id)) }),
    db.query.recommendations.findFirst({ where: and(eq(schema.recommendations.providerId, id), eq(schema.recommendations.userId, me.id)) }),
    db.query.reviews.findFirst({ where: and(eq(schema.reviews.providerId, id), eq(schema.reviews.userId, me.id)) }),
  ]);
  const lists = (await db.selectDistinct({ l: schema.savedContacts.listName }).from(schema.savedContacts).where(eq(schema.savedContacts.userId, me.id))).map((x) => x.l);
  const recommenders = (await db.execute(sql`select u.name from recommendations r join users u on u.id=r.user_id where r.provider_id=${id} and (u.privacy->>'showActivity')::boolean order by r.created_at desc limit 3`)) as unknown as { name: string }[];
  const open = (await withOpenSlots([{ id: p.id, hours: p.hours }], { limit: 84 }))[0]?.openSlots ?? [];
  const dist = [5, 4, 3, 2, 1].map((s) => ({ s, n: revs.filter((r) => r.rating === s).length }));

  return (
    <div className="space-y-6">
      <Link href="/helper/providers" className="link text-sm">← Directory</Link>
      {p.status !== "active" && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">This listing is hidden from residents (pending admin review).</p>}
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <div className="card overflow-hidden">
            <SafeImg src={p.imageUrl} alt={p.name} className="aspect-[21/9] w-full object-cover" />
            <div className="p-6">
              <p className="text-sm font-medium text-forest">{p.category}</p>
              <h1 className="h1 mt-1">{p.name}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                {stats?.reviewCount ? <><Stars value={stats.avgRating} /> <b>{stats.avgRating.toFixed(1)}</b> <span className="muted">({stats.reviewCount} reviews)</span></> : <span className="muted">No reviews yet</span>}
                {p.isSample && <TestBadge mode="sample" />}
              </div>
              <p className="mt-4 leading-relaxed">{p.description}</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-forest-light p-4">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-forest"><Users size={16} /> Community recommendations</p>
                  <p className="mt-1 text-sm">{stats?.recCount ?? 0} neighbor{stats?.recCount === 1 ? "" : "s"} recommend this provider{recommenders.length > 0 && `, including ${recommenders.map((r) => r.name.split(" ")[0]).join(", ")}`}.</p>
                  <p className="muted mt-1 text-xs">Shared by residents. Not independently checked.</p>
                </div>
                <div className={`rounded-xl p-4 ${p.verified ? "bg-sky-50" : "bg-mist"}`}>
                  <p className={`flex items-center gap-1.5 text-sm font-semibold ${p.verified ? "text-sky-700" : "text-charcoal/60"}`}><BadgeCheck size={16} /> Independent verification</p>
                  <p className="mt-1 text-sm">{p.verified ? p.verificationNote ?? "Verified by Bloom admins." : "Not a license check. Contact details are as neighbors shared them."}</p>
                </div>
              </div>
            </div>
          </div>

          <section className="card p-6">
            <h2 className="h2">Reviews</h2>
            {revs.length > 0 && (
              <div className="mt-3 grid max-w-sm gap-1">
                {dist.map((d) => <div key={d.s} className="flex items-center gap-2 text-xs"><span className="w-3">{d.s}</span><div className="h-1.5 flex-1 rounded-full bg-black/5"><div className="h-full rounded-full bg-amber-400" style={{ width: `${(d.n / revs.length) * 100}%` }} /></div><span className="muted w-5 text-right">{d.n}</span></div>)}
              </div>
            )}
            <ActionForm action={submitReview} className="mt-5 space-y-2 rounded-2xl bg-mist p-4">
              <input type="hidden" name="providerId" value={id} />
              <p className="text-sm font-medium">{myReview ? "Update your review" : "Write a review"}</p>
              <StarInput name="rating" initial={myReview?.rating ?? 0} />
              <textarea name="body" className="input" rows={3} defaultValue={myReview?.body} placeholder="How was your experience?" required minLength={10} maxLength={2000} />
              <Submit className="btn-primary">{myReview ? "Update review" : "Post review"}</Submit>
            </ActionForm>
            <div className="mt-6 space-y-5">
              {revs.map((r) => (
                <article key={r.id} className="flex gap-3">
                  <Avatar name={r.name} src={r.avatarUrl} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm"><Link href={`/residents/${r.userId}`} className="font-semibold hover:underline">{r.name}</Link> <span className="muted">· {timeAgo(r.createdAt)}</span></p>
                    <Stars value={r.rating} size={12} />
                    <p className="mt-1 text-[15px]">{r.body}</p>
                    {r.userId !== me.id && <ReportButton type="review" id={r.id} className="muted mt-1 text-xs hover:text-red-600" />}
                  </div>
                </article>
              ))}
              {!revs.length && <p className="muted text-sm">Be the first neighbor to review {p.name}.</p>}
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="card space-y-3 p-5 text-sm">
            <h2 className="font-semibold">Contact</h2>
            {p.phone && <a href={`tel:${p.phone}`} className="flex items-center gap-2 hover:text-forest"><Phone size={16} /> {p.phone}</a>}
            {p.email && <a href={`mailto:${p.email}`} className="flex items-center gap-2 hover:text-forest"><Mail size={16} /> {p.email}</a>}
            {p.website && <a href={p.website} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center gap-2 hover:text-forest"><Globe size={16} /> Website</a>}
            <p className="flex items-center gap-2"><MapPin size={16} /> {p.serviceArea}</p>
            {p.isSample && <p className="muted text-xs">Sample listing: contact details are placeholders.</p>}
            <div className="grid grid-cols-2 gap-2 pt-2">
              <form action={toggleRecommend.bind(null, id)}><button className={`w-full ${recd ? "btn-primary" : "btn-secondary"}`}><ThumbsUp size={15} /> {recd ? "Recommended" : "Recommend"}</button></form>
              <Link href={`/messages/new?shareType=provider&shareId=${id}`} className="btn-secondary"><Send size={15} /> Share</Link>
            </div>
            <ReportButton type="provider" id={id} label="Report inaccurate info" className="muted w-full text-center text-xs hover:text-red-600" />
          </div>

          <div className="card p-5">
            <h2 className="font-semibold">{saved ? "Saved to your contacts" : "Save to contacts"}</h2>
            <ActionForm action={saveContact} className="mt-3 space-y-2">
              <input type="hidden" name="providerId" value={id} />
              <input name="listName" list="lists" className="input" placeholder="List (e.g. Home repairs)" defaultValue={saved?.listName ?? ""} />
              <datalist id="lists">{lists.map((l) => <option key={l} value={l} />)}</datalist>
              <textarea name="note" className="input" rows={2} placeholder="Private note (only you can see this)" defaultValue={saved?.note ?? ""} />
              <Submit className="btn-secondary w-full">{saved ? "Update" : "Save"}</Submit>
            </ActionForm>
            {saved && <form action={removeContact.bind(null, id)} className="mt-2"><button className="muted w-full text-xs hover:text-red-600">Remove from contacts</button></form>}
          </div>

          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-semibold"><Clock size={16} /> Request an appointment</h2>
            {open.length ? <p className="muted mt-1 text-xs">Open blocks from the hours this provider posted.</p> : <p className="muted mt-1 text-xs">No open times. Working hours have not been posted.{me.role === "admin" ? <> <Link href={`/provider?id=${id}`} className="link">Set hours</Link></> : null}</p>}
            {open.length ? (
              <ActionForm action={requestAppointment} className="mt-3 space-y-2">
                <input type="hidden" name="providerId" value={id} />
                <div className="flex flex-wrap gap-1.5">{open.map((s, i) => <label key={s.key} className="cursor-pointer"><input type="radio" name="slot" value={s.key} defaultChecked={i === 0} className="peer sr-only" /><span className="chip border border-black/10 !px-3 !py-1.5 peer-checked:border-forest peer-checked:bg-forest-light peer-checked:text-forest">{s.label}</span></label>)}</div>
                <textarea name="details" className="input" rows={2} placeholder="What do you need help with?" required />
                <Submit className="btn-primary w-full">Send request</Submit>
                <p className="muted text-xs">This sends a demo message to the provider desk. It is not a real text, and it stays unconfirmed until they accept.</p>
              </ActionForm>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
