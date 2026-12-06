import { z } from "zod";
import { getSessionId } from "@/lib/session";
import { handleRouteError } from "@/lib/http";
import { getProfile, saveProfile } from "@/modules/profile";
import { profileFactsSchema } from "@/types/profile";

export async function GET() {
  try {
    const profile = await getProfile(await getSessionId());
    return Response.json({ profile });
  } catch (err) {
    return handleRouteError(err);
  }
}

const putSchema = z.object({ facts: profileFactsSchema, rawText: z.string().max(60_000).optional() });

/** Saves the facts after the user has reviewed and edited them. */
export async function PUT(request: Request) {
  try {
    const sessionId = await getSessionId();
    const { facts, rawText } = putSchema.parse(await request.json());
    await saveProfile(sessionId, facts, rawText);
    return Response.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
