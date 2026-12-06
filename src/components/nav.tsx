"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Sun, Store, HandHeart, Flower2, MessageCircle, Shield, LogOut, Map, Mail, Briefcase, Repeat, Building2, Sprout, Home } from "lucide-react";
import { Avatar } from "./ui";
import { A11yBar } from "./a11y";
import { BellMenu } from "./bell-menu";
import { logout } from "@/app/actions/auth";
import { TOWN } from "@/lib/town";

type NavUser = { id: number; name: string; avatarUrl: string | null; role: string; verified: boolean } | null;
const sections = [
  { href: "/", label: "Home Garden", short: "Garden", hint: "The main screen.", icon: Home, match: (p: string) => p === "/" },
  { href: "/biz", label: "Bloom Biz", short: "Biz", hint: "How a neighbor’s work started, and a way to appreciate the idea.", icon: Building2, match: (p: string) => p.startsWith("/biz") },
  { href: "/record", label: "Sunflower Buzz", short: "Sunflower", hint: "Gaicom, then the Livingston events that follow, and neighbor good news.", icon: Sun, match: (p: string) => p.startsWith("/record") },
  { href: "/daisy", label: "Daisy Deal", short: "Daisy", hint: "Market for ideas neighbors with disabilities want to sell or promote. A block, never a street.", icon: Flower2, match: (p: string) => p.startsWith("/daisy") },
  { href: "/helper/providers", label: "Rosy Reviews", short: "Rosy", hint: "The neighbor service sheet. Filter demo ratings from 1 to 5.", icon: Store, match: (p: string) => p.startsWith("/helper/providers") || p.startsWith("/helper/saved") },
  { href: "/kindbloom", label: "Cosmos Bloom", short: "Cosmos", hint: "Ask for a hand or offer one. No house numbers.", icon: HandHeart, match: (p: string) => p.startsWith("/kindbloom") || p.startsWith("/community/volunteer") },
  { href: "/petalswap", label: "Petal Swap", short: "Swap", hint: "Borrow. Lend. Repeat. Pickup is a public place, not a driveway.", icon: Repeat, match: (p: string) => p.startsWith("/petalswap") },
  { href: "/bloomed", label: "How Bloom Bloomed", short: "Bloomed", hint: "From a GAICOM challenge, through BlockBridge AI, to Bloom.", icon: Sprout, match: (p: string) => p.startsWith("/bloomed") },
];

