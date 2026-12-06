import { asc, eq, sql } from "drizzle-orm";
import Anthropic from "@anthropic-ai/sdk";
import { db, schema } from "@/db";
import { getUser } from "@/lib/auth";
import { aiEnabled, runHelper, fallbackHelper, type HelperTurn } from "@/lib/ai";
import { rankProviders } from "@/lib/providers";
import { withOpenSlots } from "@/lib/calendar";

const recent = new Map<number, number[]>();

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: "Please log in." }, { status: 401 });
  const { message } = await req.json().catch(() => ({ message: "" }));
  const text = String(message ?? "").trim().slice(0, 2000);
  if (!text) return Response.json({ error: "Type a question." }, { status: 400 });
  const now = Date.now(); const hits = (recent.get(user.id) ?? []).filter((t) => now - t < 60_000);
  if (hits.length >= 10) return Response.json({ error: "You’re sending messages quickly. Please wait a minute." }, { status: 429 });
  recent.set(user.id, [...hits, now]);

  await db.insert(schema.aiMessages).values({ userId: user.id, role: "user", content: text });
  const history = await db.select().from(schema.aiMessages).where(eq(schema.aiMessages.userId, user.id)).orderBy(asc(schema.aiMessages.id));
  let result: HelperTurn;
  try {
    result = aiEnabled() ? await runHelper(user, history.map((h) => ({ role: h.role, content: h.content }))) : await fallbackHelper(user, text);
  } catch (e) {
    console.error("AI helper error", e);
    const msg = e instanceof Anthropic.RateLimitError ? "The AI helper is busy right now. Please try again in a minute."
      : e instanceof Anthropic.AuthenticationError ? "The AI helper’s API key isn’t valid. An admin needs to update it."
      : e instanceof Anthropic.APIConnectionError ? "Couldn’t reach the AI service. Please try again."
      : "Something went wrong with the AI helper. Please try again.";
    return Response.json({ error: msg }, { status: 502 });
  }
  const [saved] = await db.insert(schema.aiMessages).values({ userId: user.id, role: "assistant", content: result.text, providerIds: result.providerIds }).returning();
  const providers = result.providerIds.length ? await withOpenSlots(await rankProviders({ userId: user.id, ids: result.providerIds, sort: "rating", limit: 8 })) : [];
  const ids = providers.map((p) => p.id);
  const reviewRows = ids.length
    ? (await db.execute(sql`select r.provider_id "providerId", r.rating, r.body, u.name author from reviews r join users u on u.id = r.user_id where r.status = 'visible' and r.provider_id in ${ids} order by r.created_at desc`)) as unknown as { providerId: number; rating: number; body: string; author: string }[]
    : [];
  const withReviews = providers.map((p) => ({
    ...p,
    reviews: reviewRows.filter((r) => Number(r.providerId) === p.id).slice(0, 3),
  }));
  return Response.json({ id: saved.id, text: result.text, providers: withReviews, intent: result.intent ?? "find", draft: result.draft ?? null, aiEnabled: aiEnabled() });
}

export async function DELETE() {
  const user = await getUser();
  if (!user) return Response.json({ error: "Please log in." }, { status: 401 });
  await db.delete(schema.aiMessages).where(eq(schema.aiMessages.userId, user.id));
  return Response.json({ ok: true });
}
