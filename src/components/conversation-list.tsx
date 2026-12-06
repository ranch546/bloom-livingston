import Link from "next/link";
import { Users, HandCoins, CalendarDays } from "lucide-react";
import { Avatar, Empty } from "./ui";
import { timeAgo } from "@/lib/format";
import type { conversationList } from "@/lib/messages";

export function ConversationList({ convs, activeId }: { convs: Awaited<ReturnType<typeof conversationList>>; activeId?: number }) {
  if (!convs.length) return <Empty title="No conversations yet">Start one from a neighbor’s profile or with “New message”.</Empty>;
  return (
    <div className="card divide-y divide-black/5 overflow-hidden">
      {convs.map((c) => {
        const name = c.title ?? c.otherNames ?? "Just you";
        const Icon = c.type === "project" ? HandCoins : c.type === "event" ? CalendarDays : c.type === "group" ? Users : null;
        return (
          <Link key={c.id} href={`/messages/${c.id}`} className={`flex items-center gap-3 p-4 hover:bg-mist ${activeId === c.id ? "bg-forest-light" : ""}`}>
            {Icon ? <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-forest-light text-forest"><Icon size={20} /></span> : <Avatar name={name} src={c.otherAvatar} size={44} />}
            <div className="min-w-0 flex-1">
              <div className="flex justify-between gap-2">
                <p className={`truncate ${c.unread ? "font-semibold" : "font-medium"}`}>{name}</p>
                <span className="muted shrink-0 text-xs">{timeAgo(c.lastMessageAt)}</span>
              </div>
              <p className={`truncate text-sm ${c.unread ? "text-charcoal" : "muted"}`}>{c.type !== "direct" && <span className="capitalize">{c.type} · </span>}{c.lastBody ?? "No messages yet"}</p>
            </div>
            {c.unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-forest px-1.5 text-xs font-semibold text-white">{c.unread}</span>}
          </Link>
        );
      })}
    </div>
  );
}
