"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser, canOrganize } from "@/lib/auth";
import { requireVerified, errMsg, UserError } from "@/lib/guard";
import { saveUpload, notify, notifyMany, checkAchievements, audit } from "@/lib/services";
import { EVENT_TYPES } from "@/lib/constants";
import { screen } from "@/lib/screen";
import type { FormState } from "@/components/action-form";

const { events, rsvps, eventPhotos, volunteerOpps, volunteerSignups, users } = schema;

export async function createEvent(_: FormState, fd: FormData): Promise<FormState> {
  let id: number;
  try {
    const u = await requireVerified();
    const p = z.object({
      title: z.string().trim().min(3).max(100), description: z.string().trim().min(10, "Add a short description.").max(3000),
      type: z.enum(EVENT_TYPES), location: z.string().trim().min(2).max(150), startsAt: z.string().min(1, "Choose a start time."),
    }).safeParse(Object.fromEntries(fd));
    if (!p.success) return { error: p.error.issues[0].message };
    const gate = await screen(u.id, `${p.data.title}\n${p.data.description}`, "event", "drop");
    if (!gate.publish) return { error: gate.error };
    const startsAt = new Date(p.data.startsAt);
    if (isNaN(+startsAt) || startsAt < new Date()) return { error: "Start time must be in the future." };
    const endsAt = fd.get("endsAt") ? new Date(String(fd.get("endsAt"))) : null;
    const cap = Number(fd.get("capacity")) || null;
    const imageUrl = await saveUpload(fd.get("image") as File | null, u.id);
    // Organizers and admins publish directly; other residents' events wait for admin approval.
    const status = canOrganize(u) ? "approved" : "pending";
    const [e] = await db.insert(events).values({ ...p.data, startsAt, endsAt: endsAt && !isNaN(+endsAt) ? endsAt : null, capacity: cap, imageUrl, organizerId: u.id, status }).returning();
    await db.insert(rsvps).values({ eventId: e.id, userId: u.id });
    if (status === "approved") await announceEvent(e.id);
    else {
      const admins = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin"));
      await notifyMany(admins.map((a) => a.id), "admin", `Event awaiting approval: ${e.title}`, undefined, "/admin/events");
    }
    id = e.id;
  } catch (e) { return { error: errMsg(e) }; }
  redirect(`/community/events/${id}`);
}

async function announceEvent(eventId: number) {
  const e = await db.query.events.findFirst({ where: eq(events.id, eventId) });
  if (!e) return;
  const all = await db.select({ id: users.id }).from(users).where(and(eq(users.status, "active"), ne(users.id, e.organizerId)));
  await notifyMany(all.map((a) => a.id), "event", `New event: ${e.title}`, e.startsAt.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }), `/community/events/${e.id}`);
}

export async function reviewEvent(eventId: number, decision: "approved" | "rejected") {
  const u = await requireUser();
  if (u.role !== "admin") return;
  const [e] = await db.update(events).set({ status: decision }).where(eq(events.id, eventId)).returning();
  if (!e) return;
  await notify(e.organizerId, "event", decision === "approved" ? `Your event “${e.title}” was approved` : `Your event “${e.title}” wasn’t approved`, undefined, `/community/events/${e.id}`);
  if (decision === "approved") await announceEvent(e.id);
  await audit(u.id, `event.${decision}`, "event", eventId);
  revalidatePath("/admin/events"); revalidatePath("/community/events");
}

export async function cancelEvent(eventId: number) {
  const u = await requireUser();
  const e = await db.query.events.findFirst({ where: eq(events.id, eventId) });
  if (!e || (e.organizerId !== u.id && u.role !== "admin")) return;
  await db.update(events).set({ status: "cancelled" }).where(eq(events.id, eventId));
  const going = await db.select({ id: rsvps.userId }).from(rsvps).where(eq(rsvps.eventId, eventId));
  await notifyMany(going.map((g) => g.id).filter((x) => x !== u.id), "rsvp", `Cancelled: ${e.title}`, undefined, `/community/events/${e.id}`);
  revalidatePath(`/community/events/${eventId}`);
}

export async function toggleRsvp(eventId: number): Promise<string | null> {
  try {
    const u = await requireVerified();
    const e = await db.query.events.findFirst({ where: eq(events.id, eventId) });
    if (!e || e.status !== "approved") throw new UserError("This event isn’t open for RSVPs.");
    const del = await db.delete(rsvps).where(and(eq(rsvps.eventId, eventId), eq(rsvps.userId, u.id))).returning();
    if (!del.length) {
      if (e.capacity) {
        const [{ n }] = (await db.execute(sql`select count(*)::int n from rsvps where event_id=${eventId}`)) as unknown as { n: number }[];
        if (n >= e.capacity) throw new UserError("Sorry, this event is full.");
      }
      await db.insert(rsvps).values({ eventId, userId: u.id }).onConflictDoNothing();
      await checkAchievements(u.id);
    }
    revalidatePath(`/community/events/${eventId}`); revalidatePath("/community/events");
    return null;
  } catch (e) { return errMsg(e); }
}

