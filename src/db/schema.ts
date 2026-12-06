import {
  pgTable, serial, text, integer, boolean, timestamp, jsonb, primaryKey, uniqueIndex, index, customType, uuid,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });
const now = () => timestamp({ withTimezone: true }).defaultNow().notNull();
const ts = () => timestamp({ withTimezone: true });

export type Privacy = {
  profileVisibility: "everyone" | "neighbors" | "private";
  showContributions: boolean;
  whoCanMessage: "everyone" | "neighbors" | "nobody";
  showActivity: boolean;
};
export type NotifPrefs = { email: boolean; push: boolean; muted: string[] };
export type DashboardPrefs = { hidden: string[] };

export const users = pgTable("users", {
  id: serial().primaryKey(),
  email: text().notNull().unique(),
  passwordHash: text().notNull(),
  name: text().notNull(),
  role: text().$type<"resident" | "organizer" | "admin">().notNull().default("resident"),
  status: text().$type<"active" | "suspended">().notNull().default("active"),
  emailVerifiedAt: ts(),
  avatarUrl: text(),
  bio: text(),
  neighborhood: text().notNull().default("Livingston"),
  generalLocation: text(),
  phone: text(),
  /** Private. Used only to match a browser residency check. Never rendered on public profiles. */
  street: text(),
  zip: text(),
  blockNumber: text(),
  residencyStatus: text().$type<"guest" | "preliminary" | "resident">().notNull().default("guest"),
  privacy: jsonb().$type<Privacy>().notNull().default({ profileVisibility: "neighbors", showContributions: false, whoCanMessage: "neighbors", showActivity: true }),
  notifPrefs: jsonb().$type<NotifPrefs>().notNull().default({ email: true, push: false, muted: [] }),
  dashboardPrefs: jsonb().$type<DashboardPrefs>().notNull().default({ hidden: [] }),
  sessionVersion: integer().notNull().default(0),
  isSample: boolean().notNull().default(false),
  createdAt: now(),
});

export const authTokens = pgTable("auth_tokens", {
  id: serial().primaryKey(),
  userId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text().$type<"verify" | "reset">().notNull(),
  tokenHash: text().notNull().unique(),
  expiresAt: ts().notNull(),
  usedAt: ts(),
  createdAt: now(),
});

export const emailOutbox = pgTable("email_outbox", {
  id: serial().primaryKey(),
  to: text().notNull(),
  subject: text().notNull(),
  body: text().notNull(),
  deliveredVia: text().$type<"resend" | "mailbox" | "not_sent_no_provider">().notNull(),
  createdAt: now(),
});

export const files = pgTable("files", {
  id: uuid().defaultRandom().primaryKey(),
  ownerId: integer().references(() => users.id, { onDelete: "set null" }),
  mime: text().notNull(),
  size: integer().notNull(),
  data: bytea().notNull(),
  createdAt: now(),
});

export const posts = pgTable("posts", {
  id: serial().primaryKey(),
  authorId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  category: text().notNull(),
  body: text().notNull(),
  imageUrl: text(),
  isAnnouncement: boolean().notNull().default(false),
  announcementType: text(),
  pinned: boolean().notNull().default(false),
  sharedPostId: integer(),
  status: text().$type<"visible" | "held" | "removed">().notNull().default("visible"),
  createdAt: now(),
}, (t) => [index().on(t.createdAt)]);

export const comments = pgTable("comments", {
  id: serial().primaryKey(),
  postId: integer().notNull().references(() => posts.id, { onDelete: "cascade" }),
  authorId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  parentId: integer(),
  body: text().notNull(),
  status: text().$type<"visible" | "held" | "removed">().notNull().default("visible"),
  createdAt: now(),
});

export const postLikes = pgTable("post_likes", {
  postId: integer().notNull().references(() => posts.id, { onDelete: "cascade" }),
  userId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: now(),
}, (t) => [primaryKey({ columns: [t.postId, t.userId] })]);

