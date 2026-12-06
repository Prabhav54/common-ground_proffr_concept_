"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, icon, count, children }: { href: string; icon: React.ReactNode; count?: number; children: React.ReactNode }) {
  const pathname = usePathname();
  const active =
    pathname === href ||
    pathname.startsWith(`${href}/`) ||
    (href === "/discover" && (pathname.startsWith("/people") || pathname.startsWith("/compose")));
  return (
    <Link
      href={href}
      className={`flex items-center gap-2.5 rounded-md px-3 py-[7px] text-[13px] transition-colors ${
        active ? "bg-card font-medium text-ink shadow-card ring-1 ring-line" : "text-muted hover:bg-raised hover:text-ink"
      }`}
    >
      <span className={active ? "text-accent" : "text-faint"}>{icon}</span>
      <span className="flex-1">{children}</span>
      {count !== undefined && <span className="font-mono text-[11px] text-faint">{count}</span>}
    </Link>
  );
}
