import { PetalPage } from "@/components/petal";
import { TOWN } from "@/lib/town";
import { getUser } from "@/lib/auth";

export const metadata = { title: "Other towns" };

export default async function Page() {
  await getUser();
  return (
    <PetalPage eyebrow="One town at a time" title="Livingston now. Another town later. Never both." lede="Bloom can be stood up again for a different township. That copy gets its own members, its own block list, and its own record. The feeds are not merged, and a ZIP from the next town over does not open this one." image="1449844908441-8829872d2607" alt="Houses along a street">
      <ol className="grid gap-3 md:grid-cols-3">
        {[
          ["This town", `${TOWN.name}, ${TOWN.state}. ZIP ${TOWN.zip}. Block number required.`],
          ["The next town", "Same product, empty directory, that town’s own civic sources. No imported neighbors."],
          ["What we will not build", "A combined map of towns, a regional feed, or a way to browse someone else’s block."],
        ].map(([t, d]) => (
          <li key={t} className="card p-5">
            <h2 className="text-xl">{t}</h2>
            <p className="muted mt-2 text-sm">{d}</p>
          </li>
        ))}
      </ol>
    </PetalPage>
  );
}
