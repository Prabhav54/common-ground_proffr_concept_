import { Sidebar } from "@/components/layout/sidebar";
import { CommandPalette, type PaletteItem } from "@/components/layout/command-palette";
import { loadDirectory } from "@/modules/directory";

const PAGES: PaletteItem[] = [
  { kind: "page", label: "People", hint: "Founders ranked by what you share", href: "/discover" },
  { kind: "page", label: "Startups", hint: "All 250 funded startups, filterable", href: "/database" },
  { kind: "page", label: "Review queue", hint: "Read, edit and test-send drafts", href: "/queue" },
  { kind: "page", label: "Outreach", hint: "Sent emails and follow-ups due", href: "/tracker" },
  { kind: "page", label: "Your background", hint: "Resume, college, past work, target role", href: "/onboarding" },
  { kind: "page", label: "How emails are found", hint: "Patterns, DNS checks and providers", href: "/method" },
];

async function paletteItems(): Promise<PaletteItem[]> {
  try {
    const { companies, people } = await loadDirectory();
    const byId = new Map(companies.map((c) => [c.id, c]));
    const founders: PaletteItem[] = people.map((p) => {
      const c = byId.get(p.companyId);
      return {
        kind: "person",
        label: p.name,
        hint: [p.role, c?.name].filter(Boolean).join(" · "),
        href: `/people/${p.id}`,
        keywords: [...p.education, ...p.priorCompanies].join(" "),
      };
    });
    const startups: PaletteItem[] = companies.map((c) => ({
      kind: "company",
      label: c.name,
      hint: [c.sector, c.stage, c.city].filter(Boolean).join(" · "),
      href: `/database?q=${encodeURIComponent(c.name)}`,
      keywords: c.product,
    }));
    return [...PAGES, ...founders, ...startups];
  } catch {
    return PAGES;
  }
}

/** Every working screen shares the sidebar and the Ctrl K search; the landing page at / does not. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const items = await paletteItems();
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="min-w-0 flex-1 animate-[fade-up_.25s_ease-out]">{children}</main>
      <CommandPalette items={items} />
    </div>
  );
}
