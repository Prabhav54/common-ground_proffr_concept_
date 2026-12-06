import type { Metadata } from "next";
import { Crumbs, TopBar } from "@/components/ui";
import { getSessionId, getUserId } from "@/lib/session";
import { authConfig } from "@/lib/auth/config";
import { currentSender } from "@/modules/accounts";
import { Notice } from "@/components/ui";
import { getProfile } from "@/modules/profile";
import { OnboardingFlow } from "@/features/onboarding/onboarding-flow";

export const metadata: Metadata = { title: "Your background", description: "Upload your resume and say what you're looking for." };

const AUTH_ERRORS: Record<string, string> = {
  unavailable: "Google sign-in isn't available right now.",
  cancelled: "Sign-in was cancelled.",
  expired: "Sign-in took too long. Try again.",
  mismatch: "Sign-in couldn't be verified. Try again.",
  unverified: "That Google account's email isn't verified.",
  failed: "Google sign-in failed. Try again.",
};

export default async function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  const { auth } = (await searchParams) as { auth?: string };
  const [profile, sender] = await Promise.all([getProfile(await getSessionId()), getUserId().then(currentSender)]);

  return (
    <>
      <TopBar>
        <Crumbs items={[{ label: "Your background" }]} />
      </TopBar>
      <div className="px-4 pb-10 pt-8 md:px-8">
        <header className="mb-8 max-w-5xl">
          <div>
            <h1 className="font-display text-[36px] leading-[1.05] md:text-[48px]">Start with your resume.</h1>
            <p className="mt-3 max-w-xl text-[14px] text-muted">
              We read your college, internships, projects and skills, and you tell us what you&apos;re looking for. You can fix every fact before anything is
              ranked or written.
            </p>
          </div>
        </header>

        {auth && AUTH_ERRORS[auth] && <div className="mb-6 max-w-5xl"><Notice tone="warn">{AUTH_ERRORS[auth]}</Notice></div>}
        <OnboardingFlow
          initialFacts={profile?.facts ?? null}
          initialRawText={profile?.rawText ?? ""}
          sender={sender}
          authEnabled={authConfig().enabled}
        />
      </div>
    </>
  );
}
