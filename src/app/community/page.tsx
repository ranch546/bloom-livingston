import Link from "next/link";
import { inArray } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { feedPosts, type FeedPost } from "@/lib/queries";
import { PostCard } from "@/components/post-card";
import { Composer } from "@/components/composer";
import { CommunityTabs } from "@/components/section-tabs";
import { PageHeader, Empty } from "@/components/ui";
import { POST_CATEGORIES, postCategoryLabel } from "@/lib/constants";

export const metadata = { title: "Community" };
const sorts = [{ k: "newest", l: "Newest" }, { k: "trending", l: "Trending" }, { k: "liked", l: "Most liked" }];

export default async function Page({ searchParams }: { searchParams: Promise<{ sort?: string; category?: string; filter?: string; compose?: string; page?: string }> }) {
  const me = await requireUser();
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? 1));
  const announcements = sp.filter === "announcements";
  const category = POST_CATEGORIES.find((c) => c === sp.category);
  const sort = sp.sort ?? "newest";
  const [pinned, posts] = await Promise.all([
    !announcements && !category && sort === "newest" && page === 1 ? feedPosts(me.id, { announcements: true, sort: "pinned", limit: 5 }).then((r) => r.filter((p) => p.pinned)) : Promise.resolve([] as FeedPost[]),
    feedPosts(me.id, { sort, category, announcements, limit: 20, offset: (page - 1) * 20 }),
  ]);
  const shownPinned = new Set(pinned.map((p) => p.id));
  const sharedIds = [...new Set([...pinned, ...posts].map((p) => p.sharedPostId).filter(Boolean) as number[])];
  const shared = sharedIds.length ? await feedPosts(me.id, { ids: sharedIds, limit: 100 }) : [];
  const sharedMap = new Map(shared.map((s) => [s.id, s]));
  const qs = (o: Record<string, string | undefined>) => { const p = new URLSearchParams(); for (const [k, v] of Object.entries({ sort, category, filter: sp.filter, ...o })) if (v) p.set(k, v); return `/community?${p}`; };

  return (
    <div>
      <PageHeader title="Community" subtitle="What your neighbors are talking about." />
      <CommunityTabs active="feed" />
      <div className="grid gap-8 lg:grid-cols-[1fr_260px]">
        <div className="space-y-4">
          <Composer me={me} open={!!sp.compose} />
          <div className="flex flex-wrap gap-2">
            {sorts.map((s) => <Link key={s.k} href={qs({ sort: s.k, filter: undefined, page: undefined })} className={`chip !px-3 !py-1.5 !text-sm border ${sort === s.k && !announcements ? "border-forest bg-forest text-white" : "border-black/10 bg-white"}`}>{s.l}</Link>)}
            <Link href={qs({ filter: announcements ? undefined : "announcements", page: undefined })} className={`chip !px-3 !py-1.5 !text-sm border ${announcements ? "border-forest bg-forest text-white" : "border-black/10 bg-white"}`}>Announcements</Link>
          </div>
          {pinned.map((p) => <PostCard key={`pin-${p.id}`} post={p} me={me} shared={p.sharedPostId ? sharedMap.get(p.sharedPostId) : null} />)}
          {posts.filter((p) => !shownPinned.has(p.id)).map((p) => <PostCard key={p.id} post={p} me={me} shared={p.sharedPostId ? sharedMap.get(p.sharedPostId) : null} />)}
          {!posts.length && <Empty title="No posts here yet">Be the first to share something!</Empty>}
          <div className="flex justify-between">
            {page > 1 ? <Link className="btn-secondary" href={qs({ page: String(page - 1) })}>← Newer</Link> : <span />}
            {posts.length === 20 && <Link className="btn-secondary" href={qs({ page: String(page + 1) })}>Older →</Link>}
          </div>
        </div>
        <aside className="order-first lg:order-last">
          <div className="card sticky top-20 p-4">
            <p className="mb-2 text-sm font-semibold">Categories</p>
            <div className="flex flex-wrap gap-1.5 lg:flex-col">
              <Link href={qs({ category: undefined, page: undefined })} className={`rounded-lg px-2.5 py-1.5 text-sm ${!category ? "bg-forest-light font-medium text-forest" : "hover:bg-mist"}`}>All posts</Link>
              {POST_CATEGORIES.map((c) => <Link key={c} href={qs({ category: c, page: undefined })} className={`rounded-lg px-2.5 py-1.5 text-sm ${category === c ? "bg-forest-light font-medium text-forest" : "hover:bg-mist"}`}>{postCategoryLabel(c)}</Link>)}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
