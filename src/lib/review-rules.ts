import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";

/** A person who lists a service cannot rate another listing in that same category, or their own listing. */
export async function reviewBlock(userId: number, provider: { category: string; addedBy: number | null }) {
  if (provider.addedBy === userId) return "That’s your own listing, so a rating wasn’t posted.";
  const mine = await db.select({ category: schema.providers.category }).from(schema.providers)
    .where(and(eq(schema.providers.addedBy, userId), eq(schema.providers.status, "active")));
  if (mine.some((row) => row.category === provider.category)) {
    return `You list a service in ${provider.category}, so you can’t rate another provider in ${provider.category}.`;
  }
  return null;
}
