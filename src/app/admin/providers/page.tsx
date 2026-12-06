import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { StatusChip, VerifiedBadge } from "@/components/ui";
import { setProviderVerified, setProviderStatus, updateAvailability, moderate } from "@/app/actions/admin";
import { timeAgo } from "@/lib/format";

export default async function Page() {
  const rows = (await db.execute(sql`select p.id, p.name, p.category, p.status, p.verified, p.verification_note "note", p.availability, p.is_sample "isSample",
    (select count(*)::int from reports r where r.target_type='provider' and r.target_id=p.id and r.status='open') reports,
    (select name from users where id=p.added_by) "addedBy"
    from providers p order by (p.status='hidden') desc, reports desc, p.name`)) as unknown as { id: number; name: string; category: string; status: string; verified: boolean; note: string | null; availability: string[] | null; isSample: boolean; reports: number; addedBy: string | null }[];
  const reviews = (await db.execute(sql`select r.id, r.rating, r.body, r.status, r.created_at "createdAt", u.name, p.name provider, p.id pid from reviews r join users u on u.id=r.user_id join providers p on p.id=r.provider_id order by r.created_at desc limit 30`)) as unknown as { id: number; rating: number; body: string; status: string; createdAt: Date; name: string; provider: string; pid: number }[];
  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h2 className="h2">Provider listings</h2>
        <p className="muted text-sm">Mark a listing verified only after you independently confirm its details (for example license lookup, proof of insurance). Residents see verification separately from community recommendations.</p>
        {rows.map((p) => (
          <details key={p.id} className="card p-4">
            <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-sm">
              <span className="font-semibold">{p.name}</span><span className="muted">{p.category}</span>
              {p.status === "hidden" && <StatusChip status="pending" />}{p.verified && <VerifiedBadge note={p.note} />}
              {p.reports > 0 && <span className="chip bg-red-50 text-red-700">{p.reports} report(s)</span>}
              {p.addedBy && p.status === "hidden" && <span className="muted text-xs">suggested by {p.addedBy}</span>}
              <Link href={`/helper/providers/${p.id}`} className="link ml-auto text-xs">Open</Link>
            </summary>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <form action={setProviderStatus.bind(null, p.id, p.status === "active" ? "hidden" : "active")}><button className={p.status === "active" ? "btn-secondary w-full" : "btn-primary w-full"}>{p.status === "active" ? "Hide listing" : "Publish listing"}</button></form>
              <form action={setProviderVerified.bind(null, p.id)} className="space-y-2">
                <input type="hidden" name="verified" value={String(!p.verified)} />
                {!p.verified && <input name="note" className="input !py-1.5 text-sm" placeholder="How was it verified?" required />}
                <button className="btn-secondary w-full">{p.verified ? "Remove verification" : "Mark verified"}</button>
              </form>
              <form action={updateAvailability.bind(null, p.id)} className="space-y-2">
                <textarea name="availability" className="input text-sm" rows={3} defaultValue={(p.availability ?? []).join("\n")} placeholder={"Availability windows provided by the business, one per line"} />
                <button className="btn-secondary w-full">Save availability</button>
              </form>
            </div>
          </details>
        ))}
      </section>
      <section className="card p-5">
        <h2 className="h2 mb-3">Recent reviews</h2>
        <ul className="divide-y divide-black/5">{reviews.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
            <span className="text-amber-500">{"★".repeat(r.rating)}</span><Link className="font-medium hover:underline" href={`/helper/providers/${r.pid}`}>{r.provider}</Link>
            <span className="min-w-0 flex-1 truncate">{r.name}: {r.body}</span><span className="muted text-xs">{timeAgo(r.createdAt)}</span>
            <form action={moderate.bind(null, "review", r.id, r.status === "removed")}><button className={`btn-ghost !px-2 !py-1 text-xs ${r.status === "removed" ? "text-forest" : "text-red-600"}`}>{r.status === "removed" ? "Restore" : "Remove"}</button></form>
          </li>))}</ul>
      </section>
    </div>
  );
}
