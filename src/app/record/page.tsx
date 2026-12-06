import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { feedPosts } from "@/lib/queries";
import { PUBLIC_RECORDS, TOWN } from "@/lib/town";
import { PetalPage } from "@/components/petal";
import { SafeImg } from "@/components/safe-img";
import { createPost } from "@/app/actions/community";
import { ActionForm, Submit } from "@/components/action-form";

export const metadata = { title: "Sunflower Buzz" };

const HELP = [
  { t: "Emergency", d: "Call 911. Sunflower Buzz is a page, not a dispatch desk.", href: "tel:911" },
  { t: "Crisis line", d: "Call or text 988. Saying you are in trouble on Bloom is supported, not punished.", href: "tel:988" },
  { t: "Poison Help", d: "1-800-222-1222.", href: "tel:18002221222" },
  { t: "Town Hall", d: "973-992-5000. Monday through Friday, 8:30 a.m. to 4:30 p.m. This is not a police non-emergency number.", href: "tel:9739925000" },
];

const GUIDE = [
  { href: "/", t: "Home Garden", d: "The main screen." },
  { href: "/biz", t: "Bloom Biz", d: "How a local idea started, in the owner’s words." },
  { href: "/daisy", t: "Daisy Deal", d: "Ideas neighbors with disabilities want to sell or promote. Block only." },
  { href: "/helper/providers", t: "Rosy Reviews", d: "The neighbor service sheet. Stars are not invented." },
  { href: "/kindbloom", t: "Cosmos Bloom", d: "Ask for a hand or offer one. No house numbers." },
  { href: "/petalswap", t: "Petal Swap", d: "Borrow. Lend. Repeat. Pickup at a public place." },
  { href: "/bloomed", t: "How Bloom Bloomed", d: "From a GAICOM challenge, through BlockBridge AI, to Bloom." },
  { href: "/standards", t: "Standards", d: "What Iris holds, and what a person can appeal." },
  { href: "/verify", t: "Privacy shield", d: "A residency check that does not upload the document." },
  { href: "/lifeline", t: "Lifeline", d: "The same public numbers, on their own page." },
];

export default async function Page() {
  const me = await requireUser();
  const good = await feedPosts(me.id, { category: "SunBuzz", limit: 8 });
  const lead = PUBLIC_RECORDS[0];
  return (
    <PetalPage eyebrow={`Sunflower Buzz · ${TOWN.name}`} title="Spread the sunshine." lede="Township facts, how Bloom is arranged, and a neighbor’s good news. Opinion does not get to dress up as any of the three." image="1449844908441-8829872d2607" alt="A quiet residential street in daylight">
      <article className="card overflow-hidden p-0">
        <div className="grid grid-cols-2 items-center">
          <SafeImg src="/sunflower/gaicom-hackathon.jpg" alt="Gaicom hackathon poster for Sunday, December 6, 2026, at Livingston High School" className="h-auto w-full bg-[#10141f] object-contain" />
          <div className="flex flex-col justify-center p-4 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest">Sunday, December 6, 2026</p>
            <h2 className="mt-2 text-3xl sm:text-4xl">Gaicom Hackathon</h2>
            <p className="mt-2 font-display text-xl leading-snug sm:text-2xl">Code. Collaborate. Create impact.</p>
            <p className="mt-3 text-sm leading-relaxed sm:text-base">Livingston High School. Innovate today. Build a better tomorrow. Students, creators, and problem solvers build bold ideas with technology that makes a difference.</p>
            <p className="mt-3 text-sm leading-relaxed">Middle and high school students, developers, designers, and innovators. Generative AI for Community.</p>
          </div>
        </div>
      </article>

      <article className="card bg-forest p-6 text-white md:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/80">Lead · this town</p>
        <h2 className="mt-2 text-4xl text-white">{lead.title}</h2>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-white/90">{lead.body}</p>
        <p className="mt-4 text-sm text-white/75">{lead.source}</p>
      </article>

      <section>
        <h2 className="text-2xl">From the township and the census</h2>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {PUBLIC_RECORDS.slice(1).map((r) => (
            <article key={r.title} className="card p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em]">Public source</p>
              <h3 className="mt-1 text-xl">{r.title}</h3>
              <p className="mt-2 text-sm leading-relaxed">{r.body}</p>
              <p className="muted mt-3 text-xs">{r.source}</p>
              <a className="link text-sm" href={r.href} target="_blank" rel="noreferrer">Read the source</a>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-2xl">Help, without leaving the page</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {HELP.map((h) => (
            <li key={h.t} className="card p-4">
              <h3 className="text-xl">{h.t}</h3>
              <p className="mt-2 text-sm leading-relaxed">{h.d}</p>
              <a className="link mt-3 inline-block text-sm" href={h.href}>Call</a>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="text-2xl">How Bloom is arranged</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {GUIDE.map((g) => (
            <li key={g.href}>
              <Link href={g.href} className="card block h-full p-4 hover:shadow-lg">
                <h3 className="text-xl">{g.t}</h3>
                <p className="muted mt-2 text-sm">{g.d}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          <h2 className="text-2xl">Neighbor good news</h2>
          <p className="muted text-sm">Written by residents. Not a township announcement.</p>
          {good.length ? good.map((p) => (
            <Link key={p.id} href={`/community/post/${p.id}`} className="card block p-4 hover:shadow-lg">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-charcoal/50">{p.authorName} · neighbor note</p>
              <p className="mt-1 text-sm">{p.body}</p>
            </Link>
          )) : <p className="card p-5 text-sm">No Sunflower Buzz notes yet. Be the first kind sentence on the wall.</p>}
        </div>
        <ActionForm action={createPost} className="card h-fit space-y-3 p-5">
          <h2 className="text-xl">Add a note</h2>
          <p className="muted text-xs">Gratitude and good news only. Iris reads it before it goes up.</p>
          <input type="hidden" name="category" value="SunBuzz" />
          <label className="label" htmlFor="body">Note</label>
          <textarea id="body" name="body" className="input" rows={4} required maxLength={4000} placeholder="Something good that happened on the block…" />
          <Submit className="btn-primary w-full">Share on Sunflower Buzz</Submit>
        </ActionForm>
      </section>
    </PetalPage>
  );
}
