"use client";
import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { vote } from "@/app/actions/community";

export function PollVote({ pollId, options, myVote, open }: { pollId: number; options: { id: number; label: string; votes: number }[]; myVote: number | null; open: boolean }) {
  const [mine, setMine] = useState(myVote);
  const [opts, setOpts] = useState(options);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const total = opts.reduce((a, o) => a + Number(o.votes), 0);
  const showResults = mine !== null || !open;
  return (
    <div className="mt-4 space-y-2">
      {opts.map((o) => {
        const pct = total ? Math.round((Number(o.votes) / total) * 100) : 0;
        return showResults ? (
          <div key={o.id} className="relative overflow-hidden rounded-xl border border-black/10 px-3.5 py-2.5">
            <div className={`absolute inset-y-0 left-0 ${mine === o.id ? "bg-forest/20" : "bg-black/5"} transition-all duration-700`} style={{ width: `${pct}%` }} />
            <div className="relative flex justify-between text-sm">
              <span className="flex items-center gap-1.5">{mine === o.id && <Check size={14} className="text-forest" />}{o.label}</span>
              <span className="font-semibold">{pct}% <span className="muted font-normal">({o.votes})</span></span>
            </div>
          </div>
        ) : (
          <button key={o.id} disabled={pending} className="w-full rounded-xl border border-black/10 px-3.5 py-2.5 text-left text-sm transition hover:border-forest hover:bg-forest-light"
            onClick={() => start(async () => {
              const e = await vote(pollId, o.id);
              if (e) setErr(e); else { setMine(o.id); setOpts(opts.map((x) => x.id === o.id ? { ...x, votes: Number(x.votes) + 1 } : x)); }
            })}>{o.label}</button>
        );
      })}
      <p className="muted text-xs">{total} vote{total === 1 ? "" : "s"}{mine !== null && " · You voted"}</p>
      {err && <p className="text-sm text-red-600">{err}</p>}
    </div>
  );
}
