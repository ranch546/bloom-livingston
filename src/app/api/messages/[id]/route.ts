import { NextRequest } from "next/server";
import { getUser } from "@/lib/auth";
import { markConversationRead } from "@/app/actions/messages";
import { isMember, loadMessages } from "@/lib/messages";

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const u = await getUser();
  if (!u) return Response.json({ error: "unauthorized" }, { status: 401 });
  const id = Number((await ctx.params).id);
  if (!(await isMember(id, u.id))) return Response.json({ error: "forbidden" }, { status: 403 });
  const after = Number(req.nextUrl.searchParams.get("after") ?? 0);
  const msgs = await loadMessages(id, u.id, after);
  if (msgs.length) await markConversationRead(id);
  return Response.json(msgs);
}
