"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
/** Re-renders the page when new notifications arrive (polls the live counter). */
export function NotifRefresher() {
  const router = useRouter(); const last = useRef<number | null>(null);
  useEffect(() => {
    const t = setInterval(async () => {
      const r = await fetch("/api/live", { cache: "no-store" }).catch(() => null);
      if (!r?.ok) return; const d = await r.json();
      if (last.current !== null && d.notifications > last.current) router.refresh();
      last.current = d.notifications;
    }, 8000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
