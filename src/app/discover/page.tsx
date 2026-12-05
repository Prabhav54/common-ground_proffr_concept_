import type { Metadata } from "next";
import { ButtonLink, Notice, PageHeader } from "@/components/ui";
import { getSessionId } from "@/lib/session";
import { getProfile } from "@/modules/profile";
import { rankDirectory } from "@/modules/directory";
import { DiscoverTable } from "@/features/discover/discover-table";
import type { DiscoverRow } from "@/features/discover/types";

export const metadata: Metadata = { title: "People" };

export default async function DiscoverPage() {
  const profile = await getProfile(await getSessionId());
  const ranked = await rankDirectory(profile?.facts ?? null);
  const rows: DiscoverRow[] = ranked.map((r) => ({
    rank: r.rank,
    score: r.score,
    reasons: r.reasons,
    person: r.person && { id: r.person.id, name: r.person.name, role: r.person.role },
    company: {
      id: r.company.id,
      name: r.company.name,
      sector: r.company.sector,
      stage: r.company.stage,
      stageRaw: r.company.stageRaw,
      city: r.company.city,
      product: r.company.product,
      raise: r.company.raise,
    },
  }));
  const withPersonal = ranked.filter((r) => r.reasons.some((x) => x.kind === "school" || x.kind === "company")).length;

  return (
    <>
      <PageHeader
        title="People"
        description={
          profile
            ? `Ranked against ${profile.facts.name || "your profile"}. Each score is the sum of the reasons shown; hover a reason for the evidence. ${withPersonal > 0 ? `${withPersonal} people share a school or employer with you.` : "Nobody in the set shares your school or an employer, so ranking leans on your work and preferences."}`
            : "Ranked alphabetically until you add your background."
        }
        actions={profile && <ButtonLink href="/onboarding">Edit background</ButtonLink>}
      />
      {!profile && (
        <div className="mb-4">
          <Notice tone="warn">
            No profile yet. <a href="/onboarding" className="underline">Add your background</a> to rank people by real overlap.
          </Notice>
        </div>
      )}
      <DiscoverTable rows={rows} />
    </>
  );
}
