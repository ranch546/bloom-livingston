import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { PetalPage } from "@/components/petal";
import { TOWN } from "@/lib/town";

export const metadata = { title: "FreshRoots" };

const STEPS = [
  { href: "/verify", t: "Run the privacy check", d: "Crop a document in the browser, or use Sample Bill. The image never leaves the device." },
  { href: "/record", t: "Read the township record", d: "Town Hall, the library, and the census numbers, each with a source." },
  { href: "/helper/providers", t: "Save a neighbor’s recommendation", d: "The service sheet is loaded. Star ratings start empty on purpose." },
  { href: "/kindbloom", t: "Ask for one small thing", d: "Or offer one. Use your block number, not your house number." },
  { href: "/community/events", t: "Go to something", d: "BloomFest is the event list. Showing up is the point." },
];

export default async function Page() {
  const me = await requireUser();
  return (
    <PetalPage eyebrow={`FreshRoots · ${TOWN.name}`} title={`Welcome, ${me.name.split(" ")[0]}.`} lede={`You are on Block ${me.blockNumber ?? "—"}. Your street is not on your public profile. Here is a short way into town.`} image="1564013799919-ab600027ffc6" alt="A house porch on a tree-lined street">
      <ol className="space-y-3">
        {STEPS.map((s, i) => (
          <li key={s.t}>
            <Link href={s.href} className="card flex gap-4 p-5 hover:shadow-lg">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-charcoal text-sm text-white">{i + 1}</span>
              <span>
                <span className="font-medium">{s.t}</span>
                <span className="muted block text-sm">{s.d}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </PetalPage>
  );
}
