import { asc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { aiEnabled } from "@/lib/ai";
import { rankProviders } from "@/lib/providers";
import { withOpenSlots } from "@/lib/calendar";
import { PageHeader } from "@/components/ui";
import { HelperChat } from "@/components/helper-chat";

export const metadata = { title: "AskIris" };
export default async function Page() {
  const me = await requireUser();
  const history = await db.select().from(schema.aiMessages).where(eq(schema.aiMessages.userId, me.id)).orderBy(asc(schema.aiMessages.id));
  const ids = [...new Set(history.flatMap((h) => h.providerIds ?? []))];
  const providers = ids.length ? await withOpenSlots(await rankProviders({ userId: me.id, ids, limit: 100 })) : [];
  const reviewRows = ids.length
    ? (await db.execute(sql`select r.provider_id "providerId", r.rating, r.body, u.name author from reviews r join users u on u.id = r.user_id where r.status = 'visible' and r.provider_id in ${ids} order by r.created_at desc`)) as unknown as { providerId: number; rating: number; body: string; author: string }[]
    : [];
  const withReviews = providers.map((p) => ({ ...p, reviews: reviewRows.filter((r) => Number(r.providerId) === p.id).slice(0, 3) }));
  return (
    <div>
      <PageHeader title="AskIris" subtitle="Your local guide. Answers come only from people listed in the Livingston directory." />
      <HelperChat enabled={aiEnabled()} initial={history.map((h) => ({ id: h.id, role: h.role, text: h.content, providerIds: h.providerIds ?? [] }))} providers={withReviews} firstName={me.name.split(" ")[0]} canManage />
    </div>
  );
}
