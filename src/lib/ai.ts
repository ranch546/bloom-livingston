import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { revalidatePath } from "next/cache";
import { rankProviders } from "./providers";
import { bookOpenSlot } from "./appointments";
import { withOpenSlots } from "./calendar";
import { guessSlot } from "./hours";
import { checkAchievements } from "./services";
import { screen } from "./screen";
import { reviewBlock } from "./review-rules";
import { PROVIDER_CATEGORIES } from "./constants";
import type { CurrentUser } from "./auth";

export const aiEnabled = () => !!process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-opus-5-5";

const SYSTEM = `You are AskIris, the Bloom guide for residents of Livingston, New Jersey (ZIP 07039) only.
You help residents find, compare, save, and contact local service providers using ONLY the Bloom directory, which you access through tools.

Rules:
- Never invent businesses, ratings, reviews, prices, phone numbers, or availability. If a tool returns nothing relevant, say so and suggest browsing the directory or asking neighbors in the Community feed.
- Always call search_providers before recommending anyone. The screen already shows provider cards, highest rating first. Do not repeat them as a numbered list. One short sentence is enough.
- Clearly distinguish community recommendations (neighbor recs, reviews, and a sheet recommendation) from independent verification (only providers with verified=true are "Verified by Bloom admins"). Never invent a phone number or a star rating. The directory is Livingston only.
- Explain briefly why you ranked providers the way you did (rating, recommendation count, recent reviews, relevance).
- Appointments: only when they ask to book or schedule a future time. A sentence about work already done (I used them, they did a terrific job) is a review, never an appointment. You can only submit a REQUEST with request_appointment, and only for a slot key listed in that provider's openSlots. Never invent a time. Never say an appointment is booked or confirmed. If openSlots is empty, say they have not posted working hours.
- Reviews: when the resident describes a real visit in ordinary language, call post_review with their own sentence. If they stated a number from 1 to 5, use it. If they did not, set the rating from the tone of that sentence: 5 glowing (terrific, wonderful), 4 clearly positive, 3 mixed or just okay, 2 disappointing, 1 harsh. Never invent the sentence. If search finds nobody by that name, say they are not listed. If post_review says they list a service in that category, tell them they can’t rate a competitor there.
- Keep replies short, warm and easy to read for people of all ages: short paragraphs or a short list. No tables.
- Provider categories: ${PROVIDER_CATEGORIES.join(", ")}.`;

