"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const presets = [10, 25, 50, 100, 250];
export function ContributeBox({ projectId }: { projectId: number }) {
  const [amt, setAmt] = useState<number | "">(25);
  const router = useRouter();
  return (
    <div className="mt-5">
      <p className="label">Choose an amount</p>
      <div className="grid grid-cols-5 gap-1.5">
        {presets.map((p) => <button key={p} type="button" onClick={() => setAmt(p)} className={`rounded-xl border py-2 text-sm font-medium transition ${amt === p ? "border-forest bg-forest-light text-forest" : "border-black/10 hover:border-forest"}`}>${p}</button>)}
      </div>
      <div className="relative mt-2">
        <span className="muted absolute left-3.5 top-1/2 -translate-y-1/2">$</span>
        <input aria-label="Custom amount" type="number" min={1} max={10000} step="1" inputMode="decimal" className="input !pl-7" placeholder="Custom amount" value={amt} onChange={(e) => setAmt(e.target.value === "" ? "" : Number(e.target.value))} />
      </div>
      <button className="btn-primary mt-3 w-full !py-3" disabled={!amt || Number(amt) < 1} onClick={() => router.push(`/projects/${projectId}/contribute?amount=${amt}`)}>Review contribution</button>
      <p className="muted mt-2 text-center text-xs">Every contribution counts the same toward recognition. We never rank neighbors by amount.</p>
    </div>
  );
}
