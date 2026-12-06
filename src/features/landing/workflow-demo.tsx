"use client";

import { useEffect, useRef, useState } from "react";
import { Building2, Check, FileText, ListChecks, Pause, Play, Send, Sparkles, Users } from "lucide-react";
import { Fit, Monogram } from "@/components/ui";
import { Mark } from "@/components/layout/wordmark";
import { ReasonChips } from "@/features/discover/reason-chips";
import type { MatchReason } from "@/modules/matching";

export type DemoRow = { id: string; name: string; role: string; company: string; score: number; reasons: MatchReason[] };
export type DemoDraft = { to: string; company: string; subject: string; body: string; words: number };

/** One loop, in milliseconds: upload, rank, pick, write, send. */
const STEPS = [
  { key: "upload", label: "Add your resume", until: 2600 },
  { key: "rank", label: "Rank founders", until: 4600 },
  { key: "list", label: "Pick who to write to", until: 7000 },
  { key: "draft", label: "Write the email", until: 11800 },
  { key: "send", label: "Send", until: 14000 },
] as const;
const LOOP = 14000;
const TICK = 40;

const FACTS = ["IIT BHU", "B.Tech", "Practo", "Product Analyst", "SQL", "Python"];

/**
 * A short, looping walk-through of the product, built from the real data on
 * the page rather than a recorded video: it stays sharp at any size, weighs
 * nothing, and is always current. Pauses on demand and for reduced motion.
 */
