"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Sparkles, SendHorizontal, Trash2, Loader2, Wrench, Zap, Flower2, GraduationCap, CalendarClock, Scale, Star, Phone, Mail } from "lucide-react";
import { Stars, VerifiedBadge, CommunityBadge } from "./ui";
import { SafeImg } from "./safe-img";
import { ActionForm, Submit } from "./action-form";
import { recommendFromChat, requestAppointment, submitReview } from "@/app/actions/providers";
import { PROVIDER_CATEGORIES } from "@/lib/constants";
import type { RankedProvider } from "@/lib/providers";
import type { OpenSlot } from "@/lib/hours";

type ReviewSnip = { rating: number; body: string; author: string };
type ChatProvider = RankedProvider & { reviews?: ReviewSnip[]; openSlots?: OpenSlot[] };
type ChatIntent = "find" | "book" | "rate" | "add";
type ChatDraft = { name: string; category: string; rating: number; body: string };
type M = { id: number; role: "user" | "assistant"; text: string; providerIds: number[]; intent?: ChatIntent; draft?: ChatDraft | null };


function asChat(text: string) {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/The AI model isn.t connected yet[^.]*\.\s*/gi, "");
}
const suggestions = [
  { icon: Wrench, text: "I need a plumber." },
  { icon: Star, text: "How do I post a review?" },
  { icon: Scale, text: "Find a notary in Livingston." },
  { icon: Zap, text: "Who can install a Tesla charger?" },
  { icon: Flower2, text: "Find the landscaper named Jose." },
  { icon: GraduationCap, text: "Find in-person tutoring." },
  { icon: Wrench, text: "I need a handyman." },
  { icon: CalendarClock, text: "Show parlor services marked recommended on the sheet." },
];

function StarPick({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex gap-1" role="group" aria-label="Star rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" aria-label={`${n} stars`} onClick={() => onChange(n)} className={`grid h-10 w-10 place-items-center rounded-full border text-sm font-semibold ${value === n ? "border-forest bg-forest text-white" : "border-charcoal/15 bg-white"}`}>{n}</button>
      ))}
    </div>
  );
}

function RatePanel({ providerId, suggested, note, saved }: { providerId: number; suggested: number; note: string; saved: boolean }) {
  const [rating, setRating] = useState(suggested);
  const [body, setBody] = useState(note);
  return (
    <div className="mt-4 space-y-2 border-t border-charcoal/10 pt-3">
      <p className="text-sm font-semibold">Rating</p>
      {saved ? <p className="text-sm">Saved at {suggested} stars from your note. Change it here if you want a different score.</p> : <p className="text-sm">Pick the stars. If you leave the note as you wrote it, that is the review.</p>}
      <ActionForm action={submitReview} className="space-y-2">
        <input type="hidden" name="providerId" value={providerId} />
        <input type="hidden" name="rating" value={rating || ""} />
        <StarPick value={rating} onChange={setRating} />
        <label className="label !mb-0 text-xs" htmlFor={`rate-${providerId}`}>Your note</label>
        <textarea id={`rate-${providerId}`} name="body" value={body} onChange={(e) => setBody(e.target.value)} className="input min-h-24" maxLength={500} required />
        <Submit className="btn-primary w-full" pendingText="Saving rating…">Save rating</Submit>
      </ActionForm>
    </div>
  );
}

