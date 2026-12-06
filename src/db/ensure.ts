import type { PGlite } from "@electric-sql/pglite";
import { SHEET, SHEET_NOTE } from "@/lib/directory";

const DDL = `
alter table users add column if not exists street text;
alter table users add column if not exists zip text;
alter table users add column if not exists block_number text;
alter table users add column if not exists residency_status text not null default 'guest';
alter table providers add column if not exists hours jsonb;
create table if not exists provider_messages (
  id serial primary key,
  provider_id integer not null references providers(id) on delete cascade,
  appointment_id integer,
  body text not null,
  created_at timestamptz not null default now()
);
`;

/** Adds Livingston columns and loads the neighbor service sheet. Safe to run more than once. */
const BACKFILL = [
  `update users set name = 'Code Crusaders' where email = 'admin@blockbridge.test' and name is distinct from 'Code Crusaders'`,
  `update users set neighborhood = 'Livingston' where neighborhood = 'Maple Grove'`,
  `update users set zip = '07039' where is_sample = true and zip is null`,
  `update users set residency_status = 'resident' where is_sample = true and residency_status = 'guest'`,
  `update users set block_number = ((id % 12) + 1)::text where is_sample = true and block_number is null`,
  `update users set general_location = null where is_sample = true`,
  `update users set bio = replace(replace(replace(bio, 'Maple Grove', 'Livingston'), 'BlockBridge', 'Bloom'), 'Living Block', 'Bloom') where bio is not null and (bio like '%Maple Grove%' or bio like '%BlockBridge%' or bio like '%Living Block%')`,
  `update posts set body = replace(replace(replace(body, 'Maple Grove', 'Livingston'), 'BlockBridge', 'Bloom'), 'Living Block', 'Bloom') where body like '%Maple Grove%' or body like '%BlockBridge%' or body like '%Living Block%'`,
  `update notifications set title = replace(replace(title, 'BlockBridge', 'Bloom'), 'Living Block', 'Bloom'), body = replace(replace(body, 'BlockBridge', 'Bloom'), 'Living Block', 'Bloom') where title like '%BlockBridge%' or body like '%BlockBridge%' or title like '%Living Block%' or body like '%Living Block%'`,
  `update email_outbox set subject = replace(replace(subject, 'BlockBridge', 'Bloom'), 'Living Block', 'Bloom'), body = replace(replace(body, 'BlockBridge', 'Bloom'), 'Living Block', 'Bloom') where subject like '%BlockBridge%' or body like '%BlockBridge%' or subject like '%Living Block%' or body like '%Living Block%'`,
  `update projects set title = replace(title, 'Maple Grove', 'Livingston'), summary = replace(summary, 'Maple Grove', 'Livingston'), description = replace(description, 'Maple Grove', 'Livingston'), location = replace(location, 'Maple Grove', 'Livingston') where title like '%Maple Grove%' or summary like '%Maple Grove%' or description like '%Maple Grove%' or location like '%Maple Grove%'`,
  `update events set title = replace(title, 'Maple Grove', 'Livingston'), description = replace(description, 'Maple Grove', 'Livingston'), location = replace(location, 'Maple Grove', 'Livingston') where title like '%Maple Grove%' or description like '%Maple Grove%' or location like '%Maple Grove%'`,
  `update volunteer_opps set title = replace(title, 'Maple Grove', 'Livingston'), description = replace(description, 'Maple Grove', 'Livingston'), location = replace(location, 'Maple Grove', 'Livingston') where title like '%Maple Grove%' or description like '%Maple Grove%' or location like '%Maple Grove%'`,
  `update providers set status = 'hidden' where is_sample = true and tags not like '%livingston-sheet%' and tags not like '%example-listing%'`,
  `update providers set is_sample = false where tags like '%livingston-sheet%'`,
];

