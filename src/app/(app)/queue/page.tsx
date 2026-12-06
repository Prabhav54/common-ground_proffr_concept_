import type { Metadata } from "next";
import { Crumbs, TopBar } from "@/components/ui";
import { getUserId } from "@/lib/session";
import { requireProfile } from "@/lib/require-profile";
import { currentSender } from "@/modules/accounts";
import { authConfig } from "@/lib/auth/config";
import { loadQueue } from "@/modules/queue";
import { QueueReview } from "@/features/queue/queue-review";
import { profileText } from "@/modules/email-generator/grounding";

export const metadata: Metadata = { title: "Review queue", description: "Read, edit and send your drafts one after another." };

export default async function QueuePage() {
  const { sessionId, profile } = await requireProfile();
  const [items, sender] = await Promise.all([loadQueue(sessionId, profile.facts), getUserId().then(currentSender)]);
  const userAllowed = profileText(profile.facts);

  return (
    <div className="flex h-screen flex-col">
      <TopBar>
        <Crumbs items={[{ label: "Review queue" }]} />
      </TopBar>
      <QueueReview key={items.map((i) => i.id).join(",")} items={items} sender={sender} canConnect={authConfig().enabled} userAllowed={userAllowed} />
    </div>
  );
}
