/* Seeds realistic sample data. All seeded money is marked mode='sample' — none of it is real. */
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";
import * as s from "../src/db/schema";
import { ensureLivingBlock } from "../src/db/ensure";

const dataDir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".pglite-data");
const client = new PGlite(dataDir);
const db = drizzle(client, { schema: s, casing: "snake_case" });
const u = (id: string, w = 1200) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;
const days = (n: number) => new Date(Date.now() + n * 86400_000);
const at = (n: number, hour: number) => { const d = new Date(Date.now() + Math.round(n) * 86400_000); d.setHours(hour, 0, 0, 0); return d; };
const pick = <T,>(a: T[], i: number) => a[i % a.length];

async function main() {
  await client.waitReady;
  await ensureLivingBlock(client);
  const tables = ["ai_messages","audit_log","reports","notifications","appreciations","user_achievements","achievements","volunteer_signups","volunteer_opps","event_photos","rsvps","events","appointments","saved_contacts","recommendations","reviews","providers","project_updates","milestones","transactions","expenses","contributions","project_photos","projects","blocks","messages","conversation_members","conversations","poll_votes","poll_options","polls","saved_posts","post_likes","comments","posts","files","email_outbox","auth_tokens","users"];
  await db.execute(sql.raw(`truncate ${tables.join(",")} restart identity cascade`));

  const pw = await bcrypt.hash("blockbridge123", 10);
  const people = [
    { name: "Code Crusaders", email: "admin@blockbridge.test", role: "admin", bio: "HOA volunteer coordinator and Bloom admin. Ask us anything about neighborhood meetings.", avatar: "1494790108377-be9c29b29330", loc: "Elm Street" },
    { name: "Marcus Rivera", email: "marcus@blockbridge.test", role: "organizer", bio: "Parks committee lead. Dad of two, amateur gardener, coffee enthusiast.", avatar: "1507003211169-0a1dd7228f2d", loc: "Oak Avenue" },
    { name: "Priya Patel", email: "priya@blockbridge.test", role: "organizer", bio: "Teacher at Maple Grove Elementary. I organize the school garden and reading nights.", avatar: "1544005313-94ddf0286df2", loc: "Birch Lane" },
    { name: "Jordan Lee", email: "jordan@blockbridge.test", role: "resident", bio: "New to the neighborhood! Software developer, runner, and dog person.", avatar: "1500648767791-00dcc994a43e", loc: "Cedar Court" },
    { name: "Sofia Martinez", email: "sofia@blockbridge.test", role: "resident", bio: "Small business owner (Corner Bakery). Love seeing everyone at the farmers market.", avatar: "1438761681033-6461ffad8d80", loc: "Main Street" },
    { name: "David Kim", email: "david@blockbridge.test", role: "resident", bio: "Retired engineer. Happy to help with bike repairs and fixing things.", avatar: "1472099645785-5658abf4ff4e", loc: "Willow Way" },
    { name: "Emily Chen", email: "emily@blockbridge.test", role: "resident", bio: "Nurse, mom, and Lost & Found pet reunion specialist.", avatar: "1534528741775-53994a69daeb", loc: "Elm Street" },
    { name: "Sam Okafor", email: "sam@blockbridge.test", role: "resident", bio: "Weekend volunteer and youth soccer coach.", avatar: "1506794778202-cad84cf45f1d", loc: "Oak Avenue" },
    { name: "Grace Wilson", email: "grace@blockbridge.test", role: "resident", bio: "Lifelong Maple Grove resident. Book club host.", avatar: "1580489944761-15a19d654956", loc: "Birch Lane" },
    { name: "Ben Carter", email: "ben@blockbridge.test", role: "resident", bio: "Contractor by day, community garden volunteer by weekend.", avatar: "1599566150163-29194dcaad36", loc: "Pine Road" },
  ];
  const users = await db.insert(s.users).values(people.map((p) => ({
    name: p.name, email: p.email, role: p.role as "admin", passwordHash: pw, bio: p.bio, avatarUrl: u(p.avatar, 200),
    generalLocation: p.loc, neighborhood: "Maple Grove", emailVerifiedAt: new Date(), isSample: true,
    privacy: { profileVisibility: "neighbors" as const, showContributions: true, whoCanMessage: "neighbors" as const, showActivity: true },
  }))).returning();
  const [admin, marcus, priya, jordan, sofia, david, emily, sam, grace, ben] = users;
  const residents = users;

  // Achievements (participation only — never money amounts)
  await db.insert(s.achievements).values([
    { code: "first_post", name: "First Hello", description: "Shared your first post with neighbors.", icon: "👋" },
    { code: "conversation_starter", name: "Conversation Starter", description: "Left 10 helpful comments.", icon: "💬" },
    { code: "good_neighbor", name: "Good Neighbor", description: "Answered 3 neighbors’ questions.", icon: "🤝" },
    { code: "trusted_recommender", name: "Trusted Recommender", description: "Shared 3 reviews or recommendations.", icon: "⭐" },
    { code: "event_goer", name: "Showing Up", description: "RSVP’d to your first community event.", icon: "🎉" },
    { code: "regular", name: "Neighborhood Regular", description: "RSVP’d to 5 community events.", icon: "🏡" },
    { code: "volunteer", name: "Helping Hands", description: "Completed your first volunteer shift.", icon: "🙌" },
    { code: "volunteer_10h", name: "10 Hours of Service", description: "Logged 10 volunteer hours.", icon: "🌱" },
    { code: "project_supporter", name: "Project Supporter", description: "Supported a neighborhood improvement project (any amount).", icon: "🌳" },
    { code: "idea_maker", name: "Idea Maker", description: "Proposed a neighborhood project.", icon: "💡" },
    { code: "civic_voice", name: "Civic Voice", description: "Voted in 3 community polls.", icon: "🗳️" },
  ]);
  const ach = await db.select().from(s.achievements);
  const A = (code: string) => ach.find((a) => a.code === code)!.id;
  await db.insert(s.userAchievements).values([
    { userId: marcus.id, achievementId: A("idea_maker") }, { userId: marcus.id, achievementId: A("volunteer") }, { userId: marcus.id, achievementId: A("volunteer_10h") },
    { userId: priya.id, achievementId: A("idea_maker") }, { userId: priya.id, achievementId: A("good_neighbor") },
    { userId: emily.id, achievementId: A("good_neighbor") }, { userId: emily.id, achievementId: A("first_post") },
    { userId: sam.id, achievementId: A("volunteer") }, { userId: sam.id, achievementId: A("event_goer") },
    { userId: david.id, achievementId: A("trusted_recommender") }, { userId: david.id, achievementId: A("first_post") },
    { userId: ben.id, achievementId: A("volunteer") }, { userId: sofia.id, achievementId: A("first_post") },
  ]);
  await db.insert(s.appreciations).values([
    { fromUserId: emily.id, toUserId: david.id, message: "Thank you for fixing my daughter’s bike chain on a Sunday morning!" },
    { fromUserId: jordan.id, toUserId: marcus.id, message: "The park cleanup was so well organized. Thanks for making new folks feel welcome." },
    { fromUserId: grace.id, toUserId: sam.id, message: "Sam shoveled the whole block’s sidewalks after the storm. Legend." },
    { fromUserId: sofia.id, toUserId: priya.id, message: "The school garden looks amazing — the kids were so proud at pickup." },
  ]);

  // Projects
  const projDefs = [
    { t: "Oak Park Playground Renewal", sum: "Replace the 25-year-old play structure with an accessible, inclusive playground.", cat: "Parks and Recreation", loc: "Oak Park, corner of Oak Ave & 3rd St", img: "1596464716127-f2a82984de30", goal: 4500000, raised: 3120000, st: "ongoing", org: marcus, est: 75, ben: "Safe play space for 300+ local kids, wheelchair-accessible equipment, shade for caregivers." },
    { t: "Maple Grove Community Garden Expansion", sum: "Add 20 raised beds, a tool shed, and drip irrigation to the community garden.", cat: "Environmental Sustainability", loc: "Community Garden, Birch Lane", img: "1416879595882-3373a0480b5b", goal: 1200000, raised: 1200000, st: "completed", org: priya, est: -20, ben: "Fresh produce for 40 households and the food pantry, plus outdoor classroom space." },
    { t: "Main Street Solar Lighting", sum: "Install 14 solar-powered LED streetlights along the darkest stretch of Main Street.", cat: "Public Safety Improvements", loc: "Main Street, between Elm & Pine", img: "1509391366360-2e959784a276", goal: 2800000, raised: 1540000, st: "ongoing", org: admin, est: 120, ben: "Safer evening walks, lower energy use, better visibility at the crosswalk near the school." },
    { t: "Elementary School Reading Nook", sum: "Turn an unused corner of the library into a cozy reading nook with 600 new books.", cat: "Schools and Education", loc: "Maple Grove Elementary", img: "1481627834876-b7833e8f5570", goal: 650000, raised: 488000, st: "ongoing", org: priya, est: 40, ben: "Encourages reading for 420 students; books chosen with teachers and the PTA." },
    { t: "Birch Lane Sidewalk Repair", sum: "Fix cracked and uplifted sidewalk panels that are a tripping hazard for seniors.", cat: "Infrastructure and Repairs", loc: "Birch Lane, 100–400 block", img: "1504307651254-35680f356dfd", goal: 1800000, raised: 210000, st: "upcoming", org: ben, est: 160, ben: "Safe walking routes for strollers, wheelchairs, and our older neighbors." },
    { t: "Welcome Signs & Flower Beds", sum: "New neighborhood welcome signs at both entrances, surrounded by native-plant flower beds.", cat: "Neighborhood Beautification", loc: "North & South entrances", img: "1585320806297-9794b3e4eeae", goal: 900000, raised: 655000, st: "ongoing", org: marcus, est: 55, ben: "A warm welcome for visitors and new residents; native plants support pollinators." },
    { t: "Summer Block Party 2027", sum: "Food trucks, live music, and kids’ games for our biggest annual get-together.", cat: "Community Events", loc: "Central Green", img: "1530103862676-de8c9debad1d", goal: 500000, raised: 125000, st: "upcoming", org: sofia, est: 210, ben: "Brings 500+ neighbors together and supports local food vendors." },
    { t: "Pine Road Pocket Park", sum: "Convert the vacant lot on Pine Road into a small park with benches and trees.", cat: "Parks and Recreation", loc: "212 Pine Road (vacant lot)", img: "1502086223501-7ea6ecd79368", goal: 3200000, raised: 0, st: "pending", org: jordan, est: 300, ben: "Green space within a 5-minute walk for the east side of the neighborhood." },
  ];
  const projs: (typeof s.projects.$inferSelect & { raised: number })[] = [];
  for (const [i, p] of projDefs.entries()) {
    const [row] = await db.insert(s.projects).values({
      title: p.t, summary: p.sum, description: `${p.sum}\n\nThis project was proposed by residents and reviewed at the monthly neighborhood meeting. Every dollar raised and every expense is listed on the transparency page, with receipts.\n\nHow it helps: ${p.ben}`,
      category: p.cat, location: p.loc, imageUrl: u(p.img), goalCents: p.goal, budgetCents: Math.round(p.goal * 0.97), status: p.st as "ongoing",
      timeline: p.st === "completed" ? "Completed" : `${Math.max(1, Math.round(p.est / 30))} months`, startDate: days(-60 + i * 5), estCompletion: days(p.est), benefits: p.ben,
      organizerId: p.org.id, approvedAt: p.st === "pending" ? null : days(-55 + i), createdAt: days(-70 + i * 6),
    }).returning();
    projs.push({ ...row, raised: p.raised });
  }
  // Sample contributions (mode='sample') adding up to each project's raised total
  const amounts = [2500, 5000, 10000, 25000, 50000, 7500, 15000, 100000];
  for (const p of projs) {
    let left = p.raised; let k = 0;
    while (left > 0) {
      const a = Math.min(left, pick(amounts, k * 3 + p.id));
      const who = pick(residents, k + p.id);
      const at = days(-50 + (k % 45));
      const [c] = await db.insert(s.contributions).values({ projectId: p.id, userId: who.id, amountCents: a, status: "confirmed", mode: "sample", provider: "seed", anonymous: k % 4 === 0, createdAt: at, confirmedAt: at }).returning();
      await db.insert(s.transactions).values({ projectId: p.id, kind: "contribution", amountCents: a, mode: "sample", contributionId: c.id, actorId: who.id, createdAt: at, note: "Seeded sample contribution" });
      left -= a; k++;
    }
  }
  const P = (i: number) => projs[i];
  const expensesDef: [number, string, string, number, number][] = [
    [0, "Site survey & safety inspection", "GroundWorks Engineering", 180000, -40], [0, "Deposit on accessible play structure", "PlayWell Structures Inc.", 1500000, -25], [0, "Old equipment removal", "Rivera Hauling", 95000, -12],
    [1, "Cedar lumber for 20 raised beds", "Maple Grove Lumber", 340000, -60], [1, "Drip irrigation kit & timers", "GreenFlow Supply", 215000, -55], [1, "Tool shed (prefab)", "ShedCo", 410000, -48], [1, "Organic soil & compost (18 yd³)", "Valley Soils", 198000, -45], [1, "Opening day signage", "Corner Print Shop", 37000, -25],
    [2, "Lighting engineering plan", "BrightPath Solar", 240000, -30], [2, "First 4 solar LED fixtures", "BrightPath Solar", 860000, -10],
    [3, "Bookshelves & seating", "Kids Furnish Co.", 162000, -15], [3, "First 300 books", "Maple Books (local)", 210000, -8],
    [5, "Native perennials & mulch", "Prairie Native Nursery", 145000, -20], [5, "Sign design", "Corner Print Shop", 60000, -14],
  ];
  for (const [pi, d, v, a, dd] of expensesDef) {
    const [e] = await db.insert(s.expenses).values({ projectId: P(pi).id, description: d, vendor: v, amountCents: a, spentOn: days(dd), createdBy: P(pi).organizerId, isSample: true }).returning();
    await db.insert(s.transactions).values({ projectId: P(pi).id, kind: "expense", amountCents: a, mode: "sample", expenseId: e.id, actorId: P(pi).organizerId, createdAt: days(dd), note: `Sample expense: ${d}` });
  }
  const ms: [number, string, number, boolean][] = [
    [0, "Funding kickoff", -55, true], [0, "Equipment ordered", -25, true], [0, "Old structure removed", -12, true], [0, "Installation", 40, false], [0, "Grand opening", 75, false],
    [1, "Beds built", -55, true], [1, "Irrigation installed", -45, true], [1, "Opening day", -25, true],
    [2, "Engineering plan approved", -30, true], [2, "First 4 lights installed", -10, true], [2, "Remaining 10 lights", 100, false],
    [3, "Furniture delivered", -15, true], [3, "Books shelved", 20, false], [3, "Reading nook opens", 40, false],
    [5, "Flower beds planted", -20, true], [5, "Signs installed", 50, false],
    [4, "City permit", 30, false], [4, "Repair work", 140, false], [6, "Vendors booked", 120, false],
  ];
  await db.insert(s.milestones).values(ms.map(([pi, t, d, done]) => ({ projectId: P(pi).id, title: t, targetDate: days(d), completedAt: done ? days(d) : null })));
  await db.insert(s.projectUpdates).values([
    { projectId: P(0).id, authorId: marcus.id, body: "The old play structure is gone! Thanks to the 14 neighbors who helped haul it out on Saturday. The new equipment ships next month.", imageUrl: u("1503676260728-1c00da094a0b"), createdAt: days(-11) },
    { projectId: P(0).id, authorId: marcus.id, body: "We’ve placed the deposit on the new accessible play structure. Receipt is posted on the transparency page.", createdAt: days(-24) },
    { projectId: P(1).id, authorId: priya.id, body: "We did it! All 20 beds are planted and the first harvest went to the food pantry. Final photos are up. Leftover funds ($0) — we came in exactly on budget.", imageUrl: u("1464226184884-fa280b87c399"), createdAt: days(-20) },
    { projectId: P(2).id, authorId: admin.id, body: "First four lights are live near the school crosswalk. Walk by after dark and let us know what you think!", createdAt: days(-9) },
    { projectId: P(3).id, authorId: priya.id, body: "Bookshelves are in! Students voted on the color (green, of course).", createdAt: days(-14) },
  ]);
  await db.insert(s.projectPhotos).values([
    { projectId: P(1).id, url: u("1585320806297-9794b3e4eeae"), kind: "before", caption: "The empty lot before the expansion" },
    { projectId: P(1).id, url: u("1416879595882-3373a0480b5b"), kind: "after", caption: "Raised beds planted in spring" },
    { projectId: P(1).id, url: u("1464226184884-fa280b87c399"), kind: "completion", caption: "First harvest, donated to the food pantry" },
    { projectId: P(0).id, url: u("1596464716127-f2a82984de30"), kind: "before", caption: "The old play structure" },
    { projectId: P(2).id, url: u("1509391366360-2e959784a276"), kind: "after", caption: "Solar panel on the first installed light" },
  ]);

  // Providers
  const provs: [string, string, string, string, string, string, string[] | null, boolean][] = [
    ["Rivera & Sons Plumbing", "Plumbers", "Family-owned plumbing for 30 years. Leaks, water heaters, drain cleaning, and emergency repairs.", "leak, water heater, drain, emergency, pipes", "1607472586893-edb57bdc0e39", "Maple Grove & Oak Hills", ["Mon 8am–12pm", "Wed 1pm–5pm", "Fri 8am–12pm"], true],
    ["FlowRight Plumbing Co.", "Plumbers", "Licensed plumbers specializing in older homes, re-piping, and fixture installs.", "repipe, fixtures, older homes, toilet, faucet", "1585704032915-c3400ca199e7", "Maple Grove", null, false],
    ["QuickFix Drains", "Plumbers", "Fast drain and sewer line service with camera inspections.", "drain, sewer, clog, camera inspection", "1581092160562-40aa08e78837", "Citywide", ["Tue 9am–5pm", "Thu 9am–5pm"], false],
    ["BrightWire Electric", "Electricians", "Panel upgrades, EV chargers, lighting, and safety inspections.", "panel, ev charger, lighting, wiring, inspection", "1621905251189-08b45d6a269e", "Maple Grove & Downtown", ["Mon 9am–3pm", "Thu 9am–3pm"], true],
    ["Volt Brothers Electrical", "Electricians", "Residential electricians — outlets, ceiling fans, smart home wiring.", "outlets, ceiling fan, smart home", "1621905252507-b35492cc74b4", "Maple Grove", null, false],
    ["GreenScape Landscaping", "Landscapers", "Lawn care, native plant gardens, seasonal cleanups, and irrigation.", "lawn, garden, native plants, cleanup, mowing", "1558904541-efa843a96f01", "Maple Grove", ["Weekdays 7am–3pm"], true],
    ["Oak & Ivy Gardens", "Landscapers", "Garden design and maintenance with a focus on pollinator-friendly plants.", "garden design, pollinator, flowers, pruning", "1585320806297-9794b3e4eeae", "Maple Grove & Birchwood", null, false],
    ["Mow Money Lawn Care", "Landscapers", "Affordable weekly mowing and edging. Student-run small business.", "mowing, edging, weekly, affordable", "1416879595882-3373a0480b5b", "Maple Grove", ["Sat 9am–4pm", "Sun 12pm–5pm"], false],
    ["Sparkle Home Cleaning", "House Cleaners", "Eco-friendly house cleaning — weekly, biweekly, or move-out deep cleans.", "eco-friendly, deep clean, weekly, move-out", "1581578731548-c64695cc6952", "Maple Grove & Oak Hills", ["Mon–Fri 8am–4pm"], true],
    ["Tidy Nest Cleaners", "House Cleaners", "Reliable two-person cleaning team. Pet-friendly products.", "pet-friendly, biweekly, apartments", "1563453392212-326f5e854473", "Maple Grove", null, false],
    ["Fresh Start Cleaning Co.", "House Cleaners", "Deep cleaning, post-renovation cleanup, and windows.", "deep clean, windows, post-renovation", "1527515637462-cff94eecc1ac", "Citywide", ["Tue 10am–2pm", "Sat 9am–1pm"], false],
    ["Ms. Alvarez Math Tutoring", "Tutors", "Certified middle and high school math teacher. Pre-algebra through calculus.", "math, middle school, algebra, geometry, calculus, test prep", "1509062522246-3755977927d7", "Maple Grove (in-person or online)", ["Mon 4pm–7pm", "Wed 4pm–7pm"], true],
    ["Bright Minds Learning", "Tutors", "Reading, writing, and homework help for grades K–8.", "reading, writing, elementary, middle school, homework", "1503676260728-1c00da094a0b", "Maple Grove", null, false],
    ["STEM Spark Tutors", "Tutors", "College students tutoring science, coding, and math for grades 6–12.", "science, coding, math, middle school, high school", "1427504494785-3a9ca7044f45", "Online", ["Tue 5pm–8pm", "Thu 5pm–8pm"], false],
    ["Carter Build & Remodel", "Contractors", "Kitchen and bath remodels, decks, and additions. Licensed and insured.", "remodel, kitchen, bath, deck, addition", "1503387762-592deb58ef4e", "Maple Grove & County", null, true],
    ["Solid Ground Contractors", "Contractors", "Concrete, foundations, and driveway repair.", "concrete, driveway, foundation", "1541888946425-d81bb19240f5", "Citywide", null, false],
    ["True Color Painting", "Painters", "Interior and exterior painting with low-VOC paints.", "interior, exterior, low-voc, cabinets", "1562259949-e8e7689d7828", "Maple Grove", ["Mon–Sat 8am–5pm"], true],
    ["Brush & Roll Painters", "Painters", "Small jobs welcome — single rooms, trim, touch-ups.", "rooms, trim, touch-up, small jobs", "1589939705384-5185137a7f0f", "Maple Grove", null, false],
    ["Happy Tails Pet Sitting", "Pet Sitters", "Dog walking, drop-in visits, and overnight pet sitting.", "dog walking, cats, overnight, drop-in", "1548199973-03cce0bbc87b", "Maple Grove", ["Daily 7am–8pm"], true],
    ["Paws & Play", "Pet Sitters", "Group dog walks and puppy socials at Oak Park.", "dog walking, puppies, group walks", "1601758228041-f3b2795255f1", "Maple Grove & Oak Hills", null, false],
    ["Handy Dave’s Fix-It", "Handymen", "Retired engineer handling small repairs, furniture assembly, and TV mounting.", "repairs, furniture assembly, tv mounting, shelves", "1504148455328-c376907d081c", "Maple Grove", ["Tue 9am–12pm", "Sat 10am–2pm"], false],
    ["Neighborly Handyman Services", "Handymen", "Drywall patches, doors, fences, gutters, and odd jobs.", "drywall, doors, fences, gutters", "1558618666-fcd25c85cd64", "Maple Grove & Birchwood", null, true],
    ["Corner Bakery Catering", "Other Services", "Local bakery catering for block parties, birthdays, and meetings.", "catering, bakery, events, cakes", "1509440159596-0249088772ff", "Maple Grove", ["Order 3 days ahead"], false],
    ["Maple Grove Bike Repair", "Other Services", "Tune-ups and repairs, with pickup and drop-off in the neighborhood.", "bike, tune-up, repair", "1485965120184-e220f721d03e", "Maple Grove", ["Wed 3pm–7pm", "Sat 9am–1pm"], false],
  ];
  const provRows = await db.insert(s.providers).values(provs.map(([name, category, description, tags, img, area, avail, verified], i) => ({
    name, category, description, tags, imageUrl: u(img, 800), serviceArea: area, availability: avail, verified,
    verificationNote: verified ? "License and insurance confirmed by BlockBridge admins" : null, verifiedAt: verified ? days(-30) : null,
    phone: `(555) 01${String(10 + i).padStart(2, "0")}-${String(1000 + i * 37).slice(0, 4)}`, email: `hello@${name.toLowerCase().replace(/[^a-z]+/g, "")}.example`,
    website: `https://${name.toLowerCase().replace(/[^a-z]+/g, "")}.example`, isSample: true, addedBy: admin.id,
  }))).returning();
  const reviewText = [
    [5, "Showed up on time, explained everything clearly, and the price matched the quote. Highly recommend."],
    [5, "Fantastic work. Cleaned up after themselves and followed up a week later to check in."],
    [4, "Good quality work. Scheduling took a little while but worth the wait."],
    [5, "Our go-to for years. Honest and fair — they talked us out of an unnecessary repair."],
    [4, "Friendly and professional. Would hire again."],
    [3, "Work was fine but they arrived two hours late without calling."],
    [5, "Absolutely wonderful — my kids actually look forward to it!"],
    [4, "Reasonable prices and great communication by text."],
  ] as const;
  for (const [i, p] of provRows.entries()) {
    const n = [6, 3, 2, 5, 2, 6, 3, 2, 5, 3, 2, 6, 3, 2, 4, 1, 4, 2, 5, 3, 4, 3, 3, 2][i] ?? 2;
    for (let k = 0; k < n; k++) {
      const [rating, body] = pick(reviewText as unknown as [number, string][], i + k * (i % 3 === 0 ? 1 : 3));
      const adj = i % 5 === 2 && k === 0 ? 3 : rating;
      await db.insert(s.reviews).values({ providerId: p.id, userId: pick(residents, i + k + 1).id, rating: adj, body, createdAt: days(-(k * 40 + (i % 7) * 9 + 2)) }).onConflictDoNothing();
    }
    const recN = [8, 2, 1, 6, 1, 7, 3, 2, 6, 2, 1, 7, 3, 2, 4, 0, 4, 1, 6, 2, 5, 3, 3, 4][i] ?? 1;
    for (let k = 0; k < recN; k++) await db.insert(s.recommendations).values({ providerId: p.id, userId: pick(residents, i + k).id }).onConflictDoNothing();
  }
  await db.insert(s.savedContacts).values([
    { userId: jordan.id, providerId: provRows[0].id, listName: "Home repairs", note: "Ask for Luis — he did the Kims’ water heater." },
    { userId: jordan.id, providerId: provRows[18].id, listName: "Pets", note: "Walks Biscuit on Tuesdays" },
    { userId: jordan.id, providerId: provRows[11].id, listName: "Kids" },
  ]);
  await db.insert(s.appointments).values([
    { userId: jordan.id, providerId: provRows[0].id, requestedSlot: "Wed 1pm–5pm", requestedFor: days(5), details: "Kitchen sink is draining slowly; would like it looked at.", status: "requested" },
    { userId: jordan.id, providerId: provRows[18].id, requestedSlot: "Daily 7am–8pm", requestedFor: days(-10), details: "Weekly walks for a 3-year-old lab.", status: "confirmed", confirmationSource: "Confirmed by provider by phone (recorded by admin)" },
  ]);

  // Posts
  const postDefs: [typeof users[number], string, string, string | null, number][] = [
    [emily, "Lost and Found", "FOUND: Friendly orange tabby with a blue collar near Elm & 2nd. He’s safe at my place — message me if he’s yours! 🐱", u("1514888286974-6c03e2ca1dba", 900), -0.1],
    [jordan, "Community Questions", "Hi neighbors! Just moved in on Cedar Court. Can anyone recommend a good plumber? Our kitchen sink is giving us trouble.", null, -0.4],
    [sofia, "Local Businesses", "Corner Bakery is turning 10 this Saturday! Free cinnamon rolls for the first 50 neighbors. Thank you for a decade of support ❤️", u("1509440159596-0249088772ff", 900), -1],
    [marcus, "Project Updates", "Playground update: the old structure is out and the new one ships next month. We’re 69% funded — every bit helps!", u("1503676260728-1c00da094a0b", 900), -1.5],
    [david, "Recommendations", "Big shout-out to BrightWire Electric. They upgraded our panel in one day and were super clear about costs.", null, -2],
    [sam, "Volunteering", "Looking for 6 more volunteers for the Oak Park cleanup next Saturday. Gloves and coffee provided!", u("1559027615-cd4628902d4a", 900), -2.5],
    [grace, "General Discussion", "The maple trees on Birch Lane are absolutely glowing this week. Take a walk if you can! 🍁", u("1507371341162-763b5e419408", 900), -3],
    [priya, "Events", "Family Reading Night at the elementary school library this Thursday 6–7:30pm. Pajamas encouraged!", u("1481627834876-b7833e8f5570", 900), -3.5],
    [ben, "Neighborhood News", "Heads up: the city is repaving Pine Road starting Monday. Expect detours for about two weeks.", null, -4],
    [emily, "Community Questions", "Does anyone know a good math tutor for a 7th grader? Pre-algebra is getting tough.", null, -5],
  ];
  const postRows: (typeof s.posts.$inferSelect)[] = [];
  for (const [a, c, b, img, d] of postDefs) {
    const [p] = await db.insert(s.posts).values({ authorId: a.id, category: c, body: b, imageUrl: img, createdAt: days(d) }).returning();
    postRows.push(p);
  }
  const [ann1] = await db.insert(s.posts).values({ authorId: admin.id, category: "Neighborhood News", isAnnouncement: true, pinned: true, announcementType: "Neighborhood Meeting", body: "Monthly Neighborhood Meeting — Tuesday at 7pm in the Community Center (and on Zoom). Agenda: playground update, Main Street lighting, and the Pine Road pocket park proposal. All residents welcome!", createdAt: days(-0.5) }).returning();
  await db.insert(s.posts).values([
    { authorId: admin.id, category: "Neighborhood News", isAnnouncement: true, pinned: true, announcementType: "Maintenance Update", body: "Water main maintenance on Oak Avenue this Thursday, 9am–1pm. Water pressure may be low. The city expects no full shutoffs.", createdAt: days(-1.2) },
    { authorId: admin.id, category: "Events", isAnnouncement: true, pinned: false, announcementType: "Community Event", body: "Save the date: the Fall Harvest Festival is on the Central Green in three weeks. Volunteer sign-ups are open now!", createdAt: days(-6) },
  ]);
  const cm = async (postIdx: number, who: typeof users[number], body: string, parent?: number, d = -0.05) => {
    const [c] = await db.insert(s.comments).values({ postId: postRows[postIdx].id, authorId: who.id, body, parentId: parent ?? null, createdAt: days(postDefs[postIdx][4] + 0.02 - d * 0) }).returning();
    return c.id;
  };
  const c1 = await cm(1, david, "Rivera & Sons Plumbing! They’re on BlockBridge with lots of neighbor recs.");
  await cm(1, jordan, "Thank you! Just saved them to my contacts.", c1);
  await cm(1, grace, "Second Rivera & Sons. Luis is wonderful.");
  const c2 = await cm(0, grace, "Oh I think that might be the Hendersons’ cat! I’ll let them know.");
  await cm(0, emily, "Thank you Grace!", c2);
  await cm(2, priya, "Congratulations Sofia! See you Saturday 🥐");
  await cm(3, jordan, "Just chipped in. Can’t wait for my nephew to try it out.");
  await cm(5, ben, "Count me in, I’ll bring my truck for the bags.");
  await cm(9, priya, "Ms. Alvarez is excellent — she tutored two of my former students.");
  for (const [i, p] of postRows.entries()) {
    for (let k = 0; k < [6, 3, 12, 9, 5, 7, 14, 6, 4, 2][i]; k++) await db.insert(s.postLikes).values({ postId: p.id, userId: pick(residents, i + k).id }).onConflictDoNothing();
  }
  for (let k = 0; k < 8; k++) await db.insert(s.postLikes).values({ postId: ann1.id, userId: pick(residents, k).id }).onConflictDoNothing();
  await db.insert(s.savedPosts).values([{ userId: jordan.id, postId: postRows[1].id }, { userId: jordan.id, postId: postRows[7].id }]);

  // Polls
  const [poll1] = await db.insert(s.polls).values({ creatorId: admin.id, question: "What should the Pine Road vacant lot become?", description: "Results will be shared at the next neighborhood meeting.", closesAt: days(10), createdAt: days(-3) }).returning();
  const p1opts = await db.insert(s.pollOptions).values(["Pocket park with benches", "Community garden", "Dog park", "Leave it as-is"].map((label) => ({ pollId: poll1.id, label }))).returning();
  const [poll2] = await db.insert(s.polls).values({ creatorId: priya.id, question: "Best night for Family Reading Night?", closesAt: days(-1), status: "closed", createdAt: days(-12) }).returning();
  const p2opts = await db.insert(s.pollOptions).values(["Tuesday", "Thursday", "Friday"].map((label) => ({ pollId: poll2.id, label }))).returning();
  for (const [i, r] of residents.entries()) {
    if (r.id !== jordan.id) await db.insert(s.pollVotes).values({ pollId: poll1.id, userId: r.id, optionId: p1opts[[0, 0, 1, 0, 2, 1, 0, 2, 3, 0][i]].id });
    await db.insert(s.pollVotes).values({ pollId: poll2.id, userId: r.id, optionId: p2opts[[1, 1, 0, 1, 2, 1, 1, 0, 1, 2][i]].id });
  }

  // Events
  const ev = await db.insert(s.events).values([
    { title: "Fall Harvest Festival", type: "Seasonal Celebration", description: "Hayrides, pumpkin carving, a chili cook-off, and live bluegrass on the Central Green. Bring a chair!", imageUrl: u("1530103862676-de8c9debad1d"), startsAt: at(21, 11), endsAt: at(21, 16), location: "Central Green", organizerId: admin.id, capacity: 400, status: "approved" },
    { title: "Monthly Neighborhood Meeting", type: "Neighborhood Meeting", description: "Updates on projects, open floor for residents, and a vote on the pocket park proposal.", imageUrl: u("1517048676732-d65bc937f952"), startsAt: at(4, 19), location: "Community Center, Room B (and Zoom)", organizerId: admin.id, status: "approved" },
    { title: "Oak Park Cleanup Day", type: "Volunteer Activity", description: "Help get Oak Park ready for the new playground. Gloves, bags, and coffee provided.", imageUrl: u("1559027615-cd4628902d4a"), startsAt: at(6, 9), location: "Oak Park", organizerId: sam.id, capacity: 30, status: "approved" },
    { title: "Family Reading Night", type: "Community Gathering", description: "Stories, cocoa, and a book swap for kids of all ages.", imageUrl: u("1481627834876-b7833e8f5570"), startsAt: at(2, 18), location: "Maple Grove Elementary Library", organizerId: priya.id, capacity: 80, status: "approved" },
    { title: "Playground Fundraiser Pancake Breakfast", type: "Fundraiser", description: "All-you-can-eat pancakes from Corner Bakery. Proceeds go to the Oak Park Playground Renewal.", imageUrl: u("1528207776546-365bb710ee93"), startsAt: at(13, 8), location: "Corner Bakery patio", organizerId: sofia.id, capacity: 120, status: "approved" },
    { title: "Farmers Market Meetup", type: "Community Gathering", description: "Meet neighbors at the Saturday farmers market — look for the green BlockBridge balloon.", imageUrl: u("1488459716781-31db52582fe9"), startsAt: at(9, 10), location: "Main Street Farmers Market", organizerId: jordan.id, status: "pending" },
  ]).returning();
  for (const [i, e] of ev.entries()) for (let k = 0; k < [7, 6, 5, 4, 6, 0][i]; k++) await db.insert(s.rsvps).values({ eventId: e.id, userId: pick(residents, i + k).id }).onConflictDoNothing();

  // Volunteer opportunities
  const vo = await db.insert(s.volunteerOpps).values([
    { title: "Oak Park Cleanup Crew", description: "Pick up litter, clear brush, and prep the playground site.", requirements: "Closed-toe shoes. Ages 12+ (under 16 with an adult).", imageUrl: u("1559027615-cd4628902d4a"), startsAt: at(6, 9), hours: 3, location: "Oak Park", spots: 30, organizerId: sam.id, projectId: P(0).id },
    { title: "Community Garden Watering Shift", description: "Water the raised beds and log harvest weights for the food pantry.", requirements: "No experience needed. Weekly commitment preferred.", imageUrl: u("1416879595882-3373a0480b5b"), startsAt: at(3, 17), hours: 1, location: "Community Garden, Birch Lane", spots: 6, organizerId: priya.id, projectId: P(1).id },
    { title: "Harvest Festival Setup", description: "Set up tents, tables, and signs the morning of the festival.", requirements: "Able to lift 25 lbs.", imageUrl: u("1530103862676-de8c9debad1d"), startsAt: at(21, 8), hours: 4, location: "Central Green", spots: 20, organizerId: admin.id },
    { title: "Senior Grocery Buddies", description: "Pick up groceries for an older neighbor once a week.", requirements: "Valid driver’s license. Background check through our partner org.", imageUrl: u("1488521787991-ed7bbaae773c"), startsAt: at(5, 10), hours: 2, location: "Flexible", spots: 10, organizerId: emily.id },
    { title: "Reading Buddy at the Elementary School", description: "Read with 2nd graders for 45 minutes after school.", requirements: "School volunteer clearance required (we’ll help you apply).", imageUrl: u("1503676260728-1c00da094a0b"), startsAt: at(8, 15), hours: 1, location: "Maple Grove Elementary", spots: 12, organizerId: priya.id },
  ]).returning();
  await db.insert(s.volunteerSignups).values([
    { oppId: vo[0].id, userId: sam.id }, { oppId: vo[0].id, userId: ben.id }, { oppId: vo[0].id, userId: marcus.id },
    { oppId: vo[1].id, userId: grace.id }, { oppId: vo[3].id, userId: emily.id },
  ]);
  // Past completed hours (history)
  const [pastOpp] = await db.insert(s.volunteerOpps).values({ title: "Spring Tree Planting", description: "Planted 40 trees along Willow Way.", requirements: "None", imageUrl: u("1542601906990-b4d3fb778b09"), startsAt: days(-90), hours: 4, location: "Willow Way", spots: 40, organizerId: marcus.id }).returning();
  await db.insert(s.volunteerSignups).values([marcus, sam, ben, david, jordan].map((x, i) => ({ oppId: pastOpp.id, userId: x.id, status: "completed" as const, hoursLogged: i === 0 ? 12 : 4 })));

  // Messaging
  const [conv] = await db.insert(s.conversations).values({ type: "direct", lastMessageAt: days(-0.2) }).returning();
  await db.insert(s.conversationMembers).values([{ conversationId: conv.id, userId: jordan.id, lastReadAt: days(-1) }, { conversationId: conv.id, userId: david.id, lastReadAt: days(0) }]);
  await db.insert(s.messages).values([
    { conversationId: conv.id, senderId: jordan.id, body: "Hi David! Thanks for the plumber rec. Do you know if they do weekend visits?", createdAt: days(-1.1) },
    { conversationId: conv.id, senderId: david.id, body: "Not usually, but they did come out on a Saturday for our burst pipe. Here’s their profile:", createdAt: days(-0.3) },
    { conversationId: conv.id, senderId: david.id, body: "", sharedType: "provider", sharedId: provRows[0].id, createdAt: days(-0.2) },
  ]);
  const [pc] = await db.insert(s.conversations).values({ type: "project", title: "Oak Park Playground Renewal", projectId: P(0).id, lastMessageAt: days(-2) }).returning();
  await db.insert(s.conversationMembers).values([marcus, jordan, sam, ben].map((x) => ({ conversationId: pc.id, userId: x.id, lastReadAt: days(-3) })));
  await db.insert(s.messages).values([
    { conversationId: pc.id, senderId: marcus.id, body: "Welcome to the playground project chat! I’ll post updates here before they go on the main page.", createdAt: days(-5) },
    { conversationId: pc.id, senderId: ben.id, body: "I can help with the concrete footings when the equipment arrives.", createdAt: days(-2) },
  ]);

  // Notifications for the demo resident
  await db.insert(s.notifications).values([
    { userId: jordan.id, type: "reply", title: "David Kim replied to your post", body: "Check RosyReviews for the Livingston sheet.", link: `/community/post/${postRows[1].id}`, createdAt: days(-0.3) },
    { userId: jordan.id, type: "message", title: "New message from David Kim", link: `/messages/${conv.id}`, createdAt: days(-0.2) },
    { userId: jordan.id, type: "announcement", title: "New announcement: Monthly Neighborhood Meeting", link: `/community/post/${ann1.id}`, createdAt: days(-0.5) },
    { userId: jordan.id, type: "milestone", title: "Oak Park Playground: “Old structure removed” completed", link: `/projects/${P(0).id}/transparency`, createdAt: days(-11), readAt: days(-10) },
    { userId: jordan.id, type: "appointment", title: "Happy Tails Pet Sitting confirmed your appointment", link: "/helper/appointments", createdAt: days(-9), readAt: days(-9) },
  ]);
  await db.insert(s.reports).values([{ reporterId: grace.id, targetType: "provider", targetId: provRows[15].id, reason: "Phone number seems out of date — went to voicemail for a different business." }]);

  await ensureLivingBlock(client);
  console.log(`Seeded ${users.length} users, ${projs.length} projects, ${provRows.length} providers, ${postRows.length + 3} posts.`);
  await client.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