export function NavBar({ user, initialCounts }: { user: NavUser; initialCounts: { notifications: number; messages: number } }) {
  const path = usePathname();
  const [counts, setCounts] = useState(initialCounts);
  const loggedIn = !!user;
  useEffect(() => {
    if (!loggedIn) return;
    const tick = () => fetch("/api/live", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((d) => d && setCounts(d)).catch(() => {});
    const first = setTimeout(tick, 300);
    const id = setInterval(tick, 10000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, [loggedIn, path]);

  const authPage = ["/login", "/register", "/forgot", "/reset", "/verify"].some((p) => path.startsWith(p));
  const itemClass = (on: boolean) => `inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[13px] font-semibold text-[#1C2433] transition ${on ? "border-[#6A8498] bg-[#83A0B6]" : "border-[#83A0B6] bg-white/90 hover:bg-[#E9EEF2]"}`;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#A27E77] bg-[#D0A198]">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <div className="flex h-14 items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center" aria-hidden>
              <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden>
                <g transform="translate(16 16)">
                  <ellipse cx="0" cy="-9" rx="4.4" ry="8" fill="#EA4335" />
                  <ellipse cx="0" cy="-9" rx="4.4" ry="8" fill="#FBBC04" transform="rotate(72)" />
                  <ellipse cx="0" cy="-9" rx="4.4" ry="8" fill="#34A853" transform="rotate(144)" />
                  <ellipse cx="0" cy="-9" rx="4.4" ry="8" fill="#4285F4" transform="rotate(216)" />
                  <ellipse cx="0" cy="-9" rx="4.4" ry="8" fill="#FBBC04" transform="rotate(288)" />
                  <circle r="4.6" fill="#FBBC04" />
                  <circle r="2.1" fill="#EA4335" />
                </g>
              </svg>
            </span>
            <span className="leading-tight">
              <span className="block font-display text-xl font-semibold tracking-tight">{TOWN.product}</span>
              <span className="block text-[11px] font-medium text-charcoal/60">{TOWN.tagline}</span>
            </span>
          </Link>
          <div className="flex items-center gap-0.5">
            <A11yBar />
            {user ? (
              <>
                <IconLink href="/messages" label="PetalTalk, messages" count={counts.messages}><MessageCircle size={20} /></IconLink>
                <IconLink href="/mailbox" label="Mailbox, email letters"><Mail size={20} /></IconLink>
                <BellMenu count={counts.notifications} />
                {user.role === "admin" && <IconLink href="/admin" label="Admin"><Shield size={20} /></IconLink>}
                <IconLink href="/provider" label="Provider, your listing"><Briefcase size={20} /></IconLink>
                <Link href="/profile" className="ml-1 hidden md:block" aria-label="MyRoots"><Avatar name={user.name} src={user.avatarUrl} size={34} /></Link>
                <form action={logout} className="hidden md:block">
                  <button className="btn-ghost !px-2.5" aria-label="Log out" title="Log out"><LogOut size={18} /></button>
                </form>
              </>
            ) : !authPage ? (
              <>
                <Link href="/provider" className="btn-ghost">Provider</Link>
                <Link href="/login" className="btn-ghost">Log in</Link>
                <Link href="/register" className="btn-primary">Join {TOWN.name}</Link>
              </>
            ) : null}
          </div>
          </div>
          {user && (
            <nav className="hidden items-center gap-1 overflow-x-auto pb-2 lg:flex" aria-label="Main">
              {sections.map((s) => {
                const Icon = s.icon;
                return (
                  <Link key={s.href} href={s.href} aria-label={`${s.label}. ${s.hint}`} title={`${s.label}. ${s.hint}`} className={itemClass(s.match(path))}>
                    <Icon size={14} aria-hidden />{s.label}
                  </Link>
                );
              })}
              <Link href="/discover" aria-label="Discover. Everything else: AskIris, the fund, the map, and your profile." title="Discover. Everything else: AskIris, the fund, the map, and your profile." className={itemClass(path.startsWith("/discover"))}><Map size={14} aria-hidden />Discover</Link>
            </nav>
          )}
        </div>
        {user && !user.verified && !authPage && (
          <div className="border-t border-charcoal/10 bg-beige px-4 py-2 text-center text-base">
            Your email is not confirmed yet. Open the letter in your <Link className="font-semibold underline" href="/mailbox">mailbox</Link>.
          </div>
        )}
      </header>
      {user && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-[#A27E77] bg-[#D0A198] px-2 pt-2 pb-[max(0.45rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(162,126,119,0.28)] lg:hidden" aria-label="Main">
          <div className="grid grid-cols-9 gap-1.5">
            {sections.map((s) => {
              const Icon = s.icon; const on = s.match(path);
              return (
                <Link key={s.href} href={s.href} aria-label={`${s.label}. ${s.hint}`} title={`${s.label}. ${s.hint}`} className={`flex flex-col items-center gap-0.5 rounded-xl border px-0.5 py-1.5 text-center text-[9px] font-semibold leading-tight text-[#1C2433] ${on ? "border-[#6A8498] bg-[#83A0B6]" : "border-[#83A0B6] bg-white/90"}`}>
                  <Icon size={16} strokeWidth={on ? 2.4 : 1.8} aria-hidden />{s.short}
                </Link>
              );
            })}
            <Link href="/discover" aria-label="Discover, everything else" className={`flex flex-col items-center gap-0.5 rounded-xl border px-0.5 py-1.5 text-center text-[9px] font-semibold leading-tight text-[#1C2433] ${path.startsWith("/discover") ? "border-[#6A8498] bg-[#83A0B6]" : "border-[#83A0B6] bg-white/90"}`}>
              <Map size={16} strokeWidth={path.startsWith("/discover") ? 2.4 : 1.8} aria-hidden />More
            </Link>
          </div>
        </nav>
      )}
    </>
  );
}

function IconLink({ href, label, count, children, className = "" }: { href: string; label: string; count?: number; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} aria-label={`${label}${count ? ` (${count} unread)` : ""}`} className={`relative grid h-10 w-10 place-items-center rounded-full text-charcoal/80 hover:bg-black/5 ${className}`}>
      {children}
      {!!count && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-forest px-1 text-[10px] font-semibold text-white">{count > 99 ? "99+" : count}</span>}
    </Link>
  );
}
