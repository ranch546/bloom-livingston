import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { StatusChip, Empty } from "@/components/ui";
import { recordProviderResponse } from "@/app/actions/admin";
import { fmtDate, timeAgo } from "@/lib/format";

export default async function Page() {
  const rows = (await db.execute(sql`select a.id, a.status, a.details, a.requested_slot slot, a.requested_for "date", a.confirmation_source source, a.created_at "createdAt", u.name resident, u.email, p.id pid, p.name provider, p.phone, p.email pemail from appointments a join users u on u.id=a.user_id join providers p on p.id=a.provider_id order by (a.status='requested') desc, a.updated_at desc limit 100`)) as unknown as { id: number; status: string; details: string; slot: string | null; date: Date | null; source: string | null; createdAt: Date; resident: string; email: string; pid: number; provider: string; phone: string | null; pemail: string | null }[];
  return (
    <div className="space-y-3">
      <p className="muted text-sm">Providers don’t have Bloom accounts yet, so requests are relayed by admins. Contact the provider, then record their actual answer here. Never mark a request confirmed without hearing from the provider.</p>
      {!rows.length && <Empty title="No appointment requests" />}
      {rows.map((a) => (
        <div key={a.id} className="card p-5 text-sm">
          <div className="flex flex-wrap items-center gap-2"><b>{a.resident}</b> → <Link className="font-semibold hover:underline" href={`/helper/providers/${a.pid}`}>{a.provider}</Link><StatusChip status={a.status} /><span className="muted ml-auto text-xs">{timeAgo(a.createdAt)}</span></div>
          <p className="mt-1">{a.details}</p>
          <p className="muted">Requested: {[a.slot, a.date && fmtDate(a.date)].filter(Boolean).join(" · ") || "flexible"} · Provider contact: {a.phone ?? "—"} {a.pemail && `· ${a.pemail}`}</p>
          {a.source && <p className="mt-1 text-xs text-forest">{a.source}</p>}
          {a.status === "requested" && (
            <form action={recordProviderResponse.bind(null, a.id)} className="mt-3 flex flex-wrap gap-2">
              <input name="how" className="input !w-auto flex-1 !py-1.5" placeholder="How the provider answered, e.g. “phone call with Luis, 2pm Wed”" required />
              <button name="decision" value="confirmed" className="btn-primary !py-1.5 text-xs">Provider confirmed</button>
              <button name="decision" value="declined" className="btn-secondary !py-1.5 text-xs">Provider declined</button>
            </form>
          )}
          {a.status === "confirmed" && <form action={recordProviderResponse.bind(null, a.id)} className="mt-2"><button name="decision" value="completed" className="btn-ghost !py-1 text-xs">Mark completed</button></form>}
        </div>
      ))}
    </div>
  );
}
