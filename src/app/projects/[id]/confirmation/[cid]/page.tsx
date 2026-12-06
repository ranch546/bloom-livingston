import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { CheckCircle2, XCircle, Clock } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { verifyStripeSession } from "@/app/actions/projects";
import { TestBadge } from "@/components/ui";
import { money, fmtDate } from "@/lib/format";

export const metadata = { title: "Contribution" };
export default async function Page({ params, searchParams }: { params: Promise<{ id: string; cid: string }>; searchParams: Promise<{ session_id?: string }> }) {
  const me = await requireUser();
  const { cid } = await params; const sp = await searchParams;
  if (sp.session_id) await verifyStripeSession(Number(cid), sp.session_id);
  const c = await db.query.contributions.findFirst({ where: and(eq(schema.contributions.id, Number(cid)), eq(schema.contributions.userId, me.id)) });
  if (!c) notFound();
  const p = await db.query.projects.findFirst({ where: eq(schema.projects.id, c.projectId) });
  const Icon = c.status === "confirmed" ? CheckCircle2 : c.status === "pending" ? Clock : XCircle;
  return (
    <div className="mx-auto max-w-md text-center">
      <div className="card p-8">
        <Icon size={56} className={`mx-auto ${c.status === "confirmed" ? "text-forest" : c.status === "pending" ? "text-amber-500" : "text-red-500"}`} />
        <h1 className="mt-4 text-2xl font-semibold">{c.status === "confirmed" ? "Thank you, neighbor!" : c.status === "pending" ? "Waiting for payment confirmation" : "Payment didn’t go through"}</h1>
        <p className="muted mt-2">{c.status === "confirmed" ? `Your ${money(c.amountCents)} contribution to ${p?.title} is confirmed and the project total has been updated.` : c.status === "pending" ? "We haven’t received confirmation from the payment provider yet. Refresh in a moment. We only count a contribution once it’s confirmed." : "You weren’t charged. You can try again from the project page."}</p>
        <div className="mt-4 flex justify-center"><TestBadge mode={c.mode} /></div>
        <dl className="mt-6 space-y-1 rounded-xl bg-mist p-4 text-left text-sm">
          <div className="flex justify-between"><dt className="muted">Reference</dt><dd>BB-{String(c.id).padStart(6, "0")}</dd></div>
          <div className="flex justify-between"><dt className="muted">Amount</dt><dd>{money(c.amountCents)}</dd></div>
          <div className="flex justify-between"><dt className="muted">Date</dt><dd>{fmtDate(c.confirmedAt ?? c.createdAt, true)}</dd></div>
          <div className="flex justify-between"><dt className="muted">Shown as</dt><dd>{c.anonymous ? "Anonymous" : me.name}</dd></div>
        </dl>
        <div className="mt-6 grid gap-2">
          <Link href={`/projects/${c.projectId}`} className="btn-primary">Back to project</Link>
          <Link href="/projects/mine" className="btn-secondary">View my contribution history</Link>
        </div>
      </div>
    </div>
  );
}
