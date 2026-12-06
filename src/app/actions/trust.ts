"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, readyDb, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { audit, notifyMany } from "@/lib/services";
import type { FormState } from "@/components/action-form";

/** Records a browser-only match. Stores no image and no OCR text. This is not authenticated proof. */
export async function savePreliminaryCheck(demo: boolean): Promise<FormState> {
  await readyDb();
  const u = await requireUser();
  if (!u.blockNumber || u.zip !== "07039") return { error: "Your account needs a Livingston ZIP and a block number before this check can be recorded." };
  if (u.residencyStatus === "resident") return { ok: "A person has already confirmed this account." };
  await db.update(schema.users).set({ residencyStatus: "preliminary" }).where(eq(schema.users.id, u.id));
  await audit(u.id, "residency.preliminary", "user", u.id, demo ? "Browser demo match. No document stored. Not authenticated proof." : "Browser crop match. No document stored. Not authenticated proof.");
  revalidatePath("/verify");
  revalidatePath("/profile");
  return { ok: "Preliminary check saved on this device’s result only. No image was uploaded. A person still has to confirm residency for anything that truly requires it." };
}

export async function appealDecision(_: FormState, fd: FormData): Promise<FormState> {
  const u = await requireUser();
  const note = String(fd.get("note") ?? "").trim().slice(0, 800);
  if (note.length < 10) return { error: "Tell us, in a sentence, what you’d like a person to reconsider." };
  await audit(u.id, "moderation.appeal", "user", u.id, note);
  const admins = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.role, "admin"));
  await notifyMany(admins.map((a) => a.id), "admin", `${u.name} appealed a moderation decision`, note.slice(0, 140), "/admin/moderation");
  return { ok: "Appeal sent. A person will read it. Iris does not decide appeals." };
}
