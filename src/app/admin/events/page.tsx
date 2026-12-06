import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { StatusChip } from "@/components/ui";
import { reviewEvent, cancelEvent } from "@/app/actions/events";
import { fmtDate } from "@/lib/format";

export default async function Page() {
  const rows = (await db.execute(sql`select e.id, e.title, e.type, e.status, e.starts_at "startsAt", e.capacity, e.location, u.name organizer, (select count(*)::int from rsvps r where r.event_id=e.id) rsvps from events e join users u on u.id=e.organizer_id order by (e.status='pending') desc, e.starts_at desc`)) as unknown as { id: number; title: string; type: string; status: string; startsAt: Date; capacity: number | null; location: string; organizer: string; rsvps: number }[];
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-mist text-left text-xs uppercase text-charcoal/60"><tr><th className="px-5 py-2">Event</th><th className="px-2">When</th><th className="px-2">Organizer</th><th className="px-2">Registrations</th><th className="px-2">Status</th><th className="px-5">Actions</th></tr></thead>
        <tbody className="divide-y divide-black/5">{rows.map((e) => (
          <tr key={e.id}>
            <td className="px-5 py-2.5"><Link className="font-medium hover:underline" href={`/community/events/${e.id}`}>{e.title}</Link><span className="muted block text-xs">{e.type} · {e.location}</span></td>
            <td className="px-2">{fmtDate(e.startsAt, true)}</td><td className="px-2">{e.organizer}</td>
            <td className="px-2">{e.rsvps}{e.capacity && ` / ${e.capacity}`}</td><td className="px-2"><StatusChip status={e.status} /></td>
            <td className="space-x-1 px-5">
              {e.status === "pending" && <><form className="inline" action={reviewEvent.bind(null, e.id, "approved")}><button className="btn-primary !py-1 text-xs">Approve</button></form><form className="inline" action={reviewEvent.bind(null, e.id, "rejected")}><button className="btn-ghost !py-1 text-xs text-red-600">Reject</button></form></>}
              {e.status === "approved" && <form className="inline" action={cancelEvent.bind(null, e.id)}><button className="btn-ghost !py-1 text-xs text-red-600">Cancel</button></form>}
            </td>
          </tr>))}</tbody>
      </table>
    </div>
  );
}
