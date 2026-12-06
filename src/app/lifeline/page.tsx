import { requireUser } from "@/lib/auth";
import { PetalPage } from "@/components/petal";

export const metadata = { title: "Lifeline" };

const LINES = [
  { t: "Emergency", d: "Call 911. Bloom is not a dispatch service and does not know where you are.", href: "tel:911" },
  { t: "Crisis support", d: "Call or text 988 in the US if you or someone you love is in emotional crisis. Saying so on Bloom is not an offense.", href: "tel:988" },
  { t: "Poison help", d: "Poison Help line, 1-800-222-1222.", href: "tel:18002221222" },
  { t: "Township of Livingston", d: "Town Hall main phone 973-992-5000 for municipal questions. The police entrance is at the back of Town Hall. This is not a substitute for 911.", href: "tel:9739925000" },
];

export default async function Page() {
  await requireUser();
  return (
    <PetalPage eyebrow="Lifeline" title="If someone is in danger, leave the app." lede="These are public numbers. The app does not share your location with neighbors, and it does not pretend to be the police." image="1469571486292-0ba58a3f068b" alt="Neighbors outdoors">
      <ul className="space-y-3">
        {LINES.map((l) => (
          <li key={l.t} className="card p-5">
            <h2 className="text-2xl">{l.t}</h2>
            <p className="mt-2 text-sm leading-relaxed">{l.d}</p>
            <a className="btn-primary mt-3" href={l.href}>Call</a>
          </li>
        ))}
      </ul>
      <p className="text-sm"><a className="link" href="/standards">Read how Iris treats a cry for help</a> — it is withheld from the feed and it is not punished.</p>
    </PetalPage>
  );
}
