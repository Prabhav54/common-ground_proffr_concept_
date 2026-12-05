"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ButtonLink, Card, Empty, Input, Score, Select } from "@/components/ui";
import { CITY_OPTIONS, SECTORS, STAGE_BUCKETS } from "@/lib/options";
import { ReasonChips } from "./reason-chips";
import type { DiscoverRow } from "./types";

const PAGE = 40;

export function DiscoverTable({ rows }: { rows: DiscoverRow[] }) {
  const [q, setQ] = useState("");
  const [sector, setSector] = useState("");
  const [stage, setStage] = useState("");
  const [city, setCity] = useState("");
  const [researchedOnly, setResearchedOnly] = useState(true);
  const [limit, setLimit] = useState(PAGE);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!researchedOnly || r.person) &&
        (!sector || r.company.sector === sector) &&
        (!stage || r.company.stage === stage) &&
        (!city || r.company.city === city) &&
        (!needle || `${r.person?.name ?? ""} ${r.company.name} ${r.company.product}`.toLowerCase().includes(needle)),
    );
  }, [rows, q, sector, stage, city, researchedOnly]);

  const reset = () => setLimit(PAGE);

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2.5">
        <Input className="w-56" placeholder="Search name, company, product" value={q} onChange={(e) => { setQ(e.target.value); reset(); }} />
        <Select value={sector} onChange={(e) => { setSector(e.target.value); reset(); }} aria-label="Sector">
          <option value="">All sectors</option>
          {SECTORS.map((s) => <option key={s}>{s}</option>)}
        </Select>
        <Select value={stage} onChange={(e) => { setStage(e.target.value); reset(); }} aria-label="Stage">
          <option value="">All stages</option>
          {STAGE_BUCKETS.map((s) => <option key={s}>{s}</option>)}
        </Select>
        <Select value={city} onChange={(e) => { setCity(e.target.value); reset(); }} aria-label="City">
          <option value="">All cities</option>
          {CITY_OPTIONS.map((s) => <option key={s}>{s}</option>)}
        </Select>
        <label className="ml-1 flex items-center gap-1.5 text-[13px]">
          <input type="checkbox" className="accent-accent" checked={researchedOnly} onChange={(e) => { setResearchedOnly(e.target.checked); reset(); }} />
          Founders found only
        </label>
        <span className="ml-auto font-mono text-xs text-muted">{filtered.length} rows</span>
      </div>

      {filtered.length === 0 ? (
        <Empty title="No one matches these filters" />
      ) : (
        <table className="w-full text-left">
          <thead className="border-b border-line text-xs text-muted">
            <tr>
              <th className="w-10 px-3 py-2 font-normal">#</th>
              <th className="w-24 py-2 font-normal">Score</th>
              <th className="py-2 font-normal">Person</th>
              <th className="py-2 font-normal">Company</th>
              <th className="py-2 font-normal">Why</th>
              <th className="w-36 py-2 pr-3 font-normal" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filtered.slice(0, limit).map((r, i) => (
              <tr key={r.person?.id ?? r.company.id} className="align-top hover:bg-page">
                <td className="px-3 py-2.5 font-mono text-xs text-faint">{i + 1}</td>
                <td className="py-2.5">
                  <Score value={r.score} />
                </td>
                <td className="py-2.5 pr-4">
                  {r.person ? (
                    <Link href={`/people/${r.person.id}`} className="font-medium hover:text-accent">
                      {r.person.name}
                    </Link>
                  ) : (
                    <span className="text-muted">Founder not researched</span>
                  )}
                  <div className="text-xs text-muted">{r.person?.role}</div>
                </td>
                <td className="py-2.5 pr-4">
                  <div className="font-medium">{r.company.name}</div>
                  <div className="text-xs text-muted">
                    {r.company.sector} · {r.company.stageRaw}
                    {r.company.city ? ` · ${r.company.city}` : ""}
                  </div>
                </td>
                <td className="max-w-xs py-2.5 pr-4">
                  <ReasonChips reasons={r.reasons} />
                </td>
                <td className="py-2.5 pr-3 text-right">
                  {r.person && (
                    <div className="flex justify-end gap-1.5">
                      <ButtonLink href={`/people/${r.person.id}`} variant="ghost">Profile</ButtonLink>
                      <ButtonLink href={`/compose/${r.person.id}`}>Draft</ButtonLink>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {filtered.length > limit && (
        <div className="border-t border-line px-3 py-2 text-center">
          <button className="text-[13px] text-accent hover:underline" onClick={() => setLimit((l) => l + PAGE)}>
            Show {Math.min(PAGE, filtered.length - limit)} more
          </button>
        </div>
      )}
    </Card>
  );
}
