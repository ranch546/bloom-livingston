import { desc, eq } from "drizzle-orm";
import { getUser } from "@/lib/auth";
import { db, schema } from "@/db";

export async function GET() {
  const u = await getUser();
  if (!u) return Response.json({ error: "unauthorized" }, { status: 401 });
  const rows = await db.select().from(schema.notifications).where(eq(schema.notifications.userId, u.id)).orderBy(desc(schema.notifications.createdAt)).limit(8);
  return Response.json(rows.map((n) => ({
    id: n.id,
    title: n.title,
    body: n.body,
    link: n.link,
    read: !!n.readAt,
    createdAt: n.createdAt,
  })));
}
