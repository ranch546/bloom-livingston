import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { moderate } from "@/app/actions/admin";
import { togglePin } from "@/app/actions/community";
import { closePoll } from "@/app/actions/community";
import { StatusChip } from "@/components/ui";
import { timeAgo } from "@/lib/format";

export default async function Page() {
  const posts = (await db.execute(sql`select p.id, p.body, p.status, p.pinned, p.is_announcement ann, p.created_at "createdAt", u.name from posts p join users u on u.id=p.author_id order by p.is_announcement desc, p.created_at desc limit 60`)) as unknown as { id: number; body: string; status: string; pinned: boolean; ann: boolean; createdAt: Date; name: string }[];
  const comments = (await db.execute(sql`select c.id, c.body, c.status, c.post_id "postId", c.created_at "createdAt", u.name from comments c join users u on u.id=c.author_id order by c.created_at desc limit 40`)) as unknown as { id: number; body: string; status: string; postId: number; createdAt: Date; name: string }[];
  const polls = (await db.execute(sql`select p.id, p.question, p.status, u.name from polls p join users u on u.id=p.creator_id order by p.created_at desc`)) as unknown as { id: number; question: string; status: string; name: string }[];
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="card p-5 lg:col-span-2">
        <div className="mb-3 flex items-center justify-between"><h2 className="h2">Posts & announcements</h2><Link href="/community?compose=1" className="btn-primary !py-1.5 text-sm">New announcement</Link></div>
        <ul className="divide-y divide-black/5">{posts.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center gap-2 py-2.5 text-sm">
            {p.ann && <span className="chip bg-forest-light text-forest">Announcement</span>}{p.pinned && <span className="chip bg-charcoal text-white">Pinned</span>}{p.status === "removed" && <StatusChip status="removed" />}
            <Link href={`/community/post/${p.id}`} className="min-w-0 flex-1 truncate hover:underline">{p.body}</Link>
            <span className="muted text-xs">{p.name} · {timeAgo(p.createdAt)}</span>
            <form action={togglePin.bind(null, p.id)}><button className="btn-ghost !px-2 !py-1 text-xs">{p.pinned ? "Unpin" : "Pin"}</button></form>
            <form action={moderate.bind(null, "post", p.id, p.status === "removed")}><button className={`btn-ghost !px-2 !py-1 text-xs ${p.status === "removed" ? "text-forest" : "text-red-600"}`}>{p.status === "removed" ? "Restore" : "Remove"}</button></form>
          </li>))}</ul>
      </section>
      <section className="card p-5">
        <h2 className="h2 mb-3">Recent comments</h2>
        <ul className="divide-y divide-black/5">{comments.map((c) => (
          <li key={c.id} className="flex items-center gap-2 py-2 text-sm"><Link href={`/community/post/${c.postId}`} className="min-w-0 flex-1 truncate hover:underline">{c.name}: {c.body}</Link>
            <form action={moderate.bind(null, "comment", c.id, c.status === "removed")}><button className={`btn-ghost !px-2 !py-1 text-xs ${c.status === "removed" ? "text-forest" : "text-red-600"}`}>{c.status === "removed" ? "Restore" : "Remove"}</button></form></li>))}</ul>
      </section>
      <section className="card p-5">
        <h2 className="h2 mb-3">Polls</h2>
        <ul className="divide-y divide-black/5">{polls.map((p) => (
          <li key={p.id} className="flex items-center gap-2 py-2 text-sm"><span className="min-w-0 flex-1 truncate">{p.question}</span><StatusChip status={p.status} />
            {p.status === "open" && <form action={closePoll.bind(null, p.id)}><button className="btn-ghost !px-2 !py-1 text-xs">Close</button></form>}
            <form action={moderate.bind(null, "poll", p.id, p.status === "removed")}><button className={`btn-ghost !px-2 !py-1 text-xs ${p.status === "removed" ? "text-forest" : "text-red-600"}`}>{p.status === "removed" ? "Restore" : "Remove"}</button></form></li>))}</ul>
      </section>
    </div>
  );
}
