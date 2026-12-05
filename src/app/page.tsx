import { redirect } from "next/navigation";
import { getSessionId } from "@/lib/session";
import { getProfile } from "@/modules/profile";

export default async function Home() {
  const profile = await getProfile(await getSessionId());
  redirect(profile ? "/discover" : "/onboarding");
}
