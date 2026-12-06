import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, FileText, GraduationCap, Briefcase, Hammer, Mail, PenLine, Send, Users } from "lucide-react";
import { ButtonLink, Monogram } from "@/components/ui";
import { getSessionId } from "@/lib/session";
import { getProfile } from "@/modules/profile";
import { loadDirectory, rankDirectory } from "@/modules/directory";
import { verificationSummary } from "@/modules/directory/report";
import type { MatchReason } from "@/modules/matching";

export const metadata: Metadata = { title: { absolute: "Founder Outreach" } };

const STEPS = [
  { n: "01", icon: <FileText size={18} />, title: "Drop your resume", text: "College, internships, projects and what you want are read out of it. You fix anything that's wrong.", href: "/onboarding" },
  { n: "02", icon: <Users size={18} />, title: "See who to write to", text: "Founders ranked by what you share: same college, same employer, or work in their space.", href: "/discover" },
  { n: "03", icon: <PenLine size={18} />, title: "Send a true email", text: "Under 130 words, built only from facts on both sides. Anything unbacked gets flagged.", href: "/discover" },
  { n: "04", icon: <Send size={18} />, title: "Keep track", text: "Drafts, test sends, follow-up dates and replies, in one list.", href: "/tracker" },
];

const KIND_ICON: Partial<Record<MatchReason["kind"], React.ReactNode>> = {
  school: <GraduationCap size={14} />,
  school_network: <GraduationCap size={14} />,
  company: <Briefcase size={14} />,
  domain_work: <Hammer size={14} />,
};

export default async function Home() {
  const sessionId = await getSessionId();
  const [profile, { companies, people }] = await Promise.all([getProfile(sessionId), loadDirectory()]);
  const top = profile ? (await rankDirectory(profile.facts)).find((r) => r.person && r.reasons.length) : null;
  const v = verificationSummary();

  return (
    <div className="px-10 pb-16 pt-12">
      {/* Hero */}
      <section className="grid max-w-6xl items-center gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div>
          <h1 className="text-[56px] font-semibold leading-[1.02] tracking-[-0.03em]">
            Email founders who have a <span className="text-accent">reason</span> to write back.
          </h1>
          <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-muted">
            Upload your resume. You get Indian startup founders ranked by what you actually share with them, and a short email that only says things you can back up.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ButtonLink href={profile ? "/discover" : "/onboarding"} variant="primary" className="px-5 py-2.5 text-[14px]">
              {profile ? "See your matches" : "Add your resume"}
              <ArrowRight size={16} />
            </ButtonLink>
            <Link href="/database" className="px-2 text-[14px] text-muted hover:text-ink">
              Browse the startups
            </Link>
          </div>
        </div>

        {/* Match ticket: the product in one picture */}
        <div className="relative">
          <div className="absolute -inset-6 rounded-3xl bg-accent/10 blur-3xl" aria-hidden />
          <div className="relative rotate-[-1.2deg] rounded-2xl border border-line-strong bg-card shadow-[8px_8px_0_0_var(--color-accent)]">
            {top?.person ? (
              <>
                <div className="flex items-center gap-3 border-b border-line p-5">
                  <Monogram name={top.company.name} size={44} rounded="rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[17px] font-semibold">{top.person.name}</div>
                    <div className="truncate text-[13px] text-muted">{top.person.role}, {top.company.name}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-semibold tabular-nums text-accent">{top.score}</div>
                    <div className="text-[11px] text-faint">fit</div>
                  </div>
                </div>
                <ul className="grid gap-2.5 p-5">
                  {top.reasons.slice(0, 3).map((r) => (
                    <li key={r.kind} className="flex gap-2.5 text-[13px]">
                      <span className="mt-0.5 text-accent">{KIND_ICON[r.kind] ?? <ArrowRight size={14} />}</span>
                      <span><span className="font-medium">{r.label}.</span> <span className="text-muted">{r.detail}</span></span>
                    </li>
                  ))}
                </ul>
                <div className="flex items-center justify-between border-t border-line px-5 py-3 text-xs text-muted">
                  Your top match right now
                  <Link href={`/compose/${top.person.id}`} className="font-medium text-accent hover:underline">Draft the email →</Link>
                </div>
              </>
            ) : (
              <>
                <div className="border-b border-line p-5 text-[13px] text-muted">What a match looks like</div>
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 p-5 text-[13px]">
                  <div className="rounded-lg border border-line bg-panel p-3">
                    <div className="text-xs text-faint">You</div>
                    <div className="mt-1 font-medium">IIT BHU, B.Tech</div>
                    <div className="text-muted">Data intern</div>
                  </div>
                  <span className="rounded-full bg-accent px-2 py-1 text-[11px] font-semibold text-accent-ink">same college</span>
                  <div className="rounded-lg border border-line bg-panel p-3">
                    <div className="text-xs text-faint">Founder</div>
                    <div className="mt-1 font-medium">IIT BHU</div>
                    <div className="text-muted">Co-founder, AI research startup</div>
                  </div>
                </div>
                <p className="border-t border-line px-5 py-3 text-xs text-muted">
                  Add your resume and this card shows your real top match, with the evidence behind it.
                </p>
              </>
            )}
          </div>
        </div>
      </section>

      {/* The numbers */}
      <section className="mt-16 grid max-w-6xl grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-4">
        {[
          { v: companies.length, l: "Indian startups that raised recently" },
          { v: people.length, l: "founders, each fact with a public source" },
          { v: v.foundersWithSendableGuess, l: "with an address guess on a domain that takes mail" },
          { v: "$0", l: "to run per 1,000 founders, before any paid verifier" },
        ].map((s) => (
          <div key={s.l} className="bg-card p-5">
            <div className="text-4xl font-semibold tracking-tight tabular-nums">{s.v}</div>
            <div className="mt-1.5 text-[13px] leading-snug text-muted">{s.l}</div>
          </div>
        ))}
      </section>

      {/* Steps */}
      <section className="mt-16 max-w-6xl">
        <h2 className="text-2xl font-semibold tracking-tight">Four steps, about ten minutes.</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {STEPS.map((s) => (
            <Link key={s.n} href={s.href} className="group rounded-xl border border-line bg-card p-5 transition-colors hover:border-accent/60">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[13px] text-accent">{s.n}</span>
                <span className="text-faint group-hover:text-accent">{s.icon}</span>
              </div>
              <div className="mt-6 text-[16px] font-semibold">{s.title}</div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{s.text}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Email finding teaser */}
      <section className="mt-16 grid max-w-6xl gap-8 rounded-2xl border border-line bg-panel p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Mail size={22} className="text-accent" /> How a founder&apos;s email is found
          </h2>
          <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-muted">
            Name patterns, then a DNS check that the company domain takes mail, then the mail provider, which tells you how far a mailbox check can be trusted.
            {" "}{v.dnsOutcome.mx ?? 0} of {v.domainsChecked} company domains accept mail. Nothing is ever sent to a founder from here.
          </p>
        </div>
        <ButtonLink href="/method" className="px-4 py-2">
          <Building2 size={14} /> See the method and costs
        </ButtonLink>
      </section>
    </div>
  );
}
