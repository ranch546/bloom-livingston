"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { requireVerified, errMsg, UserError } from "@/lib/guard";
import { saveUpload, notify, notifyMany, audit, checkAchievements } from "@/lib/services";
import { paymentConfig, stripe, confirmContribution, failContribution } from "@/lib/payments";
import { PROJECT_CATEGORIES } from "@/lib/constants";
import { screen } from "@/lib/screen";
import type { FormState } from "@/components/action-form";

const { projects, contributions, expenses, transactions, milestones, projectUpdates, projectPhotos, users } = schema;
const dollars = (v: FormDataEntryValue | null) => Math.round(Number(String(v ?? "").replace(/[$,\s]/g, "")) * 100);

async function backers(projectId: number) {
  const r = (await db.execute(sql`select distinct user_id id from contributions where project_id=${projectId} and status='confirmed'`)) as unknown as { id: number }[];
  return r.map((x) => x.id);
}
async function manageable(projectId: number) {
  const u = await requireUser();
  const p = await db.query.projects.findFirst({ where: eq(projects.id, projectId) });
  if (!p || (p.organizerId !== u.id && u.role !== "admin")) throw new UserError("Only the organizer or an admin can do that.");
  return { u, p };
}

export async function proposeProject(_: FormState, fd: FormData): Promise<FormState> {
  let id: number;
  try {
    const u = await requireVerified();
    const p = z.object({
      title: z.string().trim().min(5, "Give your project a clear title.").max(100),
      summary: z.string().trim().min(10, "Add a one-sentence summary.").max(200),
      description: z.string().trim().min(40, "Please describe the project in a bit more detail (40+ characters).").max(5000),
      category: z.enum(PROJECT_CATEGORIES),
      location: z.string().trim().min(3).max(120),
      timeline: z.string().trim().min(2, "Add an expected timeline.").max(120),
      benefits: z.string().trim().min(10, "Describe the expected community benefits.").max(1000),
      estCompletion: z.string().min(1, "Choose an estimated completion date."),
    }).safeParse(Object.fromEntries(fd));
    if (!p.success) return { error: p.error.issues[0].message };
    const gate = await screen(u.id, `${p.data.title}\n${p.data.summary}\n${p.data.description}`, "project", "drop");
    if (!gate.publish) return { error: gate.error };
    const budget = dollars(fd.get("budget")), goal = dollars(fd.get("goal"));
    if (!(budget >= 10000) || !(goal >= 10000)) return { error: "Budget and funding goal must each be at least $100." };
    if (goal > 100_000_00 || budget > 100_000_00) return { error: "For projects over $100,000, please contact an admin." };
    const est = new Date(p.data.estCompletion);
    if (isNaN(+est) || est < new Date()) return { error: "Estimated completion must be in the future." };
    const photos = fd.getAll("photos").filter((f) => f instanceof File && f.size > 0).slice(0, 5) as File[];
    const urls: string[] = [];
    for (const f of photos) { const url = await saveUpload(f, u.id); if (url) urls.push(url); }
    const [row] = await db.insert(projects).values({ ...p.data, estCompletion: est, budgetCents: budget, goalCents: goal, organizerId: u.id, status: "pending", imageUrl: urls[0] ?? null }).returning();
    if (urls.length) await db.insert(projectPhotos).values(urls.map((url) => ({ projectId: row.id, url, kind: "proposal" as const })));
    const admins = await db.select({ id: users.id }).from(users).where(eq(users.role, "admin"));
    await notifyMany(admins.map((a) => a.id), "admin", `New project proposal: ${row.title}`, undefined, "/admin/projects");
    await audit(u.id, "project.propose", "project", row.id);
    await checkAchievements(u.id);
    id = row.id;
  } catch (e) { return { error: errMsg(e) }; }
  redirect(`/projects/${id}?submitted=1`);
}

