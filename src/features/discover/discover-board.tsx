"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  Calendar,
  GraduationCap,
  Briefcase,
  Layers,
  MapPin,
  PenLine,
  Search,
  Sparkles,
  Target,
  Users,
  X,
} from "lucide-react";
import { Button, ButtonLink, Chip, Empty, Fit, Monogram, Property, Select, TabPill, TopBar } from "@/components/ui";
import { CITY_OPTIONS, SECTORS, STAGE_BUCKETS } from "@/lib/options";
import { ReasonChips, ReasonList } from "./reason-chips";
import type { DiscoverRow } from "./types";

type Tab = "all" | "ties" | "hiring" | "drafted" | "pending";
const PAGE = 50;
const MAX_BATCH = 25;

const STATUS_TEXT: Record<string, string> = {
  draft: "Draft saved",
  test_sent: "Test sent",
  follow_up_due: "Follow-up due",
  replied: "Replied",
  archived: "Archived",
};

const isTie = (r: DiscoverRow) => r.reasons.some((x) => x.kind === "school" || x.kind === "school_network" || x.kind === "company");
const isHiring = (r: DiscoverRow) => (r.hiring?.roles.length ?? 0) > 0;

export function DiscoverBoard({
  rows,
  profileName,
  hasProfile,
  exampleMode = false,
}: {
  rows: DiscoverRow[];
  profileName: string | null;
  hasProfile: boolean;
  exampleMode?: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("all");
  const [q, setQ] = useState("");
  const [sector, setSector] = useState("");
  const [stage, setStage] = useState("");
  const [city, setCity] = useState("");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [drafting, setDrafting] = useState(false);
  const [batchError, setBatchError] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      all: rows.filter((r) => r.person).length,
      ties: rows.filter((r) => r.person && isTie(r)).length,
      hiring: rows.filter((r) => r.person && isHiring(r)).length,
      drafted: rows.filter((r) => r.outreachStatus).length,
      pending: rows.filter((r) => !r.person).length,
    }),
    [rows],
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (tab !== "pending" && !r.person) return false;
      if (tab === "ties" && !isTie(r)) return false;
      if (tab === "hiring" && !isHiring(r)) return false;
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

  const togglePick = (id: string) =>
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else if (n.size < MAX_BATCH) n.add(id);
      return n;
    });

  const pickTop = (n: number) =>
    setPicked(new Set(filtered.filter((r) => r.person && !r.outreachStatus).slice(0, n).map((r) => r.person!.id)));

  // Keyboard: j/k or arrows move, x picks for the batch, Enter opens the draft.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
      const list = filtered.slice(0, limit);
      const at = selected ? list.findIndex((r) => keyOf(r) === keyOf(selected)) : -1;
      const move = (d: number) => {
        const next = list[Math.max(0, Math.min(list.length - 1, at + d))];
        if (!next) return;
        e.preventDefault();
        setSelectedKey(keyOf(next));
        document.querySelector(`[data-row="${keyOf(next)}"]`)?.scrollIntoView({ block: "nearest" });
      };
      if (e.key === "j" || e.key === "ArrowDown") move(1);
      else if (e.key === "k" || e.key === "ArrowUp") move(-1);
      else if (e.key === "x" && selected?.person && hasProfile) {
        e.preventDefault();
        togglePick(selected.person.id);
      } else if (e.key === "Enter" && selected?.person) {
        e.preventDefault();
        router.push(`/compose/${selected.person.id}`);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  async function draftPicked() {
    setDrafting(true);
    setBatchError(null);
    const res = await fetch("/api/outreach/batch", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ personIds: [...picked] }),
    });
    const data = await res.json();
    setDrafting(false);
    if (!res.ok) return setBatchError(data.error ?? "Could not write the drafts.");
    router.push("/queue");
  }

  return (
    <div className="flex h-screen flex-col">
      <TopBar
        actions={
          hasProfile && tab !== "pending" ? (
            <Button onClick={() => pickTop(10)}>
              <PenLine size={14} /> Select top 10 to draft
            </Button>
          ) : (
          <span className="hidden text-xs text-muted xl:inline">
            {profileName ? <>Ranked for <span className="font-medium text-ink">{profileName}</span></> : null}
          </span>
          )
        }
      >
        <TabPill active={tab === "all"} count={counts.all} icon={<Users size={14} />} onClick={() => switchTab("all")}>All founders</TabPill>
        <TabPill active={tab === "ties"} count={counts.ties} icon={<Sparkles size={14} />} onClick={() => switchTab("ties")}>Shared ties</TabPill>
        <TabPill active={tab === "hiring"} count={counts.hiring} icon={<BriefcaseBusiness size={14} />} onClick={() => switchTab("hiring")}>Hiring now</TabPill>
        <TabPill active={tab === "drafted"} count={counts.drafted} icon={<PenLine size={14} />} onClick={() => switchTab("drafted")}>Contacted</TabPill>
        <TabPill active={tab === "pending"} count={counts.pending} icon={<Building2 size={14} />} onClick={() => switchTab("pending")}>No founder yet</TabPill>
      </TopBar>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_380px]">
        {/* List */}
        <section className="relative flex min-h-0 flex-col">
          {exampleMode && (
            <div className="flex animate-[fade-up_.4s_ease-out] items-center gap-3 border-b border-accent/20 bg-accent-soft/70 px-6 py-2.5 text-[13px]">
              <Sparkles size={14} className="shrink-0 text-accent" />
              <span className="min-w-0 flex-1 truncate">
                Ranked for an <b className="font-medium">example student</b> (B.Tech, IIT BHU · Product Analyst intern at Practo). Add your resume to rank for you.
              </span>
              <ButtonLink href="/onboarding" variant="primary" className="shrink-0 py-1">Add your resume</ButtonLink>
            </div>
          )}
          <div className="flex items-center gap-2 border-b border-line bg-page px-6 py-2.5">
            <div className="relative min-w-0 flex-1">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
              <input
                value={q}
                onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }}
                placeholder="Search name, company, product"
                className="w-full max-w-72 rounded-md border border-line-strong bg-card py-1.5 pl-8 pr-2.5 text-[13px] placeholder:text-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15"
              />
            </div>
            <Select className="w-32 shrink-0" value={sector} onChange={(e) => setSector(e.target.value)} aria-label="Sector">
              <option value="">Any sector</option>
              {SECTORS.map((s) => <option key={s}>{s}</option>)}
            </Select>
            <Select className="w-28 shrink-0" value={stage} onChange={(e) => setStage(e.target.value)} aria-label="Stage">
              <option value="">Any stage</option>
              {STAGE_BUCKETS.map((s) => <option key={s}>{s}</option>)}
            </Select>
            <Select className="w-28 shrink-0" value={city} onChange={(e) => setCity(e.target.value)} aria-label="City">
              <option value="">Any city</option>
              {CITY_OPTIONS.map((s) => <option key={s}>{s}</option>)}
            </Select>
            <span className="hidden shrink-0 items-center gap-1 text-[11px] text-faint 2xl:flex"><kbd>j</kbd><kbd>k</kbd> move <kbd>x</kbd> pick <kbd>↵</kbd> draft</span>
            <span className="shrink-0 font-mono text-xs text-faint">{filtered.length}</span>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <Empty title={tab === "ties" ? "No shared school or employer yet" : tab === "hiring" ? "No readable openings here" : "Nobody matches these filters"} icon={<Users size={28} />}>
                {tab === "ties" && "None of the researched founders went to your college or worked where you did. Your work and preferences still rank everyone in All founders."}
                {tab === "hiring" && "Only startups whose careers page lists roles in a readable way show up here."}
              </Empty>
            ) : (
              <ul className="divide-y divide-line">
                {filtered.slice(0, limit).map((r, i) => {
                  const key = keyOf(r);
                  const active = selected && keyOf(selected) === key;
                  const pid = r.person?.id;
                  const isPicked = !!pid && picked.has(pid);
                  return (
                    <li
                      key={key}
                      data-row={key}
                      style={i < 20 ? { animationDelay: `${i * 18}ms` } : undefined}
                      className={`row-in group grid cursor-pointer grid-cols-[28px_minmax(0,1.2fr)_minmax(0,1fr)_88px] items-center gap-3 px-6 py-3 transition-colors ${
                        active ? "bg-card shadow-[inset_2px_0_0_var(--color-accent)]" : isPicked ? "bg-accent-soft/50" : "hover:bg-card"
                      }`}
                      onClick={() => setSelectedKey(key)}
                    >
                      <span className="flex items-center justify-center">
                        {pid && hasProfile ? (
                          <input
                            type="checkbox"
                            checked={isPicked}
                            onChange={() => togglePick(pid)}
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`Select ${r.person!.name}`}
                            className={`h-3.5 w-3.5 accent-[var(--color-accent)] ${isPicked ? "" : "opacity-40 group-hover:opacity-100"}`}
                          />
                        ) : (
                          <span className="font-mono text-[11px] text-faint">{i + 1}</span>
                        )}
                      </span>
                      <span className="flex min-w-0 items-center gap-3">
                        <Monogram name={r.person?.name ?? r.company.name} size={36} rounded={r.person ? "rounded-full" : "rounded-md"} />
                        <span className="min-w-0">
                          <span className="flex items-center gap-2">
                            <span className="truncate font-medium">{r.person?.name ?? r.company.name}</span>
                            {r.outreachStatus && <Chip tone="accent" className="py-0 text-[10px]">{STATUS_TEXT[r.outreachStatus]}</Chip>}
                          </span>
                          <span className="block truncate text-xs text-muted">
                            {r.person ? <>{r.person.role} · <span className="text-ink">{r.company.name}</span></> : `${r.company.sector} · founder not researched`}
                          </span>
                        </span>
                      </span>
                      <ReasonChips reasons={r.reasons} />
                      <span className="flex justify-end"><Fit value={r.score} /></span>
                    </li>
                  );
                })}
              </ul>
            )}
            {filtered.length > limit && (
              <button className="w-full py-3 text-[13px] text-muted hover:text-ink hover:underline" onClick={() => setLimit((l) => l + PAGE)}>
                Show {Math.min(PAGE, filtered.length - limit)} more
              </button>
            )}
            <div className="h-20" />
          </div>

          {/* Batch bar */}
          {picked.size > 0 && (
            <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center">
              <div className="pointer-events-auto flex animate-[pop-in_.22s_cubic-bezier(.2,.9,.3,1.2)] items-center gap-3 rounded-lg border border-line-strong bg-card py-2 pl-4 pr-2 shadow-pop">
                <span className="text-[13px]"><b>{picked.size}</b> selected</span>
                <button onClick={() => setPicked(new Set())} className="text-muted hover:text-ink" aria-label="Clear selection"><X size={14} /></button>
                {batchError && <span className="text-xs text-bad">{batchError}</span>}
                <Button variant="primary" className="px-3.5 py-2" onClick={draftPicked} disabled={drafting}>
                  <PenLine size={14} /> {drafting ? `Writing ${picked.size} drafts…` : `Draft ${picked.size} email${picked.size > 1 ? "s" : ""}`}
                </Button>
              </div>
            </div>
          )}
        </section>

        {/* Detail */}
        <aside className="min-h-0 overflow-y-auto border-l border-line bg-card">
          {selected ? (
            <div key={keyOf(selected)} className="animate-[fade-in_.22s_ease-out]">
              <Detail row={selected} />
            </div>
          ) : (
            <Empty title="Pick someone from the list" />
          )}
        </aside>
      </div>
    </div>
  );
}

