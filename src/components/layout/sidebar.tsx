import Link from "next/link";
import { Bell, Building2, Home, Mail, MailSearch, Send, UserRound, Users } from "lucide-react";
import { Monogram } from "@/components/ui";
import { getSessionId } from "@/lib/session";
import { getProfile } from "@/modules/profile";
import { listOutreach } from "@/modules/outreach";
import { mailMode } from "@/modules/outreach/mailer";
import { NavLink } from "./nav-link";

async function loadShellState() {
  try {
    const sessionId = await getSessionId();
    const [profile, outreach] = await Promise.all([getProfile(sessionId), listOutreach(sessionId)]);
    return {
      name: profile?.facts.name ?? "",
      school: profile?.facts.education[0]?.institution ?? "",
      testEmail: profile?.testEmail ?? null,
      active: outreach.filter((o) => o.status !== "archived").length,
      due: outreach.filter((o) => o.status === "follow_up_due").length,
    };
  } catch {
    return { name: "", school: "", testEmail: null, active: 0, due: 0 };
  }
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-4 first:mt-2">
      <div className="px-3 pb-1 text-[11px] font-medium uppercase tracking-wide text-faint">{label}</div>
      <div className="flex flex-col gap-0.5">{children}</div>
    </div>
  );
}

export async function Sidebar() {
  const s = await loadShellState();
  const mode = mailMode();

  return (
    <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-line bg-panel">
      <div className="flex h-12 items-center justify-between border-b border-line px-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent text-accent-ink">
            <Send size={13} strokeWidth={2.5} />
          </span>
          <span className="text-[14px] font-semibold tracking-tight">Founder Outreach</span>
        </Link>
        <Link href="/tracker" className="relative text-muted hover:text-ink" aria-label={`${s.due} follow-ups due`}>
          <Bell size={16} />
          {s.due > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-warn px-1 font-mono text-[10px] font-semibold text-page">
              {s.due}
            </span>
          )}
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-2">
        <Group label="Start">
          <NavLink href="/" icon={<Home size={15} />}>Home</NavLink>
          <NavLink href="/onboarding" icon={<UserRound size={15} />}>Your background</NavLink>
        </Group>
        <Group label="Discover">
          <NavLink href="/discover" icon={<Users size={15} />}>People</NavLink>
          <NavLink href="/database" icon={<Building2 size={15} />}>Startup database</NavLink>
        </Group>
        <Group label="Your outreach">
          <NavLink href="/tracker" icon={<Send size={15} />} count={s.active || undefined}>Drafts and sends</NavLink>
        </Group>
        <Group label="Method">
          <NavLink href="/method" icon={<MailSearch size={15} />}>How emails are found</NavLink>
        </Group>
      </nav>

      <div className="px-2 pb-2">
        <Link href="/onboarding#test-inbox" className="block rounded-lg border border-line bg-card p-3 hover:border-line-strong">
          <div className="flex items-center gap-2 text-[13px] font-medium">
            <Mail size={14} className="text-accent" />
            Test inbox
          </div>
          <div className="mt-1 truncate font-mono text-xs text-muted">{s.testEmail ?? "not set yet"}</div>
          <div className="mt-2 text-[11px] leading-snug text-faint">
            {mode === "smtp" ? "Sends through your SMTP account." : "Captured by Ethereal, never delivered."} Founders are never emailed.
          </div>
        </Link>
      </div>

      <div className="flex items-center gap-2.5 border-t border-line px-4 py-3">
        <Monogram name={s.name || "You"} size={28} rounded="rounded-full" />
        <div className="min-w-0">
          <div className="truncate text-[13px] font-medium">{s.name || "Add your background"}</div>
          <div className="truncate text-xs text-muted">{s.school || "No profile yet"}</div>
        </div>
      </div>
    </aside>
  );
}
