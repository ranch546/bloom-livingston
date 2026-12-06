import { notFound } from "next/navigation";
import Link from "next/link";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireUser } from "@/lib/auth";
import { loadMessages, conversationList } from "@/lib/messages";
import { markConversationRead, leaveConversation } from "@/app/actions/messages";
import { isMember } from "@/lib/messages";
import { blockUser } from "@/app/actions/community";
import { ChatThread } from "@/components/chat-thread";
import { ConversationList } from "@/components/conversation-list";
import { ReportButton } from "@/components/report-button";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUser();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || !(await isMember(id, me.id))) notFound();
  const [conv] = (await db.execute(sql`select c.id, c.type, c.title, c.project_id "projectId", c.event_id "eventId" from conversations c where c.id=${id}`)) as unknown as { id: number; type: string; title: string | null; projectId: number | null; eventId: number | null }[];
  const members = (await db.execute(sql`select u.id, u.name from conversation_members m join users u on u.id=m.user_id where m.conversation_id=${id} and u.id<>${me.id}`)) as unknown as { id: number; name: string }[];
  const [msgs, convs] = await Promise.all([loadMessages(id, me.id), conversationList(me.id)]);
  await markConversationRead(id);
  const other = conv.type === "direct" ? members[0] : null;
  const title = conv.title ?? members.map((m) => m.name).join(", ");
  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className="hidden lg:block"><ConversationList convs={convs} activeId={id} /></div>
      <div className="card flex h-[calc(100dvh-9rem)] flex-col overflow-hidden md:h-[calc(100dvh-8rem)]">
        <header className="flex items-center gap-2 border-b border-black/5 px-4 py-3">
          <Link href="/messages" className="btn-ghost !p-2 lg:hidden" aria-label="Back">←</Link>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{other ? <Link href={`/residents/${other.id}`} className="hover:underline">{title}</Link> : title}</p>
            <p className="muted truncate text-xs">
              {conv.type === "project" && conv.projectId ? <Link className="link" href={`/projects/${conv.projectId}`}>Project discussion</Link>
                : conv.type === "event" && conv.eventId ? <Link className="link" href={`/community/events/${conv.eventId}`}>Event discussion</Link>
                : conv.type === "group" ? `${members.length + 1} people` : "Private conversation"}
            </p>
          </div>
          <details className="relative">
            <summary className="btn-ghost list-none !px-3 text-sm">Options</summary>
            <div className="absolute right-0 z-10 mt-1 w-52 rounded-xl border border-black/5 bg-white py-1 text-sm shadow-lg">
              {other && <form action={blockUser.bind(null, other.id)}><button className="w-full px-3 py-2 text-left hover:bg-mist">Block {other.name.split(" ")[0]}</button></form>}
              {other && <ReportButton type="user" id={other.id} className="w-full px-3 py-2 text-left hover:bg-mist" label={`Report ${other.name.split(" ")[0]}`} />}
              <form action={leaveConversation.bind(null, id)}><button className="w-full px-3 py-2 text-left text-red-600 hover:bg-mist">Leave conversation</button></form>
            </div>
          </details>
        </header>
        <ChatThread conversationId={id} meId={me.id} initial={msgs} isGroup={conv.type !== "direct"} />
      </div>
    </div>
  );
}
