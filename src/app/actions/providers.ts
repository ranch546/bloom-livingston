"use server";
import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { TOWN } from "@/lib/town";
import { DAY_KEYS, type DayKey, type WorkingHours } from "@/lib/hours";
import { requireVerified, errMsg, UserError } from "@/lib/guard";
import { notify, notifyMany, checkAchievements, audit, saveUpload } from "@/lib/services";
import { PROVIDER_CATEGORIES } from "@/lib/constants";
import { bookOpenSlot } from "@/lib/appointments";
import { screen } from "@/lib/screen";
import { reviewBlock } from "@/lib/review-rules";
import type { FormState } from "@/components/action-form";

const { providers, reviews, recommendations, savedContacts, appointments, users } = schema;

export async function toggleRecommend(providerId: number) {
  const u = await requireVerified();
  const del = await db.delete(recommendations).where(and(eq(recommendations.providerId, providerId), eq(recommendations.userId, u.id))).returning();
  if (!del.length) await db.insert(recommendations).values({ providerId, userId: u.id }).onConflictDoNothing();
  await checkAchievements(u.id);
  revalidatePath(`/helper/providers/${providerId}`);
}

export async function submitReview(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const u = await requireVerified();
    const providerId = Number(fd.get("providerId"));
    const rating = Number(fd.get("rating"));
    const body = String(fd.get("body") ?? "").trim();
    if (!(rating >= 1 && rating <= 5)) return { error: "Choose a star rating." };
    if (body.length < 10) return { error: "Please write at least a sentence about your experience." };
    const listed = await db.query.providers.findFirst({ where: eq(providers.id, providerId) });
    if (!listed || listed.status !== "active") return { error: "That listing isn’t available." };
    const blocked = await reviewBlock(u.id, listed);
    if (blocked) return { error: blocked };
    const gate = await screen(u.id, body, "review", "drop");
    if (!gate.publish) return { error: gate.error };
    await db.insert(reviews).values({ providerId, userId: u.id, rating, body: body.slice(0, 2000) })
      .onConflictDoUpdate({ target: [reviews.providerId, reviews.userId], set: { rating, body: body.slice(0, 2000), createdAt: new Date(), status: "visible" } });
    await checkAchievements(u.id);
    revalidatePath(`/helper/providers/${providerId}`);
    return { ok: "Thanks for your review!" };
  } catch (e) { return { error: errMsg(e) }; }
}

export async function saveContact(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const u = await requireUser();
    const providerId = Number(fd.get("providerId"));
    const listName = String(fd.get("listName") ?? "").trim().slice(0, 40) || "General";
    const note = String(fd.get("note") ?? "").trim().slice(0, 1000) || null;
    await db.insert(savedContacts).values({ userId: u.id, providerId, listName, note })
      .onConflictDoUpdate({ target: [savedContacts.userId, savedContacts.providerId], set: { listName, note } });
    revalidatePath("/helper/saved"); revalidatePath(`/helper/providers/${providerId}`);
    return { ok: `Saved to “${listName}”.` };
  } catch (e) { return { error: errMsg(e) }; }
}
export async function removeContact(providerId: number) {
  const u = await requireUser();
  await db.delete(savedContacts).where(and(eq(savedContacts.userId, u.id), eq(savedContacts.providerId, providerId)));
  revalidatePath("/helper/saved"); revalidatePath(`/helper/providers/${providerId}`);
}

async function listingForEditor(userId: number, role: string, id: number) {
  const p = await db.query.providers.findFirst({ where: eq(providers.id, id) });
  if (!p) throw new UserError("Listing not found.");
  if (role !== "admin" && p.addedBy !== userId) throw new UserError("You can only edit a listing you added.");
  return p;
}

export async function createMyListing(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const u = await requireVerified();
    const parsed = z.object({
      name: z.string().trim().min(2, "Add the business name.").max(80),
      category: z.enum(PROVIDER_CATEGORIES),
      phone: z.string().trim().min(7, "Add a phone number.").max(30),
      email: z.string().trim().max(100).refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Add a valid email."),
      description: z.string().trim().min(10, "Describe the work in a sentence.").max(500),
    }).safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const gate = await screen(u.id, `${parsed.data.name}\n${parsed.data.description}`, "provider", "drop");
    if (!gate.publish) return { error: gate.error };
    const [row] = await db.insert(providers).values({
      name: parsed.data.name,
      category: parsed.data.category,
      description: parsed.data.description,
      phone: parsed.data.phone,
      email: parsed.data.email || null,
      serviceArea: `${TOWN.name}, NJ ${TOWN.zip}`,
      tags: "provider-added",
      status: "active",
      verified: false,
      addedBy: u.id,
    }).returning();
    await audit(u.id, "provider.create", "provider", row.id);
    revalidatePath("/provider");
    revalidatePath("/helper/providers");
    return { ok: `${row.name} is listed. Add working hours so neighbors can request a time.` };
  } catch (e) { return { error: errMsg(e) }; }
}

