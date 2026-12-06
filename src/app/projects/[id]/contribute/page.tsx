import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { loadProject } from "../data";
import { ActionForm, Submit } from "@/components/action-form";
import { startContribution } from "@/app/actions/projects";
import { paymentConfig } from "@/lib/payments";
import { SafeImg } from "@/components/safe-img";
import { TestBadge } from "@/components/ui";
import { money } from "@/lib/format";

export const metadata = { title: "Review contribution" };
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ amount?: string; cancelled?: string }> }) {
  const me = await requireUser();
  const { p } = await loadProject((await params).id, me);
  const sp = await searchParams;
  const amount = Math.max(1, Math.min(10000, Math.round(Number(sp.amount ?? 25) * 100) / 100 || 25));
  const cfg = paymentConfig();
  return (
    <div className="mx-auto max-w-lg">
      <Link href={`/projects/${p.id}`} className="link text-sm">← Back to project</Link>
      <h1 className="h1 mt-3">Review your contribution</h1>
      {sp.cancelled && <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">Checkout was cancelled. You haven’t been charged.</p>}
      <div className="card mt-6 overflow-hidden">
        <div className="flex gap-4 p-5">
          <SafeImg src={p.imageUrl} alt="" className="h-16 w-16 rounded-xl object-cover" />
          <div><p className="font-semibold">{p.title}</p><p className="muted text-sm">{p.location}</p></div>
        </div>
        <ActionForm action={startContribution} className="space-y-4 border-t border-black/5 p-5">
          <input type="hidden" name="projectId" value={p.id} />
          <div>
            <label className="label" htmlFor="amount">Amount (USD)</label>
            <input id="amount" name="amount" type="number" min={1} max={10000} step="0.01" defaultValue={amount} className="input text-lg font-semibold" required />
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="anonymous" className="accent-forest" /> Contribute anonymously (your name won’t appear on the project)</label>
          <div className="rounded-xl bg-mist p-3 text-sm">
            <div className="flex justify-between"><span>Contribution</span><span className="font-semibold">{money(amount * 100)}</span></div>
            <div className="muted flex justify-between text-xs"><span>Platform fee</span><span>$0</span></div>
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <TestBadge mode={cfg.mode} />
            <span>{cfg.mode === "simulated" ? "No payment provider is connected. You’ll go to a simulator page; no card is charged and no money moves." : cfg.mode === "test" ? "Stripe test mode: use card 4242 4242 4242 4242. No real money moves." : "You’ll be charged real money through Stripe."}</span>
          </div>
          <Submit className="btn-primary w-full !py-3" pendingText="Redirecting…">{cfg.provider === "stripe" ? "Continue to secure checkout" : "Continue to payment simulator"}</Submit>
          <p className="muted flex items-center justify-center gap-1 text-xs"><ShieldCheck size={14} /> Card details are handled by the payment provider. Bloom never sees them.</p>
        </ActionForm>
      </div>
    </div>
  );
}
