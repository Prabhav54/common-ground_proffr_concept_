import type { Metadata } from "next";
import { Crumbs, TopBar } from "@/components/ui";
import { requireProfile } from "@/lib/require-profile";
import { listOutreach } from "@/modules/outreach";
import { TrackerTable } from "@/features/tracker/tracker-table";

export const metadata: Metadata = { title: "Outreach", description: "Every email you sent, with follow-ups due." };

export default async function TrackerPage() {
  const { sessionId } = await requireProfile();
  const items = await listOutreach(sessionId);
  return (
    <>
      <TopBar>
        <Crumbs items={[{ label: "Outreach" }]} />
      </TopBar>
      <div className="px-4 pb-10 pt-6 md:px-8">
        <h1 className="font-display text-[40px] leading-tight">Your outreach</h1>
        <p className="mb-5 mt-1 max-w-2xl text-[13px] text-muted">
          Drafts and test sends. Follow-ups come due five days after a send.
        </p>
        <TrackerTable items={items} />
      </div>
    </>
  );
}
