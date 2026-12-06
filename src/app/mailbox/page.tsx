import Link from "next/link";
import { headers } from "next/headers";
import { desc, eq } from "drizzle-orm";
import { Mail } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { timeAgo } from "@/lib/format";

export const metadata = { title: "Mailbox" };

function here(url: string, origin: string) {
  try {
    const u = new URL(url);
    if (u.hostname === "localhost" || u.hostname === "127.0.0.1") return `${origin}${u.pathname}${u.search}`;
  } catch { /* keep the original letter link */ }
  return url;
}

function Letter({ body, origin }: { body: string; origin: string }) {
  const parts = body.split(/(https?:\/\/[^\s]+)/g);
  return (
    <div className="mt-3 space-y-3 text-base leading-relaxed">
      {parts.map((part, i) => {
        if (!part.startsWith("http")) return <p key={i} className="whitespace-pre-wrap">{part}</p>;
        const href = here(part, origin);
        const confirm = href.includes("/verify/");
        const reset = href.includes("/reset/");
        const label = confirm ? "Confirm this email" : reset ? "Reset password" : "Open link";
        return (
          <p key={i}>
            <a href={href} className="btn-primary">{label}</a>
            <span className="mt-2 block break-all text-sm text-charcoal/70">{href}</span>
          </p>
        );
      })}
    </div>
  );
}

export default async function Page() {
  const me = await requireUser();
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim();
  const proto = (h.get("x-forwarded-proto") ?? "").split(",")[0].trim() || (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  const origin = host ? `${proto}://${host}` : "https://density-chris-opponent-forest.trycloudflare.com";
  const rows = await db.select().from(schema.emailOutbox).where(eq(schema.emailOutbox.to, me.email)).orderBy(desc(schema.emailOutbox.id)).limit(40);
  return (
    <div className="space-y-6">
      <header className="flex items-start gap-4">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-forest text-white" aria-hidden><Mail size={26} /></span>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-forest">Mailbox</p>
          <h1 className="h1 mt-1">Letters for {me.name.split(" ")[0]}</h1>
          <p className="muted mt-2 max-w-xl text-lg leading-relaxed">Confirmation and reset letters land here. When an outside mail service is connected, the same letter is also sent to {me.email}.</p>
        </div>
      </header>
      {rows.length ? rows.map((e) => (
        <article key={e.id} className="card p-6">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-2xl">{e.subject}</h2>
            <span className="chip bg-forest-light text-forest">{e.deliveredVia === "resend" ? "Also sent by email" : "In this mailbox"}</span>
            <span className="muted text-sm">{timeAgo(e.createdAt)}</span>
          </div>
          <Letter body={e.body} origin={origin} />
        </article>
      )) : (
        <div className="card p-8">
          <p className="text-xl">No letters yet.</p>
          <p className="muted mt-2 text-base">If your email still needs confirming, send a new letter from <Link className="link" href="/profile/settings#security">account settings</Link>.</p>
        </div>
      )}
    </div>
  );
}
