import { z } from "zod";
import { getSessionId } from "@/lib/session";
import { handleRouteError, jsonError } from "@/lib/http";
import { isEmail, markSent, saveDraft } from "@/modules/outreach";
import { saveDraftInputSchema } from "@/types/outreach";

const schema = saveDraftInputSchema.extend({ to: z.string().max(200) });

/**
 * Records an email the user sent themselves from Gmail's compose window, so
 * the tracker and follow-up date work the same as an in-app send.
 */
export async function POST(request: Request) {
  try {
    const sessionId = await getSessionId();
    const { to, ...draft } = schema.parse(await request.json());
    if (!isEmail(to)) return jsonError("Enter a valid email address for the founder.", 422);
    const id = await saveDraft(sessionId, draft);
    await markSent(sessionId, id, { recipient: to.trim().toLowerCase(), messageId: "", threadUrl: null });
    return Response.json({ id, mode: "founder", recipient: to.trim().toLowerCase(), threadUrl: null });
  } catch (err) {
    return handleRouteError(err);
  }
}
