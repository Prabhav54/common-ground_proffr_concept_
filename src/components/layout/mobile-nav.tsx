"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, ListChecks, Search, Send, Users } from "lucide-react";

const ITEMS = [
  { href: "/discover", label: "People", icon: Users },
  { href: "/database", label: "Startups", icon: Building2 },
  { href: "/queue", label: "Review", icon: ListChecks },
  { href: "/tracker", label: "Outreach", icon: Send },
];

/** Bottom tab bar for phones, where the sidebar is hidden. */
export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-panel/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`) || (href === "/discover" && (pathname.startsWith("/people") || pathname.startsWith("/compose")));
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex flex-col items-center gap-0.5 py-2 text-[10px] ${active ? "text-accent" : "text-muted"}`}>
            <Icon size={18} />
            {label}
          </Link>
        );
      })}
      <button onClick={() => window.dispatchEvent(new Event("open-command-palette"))} className="flex flex-col items-center gap-0.5 py-2 text-[10px] text-muted">
        <Search size={18} />
        Search
      </button>
    </nav>
  );
}