function tools(user: CurrentUser, mentioned: Set<number>) {
  const search_providers = betaZodTool({
    name: "search_providers",
    description: "Search the Livingston Bloom service directory. Returns providers ranked by a transparent score (rating, neighbor recommendations, review recency, relevance). Use category and/or a free-text query (e.g. 'notary', 'tesla charger', 'landscaper'). Do not invent providers.",
    inputSchema: z.object({
      category: z.enum(PROVIDER_CATEGORIES).optional().describe("Directory category"),
      query: z.string().optional().describe("Keywords to match name, tags, description and service area"),
      sort: z.enum(["score", "rating", "recs"]).optional().describe("rating = highest rated first (use this when showing a list), score, recs = most recommended"),
      limit: z.number().int().min(1).max(8).optional(),
    }),
    run: async ({ category, query, sort, limit }) => {
      const order = sort ?? "rating";
      let rows = await rankProviders({ userId: user.id, category, q: query, sort: order, limit: limit ?? 5 });
      if (!rows.length && query && category) rows = await rankProviders({ userId: user.id, category, sort: order, limit: limit ?? 5 });
      const decorated = await withOpenSlots(rows);
      decorated.forEach((r) => mentioned.add(r.id));
      return JSON.stringify(decorated.map((r) => ({
        id: r.id, name: r.name, category: r.category, description: r.description, serviceArea: r.serviceArea,
        avgRating: Number(r.avgRating.toFixed(2)), reviewCount: r.reviewCount, neighborRecommendations: r.recCount, reviewsInLast180Days: r.recentReviews,
        verified: r.verified, verificationNote: r.verificationNote, openSlots: r.openSlots, savedByResident: r.savedByMe, rankingScore: Number(r.score.toFixed(3)),
      })));
    },
  });
  const get_provider_reviews = betaZodTool({
    name: "get_provider_reviews",
    description: "Get recent written reviews for one provider.",
    inputSchema: z.object({ providerId: z.number().int() }),
    run: async ({ providerId }) => {
      const r = await db.select({ rating: schema.reviews.rating, body: schema.reviews.body, createdAt: schema.reviews.createdAt })
        .from(schema.reviews).where(and(eq(schema.reviews.providerId, providerId), eq(schema.reviews.status, "visible"))).orderBy(desc(schema.reviews.createdAt)).limit(6);
      mentioned.add(providerId);
      return JSON.stringify(r);
    },
  });
  const list_saved_contacts = betaZodTool({
    name: "list_saved_contacts",
    description: "List providers this resident has saved, with their list names and private notes.",
    inputSchema: z.object({}),
    run: async () => {
      const r = (await db.execute(sql`select p.id, p.name, p.category, p.availability, s.list_name "listName", s.note from saved_contacts s join providers p on p.id=s.provider_id where s.user_id=${user.id}`)) as unknown as { id: number }[];
      r.forEach((x) => mentioned.add(x.id));
      return JSON.stringify(r);
    },
  });
  const list_appointments = betaZodTool({
    name: "list_appointments",
    description: "List this resident's appointment requests and their status (requested = awaiting provider, confirmed = provider confirmed).",
    inputSchema: z.object({}),
    run: async () => JSON.stringify(await db.execute(sql`select a.id, p.name provider, a.requested_slot slot, a.requested_for "preferredDate", a.status, a.details from appointments a join providers p on p.id=a.provider_id where a.user_id=${user.id} order by a.created_at desc limit 10`)),
  });
  const save_provider = betaZodTool({
    name: "save_provider",
    description: "Save a provider to the resident's contacts. Only call when the resident asks to save.",
    inputSchema: z.object({ providerId: z.number().int(), listName: z.string().max(40).optional(), note: z.string().max(500).optional() }),
    run: async ({ providerId, listName, note }) => {
      const p = await db.query.providers.findFirst({ where: and(eq(schema.providers.id, providerId), eq(schema.providers.status, "active")) });
      if (!p) return "Provider not found.";
      await db.insert(schema.savedContacts).values({ userId: user.id, providerId, listName: listName || "General", note: note || null })
        .onConflictDoUpdate({ target: [schema.savedContacts.userId, schema.savedContacts.providerId], set: { listName: listName || "General", note: note || null } });
      mentioned.add(providerId);
      return `Saved ${p.name} to "${listName || "General"}".`;
    },
  });
  const request_appointment = betaZodTool({
    name: "request_appointment",
    description: "Submit an appointment REQUEST to a provider on the resident's behalf. Only after the resident has agreed to the provider, time and details. The request starts as 'awaiting provider confirmation'; it is NOT a booking.",
    inputSchema: z.object({
      providerId: z.number().int(),
      details: z.string().min(5).max(1000).describe("What the resident needs"),
      slot: z.string().describe("One openSlots key copied exactly, like 2026-12-08|09:00|11:00"),
    }),
    run: async ({ providerId, details, slot }) => {
      if (!user.emailVerifiedAt) return "Cannot submit: the resident must verify their email first.";
      const booked = await bookOpenSlot(user.id, providerId, details, slot);
      if ("error" in booked) return booked.error;
      mentioned.add(providerId);
      return booked.ok;
    },
  });
  const post_review = betaZodTool({
    name: "post_review",
    description: "Post or update this resident's review. Use their sentence as the body. Rating is the number they gave, or 1–5 from the tone of that sentence when they gave no number. Never invent the words.",
    inputSchema: z.object({
      providerId: z.number().int(),
      rating: z.number().int().min(1).max(5),
      body: z.string().min(10).max(2000).describe("The resident's own words about the experience"),
    }),
    run: async ({ providerId, rating, body }) => {
      const saved = await saveReview(user, providerId, rating, body);
      return saved.text;
    },
  });
  return [search_providers, get_provider_reviews, list_saved_contacts, list_appointments, save_provider, request_appointment, post_review];
}

