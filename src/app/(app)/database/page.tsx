import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Chip, Crumbs, Monogram, SourceLink, TopBar } from "@/components/ui";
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

export default async function DatabasePage() {
  // Read at request time so a reseed shows up without a redeploy.
  await connection();
  const { companies, people } = await loadDirectory();
  const peopleByCompany = new Map<string, typeof people>();
  for (const p of people) peopleByCompany.set(p.companyId, [...(peopleByCompany.get(p.companyId) ?? []), p]);
  const sorted = [...companies].sort((a, b) => Number(b.researchStatus === "researched") - Number(a.researchStatus === "researched") || a.name.localeCompare(b.name));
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

        <section className="mt-4 overflow-hidden rounded-lg border border-line bg-card shadow-card">
          <table className="w-full text-left">
            <thead className="border-b border-line bg-panel text-xs text-muted">
              <tr>
                <th className="px-4 py-2 font-normal">Company</th>
                <th className="py-2 font-normal">Sector</th>
                <th className="py-2 font-normal">Round</th>
                <th className="py-2 font-normal">City</th>
                <th className="py-2 font-normal">Domain</th>
                <th className="py-2 font-normal">Founders</th>
                <th className="py-2 font-normal">Open roles</th>
                <th className="py-2 pr-4 font-normal">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sorted.map((c) => {
                const founders = peopleByCompany.get(c.id) ?? [];
                return (
                  <tr key={c.id} className="align-top hover:bg-panel/70">
                    <td className="px-4 py-2.5">
                      <div className="flex items-start gap-2.5">
                        <Monogram name={c.name} size={28} />
                        <div className="min-w-0">
                          <div className="font-medium">{c.name}</div>
                          <div className="line-clamp-1 max-w-72 text-xs text-muted">{c.product}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 pr-3"><Chip>{c.sector}</Chip></td>
                    <td className="py-2.5 pr-3 text-xs">
                      <span className="font-mono">{c.raise}</span>
                      <div className="text-muted">{c.stageRaw} · {c.roundDate}</div>
                    </td>
                    <td className="py-2.5 pr-3 text-xs">{c.city ?? <span className="text-faint">—</span>}</td>
                    <td className="py-2.5 pr-3 font-mono text-xs">
                      {c.domain ?? <span className="text-faint">—</span>}
                      {c.domain && !c.domainVerified && <Chip tone="warn" className="ml-1">?</Chip>}
                    </td>
                    <td className="py-2.5 pr-3 text-xs">
                      {founders.length === 0 ? (
                        <span className="text-faint">{c.researchStatus === "researched" ? "None found" : "Not researched"}</span>
                      ) : (
                        founders.map((p) => (
                          <Link key={p.id} href={`/people/${p.id}`} className="block hover:text-accent">{p.name}</Link>
                        ))
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-xs">
                      <OpenRoles companyId={c.id} />
                    </td>
                    <td className="py-2.5 pr-4">{c.sources[0] && <SourceLink href={c.sources[0]} />}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}

function OpenRoles({ companyId }: { companyId: string }) {
  const h = hiringFor(companyId);
  if (!h?.careersUrl) return <span className="text-faint">—</span>;
  return (
    <a href={h.careersUrl} target="_blank" rel="noreferrer" className="hover:text-accent hover:underline">
      {h.roles.length ? `${h.roles.length} listed` : "Careers page"}
    </a>
  );
}