function Detail({ row }: { row: DiscoverRow }) {
  const { person, company, hiring } = row;
  return (
    <div>
      <div className="border-b border-line p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Monogram name={person?.name ?? company.name} size={48} rounded={person ? "rounded-full" : "rounded-lg"} />
            <div className="min-w-0">
              <div className="truncate font-display text-[26px] leading-tight">{person?.name ?? company.name}</div>
              <div className="truncate text-xs text-muted">{person ? `${person.role} at ${company.name}` : "Founder not researched yet"}</div>
            </div>
          </div>
          <Fit value={row.score} />
        </div>
        {person && (
          <div className="mt-4 flex gap-2">
            <ButtonLink href={`/compose/${person.id}`} variant="primary" className="flex-1 py-2">
              <PenLine size={14} />
              {row.outreachStatus ? "Open draft" : "Draft email"}
            </ButtonLink>
            <ButtonLink href={`/people/${person.id}`} className="flex-1 py-2">
              Full profile
              <ArrowUpRight size={14} />
            </ButtonLink>
          </div>
        )}
      </div>

      <div className="border-b border-line p-5">
        <h3 className="mb-3 text-xs font-medium text-muted">Why you two</h3>
        <ReasonList reasons={row.reasons} />
      </div>

      {hiring && (
        <div className="border-b border-line p-5">
          <h3 className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted"><BriefcaseBusiness size={13} /> Open roles</h3>
          {hiring.roles.length ? (
            <ul className="grid gap-1 text-[13px]">
              {hiring.roles.slice(0, 6).map((r) => (
                <li key={r.title}><a href={r.url} target="_blank" rel="noreferrer" className="hover:text-accent hover:underline">{r.title}</a></li>
              ))}
              {hiring.roles.length > 6 && <li className="text-xs text-faint">+{hiring.roles.length - 6} more on their careers page</li>}
            </ul>
          ) : (
            <a href={hiring.careersUrl!} target="_blank" rel="noreferrer" className="text-[13px] text-muted underline">They have a careers page; roles aren&apos;t machine-readable</a>
          )}
        </div>
      )}

      <div className="border-b border-line p-5">
        <h3 className="mb-1 text-xs font-medium text-muted">Overview</h3>
        {person && (
          <>
            <Property icon={<GraduationCap size={14} />} label="Studied at">
              {person.education.length ? person.education.join(", ") : <span className="text-faint">Not in public sources</span>}
            </Property>
            <Property icon={<Briefcase size={14} />} label="Before this">
              {person.priorCompanies.length ? person.priorCompanies.join(", ") : <span className="text-faint">Not in public sources</span>}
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

      <div className="p-5">
        <h3 className="mb-2 text-xs font-medium text-muted">About {company.name}</h3>
        <p className="text-[13px] leading-relaxed text-ink">{company.product}</p>
        {company.hook && <p className="mt-2 text-[13px] leading-relaxed text-muted">{company.hook}</p>}
        {!person && (
          <p className="mt-3 text-xs text-faint">
            This company is in the database, but its founders aren&apos;t found in public sources yet, so there is nobody to write to.
          </p>
        )}
        {person && (
          <Link href={`/people/${person.id}`} className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-ink underline decoration-line-strong underline-offset-2 hover:text-accent">
            Sources and email finder <ArrowUpRight size={12} />
          </Link>
        )}
      </div>
    </div>
  );
}