export async function reviewProject(projectId: number, decision: "approve" | "reject", fd: FormData) {
  const u = await requireUser();
  if (u.role !== "admin") return;
  const p = await db.query.projects.findFirst({ where: eq(projects.id, projectId) });
  if (!p || p.status !== "pending") return;
  const note = String(fd.get("note") ?? "").slice(0, 500) || null;
  if (decision === "approve") {
    const status = fd.get("status") === "upcoming" ? "upcoming" : "ongoing";
    await db.update(projects).set({ status, approvedAt: new Date(), reviewNote: note, startDate: new Date() }).where(eq(projects.id, projectId));
    await notify(p.organizerId, "funding", `Your project “${p.title}” was approved`, "It’s now open for contributions.", `/projects/${p.id}`);
  } else {
    await db.update(projects).set({ status: "rejected", reviewNote: note }).where(eq(projects.id, projectId));
    await notify(p.organizerId, "admin", `Your project “${p.title}” wasn’t approved`, note ?? undefined, `/projects/${p.id}`);
  }
  await audit(u.id, `project.${decision}`, "project", projectId, note ?? undefined);
  revalidatePath("/admin/projects"); revalidatePath("/projects");
}

export async function startContribution(_: FormState, fd: FormData): Promise<FormState> {
  let dest: string;
  try {
    const u = await requireVerified();
    const projectId = Number(fd.get("projectId"));
    const amount = dollars(fd.get("amount"));
    if (!Number.isInteger(amount) || amount < 100) return { error: "The minimum contribution is $1." };
    if (amount > 1_000_000) return { error: "For contributions over $10,000, please contact an admin." };
    const p = await db.query.projects.findFirst({ where: eq(projects.id, projectId) });
    if (!p || !["ongoing", "upcoming"].includes(p.status)) return { error: "This project isn’t accepting contributions." };
    const cfg = paymentConfig();
    const [c] = await db.insert(contributions).values({ projectId, userId: u.id, amountCents: amount, status: "pending", mode: cfg.mode, provider: cfg.provider, anonymous: fd.get("anonymous") === "on" }).returning();
    await audit(u.id, "contribution.start", "contribution", c.id, `${cfg.mode} ${amount}`);
    if (cfg.provider === "stripe") {
      const base = process.env.APP_URL ?? "http://localhost:3000";
      const session = await stripe().checkout.sessions.create({
        mode: "payment",
        line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: amount, product_data: { name: `Contribution: ${p.title}`, description: "Bloom Community Fund" } } }],
        customer_email: u.email,
        client_reference_id: String(c.id),
        metadata: { contributionId: String(c.id), projectId: String(p.id) },
        success_url: `${base}/projects/${p.id}/confirmation/${c.id}?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${base}/projects/${p.id}/contribute?amount=${amount / 100}&cancelled=1`,
      });
      await db.update(contributions).set({ providerRef: session.id }).where(eq(contributions.id, c.id));
      dest = session.url!;
    } else {
      dest = `/projects/${p.id}/simulate/${c.id}`;
    }
  } catch (e) { return { error: errMsg(e) }; }
  redirect(dest);
}

/** Built-in simulator: only usable when no Stripe key is configured. Records mode='simulated'. */
export async function simulatePayment(contributionId: number, outcome: "success" | "fail") {
  const u = await requireUser();
  if (paymentConfig().provider !== "simulator") throw new Error("Simulator disabled when Stripe is configured.");
  const c = await db.query.contributions.findFirst({ where: and(eq(contributions.id, contributionId), eq(contributions.userId, u.id)) });
  if (!c || c.status !== "pending" || c.mode !== "simulated") redirect("/projects/mine");
  if (outcome === "success") await confirmContribution(c.id, `sim_${Date.now()}`);
  else await failContribution(c.id);
  revalidatePath(`/projects/${c.projectId}`);
  redirect(`/projects/${c.projectId}/confirmation/${c.id}`);
}

/** Fallback when the webhook hasn't arrived yet: verify the Checkout Session directly with Stripe. */
export async function verifyStripeSession(contributionId: number, sessionId: string) {
  if (paymentConfig().provider !== "stripe") return;
  const c = await db.query.contributions.findFirst({ where: eq(contributions.id, contributionId) });
  if (!c || c.status !== "pending" || c.providerRef !== sessionId) return;
  const s = await stripe().checkout.sessions.retrieve(sessionId);
  if (s.payment_status === "paid" && s.metadata?.contributionId === String(c.id)) await confirmContribution(c.id, String(s.payment_intent ?? s.id));
}

