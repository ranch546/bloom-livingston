import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { PETALS } from "@/lib/petals";
import { TOWN } from "@/lib/town";

export const metadata = { title: "Discover" };

const MAIN = [
  { href: "/", name: "Home Garden", line: "The main screen" },
  { href: "/biz", name: "Bloom Biz", line: "How the work started" },
  { href: "/record", name: "Sunflower Buzz", line: "Spread the sunshine" },
  { href: "/daisy", name: "Daisy Deal", line: "Market" },
  { href: "/helper/providers", name: "Rosy Reviews", line: "The neighbor sheet" },
  { href: "/kindbloom", name: "Cosmos Bloom", line: "Give. Care. Share." },
  { href: "/petalswap", name: "Petal Swap", line: "Borrow. Lend. Repeat." },
  { href: "/bloomed", name: "How Bloom Bloomed", line: "From a GAICOM challenge" },
];

export default async function Page() {
  const me = await requireUser();
  const rest = me.role === "admin" ? [...PETALS, { href: "/admin", name: "Admin", flower: "Desk", line: "The township tools", blurb: "Residents, moderation, and the full provider directory." }] : PETALS;
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-charcoal/60">{TOWN.name}</p>
      <h1 className="mt-2 text-4xl md:text-6xl">Everything else is in here.</h1>
      <p className="muted mt-3 max-w-2xl text-lg">Home Garden is the main screen. AskIris, the fund, the map, and the rest open from this page.</p>
      <ul className="mt-8 flex flex-wrap gap-2">
        {MAIN.map((m) => (
          <li key={m.href}><Link href={m.href} className="chip bg-paper ring-1 ring-charcoal/10">{m.name} · {m.line}</Link></li>
        ))}
      </ul>
      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map((p) => (
          <li key={p.href}>
            <Link href={p.href} className="card flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-charcoal/50">{p.flower}</p>
              <h2 className="mt-2 text-2xl">{p.name}</h2>
              <p className="mt-1 text-sm font-medium">{p.line}</p>
              <p className="muted mt-2 text-sm">{p.blurb}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
