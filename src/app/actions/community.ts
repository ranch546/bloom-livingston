"use server";
import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { requireVerified, errMsg, UserError } from "@/lib/guard";
import { notify, notifyMany, saveUpload, checkAchievements, audit } from "@/lib/services";
import { POST_CATEGORIES, ANNOUNCEMENT_TYPES } from "@/lib/constants";
import { screen } from "@/lib/screen";
import type { FormState } from "@/components/action-form";

const { posts, comments, postLikes, savedPosts, polls, pollOptions, pollVotes, reports, users, blocks } = schema;

export async function createPost(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const u = await requireVerified();
    const p = z.object({
      body: z.string().trim().min(1, "Write something to share.").max(4000),
      category: z.enum(POST_CATEGORIES),
      announcementType: z.string().optional(),
    }).safeParse(Object.fromEntries(fd));
    if (!p.success) return { error: p.error.issues[0].message };
    const gate = await screen(u.id, p.data.body, "post");
    if (!gate.publish) return { error: gate.error };
    const isAnnouncement = u.role === "admin" && fd.get("announce") === "on" && gate.status === "visible";
    const imageUrl = await saveUpload(fd.get("image") as File | null, u.id);
    const aType = isAnnouncement && (ANNOUNCEMENT_TYPES as readonly string[]).includes(p.data.announcementType ?? "") ? p.data.announcementType! : null;
    const [row] = await db.insert(posts).values({
      authorId: u.id, body: p.data.body, category: p.data.category, imageUrl, isAnnouncement, announcementType: aType,
      pinned: isAnnouncement && fd.get("pin") === "on", status: gate.status,
    }).returning();
    if (isAnnouncement) {
      const everyone = await db.select({ id: users.id }).from(users).where(eq(users.status, "active"));
      await notifyMany(everyone.map((x) => x.id).filter((id) => id !== u.id), "announcement", `${aType ?? "Announcement"}: ${p.data.body.slice(0, 60)}`, p.data.body.slice(0, 140), `/community/post/${row.id}`);
      await audit(u.id, "announcement.create", "post", row.id);
    }
    await checkAchievements(u.id);
    revalidatePath("/community"); revalidatePath("/");
    if (gate.status === "held") return { ok: gate.note };
    return { ok: gate.note ? `Posted. ${gate.note}` : "Posted!" };
  } catch (e) { return { error: errMsg(e) }; }
}

export async function toggleLike(postId: number) {
  const u = await requireUser();
  const del = await db.delete(postLikes).where(and(eq(postLikes.postId, postId), eq(postLikes.userId, u.id))).returning();
  if (!del.length) {
    await db.insert(postLikes).values({ postId, userId: u.id }).onConflictDoNothing();
    const p = await db.query.posts.findFirst({ where: eq(posts.id, postId) });
    if (p && p.authorId !== u.id) await notify(p.authorId, "like", `${u.name} liked your post`, p.body.slice(0, 80), `/community/post/${postId}`);
  }
  revalidatePath("/community");
}

export async function toggleSave(postId: number) {
  const u = await requireUser();
  const del = await db.delete(savedPosts).where(and(eq(savedPosts.postId, postId), eq(savedPosts.userId, u.id))).returning();
  if (!del.length) await db.insert(savedPosts).values({ postId, userId: u.id }).onConflictDoNothing();
  revalidatePath("/profile/saved");
}

export async function sharePost(postId: number, note: string): Promise<string | null> {
  try { await sharePostInner(postId, note); return null; } catch (e) { return errMsg(e); }
}
async function sharePostInner(postId: number, note: string) {
  const u = await requireVerified();
  const orig = await db.query.posts.findFirst({ where: and(eq(posts.id, postId), eq(posts.status, "visible")) });
  if (!orig) throw new UserError("That post is no longer available.");
  const noteBody = note.trim().slice(0, 2000) || "Sharing this with neighbors.";
  const gate = await screen(u.id, noteBody, "post");
  if (!gate.publish) throw new UserError(gate.error);
  await db.insert(posts).values({ authorId: u.id, body: noteBody, category: orig.category, sharedPostId: orig.sharedPostId ?? orig.id, status: gate.status });
  if (orig.authorId !== u.id) await notify(orig.authorId, "like", `${u.name} shared your post`, null, `/community/post/${postId}`);
  revalidatePath("/community");
}