export async function addEventPhoto(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const u = await requireVerified();
    const eventId = Number(fd.get("eventId"));
    const url = await saveUpload(fd.get("photo") as File | null, u.id);
    if (!url) return { error: "Choose a photo." };
    await db.insert(eventPhotos).values({ eventId, userId: u.id, url });
    revalidatePath(`/community/events/${eventId}`);
    return { ok: "Photo added!" };
  } catch (e) { return { error: errMsg(e) }; }
}

// Volunteering
export async function createOpportunity(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const u = await requireVerified();
    if (!canOrganize(u)) return { error: "Only organizers and admins can post volunteer opportunities." };
    const p = z.object({ title: z.string().trim().min(3).max(100), description: z.string().trim().min(10).max(2000), requirements: z.string().trim().max(500), location: z.string().trim().min(2).max(150), startsAt: z.string().min(1) }).safeParse(Object.fromEntries(fd));
    if (!p.success) return { error: p.error.issues[0].message };
    const gate = await screen(u.id, `${p.data.title}\n${p.data.description}`, "volunteer", "drop");
    if (!gate.publish) return { error: gate.error };
    const startsAt = new Date(p.data.startsAt); const hours = Number(fd.get("hours")); const spots = Number(fd.get("spots"));
    if (isNaN(+startsAt) || startsAt < new Date()) return { error: "Choose a future date." };
    if (!(hours >= 1 && hours <= 24) || !(spots >= 1 && spots <= 500)) return { error: "Hours must be 1–24 and spots 1–500." };
    const imageUrl = await saveUpload(fd.get("image") as File | null, u.id);
    const [v] = await db.insert(volunteerOpps).values({ ...p.data, requirements: p.data.requirements || null, startsAt, hours, spots, imageUrl, organizerId: u.id }).returning();
    const all = await db.select({ id: users.id }).from(users).where(and(eq(users.status, "active"), ne(users.id, u.id)));
    await notifyMany(all.map((a) => a.id), "volunteer", `Volunteers needed: ${v.title}`, undefined, `/community/volunteer/${v.id}`);
    revalidatePath("/community/volunteer");
    return { ok: "Opportunity posted." };
  } catch (e) { return { error: errMsg(e) }; }
}

export async function toggleSignup(oppId: number): Promise<string | null> {
  try {
    const u = await requireVerified();
    const v = await db.query.volunteerOpps.findFirst({ where: eq(volunteerOpps.id, oppId) });
    if (!v) throw new UserError("Not found.");
    const existing = await db.query.volunteerSignups.findFirst({ where: and(eq(volunteerSignups.oppId, oppId), eq(volunteerSignups.userId, u.id)) });
    if (existing?.status === "completed") throw new UserError("You already completed this shift.");
    if (existing?.status === "signed_up") {
      await db.update(volunteerSignups).set({ status: "cancelled" }).where(eq(volunteerSignups.id, existing.id));
    } else {
      const [{ n }] = (await db.execute(sql`select count(*)::int n from volunteer_signups where opp_id=${oppId} and status<>'cancelled'`)) as unknown as { n: number }[];
      if (n >= v.spots) throw new UserError("All spots are filled.");
      if (existing) await db.update(volunteerSignups).set({ status: "signed_up" }).where(eq(volunteerSignups.id, existing.id));
      else await db.insert(volunteerSignups).values({ oppId, userId: u.id });
      await notify(v.organizerId, "volunteer", `${u.name} signed up for ${v.title}`, undefined, `/community/volunteer/${v.id}`);
    }
    revalidatePath(`/community/volunteer/${oppId}`); revalidatePath("/community/volunteer");
    return null;
  } catch (e) { return errMsg(e); }
}

/** Organizer confirms attendance and logs hours, which counts toward achievements. */
export async function logHours(signupId: number, fd: FormData) {
  const u = await requireUser();
  const s = await db.query.volunteerSignups.findFirst({ where: eq(volunteerSignups.id, signupId) });
  if (!s) return;
  const v = await db.query.volunteerOpps.findFirst({ where: eq(volunteerOpps.id, s.oppId) });
  if (!v || (v.organizerId !== u.id && u.role !== "admin")) return;
  const hours = Math.max(0, Math.min(24, Number(fd.get("hours")) || v.hours));
  await db.update(volunteerSignups).set({ status: "completed", hoursLogged: hours }).where(eq(volunteerSignups.id, s.id));
  await notify(s.userId, "volunteer", `Thanks for volunteering! ${hours} hours logged for ${v.title}`, undefined, "/profile/achievements");
  await checkAchievements(s.userId);
  revalidatePath(`/community/volunteer/${v.id}`);
}
