import "server-only";
import { and, eq, sql, count } from "drizzle-orm";
import { db, schema } from "@/db";

const { users, notifications, emailOutbox, auditLog, achievements, userAchievements, files } = schema;

export async function sendEmail(to: string, subject: string, body: string) {
  const key = process.env.RESEND_API_KEY;
  let deliveredVia: "resend" | "mailbox" = "mailbox";
  if (key) {
    try {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: process.env.EMAIL_FROM ?? "Bloom <onboarding@resend.dev>", to, subject, text: body }),
      });
      if (r.ok) deliveredVia = "resend";
    } catch (e) { console.error("email send failed", e); }
  }
  const letter = deliveredVia === "mailbox"
    ? `${body}\n\nThis letter is in your Bloom mailbox because outside email delivery is not connected on this server.`
    : body;
  await db.insert(emailOutbox).values({ to, subject, body: letter, deliveredVia });
  return deliveredVia;
}

export async function notify(userId: number, type: string, title: string, body?: string | null, link?: string | null) {
  const u = await db.query.users.findFirst({ where: eq(users.id, userId), columns: { notifPrefs: true, email: true } });
  if (!u || u.notifPrefs.muted.includes(type)) return;
  await db.insert(notifications).values({ userId, type, title, body: body ?? null, link: link ?? null });
  if (u.notifPrefs.email && ["message", "appointment", "announcement", "admin"].includes(type)) {
    await sendEmail(u.email, `Bloom: ${title}`, `${body ?? ""}\n\n${process.env.APP_URL ?? ""}${link ?? ""}`);
  }
}

export async function notifyMany(userIds: number[], type: string, title: string, body?: string, link?: string) {
  for (const id of new Set(userIds)) await notify(id, type, title, body, link);
}

export async function audit(actorId: number | null, action: string, targetType?: string, targetId?: number, details?: string) {
  await db.insert(auditLog).values({ actorId, action, targetType, targetId, details });
}

export async function award(userId: number, code: string) {
  const a = await db.query.achievements.findFirst({ where: eq(achievements.code, code) });
  if (!a) return;
  const res = await db.insert(userAchievements).values({ userId, achievementId: a.id }).onConflictDoNothing().returning();
  if (res.length) await notify(userId, "achievement", `You earned “${a.name}”`, a.description, "/profile/achievements");
}

// Achievements are earned through participation only — never by amount of money given.
export async function checkAchievements(userId: number) {
  const q = async (t: string) => (await db.execute(sql.raw(t))) as unknown as { n: number }[];
  const one = async (t: string) => Number((await q(t))[0]?.n ?? 0);
  const [posts, comments, recs, reviews, rsvps, volDone, volHours, projectsBacked, proposals, pollVotes, helped] = await Promise.all([
    one(`select count(*)::int n from posts where author_id=${userId} and status='visible'`),
    one(`select count(*)::int n from comments where author_id=${userId} and status='visible'`),
    one(`select count(*)::int n from recommendations where user_id=${userId}`),
    one(`select count(*)::int n from reviews where user_id=${userId} and status='visible'`),
    one(`select count(*)::int n from rsvps where user_id=${userId}`),
    one(`select count(*)::int n from volunteer_signups where user_id=${userId} and status='completed'`),
    one(`select coalesce(sum(hours_logged),0)::int n from volunteer_signups where user_id=${userId} and status='completed'`),
    one(`select count(distinct project_id)::int n from contributions where user_id=${userId} and status='confirmed'`),
    one(`select count(*)::int n from projects where organizer_id=${userId} and status<>'rejected'`),
    one(`select count(*)::int n from poll_votes where user_id=${userId}`),
    one(`select count(*)::int n from comments c join posts p on p.id=c.post_id where c.author_id=${userId} and p.category='Community Questions' and p.author_id<>${userId}`),
  ]);
  const checks: [string, boolean][] = [
    ["first_post", posts >= 1], ["conversation_starter", comments >= 10], ["good_neighbor", helped >= 3],
    ["trusted_recommender", recs + reviews >= 3], ["event_goer", rsvps >= 1], ["regular", rsvps >= 5],
    ["volunteer", volDone >= 1], ["volunteer_10h", volHours >= 10], ["project_supporter", projectsBacked >= 1],
    ["idea_maker", proposals >= 1], ["civic_voice", pollVotes >= 3],
  ];
  for (const [code, ok] of checks) if (ok) await award(userId, code);
}

export async function saveUpload(file: File | null, ownerId: number, opts: { images?: boolean } = { images: true }) {
  if (!file || typeof file === "string" || file.size === 0) return null;
  if (file.size > 6 * 1024 * 1024) throw new Error("Files must be 6 MB or smaller.");
  const okTypes = opts.images ? ["image/jpeg", "image/png", "image/webp", "image/gif"] : ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"];
  if (!okTypes.includes(file.type)) throw new Error(opts.images ? "Please upload a JPG, PNG, WEBP or GIF image." : "Please upload an image or PDF.");
  const buf = Buffer.from(await file.arrayBuffer());
  const [row] = await db.insert(files).values({ ownerId, mime: file.type, size: file.size, data: buf }).returning({ id: files.id });
  return `/api/files/${row.id}`;
}

export async function unreadCounts(userId: number) {
  const [n] = await db.select({ n: count() }).from(notifications).where(and(eq(notifications.userId, userId), sql`${notifications.readAt} is null`));
  const m = (await db.execute(sql`
    select count(*)::int n from messages m
    join conversation_members cm on cm.conversation_id=m.conversation_id and cm.user_id=${userId}
    where m.sender_id<>${userId} and (cm.last_read_at is null or m.created_at>cm.last_read_at)
      and m.sender_id not in (select blocked_id from blocks where blocker_id=${userId})`)) as unknown as { n: number }[];
  return { notifications: n.n, messages: Number(m[0]?.n ?? 0) };
}
