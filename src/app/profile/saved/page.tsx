import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireUser } from "@/lib/auth";
import { feedPosts } from "@/lib/queries";
import { ProfileTabs } from "@/components/section-tabs";
import { PageHeader, Empty } from "@/components/ui";
import { PostCard } from "@/components/post-card";

export const metadata = { title: "Saved" };
export default async function Page() {
  const me = await requireUser();
  const posts = await feedPosts(me.id, { savedBy: me.id, limit: 50 });
  const [{ n }] = (await db.execute(sql`select count(*)::int n from saved_contacts where user_id=${me.id}`)) as unknown as { n: number }[];
  return (
    <div>
      <PageHeader title="Saved content" />
      <ProfileTabs active="saved" />
      <p className="mb-4 text-sm">You also have <Link href="/helper/saved" className="link">{n} saved service provider{n === 1 ? "" : "s"}</Link>.</p>
      <div className="mx-auto max-w-2xl space-y-4">{posts.length ? posts.map((p) => <PostCard key={p.id} post={p} me={me} />) : <Empty title="No saved posts">Tap the bookmark on any post to save it here.</Empty>}</div>
    </div>
  );
}
