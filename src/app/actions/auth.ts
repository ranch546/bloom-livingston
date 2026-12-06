"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { z } from "zod";
import { db, readyDb, schema } from "@/db";
import { writeSession, clearSession } from "@/lib/session";
import { requireUser } from "@/lib/auth";
import { sendEmail, audit } from "@/lib/services";
import { TOWN, validBlock } from "@/lib/town";
import type { FormState } from "@/components/action-form";

const { users, authTokens } = schema;
const attempts = new Map<string, { n: number; until: number }>();
async function limited(key: string, max = 8, windowMs = 15 * 60_000) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0] ?? "local";
  const k = `${key}:${ip}`; const now = Date.now();
  const a = attempts.get(k);
  if (!a || a.until < now) { attempts.set(k, { n: 1, until: now + windowMs }); return false; }
  a.n++; return a.n > max;
}
const hash = (t: string) => crypto.createHash("sha256").update(t).digest("hex");
async function appUrl() {
  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim();
  const forwarded = (h.get("x-forwarded-proto") ?? "").split(",")[0].trim();
  const proto = forwarded || (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  if (host) return `${proto}://${host}`;
  return process.env.APP_URL ?? "http://localhost:3000";
}

const passwordRule = z.string().min(10, "Use at least 10 characters.").regex(/[A-Za-z]/, "Include a letter.").regex(/[0-9]/, "Include a number.");

async function issueToken(userId: number, type: "verify" | "reset") {
  const raw = crypto.randomBytes(32).toString("base64url");
  await db.insert(authTokens).values({ userId, type, tokenHash: hash(raw), expiresAt: new Date(Date.now() + (type === "verify" ? 48 : 1) * 3600_000) });
  return raw;
}
async function sendVerification(u: { id: number; email: string; name: string }) {
  const t = await issueToken(u.id, "verify");
  const base = await appUrl();
  return sendEmail(u.email, "Verify your Bloom email", `Hi ${u.name},\n\nConfirm your email to finish joining Bloom in ${TOWN.name}:\n${base}/verify/${t}\n\nThis link expires in 48 hours.`);
}

export async function register(_: FormState, fd: FormData): Promise<FormState> {
  await readyDb();
  if (await limited("register", 10)) return { error: "Too many attempts. Please wait a few minutes." };
  const parsed = z.object({
    name: z.string().trim().min(2, "Please enter your name.").max(60),
    email: z.string().trim().toLowerCase().email("Enter a valid email."),
    password: passwordRule,
    zip: z.string().trim(),
    block: z.string().trim(),
    street: z.string().trim().min(5, "Enter the street on your township record. It stays private.").max(80),
    agree: z.literal("on", { message: "Please agree to the community guidelines." }),
  }).safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (parsed.data.zip !== TOWN.zip) return { error: `Bloom is ${TOWN.name} only (ZIP ${TOWN.zip}). Other towns get their own Bloom and are never combined.` };
  if (!validBlock(parsed.data.block)) return { error: "Enter your block number as a whole number from 1 to 200." };
  const { name, email, password, street, block, zip } = parsed.data;
  const exists = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (exists) return { error: "An account with that email already exists. Try logging in." };
  const [u] = await db.insert(users).values({
    name, email, neighborhood: TOWN.name, street, zip, blockNumber: String(Number(block)),
    passwordHash: await bcrypt.hash(password, 12), residencyStatus: "guest",
  }).returning();
  await sendVerification(u);
  await audit(u.id, "user.register", "user", u.id);
  await writeSession({ userId: u.id, v: u.sessionVersion });
  const next = String(fd.get("next") ?? "");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/?welcome=1");
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  if (await limited("login")) return { error: "Too many login attempts. Please wait 15 minutes." };
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const u = await db.query.users.findFirst({ where: eq(users.email, email) });
  const ok = u ? await bcrypt.compare(password, u.passwordHash) : await bcrypt.compare(password, "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv");
  if (!u || !ok) return { error: "That email and password don’t match." };
  if (u.status === "suspended") return { error: "This account is suspended. Contact your neighborhood admin." };
  await writeSession({ userId: u.id, v: u.sessionVersion });
  const next = String(fd.get("next") ?? "/");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/");
}

export async function logout() {
  await clearSession();
  redirect("/login");
}

export async function logoutEverywhere() {
  const u = await requireUser();
  await db.update(users).set({ sessionVersion: sql`${users.sessionVersion} + 1` }).where(eq(users.id, u.id));
  await audit(u.id, "user.logout_all", "user", u.id);
  await clearSession();
  redirect("/login");
}

export async function forgotPassword(_: FormState, fd: FormData): Promise<FormState> {
  if (await limited("forgot", 5)) return { error: "Too many requests. Please wait a few minutes." };
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const u = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (u) {
    const t = await issueToken(u.id, "reset");
    const base = await appUrl();
    await sendEmail(u.email, "Reset your Bloom password", `Hi ${u.name},\n\nReset your password here (valid for 1 hour):\n${base}/reset/${t}\n\nIf you didn’t ask for this, you can ignore this email.`);
  }
  return { ok: "If that email has an account, a reset letter is in that Bloom mailbox. It expires in 1 hour. It is also sent by email when delivery is connected." };
}

async function consume(raw: string, type: "verify" | "reset") {
  const row = await db.query.authTokens.findFirst({
    where: and(eq(authTokens.tokenHash, hash(raw)), eq(authTokens.type, type), isNull(authTokens.usedAt), gt(authTokens.expiresAt, new Date())),
  });
  return row ?? null;
}

export async function resetPassword(_: FormState, fd: FormData): Promise<FormState> {
  const token = String(fd.get("token") ?? "");
  const pw = passwordRule.safeParse(fd.get("password"));
  if (!pw.success) return { error: pw.error.issues[0].message };
  if (fd.get("password") !== fd.get("confirm")) return { error: "Passwords don’t match." };
  const row = await consume(token, "reset");
  if (!row) return { error: "This reset link is invalid or has expired. Request a new one." };
  await db.update(authTokens).set({ usedAt: new Date() }).where(eq(authTokens.id, row.id));
  await db.update(users).set({ passwordHash: await bcrypt.hash(pw.data, 12), sessionVersion: sql`${users.sessionVersion} + 1` }).where(eq(users.id, row.userId));
  await audit(row.userId, "user.password_reset", "user", row.userId);
  await clearSession();
  redirect("/login?reset=1");
}

export async function verifyEmailToken(raw: string) {
  const row = await consume(raw, "verify");
  if (!row) return false;
  await db.update(authTokens).set({ usedAt: new Date() }).where(eq(authTokens.id, row.id));
  await db.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, row.userId));
  return true;
}

