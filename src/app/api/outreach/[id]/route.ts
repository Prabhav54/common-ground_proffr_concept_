import { getSessionId } from "@/lib/session";
import { handleRouteError, jsonError } from "@/lib/http";
import { deleteOutreach, updateOutreach } from "@/modules/outreach";
import { updateOutreachInputSchema } from "@/types/outreach";

export async function PATCH(request: Request, ctx: RouteContext<"/api/outreach/[id]">) {
  try {
    const { id } = await ctx.params;
    const patch = updateOutreachInputSchema.parse(await request.json());
    const ok = await updateOutreach(await getSessionId(), id, patch);
    return ok ? Response.json({ ok }) : jsonError("Not found.", 404);
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/outreach/[id]">) {
  try {
    const { id } = await ctx.params;
    const ok = await deleteOutreach(await getSessionId(), id);
    return ok ? Response.json({ ok }) : jsonError("Not found.", 404);
  } catch (err) {
    return handleRouteError(err);
  }
}
