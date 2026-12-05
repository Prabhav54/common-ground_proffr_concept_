"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, Building2, Calendar, GraduationCap, Briefcase, Layers, MapPin, PenLine, Search, Sparkles, Target, Users } from "lucide-react";
import { ButtonLink, Chip, Empty, Monogram, Property, ScoreRing, Select, TabPill, TopBar } from "@/components/ui";
import { CITY_OPTIONS, SECTORS, STAGE_BUCKETS } from "@/lib/options";
import { ReasonChips, ReasonList } from "./reason-chips";
import type { DiscoverRow } from "./types";

type Tab = "all" | "ties" | "drafted" | "pending";
const PAGE = 50;

const STATUS_TEXT: Record<string, string> = {
  draft: "Draft saved",
  test_sent: "Test sent",
  follow_up_due: "Follow-up due",
  replied: "Replied",
  archived: "Archived",
};

const isTie = (r: DiscoverRow) => r.reasons.some((x) => x.kind === "school" || x.kind === "school_network" || x.kind === "company");

export function DiscoverBoard({ rows, profileName }: { rows: DiscoverRow[]; profileName: string | null }) {
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState("");
  const [sector, setSector] = useState("");
  const [stage, setStage] = useState("");
  const [city, setCity] = useState("");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);

  const counts = useMemo(
    () => ({
      all: rows.filter((r) => r.person).length,
      ties: rows.filter((r) => r.person && isTie(r)).length,
      drafted: rows.filter((r) => r.outreachStatus).length,
      pending: rows.filter((r) => !r.person).length,
    }),
    [rows],
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (tab === "all" && !r.person) return false;
      if (tab === "ties" && !(r.person && isTie(r))) return false;
      if (tab === "drafted" && !r.outreachStatus) return false;
      if (tab === "pending" && r.person) return false;
      if (sector && r.company.sector !== sector) return false;
      if (stage && r.company.stage !== stage) return false;
      if (city && r.company.city !== city) return false;
      return !needle || `${r.person?.name ?? ""} ${r.company.name} ${r.company.product}`.toLowerCase().includes(needle);
    });
  }, [rows, tab, q, sector, stage, city]);

  const keyOf = (r: DiscoverRow) => r.person?.id ?? r.company.id;
  const selected = filtered.find((r) => keyOf(r) === selectedKey) ?? filtered[0] ?? null;
  const switchTab = (t: Tab) => {
    setTab(t);
    setLimit(PAGE);
  };

  return (
    <div className="flex h-screen flex-col">
      <TopBar
        actions={
          <span className="hidden text-xs text-muted xl:inline">
            {profileName ? <>Ranked for <span className="text-ink">{profileName}</span></> : "Add your background to rank by overlap"}
          </span>
        }
      >
        <TabPill active={tab === "all"} count={counts.all} icon={<Users size={14} />} onClick={() => switchTab("all")}>All founders</TabPill>
        <TabPill active={tab === "ties"} count={counts.ties} icon={<Sparkles size={14} />} onClick={() => switchTab("ties")}>Shared ties</TabPill>
        <TabPill active={tab === "drafted"} count={counts.drafted} icon={<PenLine size={14} />} onClick={() => switchTab("drafted")}>Drafted</TabPill>
        <TabPill active={tab === "pending"} count={counts.pending} icon={<Building2 size={14} />} onClick={() => switchTab("pending")}>Founder not found</TabPill>
      </TopBar>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_420px] gap-3 p-3">
        {/* List */}
        <section className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-line bg-card">
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
              <input
                value={q}
                onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }}
                placeholder="Search name, company, product"
                className="w-60 rounded-md border border-line-strong bg-panel py-1.5 pl-8 pr-2.5 text-[13px] placeholder:text-faint focus:border-accent focus:outline-none"
              />
            </div>
            <Select value={sector} onChange={(e) => setSector(e.target.value)} aria-label="Sector">
              <option value="">Any sector</option>
              {SECTORS.map((s) => <option key={s}>{s}</option>)}
            </Select>
            <Select value={stage} onChange={(e) => setStage(e.target.value)} aria-label="Stage">
              <option value="">Any stage</option>
              {STAGE_BUCKETS.map((s) => <option key={s}>{s}</option>)}
            </Select>
            <Select value={city} onChange={(e) => setCity(e.target.value)} aria-label="City">
              <option value="">Any city</option>
              {CITY_OPTIONS.map((s) => <option key={s}>{s}</option>)}
            </Select>
            <span className="ml-auto font-mono text-xs text-faint">{filtered.length}</span>
          </div>

          <div className="grid grid-cols-[36px_minmax(0,1.3fr)_minmax(0,1fr)_44px] gap-3 border-b border-line px-3 py-1.5 text-[11px] uppercase tracking-wide text-faint">
            <span>#</span>
            <span>Founder</span>
            <span>Why you two</span>
            <span className="text-right">Fit</span>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <Empty title={tab === "ties" ? "No shared school or employer yet" : "Nobody matches these filters"} icon={<Users size={28} />}>
                {tab === "ties" && "None of the researched founders went to your college or worked where you did. Your work and preferences still rank everyone in All founders."}
              </Empty>
            ) : (
              filtered.slice(0, limit).map((r, i) => {
                const key = keyOf(r);
                const active = selected && keyOf(selected) === key;
                return (
                  <button
                    key={key}
                    onClick={() => setSelectedKey(key)}
                    className={`grid w-full grid-cols-[36px_minmax(0,1.3fr)_minmax(0,1fr)_44px] items-center gap-3 border-b border-line px-3 py-2.5 text-left transition-colors ${
                      active ? "bg-raised shadow-[inset_2px_0_0_var(--color-accent)]" : "hover:bg-panel"
                    }`}
                  >
                    <span className="font-mono text-xs text-faint">{i + 1}</span>
                    <span className="flex min-w-0 items-center gap-3">
                      <Monogram name={r.company.name} size={34} />
                      <span className="min-w-0">
                        <span className="flex items-center gap-2">
                          <span className="truncate font-medium">{r.person?.name ?? r.company.name}</span>
                          {r.outreachStatus && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" title={STATUS_TEXT[r.outreachStatus]} />}
                        </span>
                        <span className="block truncate text-xs text-muted">
                          {r.person ? `${r.person.role} · ${r.company.name}` : `${r.company.sector} · founder not researched`}
                        </span>
                      </span>
                    </span>
                    <ReasonChips reasons={r.reasons} />
                    <span className="flex justify-end"><ScoreRing value={r.score} /></span>
                  </button>
                );
              })
            )}
            {filtered.length > limit && (
              <button className="w-full py-3 text-[13px] text-accent hover:underline" onClick={() => setLimit((l) => l + PAGE)}>
                Show {Math.min(PAGE, filtered.length - limit)} more
              </button>
            )}
          </div>
        </section>

        {/* Detail */}
        <aside className="min-h-0 overflow-y-auto rounded-lg border border-line bg-card">
          {selected ? <Detail row={selected} /> : <Empty title="Pick someone from the list" />}
        </aside>
      </div>
    </div>
  );
}

