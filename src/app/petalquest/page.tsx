import { requireUser } from "@/lib/auth";
import { PLACES } from "@/lib/town";
import { PetalPage } from "@/components/petal";

export const metadata = { title: "PetalQuest" };

const GEMS = [
  { ...PLACES[0], why: "Start here if you are new. Hours and phone are the township’s, not a rumor from the feed." },
  { ...PLACES[1], why: "Cards, study rooms, and a reason to leave the house that is not a group chat." },
  { ...PLACES[2], why: "The town’s front lawn. Games, the walking track, and the 9/11 garden." },
  { ...PLACES[3], why: "The quiet one. County land, artist studios, and a view that most errands never pass." },
];

export default async function Page() {
  await requireUser();
  return (
    <PetalPage eyebrow="PetalQuest" title="Discover the extraordinary next door." lede="Four public places. No resident is pinned to a house. If a spot is closed, the township page wins over anything a neighbor remembers." image="1500530855697-b586d89ba3ee" alt="A park path in warm light">
      <div className="grid gap-4 md:grid-cols-2">
        {GEMS.map((g) => (
          <article key={g.id} className="card p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em]">Public place</p>
            <h2 className="mt-1 text-2xl">{g.name}</h2>
            <p className="mt-1 text-sm">{g.area}</p>
            <p className="mt-3 text-sm leading-relaxed">{g.why}</p>
            <p className="muted mt-2 text-sm">{g.note}</p>
            <a className="link mt-3 inline-block text-sm" href={g.href} target="_blank" rel="noreferrer">Source</a>
          </article>
        ))}
      </div>
    </PetalPage>
  );
}
