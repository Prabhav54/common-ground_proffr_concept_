import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/legal-page";

export const metadata: Metadata = { title: "Terms", description: "The terms for using Common Ground." };

export default function TermsPage() {
  return (
    <LegalPage title="Terms" updated="7 December 2026">
      <p>By using Common Ground you agree to these terms. They are short on purpose.</p>

      <h2>Your emails are yours</h2>
      <p>
        You write, review and send every email. You are responsible for what it says and who it goes to. Send only to people you have a genuine reason to contact, and
        stop if someone asks you to.
      </p>

      <h2>No spam</h2>
      <ul>
        <li>Don&apos;t use the app for bulk or automated mailing, or to send anything misleading.</li>
        <li>Don&apos;t claim experience, offers or connections you don&apos;t have. The app flags claims your profile doesn&apos;t back; don&apos;t send them anyway.</li>
        <li>Follow Gmail&apos;s sending limits and policies.</li>
      </ul>

      <h2>Data accuracy</h2>
      <p>
        Company and founder details come from public sources and may be out of date. Suggested email addresses are educated guesses from the company&apos;s email
        format, not verified mailboxes. Check before you send.
      </p>

      <h2>Availability</h2>
      <p>The service is provided as is, without warranties. We may change or stop it, and update these terms; the date above shows the latest version.</p>
    </LegalPage>
  );
}
