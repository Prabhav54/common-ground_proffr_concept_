import Link from "next/link";
import { NavLink } from "./nav-link";

const NAV = [
  { href: "/onboarding", label: "Your background", step: "1" },
  { href: "/discover", label: "People", step: "2" },
  { href: "/tracker", label: "Outreach", step: "3" },
  { href: "/database", label: "Startup database", step: "" },
];

export function Sidebar() {
  return (
    <aside className="sticky top-0 flex h-screen w-56 shrink-0 flex-col border-r border-line bg-card">
      <Link href="/" className="border-b border-line px-5 py-4">
        <div className="text-[15px] font-semibold tracking-tight">Founder Outreach</div>
        <div className="text-xs text-muted">Indian startups · test sends only</div>
      </Link>
      <nav className="flex flex-col gap-0.5 p-2">
        {NAV.map((item) => (
          <NavLink key={item.href} href={item.href} step={item.step}>
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto border-t border-line px-5 py-4 text-xs leading-relaxed text-muted">
        Emails go only to your own test inbox. No founder is ever contacted from this app.
      </div>
    </aside>
  );
}
