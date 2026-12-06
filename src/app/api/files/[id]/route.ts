import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

export async function GET(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response("Not found", { status: 404 });
  const f = await db.query.files.findFirst({ where: eq(schema.files.id, id) });
  if (!f) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(f.data), {
    headers: { "Content-Type": f.mime, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff",
      ...(f.mime === "application/pdf" ? {} : { "Content-Disposition": "inline" }) },
  });
}