export async function updateMyListing(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const u = await requireVerified();
    const id = Number(fd.get("providerId"));
    await listingForEditor(u.id, u.role, id);
    const parsed = z.object({
      name: z.string().trim().min(2).max(80),
      phone: z.string().trim().min(7, "Add a phone number.").max(30),
      email: z.string().trim().max(100).refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Add a valid email."),
      description: z.string().trim().min(10).max(500),
    }).safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const gate = await screen(u.id, `${parsed.data.name}\n${parsed.data.description}`, "provider", "drop");
    if (!gate.publish) return { error: gate.error };
    await db.update(providers).set({
      name: parsed.data.name,
      phone: parsed.data.phone,
      email: parsed.data.email || null,
      description: parsed.data.description,
    }).where(eq(providers.id, id));
    revalidatePath("/provider");
    revalidatePath(`/helper/providers/${id}`);
    return { ok: "Listing details saved." };
  } catch (e) { return { error: errMsg(e) }; }
}

export async function answerMyRequest(id: number, fd: FormData) {
  const u = await requireVerified();
  const decision = String(fd.get("decision"));
  if (decision !== "confirmed" && decision !== "declined") return;
  const appt = await db.query.appointments.findFirst({ where: eq(appointments.id, id) });
  if (!appt || appt.status !== "requested") return;
  await listingForEditor(u.id, u.role, appt.providerId);
  const p = await db.query.providers.findFirst({ where: eq(providers.id, appt.providerId) });
  await db.update(appointments).set({
    status: decision,
    confirmationSource: `${decision === "confirmed" ? "Confirmed" : "Declined"} on the provider page by ${u.name}`,
    updatedAt: new Date(),
  }).where(eq(appointments.id, id));
  await notify(appt.userId, "appointment", `${p?.name} ${decision} your appointment request`, "Answered on the provider page.", "/helper/appointments");
  await audit(u.id, `appointment.${decision}`, "appointment", id, "provider page");
  revalidatePath("/provider");
  revalidatePath("/helper/appointments");
}

export async function saveWorkingHours(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const u = await requireVerified();
    const id = Number(fd.get("providerId"));
    const p = await listingForEditor(u.id, u.role, id);
    const hours: WorkingHours = {};
    for (const day of DAY_KEYS) {
      const blocks: [string, string][] = [];
      for (const i of [0, 1]) {
        const start = String(fd.get(`${day}${i}s`) ?? "").slice(0, 5);
        const end = String(fd.get(`${day}${i}e`) ?? "").slice(0, 5);
        if (start && end && start < end) blocks.push([start, end]);
        else if ((start && !end) || (!start && end)) return { error: "Each working block needs a start and an end." };
      }
      if (blocks.length) hours[day as DayKey] = blocks;
    }
    if (!Object.keys(hours).length) return { error: "Add at least one working block." };
    await db.update(providers).set({ hours }).where(eq(providers.id, id));
    await audit(u.id, "provider.hours", "provider", id, JSON.stringify(hours));
    revalidatePath("/provider");
    revalidatePath(`/helper/providers/${id}`);
    return { ok: `Saved working hours for ${p.name}. The chat calendar uses these blocks.` };
  } catch (e) { return { error: errMsg(e) }; }
}

export async function requestAppointment(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const u = await requireVerified();
    const providerId = Number(fd.get("providerId"));
    const p = await db.query.providers.findFirst({ where: and(eq(providers.id, providerId), eq(providers.status, "active")) });
    if (!p) return { error: "Provider not found." };
    const details = String(fd.get("details") ?? "").trim();
    if (details.length < 5) return { error: "Briefly describe what you need." };
    const slot = String(fd.get("slot") ?? "").trim();
    if (!slot.includes("|")) return { error: "Pick an open time from their calendar." };
    const booked = await bookOpenSlot(u.id, p.id, details, slot);
    if ("error" in booked) return { error: booked.error };
    revalidatePath("/helper/appointments");
    revalidatePath("/provider");
    return { ok: booked.ok };
  } catch (e) { return { error: errMsg(e) }; }
}

