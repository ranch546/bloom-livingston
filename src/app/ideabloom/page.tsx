import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { projectCards } from "@/lib/queries";
import { PetalPage } from "@/components/petal";

export const metadata = { title: "IdeaBloom" };

export default async function Page() {
  await requireUser();
  const ideas = await projectCards({ status: ["pending", "upcoming", "ongoing"], limit: 6 });
  return (
    <PetalPage eyebrow="IdeaBloom" title="Plant an idea. Grow a change." lede="A complaint thread does not fix a crosswalk. Write the idea as a project. A person reviews it before anyone is asked for money." image="1469474968028-56623f02e42e" alt="A path through trees in soft light">
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/projects/new" className="card p-6 hover:shadow-lg">
          <h2 className="text-2xl">Propose a project</h2>
          <p className="muted mt-2 text-sm">Budget, place, and who it helps. It stays pending until an admin approves it.</p>
        </Link>
        <Link href="/community/polls" className="card p-6 hover:shadow-lg">
          <h2 className="text-2xl">Ask the block</h2>
          <p className="muted mt-2 text-sm">One vote each. Iris reads the question and every answer choice before the poll opens.</p>
        </Link>
        <Link href="/projects" className="card p-6 hover:shadow-lg sm:col-span-2">
          <h2 className="text-2xl">BloomFund</h2>
          <p className="muted mt-2 text-sm">Approved ideas that are raising money, with receipts. Sample and test money is labeled.</p>
        </Link>
      </div>
      <section>
        <h2 className="mb-3 text-2xl">Already on the table</h2>
        <ul className="space-y-2">
          {ideas.map((p) => (
            <li key={p.id}>
              <Link href={`/projects/${p.id}`} className="card flex items-center justify-between gap-3 p-4 hover:shadow-lg">
                <span>
                  <span className="font-medium">{p.title}</span>
                  <span className="muted block text-xs">{p.location}</span>
                </span>
                <span className="text-xs uppercase tracking-wide">{p.status}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </PetalPage>
  );
}
