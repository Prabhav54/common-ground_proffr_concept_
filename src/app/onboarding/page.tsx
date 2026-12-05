import type { Metadata } from "next";
import { Crumbs, TopBar } from "@/components/ui";
import { getSessionId } from "@/lib/session";
import { getProfile } from "@/modules/profile";
import { loadDirectory } from "@/modules/directory";
import { OnboardingFlow } from "@/features/onboarding/onboarding-flow";

export const metadata: Metadata = { title: "Your background" };

export default async function OnboardingPage() {
  const [profile, { companies, people }] = await Promise.all([getProfile(await getSessionId()), loadDirectory()]);
  const researched = companies.filter((c) => c.researchStatus === "researched").length;

  return (
    <>
      <TopBar>
        <Crumbs items={[{ label: "Your background" }]} />
      </TopBar>
      <div className="px-8 pb-10 pt-8">
        <header className="mb-8 grid max-w-5xl gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight">
              Cold emails work when there&apos;s
              <br />
              <span className="text-accent">a real reason</span> to write.
            </h1>
            <p className="mt-3 max-w-xl text-[14px] text-muted">
              Give it your resume and what you want. It finds the founders you share something with, a college, an employer or the
              kind of work you&apos;ve done, and writes a short email using only facts you can stand behind.
            </p>
          </div>
          <dl className="flex gap-6 rounded-lg border border-line bg-card px-5 py-4">
            <div>
              <dt className="text-xs text-muted">founders</dt>
              <dd className="text-3xl font-semibold tabular-nums">{people.length}</dd>
            </div>
            <div className="w-px bg-line" />
            <div>
              <dt className="text-xs text-muted">startups</dt>
              <dd className="text-3xl font-semibold tabular-nums">{companies.length}</dd>
            </div>
            <div className="w-px bg-line" />
            <div>
              <dt className="text-xs text-muted">researched</dt>
              <dd className="text-3xl font-semibold tabular-nums">{researched}</dd>
            </div>
          </dl>
        </header>

        <OnboardingFlow
          initialFacts={profile?.facts ?? null}
          initialRawText={profile?.rawText ?? ""}
          initialTestEmail={profile?.testEmail ?? ""}
        />
      </div>
    </>
  );
}
