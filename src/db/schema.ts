import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
import type { ProfileFacts } from "@/types/profile";
import type { FactUsed } from "@/types/outreach";

export const companies = sqliteTable("companies", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  domain: text("domain"),
  domainVerified: integer("domain_verified", { mode: "boolean" }).notNull().default(false),
  sector: text("sector").notNull(),
  stage: text("stage").notNull(),
  stageRaw: text("stage_raw").notNull(),
  raise: text("raise").notNull(),
  roundDate: text("round_date").notNull(),
  investors: text("investors").notNull(),
  product: text("product").notNull(),
  city: text("city"),
  hqNote: text("hq_note").notNull(),
  bestFitRole: text("best_fit_role").notNull(),
  hook: text("hook").notNull(),
  whyMe: text("why_me").notNull(),
  teardownIdea: text("teardown_idea").notNull(),
  contactHint: text("contact_hint").notNull(),
  listDay: integer("list_day"),
  topPick: integer("top_pick"),
  milestones: text("milestones", { mode: "json" }).$type<string[]>().notNull(),
  sources: text("sources", { mode: "json" }).$type<string[]>().notNull(),
  researchStatus: text("research_status").notNull(),
});

export const people = sqliteTable(
  "people",
  {
    id: text("id").primaryKey(),
    companyId: text("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    role: text("role").notNull(),
    education: text("education", { mode: "json" }).$type<string[]>().notNull(),
    priorCompanies: text("prior_companies", { mode: "json" }).$type<string[]>().notNull(),
    notable: text("notable", { mode: "json" }).$type<string[]>().notNull(),
    sources: text("sources", { mode: "json" }).$type<string[]>().notNull(),
  },
  (t) => [index("people_company_idx").on(t.companyId)],
);

export const emailChecks = sqliteTable("email_checks", {
  domain: text("domain").primaryKey(),
  result: text("result", { mode: "json" }).notNull(),
  checkedAt: text("checked_at").notNull(),
});

export const profiles = sqliteTable("profiles", {
  sessionId: text("session_id").primaryKey(),
  rawText: text("raw_text").notNull().default(""),
  facts: text("facts", { mode: "json" }).$type<ProfileFacts>().notNull(),
  testEmail: text("test_email"),
  updatedAt: text("updated_at").notNull(),
});

export const outreach = sqliteTable(
  "outreach",
  {
    id: text("id").primaryKey(),
    sessionId: text("session_id").notNull(),
    personId: text("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    subject: text("subject").notNull(),
    body: text("body").notNull(),
    tone: text("tone").notNull(),
    kind: text("kind").notNull(),
    provider: text("provider").notNull(),
    factsUsed: text("facts_used", { mode: "json" }).$type<FactUsed[]>().notNull(),
    testRecipient: text("test_recipient"),
    previewUrl: text("preview_url"),
    messageId: text("message_id"),
    sentAt: text("sent_at"),
    followUpOn: text("follow_up_on"),
    notes: text("notes").notNull().default(""),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (t) => [index("outreach_session_idx").on(t.sessionId)],
);

/** Signed-in users. The Gmail refresh token is encrypted with AUTH_SECRET before it is stored. */
export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  name: text("name").notNull().default(""),
  picture: text("picture"),
  refreshToken: text("refresh_token"),
  accessToken: text("access_token"),
  accessExpiresAt: integer("access_expires_at"),
  canSend: integer("can_send", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export type UserRow = typeof users.$inferSelect;
export type CompanyRow = typeof companies.$inferSelect;
export type PersonRow = typeof people.$inferSelect;
export type OutreachRow = typeof outreach.$inferSelect;
