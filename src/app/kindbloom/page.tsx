import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { feedPosts, volunteerList } from "@/lib/queries";
import { PetalPage } from "@/components/petal";
import { createPost } from "@/app/actions/community";
import { ActionForm, Submit } from "@/components/action-form";

export const metadata = { title: "Cosmos Bloom" };

export default async function Page() {
  const me = await requireUser();
  const [asks, offers, shifts] = await Promise.all([
    feedPosts(me.id, { category: "KindBloom", limit: 20 }),
    feedPosts(me.id, { category: "Volunteering", limit: 6 }),
    volunteerList(me.id, 4),
  ]);
  return (
    <PetalPage eyebrow="Cosmos Bloom" title="Give. Care. Share." lede="Ask for a hand or offer one. Say the block, not the house. Iris holds unfriendly asks before neighbors see them." image="1469571486292-0ba58a3f068b" alt="People walking together outdoors">
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <h2 className="text-2xl">Open asks</h2>
          {asks.length ? asks.map((p) => (
            <article key={p.id} className="card p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-charcoal/50">{p.authorName} · help request</p>
              <p className="mt-2 text-sm leading-relaxed">{p.body}</p>
              <Link href={`/community/post/${p.id}`} className="link mt-2 inline-block text-sm">Offer help in the thread</Link>
            </article>
          )) : <p className="card p-5 text-sm">No open asks. If you need a hand, the form is on the right. If you can give one, say so there too.</p>}
          <h2 className="pt-4 text-2xl">People offering time</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {shifts.map((v) => (
              <Link key={v.id} href={`/community/volunteer/${v.id}`} className="card p-4 hover:shadow-lg">
                <p className="font-medium">{v.title}</p>
                <p className="muted mt-1 text-xs">{v.location} · {Math.max(0, v.spots - v.signedUp)} spots left</p>
              </Link>
            ))}
            {offers.map((p) => (
              <Link key={p.id} href={`/community/post/${p.id}`} className="card p-4 text-sm hover:shadow-lg">{p.body}</Link>
            ))}
          </div>
          {!shifts.length && !offers.length && <p className="muted text-sm">Volunteer shifts show up here when an organizer posts one.</p>}
        </div>
        <ActionForm action={createPost} className="card h-fit space-y-3 p-5">
          <h2 className="text-xl">Ask or offer</h2>
          <label className="label" htmlFor="category">This is</label>
          <select id="category" name="category" className="input">
            <option value="KindBloom">A request for help</option>
            <option value="Volunteering">An offer to help</option>
          </select>
          <label className="label" htmlFor="body">What you need, or what you can do</label>
          <textarea id="body" name="body" required rows={5} className="input" placeholder="Need a second person to move a bookcase on Saturday. Block 4. Please don’t ask for my house number here." />
          <p className="text-xs text-charcoal/60">Do not put a house number in the note. Message someone after they offer.</p>
          <Submit className="btn-primary w-full">Post to Cosmos Bloom</Submit>
        </ActionForm>
      </div>
    </PetalPage>
  );
}
