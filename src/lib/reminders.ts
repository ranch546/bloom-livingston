import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { notify } from "./services";

let last = 0;
/** Sends RSVP and volunteer reminders for anything starting in the next 24 hours. Safe to call often. */
export async function sendDueReminders(force = false) {
  if (!force && Date.now() - last < 10 * 60_000) return 0;
  last = Date.now();
  let n = 0;
  const r = (await db.execute(sql`update rsvps r set reminded_at=now() from events e where e.id=r.event_id and e.status='approved' and r.reminded_at is null and e.starts_at between now() and now() + interval '24 hours' returning r.user_id "userId", e.id, e.title, e.starts_at "startsAt"`)) as unknown as { userId: number; id: number; title: string; startsAt: Date }[];
  for (const x of r) { await notify(x.userId, "rsvp", `Reminder: ${x.title} is coming up`, new Date(x.startsAt).toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" }), `/community/events/${x.id}`); n++; }
  const v = (await db.execute(sql`update volunteer_signups s set reminded_at=now() from volunteer_opps o where o.id=s.opp_id and s.status='signed_up' and s.reminded_at is null and o.starts_at between now() and now() + interval '24 hours' returning s.user_id "userId", o.id, o.title`)) as unknown as { userId: number; id: number; title: string }[];
  for (const x of v) { await notify(x.userId, "volunteer", `Reminder: you’re volunteering for ${x.title} soon`, undefined, `/community/volunteer/${x.id}`); n++; }
  return n;
}
