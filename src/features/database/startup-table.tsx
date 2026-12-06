"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownUp, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { Chip, Monogram } from "@/components/ui";

const PAGE_SIZE = 25;

export type StartupRow = {
  id: string;
  name: string;
  product: string;
  sector: string;
  stage: string;
  stageRaw: string;
  raise: string;
  roundDate: string;
  city: string | null;
  domain: string | null;
  domainVerified: boolean;
  founders: { id: string; name: string }[];
  careers: { url: string; roles: number } | null;
};

type Sort = "name" | "founders" | "recent";
const SORT_LABEL: Record<Sort, string> = { name: "A–Z", founders: "Most founders", recent: "Newest round" };

/** Month-year text such as "Nov 2026" sorts by the parsed date; anything unparseable goes last. */
function dateValue(s: string) {
  const t = Date.parse(`1 ${s}`);
  return Number.isNaN(t) ? 0 : t;
}

export function StartupTable({ rows, initialQuery = "" }: { rows: StartupRow[]; initialQuery?: string }) {
  const [q, setQ] = useState(initialQuery);
  const [sector, setSector] = useState("");
  const [stage, setStage] = useState("");
  const [onlyHiring, setOnlyHiring] = useState(false);
  const [paging, setPaging] = useState({ key: "", page: 0 });
  const [sort, setSort] = useState<Sort>("name");

  const sectors = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of rows) m.set(r.sector, (m.get(r.sector) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [rows]);
  const stages = useMemo(() => [...new Set(rows.map((r) => r.stage))].sort(), [rows]);

  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const out = rows.filter((r) => {
      if (sector && r.sector !== sector) return false;
      if (stage && r.stage !== stage) return false;
      if (onlyHiring && !r.careers?.roles) return false;
      if (!words.length) return true;
      const hay = `${r.name} ${r.product} ${r.city ?? ""} ${r.domain ?? ""} ${r.founders.map((f) => f.name).join(" ")}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
    return out.sort((a, b) =>
      sort === "founders"
        ? b.founders.length - a.founders.length || a.name.localeCompare(b.name)
        : sort === "recent"
          ? dateValue(b.roundDate) - dateValue(a.roundDate) || a.name.localeCompare(b.name)
          : a.name.localeCompare(b.name),
    );
  }, [rows, q, sector, stage, onlyHiring, sort]);

  // Any change to the filters starts from the first page again.
  const filterKey = [q, sector, stage, onlyHiring, sort].join("|");
  const page = paging.key === filterKey ? paging.page : 0;
  const setPage = (next: (p: number) => number) => setPaging({ key: filterKey, page: next(page) });
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const pageRows = shown.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const filtered = q || sector || stage || onlyHiring;

  return (
    <section className="mt-4">
      <div className="sticky top-12 z-10 -mx-1 flex flex-wrap items-center gap-2 bg-page/90 px-1 py-2 backdrop-blur">
        <label className="flex h-9 min-w-0 basis-full flex-1 sm:basis-auto sm:min-w-64 items-center gap-2 rounded-md border border-line bg-card px-3 shadow-card focus-within:border-accent">
          <Search size={14} className="text-faint" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search startups"
            placeholder="Search name, product, city or founder"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-faint"
          />
          {q && (
            <button onClick={() => setQ("")} aria-label="Clear search" className="text-faint hover:text-ink">
              <X size={14} />
            </button>
          )}
        </label>
        <select aria-label="Stage" value={stage} onChange={(e) => setStage(e.target.value)} className="h-9 rounded-md border border-line bg-card px-2 text-sm shadow-card">
          <option value="">Any stage</option>
          {stages.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button
          onClick={() => setOnlyHiring((v) => !v)}
          aria-pressed={onlyHiring}
          className={`press h-9 rounded-md border px-3 text-sm shadow-card ${onlyHiring ? "border-accent bg-accent-soft text-ink" : "border-line bg-card text-muted hover:text-ink"}`}
        >
          Hiring now
        </button>
        <button
          onClick={() => setSort((s) => (s === "name" ? "recent" : s === "recent" ? "founders" : "name"))}
          className="flex h-9 items-center gap-1.5 rounded-md border border-line bg-card px-3 text-sm text-muted shadow-card hover:text-ink"
        >
          <ArrowDownUp size={13} />
          {SORT_LABEL[sort]}
        </button>
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5">
        <button
          onClick={() => setSector("")}
          className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${!sector ? "border-ink bg-ink text-page" : "border-line bg-card text-muted hover:text-ink"}`}
        >
          All sectors <span className="font-mono opacity-70">{rows.length}</span>
        </button>
        {sectors.map(([name, n]) => (
          <button
            key={name}
            onClick={() => setSector(sector === name ? "" : name)}
            className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${sector === name ? "border-ink bg-ink text-page" : "border-line bg-card text-muted hover:text-ink"}`}
          >
            {name} <span className="font-mono opacity-70">{n}</span>
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-lg border border-line bg-card shadow-card">
        <div className="flex items-center justify-between border-b border-line bg-panel px-4 py-2 text-xs text-muted">
          <span>
            {shown.length === 0 ? "No results" : <>Showing <span className="font-mono text-ink">{page * PAGE_SIZE + 1}–{Math.min(shown.length, (page + 1) * PAGE_SIZE)}</span> of {shown.length}</>}
          </span>
          {filtered && (
            <button
              onClick={() => {
                setQ("");
                setSector("");
                setStage("");
                setOnlyHiring(false);
              }}
              className="hover:text-accent"
            >
              Clear filters
            </button>
          )}
        </div>
        {shown.length === 0 ? (
          <div className="px-4 py-16 text-center">
            <div className="font-display text-2xl">Nothing matches</div>
            <p className="mt-1 text-sm text-muted">Try a different search, or clear the filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead className="border-b border-line text-xs text-muted">
              <tr>
                <th className="px-4 py-2 font-normal">Company</th>
                <th className="py-2 font-normal">Sector</th>
                <th className="py-2 font-normal">Round</th>
                <th className="hidden py-2 font-normal lg:table-cell">City</th>
                <th className="hidden py-2 font-normal md:table-cell">Website</th>
                <th className="py-2 font-normal">Founders</th>
                <th className="py-2 pr-4 font-normal">Open roles</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {pageRows.map((c, i) => (
                <tr key={c.id} style={i < 20 ? { animationDelay: `${i * 15}ms` } : undefined} className="row-in group align-top transition-colors hover:bg-panel/70">
                  <td className="px-4 py-2.5">
                    <div className="flex items-start gap-2.5">
                      <Monogram name={c.name} size={28} />
                      <div className="min-w-0">
                        <div className="font-medium">{c.name}</div>
                        <div className="line-clamp-1 max-w-72 text-xs text-muted group-hover:line-clamp-none">{c.product}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 pr-3"><Chip>{c.sector}</Chip></td>
                  <td className="py-2.5 pr-3 text-xs">
                    <span className="font-mono">{c.raise}</span>
                    <div className="text-muted">{c.stageRaw} · {c.roundDate}</div>
                  </td>
                  <td className="hidden py-2.5 pr-3 text-xs lg:table-cell">{c.city ?? <span className="text-faint">—</span>}</td>
                  <td className="hidden py-2.5 pr-3 font-mono text-xs md:table-cell">
                    {c.domain ? (
                      <a href={`https://${c.domain}`} target="_blank" rel="noreferrer" className="hover:text-accent hover:underline">{c.domain}</a>
                    ) : (
                      <span className="text-faint">—</span>
                    )}
                  </td>
                  <td className="py-2.5 pr-3 text-xs">
                    {c.founders.map((p) => (
                      <Link key={p.id} href={`/people/${p.id}`} className="block hover:text-accent">{p.name}</Link>
                    ))}
                  </td>
                  <td className="py-2.5 pr-4 text-xs">
                    {c.careers ? (
                      <a href={c.careers.url} target="_blank" rel="noreferrer" className="hover:text-accent hover:underline">
                        {c.careers.roles ? `${c.careers.roles} listed` : "Careers page"}
                      </a>
                    ) : (
                      <span className="text-faint">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
        {pages > 1 && (
          <nav className="flex items-center justify-between border-t border-line bg-panel px-4 py-2 text-xs text-muted" aria-label="Pages">
            <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0} className="press flex items-center gap-1 rounded px-2 py-1 hover:text-ink disabled:opacity-40">
              <ChevronLeft size={14} /> Previous
            </button>
            <span>
              Page <span className="font-mono text-ink">{page + 1}</span> of {pages}
            </span>
            <button onClick={() => setPage((p) => Math.min(pages - 1, p + 1))} disabled={page >= pages - 1} className="press flex items-center gap-1 rounded px-2 py-1 hover:text-ink disabled:opacity-40">
              Next <ChevronRight size={14} />
            </button>
          </nav>
        )}
      </div>
    </section>
  );
}
