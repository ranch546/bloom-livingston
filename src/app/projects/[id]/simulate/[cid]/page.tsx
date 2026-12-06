import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { FlaskConical } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { simulatePayment } from "@/app/actions/projects";
import { money } from "@/lib/format";

export const metadata = { title: "Payment simulator" };
export default async function Page({ params }: { params: Promise<{ id: string; cid: string }> }) {
  const me = await requireUser();
  const { cid } = await params;
  const c = await db.query.contributions.findFirst({ where: and(eq(schema.contributions.id, Number(cid)), eq(schema.contributions.userId, me.id)) });
  if (!c || c.mode !== "simulated") notFound();
  const p = await db.query.projects.findFirst({ where: eq(schema.projects.id, c.projectId) });
  return (
    <div className="mx-auto max-w-md">
      <div className="card overflow-hidden border-2 border-dashed border-amber-300">
        <div className="flex items-center gap-2 bg-amber-100 px-5 py-3 font-semibold text-amber-900"><FlaskConical size={18} /> Payment simulator — not a real payment</div>
        <div className="space-y-4 p-6">
          <p className="text-sm">This page stands in for a real payment provider so the full flow can be tested. Choosing an outcome records a <b>simulated</b> contribution. No card is charged and no money moves. Simulated contributions are labeled everywhere they appear and kept separate in the admin financial records.</p>
          <div className="rounded-xl bg-mist p-4"><p className="muted text-sm">{p?.title}</p><p className="text-2xl font-semibold">{money(c.amountCents)}</p><p className="muted text-xs">Status: {c.status}</p></div>
          {c.status === "pending" ? (
            <div className="grid grid-cols-2 gap-2">
              <form action={simulatePayment.bind(null, c.id, "success")}><button className="btn-primary w-full">Simulate success</button></form>
              <form action={simulatePayment.bind(null, c.id, "fail")}><button className="btn-secondary w-full">Simulate failure</button></form>
            </div>
          ) : <p className="text-sm">This simulated payment was already processed.</p>}
          <p className="muted text-xs">To take real contributions, an admin adds Stripe keys (STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET). The simulator turns off automatically.</p>
        </div>
      </div>
    </div>
  );
}
