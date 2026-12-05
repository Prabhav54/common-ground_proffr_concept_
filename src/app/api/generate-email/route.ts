import { getSessionId } from "@/lib/session";
import { env } from "@/lib/env";
import { handleRouteError, jsonError } from "@/lib/http";
import { getProfile } from "@/modules/profile";
import { buildEmailContext } from "@/modules/directory/email-context";
import { generateDraft } from "@/modules/email-generator";
import { generateEmailInputSchema } from "@/types/outreach";

export async function POST(request: Request) {
  try {
    const sessionId = await getSessionId();
    const input = generateEmailInputSchema.parse(await request.json());
    const profile = await getProfile(sessionId);
    if (!profile) return jsonError("Add your background first.", 409);
    const ctx = await buildEmailContext(profile.facts, input.personId);
    if (!ctx) return jsonError("Founder not found.", 404);
    const e = env();
    const draft = await generateDraft(ctx, input.tone, input.kind, {
      ollamaBaseUrl: e.OLLAMA_BASE_URL,
      ollamaModel: e.OLLAMA_MODEL,
    });
    return Response.json(draft);
  } catch (err) {
    return handleRouteError(err);
  }
}
