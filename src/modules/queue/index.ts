import type { ProfileFacts } from "@/types/profile";
import type { FactUsed, OutreachStatus, Tone } from "@/types/outreach";
import { rankDirectory } from "@/modules/directory";
import { buildEmailContext } from "@/modules/directory/email-context";
import { generateDraft, type GeneratorOptions } from "@/modules/email-generator";
import { getOutreachForPerson, listOutreach, saveDraft } from "@/modules/outreach";
import { hiringFor } from "@/modules/hiring";
import type { MatchReason } from "@/modules/matching";
import { generateCandidates } from "@/modules/email-verifier";

export const MAX_BATCH = 25;

export type BatchResult = { drafted: string[]; kept: string[]; skipped: { personId: string; reason: string }[] };

/**
 * Writes first-email drafts for several founders at once, so they can be
 * reviewed one after another. It never overwrites: an existing draft is kept
 * (it may have your edits) and anyone already contacted is skipped.
 */
export async function draftBatch(
  sessionId: string,
  profile: ProfileFacts,
  personIds: string[],
  tone: Tone,
  opts: GeneratorOptions = {},
): Promise<BatchResult> {
  const result: BatchResult = { drafted: [], kept: [], skipped: [] };
  for (const personId of [...new Set(personIds)].slice(0, MAX_BATCH)) {
    const existing = await getOutreachForPerson(sessionId, personId);
    if (existing) {
      if (existing.status === "draft") result.kept.push(personId);
      else result.skipped.push({ personId, reason: "already contacted" });
      continue;
    }
    const ctx = await buildEmailContext(profile, personId);
    if (!ctx) {
      result.skipped.push({ personId, reason: "founder not found" });
      continue;
    }
    const draft = await generateDraft(ctx, tone, "outreach", opts);
    await saveDraft(sessionId, {
      personId,
      subject: draft.subject,
      body: draft.body,
      tone,
      kind: "outreach",
      provider: draft.provider,
      factsUsed: draft.factsUsed,
    });
    result.drafted.push(personId);
  }
  return result;
}

export type QueueItem = {
  id: string;
  personId: string;
  personName: string;
  personRole: string;
  companyName: string;
  status: OutreachStatus;
  subject: string;
  body: string;
  tone: Tone;
  provider: string;
  factsUsed: FactUsed[];
  score: number;
  reasons: MatchReason[];
  education: string[];
  priorCompanies: string[];
  product: string;
  raise: string;
  stageRaw: string;
  roundDate: string;
  city: string | null;
  openRoles: { title: string; url: string }[];
  careersUrl: string | null;
  /** Best-guess founder address from the company's email pattern; the user can change it. */
  suggestedTo: string;
};

/** Every unsent draft, in match order, with what the reviewer needs beside the email. */
export async function loadQueue(sessionId: string, profile: ProfileFacts | null): Promise<QueueItem[]> {
  const [outreach, ranked] = await Promise.all([listOutreach(sessionId), rankDirectory(profile)]);
  const rowByPerson = new Map(ranked.filter((r) => r.person).map((r) => [r.person!.id, r]));
  const drafts = outreach.filter((o) => o.status === "draft");
  const full = await Promise.all(drafts.map((o) => getOutreachForPerson(sessionId, o.personId)));

  return drafts
    .map((o, i) => {
      const row = rowByPerson.get(o.personId);
      const saved = full[i];
      if (!row || !row.person || !saved) return null;
      const hiring = hiringFor(row.company.id);
      const item: QueueItem = {
        id: o.id,
        personId: o.personId,
        personName: row.person.name,
        personRole: row.person.role,
        companyName: row.company.name,
        status: o.status,
        subject: saved.subject,
        body: saved.body,
        tone: saved.tone as Tone,
        provider: saved.provider,
        factsUsed: saved.factsUsed,
        score: row.score,
        reasons: row.reasons,
        education: row.person.education,
        priorCompanies: row.person.priorCompanies,
        product: row.company.product,
        raise: row.company.raise,
        stageRaw: row.company.stageRaw,
        roundDate: row.company.roundDate,
        city: row.company.city,
        openRoles: hiring?.roles.slice(0, 6).map((r) => ({ title: r.title, url: r.url })) ?? [],
        careersUrl: hiring?.careersUrl ?? null,
        suggestedTo: row.company.domain ? (generateCandidates(row.person.name, row.company.domain)[0]?.address ?? "") : "",
      };
      return item;
    })
    .filter((x): x is QueueItem => x !== null)
    .sort((a, b) => b.score - a.score);
}
