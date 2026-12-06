import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

export type ProjectCard = {
  id: number; title: string; summary: string; category: string; location: string; imageUrl: string | null;
  goalCents: number; raisedCents: number; nonLiveCents: number; backers: number; status: string; estCompletion: Date | null; createdAt: Date; spentCents: number;
};

export async function projectCards(opts: { status?: string[]; category?: string; sort?: string; ids?: number[]; organizerId?: number; limit?: number } = {}) {
  const statuses = opts.status ?? ["upcoming", "ongoing", "completed"];
  return (await db.execute(sql`
    select p.id, p.title, p.summary, p.category, p.location, p.image_url "imageUrl", p.goal_cents "goalCents", p.status,
      p.est_completion "estCompletion", p.created_at "createdAt",
      coalesce((select sum(amount_cents) from contributions c where c.project_id=p.id and c.status='confirmed'),0)::int "raisedCents",
      coalesce((select sum(amount_cents) from contributions c where c.project_id=p.id and c.status='confirmed' and c.mode<>'live'),0)::int "nonLiveCents",
      (select count(distinct user_id) from contributions c where c.project_id=p.id and c.status='confirmed')::int backers,
      coalesce((select sum(amount_cents) from expenses e where e.project_id=p.id),0)::int "spentCents"
    from projects p
    where p.status in ${statuses}
      ${opts.category ? sql`and p.category=${opts.category}` : sql``}
      ${opts.ids?.length ? sql`and p.id in ${opts.ids}` : sql``}
      ${opts.organizerId ? sql`and p.organizer_id=${opts.organizerId}` : sql``}
    order by ${opts.sort === "newest" ? sql`p.created_at desc`
      : opts.sort === "progress" ? sql`(coalesce((select sum(amount_cents) from contributions c where c.project_id=p.id and c.status='confirmed'),0)::float / nullif(p.goal_cents,0)) desc`
      : sql`(select count(distinct user_id) from contributions c where c.project_id=p.id and c.status='confirmed') desc`}
    limit ${opts.limit ?? 100}`)) as unknown as ProjectCard[];
}

export async function fundTotals() {
  const [r] = (await db.execute(sql`
    select coalesce(sum(c.amount_cents),0)::int raised,
      coalesce(sum(c.amount_cents) filter (where c.mode='live'),0)::int live,
      (select coalesce(sum(goal_cents),0)::int from projects where status in ('upcoming','ongoing')) goal_open,
      (select coalesce(sum(amount_cents),0)::int from contributions c2 join projects p2 on p2.id=c2.project_id where c2.status='confirmed' and p2.status in ('upcoming','ongoing')) raised_open,
      (select coalesce(sum(amount_cents),0)::int from expenses) spent,
      (select count(*)::int from projects where status='completed') completed,
      (select count(distinct user_id)::int from contributions where status='confirmed') backers
    from contributions c where c.status='confirmed'`)) as unknown as { raised: number; live: number; goal_open: number; raised_open: number; spent: number; completed: number; backers: number }[];
  return r;
}

