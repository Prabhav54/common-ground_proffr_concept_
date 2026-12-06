import { getUserId, getSessionId } from "@/lib/session";
import { handleRouteError, jsonError } from "@/lib/http";
import { getProfile } from "@/modules/profile";
import { getUser, NotConnectedError } from "@/modules/accounts";
import { checkSend, markSent, saveDraft } from "@/modules/outreach";
import { getPersonWithCompany } from "@/modules/directory";
import { sendFromGmail } from "@/modules/gmail";
import { sendInputSchema } from "@/types/outreach";

/**
 * The only route that sends mail, always from the user's own Gmail. A test
 * goes to the user; a founder send needs an explicit confirmation and is
 * recorded in the tracker.
 */
export async function POST(request: Request) {
  try {
    const userId = await getUserId();
    if (!userId) return jsonError("Connect Gmail to send.", 401);
    const sessionId = await getSessionId();
    const { mode, to, confirmed, ...draft } = sendInputSchema.parse(await request.json());
    const [user, profile, found] = await Promise.all([getUser(userId), getProfile(sessionId), getPersonWithCompany(draft.personId)]);
    if (!found) return jsonError("Founder not found.", 404);
    if (!user?.canSend) return jsonError("Connect Gmail to send.", 401);

    const guard = checkSend({ mode, recipient: to, userEmail: user.email, confirmed });
    if (!guard.ok) return jsonError(guard.reason, 422);

    const id = await saveDraft(sessionId, draft);
    try {
      const sent = await sendFromGmail(userId, {
        to: guard.recipient,
        subject: mode === "test" ? `[Test] ${draft.subject}` : draft.subject,
        body: draft.body,
        fromName: profile?.facts.name || user.name,
        fromEmail: user.email,
      });
      if (mode === "founder") await markSent(sessionId, id, { recipient: guard.recipient, messageId: sent.messageId, threadUrl: sent.threadUrl });
      return Response.json({ id, mode, recipient: guard.recipient, threadUrl: sent.threadUrl });
    } catch (err) {
      if (err instanceof NotConnectedError) return jsonError(err.message, 401, { id });
      return jsonError(`The draft is saved, but Gmail didn't accept it: ${(err as Error).message}`, 502, { id });
    }
  } catch (err) {
    return handleRouteError(err);
  }
}
