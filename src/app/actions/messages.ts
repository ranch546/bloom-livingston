"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, inArray, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { requireVerified, errMsg, UserError } from "@/lib/guard";
import { notify, saveUpload } from "@/lib/services";
import { isMember } from "@/lib/messages";
import { screen } from "@/lib/screen";
import type { FormState } from "@/components/action-form";

const { conversations, conversationMembers: cm, messages, users, blocks, projects, events } = schema;

async function assertCanMessage(fromId: number, toIds: number[]) {
  const targets = await db.select().from(users).where(inArray(users.id, toIds));
  for (const t of targets) {
    if (t.status !== "active") throw new UserError(`${t.name} isn’t available.`);
    if (t.privacy.whoCanMessage === "nobody") throw new UserError(`${t.name} isn’t accepting messages.`);
  }
  const blocked = await db.select().from(blocks).where(or(
    and(eq(blocks.blockerId, fromId), inArray(blocks.blockedId, toIds)),
    and(inArray(blocks.blockerId, toIds), eq(blocks.blockedId, fromId))));
  if (blocked.length) throw new UserError("You can’t message one or more of these residents.");
}


export async function startConversation(_: FormState, fd: FormData): Promise<FormState> {
  let convId: number | undefined;
  try {
    const u = await requireVerified();
    const ids = [...new Set(fd.getAll("to").map(Number).filter((n) => n && n !== u.id))];
    if (!ids.length) return { error: "Choose at least one neighbor." };
    await assertCanMessage(u.id, ids);
    if (ids.length === 1) {
      const existing = (await db.execute(sql`
        select c.id from conversations c where c.type='direct'
        and exists(select 1 from conversation_members m where m.conversation_id=c.id and m.user_id=${u.id})
        and exists(select 1 from conversation_members m where m.conversation_id=c.id and m.user_id=${ids[0]})
        limit 1`)) as unknown as { id: number }[];
      if (existing[0]) convId = existing[0].id;
    }
    if (!convId) {
      const [c] = await db.insert(conversations).values({ type: ids.length > 1 ? "group" : "direct", title: ids.length > 1 ? String(fd.get("title") || "").slice(0, 80) || null : null }).returning();
      await db.insert(cm).values([u.id, ...ids].map((userId) => ({ conversationId: c.id, userId })));
      convId = c.id;
    }
    const body = String(fd.get("body") ?? "").trim();
    if (body) {
      const gate = await screen(u.id, body, "message", "drop");
      if (!gate.publish) return { error: gate.error };
    }
    const shareType = fd.get("shareType") as "provider" | "post" | "event" | "project" | null;
    const shareId = Number(fd.get("shareId")) || null;
    if (body || shareType) await insertMessage(u, convId, body, null, null, shareType, shareId);
  } catch (e) { return { error: errMsg(e) }; }
  redirect(`/messages/${convId}`);
}

async function insertMessage(u: { id: number; name: string }, convId: number, body: string, attachmentUrl: string | null, attachmentName: string | null, sharedType: "provider" | "post" | "event" | "project" | null, sharedId: number | null) {
  await db.insert(messages).values({ conversationId: convId, senderId: u.id, body: body.slice(0, 4000), attachmentUrl, attachmentName, sharedType: sharedType && sharedId ? sharedType : null, sharedId: sharedType ? sharedId : null });
  await db.update(conversations).set({ lastMessageAt: new Date() }).where(eq(conversations.id, convId));
  await db.update(cm).set({ lastReadAt: new Date() }).where(and(eq(cm.conversationId, convId), eq(cm.userId, u.id)));
  const others = (await db.select({ id: cm.userId }).from(cm).where(eq(cm.conversationId, convId))).filter((m) => m.id !== u.id);
  const blockedBy = new Set((await db.select({ id: blocks.blockerId }).from(blocks).where(eq(blocks.blockedId, u.id))).map((b) => b.id));
  for (const o of others) if (!blockedBy.has(o.id)) await notify(o.id, "message", `New message from ${u.name}`, body ? body.slice(0, 100) : "Shared something with you", `/messages/${convId}`);
}

export async function sendMessage(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const u = await requireVerified();
    const convId = Number(fd.get("conversationId"));
    if (!(await isMember(convId, u.id))) return { error: "You’re not part of this conversation." };
    const conv = await db.query.conversations.findFirst({ where: eq(conversations.id, convId) });
    if (conv?.type === "direct") {
      const other = (await db.select({ id: cm.userId }).from(cm).where(eq(cm.conversationId, convId))).find((m) => m.id !== u.id);
      if (other) await assertCanMessage(u.id, [other.id]);
    }
    const body = String(fd.get("body") ?? "").trim();
    if (body) {
      const gate = await screen(u.id, body, "message", "drop");
      if (!gate.publish) return { error: gate.error };
    }
    const file = fd.get("attachment") as File | null;
    const url = await saveUpload(file, u.id, { images: false });
    if (!body && !url) return { error: "Type a message." };
    await insertMessage(u, convId, body, url, url && file ? file.name.slice(0, 100) : null, null, null);
    revalidatePath(`/messages/${convId}`);
    return { ok: "sent" };
  } catch (e) { return { error: errMsg(e) }; }
}

export async function markConversationRead(convId: number) {
  const u = await requireUser();
  await db.update(cm).set({ lastReadAt: new Date() }).where(and(eq(cm.conversationId, convId), eq(cm.userId, u.id)));
}

export async function leaveConversation(convId: number) {
  const u = await requireUser();
  await db.delete(cm).where(and(eq(cm.conversationId, convId), eq(cm.userId, u.id)));
  redirect("/messages");
}

export async function joinDiscussion(kind: "project" | "event", id: number) {
  const u = await requireVerified();
  const exists = kind === "project" ? await db.query.projects.findFirst({ where: eq(projects.id, id) }) : await db.query.events.findFirst({ where: eq(events.id, id) });
  if (!exists || ("status" in exists && ["pending", "rejected"].includes(exists.status as string))) redirect("/");
  let conv = await db.query.conversations.findFirst({ where: kind === "project" ? eq(conversations.projectId, id) : eq(conversations.eventId, id) });
  if (!conv) [conv] = await db.insert(conversations).values({ type: kind, title: exists.title, projectId: kind === "project" ? id : null, eventId: kind === "event" ? id : null }).returning();
  await db.insert(cm).values({ conversationId: conv.id, userId: u.id }).onConflictDoNothing();
  redirect(`/messages/${conv.id}`);
}
