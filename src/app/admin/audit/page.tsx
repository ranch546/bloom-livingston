import { sql } from "drizzle-orm";
import { db } from "@/db";
import { fmtDate } from "@/lib/format";

export default async function Page() {
  const rows = (await db.execute(sql`select a.*, a.target_type "targetType", a.target_id "targetId", a.created_at "createdAt", u.name actor from audit_log a left join users u on u.id=a.actor_id order by a.id desc limit 300`)) as unknown as { id: number; action: string; targetType: string | null; targetId: number | null; details: string | null; createdAt: Date; actor: string | null }[];
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-mist text-left text-xs uppercase text-charcoal/60"><tr><th className="px-5 py-2">When</th><th className="px-2">Who</th><th className="px-2">Action</th><th className="px-2">Target</th><th className="px-5">Details</th></tr></thead>
        <tbody className="divide-y divide-black/5">{rows.map((r) => <tr key={r.id}><td className="whitespace-nowrap px-5 py-2">{fmtDate(r.createdAt, true)}</td><td className="px-2">{r.actor ?? "system"}</td><td className="px-2 font-mono text-xs">{r.action}</td><td className="px-2">{r.targetType} {r.targetId}</td><td className="muted px-5 text-xs">{r.details}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
