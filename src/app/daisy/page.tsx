import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { PetalPage } from "@/components/petal";
import { SafeImg } from "@/components/safe-img";
import { DAISY } from "@/lib/daisy";

export const metadata = { title: "Daisy Deal" };

export default async function Page({ searchParams }: { searchParams: Promise<{ offer?: string }> }) {
  await requireUser();
  const offer = (await searchParams).offer;
  const list = DAISY.filter((d) => !offer || offer === "all" || d.offer === offer);
  const filters = [
    { id: "all", label: "All ideas" },
    { id: "sell", label: "For sale" },
    { id: "promote", label: "Promote" },
  ];
  return (
    <PetalPage
      eyebrow="Daisy Deal · Market"
      title="Ideas from neighbors who built them."
      lede="A shelf for disabled neighbors and neighbors living with a challenge, selling or promoting work they made."
      image="1452587925148-ce544e77e70d"
      alt="Hands arranging small handmade goods on a table"
    >
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => {
          const on = (offer ?? "all") === f.id;
          return (
            <Link key={f.id} href={f.id === "all" ? "/daisy" : `/daisy?offer=${f.id}`} className={`chip ${on ? "bg-forest text-white" : "bg-paper text-charcoal ring-1 ring-charcoal/10"}`}>
              {f.label}
            </Link>
          );
        })}
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {list.map((d) => (
          <li key={d.id}>
            <Link href="/messages/new" className="card grid grid-cols-[7.5rem_1fr] overflow-hidden p-0 transition hover:-translate-y-0.5 hover:shadow-lg sm:grid-cols-[11rem_1fr]">
            <SafeImg src={d.image} alt={d.alt} className="h-full min-h-40 w-full object-cover" />
            <div className="flex flex-col p-6">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-forest">{d.offer === "sell" ? "For sale" : "Promote"} · Block {d.block}</p>
                <p className="text-sm font-semibold">{d.price}</p>
              </div>
              <h2 className="mt-2 text-3xl">{d.title}</h2>
              <p className="mt-2 text-base font-medium">{d.idea}</p>
              <p className="muted mt-3 text-sm leading-relaxed">{d.detail}</p>
              <p className="mt-4 text-sm font-semibold">{d.name}</p>
              <p className="mt-1 text-xs text-charcoal/60">{d.note}</p>
              <span className="btn-primary mt-4 self-start">Message {d.name.split(" ")[0]}</span>
            </div>
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-sm text-charcoal/70">These six cards are sample listings so the shelf is not empty. A real offer still follows the same rule: block only, pickup at a public place, no house number.</p>
    </PetalPage>
  );
}
