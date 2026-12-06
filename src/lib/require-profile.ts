import { redirect } from "next/navigation";
import { getSessionId } from "./session";
import { getProfile, type StoredProfile } from "@/modules/profile";

/** Working screens need a profile to rank and write against; without one, start at onboarding. */
export async function requireProfile(): Promise<{ sessionId: string; profile: StoredProfile }> {
  const sessionId = await getSessionId();
  const profile = await getProfile(sessionId);
  if (!profile) redirect("/onboarding");
  return { sessionId, profile };
}
