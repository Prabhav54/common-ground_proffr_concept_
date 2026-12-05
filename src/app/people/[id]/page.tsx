import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ButtonLink, Card, CardHeader, Chip, Score, SourceLink } from "@/components/ui";
import { getSessionId } from "@/lib/session";
import { getProfile } from "@/modules/profile";
import { getPersonWithCompany, matchForPerson, verifyPersonEmail } from "@/modules/directory";
import { getOutreachForPerson } from "@/modules/outreach";
import { EmailFinder } from "@/features/people/email-finder";
import { ReasonList } from "@/features/discover/reason-chips";
import { STATUS_LABELS, type OutreachStatus } from "@/types/outreach";

export async function generateMetadata({ params }: PageProps<"/people/[id]">): Promise<Metadata> {
  const found = await getPersonWithCompany((await params).id);
  return { title: found ? `${found.person.name}, ${found.company.name}` : "Not found" };
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </>
  );
}

function List({ items, empty }: { items: string[]; empty: string }) {
  if (items.length === 0) return <span className="text-faint">{empty}</span>;
  return <span>{items.join(" · ")}</span>;
}

export default async function PersonPage({ params }: PageProps<"/people/[id]">) {
  const { id } = await params;
  const sessionId = await getSessionId();
  const [found, profile, outreach] = await Promise.all([
    getPersonWithCompany(id),
    getProfile(sessionId),
    getOutreachForPerson(sessionId, id),
  ]);
  if (!found) notFound();
  const { person, company, colleagues } = found;
  const [match, verification] = await Promise.all([
    matchForPerson(profile?.facts ?? null, id),
    company.domain ? verifyPersonEmail(person, company.domain) : null,
  ]);

  return (
    <>
      <div className="mb-1 text-xs text-muted">
        <Link href="/discover" className="hover:text-accent">People</Link> / {company.name}
      </div>
      <header className="mb-5 flex items-end justify-between gap-6">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{person.name}</h1>
          <p className="text-muted">
            {person.role} at {company.name}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {outreach && <Chip tone="accent">{STATUS_LABELS[outreach.status as OutreachStatus]}</Chip>}
          <ButtonLink href={`/compose/${person.id}`} variant="primary">
            {outreach ? "Open draft" : "Draft email"}
          </ButtonLink>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1fr_420px]">
        <div className="grid content-start gap-4">
          <Card>
            <CardHeader title="Why this person" action={match && <Score value={match.score} />} meta={match ? `Rank ${match.rank} of the founders in the database` : undefined} />
            <div className="px-4 py-1">
              <ReasonList reasons={match?.reasons ?? []} />
            </div>
          </Card>

          <Card>
            <CardHeader title="Background" meta="Only facts with a public source are recorded. Blank means not found, not none." />
            <dl className="grid grid-cols-[130px_1fr] gap-x-4 gap-y-2 p-4 text-[13px]">
              <Row label="Education"><List items={person.education} empty="Not found" /></Row>
              <Row label="Before this"><List items={person.priorCompanies} empty="Not found" /></Row>
              <Row label="Notable"><List items={person.notable} empty="Nothing recorded" /></Row>
              <Row label="Sources">
                <div className="flex flex-wrap gap-x-3">{person.sources.map((s) => <SourceLink key={s} href={s} />)}</div>
              </Row>
            </dl>
          </Card>

          <Card>
            <CardHeader title={company.name} meta={`${company.sector} · ${company.stageRaw}${company.city ? ` · ${company.city}` : ""}`} />
            <dl className="grid grid-cols-[130px_1fr] gap-x-4 gap-y-2 p-4 text-[13px]">
              <Row label="Product">{company.product}</Row>
              <Row label="Last round">
                <span className="font-mono text-xs">{company.raise}</span> <span className="text-muted">· {company.roundDate}</span>
              </Row>
              <Row label="Investors">{company.investors || <span className="text-faint">Not listed</span>}</Row>
              {company.milestones.length > 0 && (
                <Row label="Recent">
                  <ul className="list-disc pl-4">{company.milestones.map((m) => <li key={m}>{m}</li>)}</ul>
                </Row>
              )}
              <Row label="Hook">{company.hook}</Row>
              <Row label="Teardown idea">{company.teardownIdea}</Row>
              <Row label="Best-fit role">{company.bestFitRole}</Row>
              <Row label="Domain">
                {company.domain ? (
                  <span className="font-mono text-xs">
                    {company.domain} {!company.domainVerified && <Chip tone="warn">unconfirmed</Chip>}
                  </span>
                ) : (
                  <span className="text-faint">Not found</span>
                )}
              </Row>
              <Row label="Sources">
                <div className="flex flex-wrap gap-x-3">{company.sources.map((s) => <SourceLink key={s} href={s} />)}</div>
              </Row>
            </dl>
          </Card>
        </div>

        <div className="grid content-start gap-4">
          <EmailFinder
            personId={person.id}
            domain={company.domain}
            initial={verification && { ...verification, domainVerified: company.domainVerified }}
          />
          {colleagues.length > 0 && (
            <Card>
              <CardHeader title={`Also at ${company.name}`} />
              <ul className="divide-y divide-line">
                {colleagues.map((c) => (
                  <li key={c.id} className="flex items-center justify-between px-4 py-2">
                    <div>
                      <Link href={`/people/${c.id}`} className="font-medium hover:text-accent">{c.name}</Link>
                      <div className="text-xs text-muted">{c.role}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
