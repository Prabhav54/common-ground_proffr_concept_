import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, Notice, PageHeader } from "@/components/ui";
import { getSessionId } from "@/lib/session";
import { getProfile } from "@/modules/profile";
import { getPersonWithCompany } from "@/modules/directory";
import { getOutreachForPerson } from "@/modules/outreach";
import { buildEmailContext } from "@/modules/directory/email-context";
import { generateDraft } from "@/modules/email-generator";
import { env } from "@/lib/env";
import { Composer } from "@/features/compose/composer";
import type { DraftKind, Tone } from "@/types/outreach";

export const metadata: Metadata = { title: "Draft" };

export default async function ComposePage({ params }: PageProps<"/compose/[personId]">) {
  const { personId } = await params;
  const sessionId = await getSessionId();
  const [found, profile, saved] = await Promise.all([
    getPersonWithCompany(personId),
    getProfile(sessionId),
    getOutreachForPerson(sessionId, personId),
  ]);
  if (!found) notFound();
  const { person, company } = found;

  if (!profile) {
    return (
      <>
        <PageHeader title={`Email to ${person.name}`} />
        <Notice tone="warn">
          Add your background first; the draft is built only from your facts. <ButtonLink href="/onboarding" className="ml-2">Add background</ButtonLink>
        </Notice>
      </>
    );
  }

  const f = profile.facts;
  const allowedExtra = [
    person.name,
    company.name,
    f.name,
    ...f.education.map((e) => `${e.institution} ${e.degree ?? ""} ${e.field ?? ""}`),
    ...f.targetRoles,
    company.bestFitRole,
  ].join(" ");

  let initial;
  if (saved) {
    initial = {
      subject: saved.subject,
      body: saved.body,
      tone: saved.tone as Tone,
      kind: saved.kind as DraftKind,
      provider: saved.provider,
      factsUsed: saved.factsUsed,
    };
  } else {
    const ctx = await buildEmailContext(f, person.id);
    if (!ctx) notFound();
    const e = env();
    const draft = await generateDraft(ctx, "direct", "outreach", { ollamaBaseUrl: e.OLLAMA_BASE_URL, ollamaModel: e.OLLAMA_MODEL });
    initial = { ...draft, tone: "direct" as const, kind: "outreach" as const };
  }

  return (
    <>
      <div className="mb-1 text-xs text-muted">
        <Link href="/discover" className="hover:text-accent">People</Link> /{" "}
        <Link href={`/people/${person.id}`} className="hover:text-accent">{person.name}</Link> / Draft
      </div>
      <PageHeader
        title={`Email to ${person.name}`}
        description={`${person.role} at ${company.name}. Edit freely; the check under the body flags any name or number your facts don't support.`}
      />
      <Composer
        personId={person.id}
        personName={person.name}
        companyName={company.name}
        testEmail={profile.testEmail}
        allowedExtra={allowedExtra}
        initial={initial}
      />
    </>
  );
}