export async function ensureLivingBlock(client: PGlite) {
  await client.waitReady;
  for (const stmt of DDL.split(";").map((s) => s.trim()).filter(Boolean)) await client.exec(stmt);
  for (const stmt of BACKFILL) await client.exec(stmt);

  const notes: { email: string; category: string; body: string }[] = [
    { email: "david@blockbridge.test", category: "PetalSwap", body: "Lending a 6-foot ladder through Sunday. Pickup at the library parking lot, not a driveway. Block 8." },
    { email: "sofia@blockbridge.test", category: "PetalSwap", body: "Lending a punch bowl and 12 cups for a block gathering. I’ll want them back Sunday evening." },
    { email: "grace@blockbridge.test", category: "PetalSwap", body: "Lending 8 folding chairs. They live in the garage and are happier at a neighbor’s table." },
    { email: "ben@blockbridge.test", category: "PetalSwap", body: "Looking for a folding table for Saturday. I can return it Sunday. Meet at Memorial Oval, not a house." },
    { email: "emily@blockbridge.test", category: "SunBuzz", body: "The library story hour was full this morning and the kids still had seats. A good Saturday on Robert H. Harp Drive." },
    { email: "sam@blockbridge.test", category: "SunBuzz", body: "Someone left a bag of clementines on the bench at Memorial Oval with a note that said take one. They were gone by noon." },
    { email: "david@blockbridge.test", category: "KindBloom", body: "I can help carry something light on Saturday morning. Block 8. Message me here. Don’t post a house number." },
  ];
  for (const note of notes) {
    await client.query(
      `insert into posts (author_id, category, body, status)
       select u.id, $2, $3, 'visible' from users u
       where u.email = $1 and not exists (select 1 from posts where body = $3)`,
      [note.email, note.category, note.body],
    );
  }
  await client.query(
    `insert into email_outbox ("to", subject, body, delivered_via)
     select u.email, 'Your Bloom mailbox is open',
       'Hi ' || split_part(u.name, ' ', 1) || ', your Bloom mailbox is open. Confirmation and reset letters show up here. Outside email delivery is added when a mail service is connected.',
       'mailbox'
     from users u
     where u.is_sample = true
       and not exists (select 1 from email_outbox e where e."to" = u.email and (e.subject = 'Your Bloom mailbox is open' or e.subject = 'Your Living Block mailbox is open'))`,
  );

  const examples = [
    ["Harp Drain Co.", "Plumbers", "Example plumber so Livingston has someone to ask. Not on the neighbor sheet. The phone is a sample number. No reviews.", "(973) 555-0148", "1585704032915-c3400ca199e7"],
    ["Oval Pipe & Fixture", "Plumbers", "Example plumber for clogged drains and fixture swaps in Livingston. Not a neighbor-sheet listing. No star rating.", "(973) 555-0172", "1607472586893-edb57bdc0b39"],
  ] as const;
  for (const [name, category, description, phone, image] of examples) {
    await client.query(
      `insert into providers (name, category, description, tags, image_url, phone, service_area, verified, verification_note, status, is_sample)
       select $1, $2, $3, 'example-listing plumber', $4, $5, 'Livingston, NJ 07039', false, 'Example listing. Not from the neighbor sheet.', 'active', true
       where not exists (select 1 from providers where name = $1)`,
      [name, category, description, `https://images.unsplash.com/photo-${image}?auto=format&fit=crop&w=1200&q=80`, phone],
    );
  }
  await client.query(
    `update providers set
       email = coalesce(email, 'scheduling@example.test'),
       hours = coalesce(hours, '{"tue":[["09:00","11:00"]],"wed":[["13:00","15:00"]],"thu":[["09:00","11:00"]],"fri":[["14:00","16:00"]]}'::jsonb)
     where tags like '%example-listing%'`,
  );

  for (const row of SHEET) {
    const tags = `livingston-sheet ${row.tags}`.trim();
    await client.query(
      `insert into providers (name, category, description, tags, image_url, phone, website, service_area, verified, verification_note, status, is_sample)
       select $1, $2, $3, $4, $5, $6, $7, 'Livingston, NJ 07039', false, $8, 'active', false
       where not exists (select 1 from providers where name = $1)`,
      [row.name, row.category, row.description, tags, row.image, row.phone, row.website, SHEET_NOTE],
    );
  }
}