export const savedPosts = pgTable("saved_posts", {
  postId: integer().notNull().references(() => posts.id, { onDelete: "cascade" }),
  userId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: now(),
}, (t) => [primaryKey({ columns: [t.postId, t.userId] })]);

export const polls = pgTable("polls", {
  id: serial().primaryKey(),
  creatorId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  question: text().notNull(),
  description: text(),
  closesAt: ts(),
  status: text().$type<"open" | "closed" | "held" | "removed">().notNull().default("open"),
  createdAt: now(),
});
export const pollOptions = pgTable("poll_options", {
  id: serial().primaryKey(),
  pollId: integer().notNull().references(() => polls.id, { onDelete: "cascade" }),
  label: text().notNull(),
});
export const pollVotes = pgTable("poll_votes", {
  pollId: integer().notNull().references(() => polls.id, { onDelete: "cascade" }),
  userId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  optionId: integer().notNull().references(() => pollOptions.id, { onDelete: "cascade" }),
  createdAt: now(),
}, (t) => [primaryKey({ columns: [t.pollId, t.userId] })]);

export const conversations = pgTable("conversations", {
  id: serial().primaryKey(),
  type: text().$type<"direct" | "group" | "project" | "event">().notNull(),
  title: text(),
  projectId: integer(),
  eventId: integer(),
  createdAt: now(),
  lastMessageAt: now(),
});
export const conversationMembers = pgTable("conversation_members", {
  conversationId: integer().notNull().references(() => conversations.id, { onDelete: "cascade" }),
  userId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  lastReadAt: ts(),
}, (t) => [primaryKey({ columns: [t.conversationId, t.userId] })]);
export const messages = pgTable("messages", {
  id: serial().primaryKey(),
  conversationId: integer().notNull().references(() => conversations.id, { onDelete: "cascade" }),
  senderId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  body: text().notNull().default(""),
  attachmentUrl: text(),
  attachmentName: text(),
  sharedType: text().$type<"provider" | "post" | "event" | "project">(),
  sharedId: integer(),
  createdAt: now(),
}, (t) => [index().on(t.conversationId, t.createdAt)]);
export const blocks = pgTable("blocks", {
  blockerId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  blockedId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: now(),
}, (t) => [primaryKey({ columns: [t.blockerId, t.blockedId] })]);

export const projects = pgTable("projects", {
  id: serial().primaryKey(),
  title: text().notNull(),
  summary: text().notNull(),
  description: text().notNull(),
  category: text().notNull(),
  location: text().notNull(),
  imageUrl: text(),
  goalCents: integer().notNull(),
  budgetCents: integer().notNull(),
  status: text().$type<"pending" | "rejected" | "upcoming" | "ongoing" | "completed">().notNull().default("pending"),
  timeline: text(),
  startDate: ts(),
  estCompletion: ts(),
  benefits: text(),
  organizerId: integer().notNull().references(() => users.id),
  reviewNote: text(),
  approvedAt: ts(),
  createdAt: now(),
});
export const projectPhotos = pgTable("project_photos", {
  id: serial().primaryKey(),
  projectId: integer().notNull().references(() => projects.id, { onDelete: "cascade" }),
  url: text().notNull(),
  kind: text().$type<"proposal" | "before" | "after" | "completion">().notNull(),
  caption: text(),
});
export const contributions = pgTable("contributions", {
  id: serial().primaryKey(),
  projectId: integer().notNull().references(() => projects.id),
  userId: integer().notNull().references(() => users.id),
  amountCents: integer().notNull(),
  status: text().$type<"pending" | "confirmed" | "failed" | "cancelled">().notNull().default("pending"),
  // live = real money via Stripe live keys; test = Stripe test mode; simulated = built-in simulator; sample = seeded demo data
  mode: text().$type<"live" | "test" | "simulated" | "sample">().notNull(),
  provider: text().$type<"stripe" | "simulator" | "seed">().notNull(),
  providerRef: text(),
  anonymous: boolean().notNull().default(false),
  createdAt: now(),
  confirmedAt: ts(),
});
export const expenses = pgTable("expenses", {
  id: serial().primaryKey(),
  projectId: integer().notNull().references(() => projects.id, { onDelete: "cascade" }),
  description: text().notNull(),
  vendor: text(),
  amountCents: integer().notNull(),
  spentOn: ts().notNull(),
  receiptUrl: text(),
  createdBy: integer().references(() => users.id),
  isSample: boolean().notNull().default(false),
  createdAt: now(),
});
// Append-only ledger: every confirmed contribution and every expense writes one row.
export const transactions = pgTable("transactions", {
  id: serial().primaryKey(),
  projectId: integer().notNull().references(() => projects.id),
  kind: text().$type<"contribution" | "expense" | "refund">().notNull(),
  amountCents: integer().notNull(),
  mode: text().$type<"live" | "test" | "simulated" | "sample">().notNull(),
  contributionId: integer(),
  expenseId: integer(),
  actorId: integer(),
  note: text(),
  createdAt: now(),
});
export const milestones = pgTable("milestones", {
  id: serial().primaryKey(),
  projectId: integer().notNull().references(() => projects.id, { onDelete: "cascade" }),
  title: text().notNull(),
  targetDate: ts(),
  completedAt: ts(),
});
export const projectUpdates = pgTable("project_updates", {
  id: serial().primaryKey(),
  projectId: integer().notNull().references(() => projects.id, { onDelete: "cascade" }),
  authorId: integer().notNull().references(() => users.id),
  body: text().notNull(),
  imageUrl: text(),
  createdAt: now(),
});

