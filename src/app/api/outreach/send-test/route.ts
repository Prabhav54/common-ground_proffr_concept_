import { getSessionId } from "@/lib/session";
import { handleRouteError, jsonError } from "@/lib/http";
import { getProfile } from "@/modules/profile";
import { checkRecipient, markTestSent, saveDraft, sendMail } from "@/modules/outreach";
import { companyDomains, getPersonWithCompany } from "@/modules/directory";
import { generateCandidates } from "@/modules/email-verifier";
import { sendTestInputSchema } from "@/types/outreach";

/**
 * The only route that sends mail. It saves the draft, runs the send guard,
 * and sends to the user's own test address. Real founders are never emailed.
 */
export async function POST(request: Request) {
  try {
    const sessionId = await getSessionId();
    const { testRecipient, ...draft } = sendTestInputSchema.parse(await request.json());
    const [profile, found, domains] = await Promise.all([
      getProfile(sessionId),
      getPersonWithCompany(draft.personId),
      companyDomains(),
    ]);
    if (!found) return jsonError("Founder not found.", 404);

    const generated = found.company.domain ? generateCandidates(found.person.name, found.company.domain).map((c) => c.address) : [];
    const guard = checkRecipient({
      recipient: testRecipient,
      declaredTestEmail: profile?.testEmail ?? null,
      blockedDomains: domains,
      generatedAddresses: generated,
    });
    if (!guard.ok) return jsonError(guard.reason, 403);

    const id = await saveDraft(sessionId, draft);
    let sent;
    try {
      sent = await sendMail(testRecipient, draft.subject, draft.body);
    } catch (err) {
      const reason = (err as { code?: string }).code ?? (err as Error).message;
      return jsonError(`The draft is saved, but the mail server could not be reached (${reason}). Try again in a minute.`, 502, { id });
    }
    await markTestSent(sessionId, id, { testRecipient, messageId: sent.messageId, previewUrl: sent.previewUrl });
    return Response.json({ id, ...sent });
  } catch (err) {
    return handleRouteError(err);
  }
}
