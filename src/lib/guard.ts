import "server-only";
import { requireUser, type CurrentUser } from "./auth";

export class UserError extends Error {}
/** For actions that write community content: must be signed in and email-verified. */
export async function requireVerified(): Promise<CurrentUser> {
  const u = await requireUser();
  if (!u.emailVerifiedAt) throw new UserError("Please verify your email first (Profile → Settings).");
  return u;
}
export function errMsg(e: unknown) {
  if (e instanceof UserError) return e.message;
  if (e instanceof Error && /must be 6 MB|Please upload/.test(e.message)) return e.message;
  if (e && typeof e === "object" && "digest" in e && String((e as { digest: string }).digest).startsWith("NEXT_REDIRECT")) throw e;
  console.error(e);
  return "Something went wrong. Please try again.";
}
