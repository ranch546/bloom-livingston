import { and, eq, ne, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { ActionForm, Submit } from "@/components/action-form";
import { startConversation } from "@/app/actions/messages";
import { RecipientPicker } from "@/components/recipient-picker";

export const metadata = { title: "New message" };
export default async function Page({ searchParams }: { searchParams: Promise<{ to?: string; shareType?: string; shareId?: string }> }) {
  const me = await requireUser();
  const sp = await searchParams;
  const people = await db.select({ id: schema.users.id, name: schema.users.name, avatarUrl: schema.users.avatarUrl, loc: schema.users.generalLocation })
    .from(schema.users).where(and(ne(schema.users.id, me.id), eq(schema.users.status, "active"), sql`${schema.users.privacy}->>'whoCanMessage' <> 'nobody'`)).orderBy(schema.users.name);
  const shareType = ["provider", "post", "event", "project"].includes(sp.shareType ?? "") ? sp.shareType : undefined;
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="New message" subtitle={shareType ? `Share this ${shareType} with neighbors.` : "Pick one neighbor for a private chat, or several for a group."} />
      <ActionForm action={startConversation} className="card space-y-4 p-5">
        {shareType && <><input type="hidden" name="shareType" value={shareType} /><input type="hidden" name="shareId" value={sp.shareId} /></>}
        <RecipientPicker people={people} initial={sp.to ? [Number(sp.to)] : []} />
        <div><label className="label" htmlFor="title">Group name (for groups)</label><input id="title" name="title" className="input" maxLength={80} placeholder="e.g. Elm Street parents" /></div>
        <div><label className="label" htmlFor="body">Message</label><textarea id="body" name="body" className="input" rows={3} maxLength={4000} placeholder="Say hello 👋" /></div>
        <Submit className="btn-primary w-full">Send</Submit>
      </ActionForm>
    </div>
  );
}
