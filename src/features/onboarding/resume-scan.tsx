"use client";

import { useEffect, useState } from "react";
import { FileText } from "lucide-react";

const STAGES = ["Reading your resume", "Finding your education", "Finding internships and roles", "Picking out projects and skills"];

/** Shown while a resume is being read: a page being scanned, with what's being looked for. */
export function ResumeScan({ name }: { name: string }) {
  const [stage, setStage] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 450);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div role="status" aria-live="polite" className="flex animate-[fade-in_.2s_ease-out] items-center gap-5 rounded-lg border border-accent/30 bg-accent-soft/50 p-4">
      <div className="relative h-[84px] w-[66px] shrink-0 overflow-hidden rounded-md border border-line bg-card shadow-card">
        <div className="grid gap-1.5 p-2.5 pt-3">
          {[80, 55, 100, 90, 65, 100, 75].map((w, i) => (
            <span key={i} className="h-1 rounded-full bg-raised" style={{ width: `${w}%` }} />
          ))}
        </div>
        <span className="absolute inset-x-0 h-6 animate-[scan_1.4s_ease-in-out_infinite] bg-[linear-gradient(180deg,transparent,rgb(255_102_0/0.28),transparent)]" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-[13px] font-medium">
          <FileText size={14} className="text-accent" />
          <span className="truncate">{name}</span>
        </div>
        <ul className="mt-2 grid gap-1">
          {STAGES.map((s, i) => (
            <li key={s} className={`flex items-center gap-2 text-xs transition-opacity duration-300 ${i <= stage ? "opacity-100" : "opacity-0"}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${i < stage ? "bg-good" : "animate-pulse bg-accent"}`} />
              <span className={i < stage ? "text-muted" : "text-ink"}>{s}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