async function ownAppt(id: number) {
  const u = await requireUser();
  const a = await db.query.appointments.findFirst({ where: and(eq(appointments.id, id), eq(appointments.userId, u.id)) });
  if (!a) throw new UserError("Appointment not found.");
  return { u, a };
}
export async function cancelAppointment(id: number) {
  const { a } = await ownAppt(id);
  if (["cancelled", "completed", "declined"].includes(a.status)) return;
  await db.update(appointments).set({ status: "cancelled", updatedAt: new Date() }).where(eq(appointments.id, a.id));
  revalidatePath("/helper/appointments");
}
export async function rescheduleAppointment(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const { a } = await ownAppt(Number(fd.get("id")));
    const slot = String(fd.get("slot") ?? "").trim() || null;
    const when = fd.get("preferredDate") ? new Date(String(fd.get("preferredDate"))) : null;
    if (!slot && !when) return { error: "Choose a new time." };
    if (when && when < new Date()) return { error: "Choose a future date." };
    // A reschedule is a new request: any previous confirmation no longer applies.
    await db.update(appointments).set({ requestedSlot: slot, requestedFor: when, status: "requested", confirmationSource: null, updatedAt: new Date() }).where(eq(appointments.id, a.id));
    const admins = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin"));
    await notifyMany(admins.map((x) => x.id), "admin", "Appointment reschedule requested", undefined, "/admin/appointments");
    revalidatePath("/helper/appointments");
    return { ok: "Reschedule requested. Waiting for the provider to confirm the new time." };
  } catch (e) { return { error: errMsg(e) }; }
}

export async function recommendFromChat(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const u = await requireVerified();
    const parsed = z.object({
      name: z.string().trim().min(2, "Add the name.").max(80),
      category: z.enum(PROVIDER_CATEGORIES),
      description: z.string().trim().min(10, "Keep the note about what they did.").max(500),
      phone: z.string().trim().max(30),
      rating: z.coerce.number().int().min(1, "Pick 1 to 5 stars.").max(5),
    }).safeParse(Object.fromEntries(fd));
    if (!parsed.success) return { error: parsed.error.issues[0].message };
    const name = parsed.data.name;
    const existing = await db.select({ id: providers.id, name: providers.name }).from(providers)
      .where(and(eq(providers.status, "active"), eq(providers.category, parsed.data.category), sql`lower(${providers.name}) = ${name.toLowerCase()}`));
    if (existing.length) return { error: `${existing[0].name} is already listed. Rate that card instead of adding a second one.` };
    const gate = await screen(u.id, `${name}\n${parsed.data.description}`, "provider", "drop");
    if (!gate.publish) return { error: gate.error };
    const reviewGate = await screen(u.id, parsed.data.description, "review", "drop");
    if (!reviewGate.publish) return { error: reviewGate.error };
    const [row] = await db.insert(providers).values({
      name, category: parsed.data.category, description: parsed.data.description,
      phone: parsed.data.phone || null, serviceArea: `${TOWN.name}, NJ ${TOWN.zip}`,
      tags: "neighbor-recommended", status: "active", verified: false, addedBy: u.id,
    }).returning();
    await db.insert(reviews).values({ providerId: row.id, userId: u.id, rating: parsed.data.rating, body: parsed.data.description });
    await db.insert(recommendations).values({ providerId: row.id, userId: u.id }).onConflictDoNothing();
    await checkAchievements(u.id);
    await audit(u.id, "provider.recommend", "provider", row.id);
    revalidatePath("/helper/providers");
    revalidatePath("/");
    return { ok: `${row.name} is listed, with your ${parsed.data.rating}-star note.` };
  } catch (e) { return { error: errMsg(e) }; }
}

export async function suggestProvider(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const u = await requireVerified();
    const p = z.object({
      name: z.string().trim().min(2).max(100), category: z.enum(PROVIDER_CATEGORIES),
      description: z.string().trim().min(10, "Describe what they do.").max(1000), serviceArea: z.string().trim().min(2).max(100),
      phone: z.string().trim().max(30), email: z.string().trim().max(100), website: z.string().trim().max(200),
    }).safeParse(Object.fromEntries(fd));
    if (!p.success) return { error: p.error.issues[0].message };
    const gate = await screen(u.id, `${p.data.name}\n${p.data.description}`, "provider", "drop");
    if (!gate.publish) return { error: gate.error };
    const imageUrl = await saveUpload(fd.get("image") as File | null, u.id);
    const [row] = await db.insert(providers).values({ ...p.data, phone: p.data.phone || null, email: p.data.email || null, website: p.data.website || null, imageUrl, status: "hidden", addedBy: u.id }).returning();
    await db.insert(recommendations).values({ providerId: row.id, userId: u.id });
    const admins = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin"));
    await notifyMany(admins.map((x) => x.id), "admin", `New provider suggested: ${row.name}`, undefined, "/admin/providers");
    await audit(u.id, "provider.suggest", "provider", row.id);
    return { ok: "Thanks! An admin will review the listing before it appears in the directory." };
  } catch (e) { return { error: errMsg(e) }; }
}
