import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireUser } from "@/lib/auth";
import { HelperTabs } from "@/components/section-tabs";
import { PageHeader, Empty, StatusChip } from "@/components/ui";
import { ActionForm, Submit, ConfirmSubmit } from "@/components/action-form";
import { cancelAppointment, rescheduleAppointment } from "@/app/actions/providers";
import { fmtDate, timeAgo } from "@/lib/format";
import { labelFor } from "@/lib/hours";

export const metadata = { title: "Appointments" };
export default async function Page() {
  const me = await requireUser();
  const rows = (await db.execute(sql`select a.id, a.status, a.details, a.requested_slot "slot", a.requested_for "date", a.confirmation_source "source", a.updated_at "updatedAt", p.id "providerId", p.name, p.availability from appointments a join providers p on p.id=a.provider_id where a.user_id=${me.id} order by (a.status in ('requested','confirmed')) desc, a.updated_at desc`)) as unknown as { id: number; status: string; details: string; slot: string | null; date: Date | null; source: string | null; updatedAt: Date; providerId: number; name: string; availability: string[] | null }[];
  return (
    <div>
      <PageHeader title="Appointments" subtitle="Requests stay “awaiting provider” until the provider confirms. We never mark one confirmed on our own." />
      <HelperTabs active="appointments" />
      {!rows.length && <Empty title="No appointment requests yet">Request one from any provider’s page, or ask the AI Helper.</Empty>}
      <div className="space-y-3">
        {rows.map((a) => (
          <div key={a.id} className="card p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Link href={`/helper/providers/${a.providerId}`} className="font-semibold hover:underline">{a.name}</Link>
              <StatusChip status={a.status} />
              <span className="muted ml-auto text-xs">Updated {timeAgo(a.updatedAt)}</span>
            </div>
            <p className="mt-1 text-sm">{a.details}</p>
            <p className="muted mt-1 text-sm">Requested time: {a.slot?.includes("|") ? labelFor(a.slot) : [a.slot, a.date && fmtDate(a.date)].filter(Boolean).join(" · ") || "Flexible"}</p>
            {a.status === "confirmed" && a.source && <p className="mt-1 text-xs text-forest">✓ {a.source}</p>}
            {["requested", "confirmed"].includes(a.status) && (
              <div className="mt-3 flex flex-wrap gap-2">
                <details>
                  <summary className="btn-secondary cursor-pointer list-none !py-1.5 text-sm">Reschedule</summary>
                  <ActionForm action={rescheduleAppointment} className="mt-2 flex flex-wrap gap-2">
                    <input type="hidden" name="id" value={a.id} />
                    {a.availability?.length ? <select name="slot" className="input !w-auto">{a.availability.map((s) => <option key={s}>{s}</option>)}</select> : null}
                    <input type="date" name="preferredDate" className="input !w-auto" />
                    <Submit className="btn-primary !py-1.5">Request new time</Submit>
                  </ActionForm>
                </details>
                <form action={cancelAppointment.bind(null, a.id)}><ConfirmSubmit className="btn-ghost !py-1.5 text-sm text-red-600" message="Cancel this appointment request?">Cancel request</ConfirmSubmit></form>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