export async function postUpdate(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const { u, p } = await manageable(Number(fd.get("projectId")));
    const body = String(fd.get("body") ?? "").trim();
    if (body.length < 5) return { error: "Write an update." };
    const imageUrl = await saveUpload(fd.get("image") as File | null, u.id);
    await db.insert(projectUpdates).values({ projectId: p.id, authorId: u.id, body: body.slice(0, 3000), imageUrl });
    await notifyMany(await backers(p.id), "funding", `Update on ${p.title}`, body.slice(0, 100), `/projects/${p.id}`);
    revalidatePath(`/projects/${p.id}`);
    return { ok: "Update posted and supporters notified." };
  } catch (e) { return { error: errMsg(e) }; }
}

export async function addExpense(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const { u, p } = await manageable(Number(fd.get("projectId")));
    const description = String(fd.get("description") ?? "").trim();
    const amount = dollars(fd.get("amount"));
    const spentOn = new Date(String(fd.get("spentOn") ?? ""));
    if (description.length < 3 || !(amount > 0) || isNaN(+spentOn)) return { error: "Add a description, amount and date." };
    const receiptUrl = await saveUpload(fd.get("receipt") as File | null, u.id, { images: false });
    if (!receiptUrl) return { error: "Please attach a receipt or invoice (image or PDF) so residents can see it." };
    const [e] = await db.insert(expenses).values({ projectId: p.id, description: description.slice(0, 200), vendor: String(fd.get("vendor") ?? "").slice(0, 100) || null, amountCents: amount, spentOn, receiptUrl, createdBy: u.id }).returning();
    await db.insert(transactions).values({ projectId: p.id, kind: "expense", amountCents: amount, mode: "live", expenseId: e.id, actorId: u.id, note: description.slice(0, 200) });
    await audit(u.id, "expense.add", "expense", e.id, String(amount));
    revalidatePath(`/projects/${p.id}/transparency`);
    return { ok: "Expense recorded with receipt." };
  } catch (e) { return { error: errMsg(e) }; }
}

export async function addMilestone(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const { p } = await manageable(Number(fd.get("projectId")));
    const title = String(fd.get("title") ?? "").trim();
    if (!title) return { error: "Name the milestone." };
    const d = fd.get("targetDate") ? new Date(String(fd.get("targetDate"))) : null;
    await db.insert(milestones).values({ projectId: p.id, title: title.slice(0, 120), targetDate: d && !isNaN(+d) ? d : null });
    revalidatePath(`/projects/${p.id}/transparency`);
    return { ok: "Milestone added." };
  } catch (e) { return { error: errMsg(e) }; }
}

export async function completeMilestone(milestoneId: number) {
  const m = await db.query.milestones.findFirst({ where: eq(milestones.id, milestoneId) });
  if (!m) return;
  const { p } = await manageable(m.projectId);
  await db.update(milestones).set({ completedAt: m.completedAt ? null : new Date() }).where(eq(milestones.id, m.id));
  if (!m.completedAt) await notifyMany(await backers(p.id), "milestone", `${p.title}: “${m.title}” completed`, undefined, `/projects/${p.id}/transparency`);
  revalidatePath(`/projects/${p.id}/transparency`);
}

export async function addPhoto(_: FormState, fd: FormData): Promise<FormState> {
  try {
    const { u, p } = await manageable(Number(fd.get("projectId")));
    const kind = z.enum(["before", "after", "completion"]).parse(fd.get("kind"));
    const url = await saveUpload(fd.get("photo") as File | null, u.id);
    if (!url) return { error: "Choose a photo." };
    await db.insert(projectPhotos).values({ projectId: p.id, url, kind, caption: String(fd.get("caption") ?? "").slice(0, 200) || null });
    revalidatePath(`/projects/${p.id}/transparency`);
    return { ok: "Photo added." };
  } catch (e) { return { error: errMsg(e) }; }
}

export async function setProjectStatus(projectId: number, status: "upcoming" | "ongoing" | "completed") {
  const { u, p } = await manageable(projectId);
  if (["pending", "rejected"].includes(p.status) && u.role !== "admin") return;
  await db.update(projects).set({ status }).where(eq(projects.id, projectId));
  if (status === "completed") await notifyMany(await backers(p.id), "milestone", `${p.title} is complete! 🎉`, "See the final photos and spending report.", `/projects/${p.id}/transparency`);
  await audit(u.id, "project.status", "project", projectId, status);
  revalidatePath(`/projects/${projectId}`);
}

