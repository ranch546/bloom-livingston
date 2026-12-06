import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { feedPosts } from "@/lib/queries";
import { PetalPage } from "@/components/petal";
import { createPost } from "@/app/actions/community";
import { ActionForm, Submit } from "@/components/action-form";
import { SWAP_SHELF } from "@/lib/swap-shelf";

export const metadata = { title: "Petal Swap" };

export default async function Page() {
  const me = await requireUser();
  const posts = await feedPosts(me.id, { category: "PetalSwap", limit: 12 });
  return (
    <PetalPage eyebrow="Petal Swap · Borrow. Lend. Repeat." title="Borrow. Lend. Repeat." lede="A ladder, a ramp, a stack of chairs. The sample shelf shows how a listing should read. A live post still goes through the form, and the pickup is a public place." image="1504148455328-c376907d091c" alt="Hand tools hanging on a workshop wall">
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {SWAP_SHELF.map((item) => (
          <li key={item.id}>
            <Link href="/messages/new" className="card flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-forest">{item.mode === "lending" ? "Lending" : "Looking"}</p>
              <p className={`chip ${item.status === "On the shelf" ? "bg-forest-light text-forest-dark" : item.status === "Out" ? "bg-beige text-charcoal" : "bg-petal text-white"}`}>{item.status}</p>
            </div>
            <h2 className="mt-2 text-2xl">{item.item}</h2>
            <p className="mt-2 text-sm leading-relaxed">{item.note}</p>
            <dl className="mt-4 space-y-1 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-charcoal/55">Who</dt><dd className="text-right font-medium">{item.who} · Block {item.block}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-charcoal/55">Condition</dt><dd className="text-right">{item.condition}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-charcoal/55">Where</dt><dd className="text-right">{item.where}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-charcoal/55">Back</dt><dd className="text-right">{item.back}</dd></div>
            </dl>
            <span className="btn-secondary mt-4 self-start">Message {item.who.split(" ")[0]}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-3">
          <h2 className="text-2xl">Live posts</h2>
          {posts.length ? posts.map((p) => (
            <Link key={p.id} href={`/community/post/${p.id}`} className="card block p-4 hover:shadow-lg">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-charcoal/50">{p.authorName}</p>
              <p className="mt-1 text-sm">{p.body}</p>
            </Link>
          )) : <p className="card p-5 text-sm">No live borrow posts yet. The shelf above is sample data. Use the form when you have a real item.</p>}
        </div>
        <ActionForm action={createPost} className="card h-fit space-y-3 p-5">
          <h2 className="text-xl">List something</h2>
          <input type="hidden" name="category" value="PetalSwap" />
          <label className="label" htmlFor="body">What it is, and whether you are lending or looking</label>
          <textarea id="body" name="body" required rows={5} className="input" placeholder="Lending a 6-foot ladder for the weekend. Block 7. Pickup at the library parking lot, not my driveway." />
          <Submit className="btn-primary w-full">Post to Petal Swap</Submit>
        </ActionForm>
      </div>
    </PetalPage>
  );
}
