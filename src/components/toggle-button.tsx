"use client";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";

export function ToggleButton({ action, on, onLabel, offLabel, className = "" }: { action: () => Promise<string | null>; on: boolean; onLabel: string; offLabel: string; className?: string }) {
  const [state, setState] = useState(on);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div>
      <button className={`${state ? "btn-secondary" : "btn-primary"} w-full ${className}`} disabled={pending}
        onClick={() => start(async () => { const e = await action(); if (e) setErr(e); else { setErr(null); setState(!state); } })}>
        {pending && <Loader2 size={16} className="animate-spin" />}{state ? onLabel : offLabel}
      </button>
      {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
    </div>
  );
}
