import Link from "next/link";
import { Bell, Building2, ListChecks, LogOut, Send, UserRound, Users } from "lucide-react";
import { Monogram } from "@/components/ui";
import { getSessionId, getUserId } from "@/lib/session";
import { getUser } from "@/modules/accounts";
import { getProfile } from "@/modules/profile";
import { listOutreach } from "@/modules/outreach";
import { NavLink } from "./nav-link";
import { Wordmark } from "./wordmark";
import { SearchButton } from "./command-palette";

async function loadShellState() {
  try {
    const [sessionId, userId] = await Promise.all([getSessionId(), getUserId()]);
    const [profile, outreach, user] = await Promise.all([getProfile(sessionId), listOutreach(sessionId), userId ? getUser(userId) : null]);
    return {
      email: user?.email ?? null,
      name: profile?.facts.name ?? "",
      school: profile?.facts.education[0]?.institution ?? "",
      drafts: outreach.filter((o) => o.status === "draft").length,
      active: outreach.filter((o) => o.status !== "archived" && o.status !== "draft").length,
      due: outreach.filter((o) => o.status === "follow_up_due").length,
    };
  } catch {
    return { email: null, name: "", school: "", drafts: 0, active: 0, due: 0 };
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
      </nav>


      <div className="flex items-center border-t border-line">
      <Link href="/onboarding" className="flex min-w-0 flex-1 items-center gap-2.5 px-4 py-3 hover:bg-raised">
        {s.name ? (
          <Monogram name={s.name} size={28} rounded="rounded-full" />
        ) : (
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-dashed border-line-strong text-faint">
            <UserRound size={14} />
          </span>
        )}
        <div className="min-w-0">
          <div className="truncate text-[13px] font-medium">{s.name || "Add your background"}</div>
          <div className="truncate text-xs text-muted">{s.email ?? (s.school || "Upload your resume to start")}</div>
        </div>
      </Link>
      {s.email && (
        <form action="/api/auth/signout" method="post">
          <button className="mr-2 rounded-md p-2 text-faint hover:bg-raised hover:text-ink" aria-label="Sign out" title="Sign out">
            <LogOut size={14} />
          </button>
        </form>
      )}
      </div>
    </aside>
  );
}
