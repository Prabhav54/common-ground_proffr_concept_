import type { DraftKind, Tone } from "@/types/outreach";
import type { EmailContext } from "./facts";
import { profileText, unbackedOffers, unsupportedTerms } from "./grounding";
import { ollamaAvailable, rewriteWithOllama } from "./ollama";
import { renderTemplate, wordCount, MAX_WORDS } from "./template";
import type { Draft } from "./types";

export type { Draft } from "./types";
export type { EmailContext, EmailCompany, EmailPerson } from "./facts";
export { collectFacts } from "./facts";
export { renderTemplate, wordCount, MAX_WORDS } from "./template";
export { unsupportedTerms } from "./grounding";

export type GeneratorOptions = { ollamaBaseUrl?: string; ollamaModel?: string };

/** Text the draft is allowed to draw names and numbers from. */
function allowedCorpus(ctx: EmailContext, draft: Draft): string {
  return [
    draft.factsUsed.map((f) => f.text).join(" "),
    ctx.person.name,
    ctx.company.name,
    ctx.profile.name,
    ctx.profile.education.map((e) => `${e.institution} ${e.degree ?? ""} ${e.field ?? ""}`).join(" "),
    ctx.profile.targetRoles.join(" "),
    ctx.company.bestFitRole,
    draft.subject,
  ].join(" ");
}

/**
 * Template first, always. If a local Ollama model is reachable, it rewrites
 * the template; the rewrite is kept only if it passes the grounding check and
 * the word limit. Any failure falls back to the template with a note.
 */
export async function generateDraft(
  ctx: EmailContext,
  tone: Tone,
  kind: DraftKind,
  opts: GeneratorOptions = {},
): Promise<Draft> {
  const template = renderTemplate(ctx, tone, kind);
  if (!opts.ollamaBaseUrl || !(await ollamaAvailable(opts.ollamaBaseUrl))) return template;

  try {
    const rewrite = await rewriteWithOllama(opts.ollamaBaseUrl, opts.ollamaModel ?? "qwen2.5:7b-instruct", template, tone);
    const flagged = unsupportedTerms(`${rewrite.subject} ${rewrite.body}`, allowedCorpus(ctx, template));
    if (flagged.length > 0) {
      return { ...template, note: `Local model added unsupported terms (${flagged.slice(0, 4).join(", ")}); kept the template.` };
    }
    const offers = unbackedOffers(rewrite.body, profileText(ctx.profile));
    if (offers.length > 0) {
      return { ...template, note: "Local model offered work your profile doesn't show; kept the template." };
    }
    const words = wordCount(rewrite.body);
    if (words > MAX_WORDS + 15) {
      return { ...template, note: `Local model draft ran to ${words} words; kept the template.` };
    }
    return { ...template, subject: rewrite.subject, body: rewrite.body, provider: "ollama", wordCount: words };
  } catch (err) {
    return { ...template, note: `Local model unavailable (${(err as Error).message}); used the template.` };
  }
}
