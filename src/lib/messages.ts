import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
const cm = schema.conversationMembers;

export type Msg = {
  id: number; body: string; createdAt: string; senderId: number; senderName: string; senderAvatar: string | null;
  attachmentUrl: string | null; attachmentName: string | null; sharedType: string | null; sharedId: number | null;
  share: { title: string; subtitle: string; href: string; imageUrl: string | null } | null; readByAll: boolean;
};

export async function loadMessages(convId: number, userId: number, afterId = 0) {
  const rows = (await db.execute(sql`
    select m.id, m.body, m.created_at "createdAt", m.sender_id "senderId", u.name "senderName", u.avatar_url "senderAvatar",
      m.attachment_url "attachmentUrl", m.attachment_name "attachmentName", m.shared_type "sharedType", m.shared_id "sharedId",
      not exists(select 1 from conversation_members cm where cm.conversation_id=m.conversation_id and cm.user_id<>m.sender_id and (cm.last_read_at is null or cm.last_read_at < m.created_at)) "readByAll",
      case m.shared_type
        when 'provider' then (select json_build_object('title', p.name, 'subtitle', p.category || ' · ' || p.service_area, 'href', '/helper/providers/' || p.id, 'imageUrl', p.image_url) from providers p where p.id=m.shared_id)
        when 'post' then (select json_build_object('title', left(p.body, 90), 'subtitle', 'Community post', 'href', '/community/post/' || p.id, 'imageUrl', p.image_url) from posts p where p.id=m.shared_id and p.status='visible')
        when 'event' then (select json_build_object('title', e.title, 'subtitle', 'Event · ' || to_char(e.starts_at, 'Mon DD'), 'href', '/community/events/' || e.id, 'imageUrl', e.image_url) from events e where e.id=m.shared_id)
        when 'project' then (select json_build_object('title', p.title, 'subtitle', 'Community project', 'href', '/projects/' || p.id, 'imageUrl', p.image_url) from projects p where p.id=m.shared_id)
      end share
    from messages m join users u on u.id=m.sender_id
    where m.conversation_id=${convId} and m.id>${afterId}
      and m.sender_id not in (select blocked_id from blocks where blocker_id=${userId})
    order by m.id limit 500`)) as unknown as Msg[];
  return rows;
}

export async function conversationList(userId: number) {
  return (await db.execute(sql`
    select c.id, c.type, c.title, c.last_message_at "lastMessageAt",
      (select string_agg(u.name, ', ') from conversation_members m join users u on u.id=m.user_id where m.conversation_id=c.id and m.user_id<>${userId}) "otherNames",
      (select u.avatar_url from conversation_members m join users u on u.id=m.user_id where m.conversation_id=c.id and m.user_id<>${userId} limit 1) "otherAvatar",
      (select case when m.body<>'' then m.body when m.shared_type is not null then 'Shared a ' || m.shared_type else 'Sent an attachment' end from messages m where m.conversation_id=c.id order by m.id desc limit 1) "lastBody",
      (select count(*)::int from messages m where m.conversation_id=c.id and m.sender_id<>${userId} and (me.last_read_at is null or m.created_at>me.last_read_at)
         and m.sender_id not in (select blocked_id from blocks where blocker_id=${userId})) unread
    from conversations c join conversation_members me on me.conversation_id=c.id and me.user_id=${userId}
    order by c.last_message_at desc`)) as unknown as { id: number; type: string; title: string | null; lastMessageAt: Date; otherNames: string | null; otherAvatar: string | null; lastBody: string | null; unread: number }[];
}

export async function isMember(convId: number, userId: number) {
  return !!(await db.query.conversationMembers.findFirst({ where: and(eq(cm.conversationId, convId), eq(cm.userId, userId)) }));
}
