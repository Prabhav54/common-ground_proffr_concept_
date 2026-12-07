import type { ProfileFacts } from "@/types/profile";
import { hiringFor } from "@/modules/hiring";
import { likelyRoles } from "@/modules/matching";
import type { EmailContext } from "@/modules/email-generator";
import { getPersonWithCompany, matchForPerson } from "./index";

/** Everything the email writer needs for one founder, or null if the id is unknown. */
export async function buildEmailContext(profile: ProfileFacts, personId: string): Promise<EmailContext | null> {
  const found = await getPersonWithCompany(personId);
  if (!found) return null;
  const match = await matchForPerson(profile, personId);
  const { person, company } = found;
  return {
    profile,
    reasons: match?.reasons ?? [],
    person: { name: person.name, role: person.role, sources: person.sources },
    company: {
      name: company.name,
      product: company.product,
      raise: company.raise,
      roundDate: company.roundDate,
      stageRaw: company.stageRaw,
      bestFitRole: likelyRoles({ ...company, openRoles: hiringFor(company.id)?.roles }).roles[0] ?? "",
      teardownIdea: company.teardownIdea,
      milestones: company.milestones,
      sources: company.sources,
    },
  };
}