export async function addComment(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const u = await requireVerified();
    const postId = Number(fd.get("postId")); const parentId = fd.get("parentId") ? Number(fd.get("parentId")) : null;
    const body = String(fd.get("body") ?? "").trim();
    if (!body) return { error: "Write a comment first." };
    if (body.length > 2000) return { error: "Comments can be up to 2,000 characters." };
    const gate = await screen(u.id, body, "comment");
    if (!gate.publish) return { error: gate.error };
    const p = await db.query.posts.findFirst({ where: and(eq(posts.id, postId), eq(posts.status, "visible")) });
    if (!p) return { error: "That post is no longer available." };
    await db.insert(comments).values({ postId, authorId: u.id, body, parentId, status: gate.status });
    if (gate.status === "held") {
      revalidatePath(`/community/post/${postId}`);
      return { ok: gate.note };
    }
    if (parentId) {
      const parent = await db.query.comments.findFirst({ where: eq(comments.id, parentId) });
      if (parent && parent.authorId !== u.id) await notify(parent.authorId, "reply", `${u.name} replied to your comment`, body.slice(0, 100), `/community/post/${postId}`);
    }
    if (p.authorId !== u.id) await notify(p.authorId, "comment", `${u.name} commented on your post`, body.slice(0, 100), `/community/post/${postId}`);
    await checkAchievements(u.id);
    revalidatePath(`/community/post/${postId}`); revalidatePath("/community");
    return { ok: gate.note ? `Comment added. ${gate.note}` : "Comment added." };
  } catch (e) { return { error: errMsg(e) }; }
}

export async function deletePost(postId: number) {
  const u = await requireUser();
  const p = await db.query.posts.findFirst({ where: eq(posts.id, postId) });
  if (!p || (p.authorId !== u.id && u.role !== "admin")) return;
  await db.update(posts).set({ status: "removed" }).where(eq(posts.id, postId));
  if (p.authorId !== u.id) await audit(u.id, "post.remove", "post", postId);
  revalidatePath("/community");
}
export async function deleteComment(commentId: number) {
  const u = await requireUser();
  const c = await db.query.comments.findFirst({ where: eq(comments.id, commentId) });
  if (!c || (c.authorId !== u.id && u.role !== "admin")) return;
  await db.update(comments).set({ status: "removed" }).where(eq(comments.id, commentId));
  if (c.authorId !== u.id) await audit(u.id, "comment.remove", "comment", commentId);
  revalidatePath(`/community/post/${c.postId}`);
}
export async function togglePin(postId: number) {
  const u = await requireUser();
  if (u.role !== "admin") return;
  await db.update(posts).set({ pinned: sql`not ${posts.pinned}` }).where(eq(posts.id, postId));
  await audit(u.id, "post.pin_toggle", "post", postId);
  revalidatePath("/community"); revalidatePath("/");
}

export async function report(targetType: "post" | "comment" | "provider" | "review" | "user" | "message" | "poll", targetId: number, reason: string) {
  const u = await requireUser();
  const r = reason.trim().slice(0, 1000);
  if (!r) return "Please tell us what’s wrong.";
  await db.insert(reports).values({ reporterId: u.id, targetType, targetId, reason: r });
  const admins = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin"));
  await notifyMany(admins.map((a) => a.id), "admin", `New report: ${targetType}`, r.slice(0, 100), "/admin/reports");
  return "Thanks — an admin will review this.";
}

export async function blockUser(targetId: number) {
  const u = await requireUser();
  if (targetId === u.id) return;
  await db.insert(blocks).values({ blockerId: u.id, blockedId: targetId }).onConflictDoNothing();
  revalidatePath("/messages"); revalidatePath("/community");
}
export async function unblockUser(targetId: number) {
  const u = await requireUser();
  await db.delete(blocks).where(and(eq(blocks.blockerId, u.id), eq(blocks.blockedId, targetId)));
  revalidatePath("/profile/settings");
}