export async function resendVerification(_: FormState): Promise<FormState> {
  const u = await requireUser();
  if (u.emailVerifiedAt) return { ok: "Your email is already verified." };
  if (await limited("verify", 3)) return { error: "Please wait a few minutes before requesting another email." };
  const via = await sendVerification(u);
  return via === "resend"
    ? { ok: `Verification email sent to ${u.email}. A copy is also in your Bloom mailbox.` }
    : { ok: "Outside email isn’t connected, so the confirmation letter is waiting in your Bloom mailbox. Open it and use the link." };
}

export async function deleteAccount(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser();
  if (String(fd.get("confirm") ?? "").trim() !== "DELETE") return { error: "Type DELETE to confirm." };
  if (!(await bcrypt.compare(String(fd.get("password") ?? ""), u.passwordHash))) return { error: "Password is incorrect." };
  const held = (await db.execute(sql`
    select (
      (select count(*) from projects where organizer_id = ${u.id}) +
      (select count(*) from events where organizer_id = ${u.id}) +
      (select count(*) from volunteer_opps where organizer_id = ${u.id})
    )::int n
  `)) as unknown as { n: number }[];
  if (Number(held[0]?.n ?? 0) > 0) return { error: "You still organize a project, an event, or a volunteer shift. Hand that off before deleting the account." };
  try {
    await db.execute(sql`delete from contributions where user_id = ${u.id}`);
    await db.execute(sql`update expenses set created_by = null where created_by = ${u.id}`);
    await db.execute(sql`delete from project_updates where author_id = ${u.id}`);
    await db.delete(users).where(eq(users.id, u.id));
  } catch {
    return { error: "This account is still tied to a public record, so it was not deleted." };
  }
  await clearSession();
  redirect("/");
}

export async function changePassword(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser();
  if (!(await bcrypt.compare(String(fd.get("current") ?? ""), u.passwordHash))) return { error: "Your current password is incorrect." };
  const pw = passwordRule.safeParse(fd.get("password"));
  if (!pw.success) return { error: pw.error.issues[0].message };
  const [row] = await db.update(users).set({ passwordHash: await bcrypt.hash(pw.data, 12), sessionVersion: sql`${users.sessionVersion} + 1` }).where(eq(users.id, u.id)).returning();
  await writeSession({ userId: u.id, v: row.sessionVersion });
  await audit(u.id, "user.password_change", "user", u.id);
  return { ok: "Password updated. Other devices have been signed out." };
}