export const providers = pgTable("providers", {
  id: serial().primaryKey(),
  name: text().notNull(),
  category: text().notNull(),
  description: text().notNull(),
  tags: text().notNull().default(""),
  imageUrl: text(),
  phone: text(),
  email: text(),
  website: text(),
  serviceArea: text().notNull(),
  availability: jsonb().$type<string[]>(),
  /** Weekly working blocks, e.g. { tue: [["09:00","11:00"]] }. The bookable calendar is built from this. */
  hours: jsonb().$type<Partial<Record<"sun" | "mon" | "tue" | "wed" | "thu" | "fri" | "sat", [string, string][]>>>(),
  verified: boolean().notNull().default(false),
  verificationNote: text(),
  verifiedAt: ts(),
  status: text().$type<"active" | "hidden">().notNull().default("active"),
  addedBy: integer(),
  isSample: boolean().notNull().default(false),
  createdAt: now(),
});
export const reviews = pgTable("reviews", {
  id: serial().primaryKey(),
  providerId: integer().notNull().references(() => providers.id, { onDelete: "cascade" }),
  userId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  rating: integer().notNull(),
  body: text().notNull(),
  status: text().$type<"visible" | "removed">().notNull().default("visible"),
  createdAt: now(),
}, (t) => [uniqueIndex().on(t.providerId, t.userId)]);
export const recommendations = pgTable("recommendations", {
  providerId: integer().notNull().references(() => providers.id, { onDelete: "cascade" }),
  userId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: now(),
}, (t) => [primaryKey({ columns: [t.providerId, t.userId] })]);
export const savedContacts = pgTable("saved_contacts", {
  id: serial().primaryKey(),
  userId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  providerId: integer().notNull().references(() => providers.id, { onDelete: "cascade" }),
  listName: text().notNull().default("General"),
  note: text(),
  createdAt: now(),
}, (t) => [uniqueIndex().on(t.userId, t.providerId)]);
export const appointments = pgTable("appointments", {
  id: serial().primaryKey(),
  userId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  providerId: integer().notNull().references(() => providers.id, { onDelete: "cascade" }),
  requestedFor: ts(),
  requestedSlot: text(),
  details: text().notNull(),
  status: text().$type<"requested" | "confirmed" | "declined" | "cancelled" | "completed">().notNull().default("requested"),
  confirmationSource: text(),
  createdAt: now(),
  updatedAt: now(),
});

export const providerMessages = pgTable("provider_messages", {
  id: serial().primaryKey(),
  providerId: integer().notNull().references(() => providers.id, { onDelete: "cascade" }),
  appointmentId: integer(),
  body: text().notNull(),
  createdAt: now(),
});

