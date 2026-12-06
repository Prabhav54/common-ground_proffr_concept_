import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Crumbs, Monogram, TopBar } from "@/components/ui";
import { getUserId } from "@/lib/session";
import { requireProfile } from "@/lib/require-profile";
import { currentSender } from "@/modules/accounts";
import { authConfig } from "@/lib/auth/config";
import { generateCandidates } from "@/modules/email-verifier";
import { getPersonWithCompany } from "@/modules/directory";
import { getOutreachForPerson } from "@/modules/outreach";
import { buildEmailContext } from "@/modules/directory/email-context";
import { generateDraft } from "@/modules/email-generator";
import { env } from "@/lib/env";
import { Composer } from "@/features/compose/composer";
import type { DraftKind, Tone } from "@/types/outreach";
import { profileText } from "@/modules/email-generator/grounding";

export const metadata: Metadata = { title: "Draft", robots: { index: false } };

export default async function ComposePage({ params }: PageProps<"/compose/[personId]">) {
  const { personId } = await params;
  const { sessionId, profile } = await requireProfile();
  const [found, saved, sender] = await Promise.all([
    getPersonWithCompany(personId),
    getOutreachForPerson(sessionId, personId),
    getUserId().then(currentSender),
  ]);
  if (!found) notFound();
  const { person, company } = found;

  const bar = (
    <TopBar>
      <Crumbs items={[{ label: "People", href: "/discover" }, { label: person.name, href: `/people/${person.id}` }, { label: "Draft" }]} />
    </TopBar>
  );

  const f = profile.facts;
  const allowedExtra = [person.name, company.name, profileText(f), company.bestFitRole].join(" ");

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

  const suggestedTo = saved?.testRecipient ?? (company.domain ? (generateCandidates(person.name, company.domain)[0]?.address ?? "") : "");

  return (
    <>
      {bar}
      <div className="px-4 pb-10 pt-6 md:px-8">
        <div className="mb-5 flex items-center gap-3">
          <Monogram name={company.name} size={40} rounded="rounded-lg" />
          <div>
            <h1 className="font-display text-[34px] leading-tight">Email to {person.name}</h1>
            <p className="text-[13px] text-muted">
              {person.role} at {company.name}. Anything your profile doesn&apos;t back is flagged under the body.
            </p>
          </div>
        </div>
        <Composer
          personId={person.id}
          personName={person.name}
          companyName={company.name}
          sender={sender}
          canConnect={authConfig().enabled}
          suggestedTo={suggestedTo}
          allowedExtra={allowedExtra}
          initial={initial}
        />
      </div>
    </>
  );
}
