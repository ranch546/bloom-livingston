import Link from "next/link";
import { PetalPage } from "@/components/petal";
import { getUser } from "@/lib/auth";

export const metadata = { title: "Standards" };

const ROWS = [
  ["Hate", "Slurs and “go back” attacks are blocked. A history discussion that names a group without attacking a neighbor is held for a person, not auto-banned."],
  ["Distress", "“I want to die” is pulled from the public feed and answered with 988. It is not a strike."],
  ["Threats", "Direct threats and weapon talk are blocked and sent to a moderator."],
  ["Sexual content", "Explicit asks are blocked. Anything that looks like grooming is treated as urgent."],
  ["Scams", "Giveaway bait, wire-transfer pitches, and piles of links are blocked or held."],
  ["Extremism", "Recruitment and praise of violence are blocked. A news reference is held so a person can tell the difference."],
  ["Drugs", "An offer to sell is blocked. A health comment is held, not published on a guess."],
  ["Unfriendly", "“You’re an idiot” is held. A sharp tone with no target gets a warning the first time."],
];

export default async function Page() {
  await getUser();
  return (
    <PetalPage eyebrow="How Iris works" title="Useful, or it waits." lede="Every post, comment, poll, message, review, and profile line is read before neighbors see it. Iris uses separate rules for each kind of harm. A person can restore a mistake, and you can appeal." image="1529156069898-49953e39b3ac" alt="People gathered outdoors">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-black/10"><th className="py-2 pr-4">Severity</th><th className="py-2">What happens</th></tr></thead>
          <tbody>
            <tr className="border-b border-black/5"><td className="py-3 pr-4 font-medium">Low</td><td>Published, with a warning.</td></tr>
            <tr className="border-b border-black/5"><td className="py-3 pr-4 font-medium">Medium</td><td>Held. Neighbors do not see it until a person approves.</td></tr>
            <tr className="border-b border-black/5"><td className="py-3 pr-4 font-medium">High</td><td>Blocked. Logged. Not published.</td></tr>
            <tr><td className="py-3 pr-4 font-medium">Critical</td><td>Blocked and flagged for a person the same day.</td></tr>
          </tbody>
        </table>
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {ROWS.map(([t, d]) => (
          <li key={t} className="card p-5"><h2 className="text-xl">{t}</h2><p className="muted mt-2 text-sm leading-relaxed">{d}</p></li>
        ))}
      </ul>
      <p className="text-sm">Three blocks in 30 days notify an admin. The app does not suspend you by itself. <Link className="link" href="/appeals">Appeal a decision</Link>.</p>
    </PetalPage>
  );
}