export function WorkflowDemo({ rows, draft }: { rows: DemoRow[]; draft: DemoDraft }) {
  const [t, setT] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.25 });
    if (root.current) io.observe(root.current);
    return () => {
      mq.removeEventListener("change", apply);
      io.disconnect();
    };
  }, []);

  const running = visible && !paused && !reduced;
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setT((x) => (x + TICK) % LOOP), TICK);
    return () => window.clearInterval(id);
  }, [running]);

  // With reduced motion, hold the most telling frame: the finished draft.
  const time = reduced ? 11500 : t;
  const stepIndex = STEPS.findIndex((s) => time < s.until);
  const step = STEPS[stepIndex]?.key ?? "send";
  const startOf = (i: number) => (i === 0 ? 0 : STEPS[i - 1].until);
  const local = time - startOf(stepIndex);

  const typed = step === "draft" ? draft.body.slice(0, Math.floor((local / 3600) * draft.body.length)) : draft.body;
  const showDraft = step === "draft" || step === "send";
  const checked = step === "send" || (step === "draft" && local > 3800);

  return (
    <div ref={root} className="relative overflow-hidden rounded-[22px] border border-line bg-[radial-gradient(120%_90%_at_0%_0%,#ffe2cc_0%,transparent_55%),radial-gradient(90%_90%_at_100%_100%,#ffd6b8_0%,transparent_55%),linear-gradient(180deg,#fbf3ea,#f6f5f0)] p-3 shadow-pop sm:p-8 md:p-12">
      <div className="mx-auto flex h-[440px] max-w-5xl overflow-hidden rounded-xl border border-line bg-card shadow-[0_30px_60px_-30px_rgb(26_26_23/0.35)] sm:h-[480px]">
        {/* Mini sidebar */}
        <div className="hidden w-12 shrink-0 flex-col items-center gap-3 border-r border-line bg-panel py-3 sm:flex">
          <Mark size={22} />
          <span className="mt-2 h-px w-6 bg-line" />
          {[FileText, Users, Building2, ListChecks, Send].map((Icon, i) => {
            const on = (step === "upload" && i === 0) || ((step === "rank" || step === "list") && i === 1) || (step === "draft" && i === 3) || (step === "send" && i === 4);
            return (
              <span key={i} className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors duration-300 ${on ? "bg-card text-accent shadow-card ring-1 ring-line" : "text-faint"}`}>
                <Icon size={14} />
              </span>
            );
          })}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-11 shrink-0 items-center border-b border-line px-4 text-[13px] font-semibold">
            {step === "upload" ? "Your background" : step === "rank" || step === "list" ? "People" : "Draft"}
            <span className="ml-auto flex items-center gap-1.5 text-[11px] font-normal text-muted">
              <span className="font-mono text-faint">{stepIndex + 1}/5</span> {STEPS[stepIndex]?.label}
            </span>
          </div>

          <div className="relative min-h-0 flex-1 bg-page">
            {step === "upload" && (
              <div key="upload" className="flex h-full animate-[fade-in_.3s_ease-out] flex-col items-center justify-center gap-5 px-6">
                <div className="flex w-full max-w-sm items-center gap-3 rounded-lg border border-line bg-card p-3 shadow-card">
                  <span className="flex h-9 w-9 items-center justify-center rounded-md bg-accent-soft text-accent"><FileText size={16} /></span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium">aarav_resume.pdf</div>
                    <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-raised">
                      <div className="h-full rounded-full bg-accent transition-[width] duration-100" style={{ width: `${Math.min(100, (local / 1100) * 100)}%` }} />
                    </div>
                  </div>
                  {local > 1100 && <Check size={16} className="animate-[pop-in_.2s_ease-out] text-good" />}
                </div>
                <div className="flex max-w-sm flex-wrap justify-center gap-1.5">
                  {FACTS.map((f, i) =>
                    local > 1200 + i * 180 ? (
                      <span key={f} className="animate-[pop-in_.25s_var(--ease-out)] rounded-full border border-line bg-card px-2.5 py-1 text-xs shadow-card">{f}</span>
                    ) : null,
                  )}
                </div>
              </div>
            )}

            {step === "rank" && (
              <div key="rank" className="flex h-full animate-[fade-in_.3s_ease-out] flex-col items-center justify-center gap-3 text-center">
                <div className="grid grid-cols-3 gap-1">
                  {Array.from({ length: 9 }, (_, i) => (
                    <span key={i} className="h-3 w-3 rounded-[3px] bg-accent transition-opacity duration-200" style={{ opacity: (Math.floor(local / 120) + i) % 9 < 5 ? 1 : 0.25 }} />
                  ))}
                </div>
                <div className="text-[14px] font-semibold">Ranking founders against your profile</div>
                <div className="text-xs text-muted">Matching your college, work and roles against every founder</div>
                <div className="mt-1 h-1 w-48 overflow-hidden rounded-full bg-raised">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, (local / 1800) * 100)}%` }} />
                </div>
              </div>
            )}

            {(step === "list" || showDraft) && (
              <div key="work" className="grid h-full animate-[fade-in_.3s_ease-out] grid-cols-1 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                <ul className={`divide-y divide-line border-r border-line bg-card ${showDraft ? "hidden md:block" : ""}`}>
                  {rows.map((r, i) => {
                    const picked = (step === "list" && local > 1500 && i === 0) || (showDraft && i === 0);
                    return (
                      <li
                        key={r.id}
                        style={{ animationDelay: `${i * 110}ms` }}
                        className={`row-in flex items-center gap-3 px-4 py-3 transition-colors duration-300 ${picked ? "bg-accent-soft/60 shadow-[inset_2px_0_0_var(--color-accent)]" : ""}`}
                      >
                        <Monogram name={r.name} size={30} rounded="rounded-full" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[13px] font-medium">{r.name}</div>
                          <div className="truncate text-[11px] text-muted">{r.role} · {r.company}</div>
                          <div className="mt-1"><ReasonChips reasons={r.reasons} limit={1} /></div>
                        </div>
                        <Fit value={r.score} showWord={false} />
                      </li>
                    );
                  })}
                </ul>
                {showDraft ? (
                  <div key="draft" className="flex min-h-0 animate-[fade-in_.3s_ease-out] flex-col bg-card p-4">
                    <div className="text-[11px] text-muted">To {draft.to} · {draft.company}</div>
                    <div className="mt-0.5 text-[13px] font-semibold">{draft.subject}</div>
                    <p className="mt-2 min-h-0 flex-1 overflow-hidden whitespace-pre-line text-[12px] leading-[1.65]">
                      {typed}
                      {step === "draft" && typed.length < draft.body.length && <span className="ml-px inline-block h-3.5 w-px translate-y-0.5 animate-pulse bg-ink" />}
                    </p>
                    <div className="mt-2 flex items-center gap-2 border-t border-line pt-2 text-[11px]">
                      {checked ? (
                        <span className="flex animate-[fade-in_.3s_ease-out] items-center gap-1 text-good"><Check size={12} /> Nothing your profile can&apos;t back up</span>
                      ) : (
                        <span className="text-faint">Checking claims…</span>
                      )}
                      <span className={`ml-auto inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold text-accent-ink transition-transform duration-150 ${step === "send" && local < 500 ? "scale-95 bg-accent-hover" : "bg-accent"}`}>
                        <Send size={11} /> Send
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="hidden flex-col items-center justify-center gap-2 bg-page text-center md:flex">
                    <Sparkles size={18} className="text-accent" />
                    <div className="text-[13px] font-medium">{rows.length} strong matches</div>
                    <div className="max-w-56 text-xs text-muted">Each one comes with the reason you two should talk.</div>
                  </div>
                )}
              </div>
            )}

            {step === "send" && local > 450 && (
              <div className="absolute inset-x-0 bottom-4 flex justify-center">
                <div className="flex animate-[pop-in_.3s_var(--ease-out)] items-center gap-2 rounded-lg border border-line-strong bg-card px-3.5 py-2 text-[12px] shadow-pop">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-good text-white"><Check size={12} /></span>
                  Sent from your Gmail · follow-up set for 5 days
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Step rail */}
      <div className="mx-auto mt-4 flex max-w-5xl items-center gap-2">
        {STEPS.map((s, i) => (
          <button
            key={s.key}
            onClick={() => {
              setT(startOf(i) + 1);
              setPaused(false);
            }}
            className="group flex flex-1 flex-col gap-1.5 text-left"
            aria-label={`Show step ${i + 1}: ${s.label}`}
          >
            <span className="h-1 overflow-hidden rounded-full bg-ink/10">
              <span
                className="block h-full rounded-full bg-accent"
                style={{ width: i < stepIndex ? "100%" : i > stepIndex ? "0%" : `${(local / (s.until - startOf(i))) * 100}%` }}
              />
            </span>
            <span className={`hidden text-[11px] sm:block ${i === stepIndex ? "text-ink" : "text-muted group-hover:text-ink"}`}>{s.label}</span>
          </button>
        ))}
        <button
          onClick={() => setPaused((p) => !p)}
          className="press ml-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-card text-ink shadow-card hover:bg-raised"
          aria-label={paused ? "Play the walkthrough" : "Pause the walkthrough"}
        >
          {paused || reduced ? <Play size={14} /> : <Pause size={14} />}
        </button>
      </div>
    </div>
  );
}
