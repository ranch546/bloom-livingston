import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { money } from "@/lib/format";
import { paymentConfig } from "@/lib/payments";
import { aiEnabled } from "@/lib/ai";

export default async function Page() {
  const [s] = (await db.execute(sql`select
    (select count(*)::int from users) users, (select count(*)::int from users where status='suspended') suspended,
    (select count(*)::int from reports where status='open') reports, (select count(*)::int from projects where status='pending') proposals,
    (select count(*)::int from events where status='pending') events, (select count(*)::int from providers where status='hidden') providers,
    (select count(*)::int from appointments where status='requested') appts,
    (select coalesce(sum(amount_cents),0)::int from contributions where status='confirmed' and mode='live') live,
    (select coalesce(sum(amount_cents),0)::int from contributions where status='confirmed' and mode<>'live') nonlive,
    (select count(*)::int from posts where created_at>now()-interval '7 days') posts7`)) as unknown as Record<string, number>[];
  const pay = (() => { try { return paymentConfig(); } catch (e) { return { provider: "error", mode: (e as Error).message }; } })();
  const cards: [string, number | string, string][] = [
    ["Open reports", s.reports, "/admin/reports"], ["Project proposals to review", s.proposals, "/admin/projects"], ["Events awaiting approval", s.events, "/admin/events"],
    ["Provider listings to review", s.providers, "/admin/providers"], ["Appointment requests to relay", s.appts, "/admin/appointments"], ["Residents", s.users, "/admin/residents"],
    ["Real money collected", money(s.live), "/admin/finance"], ["Test / sample money", money(s.nonlive), "/admin/finance"], ["Posts this week", s.posts7, "/admin/content"],
  ];
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{cards.map(([l, v, h]) => <Link key={l} href={h} className="card p-5 hover:shadow-lg"><p className="muted text-sm">{l}</p><p className="mt-1 text-3xl font-semibold">{v}</p></Link>)}</div>
      <section className="card p-5">
        <h2 className="h2 mb-3">Integrations</h2>
        <ul className="space-y-2 text-sm">
          <li><b>Payments:</b> {pay.provider === "simulator" ? "Not connected. Using the built-in simulator (no money moves). Add STRIPE_SECRET_KEY (sk_test_…) and STRIPE_WEBHOOK_SECRET to enable Stripe test mode." : pay.provider === "stripe" ? `Stripe, ${pay.mode} mode.` : pay.mode}</li>
          <li><b>AI Helper:</b> {aiEnabled() ? "Connected to Claude." : "Not connected. Add ANTHROPIC_API_KEY to enable. Until then residents see clearly-labeled keyword search."}</li>
          <li><b>Email:</b> {process.env.RESEND_API_KEY ? "Resend connected." : "Not connected. Emails are logged to the Email outbox but not delivered. Add RESEND_API_KEY to send."}</li>
          <li><b>Push notifications:</b> Not connected. In-app notifications update live; browser push needs a push service (e.g. Web Push with VAPID keys).</li>
          <li><b>Reminders:</b> Sent automatically while residents use the app. For guaranteed delivery, call /api/cron/reminders hourly with CRON_SECRET.</li>
        </ul>
      </section>
    </div>
  );
}
