import { requireUser } from "@/lib/auth";
import { PetalPage } from "@/components/petal";
import { Appreciate } from "@/components/appreciate";
import { SafeImg } from "@/components/safe-img";
import { BLOOMED, BIZ, type BizStory } from "@/lib/biz";

export const metadata = { title: "Bloom Biz" };

function Story({ b }: { b: BizStory }) {
  return (
    <li className="card overflow-hidden p-0">
      <div className={b.image ? "grid md:grid-cols-[220px_1fr]" : "grid gap-6 p-6 md:grid-cols-[220px_1fr]"}>
        {b.image ? (
          <SafeImg src={b.image} alt={b.alt ?? b.name} className="h-72 w-full object-cover object-top md:h-full md:min-h-72" />
        ) : null}
        <div className={b.image ? "p-6" : "contents"}>
          {!b.image ? (
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest">Since {b.opened}</p>
              <h2 className="mt-2 text-3xl">{b.name}</h2>
              <p className="mt-1 font-medium">{b.trade}</p>
              <p className="muted mt-2 text-sm">Block {b.block} · Livingston</p>
            </div>
          ) : null}
          <div>
            {b.image ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest">Bloomed in Livingston</p>
                <h2 className="mt-2 text-3xl">{b.name}</h2>
                <p className="mt-1 font-medium">{b.trade}</p>
                <p className="muted mt-2 text-sm">{b.place} · {b.opened}</p>
              </>
            ) : null}
            <p className="font-display text-2xl leading-snug">{b.line}</p>
            <p className="mt-3 text-sm leading-relaxed">{b.story}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-mist p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-charcoal/55">The spark</p>
                <p className="mt-1 text-sm leading-relaxed">{b.spark}</p>
              </div>
              <div className="rounded-2xl bg-beige p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-charcoal/55">The idea now</p>
                <p className="mt-1 text-sm leading-relaxed">{b.idea}</p>
              </div>
            </div>
            {b.bloom ? (
              <div className="mt-3 rounded-2xl bg-forest-light p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest">How it bloomed in Livingston</p>
                <p className="mt-1 text-sm leading-relaxed">{b.bloom}</p>
              </div>
            ) : null}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Appreciate start={b.applause} />
              {b.source ? (
                <a href={b.source} target="_blank" rel="noreferrer" className="text-sm font-semibold text-forest underline">
                  {b.sourceLabel}
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

export default async function Page() {
  await requireUser();
  return (
    <PetalPage
      eyebrow="Bloom Biz · Providers"
      title="How the work started."
      lede="Real Livingston stories, retold from the businesses’ own pages, then sample neighbor stories. This is not the review sheet. Applause stays on this screen."
      image="1441986300917-64674bd600d8"
      alt="A small shop counter in warm light"
    >
      <h2 className="font-display text-3xl">Bloomed in Livingston</h2>
      <ul className="mt-4 space-y-5">
        {BLOOMED.map((b) => (
          <Story key={b.id} b={b} />
        ))}
      </ul>
      <h2 className="mt-10 font-display text-3xl">Sample stories</h2>
      <ul className="mt-4 space-y-5">
        {BIZ.map((b) => (
          <Story key={b.id} b={b} />
        ))}
      </ul>
      <p className="text-sm text-charcoal/70">Sangam Wellness and Sweet Kneads are retold from their own sites. The library programs are on the Livingston Public Library calendar. The Sweet Kneads number is the shop, not a home. The stories under Sample stories were written for Bloom. None of these cards are star ratings, and none of them are the Rosy Reviews sheet.</p>
    </PetalPage>
  );
}
