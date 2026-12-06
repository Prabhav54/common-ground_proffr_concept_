import Link from "next/link";
import { Bell, Building2, Inbox, ListChecks, MailSearch, Send, UserRound, Users } from "lucide-react";
import { Monogram } from "@/components/ui";
import { getSessionId } from "@/lib/session";
import { getProfile } from "@/modules/profile";
import { listOutreach } from "@/modules/outreach";
import { mailMode } from "@/modules/outreach/mailer";
import { NavLink } from "./nav-link";
import { Wordmark } from "./wordmark";
import { SearchButton } from "./command-palette";

async function loadShellState() {
  try {
    const sessionId = await getSessionId();
    const [profile, outreach] = await Promise.all([getProfile(sessionId), listOutreach(sessionId)]);
    return {
      name: profile?.facts.name ?? "",
      school: profile?.facts.education[0]?.institution ?? "",
      testEmail: profile?.testEmail ?? null,
      drafts: outreach.filter((o) => o.status === "draft").length,
      active: outreach.filter((o) => o.status !== "archived" && o.status !== "draft").length,
      due: outreach.filter((o) => o.status === "follow_up_due").length,
    };
  } catch {
    return { name: "", school: "", testEmail: null, drafts: 0, active: 0, due: 0 };
  }
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-5 first:mt-3">
      <div className="px-3 pb-1.5 text-[11px] font-medium text-faint">{label}</div>
      <div className="flex flex-col gap-px">{children}</div>
    </div>
  );
}

export async function Sidebar() {
  const s = await loadShellState();
  const mode = mailMode();

  return (
    <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-line bg-panel">
      <div className="flex h-12 items-center justify-between border-b border-line px-4">
        <Wordmark />
        <Link href="/tracker" className="relative text-muted hover:text-ink" aria-label={`${s.due} follow-ups due`}>
          <Bell size={16} />
          {s.due > 0 && (
            <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-semibold text-accent-ink">
              {s.due}
            </span>
          )}
        </Link>
      </div>

      <SearchButton />
      <nav className="flex-1 overflow-y-auto px-2">
        <Group label="You">
          <NavLink href="/onboarding" icon={<UserRound size={15} />}>Your background</NavLink>
        </Group>
        <Group label="Find">
          <NavLink href="/discover" icon={<Users size={15} />}>People</NavLink>
          <NavLink href="/database" icon={<Building2 size={15} />}>Startups</NavLink>
        </Group>
        <Group label="Write">
          <NavLink href="/queue" icon={<ListChecks size={15} />} count={s.drafts || undefined}>Review queue</NavLink>
          <NavLink href="/tracker" icon={<Send size={15} />} count={s.active || undefined}>Outreach</NavLink>
        </Group>
        <Group label="Method">
          <NavLink href="/method" icon={<MailSearch size={15} />}>How emails are found</NavLink>
        </Group>
      </nav>

      <div className="px-3 pb-3">
        <Link href="/onboarding#test-inbox" className="block rounded-md border border-line bg-card px-3 py-2.5 shadow-card hover:border-line-strong">
          <div className="flex items-center gap-2 text-xs font-medium">
            <Inbox size={13} className="text-muted" />
            Test inbox
            <span className="ml-auto h-1.5 w-1.5 rounded-full bg-good" aria-hidden />
          </div>
          <div className="mt-1 truncate font-mono text-[11px] text-muted">{s.testEmail ?? "not set yet"}</div>
          <div className="mt-1.5 text-[11px] leading-snug text-faint">
            {mode === "smtp" ? "Sends through your SMTP account." : "Caught by Ethereal, never delivered."} Founders are never emailed.
          </div>
        </Link>
      </div>

      <Link href="/onboarding" className="flex items-center gap-2.5 border-t border-line px-4 py-3 hover:bg-raised">
        <Monogram name={s.name || "You"} size={28} rounded="rounded-full" />
        <div className="min-w-0">
          <div className="truncate text-[13px] font-medium">{s.name || "Add your background"}</div>
          <div className="truncate text-xs text-muted">{s.school || "No profile yet"}</div>
        </div>
      </Link>
    </aside>
  );
}
