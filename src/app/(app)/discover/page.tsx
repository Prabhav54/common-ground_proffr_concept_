import type { Metadata } from "next";
import { getSessionId } from "@/lib/session";
import { getProfile } from "@/modules/profile";
import { rankDirectory } from "@/modules/directory";
import { listOutreach } from "@/modules/outreach";
import { hiringFor } from "@/modules/hiring";
import { DEMO_PROFILE } from "@/modules/directory/demo-profile";
import { DiscoverBoard } from "@/features/discover/discover-board";
import type { DiscoverRow } from "@/features/discover/types";

export const metadata: Metadata = { title: "People" };

export default async function DiscoverPage() {
  const sessionId = await getSessionId();
  const [profile, outreach] = await Promise.all([getProfile(sessionId), listOutreach(sessionId)]);
  // Until someone adds a resume, rank for the example student so the list shows real matches, not 428 blanks.
  const exampleMode = !profile;
  const ranked = await rankDirectory(profile?.facts ?? DEMO_PROFILE);
  const statusByPerson = new Map(outreach.map((o) => [o.personId, o.status]));

  const rows: DiscoverRow[] = ranked.map((r) => ({
    rank: r.rank,
    score: r.score,
    reasons: r.reasons,
    outreachStatus: r.person ? (statusByPerson.get(r.person.id) ?? null) : null,
    person: r.person && {
      id: r.person.id,
      name: r.person.name,
      role: r.person.role,
      education: r.person.education,
      priorCompanies: r.person.priorCompanies,
    },
    company: {
      id: r.company.id,
      name: r.company.name,
      sector: r.company.sector,
      stage: r.company.stage,
      stageRaw: r.company.stageRaw,
      city: r.company.city,
      product: r.company.product,
      raise: r.company.raise,
      roundDate: r.company.roundDate,
      bestFitRole: r.company.bestFitRole,
      hook: r.company.hook,
      domain: r.company.domain,
    },
    hiring: (() => {
      const h = hiringFor(r.company.id);
      return h && h.careersUrl ? { careersUrl: h.careersUrl, roles: h.roles.map((x) => ({ title: x.title, url: x.url })) } : null;
    })(),
  }));

  return <DiscoverBoard rows={rows} profileName={profile?.facts.name || null} hasProfile={!!profile} exampleMode={exampleMode} />;
}
