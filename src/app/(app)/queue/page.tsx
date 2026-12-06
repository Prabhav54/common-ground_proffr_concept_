import type { Metadata } from "next";
import { Crumbs, TopBar } from "@/components/ui";
import { getSessionId } from "@/lib/session";
import { getProfile } from "@/modules/profile";
import { loadQueue } from "@/modules/queue";
import { QueueReview } from "@/features/queue/queue-review";

export const metadata: Metadata = { title: "Review queue" };

export default async function QueuePage() {
  const sessionId = await getSessionId();
  const profile = await getProfile(sessionId);
  const items = await loadQueue(sessionId, profile?.facts ?? null);
  const f = profile?.facts;
  const userAllowed = f
    ? [f.name, ...f.education.map((e) => `${e.institution} ${e.degree ?? ""} ${e.field ?? ""}`), ...f.targetRoles].join(" ")
    : "";

  return (
    <div className="flex h-screen flex-col">
      <TopBar actions={<span className="text-xs text-muted">Drafts wait here until you send, skip or discard them</span>}>
        <Crumbs items={[{ label: "Review queue" }]} />
      </TopBar>
      <QueueReview key={items.map((i) => i.id).join(",")} items={items} testEmail={profile?.testEmail ?? null} userAllowed={userAllowed} />
    </div>
  );
}
