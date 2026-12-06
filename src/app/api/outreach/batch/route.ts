import { z } from "zod";
import { getSessionId } from "@/lib/session";
import { env } from "@/lib/env";
import { handleRouteError, jsonError } from "@/lib/http";
import { getProfile } from "@/modules/profile";
import { draftBatch, MAX_BATCH } from "@/modules/queue";
import { TONES } from "@/types/outreach";

const inputSchema = z.object({
  personIds: z.array(z.string()).min(1).max(MAX_BATCH),
  tone: z.enum(TONES).default("direct"),
});

/** Drafts first emails for up to 25 founders. Nothing is sent. */
export async function POST(request: Request) {
  try {
    const sessionId = await getSessionId();
    const input = inputSchema.parse(await request.json());
    const profile = await getProfile(sessionId);
    if (!profile) return jsonError("Add your background first.", 409);
    const e = env();
    const result = await draftBatch(sessionId, profile.facts, input.personIds, input.tone, {
      ollamaBaseUrl: e.OLLAMA_BASE_URL,
      ollamaModel: e.OLLAMA_MODEL,
    });
    return Response.json(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
