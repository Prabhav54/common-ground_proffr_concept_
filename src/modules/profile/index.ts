import type { OnboardingAnswers, ProfileFacts } from "@/types/profile";
import { parseFacts } from "./parse-facts";

export { extractPdfText, cleanText, ResumeReadError, MAX_PDF_BYTES } from "./extract-text";
export { parseFacts } from "./parse-facts";

/** Parses resume text and layers the onboarding answers on top. */
export function buildProfile(text: string, answers: OnboardingAnswers): ProfileFacts {
  const facts = parseFacts(text);
  return {
    ...facts,
    targetRoles: answers.targetRoles,
    preferredSectors: answers.preferredSectors,
    preferredStages: answers.preferredStages,
    preferredCities: answers.preferredCities,
    openToRelocate: answers.openToRelocate,
    hometown: answers.hometown,
    interests: [...new Set([...facts.interests, ...answers.interests])],
  };
}
export { getProfile, saveProfile, setTestEmail, type StoredProfile } from "./store";
