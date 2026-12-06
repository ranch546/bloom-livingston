import { notFound } from "next/navigation";
import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireUser } from "@/lib/auth";
import { feedPosts } from "@/lib/queries";
import { PostCard } from "@/components/post-card";
import { Avatar } from "@/components/ui";
import { ActionForm, Submit } from "@/components/action-form";
import { addComment, deleteComment } from "@/app/actions/community";
import { ReportButton } from "@/components/report-button";
import { timeAgo } from "@/lib/format";

type C = { id: number; parentId: number | null; body: string; createdAt: Date; authorId: number; authorName: string; authorAvatar: string | null };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [post] = await feedPosts(me.id, { ids: [id], limit: 1 });
  if (!post) notFound();
  const shared = post.sharedPostId ? (await feedPosts(me.id, { ids: [post.sharedPostId], limit: 1 }))[0] : null;
  const comments = (await db.execute(sql`
    select c.id, c.parent_id "parentId", c.body, c.created_at "createdAt", u.id "authorId", u.name "authorName", u.avatar_url "authorAvatar"
    from comments c join users u on u.id=c.author_id
    where c.post_id=${id} and c.status='visible' and c.author_id not in (select blocked_id from blocks where blocker_id=${me.id})
    order by c.created_at`)) as unknown as C[];
  const top = comments.filter((c) => !c.parentId);
  const replies = (pid: number) => comments.filter((c) => c.parentId === pid);

  const Comment = ({ c, depth }: { c: C; depth: number }) => (
    <div className={depth ? "ml-11 mt-3" : ""}>
      <div className="flex gap-3">
        <Link href={`/residents/${c.authorId}`}><Avatar name={c.authorName} src={c.authorAvatar} size={depth ? 30 : 36} /></Link>
        <div className="min-w-0 flex-1">
          <div className="rounded-2xl bg-mist px-3.5 py-2.5">
            <Link href={`/residents/${c.authorId}`} className="text-sm font-semibold hover:underline">{c.authorName}</Link>
            <p className="whitespace-pre-line text-[15px]">{c.body}</p>
          </div>
          <div className="muted mt-1 flex items-center gap-3 px-2 text-xs">
            <span>{timeAgo(c.createdAt)}</span>
            <details className="group">
              <summary className="cursor-pointer list-none font-medium hover:text-forest">Reply</summary>
              <ActionForm action={addComment} resetOnSuccess className="mt-2 flex gap-2">
                <input type="hidden" name="postId" value={id} /><input type="hidden" name="parentId" value={c.parentId ?? c.id} />
                <input name="body" className="input !py-1.5 text-sm" placeholder={`Reply to ${c.authorName.split(" ")[0]}…`} required maxLength={2000} />
                <Submit className="btn-primary !py-1.5">Reply</Submit>
              </ActionForm>
            </details>
            {(c.authorId === me.id || me.role === "admin") ? (
              <form action={deleteComment.bind(null, c.id)}><button className="hover:text-red-600">Delete</button></form>
            ) : <ReportButton type="comment" id={c.id} className="hover:text-red-600" />}
          </div>
          {replies(c.id).map((r) => <Comment key={r.id} c={r} depth={1} />)}
        </div>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/community" className="link text-sm">← Back to feed</Link>
      <PostCard post={post} me={me} shared={shared} />
      <section id="comments" className="card p-5">
        <h2 className="h2 mb-4">Comments ({comments.length})</h2>
        <ActionForm action={addComment} resetOnSuccess className="mb-6 flex gap-3">
          <Avatar name={me.name} src={me.avatarUrl} size={36} />
          <input type="hidden" name="postId" value={id} />
          <input name="body" className="input" placeholder="Write a comment…" required maxLength={2000} />
          <Submit>Comment</Submit>
        </ActionForm>
        <div className="space-y-4">{top.map((c) => <Comment key={c.id} c={c} depth={0} />)}</div>
        {!comments.length && <p className="muted text-sm">No comments yet. Start the conversation!</p>}
      </section>
    </div>
  );
}
