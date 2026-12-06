import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { StatusChip, Empty } from "@/components/ui";
import { resolveReport } from "@/app/actions/admin";
import { timeAgo } from "@/lib/format";

const link = (t: string, id: number, extra: number | null) => ({ post: `/community/post/${id}`, comment: extra ? `/community/post/${extra}` : "#", provider: `/helper/providers/${id}`, review: extra ? `/helper/providers/${extra}` : "#", user: `/residents/${id}`, message: "#", poll: `/community/polls#poll-${id}` } as Record<string, string>)[t];
export default async function Page({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  const all = (await searchParams).all;
  const rows = (await db.execute(sql`select r.*, r.target_type "targetType", r.target_id "targetId", r.created_at "createdAt", u.name reporter,
    case r.target_type when 'post' then (select left(body,200) from posts where id=r.target_id) when 'comment' then (select left(body,200) from comments where id=r.target_id)
      when 'review' then (select left(body,200) from reviews where id=r.target_id) when 'provider' then (select name from providers where id=r.target_id)
      when 'user' then (select name from users where id=r.target_id) when 'message' then (select left(body,200) from messages where id=r.target_id) when 'poll' then (select question from polls where id=r.target_id) end content,
    case r.target_type when 'comment' then (select post_id from comments where id=r.target_id) when 'review' then (select provider_id from reviews where id=r.target_id) end parent
    from reports r join users u on u.id=r.reporter_id ${all ? sql`` : sql`where r.status='open'`} order by r.created_at desc limit 200`)) as unknown as { id: number; targetType: string; targetId: number; reason: string; status: string; createdAt: Date; reporter: string; content: string | null; parent: number | null; resolution_note: string | null }[];
  return (
    <div className="space-y-3">
      <Link href={all ? "/admin/reports" : "/admin/reports?all=1"} className="link text-sm">{all ? "Show open only" : "Show all reports"}</Link>
      {!rows.length && <Empty title="No open reports 🎉" />}
      {rows.map((r) => (
        <div key={r.id} className="card p-5">
          <div className="flex flex-wrap items-center gap-2 text-sm"><span className="chip bg-mist capitalize">{r.targetType}</span><StatusChip status={r.status} /><span className="muted">Reported by {r.reporter} · {timeAgo(r.createdAt)}</span><Link href={link(r.targetType, r.targetId, r.parent)} className="link ml-auto">View</Link></div>
          <p className="mt-2 text-sm"><b>Reason:</b> {r.reason}</p>
          {r.content && <blockquote className="mt-2 rounded-xl bg-mist p-3 text-sm">{r.content}</blockquote>}
          {r.status === "open" && (
            <form action={resolveReport.bind(null, r.id)} className="mt-3 flex flex-wrap gap-2">
              <input name="note" className="input !w-auto flex-1 !py-1.5" placeholder="Resolution note (optional)" />
              <button name="action" value="remove" className="btn-danger !py-1.5 text-xs">{r.targetType === "user" ? "Suspend user" : r.targetType === "provider" ? "Hide listing" : "Remove content"}</button>
              <button name="action" value="resolve" className="btn-secondary !py-1.5 text-xs">{r.targetType === "provider" ? "Fixed / resolved" : "Resolve, keep content"}</button>
              <button name="action" value="dismiss" className="btn-ghost !py-1.5 text-xs">Dismiss</button>
            </form>
          )}
        </div>
      ))}
    </div>
  );
}
