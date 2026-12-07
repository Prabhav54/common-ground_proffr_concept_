import type { Metadata } from "next";
import { likelyRoles } from "@/modules/matching";
import { requireProfile } from "@/lib/require-profile";
import { rankDirectory } from "@/modules/directory";
import { listOutreach } from "@/modules/outreach";
import { hiringFor } from "@/modules/hiring";
import { DiscoverBoard } from "@/features/discover/discover-board";
import type { DiscoverRow } from "@/features/discover/types";

export const metadata: Metadata = { title: "People", description: "Founders ranked by what you share with them." };

export default async function DiscoverPage() {
  const { sessionId, profile } = await requireProfile();
  const [outreach, ranked] = await Promise.all([listOutreach(sessionId), rankDirectory(profile.facts)]);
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
      bestFitRole: likelyRoles({ ...r.company, openRoles: hiringFor(r.company.id)?.roles }).roles.slice(0, 3).join(", "),
      hook: r.company.hook,
      domain: r.company.domain,
    },
    hiring: (() => {
      const h = hiringFor(r.company.id);
      return h && h.careersUrl ? { careersUrl: h.careersUrl, roles: h.roles.map((x) => ({ title: x.title, url: x.url })) } : null;
    })(),
  }));

  return <DiscoverBoard rows={rows} profileName={profile.facts.name || null} hasProfile />;
}