function Detail({ row }: { row: DiscoverRow }) {
  const { person, company } = row;
  return (
    <div>
      <div className="flex items-start justify-between gap-3 border-b border-line p-4">
        <div className="flex min-w-0 items-center gap-3">
          <Monogram name={company.name} size={44} rounded="rounded-lg" />
          <div className="min-w-0">
            <div className="truncate text-[15px] font-semibold">{person?.name ?? company.name}</div>
            <div className="truncate text-xs text-muted">{person ? `${person.role} at ${company.name}` : "Founder not researched yet"}</div>
          </div>
        </div>
        <ScoreRing value={row.score} size={44} />
      </div>

      {person && (
        <div className="flex gap-2 border-b border-line px-4 py-3">
          <ButtonLink href={`/compose/${person.id}`} variant="primary" className="flex-1">
            <PenLine size={14} />
            {row.outreachStatus ? "Open draft" : "Draft email"}
          </ButtonLink>
          <ButtonLink href={`/people/${person.id}`} className="flex-1">
            Full profile
            <ArrowUpRight size={14} />
          </ButtonLink>
        </div>
      )}

      {row.outreachStatus && (
        <div className="border-b border-line px-4 py-2.5 text-xs text-muted">
          Outreach: <Chip tone="accent">{STATUS_TEXT[row.outreachStatus]}</Chip>
        </div>
      )}

      <div className="border-b border-line p-4">
        <h3 className="mb-3 text-[13px] font-semibold">Why you two</h3>
        <ReasonList reasons={row.reasons} />
      </div>

      <div className="border-b border-line p-4">
        <h3 className="mb-1 text-[13px] font-semibold">Overview</h3>
        {person && (
          <>
            <Property icon={<GraduationCap size={14} />} label="Studied at">
              {person.education.length ? person.education.join(", ") : <span className="text-faint">Not found</span>}
            </Property>
            <Property icon={<Briefcase size={14} />} label="Before this">
              {person.priorCompanies.length ? person.priorCompanies.join(", ") : <span className="text-faint">Not found</span>}
            </Property>
          </>
        )}
        <Property icon={<Layers size={14} />} label="Last round">
          <span className="font-mono text-xs">{company.raise}</span> <span className="text-muted">· {company.stageRaw}</span>
        </Property>
        <Property icon={<Calendar size={14} />} label="Announced">{company.roundDate}</Property>
        <Property icon={<MapPin size={14} />} label="City">{company.city ?? <span className="text-faint">Not stated</span>}</Property>
        <Property icon={<Target size={14} />} label="Best-fit role">{company.bestFitRole}</Property>
      </div>

      <div className="p-4">
        <h3 className="mb-2 text-[13px] font-semibold">About {company.name}</h3>
        <p className="text-[13px] leading-relaxed text-ink">{company.product}</p>
        {company.hook && <p className="mt-2 text-[13px] leading-relaxed text-muted">{company.hook}</p>}
        {!person && (
          <p className="mt-3 text-xs text-faint">
            This company is in the database, but I haven&apos;t found its founders from public sources yet, so there is nobody to write to.
          </p>
        )}
        {person && (
          <Link href={`/people/${person.id}`} className="mt-3 inline-flex items-center gap-1 text-xs text-accent hover:underline">
            Sources and email finder <ArrowUpRight size={12} />
          </Link>
        )}
      </div>
    </div>
  );
}