export const events = pgTable("events", {
  id: serial().primaryKey(),
  title: text().notNull(),
  description: text().notNull(),
  type: text().notNull(),
  imageUrl: text(),
  startsAt: ts().notNull(),
  endsAt: ts(),
  location: text().notNull(),
  organizerId: integer().notNull().references(() => users.id),
  capacity: integer(),
  status: text().$type<"pending" | "approved" | "rejected" | "cancelled">().notNull().default("pending"),
  createdAt: now(),
});
export const rsvps = pgTable("rsvps", {
  eventId: integer().notNull().references(() => events.id, { onDelete: "cascade" }),
  userId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  remindedAt: ts(),
  createdAt: now(),
}, (t) => [primaryKey({ columns: [t.eventId, t.userId] })]);
export const eventPhotos = pgTable("event_photos", {
  id: serial().primaryKey(),
  eventId: integer().notNull().references(() => events.id, { onDelete: "cascade" }),
  userId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  url: text().notNull(),
  createdAt: now(),
});
export const volunteerOpps = pgTable("volunteer_opps", {
  id: serial().primaryKey(),
  title: text().notNull(),
  description: text().notNull(),
  requirements: text(),
  imageUrl: text(),
  startsAt: ts().notNull(),
  hours: integer().notNull(),
  location: text().notNull(),
  spots: integer().notNull(),
  organizerId: integer().notNull().references(() => users.id),
  projectId: integer(),
  createdAt: now(),
});
export const volunteerSignups = pgTable("volunteer_signups", {
  id: serial().primaryKey(),
  oppId: integer().notNull().references(() => volunteerOpps.id, { onDelete: "cascade" }),
  userId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  status: text().$type<"signed_up" | "completed" | "cancelled">().notNull().default("signed_up"),
  hoursLogged: integer(),
  remindedAt: ts(),
  createdAt: now(),
}, (t) => [uniqueIndex().on(t.oppId, t.userId)]);

export const achievements = pgTable("achievements", {
  id: serial().primaryKey(),
  code: text().notNull().unique(),
  name: text().notNull(),
  description: text().notNull(),
  icon: text().notNull(),
});
export const userAchievements = pgTable("user_achievements", {
  userId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  achievementId: integer().notNull().references(() => achievements.id, { onDelete: "cascade" }),
  awardedAt: now(),
}, (t) => [primaryKey({ columns: [t.userId, t.achievementId] })]);
export const appreciations = pgTable("appreciations", {
  id: serial().primaryKey(),
  fromUserId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  toUserId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  message: text().notNull(),
  createdAt: now(),
});

export const notifications = pgTable("notifications", {
  id: serial().primaryKey(),
  userId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text().notNull(),
  title: text().notNull(),
  body: text(),
  link: text(),
  readAt: ts(),
  createdAt: now(),
}, (t) => [index().on(t.userId, t.createdAt)]);

export const reports = pgTable("reports", {
  id: serial().primaryKey(),
  reporterId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  targetType: text().$type<"post" | "comment" | "provider" | "review" | "user" | "message" | "poll">().notNull(),
  targetId: integer().notNull(),
  reason: text().notNull(),
  status: text().$type<"open" | "resolved" | "dismissed">().notNull().default("open"),
  resolvedBy: integer(),
  resolutionNote: text(),
  createdAt: now(),
});

export const auditLog = pgTable("audit_log", {
  id: serial().primaryKey(),
  actorId: integer(),
  action: text().notNull(),
  targetType: text(),
  targetId: integer(),
  details: text(),
  createdAt: now(),
});

export const aiMessages = pgTable("ai_messages", {
  id: serial().primaryKey(),
  userId: integer().notNull().references(() => users.id, { onDelete: "cascade" }),
  role: text().$type<"user" | "assistant">().notNull(),
  content: text().notNull(),
  providerIds: jsonb().$type<number[]>(),
  createdAt: now(),
});
