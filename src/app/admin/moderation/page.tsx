import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { moderate } from "@/app/actions/admin";
import { timeAgo } from "@/lib/format";

export const metadata = { title: "Moderation" };

type Held = { id: number; body: string; status: string; createdAt: Date; name: string; kind: string };
type Log = { id: number; action: string; details: string | null; createdAt: Date; name: string | null };

export default async function Page() {
  await requireAdmin();
  const held = (await db.execute(sql`
    select * from (
      select p.id, p.body, p.status, p.created_at "createdAt", u.name, 'post' kind from posts p join users u on u.id=p.author_id where p.status='held'
      union all
      select c.id, c.body, c.status, c.created_at, u.name, 'comment' from comments c join users u on u.id=c.author_id where c.status='held'
    ) q order by "createdAt" desc limit 40
  `)) as unknown as Held[];
  const logs = (await db.execute(sql`
    select a.id, a.action, a.details, a.created_at "createdAt", u.name
    from audit_log a left join users u on u.id=a.actor_id
    where a.action like 'moderation.%' or a.action like 'residency.%'
    order by a.created_at desc limit 40
  `)) as unknown as Log[];
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl">Iris queue</h1>
        <p className="muted mt-1 text-sm">Held posts wait here. Restore publishes them. Remove keeps them off the block. Appeals are in the log, and a person decides them.</p>
      </div>
      <section className="space-y-3">
        <h2 className="text-xl">Waiting</h2>
        {held.length ? held.map((h) => (
          <article key={`${h.kind}-${h.id}`} className="card p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em]">{h.kind} · {h.name} · {timeAgo(h.createdAt)}</p>
            <p className="mt-2 text-sm">{h.body}</p>
            <div className="mt-3 flex gap-2">
              <form action={moderate.bind(null, h.kind as "post", h.id, true)}><button className="btn-primary !py-1.5 text-xs">Restore</button></form>
              <form action={moderate.bind(null, h.kind as "post", h.id, false)}><button className="btn-secondary !py-1.5 text-xs">Remove</button></form>
            </div>
          </article>
        )) : <p className="card p-4 text-sm">Nothing is held.</p>}
      </section>
      <section>
        <h2 className="mb-3 text-xl">Log</h2>
        <ul className="card divide-y divide-black/5">
          {logs.map((l) => (
            <li key={l.id} className="px-4 py-3 text-sm">
              <p className="font-medium">{l.action} {l.name ? `· ${l.name}` : ""}</p>
              {l.details && <p className="muted mt-1">{l.details}</p>}
              <p className="muted text-xs">{timeAgo(l.createdAt)}</p>
            </li>
          ))}
          {!logs.length && <li className="px-4 py-3 text-sm">No moderation events yet.</li>}
        </ul>
      </section>
    </div>
  );
}
