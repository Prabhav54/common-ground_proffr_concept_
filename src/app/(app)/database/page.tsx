import type { Metadata } from "next";
import { connection } from "next/server";
import { Crumbs, TopBar } from "@/components/ui";
import { StartupTable, type StartupRow } from "@/features/database/startup-table";
import { loadDirectory } from "@/modules/directory";
import { hiringFor } from "@/modules/hiring";

export const metadata: Metadata = { title: "Startup database" };

function Stat({ value, label, of }: { value: number; label: string; of?: number }) {
  return (
    <div>
      <div className="text-4xl font-semibold tracking-tight tabular-nums">
        {value}
        {of !== undefined && <span className="text-xl text-faint">/{of}</span>}
      </div>
      <div className="mt-1 text-xs text-muted">{label}</div>
    </div>
  );
}

export default async function DatabasePage({ searchParams }: PageProps<"/database">) {
  const { q } = (await searchParams) as { q?: string };
  // Read at request time so a reseed shows up without a redeploy.
  await connection();
  const { companies, people } = await loadDirectory();
  const peopleByCompany = new Map<string, typeof people>();
  for (const p of people) peopleByCompany.set(p.companyId, [...(peopleByCompany.get(p.companyId) ?? []), p]);
  const sorted = [...companies].sort((a, b) => Number(b.researchStatus === "researched") - Number(a.researchStatus === "researched") || a.name.localeCompare(b.name));
  const rows: StartupRow[] = sorted.map((c) => {
    const h = hiringFor(c.id);
    return {
      id: c.id,
      name: c.name,
      product: c.product,
      sector: c.sector,
      stage: c.stage,
      stageRaw: c.stageRaw,
      raise: c.raise,
      roundDate: c.roundDate,
      city: c.city,
      domain: c.domain,
      domainVerified: c.domainVerified,
      researched: c.researchStatus === "researched",
      source: c.sources[0] ?? null,
      founders: (peopleByCompany.get(c.id) ?? []).map((p) => ({ id: p.id, name: p.name })),
      careers: h?.careersUrl ? { url: h.careersUrl, roles: h.roles.length } : null,
    };
  });
  const researched = companies.filter((c) => c.researchStatus === "researched").length;
  const withDomain = companies.filter((c) => c.domain).length;

  const bySector = new Map<string, number>();
  for (const c of companies) bySector.set(c.sector, (bySector.get(c.sector) ?? 0) + 1);
  const sectors = [...bySector.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const maxSector = sectors[0]?.[1] ?? 1;

  return (
    <>
      <TopBar>
        <Crumbs items={[{ label: "Startups" }]} />
      </TopBar>
      <div className="px-8 pb-10 pt-6">
        <section className="grid gap-8 rounded-xl border border-line bg-card p-8 shadow-card lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <h1 className="font-display text-[40px] leading-tight">Indian startups that raised recently</h1>
            <p className="mt-1 max-w-lg text-[13px] text-muted">
              Built from my own target lists, not a bought list. Every founder fact carries a public source; a blank means I couldn&apos;t source it.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-4">
              <Stat value={companies.length} label="startups" />
              <Stat value={researched} of={companies.length} label="founders researched" />
              <Stat value={people.length} label="founders on file" />
              <Stat value={withDomain} of={companies.length} label="have a domain" />
            </div>
          </div>
          <div>
            <div className="mb-3 text-xs font-medium text-muted">By sector</div>
            <ul className="grid gap-1.5">
              {sectors.map(([name, n]) => (
                <li key={name} className="grid grid-cols-[150px_1fr_28px] items-center gap-3 text-xs">
                  <span className="truncate text-muted">{name}</span>
                  <span className="h-4 overflow-hidden rounded-sm bg-raised">
                    <span className="block h-full rounded-sm bg-ink" style={{ width: `${(n / maxSector) * 100}%` }} />
                  </span>
                  <span className="text-right font-mono tabular-nums">{n}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <StartupTable rows={rows} initialQuery={q ?? ""} />
      </div>
    </>
  );
}
