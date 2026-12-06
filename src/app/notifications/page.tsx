import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Bell, MessageCircle, Heart, HandCoins, CalendarDays, Megaphone, BarChart3, Award, Shield, Clock } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { PageHeader, Empty } from "@/components/ui";
import { markRead, clearNotifications, clearNotificationsByAge } from "@/app/actions/profile";
import { timeAgo } from "@/lib/format";
import { NotifRefresher } from "@/components/notif-refresher";

const icons: Record<string, typeof Bell> = { comment: MessageCircle, reply: MessageCircle, message: MessageCircle, like: Heart, funding: HandCoins, milestone: HandCoins, event: CalendarDays, rsvp: CalendarDays, volunteer: CalendarDays, announcement: Megaphone, poll: BarChart3, achievement: Award, admin: Shield, appointment: Clock };

export const metadata = { title: "Notifications" };
export default async function Page({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const me = await requireUser();
  const sp = await searchParams;
  let rows = await db.select().from(schema.notifications).where(eq(schema.notifications.userId, me.id)).orderBy(desc(schema.notifications.createdAt)).limit(200);
  if (sp.filter === "unread") rows = rows.filter((r) => !r.readAt);
  return (
    <div className="mx-auto max-w-2xl">
      <NotifRefresher />
      <PageHeader title="Notifications">
        <form action={markRead.bind(null, "all")}><button className="btn-secondary">Mark all read</button></form>
        <form action={clearNotifications.bind(null, true)}><button className="btn-ghost">Clear read</button></form>
        <Link href="/profile/settings#notifications" className="btn-ghost">Notification settings</Link>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold">Delete by time</span>
        <form action={clearNotificationsByAge.bind(null, "day")}><button className="btn-secondary !min-h-10 !px-4 !py-2 text-sm">Older than a day</button></form>
        <form action={clearNotificationsByAge.bind(null, "week")}><button className="btn-secondary !min-h-10 !px-4 !py-2 text-sm">Older than a week</button></form>
        <form action={clearNotificationsByAge.bind(null, "month")}><button className="btn-secondary !min-h-10 !px-4 !py-2 text-sm">Older than a month</button></form>
      </div>
      <div className="mb-4 flex gap-2">
        <Link href="/notifications" className={`chip !px-3 !py-1.5 !text-sm ${sp.filter !== "unread" ? "bg-forest text-white" : "border border-black/10 bg-white"}`}>All</Link>
        <Link href="/notifications?filter=unread" className={`chip !px-3 !py-1.5 !text-sm ${sp.filter === "unread" ? "bg-forest text-white" : "border border-black/10 bg-white"}`}>Unread</Link>
      </div>
      {rows.length ? (
        <div className="card divide-y divide-black/5 overflow-hidden">
          {rows.map((n) => {
            const Icon = icons[n.type] ?? Bell;
            return (
              <div key={n.id} className={`flex gap-3 p-4 ${n.readAt ? "" : "bg-forest-light/50"}`}>
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${n.readAt ? "bg-mist text-charcoal/50" : "bg-forest text-white"}`}><Icon size={16} /></span>
                <Link href={n.link ?? "#"} className="min-w-0 flex-1">
                  <p className={n.readAt ? "" : "font-semibold"}>{n.title}</p>
                  {n.body && <p className="muted line-clamp-2 text-sm">{n.body}</p>}
                  <p className="muted text-xs">{timeAgo(n.createdAt)}</p>
                </Link>
                {!n.readAt && <form action={markRead.bind(null, [n.id])}><button className="text-xs text-forest hover:underline">Mark read</button></form>}
              </div>
            );
          })}
        </div>
      ) : <Empty title="You’re all caught up" />}
    </div>
  );
}
