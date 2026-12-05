import { getSessionId } from "@/lib/session";
import { handleRouteError } from "@/lib/http";
import { listOutreach, saveDraft } from "@/modules/outreach";
import { saveDraftInputSchema } from "@/types/outreach";

export async function GET() {
  try {
    return Response.json({ items: await listOutreach(await getSessionId()) });
  } catch (err) {
    return handleRouteError(err);
  }
}

/** Saves (or updates) the draft for one founder. */
export async function POST(request: Request) {
  try {
    const sessionId = await getSessionId();
    const input = saveDraftInputSchema.parse(await request.json());
    const id = await saveDraft(sessionId, input);
    return Response.json({ id });
  } catch (err) {
    return handleRouteError(err);
  }
}