function AddProvider({ draft }: { draft: ChatDraft }) {
  const [rating, setRating] = useState(draft.rating || 5);
  return (
    <article className="rounded-2xl border border-charcoal/10 bg-white p-4 text-charcoal">
      <p className="text-base font-semibold">Add {draft.name}</p>
      <p className="mt-1 text-sm">They aren’t listed yet. This uses the note you just wrote.</p>
      <ActionForm action={recommendFromChat} className="mt-3 space-y-2">
        <label className="label !mb-0 text-xs" htmlFor="add-name">Name</label>
        <input id="add-name" name="name" className="input" defaultValue={draft.name} required maxLength={80} />
        <label className="label !mb-0 text-xs" htmlFor="add-cat">Category</label>
        <select id="add-cat" name="category" className="input" defaultValue={PROVIDER_CATEGORIES.includes(draft.category as typeof PROVIDER_CATEGORIES[number]) ? draft.category : "Other Services"}>
          {PROVIDER_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <label className="label !mb-0 text-xs" htmlFor="add-phone">Phone, if you have it</label>
        <input id="add-phone" name="phone" className="input" inputMode="tel" maxLength={30} />
        <p className="text-sm">Stars from your note. Change them if you want.</p>
        <StarPick value={rating} onChange={setRating} />
        <input type="hidden" name="rating" value={rating} />
        <label className="label !mb-0 text-xs" htmlFor="add-note">What they did</label>
        <textarea id="add-note" name="description" className="input min-h-24" defaultValue={draft.body} required maxLength={500} />
        <Submit className="btn-primary w-full" pendingText="Adding…">Add this provider</Submit>
      </ActionForm>
    </article>
  );
}

function ReplyBody({ m, prov, canManage }: { m: M; prov: Map<number, ChatProvider>; canManage?: boolean }) {
  const cards = m.providerIds.map((id) => prov.get(id)).filter((p): p is ChatProvider => !!p)
    .sort((a, b) => b.avgRating - a.avgRating || b.reviewCount - a.reviewCount || a.name.localeCompare(b.name))
    .slice(0, 4);
  const text = asChat(m.text).trim();
  return (
    <div className="space-y-3">
      {m.intent === "add" && m.draft && <AddProvider draft={m.draft} />}
      {cards.length > 0 && (
        <div className="grid gap-3">
          {cards.map((p) => <ProviderResult key={p.id} p={p} canManage={canManage} intent={m.intent} draft={m.draft} booked={text.startsWith("Confirmed booking")} />)}
        </div>
      )}
      {text && <div className="whitespace-pre-line rounded-2xl rounded-bl-md bg-mist px-4 py-3 text-[15px] leading-relaxed">{text}</div>}
    </div>
  );
}

function ProviderResult({ p, canManage, intent, draft, booked }: { p: ChatProvider; canManage?: boolean; intent?: ChatIntent; draft?: ChatDraft | null; booked?: boolean }) {
  const slots = p.openSlots ?? [];
  const [note, setNote] = useState("Hi, this is a neighbor on Bloom. I would like this time.");
  const [slot, setSlot] = useState(slots[0]?.key ?? "");
  const chosen = slots.find((s) => s.key === slot) ?? slots[0];
  const preview = `${note.trim()}${note.trim().endsWith(".") ? "" : "."} Can we do ${chosen?.label ?? "an open time"}?`;
  return (
    <article className="rounded-2xl border border-charcoal/10 bg-white p-4 text-charcoal">
      <div className="flex gap-3">
        <SafeImg src={p.imageUrl} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
        <div className="min-w-0">
          <Link href={`/helper/providers/${p.id}`} className="text-base font-semibold hover:underline">{p.name}</Link>
          <p className="text-sm">{p.category}</p>
          <p className="mt-1 flex items-center gap-1 text-sm">{p.reviewCount ? <><Stars value={p.avgRating} size={12} /> {p.avgRating.toFixed(1)} from {p.reviewCount} review{p.reviewCount === 1 ? "" : "s"}</> : <span className="muted">No reviews yet</span>}</p>
          <div className="mt-1 flex flex-wrap gap-1">{p.recCount > 0 && <CommunityBadge n={p.recCount} />}{p.verified && <VerifiedBadge note={p.verificationNote} />}</div>
        </div>
      </div>
      <div className="mt-3 space-y-1 text-sm">
        {p.phone ? <a href={`tel:${p.phone}`} className="flex items-center gap-2 hover:underline"><Phone size={14} /> {p.phone}</a> : <p className="muted">No phone on this listing.</p>}
        {p.email && <a href={`mailto:${p.email}`} className="flex items-center gap-2 hover:underline"><Mail size={14} /> {p.email}</a>}
      </div>
      <div className="mt-3 space-y-2">
        <p className="text-sm font-semibold">Reviews</p>
        {p.reviews?.length ? p.reviews.map((r, i) => (
          <p key={i} className="rounded-xl bg-mist px-3 py-2 text-sm leading-relaxed"><span className="font-semibold">{r.author}</span> · {r.rating} stars. {r.body}</p>
        )) : <p className="muted text-sm">No written reviews yet.</p>}
      </div>
      {intent === "rate" && <RatePanel providerId={p.id} suggested={draft?.rating || 0} note={draft?.body || ""} saved={(draft?.rating ?? 0) > 0} />}
      {booked && <p className="mt-4 border-t border-charcoal/10 pt-3 text-sm font-semibold">Confirmed booking. Nothing else to click.</p>}
      {intent !== "rate" && !booked && <div className="mt-4 space-y-2 border-t border-charcoal/10 pt-3">
        <p className="text-sm font-semibold">Open on their calendar</p>
        {slots.length ? (
          <ActionForm action={requestAppointment} className="space-y-2">
            <input type="hidden" name="providerId" value={p.id} />
            <input type="hidden" name="slot" value={chosen?.key ?? ""} />
            <div className="flex flex-wrap gap-1.5">
              {slots.map((s) => (
                <button key={s.key} type="button" onClick={() => setSlot(s.key)} className={`chip border !px-3 !py-1.5 ${chosen?.key === s.key ? "border-forest bg-forest text-white" : "border-charcoal/15 bg-white"}`}>{s.label}</button>
              ))}
            </div>
            <label className="label !mb-0 text-xs" htmlFor={`text-${p.id}`}>Message to the provider</label>
            <textarea id={`text-${p.id}`} name="details" value={note} onChange={(e) => setNote(e.target.value)} className="input min-h-24" maxLength={500} required />
            <div className="rounded-2xl bg-mist px-3 py-3 text-sm leading-relaxed">
              <p className="text-xs font-semibold uppercase tracking-wide">Demo message · not a real text</p>
              <p className="mt-1">To {p.name}{p.phone ? ` · ${p.phone}` : ""}</p>
              <p className="mt-1">“{preview}”</p>
            </div>
            <Submit className="btn-primary w-full" pendingText="Sending request…">Request this time</Submit>
          </ActionForm>
        ) : (
          <p className="muted text-sm">No open times. This provider has not posted working hours.{canManage ? <> <Link href="/provider" className="font-semibold text-forest underline">Provider page</Link></> : null}</p>
        )}
      </div>}
    </article>
  );
}

export function HelperChat({ enabled, initial, providers: initialProviders, firstName, compact, canManage }: { enabled: boolean; initial: M[]; providers: ChatProvider[]; firstName: string; compact?: boolean; canManage?: boolean }) {
  const [msgs, setMsgs] = useState<M[]>(initial);
  const [prov, setProv] = useState(new Map(initialProviders.map((p) => [p.id, p])));
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs.length, busy]);

  async function send(text: string) {
    if (!text.trim() || busy) return;
    setErr(null); setBusy(true); setInput("");
    setMsgs((m) => [...m, { id: -Date.now(), role: "user", text, providerIds: [] }]);
    try {
      const r = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: text }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Something went wrong.");
      setProv((old) => { const n = new Map(old); for (const p of d.providers as ChatProvider[]) n.set(p.id, p); return n; });
      setMsgs((m) => [...m, { id: d.id, role: "assistant", text: d.text, providerIds: (d.providers as ChatProvider[]).map((p) => p.id), intent: d.intent, draft: d.draft }]);
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }
  async function clear() {
    if (!confirm("Clear your conversation history?")) return;
    await fetch("/api/ai", { method: "DELETE" }); setMsgs([]);
  }

  if (compact) {
    return (
      <section aria-label="AskIris">
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="relative">
          <label className="sr-only" htmlFor="home-iris">AskIris</label>
          <textarea id="home-iris" value={input} onChange={(e) => setInput(e.target.value)} rows={4} className="input min-h-36 resize-y py-4 pr-16 placeholder:text-charcoal/45" placeholder="AskIris: Find a provider, book an appointment, write a review and do more." maxLength={2000} />
          <button className="absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-forest text-white disabled:opacity-40" disabled={busy || !input.trim()} aria-label="Send"><SendHorizontal size={18} /></button>
        </form>
        {(msgs.length > 0 || busy || err) && (
          <div className="mt-4 space-y-3">
            {msgs.map((m) => (
              <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : ""}`}>
                <div className={m.role === "user" ? "max-w-[88%] rounded-2xl rounded-br-md bg-forest px-4 py-2.5 text-white" : "w-full"}>
                  {m.role === "assistant" ? <ReplyBody m={m} prov={prov} canManage={canManage} /> : <p className="whitespace-pre-line text-[15px]">{m.text}</p>}
                </div>
              </div>
            ))}
            {busy && <div className="muted flex items-center gap-2 text-sm"><Loader2 size={16} className="animate-spin" /> Looking…</div>}
            {err && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
          </div>
        )}
      </section>
    );
  }

  return (
    <div className={`card flex flex-col overflow-hidden ${compact ? "h-[34rem]" : "h-[calc(100dvh-15rem)] min-h-[520px]"}`}>
      <div className="flex items-center gap-2 border-b border-black/5 px-4 py-3">
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-forest text-white"><Sparkles size={16} /></span>
        <div className="flex-1">
          <p className="text-base font-semibold">Bloom Agent</p>
          {!compact && <p className="muted text-sm">{enabled ? "Cloud model, Livingston directory only" : "On this computer · Livingston directory"}</p>}
        </div>
        {msgs.length > 0 && <button className="btn-ghost text-sm" onClick={clear} aria-label="Clear conversation"><Trash2 size={15} />{compact ? <span className="sr-only">Clear</span> : " Clear"}</button>}
      </div>
      {!compact && !enabled && <p className="border-b border-charcoal/10 bg-beige px-4 py-3 text-sm leading-relaxed">Ask for a trade and the cards come back, highest rated first. Or name a provider and say what happened. The stars follow the tone of that sentence.</p>}
      <div ref={scroller} className="flex-1 space-y-4 overflow-y-auto p-4">
        {!msgs.length && (compact ? (
          <div className="flex">
            <div className="max-w-[88%] rounded-2xl rounded-bl-md bg-mist px-4 py-3 text-[15px] leading-relaxed">Hi {firstName}. What do you need?</div>
          </div>
        ) : (
          <div className="mx-auto max-w-xl py-6 text-center">
            <p className="text-xl font-semibold">Hi {firstName}! What do you need?</p>
            <p className="muted mt-1 text-sm">Ask from the Livingston listings, or name a provider and say what happened. Stars follow the tone.</p>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              {suggestions.map((s) => <button key={s.text} onClick={() => send(s.text)} className="flex items-center gap-2 rounded-xl border border-black/10 bg-white p-3 text-left text-sm transition hover:border-forest hover:bg-forest-light"><s.icon size={16} className="shrink-0 text-forest" />{s.text}</button>)}
            </div>
          </div>
        ))}
        {msgs.map((m) => (
          <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : ""}`}>
            <div className={m.role === "user" ? "max-w-[88%] rounded-2xl rounded-br-md bg-forest px-4 py-2.5 text-white" : "w-full"}>
              {m.role === "assistant" ? <ReplyBody m={m} prov={prov} canManage={canManage} /> : <p className="whitespace-pre-line text-[15px]">{m.text}</p>}
            </div>
          </div>
        ))}
        {busy && <div className="muted flex items-center gap-2 text-sm"><Loader2 size={16} className="animate-spin" /> Looking through the directory…</div>}
        {err && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{err}</p>}
      </div>
      <div className="border-t border-black/5 p-3">
        {!compact && msgs.length > 0 && (
          <div className="mb-2 flex gap-1.5 overflow-x-auto">
            {["I need a plumber.", "How do I post a review?", "Show my saved contacts", "What appointments do I have?"].map((q) => <button key={q} onClick={() => send(q)} disabled={busy} className="chip shrink-0 border border-black/10 bg-white !px-3 !py-1 hover:border-forest">{q}</button>)}
          </div>
        )}
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="relative">
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={3} className="input min-h-28 resize-y py-4 pr-16" placeholder="Bloom Agent: Find a provider, book an appointment, write a review and do more." maxLength={2000} aria-label="Bloom Agent" />
          <button className="absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-forest text-white disabled:opacity-40" disabled={busy || !input.trim()} aria-label="Send"><SendHorizontal size={18} /></button>
        </form>
      </div>
    </div>
  );
}
