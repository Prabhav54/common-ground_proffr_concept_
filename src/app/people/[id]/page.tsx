import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Briefcase, Building2, Calendar, Globe, GraduationCap, Layers, Link2, MapPin, PenLine, Sparkles, Star, Target, Wallet } from "lucide-react";
import { ButtonLink, Chip, Crumbs, Monogram, Property, ScoreRing, SourceLink, TopBar } from "@/components/ui";
import { Cover } from "@/components/ui/cover";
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

function Missing({ children = "Not found" }: { children?: string }) {
  return <span className="text-faint">{children}</span>;
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-card">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3 text-[13px] font-semibold">
        <span className="text-muted">{icon}</span>
        {title}
      </div>
      <div className="px-4 py-3">{children}</div>
    </section>
  );
}

export default async function PersonPage({ params }: PageProps<"/people/[id]">) {
  const { id } = await params;
  const sessionId = await getSessionId();
  const [found, profile, outreach] = await Promise.all([getPersonWithCompany(id), getProfile(sessionId), getOutreachForPerson(sessionId, id)]);
  if (!found) notFound();
  const { person, company, colleagues } = found;
  const [match, verification] = await Promise.all([
    matchForPerson(profile?.facts ?? null, id),
    company.domain ? verifyPersonEmail(person, company.domain) : null,
  ]);

  return (
    <>
      <TopBar
        actions={
          <>
            {outreach && <Chip tone="accent">{STATUS_LABELS[outreach.status as OutreachStatus]}</Chip>}
            <ButtonLink href={`/compose/${person.id}`} variant="primary">
              <PenLine size={14} />
              {outreach ? "Open draft" : "Draft email"}
            </ButtonLink>
          </>
        }
      >
        <Crumbs items={[{ label: "People", href: "/discover" }, { label: company.name }, { label: person.name }]} />
      </TopBar>

      <Cover name={company.name} caption={`${company.sector} · ${company.stageRaw}`} />

      <div className="grid gap-6 px-8 pb-10 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          <div className="relative z-10 -mt-12 flex items-end justify-between gap-4">
            <Monogram name={person.name} size={96} rounded="rounded-2xl" className="ring-4 ring-page" />
            {match && (
              <div className="mb-1 flex items-center gap-3 rounded-lg border border-line bg-card px-3 py-2">
                <ScoreRing value={match.score} size={40} />
                <div className="text-xs leading-tight">
                  <div className="font-medium">Fit score</div>
                  <div className="text-muted">#{match.rank} of the founders in the database</div>
                </div>
              </div>
            )}
          </div>

          <h1 className="mt-4 text-3xl font-semibold tracking-tight">{person.name}</h1>
          <p className="mt-0.5 text-muted">
            {person.role} at <span className="text-ink">{company.name}</span>
          </p>

          <div className="mt-5 max-w-2xl">
            <Property icon={<Building2 size={14} />} label="Company">
              <span className="flex items-center gap-2">
                <Monogram name={company.name} size={20} rounded="rounded" />
                {company.name}
              </span>
            </Property>
            <Property icon={<GraduationCap size={14} />} label="Studied at">
              {person.education.length ? (
                <span className="flex flex-wrap gap-1">{person.education.map((e) => <Chip key={e} tone="violet">{e}</Chip>)}</span>
              ) : (
                <Missing />
              )}
            </Property>
            <Property icon={<Briefcase size={14} />} label="Before this">
              {person.priorCompanies.length ? (
                <span className="flex flex-wrap gap-1">{person.priorCompanies.map((e) => <Chip key={e} tone="sky">{e}</Chip>)}</span>
              ) : (
                <Missing />
              )}
            </Property>
            <Property icon={<Star size={14} />} label="Notable">{person.notable.length ? person.notable.join(" · ") : <Missing>Nothing recorded</Missing>}</Property>
            <Property icon={<MapPin size={14} />} label="City">{company.city ?? <Missing>Not stated</Missing>}</Property>
            <Property icon={<Link2 size={14} />} label="Sources">
              <span className="flex flex-wrap gap-x-3">{person.sources.map((s) => <SourceLink key={s} href={s} />)}</span>
            </Property>
          </div>
          <p className="mt-2 text-xs text-faint">Only facts with a public source are recorded. &ldquo;Not found&rdquo; means I couldn&apos;t source it, not that it doesn&apos;t exist.</p>

          <div className="mt-6 grid gap-4">
            <Section title="Why you two" icon={<Sparkles size={14} />}>
              <ReasonList reasons={match?.reasons ?? []} />
            </Section>

            <Section title={`About ${company.name}`} icon={<Building2 size={14} />}>
              <p className="text-[13px] leading-relaxed">{company.product}</p>
              <div className="mt-3">
                <Property icon={<Wallet size={14} />} label="Last round">
                  <span className="font-mono text-xs">{company.raise}</span> <span className="text-muted">· {company.stageRaw}</span>
                </Property>
                <Property icon={<Calendar size={14} />} label="Announced">{company.roundDate}</Property>
                <Property icon={<Layers size={14} />} label="Investors">{company.investors || <Missing>Not listed</Missing>}</Property>
                <Property icon={<Target size={14} />} label="Best-fit role">{company.bestFitRole}</Property>
                <Property icon={<Globe size={14} />} label="Domain">
                  {company.domain ? (
                    <span className="font-mono text-xs">
                      {company.domain} {!company.domainVerified && <Chip tone="warn">unconfirmed</Chip>}
                    </span>
                  ) : (
                    <Missing />
                  )}
                </Property>
              </div>
              {company.milestones.length > 0 && (
                <div className="mt-4">
                  <div className="mb-2 text-xs font-medium text-muted">Recent</div>
                  <ol className="relative ml-1 border-l border-line-strong">
                    {company.milestones.map((m) => (
                      <li key={m} className="relative mb-2 ml-4 text-[13px] last:mb-0">
                        <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-accent" />
                        {m}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </Section>

            <Section title="Your angle" icon={<PenLine size={14} />}>
              <div className="grid gap-3 text-[13px] md:grid-cols-2">
                <div className="rounded-md border border-line bg-panel p-3">
                  <div className="mb-1 text-xs font-medium text-muted">Hook from my target list</div>
                  {company.hook}
                </div>
                <div className="rounded-md border border-dashed border-accent/40 bg-accent-soft p-3">
                  <div className="mb-1 text-xs font-medium text-accent">Work to offer first</div>
                  {company.teardownIdea}
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-3">
                {company.sources.map((s) => <SourceLink key={s} href={s} />)}
              </div>
            </Section>
          </div>
        </div>

        <div className="grid content-start gap-4 lg:pt-6">
          <EmailFinder
            personId={person.id}
            domain={company.domain}
            initial={verification && { ...verification, domainVerified: company.domainVerified }}
          />
          {colleagues.length > 0 && (
            <section className="rounded-lg border border-line bg-card">
              <div className="border-b border-line px-4 py-3 text-[13px] font-semibold">Also at {company.name}</div>
              <ul>
                {colleagues.map((c) => (
                  <li key={c.id}>
                    <Link href={`/people/${c.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-raised">
                      <Monogram name={c.name} size={28} rounded="rounded-full" />
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-medium">{c.name}</div>
                        <div className="truncate text-xs text-muted">{c.role}</div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
