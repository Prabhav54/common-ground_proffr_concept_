import { z } from "zod";

export const TONES = ["direct", "curious", "builder"] as const;
export type Tone = (typeof TONES)[number];
export const TONE_LABELS: Record<Tone, string> = {
  direct: "Direct",
  curious: "Curious",
  builder: "Builder-to-builder",
};

export const DRAFT_KINDS = ["outreach", "follow_up", "thank_you"] as const;
export type DraftKind = (typeof DRAFT_KINDS)[number];

export const OUTREACH_STATUSES = [
  "draft",
  "sent",
  "test_sent",
  "replied",
  "follow_up_due",
  "archived",
] as const;
export type OutreachStatus = (typeof OUTREACH_STATUSES)[number];
export const STATUS_LABELS: Record<OutreachStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  test_sent: "Test sent",
  replied: "Replied",
  follow_up_due: "Follow-up due",
  archived: "Archived",
};

/** A single fact an email is allowed to rely on, with where it came from. */
export const factUsedSchema = z.object({
  key: z.string(),
  side: z.enum(["you", "them", "company"]),
  text: z.string(),
  source: z.string().optional(),
});
export type FactUsed = z.infer<typeof factUsedSchema>;

export const generateEmailInputSchema = z.object({
  personId: z.string(),
  tone: z.enum(TONES).default("direct"),
  kind: z.enum(DRAFT_KINDS).default("outreach"),
});

export const saveDraftInputSchema = z.object({
  personId: z.string(),
  subject: z.string().min(1).max(160),
  body: z.string().min(1).max(4000),
  tone: z.enum(TONES),
  kind: z.enum(DRAFT_KINDS),
  provider: z.string(),
  factsUsed: z.array(factUsedSchema),
});

export const sendInputSchema = saveDraftInputSchema.extend({
  mode: z.enum(["test", "founder"]),
  to: z.string().max(200).default(""),
  confirmed: z.boolean().default(false),
});

export const updateOutreachInputSchema = z.object({
  status: z.enum(OUTREACH_STATUSES).optional(),
  notes: z.string().max(2000).optional(),
  followUpOn: z.string().nullable().optional(),
});
