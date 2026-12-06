import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/legal-page";

export const metadata: Metadata = { title: "Privacy", description: "What Common Ground stores, why, and how to delete it." };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy" updated="7 December 2026">
      <p>Common Ground helps you write to startup founders. This page says what we keep to do that, and nothing else.</p>

      <h2>What we store</h2>
      <ul>
        <li>Your profile: the facts read from your resume (education, experience, projects, skills) and the preferences you choose. The resume file itself is read once and not kept.</li>
        <li>Your drafts and the emails you send through the app, with the recipient, date and follow-up date.</li>
        <li>If you sign in with Google: your name, email address and picture, and an encrypted token that lets the app send email as you.</li>
      </ul>

      <h2>Gmail access</h2>
      <p>
        We ask Google only for permission to send email on your behalf (<code>gmail.send</code>). We cannot read, search or delete anything in your mailbox.
        An email is sent only when you press Send and confirm the recipient.
      </p>

      <h2>What we don&apos;t do</h2>
      <ul>
        <li>We don&apos;t sell or share your data.</li>
        <li>We don&apos;t send email without your confirmation.</li>
        <li>We don&apos;t use your data to train models.</li>
      </ul>

      <h2>Founder information</h2>
      <p>Founder and company details come from public sources such as company websites and funding announcements. Founders can ask for their details to be corrected or removed.</p>

      <h2>Deleting your data</h2>
      <p>
        Sign out to stop the app from sending as you, and revoke access at any time from your Google account settings (Security → Third-party access). To delete your
        profile and drafts, write to us from the address you signed in with.
      </p>
    </LegalPage>
  );
}
