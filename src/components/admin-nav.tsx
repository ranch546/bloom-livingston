"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const items = [["", "Overview"], ["residents", "Residents"], ["moderation", "Iris"], ["reports", "Reports"], ["content", "Content"], ["projects", "Projects"], ["providers", "Providers"], ["events", "Events"], ["appointments", "Appointments"], ["finance", "Finance"], ["outbox", "Email outbox"], ["audit", "Audit log"]];
export function AdminNav() {
  const path = usePathname();
  return (
    <nav className="mb-6 flex gap-1 overflow-x-auto rounded-full border border-black/5 bg-white p-1 shadow-sm">
      {items.map(([k, l]) => { const href = `/admin${k ? `/${k}` : ""}`; const on = k ? path.startsWith(href) : path === "/admin"; return <Link key={k} href={href} className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium ${on ? "bg-forest text-white" : "text-charcoal/70 hover:bg-forest-light"}`}>{l}</Link>; })}
      <Link href="/provider" className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium ${path.startsWith("/provider") ? "bg-forest text-white" : "text-charcoal/70 hover:bg-forest-light"}`}>Provider desk</Link>
    </nav>
  );
}
