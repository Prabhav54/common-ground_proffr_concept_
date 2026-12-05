import { z } from "zod";
import { handleRouteError, jsonError } from "@/lib/http";
import { getPersonWithCompany, verifyPersonEmail } from "@/modules/directory";

const bodySchema = z.object({
  personId: z.string().min(1),
  fresh: z.boolean().default(false),
  /** Optional: a real address the user found for someone else at the company. */
  evidence: z.object({ email: z.email(), name: z.string().min(2) }).optional(),
});

export async function POST(request: Request) {
  try {
    const { personId, fresh, evidence } = bodySchema.parse(await request.json());
    const found = await getPersonWithCompany(personId);
    if (!found) return jsonError("Founder not found.", 404);
    if (!found.company.domain) return jsonError("No company domain on file, so there is nothing to check.", 422);
    const result = await verifyPersonEmail(found.person, found.company.domain, {
      fresh,
      evidence: evidence ? [evidence] : [],
    });
    return Response.json({ domainVerified: found.company.domainVerified, ...result });
  } catch (err) {
    return handleRouteError(err);
  }
}
