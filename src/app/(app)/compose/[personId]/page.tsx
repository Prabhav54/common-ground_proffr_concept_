import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink, Crumbs, Monogram, Notice, TopBar } from "@/components/ui";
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

  const bar = (
    <TopBar>
      <Crumbs items={[{ label: "People", href: "/discover" }, { label: person.name, href: `/people/${person.id}` }, { label: "Draft" }]} />
    </TopBar>
  );

  if (!profile) {
    return (
      <>
        {bar}
        <div className="p-8">
          <Notice tone="warn">
            Add your background first. The draft is built only from your facts. <ButtonLink href="/onboarding" className="ml-2">Add background</ButtonLink>
          </Notice>
        </div>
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
      {bar}
      <div className="px-8 pb-10 pt-6">
        <div className="mb-5 flex items-center gap-3">
          <Monogram name={company.name} size={40} rounded="rounded-lg" />
          <div>
            <h1 className="font-display text-[34px] leading-tight">Email to {person.name}</h1>
            <p className="text-[13px] text-muted">
              {person.role} at {company.name}. Edit freely: the strip under the body flags any name or number your facts don&apos;t back.
            </p>
          </div>
        </div>
        <Composer
          personId={person.id}
          personName={person.name}
          companyName={company.name}
          testEmail={profile.testEmail}
          allowedExtra={allowedExtra}
          initial={initial}
        />
      </div>
    </>
  );
}
