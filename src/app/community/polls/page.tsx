import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireUser } from "@/lib/auth";
import { CommunityTabs } from "@/components/section-tabs";
import { PageHeader, Avatar, StatusChip, Empty } from "@/components/ui";
import { ActionForm, Submit } from "@/components/action-form";
import { createPoll, closePoll, sharePollResults } from "@/app/actions/community";
import { PollVote } from "@/components/poll-vote";
import { ReportButton } from "@/components/report-button";
import { fmtDate, timeAgo } from "@/lib/format";

export const metadata = { title: "Polls" };

export default async function Page() {
  const me = await requireUser();
  const polls = (await db.execute(sql`
    select p.id, p.question, p.description, p.closes_at "closesAt", p.status, p.created_at "createdAt", p.creator_id "creatorId", u.name "creatorName", u.avatar_url "creatorAvatar",
      (select option_id from poll_votes v where v.poll_id=p.id and v.user_id=${me.id}) "myVote",
      coalesce((select json_agg(json_build_object('id', o.id, 'label', o.label, 'votes', (select count(*) from poll_votes v where v.option_id=o.id)) order by o.id) from poll_options o where o.poll_id=p.id), '[]') options
    from polls p join users u on u.id=p.creator_id where p.status in ('open','closed') order by (p.status='open' and (p.closes_at is null or p.closes_at>now())) desc, p.created_at desc`)) as unknown as {
      id: number; question: string; description: string | null; closesAt: Date | null; status: string; createdAt: Date; creatorId: number; creatorName: string; creatorAvatar: string | null; myVote: number | null; options: { id: number; label: string; votes: number }[] }[];
  return (
    <div>
      <PageHeader title="Polls & surveys" subtitle="Weigh in on neighborhood decisions. One vote per resident, results shown openly." />
      <CommunityTabs active="polls" />
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {polls.map((p) => {
            const open = p.status === "open" && (!p.closesAt || new Date(p.closesAt) > new Date());
            return (
              <article key={p.id} id={`poll-${p.id}`} className="card p-5">
                <div className="flex items-center gap-2">
                  <Avatar name={p.creatorName} src={p.creatorAvatar} size={28} />
                  <p className="text-sm"><b>{p.creatorName}</b> <span className="muted">· {timeAgo(p.createdAt)}</span></p>
                  <span className="ml-auto"><StatusChip status={open ? "open" : "closed"} /></span>
                </div>
                <h3 className="mt-3 text-lg font-semibold">{p.question}</h3>
                {p.description && <p className="muted text-sm">{p.description}</p>}
                <PollVote pollId={p.id} options={p.options} myVote={p.myVote} open={open} />
                <div className="muted mt-3 flex flex-wrap items-center gap-3 text-xs">
                  <span>{open ? `Closes ${fmtDate(p.closesAt)}` : `Closed ${fmtDate(p.closesAt)}`}</span>
                  {open && (p.creatorId === me.id || me.role === "admin") && <form action={closePoll.bind(null, p.id)}><button className="link">Close poll & notify voters</button></form>}
                  <form action={sharePollResults.bind(null, p.id)}><button className="link">Share results to feed</button></form>
                  {p.creatorId !== me.id && <ReportButton type="poll" id={p.id} className="hover:text-red-600" />}
                </div>
              </article>
            );
          })}
          {!polls.length && <Empty title="No polls yet" />}
        </div>
        <aside>
          <ActionForm action={createPoll} resetOnSuccess className="card sticky top-20 space-y-3 p-5">
            <h2 className="h2">Create a poll</h2>
            <div><label className="label" htmlFor="q">Question</label><input id="q" name="question" className="input" required maxLength={200} placeholder="e.g. Should we add a crosswalk on 3rd St?" /></div>
            <div><label className="label" htmlFor="d">Details (optional)</label><textarea id="d" name="description" className="input" rows={2} maxLength={500} /></div>
            <div className="space-y-2">
              <p className="label">Options</p>
              {[1, 2, 3, 4].map((i) => <input key={i} name="option" className="input" placeholder={`Option ${i}${i > 2 ? " (optional)" : ""}`} required={i <= 2} maxLength={100} />)}
            </div>
            <div><label className="label" htmlFor="days">Open for</label>
              <select id="days" name="days" className="input" defaultValue="7">{[3, 7, 14, 30].map((d) => <option key={d} value={d}>{d} days</option>)}</select></div>
            <Submit className="btn-primary w-full">Create poll</Submit>
          </ActionForm>
        </aside>
      </div>
    </div>
  );
}
