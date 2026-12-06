"use server";
import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { audit, notify } from "@/lib/services";

const { users, reports, posts, comments, reviews, providers, polls, appointments, messages } = schema;

export async function setRole(userId: number, fd: FormData) {
  const a = await requireAdmin();
  const role = String(fd.get("role"));
  if (!["resident", "organizer", "admin"].includes(role) || userId === a.id) return;
  await db.update(users).set({ role: role as "resident" }).where(eq(users.id, userId));
  await audit(a.id, "user.role", "user", userId, role);
  await notify(userId, "admin", `Your account role is now: ${role}`);
  revalidatePath("/admin/residents");
}
export async function setSuspended(userId: number, suspend: boolean) {
  const a = await requireAdmin();
  if (userId === a.id) return;
  await db.update(users).set({ status: suspend ? "suspended" : "active", sessionVersion: sql`${users.sessionVersion} + 1` }).where(eq(users.id, userId));
  await audit(a.id, suspend ? "user.suspend" : "user.unsuspend", "user", userId);
  revalidatePath("/admin/residents");
}

export async function resolveReport(reportId: number, fd: FormData) {
  const a = await requireAdmin();
  const action = String(fd.get("action"));
  const r = await db.query.reports.findFirst({ where: eq(reports.id, reportId) });
  if (!r) return;
  if (action === "remove") {
    if (r.targetType === "post") await db.update(posts).set({ status: "removed" }).where(eq(posts.id, r.targetId));
    if (r.targetType === "comment") await db.update(comments).set({ status: "removed" }).where(eq(comments.id, r.targetId));
    if (r.targetType === "review") await db.update(reviews).set({ status: "removed" }).where(eq(reviews.id, r.targetId));
    if (r.targetType === "provider") await db.update(providers).set({ status: "hidden" }).where(eq(providers.id, r.targetId));
    if (r.targetType === "poll") await db.update(polls).set({ status: "removed" }).where(eq(polls.id, r.targetId));
    if (r.targetType === "message") await db.update(messages).set({ body: "[removed by moderator]", attachmentUrl: null }).where(eq(messages.id, r.targetId));
    if (r.targetType === "user") await db.update(users).set({ status: "suspended", sessionVersion: sql`${users.sessionVersion} + 1` }).where(eq(users.id, r.targetId));
  }
  await db.update(reports).set({ status: action === "dismiss" ? "dismissed" : "resolved", resolvedBy: a.id, resolutionNote: String(fd.get("note") ?? "") || null }).where(eq(reports.id, reportId));
  await audit(a.id, `report.${action}`, r.targetType, r.targetId);
  await notify(r.reporterId, "admin", "Thanks for your report. An admin has reviewed it.");
  revalidatePath("/admin/reports");
}

export async function moderate(kind: "post" | "comment" | "review" | "poll", id: number, restore = false) {
  const a = await requireAdmin();
  const t = { post: posts, comment: comments, review: reviews, poll: polls }[kind];
  await db.update(t).set({ status: restore ? (kind === "poll" ? "open" : "visible") : "removed" } as never).where(eq(t.id, id));
  await audit(a.id, `${kind}.${restore ? "restore" : "remove"}`, kind, id);
  revalidatePath("/admin/content");
  revalidatePath("/admin/moderation");
}

export async function setResidency(userId: number, status: "guest" | "preliminary" | "resident") {
  const a = await requireAdmin();
  if (!["guest", "preliminary", "resident"].includes(status)) return;
  await db.update(users).set({ residencyStatus: status }).where(eq(users.id, userId));
  await audit(a.id, "residency.set", "user", userId, status);
  revalidatePath("/admin/residents");
}

export async function setProviderVerified(id: number, fd: FormData) {
  const a = await requireAdmin();
  const verified = fd.get("verified") === "true";
  const note = String(fd.get("note") ?? "").slice(0, 200) || (verified ? "Business details confirmed by Bloom admins" : null);
  await db.update(providers).set({ verified, verificationNote: verified ? note : null, verifiedAt: verified ? new Date() : null }).where(eq(providers.id, id));
  await audit(a.id, verified ? "provider.verify" : "provider.unverify", "provider", id, note ?? undefined);
  revalidatePath("/admin/providers");
}
export async function setProviderStatus(id: number, status: "active" | "hidden") {
  const a = await requireAdmin();
  await db.update(providers).set({ status }).where(eq(providers.id, id));
  await audit(a.id, `provider.${status}`, "provider", id);
  revalidatePath("/admin/providers");
}
export async function updateAvailability(id: number, fd: FormData) {
  const a = await requireAdmin();
  const slots = String(fd.get("availability") ?? "").split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 12);
  await db.update(providers).set({ availability: slots.length ? slots : null }).where(eq(providers.id, id));
  await audit(a.id, "provider.availability", "provider", id);
  revalidatePath("/admin/providers");
}

/** Records the provider's answer. Only use after the provider has actually confirmed or declined (e.g. by phone or email). */
export async function recordProviderResponse(id: number, fd: FormData) {
  const a = await requireAdmin();
  const decision = String(fd.get("decision"));
  const how = String(fd.get("how") ?? "").trim();
  if (!["confirmed", "declined", "completed"].includes(decision) || (decision !== "completed" && !how)) return;
  const appt = await db.query.appointments.findFirst({ where: eq(appointments.id, id) });
  if (!appt) return;
  const p = await db.query.providers.findFirst({ where: eq(providers.id, appt.providerId) });
  await db.update(appointments).set({ status: decision as "confirmed", confirmationSource: decision === "completed" ? appt.confirmationSource : `${decision === "confirmed" ? "Confirmed" : "Declined"} by provider (${how}), recorded by ${a.name}`, updatedAt: new Date() }).where(eq(appointments.id, id));
  if (decision !== "completed") await notify(appt.userId, "appointment", `${p?.name} ${decision} your appointment request`, how, "/helper/appointments");
  await audit(a.id, `appointment.${decision}`, "appointment", id, how);
  revalidatePath("/admin/appointments");
  revalidatePath("/provider");
  revalidatePath("/helper/appointments");
}
