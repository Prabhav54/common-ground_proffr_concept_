import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { getSessionId } from "@/lib/session";
import { getProfile } from "@/modules/profile";
import { OnboardingFlow } from "@/features/onboarding/onboarding-flow";

export const metadata: Metadata = { title: "Your background" };

export default async function OnboardingPage() {
  const profile = await getProfile(await getSessionId());
  return (
    <>
      <PageHeader
        title="Your background"
        description="Upload your resume and say what you want. The parser is rule-based: it pulls out only what is written, and you can correct every fact."
      />
      <OnboardingFlow
        initialFacts={profile?.facts ?? null}
        initialRawText={profile?.rawText ?? ""}
        initialTestEmail={profile?.testEmail ?? ""}
      />
    </>
  );
}
