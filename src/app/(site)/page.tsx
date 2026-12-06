import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Minus } from "lucide-react";
import { ButtonLink, Fit, Monogram } from "@/components/ui";
import { Wordmark } from "@/components/layout/wordmark";
import { getSessionId } from "@/lib/session";
import { getProfile } from "@/modules/profile";
import { loadDirectory, rankDirectory } from "@/modules/directory";
import { DEMO_PROFILE } from "@/modules/directory/demo-profile";
import { verificationSummary } from "@/modules/directory/report";
import { hiringSummary } from "@/modules/hiring";
import { renderTemplate } from "@/modules/email-generator";
import { ReasonChips } from "@/features/discover/reason-chips";
import { Reveal } from "@/components/motion/reveal";
import { CountUp } from "@/components/motion/count-up";

export const metadata: Metadata = { title: { absolute: "Common Ground: cold emails to Indian startup founders, with a reason to reply" } };

const FAQ = [
  {
    q: "What does it do?",
    a: "You upload your resume and answer a few questions. It ranks founders of Indian startups that raised recently by what you actually share with them (college, past employer, work in their space, an open role that fits) and drafts a short email for each, built only from those facts.",
  },
  {
    q: "Will it email founders for me?",
    a: "No. Every email is reviewed by you, and in this version sends go only to your own test inbox. The send route refuses any address at a startup's domain.",
  },
  {
    q: "Where do the founders come from?",
    a: "Funding news, company sites and investor portfolios. Each fact on a profile links to the page it came from. LinkedIn is not scraped, and careers pages are read only where robots.txt allows.",
  },
  {
    q: "How are founder emails found, and what does it cost?",
    a: "Name patterns, then a DNS check that the company domain takes mail, then the mail provider, which tells you how far a mailbox check can be trusted. That runs for about $0 per 1,000 founders; a paid verifier adds roughly $4–9.",
  },
  {
    q: "Does an AI write the emails?",
    a: "A template writes them from your facts, and an optional local open-source model can rewrite the wording. Either way a checker flags any name or number in the email that no fact backs.",
  },
];

const DIFF: { what: string; usual: boolean; here: string }[] = [
  { what: "Ranks people by what you share", usual: true, here: "Same college, employer, or your work in their space, each with evidence" },
  { what: "Knows if they are hiring for your role", usual: false, here: "Reads their careers page and matches open roles to the role you want" },
  { what: "Flags claims the email can't back", usual: false, here: "Every name and number in a draft is checked against your facts" },
  { what: "Shows where each fact came from", usual: false, here: "Source link on every founder fact and on every email" },
  { what: "Review many drafts quickly", usual: true, here: "A keyboard queue: read, edit, send a test, next" },
];

