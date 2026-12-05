import { z } from "zod";
import { getSessionId } from "@/lib/session";
import { handleRouteError, jsonError } from "@/lib/http";
import { getProfile, saveProfile, setTestEmail } from "@/modules/profile";
import { checkTestAddress } from "@/modules/outreach";
import { companyDomains } from "@/modules/directory";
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

const patchSchema = z.object({ testEmail: z.string().trim().max(200) });

export async function PATCH(request: Request) {
  try {
    const sessionId = await getSessionId();
    const { testEmail } = patchSchema.parse(await request.json());
    const check = checkTestAddress(testEmail, await companyDomains());
    if (!check.ok) return jsonError(check.reason, 422);
    await setTestEmail(sessionId, testEmail.toLowerCase());
    return Response.json({ ok: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
