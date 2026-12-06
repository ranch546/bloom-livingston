import Link from "next/link";
import { TOWN } from "@/lib/town";

export const metadata = { title: "FAQ" };

const ITEMS = [
  { q: "What is Bloom?", a: "A neighborhood for one town. This copy is Livingston, New Jersey, ZIP 07039. Another town would be a separate Bloom." },
  { q: "Where do I start?", a: "Home Garden is the main screen. Bloom Biz is the next tab. Sunflower Buzz, Daisy Deal, Rosy Reviews, Cosmos Bloom, Petal Swap, and How Bloom Bloomed follow. AskIris, the fund, the map, and your profile are under Discover." },
  { q: "Is my street public?", a: "No. A public profile shows your block, not your street or house number. Pickup for a swap or a sale is a public place." },
  { q: "What are the star ratings?", a: "Rosy Reviews shows a demo rating from 1 to 5 so the shelf can be filtered. A review a neighbor actually wrote stays. The “Sheet: recommended” chip is the neighbor list, not a star." },
  { q: "How do I list a service?", a: "The briefcase beside Contrast and your profile opens your listing. You need a confirmed email. You only see the listings you added." },
  { q: "Can the page be read aloud?", a: "Yes. Read, next to A+ and Contrast, speaks the words on the page. Press Stop to silence it." },
  { q: "How do I change notifications or delete my account?", a: "Profile, then Settings. Notification types are in that page. Delete account asks for your password and the word DELETE. If you organize a project, an event, or a volunteer shift, hand that off first." },
  { q: "Who do I call in an emergency?", a: "911. For a crisis, call or text 988. Poison Help is 1-800-222-1222. Town Hall is 973-992-5000 and is not a police non-emergency number." },
];

export default function Page() {
  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest">FAQ</p>
      <h1 className="mt-2 text-5xl">Questions neighbors ask.</h1>
      <p className="muted mt-4 text-lg">Short answers for {TOWN.name}. The rules and the privacy shield are unchanged.</p>
      <div className="mt-8 space-y-3">
        {ITEMS.map((item) => (
          <details key={item.q} className="card p-5" open>
            <summary className="cursor-pointer text-lg font-semibold">{item.q}</summary>
            <p className="mt-3 text-base leading-relaxed">{item.a}</p>
          </details>
        ))}
      </div>
      <p className="mt-6 text-sm">
        <Link href="/standards" className="link">Standards</Link>
        <span className="mx-2 text-charcoal/40">·</span>
        <Link href="/verify" className="link">Privacy shield</Link>
        <span className="mx-2 text-charcoal/40">·</span>
        <Link href="/lifeline" className="link">Lifeline</Link>
      </p>
    </div>
  );
}