// Polls
export async function createPoll(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const u = await requireVerified();
    const question = String(fd.get("question") ?? "").trim();
    const options = fd.getAll("option").map((o) => String(o).trim()).filter(Boolean);
    if (question.length < 5) return { error: "Please write a question." };
    if (options.length < 2) return { error: "Add at least two options." };
    if (new Set(options.map((o) => o.toLowerCase())).size !== options.length) return { error: "Options must be different." };
    const description = String(fd.get("description") ?? "").slice(0, 500);
    const gate = await screen(u.id, [question, description, ...options].join("\n"), "poll", "drop");
    if (!gate.publish) return { error: gate.error };
    const daysOpen = Math.min(60, Math.max(1, Number(fd.get("days") ?? 7)));
    const [p] = await db.insert(polls).values({ creatorId: u.id, question: question.slice(0, 200), description: description || null, closesAt: new Date(Date.now() + daysOpen * 86400_000) }).returning();
    await db.insert(pollOptions).values(options.slice(0, 8).map((label) => ({ pollId: p.id, label: label.slice(0, 100) })));
    revalidatePath("/community/polls");
    return { ok: gate.note ? `Poll created. ${gate.note}` : "Poll created." };
  } catch (e) { return { error: errMsg(e) }; }
}

export async function vote(pollId: number, optionId: number): Promise<string | null> {
  try { await voteInner(pollId, optionId); return null; } catch (e) { return errMsg(e); }
}
async function voteInner(pollId: number, optionId: number) {
  const u = await requireVerified();
  const p = await db.query.polls.findFirst({ where: eq(polls.id, pollId) });
  if (!p || p.status !== "open" || (p.closesAt && p.closesAt < new Date())) throw new UserError("This poll is closed.");
  const opt = await db.query.pollOptions.findFirst({ where: and(eq(pollOptions.id, optionId), eq(pollOptions.pollId, pollId)) });
  if (!opt) throw new UserError("Invalid option.");
  // Primary key (poll_id, user_id) guarantees one vote per resident.
  const r = await db.insert(pollVotes).values({ pollId, userId: u.id, optionId }).onConflictDoNothing().returning();
  if (!r.length) throw new UserError("You’ve already voted in this poll.");
  await checkAchievements(u.id);
  revalidatePath("/community/polls");
}

export async function closePoll(pollId: number) {
  const u = await requireUser();
  const p = await db.query.polls.findFirst({ where: eq(polls.id, pollId) });
  if (!p || (p.creatorId !== u.id && u.role !== "admin")) return;
  await db.update(polls).set({ status: "closed", closesAt: new Date() }).where(eq(polls.id, pollId));
  const voters = await db.select({ id: pollVotes.userId }).from(pollVotes).where(eq(pollVotes.pollId, pollId));
  await notifyMany(voters.map((v) => v.id), "poll", `Poll results are in: ${p.question}`, undefined, `/community/polls#poll-${pollId}`);
  revalidatePath("/community/polls");
}

export async function sharePollResults(pollId: number) {
  const u = await requireVerified();
  const p = await db.query.polls.findFirst({ where: eq(polls.id, pollId) });
  if (!p) return;
  const rows = (await db.execute(sql`select o.label, count(v.user_id)::int n from poll_options o left join poll_votes v on v.option_id=o.id where o.poll_id=${pollId} group by o.id order by n desc`)) as unknown as { label: string; n: number }[];
  const total = rows.reduce((a, r) => a + r.n, 0);
  const body = `📊 Poll results: ${p.question}\n\n${rows.map((r) => `• ${r.label}: ${r.n} vote${r.n === 1 ? "" : "s"} (${total ? Math.round((r.n / total) * 100) : 0}%)`).join("\n")}\n\n${total} neighbors voted.`;
  await db.insert(posts).values({ authorId: u.id, category: "Neighborhood News", body });
  revalidatePath("/community");
}
