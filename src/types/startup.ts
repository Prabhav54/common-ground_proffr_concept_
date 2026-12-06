import { z } from "zod";

export const STAGE_BUCKETS = [
  "Pre-Seed",
  "Seed",
  "Pre-Series A",
  "Series A",
  "Series B",
  "Series C+",
  "Growth",
  "Strategic",
  "Other",
  "Undisclosed",
] as const;
export type StageBucket = (typeof STAGE_BUCKETS)[number];

export const SECTORS = [
  "AI & SaaS",
  "AI & Deep Tech",
  "Fintech & Insurance",
  "Health",
  "Quick Commerce",
  "Consumer Brands",
  "Consumer Apps & Gaming",
  "Logistics & Mobility",
  "Climate & Industrial",
] as const;
export type Sector = (typeof SECTORS)[number];

export const personSeedSchema = z.object({
  id: z.string(),
  name: z.string().min(2),
  role: z.string(),
  education: z.array(z.string()),
  priorCompanies: z.array(z.string()),
  notable: z.array(z.string()),
  sources: z.array(z.url()).min(1),
});
export type PersonSeed = z.infer<typeof personSeedSchema>;

export const companySeedSchema = z.object({
  id: z.string(),
  name: z.string(),
  domain: z.string().nullable(),
  domainVerified: z.boolean(),
  sector: z.enum(SECTORS),
  stage: z.enum(STAGE_BUCKETS),
  stageRaw: z.string(),
  raise: z.string(),
  roundDate: z.string(),
  investors: z.string(),
  product: z.string(),
  city: z.string().nullable(),
  hqNote: z.string(),
  bestFitRole: z.string(),
  hook: z.string(),
  whyMe: z.string(),
  teardownIdea: z.string(),
  contactHint: z.string(),
  listDay: z.number().int().nullable(),
  topPick: z.number().int().nullable(),
  milestones: z.array(z.string()),
  sources: z.array(z.url()).min(1),
  researchStatus: z.enum(["researched", "pending"]),
  people: z.array(personSeedSchema),
});
export type CompanySeed = z.infer<typeof companySeedSchema>;

export const startupsFileSchema = z.object({
  generatedAt: z.string(),
  companies: z.array(companySeedSchema),
});
