import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Card, Chip, PageHeader, SourceLink } from "@/components/ui";
import { loadDirectory } from "@/modules/directory";

export const metadata: Metadata = { title: "Startup database" };

export default async function DatabasePage() {
  // Read at request time so a reseed shows up without a redeploy.
  await connection();
  const { companies, people } = await loadDirectory();
  const peopleByCompany = new Map<string, typeof people>();
  for (const p of people) peopleByCompany.set(p.companyId, [...(peopleByCompany.get(p.companyId) ?? []), p]);
  const sorted = [...companies].sort((a, b) => Number(b.researchStatus === "researched") - Number(a.researchStatus === "researched") || a.name.localeCompare(b.name));
  const researched = companies.filter((c) => c.researchStatus === "researched").length;
  const withDomain = companies.filter((c) => c.domain).length;

  return (
    <>
      <PageHeader
        title="Startup database"
        description={`${companies.length} Indian startups that raised recently, from my own target lists. Founders researched for ${researched} of them (${people.length} people), each fact with a public source. ${withDomain} have a company domain on file.`}
      />
      <Card>
        <table className="w-full text-left">
          <thead className="border-b border-line text-xs text-muted">
            <tr>
              <th className="px-3 py-2 font-normal">Company</th>
              <th className="py-2 font-normal">Sector</th>
              <th className="py-2 font-normal">Round</th>
              <th className="py-2 font-normal">City</th>
              <th className="py-2 font-normal">Domain</th>
              <th className="py-2 font-normal">Founders</th>
              <th className="py-2 pr-3 font-normal">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {sorted.map((c) => {
              const founders = peopleByCompany.get(c.id) ?? [];
              return (
                <tr key={c.id} className="align-top">
                  <td className="px-3 py-2">
                    <div className="font-medium">{c.name}</div>
                    <div className="line-clamp-1 max-w-72 text-xs text-muted">{c.product}</div>
                  </td>
                  <td className="py-2 pr-3 text-xs">{c.sector}</td>
                  <td className="py-2 pr-3 text-xs">
                    <span className="font-mono">{c.raise}</span>
                    <div className="text-muted">{c.stageRaw} · {c.roundDate}</div>
                  </td>
                  <td className="py-2 pr-3 text-xs">{c.city ?? <span className="text-faint">—</span>}</td>
                  <td className="py-2 pr-3 font-mono text-xs">
                    {c.domain ?? <span className="text-faint">—</span>}
                    {c.domain && !c.domainVerified && <Chip tone="warn" className="ml-1">?</Chip>}
                  </td>
                  <td className="py-2 pr-3 text-xs">
                    {founders.length === 0 ? (
                      <span className="text-faint">{c.researchStatus === "researched" ? "None found" : "Not researched"}</span>
                    ) : (
                      founders.map((p) => (
                        <Link key={p.id} href={`/people/${p.id}`} className="block hover:text-accent">{p.name}</Link>
                      ))
                    )}
                  </td>
                  <td className="py-2 pr-3">{c.sources[0] && <SourceLink href={c.sources[0]} />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </>
  );
}