export type FeedPost = {
  id: number; body: string; category: string; imageUrl: string | null; isAnnouncement: boolean; announcementType: string | null; pinned: boolean;
  createdAt: Date; authorId: number; authorName: string; authorAvatar: string | null; authorRole: string;
  likes: number; comments: number; likedByMe: boolean; savedByMe: boolean; sharedPostId: number | null;
};
export async function feedPosts(userId: number, opts: { sort?: string; category?: string; announcements?: boolean; excludeAnnouncements?: boolean; ids?: number[]; authorId?: number; savedBy?: number; limit?: number; offset?: number } = {}) {
  return (await db.execute(sql`
    select p.id, p.body, p.category, p.image_url "imageUrl", p.is_announcement "isAnnouncement", p.announcement_type "announcementType", p.pinned,
      p.created_at "createdAt", p.shared_post_id "sharedPostId", u.id "authorId", u.name "authorName", u.avatar_url "authorAvatar", u.role "authorRole",
      (select count(*)::int from post_likes l where l.post_id=p.id) likes,
      (select count(*)::int from comments c where c.post_id=p.id and c.status='visible') comments,
      exists(select 1 from post_likes l where l.post_id=p.id and l.user_id=${userId}) "likedByMe",
      exists(select 1 from saved_posts sp where sp.post_id=p.id and sp.user_id=${userId}) "savedByMe"
    from posts p join users u on u.id=p.author_id
    where p.status='visible' and u.status='active'
      and p.author_id not in (select blocked_id from blocks where blocker_id=${userId})
      ${opts.category ? sql`and p.category=${opts.category}` : sql``}
      ${opts.announcements ? sql`and p.is_announcement` : opts.excludeAnnouncements ? sql`and not p.is_announcement` : sql``}
      ${opts.ids?.length ? sql`and p.id in ${opts.ids}` : sql``}
      ${opts.authorId ? sql`and p.author_id=${opts.authorId}` : sql``}
      ${opts.savedBy ? sql`and exists(select 1 from saved_posts sp2 where sp2.post_id=p.id and sp2.user_id=${opts.savedBy})` : sql``}
    order by ${opts.sort === "liked" ? sql`(select count(*) from post_likes l where l.post_id=p.id) desc, p.created_at desc`
      : opts.sort === "trending" ? sql`((select count(*) from post_likes l where l.post_id=p.id) + 2*(select count(*) from comments c where c.post_id=p.id and c.status='visible') + 1) / power(extract(epoch from (now()-p.created_at))/3600 + 2, 1.5) desc`
      : opts.sort === "pinned" ? sql`p.pinned desc, p.created_at desc`
      : sql`p.created_at desc`}
    limit ${opts.limit ?? 30} offset ${opts.offset ?? 0}`)) as unknown as FeedPost[];
}

export async function upcomingEvents(userId: number, limit = 20, includePending = false) {
  return (await db.execute(sql`
    select e.*, e.image_url "imageUrl", e.starts_at "startsAt", e.ends_at "endsAt", e.organizer_id "organizerId", u.name "organizerName",
      (select count(*)::int from rsvps r where r.event_id=e.id) "rsvpCount",
      exists(select 1 from rsvps r where r.event_id=e.id and r.user_id=${userId}) "going"
    from events e join users u on u.id=e.organizer_id
    where e.starts_at > now() - interval '6 hours' and (e.status='approved' ${includePending ? sql`or e.organizer_id=${userId}` : sql``})
    order by e.starts_at limit ${limit}`)) as unknown as {
      id: number; title: string; description: string; type: string; imageUrl: string | null; startsAt: Date; endsAt: Date | null; location: string;
      organizerId: number; organizerName: string; capacity: number | null; status: string; rsvpCount: number; going: boolean }[];
}

export async function volunteerList(userId: number, limit = 20) {
  return (await db.execute(sql`
    select v.id, v.title, v.description, v.requirements, v.image_url "imageUrl", v.starts_at "startsAt", v.hours, v.location, v.spots, v.project_id "projectId",
      u.name "organizerName", v.organizer_id "organizerId",
      (select count(*)::int from volunteer_signups s where s.opp_id=v.id and s.status<>'cancelled') "signedUp",
      (select s.status from volunteer_signups s where s.opp_id=v.id and s.user_id=${userId}) "myStatus"
    from volunteer_opps v join users u on u.id=v.organizer_id
    where v.starts_at > now() - interval '1 day' order by v.starts_at limit ${limit}`)) as unknown as {
      id: number; title: string; description: string; requirements: string | null; imageUrl: string | null; startsAt: Date; hours: number; location: string; spots: number;
      projectId: number | null; organizerName: string; organizerId: number; signedUp: number; myStatus: string | null }[];
}
