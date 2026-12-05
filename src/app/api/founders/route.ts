import type { NextRequest } from "next/server";
import { getSessionId } from "@/lib/session";
import { handleRouteError } from "@/lib/http";
import { getProfile } from "@/modules/profile";
import { rankDirectory } from "@/modules/directory";

/** Ranked founders for the current profile. Filters: sector, stage, city, q, researched=1. */
export async function GET(request: NextRequest) {
  try {
    const profile = await getProfile(await getSessionId());
    const p = request.nextUrl.searchParams;
    const q = p.get("q")?.toLowerCase().trim();
    const rows = (await rankDirectory(profile?.facts ?? null)).filter(
      (r) =>
        (!p.get("sector") || r.company.sector === p.get("sector")) &&
        (!p.get("stage") || r.company.stage === p.get("stage")) &&
        (!p.get("city") || r.company.city === p.get("city")) &&
        (p.get("researched") !== "1" || r.person !== null) &&
        (!q || `${r.company.name} ${r.person?.name ?? ""} ${r.company.product}`.toLowerCase().includes(q)),
    );
    return Response.json({
      profileReady: Boolean(profile),
      count: rows.length,
      results: rows.map((r) => ({
        rank: r.rank,
        score: r.score,
        reasons: r.reasons,
        person: r.person && { id: r.person.id, name: r.person.name, role: r.person.role },
        company: { id: r.company.id, name: r.company.name, sector: r.company.sector, stage: r.company.stage, city: r.company.city },
      })),
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
