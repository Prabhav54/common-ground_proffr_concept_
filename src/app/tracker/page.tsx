import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { getSessionId } from "@/lib/session";
import { listOutreach } from "@/modules/outreach";
import { mailMode } from "@/modules/outreach/mailer";
import { TrackerTable } from "@/features/tracker/tracker-table";

export const metadata: Metadata = { title: "Outreach" };

export default async function TrackerPage() {
  const items = await listOutreach(await getSessionId());
  const mode = mailMode();
  return (
    <>
      <PageHeader
        title="Outreach"
        description={`Drafts and test sends. A follow-up date is set five days after each test send and turns into "Follow-up due" when it passes. Test mail goes out via ${
          mode === "smtp" ? "your SMTP account" : "Ethereal (captured, never delivered)"
        }.`}
      />
      <TrackerTable items={items} />
    </>
  );
}
