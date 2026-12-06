import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { Avatar, StatusChip } from "@/components/ui";
import { setRole, setSuspended, setResidency } from "@/app/actions/admin";
import { fmtDate } from "@/lib/format";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await requireAdmin();
  const q = (await searchParams).q?.trim();
  const rows = (await db.execute(sql`select u.id, u.name, u.email, u.role, u.status, u.avatar_url "avatarUrl", u.created_at "createdAt", u.email_verified_at is not null verified,
    u.block_number "blockNumber", u.residency_status "residency",
    (select count(*)::int from reports r where r.target_type='user' and r.target_id=u.id and r.status='open') reports
    from users u ${q ? sql`where u.name ilike ${"%" + q + "%"} or u.email ilike ${"%" + q + "%"}` : sql``} order by u.created_at desc limit 200`)) as unknown as { id: number; name: string; email: string; role: string; status: string; avatarUrl: string | null; createdAt: Date; verified: boolean; reports: number; blockNumber: string | null; residency: string }[];
  return (
    <div className="card overflow-hidden">
      <form className="p-4"><input name="q" defaultValue={q} className="input" placeholder="Search by name or email" /></form>
      <div className="overflow-x-auto"><table className="w-full text-sm">
        <thead className="bg-mist text-left text-xs uppercase text-charcoal/60"><tr><th className="px-4 py-2">Resident</th><th className="px-2">Joined</th><th className="px-2">Status</th><th className="px-2">Role</th><th className="px-4">Actions</th></tr></thead>
        <tbody className="divide-y divide-black/5">{rows.map((u) => (
          <tr key={u.id}>
            <td className="px-4 py-3"><Link href={`/residents/${u.id}`} className="flex items-center gap-2"><Avatar name={u.name} src={u.avatarUrl} size={32} /><span><span className="font-medium">{u.name}</span><span className="muted block text-xs">{u.email}{!u.verified && " · unverified"} · Block {u.blockNumber ?? "—"} · {u.residency}</span></span></Link>{u.reports > 0 && <span className="chip mt-1 bg-red-50 text-red-700">{u.reports} open report(s)</span>}</td>
            <td className="px-2">{u.residency !== "resident" && <form action={setResidency.bind(null, u.id, "resident")}><button className="btn-secondary !px-2 !py-1 text-xs">Confirm resident</button></form>}</td>
            <td className="px-2">{fmtDate(u.createdAt)}</td>
            <td className="px-2"><StatusChip status={u.status} /></td>
            <td className="px-2">{u.id === me.id ? <span className="capitalize">{u.role} (you)</span> : (
              <form action={setRole.bind(null, u.id)} className="flex gap-1"><select name="role" defaultValue={u.role} className="input !w-auto !py-1 text-sm"><option value="resident">Resident</option><option value="organizer">Organizer</option><option value="admin">Admin</option></select><button className="btn-secondary !px-2 !py-1 text-xs">Save</button></form>
            )}</td>
            <td className="px-4">{u.id !== me.id && <form action={setSuspended.bind(null, u.id, u.status === "active")}><button className={`btn-ghost !py-1 text-xs ${u.status === "active" ? "text-red-600" : "text-forest"}`}>{u.status === "active" ? "Suspend" : "Reinstate"}</button></form>}</td>
          </tr>
        ))}</tbody>
      </table></div>
    </div>
  );
}