export default async function Landing() {
  const sessionId = await getSessionId();
  const [profile, { companies, people }] = await Promise.all([getProfile(sessionId), loadDirectory()]);
  const v = verificationSummary();
  const h = hiringSummary();

  // The example below always uses the made-up student, so the page reads the same for everyone.
  const ranked = await rankDirectory(DEMO_PROFILE);
  // One founder per company, so the example shows different kinds of ties.
  const seen = new Set<string>();
  const demoRows = ranked.filter((r) => r.person && r.reasons.length && !seen.has(r.company.id) && seen.add(r.company.id)).slice(0, 4);
  const top = demoRows[0];
  const draft =
    top?.person &&
    renderTemplate(
      {
        profile: DEMO_PROFILE,
        reasons: top.reasons,
        person: { name: top.person.name, role: top.person.role, sources: top.person.sources },
        company: { ...top.company },
      },
      "direct",
      "outreach",
    );

  const sectors = Object.entries(
    companies.reduce<Record<string, number>>((m, c) => ((m[c.sector] = (m[c.sector] ?? 0) + 1), m), {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7);
  const maxSector = sectors[0]?.[1] ?? 1;
  // Newest rounds first, for the ticker under the hero.
  const recent = [...companies]
    .filter((c) => c.raise && !Number.isNaN(Date.parse(`1 ${c.roundDate}`)))
    .sort((a, b) => Date.parse(`1 ${b.roundDate}`) - Date.parse(`1 ${a.roundDate}`))
    .slice(0, 24);
  const cta = profile ? { href: "/discover", label: "See your matches" } : { href: "/onboarding", label: "Upload your resume" };

  return (
    <div className="bg-page">
      {/* Nav */}
      <header className="sticky top-0 z-30 border-b border-line/70 bg-page/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
          <Wordmark />
          <nav className="hidden items-center gap-7 text-[13px] text-muted md:flex">
            <a href="#how" className="hover:text-ink">How it works</a>
            <Link href="/database" className="hover:text-ink">Startups</Link>
            <Link href="/method" className="hover:text-ink">Email method</Link>
            <a href="#faq" className="hover:text-ink">Questions</a>
          </nav>
          <ButtonLink href={cta.href} variant="primary">{profile ? "Open the app" : "Get started"}</ButtonLink>
        </div>
      </header>

      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-[-140px] -z-10 h-[520px] w-[900px] animate-[drift_14s_ease-in-out_infinite] rounded-full bg-[radial-gradient(closest-side,rgb(255_102_0/0.16),transparent)] blur-2xl" />
      <div className="stagger mx-auto max-w-6xl px-6 pb-10 pt-20 text-center">
        <Link href="/database" className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-xs text-muted shadow-card hover:border-line-strong hover:text-ink">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
          {companies.length} startups · {people.length} founders · updated Dec 2026
          <ArrowRight size={12} />
        </Link>
        <h1 className="mx-auto max-w-4xl font-display text-[64px] leading-[1.02] tracking-[-0.015em] md:text-[80px]">
          Cold emails to startup founders, <em className="underline-draw text-accent">with a reason</em> to reply.
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-[17px] leading-relaxed text-muted">
          Upload your resume. Get founders of Indian startups that just raised, ranked by what you share with them, and a short email that says only what you can back up.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <ButtonLink href={cta.href} variant="primary" className="px-5 py-2.5 text-[14px]">
            {cta.label} <ArrowRight size={16} />
          </ButtonLink>
          <ButtonLink href="/method" className="px-5 py-2.5 text-[14px]">How emails are found</ButtonLink>
        </div>
        <p className="mt-4 text-xs text-faint">Free. No account. Test sends go to your own inbox only.</p>
      </div>
      </section>

      {/* Product frame: real founders, ranked for an example student */}
      {top?.person && draft && (
        <section className="mx-auto max-w-6xl animate-[pop-in_.9s_.35s_var(--ease-out)_both] px-6">
          <div className="rounded-2xl border border-line bg-[linear-gradient(180deg,#fff7f0_0%,#f6f5f0_100%)] p-3 shadow-pop md:p-5">
            <div className="overflow-hidden rounded-xl border border-line bg-card">
              <div className="flex items-center gap-2 border-b border-line bg-panel px-4 py-2.5 text-xs text-muted">
                <span className="flex gap-1.5" aria-hidden><i className="h-2.5 w-2.5 rounded-full bg-line-strong" /><i className="h-2.5 w-2.5 rounded-full bg-line-strong" /><i className="h-2.5 w-2.5 rounded-full bg-line-strong" /></span>
                <span className="ml-3">Ranked for an example student: B.Tech at IIT BHU, Product Analyst intern at Practo</span>
              </div>
              <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
                <ul className="divide-y divide-line border-b border-line md:border-b-0 md:border-r">
                  {demoRows.map((r, i) => (
                    <li key={r.person!.id} style={{ animationDelay: `${600 + i * 90}ms` }} className={`row-in flex items-center gap-3 px-4 py-3.5 text-left ${i === 0 ? "bg-accent-soft/60 shadow-[inset_2px_0_0_var(--color-accent)]" : ""}`}>
                      <Monogram name={r.person!.name} size={34} rounded="rounded-full" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-medium">{r.person!.name}</div>
                        <div className="truncate text-xs text-muted">{r.person!.role} · {r.company.name}</div>
                        <div className="mt-1.5"><ReasonChips reasons={r.reasons} limit={2} /></div>
                      </div>
                      <Fit value={r.score} showWord={false} />
                    </li>
                  ))}
                </ul>
                <div className="p-5 text-left">
                  <div className="text-xs text-muted">To {top.person.name} · {top.company.name}</div>
                  <div className="mt-1 text-[15px] font-semibold">{draft.subject}</div>
                  <p className="mt-3 whitespace-pre-line text-[13px] leading-[1.7] text-ink">{draft.body}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-3 text-xs">
                    <span className="flex items-center gap-1 text-good"><Check size={13} /> Every claim backed by a fact</span>
                    <span className="text-muted">{draft.wordCount} words</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Recent rounds ticker: real rows from the database, pauses on hover */}
      {recent.length > 0 && (
        <section className="group mt-12 overflow-hidden border-y border-line bg-panel py-3 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
          <div className="flex w-max animate-[ticker_60s_linear_infinite] gap-8 group-hover:[animation-play-state:paused]">
            {[...recent, ...recent].map((c, i) => (
              <Link key={c.id + i} href={`/database?q=${encodeURIComponent(c.name)}`} className="flex shrink-0 items-center gap-2 text-[13px] hover:text-accent" aria-hidden={i >= recent.length}>
                <Monogram name={c.name} size={20} />
                <span className="font-medium">{c.name}</span>
                <span className="font-mono text-xs text-muted">{c.raise}</span>
                <span className="text-xs text-faint">{c.stageRaw} · {c.roundDate}</span>
              </Link>
            ))}
          </div>
        </section>
      )}


      {/* How it works */}
      <Reveal>
      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-12">
        <h2 className="font-display text-[48px] leading-tight">How it works</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-4">
          {[
            { t: "Add your background", d: "Drop your resume. College, internships, projects and skills are read out of it, and you fix anything that's off." },
            { t: "See who to write to", d: "Founders ranked by shared college, shared employer, your work in their space and open roles that fit." },
            { t: "Review the drafts", d: "Pick ten, draft all ten, then read and edit them one after another. Anything a fact doesn't back gets flagged." },
            { t: "Send and follow up", d: "Send a test to yourself, and the tracker sets a follow-up date and keeps replies in one place." },
          ].map((s, i) => (
            <li key={s.t} className="lift rounded-lg border border-line bg-card p-5 shadow-card hover:border-line-strong">
              <span className="font-display text-[34px] leading-none text-accent">{i + 1}</span>
              <h3 className="mt-4 text-[15px] font-semibold">{s.t}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>
      </Reveal>

      {/* Database card */}
      <Reveal className="group">
      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid items-center gap-10 rounded-2xl border border-line bg-card p-8 shadow-card md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:p-12">
          <div>
            <h2 className="font-display text-[44px] leading-[1.08]">Indian startups that raised this year, ranked against your background</h2>
            <div className="mt-8 flex items-baseline gap-3">
              <span className="font-display text-[88px] leading-none tracking-tight"><CountUp value={companies.length} /></span>
              <span className="font-display text-[22px] text-muted">startups</span>
            </div>
            <p className="mt-3 text-[14px] text-muted">
              {people.length} founders researched by hand from public sources · {h.counts.roles_listed} with open roles read from their careers page
            </p>
            <ButtonLink href="/database" className="mt-6">Browse the database <ArrowRight size={14} /></ButtonLink>
          </div>
          <ul className="grid gap-2.5">
            {sectors.map(([name, n], si) => (
              <li key={name} className="grid grid-cols-[150px_1fr_28px] items-center gap-3 text-[13px]">
                <span className="truncate text-muted">{name}</span>
                <span className="h-2.5 overflow-hidden rounded-sm bg-raised">
                  <span className="block h-full origin-left rounded-sm bg-ink transition-transform duration-1000 ease-[var(--ease-out)] [transform:scaleX(0)] group-data-[shown]:[transform:scaleX(var(--w))]" style={{ ["--w" as string]: n / maxSector, transitionDelay: `${300 + si * 80}ms` }} />
                </span>
                <span className="text-right font-mono text-xs">{n}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
      </Reveal>

      {/* Email method */}
      <Reveal>
      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid gap-10 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div>
            <h2 className="font-display text-[44px] leading-[1.08]">Finding the email is cheap. Finding the right founder is the work.</h2>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-muted">
              Each founder gets ranked address patterns, a DNS check that the company domain accepts mail, and a read of the mail provider, which says how far a mailbox check can be trusted.
            </p>
            <Link href="/method" className="mt-5 inline-flex items-center gap-1 text-[14px] font-medium text-ink underline decoration-accent decoration-2 underline-offset-4">
              Read the method and costs <ArrowRight size={14} />
            </Link>
          </div>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line">
            {[
              { v: `${v.foundersWithSendableGuess}/${v.founders}`, l: "founders with an address guess on a domain that takes mail" },
              { v: `${v.dnsOutcome.mx ?? 0}/${v.domainsChecked}`, l: "company domains with working MX records" },
              { v: "≈ $0", l: "per 1,000 founders for patterns and DNS checks" },
              { v: "$4–9", l: "per 1,000 if you add a paid verifier" },
            ].map((s) => (
              <div key={s.l} className="bg-card p-5">
                <dt className="font-display text-[40px] leading-none">{s.v}</dt>
                <dd className="mt-2 text-xs leading-snug text-muted">{s.l}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      </Reveal>

      {/* Difference */}
      <Reveal>
      <section className="mx-auto max-w-6xl px-6 py-12">
        <h2 className="font-display text-[44px] leading-tight">What it does that a mail-merge doesn&apos;t</h2>
        <div className="mt-8 overflow-hidden rounded-xl border border-line bg-card shadow-card">
          <div className="grid grid-cols-[minmax(0,1.1fr)_120px_minmax(0,1.6fr)] gap-4 border-b border-line bg-panel px-5 py-2.5 text-xs text-muted">
            <span />
            <span>Usual outreach tools</span>
            <span>Here</span>
          </div>
          {DIFF.map((d, i) => (
            <div key={d.what} className={`grid grid-cols-[minmax(0,1.1fr)_120px_minmax(0,1.6fr)] items-center gap-4 px-5 py-3.5 text-[13px] ${i ? "border-t border-line" : ""}`}>
              <span className="font-medium">{d.what}</span>
              <span className="text-faint">{d.usual ? <Check size={15} /> : <Minus size={15} />}</span>
              <span className="flex items-start gap-2 text-muted"><Check size={15} className="mt-px shrink-0 text-accent" />{d.here}</span>
            </div>
          ))}
        </div>
      </section>
      </Reveal>

      {/* FAQ */}
      <Reveal>
      <section id="faq" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-12">
        <div className="grid gap-10 rounded-2xl border border-line bg-card p-8 shadow-card md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)] md:p-12">
          <h2 className="font-display text-[52px] leading-none">Questions</h2>
          <div className="divide-y divide-line">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-4 first:pt-0">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[21px]">
                  {f.q}
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line-strong text-muted transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      </Reveal>

      {/* Closing CTA */}
      <Reveal>
      <section className="mx-auto max-w-6xl px-6 pb-16 pt-8 text-center">
        <h2 className="font-display text-[48px] leading-tight">Ten minutes from resume to your first draft.</h2>
        <ButtonLink href={cta.href} variant="primary" className="mt-6 px-5 py-2.5 text-[14px]">
          {cta.label} <ArrowRight size={16} />
        </ButtonLink>
      </section>
      </Reveal>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-6 text-xs text-muted">
          <Wordmark />
          <span>Built for the Proofr founding internship take-home. Founders are never emailed from this site.</span>
          <a href="https://github.com/Prabhav54/founder-outreach" target="_blank" rel="noreferrer" className="hover:text-ink">Source on GitHub</a>
        </div>
      </footer>
    </div>
  );
}
