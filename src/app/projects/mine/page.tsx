import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireUser } from "@/lib/auth";
import { ProjectTabs } from "@/components/section-tabs";
import { PageHeader, StatusChip, TestBadge, Empty } from "@/components/ui";
import { money, fmtDate } from "@/lib/format";

export const metadata = { title: "My contributions" };
export default async function Page() {
  const me = await requireUser();
  const rows = (await db.execute(sql`select c.id, c.amount_cents "amountCents", c.status, c.mode, c.created_at "createdAt", c.anonymous, p.id "projectId", p.title from contributions c join projects p on p.id=c.project_id where c.user_id=${me.id} order by c.created_at desc`)) as unknown as { id: number; amountCents: number; status: string; mode: string; createdAt: Date; anonymous: boolean; projectId: number; title: string }[];
  const proposals = (await db.execute(sql`select id, title, status, created_at "createdAt", review_note "reviewNote" from projects where organizer_id=${me.id} order by created_at desc`)) as unknown as { id: number; title: string; status: string; createdAt: Date; reviewNote: string | null }[];
  const confirmed = rows.filter((r) => r.status === "confirmed");
  return (
    <div>
      <PageHeader title="My contributions" subtitle="Your private giving history. Only you can see amounts here." />
      <ProjectTabs active="mine" />
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <section className="card overflow-hidden">
          <div className="p-5"><p className="muted text-sm">Projects supported</p><p className="text-2xl font-semibold">{new Set(confirmed.map((r) => r.projectId)).size}</p></div>
          {rows.length ? (
            <ul className="divide-y divide-black/5 border-t border-black/5">
              {rows.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                  <div className="min-w-0 flex-1"><Link href={`/projects/${r.projectId}/confirmation/${r.id}`} className="font-medium hover:underline">{r.title}</Link><p className="muted text-xs">{fmtDate(r.createdAt, true)} · BB-{String(r.id).padStart(6, "0")}{r.anonymous && " · anonymous"}</p></div>
                  <TestBadge mode={r.mode} /><StatusChip status={r.status} /><span className="w-20 text-right font-semibold">{money(r.amountCents)}</span>
                </li>
              ))}
            </ul>
          ) : <div className="p-5"><Empty title="No contributions yet"><Link className="link" href="/projects">Explore projects</Link></Empty></div>}
        </section>
        <section>
          <h2 className="h2 mb-3">My proposals</h2>
          <div className="space-y-2">
            {proposals.map((p) => <Link key={p.id} href={`/projects/${p.id}`} className="card flex items-center justify-between gap-2 p-4 text-sm hover:shadow-lg"><span className="font-medium">{p.title}</span><StatusChip status={p.status} /></Link>)}
            {!proposals.length && <p className="muted text-sm">You haven’t proposed a project yet. <Link href="/projects/new" className="link">Propose one</Link></p>}
          </div>
        </section>
      </div>
    </div>
  );
}
