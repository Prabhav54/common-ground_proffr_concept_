"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, step, children }: { href: string; step: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active =
    pathname === href ||
    pathname.startsWith(`${href}/`) ||
    (href === "/discover" && (pathname.startsWith("/people") || pathname.startsWith("/compose")));
  return (
    <Link
      href={href}
      className={`flex items-center gap-2.5 rounded-md px-3 py-1.5 ${
        active ? "bg-accent-soft font-medium text-accent" : "text-ink hover:bg-page"
      }`}
    >
      <span className={`w-3 font-mono text-xs ${active ? "text-accent" : "text-faint"}`}>{step}</span>
      {children}
    </Link>
  );
}
