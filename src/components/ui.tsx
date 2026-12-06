import Link from "next/link";
import { initials } from "@/lib/format";
import { SafeImg } from "./safe-img";
import { BadgeCheck, Users, FlaskConical } from "lucide-react";
import type { ReactNode } from "react";

export function Avatar({ name, src, size = 40 }: { name: string; src?: string | null; size?: number }) {
  return src ? (
    <SafeImg src={src} alt="" className="rounded-full object-cover shrink-0" style={{ width: size, height: size }} fallbackLabel={initials(name)} />
  ) : (
    <div className="grid shrink-0 place-items-center rounded-full bg-forest-light font-semibold text-forest" style={{ width: size, height: size, fontSize: size * 0.38 }} aria-hidden>
      {initials(name)}
    </div>
  );
}

export function Progress({ value, className = "" }: { value: number; className?: string }) {
  return (
    <div className={`h-2 w-full overflow-hidden rounded-full bg-black/5 ${className}`} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-forest transition-all duration-700" style={{ width: `${value}%` }} />
    </div>
  );
}

const statusStyles: Record<string, string> = {
  ongoing: "bg-forest-light text-forest", upcoming: "bg-amber-50 text-amber-700", completed: "bg-sky-50 text-sky-700",
  pending: "bg-amber-50 text-amber-700", rejected: "bg-red-50 text-red-700", requested: "bg-amber-50 text-amber-700",
  confirmed: "bg-forest-light text-forest", declined: "bg-red-50 text-red-700", cancelled: "bg-black/5 text-charcoal/60",
  approved: "bg-forest-light text-forest", open: "bg-amber-50 text-amber-700", resolved: "bg-forest-light text-forest",
  dismissed: "bg-black/5 text-charcoal/60", active: "bg-forest-light text-forest", suspended: "bg-red-50 text-red-700",
  signed_up: "bg-forest-light text-forest", failed: "bg-red-50 text-red-700", closed: "bg-black/5 text-charcoal/60",
};
const statusLabels: Record<string, string> = { requested: "Awaiting provider", signed_up: "Signed up" };
export function StatusChip({ status }: { status: string }) {
  return <span className={`chip capitalize ${statusStyles[status] ?? "bg-black/5"}`}>{statusLabels[status] ?? status.replace("_", " ")}</span>;
}

export function VerifiedBadge({ note }: { note?: string | null }) {
  return <span className="chip border border-black/10 bg-white" title={note ?? "Confirmed by a Bloom admin"}><BadgeCheck size={13} /> Verified</span>;
}
export function CommunityBadge({ n }: { n: number }) {
  return <span className="chip bg-forest-light text-forest" title="Recommendations from residents — not independently verified"><Users size={13} /> {n} neighbor rec{n === 1 ? "" : "s"}</span>;
}
export function TestBadge({ mode }: { mode: string }) {
  if (mode === "live") return null;
  const label = mode === "sample" ? "Sample data" : mode === "simulated" ? "Simulated · no money moved" : "Stripe test mode";
  return <span className="chip bg-amber-50 text-amber-800 border border-amber-200"><FlaskConical size={12} /> {label}</span>;
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-amber-500" aria-label={`${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 20 20" fill={i <= Math.round(value) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5">
          <path d="M10 1.8l2.5 5.2 5.7.8-4.1 4 1 5.7L10 14.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z" />
        </svg>
      ))}
    </span>
  );
}

export function SectionHeader({ title, href, action, compact = false }: { title: string; href?: string; action?: string; compact?: boolean }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <h2 className={compact ? "font-display text-xl font-semibold tracking-tight" : "h2"}>{title}</h2>
      {href && <Link href={href} className="shrink-0 text-sm font-semibold text-forest hover:underline">{action ?? "See all"}</Link>}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card p-8 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="muted mt-1 text-sm">{children}</div>}
    </div>
  );
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="h1">{title}</h1>
        {subtitle && <p className="muted mt-1">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Tabs({ items, active }: { items: { href: string; label: string; key: string }[]; active: string }) {
  return (
    <nav className="mb-6 flex gap-1 overflow-x-auto rounded-full bg-white p-1 shadow-sm border border-black/5 w-fit max-w-full">
      {items.map((i) => (
        <Link key={i.key} href={i.href} className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition ${active === i.key ? "bg-forest text-white" : "text-charcoal/70 hover:bg-black/5"}`}>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
