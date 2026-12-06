import "server-only";
import { cookies } from "next/headers";
import { sealData, unsealData } from "iron-session";

const COOKIE = "bb_session";
const TTL = 60 * 60 * 24 * 14;
function password() {
  const p = process.env.SESSION_PASSWORD;
  if (!p || p.length < 32) throw new Error("SESSION_PASSWORD must be set (32+ chars)");
  return p;
}
export type SessionData = { userId?: number; v?: number };

export async function readSession(): Promise<SessionData> {
  const c = (await cookies()).get(COOKIE)?.value;
  if (!c) return {};
  try { return await unsealData<SessionData>(c, { password: password(), ttl: TTL }); } catch { return {}; }
}
export async function writeSession(data: SessionData) {
  const sealed = await sealData(data, { password: password(), ttl: TTL });
  (await cookies()).set(COOKIE, sealed, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: TTL,
  });
}
export async function clearSession() {
  (await cookies()).delete(COOKIE);
}
