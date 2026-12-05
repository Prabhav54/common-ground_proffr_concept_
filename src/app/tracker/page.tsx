import type { Metadata } from "next";
import { Crumbs, TopBar } from "@/components/ui";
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
      <TopBar>
        <Crumbs items={[{ label: "Drafts and sends" }]} />
      </TopBar>
      <div className="px-8 pb-10 pt-6">
        <h1 className="text-2xl font-semibold tracking-tight">Your outreach</h1>
        <p className="mb-5 mt-1 max-w-2xl text-[13px] text-muted">
          Every draft you save and every test you send. A follow-up date lands five days after a test send and flips to &ldquo;Follow-up due&rdquo; when it
          passes. Test mail goes through {mode === "smtp" ? "your SMTP account" : "Ethereal, which captures it and delivers nothing"}.
        </p>
        <TrackerTable items={items} />
      </div>
    </>
  );
}
