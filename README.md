# Bloom

The running website, the same one as on this computer: https://density-chris-opponent-forest.trycloudflare.com

Sign in with `jordan@blockbridge.test` or `admin@blockbridge.test`. Password: `blockbridge123`.

That link stays up while this computer and the app stay on.

# BlockBridge

A neighborhood community platform: feed, messaging, polls, events, volunteering, a transparent Community Fund, an AI helper for local services, achievements, notifications, and an admin control center.

**Stack:** Next.js 16 (App Router, server actions) · PostgreSQL + Drizzle ORM · encrypted cookie sessions (iron-session) + bcrypt · Stripe Checkout (test mode) · Claude (Anthropic SDK) for the AI Helper · Tailwind CSS 4.

## Run it locally

```bash
npm install
cp .env.example .env.local      # then edit DATABASE_URL and SESSION_PASSWORD
npx drizzle-kit migrate         # creates all tables
npm run seed                    # optional: realistic sample neighborhood
npm run dev                     # http://localhost:3000
```

Sample accounts (password `blockbridge123`): `admin@blockbridge.test` (admin), `marcus@blockbridge.test` (organizer), `jordan@blockbridge.test` (resident).

## Integrations (all optional; the app says plainly when one is not connected)

| Variable | What it turns on | Without it |
|---|---|---|
| `STRIPE_SECRET_KEY` (`sk_test_…`) + `STRIPE_WEBHOOK_SECRET` | Real Stripe Checkout in **test mode**. Webhook: `POST /api/stripe/webhook` (`checkout.session.completed`, `checkout.session.expired`). | A clearly labeled payment **simulator**; records are stored as `simulated`. |
| `ALLOW_LIVE_PAYMENTS=true` | Required in addition to an `sk_live_` key before real money can be taken. | Live keys are refused. |
| `ANTHROPIC_API_KEY` (optional `ANTHROPIC_MODEL`, default `claude-opus-5-5`) | AI Helper with tool use over the provider database (search, reviews, saved contacts, appointment *requests*). | Labeled keyword-search mode. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Sends verification, reset and notification emails. | Emails are logged to Admin → Email outbox, not delivered. |
| `CRON_SECRET` | Lets a scheduler call `GET /api/cron/reminders` hourly for guaranteed RSVP/volunteer reminders. | Reminders still go out while residents are using the app. |
| `APP_URL` | Absolute links in emails and Stripe redirects. | Defaults to `http://localhost:3000`. |

Browser push notifications are not wired up yet (needs a Web Push service + VAPID keys). In-app notifications and unread badges update live by polling.

## How money is kept honest

* Every contribution has a `mode`: `live`, `test` (Stripe test), `simulated` (built-in simulator) or `sample` (seed data). Non-live money is badged everywhere it appears, and admins see each mode separately in Admin → Finance.
* A contribution only counts toward a project once it is **confirmed** (Stripe webhook or verified Checkout Session, or the simulator's success button). Pending ones never count.
* Every confirmed contribution and every expense writes an append-only row to `transactions`; Admin → Finance exports it as CSV.
* Expenses require an uploaded receipt or invoice.
* Achievements and monthly highlights count participation only, never money given.

## Appointments

Providers don't have accounts yet, so a request stays **Awaiting provider** until an admin records the provider's actual answer (Admin → Appointments, with a note on how it was confirmed). Neither the app nor the AI ever marks one confirmed by itself.

## Project layout

```
src/app/            pages, API routes, server actions (src/app/actions)
src/components/     UI components
src/db/schema.ts    database schema (39 tables)
src/lib/            auth, payments, AI helper, ranking, notifications
scripts/seed.ts     sample data
drizzle/            SQL migrations
```

## Images

Sample photos are hot-linked from Unsplash. If an image fails to load, a soft placeholder is shown; replace any photo by uploading your own in the app.