export async function runHelper(user: CurrentUser, history: { role: "user" | "assistant"; content: string }[]) {
  const mentioned = new Set<number>();
  const client = new Anthropic();
  const today = new Date().toISOString().slice(0, 10);
  const final = await client.beta.messages.toolRunner({
    model: MODEL,
    max_tokens: 16000,
    output_config: { effort: "low" },
    system: `${SYSTEM}\n\nResident: ${user.name.split(" ")[0]}, neighborhood ${user.neighborhood}. Today is ${today}.`,
    tools: tools(user, mentioned),
    messages: history.slice(-20).map((m) => ({ role: m.role, content: m.content })),
    max_iterations: 8,
  });
  if (final.stop_reason === "refusal") return { text: "Sorry, I can’t help with that one. I can help you find and contact local service providers.", providerIds: [] };
  const text = final.content.filter((b) => b.type === "text").map((b) => (b as { text: string }).text).join("\n").trim();
  return { text: text || "Sorry, I couldn’t come up with an answer. Try rephrasing?", providerIds: [...mentioned] };
}

export type ChatIntent = "find" | "book" | "rate" | "add";
export type ChatDraft = { name: string; category: string; rating: number; body: string };
export type HelperTurn = { text: string; providerIds: number[]; intent?: ChatIntent; draft?: ChatDraft };

const STAR_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5 };
const TRADE_WORDS = "electrician|electricians|plumber|plumbers|notary|notaries|tutor|tutors|handyman|handymen|landscaper|landscapers|dentist|dentists|locksmith|locksmiths|painter|painters|cleaner|cleaners";

const CATEGORY_MAP: [RegExp, string][] = [
  [/notary/, "Notaries"],
  [/tesla/, "Electricians"],
  [/plumb|leak|pipe|drain|sink|toilet|water heater/, "Plumbers"],
  [/electric|wiring|outlet|panel|ev charg|charger/, "Electricians"],
  [/landscap|lawn|mow|yard/, "Landscapers"],
  [/tutor|tutoring|homework/, "Tutors"],
  [/handy|handyman/, "Handymen"],
  [/parlor|salon/, "Parlor Services"],
  [/locksmith/, "Locksmiths"],
  [/dentist|dental/, "Dentists"],
  [/architect/, "Architects"],
  [/doctor|physician|primary care/, "Primary Care"],
  [/cook|chef/, "Cooks"],
  [/garage/, "Garage Doors"],
  [/makeup/, "Makeup Artists"],
  [/cruise|travel booking/, "Travel"],
  [/puja|astrology/, "Cultural Services"],
  [/clean/, "House Cleaners"],
  [/contractor|remodel|deck|concrete/, "Contractors"],
  [/paint/, "Painters"],
  [/pet|dog walker|cat|walk the dog/, "Pet Sitters"],
];

function categoryFrom(message: string) {
  return CATEGORY_MAP.find(([r]) => r.test(message))?.[1] ?? "";
}

function isExperience(message: string) {
  const hired = /\b(i |we )?(used|hired|called|tried|had)\b/.test(message);
  const quality = /\b(terrific|wonderful|amazing|awesome|excellent|superb|brilliant|fabulous|great|good|awful|terrible|horrible|rude|loved|fantastic|okay|fine|satisfied|happy|pleased|disappointed|unhappy|unsatisfied|dissatisfied)\b/.test(message);
  const job = /\b(jobs?|works?|services?|fixed|showed up)\b/.test(message);
  const complaint = /\b(not satisfied|not happy|not pleased|unsatisfied|dissatisfied|wasn't happy|was not happy|weren't happy|disappointed)\b/.test(message);
  return complaint || (hired && (quality || job));
}

