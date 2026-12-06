"use client";
import { useTransition, useState } from "react";
import { Flag } from "lucide-react";
import { report } from "@/app/actions/community";

export function ReportButton({ type, id, className = "btn-ghost text-sm", label = "Report", icon = false }: { type: "post" | "comment" | "provider" | "review" | "user" | "message" | "poll"; id: number; className?: string; label?: string; icon?: boolean }) {
  const [, start] = useTransition();
  const [done, setDone] = useState(false);
  if (done) return <span className="text-xs text-forest">Reported — thanks</span>;
  return (
    <button type="button" className={className} onClick={() => {
      const reason = prompt(type === "provider" ? "What information is inaccurate?" : "Tell us what’s wrong:");
      if (reason) start(async () => { await report(type, id, reason); setDone(true); });
    }}>{icon && <Flag size={14} />}{label}</button>
  );
}
