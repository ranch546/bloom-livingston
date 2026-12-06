import { getUser } from "@/lib/auth";
import { unreadCounts } from "@/lib/services";
import { sendDueReminders } from "@/lib/reminders";

export async function GET() {
  const u = await getUser();
  if (!u) return Response.json({ error: "unauthorized" }, { status: 401 });
  await sendDueReminders().catch(() => {});
  return Response.json(await unreadCounts(u.id));
}