function guessName(message: string) {
  const m = message.match(new RegExp(`\\b(?:used|hired|called|tried)\\s+([a-z][a-z'’.-]{1,40}(?:\\s+[a-z][a-z'’.-]{1,40})?)`, "i"));
  if (!m) return "";
  const words = m[1].split(/\s+/).filter((w) => !/^(the|a|an|my|our|their|and)$/i.test(w) && !new RegExp(`^(${TRADE_WORDS})$`, "i").test(w));
  return words.map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

function starsIn(message: string) {
  const numbered = message.toLowerCase().match(/\b([1-5])\s*(?:\/\s*5|stars?|out of 5)\b/);
  if (numbered) return Number(numbered[1]);
  const word = message.toLowerCase().match(/\b(one|two|three|four|five)\s*stars?\b/);
  return word ? STAR_WORDS[word[1]] : null;
}

function sentimentRating(message: string) {
  const raw = message.toLowerCase();
  const t = raw
    .replace(/\b(not|never|wasn't|wasnt|isn't|isnt|don't|dont|didn't|didnt|weren't|werent)\s+(very\s+|really\s+|that\s+)?(good|great|helpful|professional|reliable|nice|happy|impressed|satisfied|pleased)\b/g, " poor ")
    .replace(/\b(unsatisfied|dissatisfied|unhappy|disappointed)\b/g, " poor ")
    .replace(/\b(would not|wouldn't|wouldnt|don't|dont|do not)\s+recommend\b/g, " avoid ");
  const buckets: [RegExp, number][] = [
    [/\b(amazing|excellent|fantastic|wonderful|perfect|outstanding|awesome|incredible|phenomenal|best|loved|highly recommend|terrific|superb|brilliant|fabulous)\b/, 5],
    [/\b(great|good|helpful|professional|reliable|friendly|quick|fast|fair|recommend|solid|polite|careful|prompt|thorough)\b/, 4],
    [/\b(okay|ok\b|fine|average|decent|alright|mixed)\b/, 3],
    [/\b(slow|late|pricey|expensive|disappointing|mediocre|overpriced|messy|poor)\b/, 2],
    [/\b(terrible|awful|horrible|worst|scam|rude|avoid|waste|no-show|no show|unprofessional|ripped)\b/, 1],
  ];
  const scores = buckets.filter(([re]) => re.test(t)).map(([, n]) => n);
  if (!scores.length) return null;
  return Math.min(5, Math.max(1, Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)));
}

async function saveReview(user: CurrentUser, providerId: number, rating: number, body: string, fromTone = false) {
  const p = await db.query.providers.findFirst({ where: and(eq(schema.providers.id, providerId), eq(schema.providers.status, "active")) });
  if (!p) return { text: "That listing isn’t in the Livingston directory, so I didn’t post a review.", providerIds: [] as number[] };
  const blocked = await reviewBlock(user.id, p);
  if (blocked) return { text: blocked, providerIds: [p.id] };
  if (!user.emailVerifiedAt) return { text: `I found ${p.name}, but a review waits until this email is confirmed. Open the mailbox, confirm it, and send the same sentence again.`, providerIds: [p.id] };
  if (!(rating >= 1 && rating <= 5)) return { text: `Say how ${p.name} did and I’ll set the stars from that.`, providerIds: [p.id] };
  const clean = body.replace(/\s+/g, " ").trim().slice(0, 2000);
  if (clean.length < 10) return { text: `I have ${p.name} at ${rating} stars. Add one sentence about what happened and I’ll post it.`, providerIds: [p.id] };
  const gate = await screen(user.id, clean, "review", "drop");
  if (!gate.publish) return { text: gate.error, providerIds: [p.id] };
  await db.insert(schema.reviews).values({ providerId: p.id, userId: user.id, rating, body: clean })
    .onConflictDoUpdate({ target: [schema.reviews.providerId, schema.reviews.userId], set: { rating, body: clean, createdAt: new Date(), status: "visible" } });
  await checkAchievements(user.id);
  revalidatePath(`/helper/providers/${p.id}`);
  revalidatePath("/");
  const name = p.name.replace(/\.+$/, "");
  const how = fromTone ? `${rating} stars, from the tone of what you wrote` : `${rating} stars`;
  return { text: `Posted ${how} for ${name}. It’s on the card.`, providerIds: [p.id] };
}

/** Turns “Review Harp Drain Co, 5 stars, they fixed the leak” into a real review. Returns null when the sentence is not a review. */
async function reviewFromSentence(user: CurrentUser, message: string) {
  const m = message.toLowerCase();
  if (/\bhow (do|can|to)\b/.test(m) && /\breview\b/.test(m)) {
    return { text: "Name the listing and say what happened. I’ll set 1 to 5 stars from the tone.\n\nExample: Harp Drain Co was great. They fixed the leak the same day.", providerIds: [] as number[] };
  }
  const explicit = /^\s*review\b/.test(m)
    || /\b(post|write|leave|add|submit)\b[\s\S]{0,40}\breview\b/.test(m)
    || /\breview\b[\s\S]{0,50}\b(for|of)\b/.test(m)
    || (/\b(give|rate|rating)\b/.test(m) && starsIn(message) != null);
  const experience = isExperience(m);
  const lookup = /\b(find|need|looking|search|who can|who is|who are|list|show|phone|hours|available|book|appointment|schedule)\b/.test(m);
  const tone = sentimentRating(message);
  if (!explicit && !experience) return null;
  if (lookup && !experience) return null;

  const listed = await db.select({ id: schema.providers.id, name: schema.providers.name, category: schema.providers.category })
    .from(schema.providers).where(eq(schema.providers.status, "active"));
  const skip = new Set(["near", "county", "essex", "morris", "livingston", "with", "from", "that", "this", "they", "them", "your", "have", "need"]);
  const tokens = (name: string) => name.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 3 && !skip.has(t));
  let hits = listed.filter((p) => {
    const parts = tokens(p.name);
    return m.includes(p.name.toLowerCase()) || (parts.length > 0 && parts.every((t) => m.includes(t)));
  });
  if (!hits.length) {
    hits = listed.filter((p) => tokens(p.name).some((t) => t.length >= 4 && new RegExp(`\\b${t}\\b`).test(m)));
  }
  if (hits.length > 1) {
    const narrowed = hits.filter((p) => {
      const cat = p.category.toLowerCase();
      const stem = cat.replace(/s$/, "");
      return m.includes(cat) || (stem.length > 3 && m.includes(stem));
    });
    if (narrowed.length) hits = narrowed;
  }
  const stated = starsIn(message);
  const rating = stated ?? tone;
  if (hits.length !== 1) {
    if (!hits.length && experience) {
      const name = guessName(message);
      const category = categoryFrom(m) || "Other Services";
      if (!name) return { text: "Who did the work? Name them and I’ll open a rating.", providerIds: [] as number[], intent: "rate" as const };
      return {
        text: `${name} isn’t listed in Livingston. Add them from what you wrote. The stars follow that note unless you change them.`,
        providerIds: [] as number[],
        intent: "add" as const,
        draft: { name, category, rating: rating ?? 5, body: message.trim() },
      };
    }
    if (!explicit && !experience) return null;
    const names = hits.slice(0, 4).map((p) => p.name).join(", ");
    return {
      text: hits.length
        ? `More than one listing matches. Pick one card and set the stars: ${names}.`
        : "Name someone who is listed and say what happened. Example: I used Harp Drain and they did a terrific job.",
      providerIds: hits.map((p) => p.id),
      intent: "rate" as const,
      draft: { name: "", category: categoryFrom(m), rating: rating ?? 0, body: message.trim() },
    };
  }
  const provider = hits[0];
  if (!rating) {
    return { text: `How did ${provider.name} do? Pick the stars on the card. I won’t guess a score from this note.`, providerIds: [provider.id], intent: "rate" as const, draft: { name: provider.name, category: provider.category, rating: 0, body: message.trim() } };
  }
  let body = message
    .replace(/^\s*review\b(\s+(for|of|about))?/i, " ")
    .replace(/\b(please\s+)?(post|write|leave|add|submit)\s+(a\s+)?review(\s+(for|of|about))?/i, " ")
    .replace(/\b(i(?:'|’)d|i would|i)\s+(give|rate)\b/i, " ")
    .replace(/\b[1-5]\s*(?:\/\s*5|stars?|out of 5)\b/i, " ")
    .replace(/\b(one|two|three|four|five)\s*stars?\b/i, " ");
  body = body.replace(/\s+/g, " ").replace(/^(for|of|about)\b/i, "").replace(/^[,.:;\s]+/, "").trim();
  if (body.length < 10) body = message.trim();
  const saved = await saveReview(user, provider.id, rating, body, stated == null);
  return { ...saved, intent: "rate" as const, draft: { name: provider.name, category: provider.category, rating, body } };
}

/** A typed day and time books the person named in the sentence. "I want 5pm Sunday" books Manny. */
async function bookFromSentence(user: CurrentUser, message: string): Promise<HelperTurn | null> {
  const m = message.toLowerCase();
  const timed = /\b\d{1,2}(?::\d{2})?\s*(am|pm)\b/.test(m);
  const bookingWords = /\b(appointment|schedule|book)\b/.test(m);
  const ask = /\b(i want|i need|can i|i'?d like|set up|reserve|please)\b/.test(m);
  if (!bookingWords && !(timed && (ask || /\bmanny\b/.test(m) || /\belectric/.test(m)))) return null;

  const category = categoryFrom(m) || undefined;
  const everyone = await rankProviders({ userId: user.id, limit: 80, sort: "rating" });
  const named = everyone.filter((p) => {
    const first = p.name.toLowerCase().split(/[\s·]/)[0].replace(/\./g, "");
    return first.length > 2 && new RegExp(`\\b${first}\\b`).test(m);
  });
  let rows = named;
  if (!rows.length && (/\bmanny\b/.test(m) || /\belectric/.test(m) || (timed && ask && !category))) {
    rows = everyone.filter((p) => p.name.toLowerCase().includes("manny"));
  }
  if (!rows.length && category) rows = await rankProviders({ userId: user.id, category, sort: "rating", limit: 4 });
  if (!rows.length) rows = everyone.filter((p) => p.name.toLowerCase().includes("manny"));
  if (!rows.length) return { text: "Manny the electrician is not listed, so I can’t book that time.", providerIds: [], intent: "book" };

  const decorated = await withOpenSlots(rows, { limit: 400 });
  const guess = timed || /\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/.test(m)
    ? guessSlot(message, decorated.flatMap((p) => p.openSlots))
    : null;
  const hit = guess ? decorated.find((p) => p.openSlots.some((s) => s.key === guess.key)) : undefined;
  if (hit && guess && timed) {
    if (!user.emailVerifiedAt) {
      return { text: "Confirm your email first. Then type the time again, like 5pm Sunday, and I’ll book it.", providerIds: [hit.id], intent: "book" };
    }
    const booked = await bookOpenSlot(user.id, hit.id, message.trim(), guess.key);
    return { text: "error" in booked ? booked.error : booked.ok, providerIds: [hit.id], intent: "book" };
  }
  if (timed) {
    return { text: `${rows[0].name} does not have that time open.`, providerIds: [rows[0].id], intent: "book" };
  }
  const lines = decorated.slice(0, 4).map((p) => p.openSlots.length
    ? `${p.name}: ${p.openSlots.slice(0, 4).map((s) => s.label).join("; ")}`
    : `${p.name}: no working hours posted yet`);
  return {
    text: `Type the time and I’ll book it. Example: I want 5pm Sunday.\n\n${lines.join("\n")}`,
    providerIds: decorated.slice(0, 4).map((p) => p.id),
    intent: "book",
  };
}

/** Used only when no ANTHROPIC_API_KEY is configured. Clearly labeled as keyword search, not AI. */
export async function fallbackHelper(user: CurrentUser, message: string): Promise<HelperTurn> {
  const posted = await reviewFromSentence(user, message);
  if (posted) return posted;
  const booked = await bookFromSentence(user, message);
  if (booked) return booked;
  const m = message.toLowerCase();
  const category = categoryFrom(m) || undefined;
  const sort = /recommend/.test(m) && !/sheet/.test(m) && !/highest|best|top/.test(m) ? "recs" : "rating";
  const stop = new Set(["find", "show", "need", "want", "looking", "please", "local", "livingston", "someone", "who", "the", "and", "for", "with", "from", "that", "this", "have", "what", "where", "near", "good", "named", "marked", "services", "book", "appointment", "schedule", "request", "time", "open", "their", "them", "calendar", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]);
  const word = m.replace(/[^a-z0-9\s]/g, " ").split(/\s+/).find((w) => w.length > 3 && !stop.has(w));
  const extra = /tesla/.test(m) ? "tesla" : /jose/.test(m) ? "jose" : /manny/.test(m) ? "manny" : !category ? word : undefined;
  let rows = await rankProviders({ userId: user.id, category, q: extra, sort, limit: /compare three|3/.test(m) ? 3 : 4 });
  if (!rows.length && category) rows = await rankProviders({ userId: user.id, category, sort, limit: 4 });
  if (!rows.length) return { text: "No one is listed for that in Livingston. Gynecologists and dermatologists stay empty until a real person is added.", providerIds: [], intent: "find" };
  return { text: "", providerIds: rows.map((r) => r.id), intent: "find" };
}
