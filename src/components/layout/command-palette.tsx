"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, CornerDownLeft, FileText, Search, UserRound } from "lucide-react";

export type PaletteItem = {
  kind: "page" | "person" | "company";
  label: string;
  hint: string;
  href: string;
  /** Extra words that should match but are not shown, e.g. a founder's college. */
  keywords?: string;
};

const KIND_ICON = {
  page: <FileText size={14} />,
  person: <UserRound size={14} />,
  company: <Building2 size={14} />,
};
const KIND_LABEL = { page: "Go to", person: "Founders", company: "Startups" };

/** Every word of the query must appear somewhere in the item; earlier hits in the label rank higher. */
function search(items: PaletteItem[], q: string): PaletteItem[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return items.filter((i) => i.kind === "page");
  const scored: { item: PaletteItem; score: number }[] = [];
  for (const item of items) {
    const label = item.label.toLowerCase();
    const hay = `${label} ${item.hint.toLowerCase()} ${item.keywords?.toLowerCase() ?? ""}`;
    if (!words.every((w) => hay.includes(w))) continue;
    const at = label.indexOf(words[0]);
    scored.push({ item, score: (at === 0 ? 0 : at > 0 ? 1 : 2) + (item.kind === "page" ? -0.5 : 0) });
  }
  return scored.sort((a, b) => a.score - b.score).slice(0, 40).map((s) => s.item);
}

export function CommandPalette({ items }: { items: PaletteItem[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const results = useMemo(() => search(items, q), [items, q]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "/" && !open && !(e.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) {
        e.preventDefault();
        setOpen(true);
      }
    }
    function onOpen() {
      setOpen(true);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("open-command-palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("open-command-palette", onOpen);
    };
  }, [open]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function close() {
    setOpen(false);
    setQ("");
    setActive(0);
  }

  function go(item: PaletteItem | undefined) {
    if (!item) return;
    close();
    router.push(item.href);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex animate-[fade-in_.15s_ease-out] items-start justify-center bg-ink/20 px-4 pt-[14vh] backdrop-blur-[3px]" onMouseDown={close}>
      <div
        role="dialog"
        aria-label="Search founders, startups and pages"
        className="w-full max-w-xl animate-[pop-in_.2s_var(--ease-out)] overflow-hidden rounded-xl border border-line bg-card shadow-pop"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-line px-4">
          <Search size={16} className="text-faint" />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                go(results[active]);
              } else if (e.key === "Escape") {
                close();
              }
            }}
            placeholder="Search a founder, startup, college or page"
            className="h-12 flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint"
          />
          <kbd>esc</kbd>
        </div>
        <div ref={listRef} className="max-h-[52vh] overflow-y-auto p-1.5">
          {results.length === 0 && <div className="px-3 py-8 text-center text-sm text-muted">Nothing matches “{q}”.</div>}
          {results.map((item, i) => {
            const header = item.kind !== results[i - 1]?.kind ? KIND_LABEL[item.kind] : null;
            return (
              <div key={item.href + item.label}>
                {header && <div className="px-3 pb-1 pt-2.5 text-[11px] font-medium text-faint">{header}</div>}
                <button
                  data-index={i}
                  onMouseMove={() => setActive(i)}
                  onClick={() => go(item)}
                  className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left transition-colors duration-100 ${i === active ? "bg-raised" : ""}`}
                >
                  <span className="text-muted">{KIND_ICON[item.kind]}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{item.label}</span>
                    <span className="block truncate text-xs text-muted">{item.hint}</span>
                  </span>
                  {i === active && <CornerDownLeft size={13} className="text-faint" />}
                </button>
              </div>
            );
          })}
        </div>
        <div className="flex items-center gap-4 border-t border-line bg-panel px-4 py-2 text-[11px] text-muted">
          <span><kbd>↑</kbd> <kbd>↓</kbd> move</span>
          <span><kbd>↵</kbd> open</span>
          <span className="ml-auto">
            {items.filter((i) => i.kind === "person").length} founders · {items.filter((i) => i.kind === "company").length} startups
          </span>
        </div>
      </div>
    </div>
  );
}

/** Sidebar button that opens the palette; the shortcut works anywhere in the app. */
export function SearchButton() {
  return (
    <button
      onClick={() => window.dispatchEvent(new Event("open-command-palette"))}
      className="press mx-2 mt-3 flex w-[calc(100%-1rem)] items-center gap-2 rounded-md border border-line bg-card px-2.5 py-1.5 text-[13px] text-muted shadow-card hover:border-line-strong hover:text-ink"
    >
      <Search size={14} />
      Search
      <kbd className="ml-auto">Ctrl K</kbd>
    </button>
  );
}
