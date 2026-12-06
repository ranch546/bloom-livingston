"use server";
import { revalidatePath } from "next/cache";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { errMsg, requireVerified } from "@/lib/guard";
import { saveUpload, notify } from "@/lib/services";
import { DASHBOARD_WIDGETS, NOTIF_TYPES } from "@/lib/constants";
import { screen } from "@/lib/screen";
import { TOWN } from "@/lib/town";
import type { FormState } from "@/components/action-form";

const { users, notifications, appreciations } = schema;

export async function toggleWidget(key: string) {
  const u = await requireUser();
  if (!(key in DASHBOARD_WIDGETS)) return;
  const hidden = new Set(u.dashboardPrefs.hidden);
  if (hidden.has(key)) hidden.delete(key); else hidden.add(key);
  await db.update(users).set({ dashboardPrefs: { hidden: [...hidden] } }).where(eq(users.id, u.id));
  revalidatePath("/");
}

export async function updateProfile(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const u = await requireUser();
    const p = z.object({
      name: z.string().trim().min(2, "Display name is too short.").max(60),
      bio: z.string().trim().max(400),
      neighborhood: z.string().trim().min(2).max(60),
      generalLocation: z.string().trim().max(60),
      phone: z.string().trim().max(30).regex(/^[0-9+()\-.\s]*$/, "Phone number can only contain digits and + ( ) - ."),
    }).safeParse(Object.fromEntries(fd));
    if (!p.success) return { error: p.error.issues[0].message };
    if (p.data.neighborhood !== TOWN.name) return { error: `Bloom is ${TOWN.name} only. Other towns open their own Bloom.` };
    const gate = await screen(u.id, `${p.data.name}\n${p.data.bio}`, "profile", "drop");
    if (!gate.publish) return { error: gate.error };
    const avatarUrl = (await saveUpload(fd.get("avatar") as File | null, u.id)) ?? (fd.get("removeAvatar") === "on" ? null : u.avatarUrl);
    await db.update(users).set({ ...p.data, neighborhood: TOWN.name, bio: p.data.bio || null, generalLocation: p.data.generalLocation || null, phone: p.data.phone || null, avatarUrl }).where(eq(users.id, u.id));
    revalidatePath("/", "layout");
    return { ok: "Profile saved." };
  } catch (e) { return { error: errMsg(e) }; }
}

export async function updatePrivacy(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser();
  const p = z.object({
    profileVisibility: z.enum(["everyone", "neighbors", "private"]),
    whoCanMessage: z.enum(["everyone", "neighbors", "nobody"]),
  }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: "Invalid choice." };
  await db.update(users).set({ privacy: { ...p.data, showContributions: fd.get("showContributions") === "on", showActivity: fd.get("showActivity") === "on" } }).where(eq(users.id, u.id));
  revalidatePath("/profile");
  return { ok: "Privacy settings saved." };
}

export async function updateNotifPrefs(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser();
  const muted = Object.keys(NOTIF_TYPES).filter((k) => fd.get(`t_${k}`) !== "on");
  await db.update(users).set({ notifPrefs: { email: fd.get("email") === "on", push: fd.get("push") === "on", muted } }).where(eq(users.id, u.id));
  return { ok: fd.get("push") === "on" ? "Saved. Note: browser push delivery needs a push service to be configured; in-app notifications work now." : "Notification preferences saved." };
}

export async function markRead(ids: number[] | "all") {
  const u = await requireUser();
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, u.id), isNull(notifications.readAt), ids === "all" ? sql`true` : inArray(notifications.id, ids)));
  revalidatePath("/notifications"); revalidatePath("/", "layout");
}
export async function clearNotifications(onlyRead: boolean) {
  const u = await requireUser();
  await db.delete(notifications).where(and(eq(notifications.userId, u.id), onlyRead ? sql`${notifications.readAt} is not null` : sql`true`));
  revalidatePath("/notifications"); revalidatePath("/", "layout");
}

export async function clearNotificationsByAge(period: "day" | "week" | "month") {
  const u = await requireUser();
  const days = period === "day" ? 1 : period === "week" ? 7 : 30;
  await db.delete(notifications).where(and(eq(notifications.userId, u.id), sql`${notifications.createdAt} < now() - (${days} * interval '1 day')`));
  revalidatePath("/notifications"); revalidatePath("/", "layout");
}

export async function appreciate(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const u = await requireVerified();
    const to = Number(fd.get("toUserId")); const message = String(fd.get("message") ?? "").trim();
    if (!message || to === u.id) return { error: "Write a short thank-you note." };
    const gate = await screen(u.id, message, "thanks", "drop");
    if (!gate.publish) return { error: gate.error };
    await db.insert(appreciations).values({ fromUserId: u.id, toUserId: to, message: message.slice(0, 300) });
    await notify(to, "achievement", `${u.name} sent you a thank-you 💚`, message.slice(0, 120), "/profile/achievements");
    revalidatePath(`/residents/${to}`);
    return { ok: "Thank-you sent!" };
  } catch (e) { return { error: errMsg(e) }; }
}
