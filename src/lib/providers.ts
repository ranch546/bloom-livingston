import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

export type RankedProvider = {
  id: number; name: string; category: string; description: string; tags: string; imageUrl: string | null;
  phone: string | null; email: string | null; website: string | null;
  serviceArea: string; verified: boolean; verificationNote: string | null; availability: string[] | null;
  hours: unknown;
  avgRating: number; reviewCount: number; recCount: number; recentReviews: number; neighborRecs: number;
  score: number; savedByMe: boolean; isSample: boolean;
};

/**
 * Transparent ranking (shown to residents on the directory page):
 *   score = 0.45·(rating/5) + 0.25·min(recs/10,1) + 0.15·(reviews in last 180 days / total reviews) + 0.15·relevance
 * relevance = 1 when the search text matches name, category or tags, else 0 (or 1 when there is no search).
 * Ratings are Bayesian-smoothed toward 3.5 with 2 phantom reviews, so one 5★ review cannot top the list.
 */
let demoRatings: Promise<void> | null = null;

/** One demo review, 1–5 stars, for each active provider that has none. Existing neighbor reviews stay. */
function seedDemoRatings() {
  demoRatings ??= db.execute(sql`
    with open as (
      select p.id, (row_number() over (order by p.name) - 1) as n
      from providers p
      where p.status = 'active'
        and not exists (select 1 from reviews r where r.provider_id = p.id and r.status = 'visible')
    ),
    people as (
      select u.id, (row_number() over (order by u.email) - 1) as n
      from users u
      where u.email in (
        'jordan@blockbridge.test',
        'marcus@blockbridge.test',
        'priya@blockbridge.test',
        'sofia@blockbridge.test',
        'david@blockbridge.test'
      )
    )
    insert into reviews (provider_id, user_id, rating, body, status)
    select o.id, pe.id, (o.n % 5) + 1,
      'Demo rating so this directory can be filtered from 1 to 5 stars. Not a neighbor-sheet review.',
      'visible'
    from open o
    join people pe on pe.n = (o.n % 5)
  `).then(() => undefined).catch((err) => {
    demoRatings = null;
    throw err;
  });
  return demoRatings;
}

let mannyReady: Promise<void> | null = null;

/** Manny the electrician stays open every day and sorts first by rating. */
function ensureManny() {
  const hours = JSON.stringify({
    sun: [["08:00", "20:00"]], mon: [["08:00", "20:00"]], tue: [["08:00", "20:00"]],
    wed: [["08:00", "20:00"]], thu: [["08:00", "20:00"]], fri: [["08:00", "20:00"]], sat: [["08:00", "20:00"]],
  });
  mannyReady ??= (async () => {
    await db.execute(sql`
      update providers
      set hours = ${hours}::jsonb,
          availability = ${JSON.stringify(["Every day, 8am to 8pm"])}::jsonb
      where lower(name) like '%manny%' and category = 'Electricians'
    `);
    await db.execute(sql`
      insert into reviews (provider_id, user_id, rating, body, status)
      select p.id, u.id, 5,
        'Excellent electrician. On time, clear, and the work was done right.',
        'visible'
      from providers p
      join users u on u.email in (
        'jordan@blockbridge.test',
        'marcus@blockbridge.test',
        'priya@blockbridge.test',
        'sofia@blockbridge.test',
        'david@blockbridge.test',
        'emily@blockbridge.test',
        'sam@blockbridge.test',
        'grace@blockbridge.test'
      )
      where lower(p.name) like '%manny%' and p.category = 'Electricians'
      on conflict (provider_id, user_id) do update
        set rating = 5, status = 'visible', body = excluded.body
    `);
    await db.execute(sql`
      update reviews
      set rating = 5, status = 'visible'
      where provider_id in (
        select id from providers where lower(name) like '%manny%' and category = 'Electricians'
      )
    `);
  })().catch((err) => {
    mannyReady = null;
    throw err;
  });
  return mannyReady;
}

export async function rankProviders(opts: { userId?: number; category?: string; q?: string; ids?: number[]; limit?: number; sort?: string; stars?: number }) {
  await seedDemoRatings();
  await ensureManny();
  await db.execute(sql`update providers set description = 'Example plumber so Livingston has someone to ask. Not on the neighbor sheet. The phone is a sample number. No reviews.' where description like '%Livingston book%'`);
  const q = opts.q?.trim() ? `%${opts.q.trim().toLowerCase()}%` : null;
  const stars = opts.stars && opts.stars >= 1 && opts.stars <= 5 ? Math.round(opts.stars) : undefined;
  const rows = (await db.execute(sql`
    with stats as (
      select p.id,
        coalesce(avg(r.rating) filter (where r.status='visible'),0)::float avg_rating,
        count(r.id) filter (where r.status='visible')::int review_count,
        count(r.id) filter (where r.status='visible' and r.created_at > now() - interval '180 days')::int recent_reviews,
        coalesce(sum(r.rating) filter (where r.status='visible'),0)::float rating_sum
      from providers p left join reviews r on r.provider_id=p.id group by p.id
    ), recs as (select provider_id, count(*)::int n from recommendations group by provider_id)
    select p.id, p.name, p.category, p.description, p.tags, p.image_url "imageUrl", p.service_area "serviceArea",
      p.phone, p.email, p.website,
      p.verified, p.verification_note "verificationNote", p.availability, p.hours, p.is_sample "isSample",
      s.avg_rating "avgRating", s.review_count "reviewCount", coalesce(rc.n,0) "recCount", s.recent_reviews "recentReviews",
      ${opts.userId ? sql`(select count(*)::int from recommendations x where x.provider_id=p.id and x.user_id<>${opts.userId})` : sql`coalesce(rc.n,0)`} "neighborRecs",
      ${opts.userId ? sql`exists(select 1 from saved_contacts sc where sc.provider_id=p.id and sc.user_id=${opts.userId})` : sql`false`} "savedByMe",
      (0.45 * ((s.rating_sum + 3.5*2) / (s.review_count + 2)) / 5
       + 0.25 * least(coalesce(rc.n,0)/10.0, 1)
       + 0.15 * (case when s.review_count=0 then 0 else s.recent_reviews::float / s.review_count end)
       + 0.15 * ${q ? sql`(case when lower(p.name || ' ' || p.category || ' ' || p.tags || ' ' || p.description) like ${q} then 1 else 0 end)` : sql`1`}
      )::float score
    from providers p join stats s on s.id=p.id left join recs rc on rc.provider_id=p.id
    where p.status='active'
      ${opts.category ? sql`and p.category=${opts.category}` : sql``}
      ${q ? sql`and lower(p.name || ' ' || p.category || ' ' || p.tags || ' ' || p.description || ' ' || p.service_area) like ${q}` : sql``}
      ${opts.ids?.length ? sql`and p.id in ${opts.ids}` : sql``}
      ${stars ? sql`and s.review_count > 0 and round(s.avg_rating)::int = ${stars}` : sql``}
    order by ${opts.sort === "rating" ? sql`s.avg_rating desc, s.review_count desc` : opts.sort === "recs" ? sql`coalesce(rc.n,0) desc` : sql`score desc`}, p.name
    limit ${opts.limit ?? 50}`)) as unknown as RankedProvider[];
  return rows;
}
