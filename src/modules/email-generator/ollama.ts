import { z } from "zod";
import type { Tone } from "@/types/outreach";
import { TONE_LABELS } from "@/types/outreach";
import type { Draft } from "./types";

const rewriteSchema = z.object({ subject: z.string().min(3).max(140), body: z.string().min(20).max(1500) });

export async function ollamaAvailable(baseUrl: string): Promise<boolean> {
  try {
    const res = await fetch(`${baseUrl}/api/tags`, { signal: AbortSignal.timeout(1500) });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Asks a local open-source model to rewrite the template draft. The model only
 * sees the draft and the allowed facts, and its output still goes through the
 * grounding check before it is used.
 */
export async function rewriteWithOllama(
  baseUrl: string,
  model: string,
  draft: Draft,
  tone: Tone,
): Promise<{ subject: string; body: string }> {
  const facts = draft.factsUsed.map((f) => `- ${f.text}`).join("\n");
  const prompt = [
    "Rewrite this cold email so it reads naturally. Rules:",
    `- Tone: ${TONE_LABELS[tone]}. Plain, specific, no flattery, no exclamation marks.`,
    "- Keep it under 120 words in the body. Keep the greeting and sign-off.",
    "- Use ONLY the facts listed. Do not add names, numbers, companies, schools or claims that are not in them.",
    "- Never write 'I hope this email finds you well', 'passionate', 'leverage' or 'synergy'.",
    'Return JSON: {"subject": string, "body": string}.',
    "",
    "Facts:",
    facts,
    "",
    `Subject: ${draft.subject}`,
    "Body:",
    draft.body,
  ].join("\n");

  const res = await fetch(`${baseUrl}/api/generate`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ model, prompt, stream: false, format: "json", options: { temperature: 0.3 } }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) throw new Error(`Ollama returned ${res.status}`);
  const data = (await res.json()) as { response?: string };
  return rewriteSchema.parse(JSON.parse(data.response ?? "{}"));
}
