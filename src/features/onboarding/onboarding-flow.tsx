"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, FileText, Mail, UploadCloud } from "lucide-react";
import { Button, Field, Input, Notice, Textarea } from "@/components/ui";
import { ToggleGroup } from "@/components/ui/toggle-group";
import { RowsEditor } from "@/components/ui/rows-editor";
import { CITY_OPTIONS, ROLE_OPTIONS, SECTORS, STAGE_BUCKETS } from "@/lib/options";
import type { OnboardingAnswers, ProfileFacts } from "@/types/profile";

type Props = {
  initialFacts: ProfileFacts | null;
  initialRawText: string;
  /** The Gmail address sending is connected to, if any. */
  sender: string | null;
  authEnabled: boolean;
};

function answersFrom(f: ProfileFacts | null): OnboardingAnswers {
  return {
    targetRoles: f?.targetRoles ?? [],
    preferredSectors: f?.preferredSectors ?? [],
    preferredStages: f?.preferredStages ?? [],
    preferredCities: f?.preferredCities ?? [],
    openToRelocate: f?.openToRelocate ?? true,
    hometown: f?.hometown ?? "",
    interests: [],
  };
}

/** A numbered step: the number is the progress indicator, filled once the step is done. */
function Step({ n, done, title, meta, id, children, footer }: { n: number; done?: boolean; title: string; meta: string; id?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-16 grid-cols-[40px_minmax(0,1fr)] gap-4">
      <div className="flex flex-col items-center">
        <span className={`flex h-8 w-8 items-center justify-center rounded-full border font-mono text-[13px] ${done ? "border-accent bg-accent text-accent-ink" : "border-accent/50 text-accent"}`}>{n}</span>
        <span className="mt-2 w-px flex-1 bg-line-strong" />
      </div>
      <div className="mb-6 rounded-lg border border-line bg-card">
        <div className="border-b border-line px-4 py-3">
          <h2 className="text-[15px] font-semibold">{title}</h2>
          <p className="text-xs text-muted">{meta}</p>
        </div>
        {children}
        {footer && <div className="flex items-center justify-end gap-3 border-t border-line px-4 py-2.5">{footer}</div>}
      </div>
    </section>
  );
}

const splitList = (s: string) => s.split(/\n|,/).map((x) => x.trim()).filter(Boolean);

export function OnboardingFlow({ initialFacts, initialRawText, sender, authEnabled }: Props) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [pasted, setPasted] = useState("");
  const [answers, setAnswers] = useState<OnboardingAnswers>(answersFrom(initialFacts));
  const [facts, setFacts] = useState<ProfileFacts | null>(initialFacts);
  const [rawText, setRawText] = useState(initialRawText);
  const [busy, setBusy] = useState<"extract" | "save" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const setAnswer = <K extends keyof OnboardingAnswers>(k: K, v: OnboardingAnswers[K]) => {
    setAnswers((a) => ({ ...a, [k]: v }));
    // Preferences live on the facts too, so later edits to them are not lost on save.
    setFacts((f) => (f ? { ...f, [k]: v } : f));
  };

  async function extract() {
    setBusy("extract");
    setError(null);
    const form = new FormData();
    if (file) form.set("resume", file);
    if (pasted.trim()) form.set("text", pasted);
    form.set("answers", JSON.stringify(answers));
    const res = await fetch("/api/profile/extract", { method: "POST", body: form });
    const data = await res.json();
    setBusy(null);
    if (!res.ok) return setError(data.error);
    setFacts(data.facts);
    setRawText(data.rawText);
  }

  async function save() {
    if (!facts) return;
    setBusy("save");
    setError(null);
    const put = await fetch("/api/profile", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ facts, rawText }),
    });
    if (!put.ok) {
      setBusy(null);
      return setError((await put.json()).error);
    }
    router.push("/discover");
    router.refresh();
  }

  return (
    <div className="max-w-5xl">
      <Step n={1} done={!!file || !!facts} title="Your resume" meta="PDF up to 5 MB, or paste the text. The file is read once and never stored.">
        <div className="grid gap-4 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <label className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-6 text-center transition-colors ${file ? "border-accent/50 bg-accent-soft" : "border-line-strong bg-panel hover:border-faint"}`}>
            {file ? <FileText size={24} className="text-accent" /> : <UploadCloud size={24} className="text-faint" />}
            <span className="text-[13px] font-medium">{file ? file.name : "Choose a PDF"}</span>
            <span className="text-xs text-muted">{file ? `${(file.size / 1024).toFixed(0)} KB · click to swap` : "or drop it here"}</span>
            <input type="file" accept="application/pdf" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
          <Field label="Or paste resume text">
            <Textarea rows={5} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="Education, experience, projects…" />
          </Field>
        </div>
      </Step>

      <Step
        n={2}
        done={!!facts}
        title="What you're looking for"
        meta="Used for ranking. Skip anything that doesn't matter to you."
        footer={
          <>
            {facts && <span className="text-xs text-muted">Re-extracting replaces the facts in step 3.</span>}
            <Button variant="primary" onClick={extract} disabled={busy !== null || (!file && pasted.trim().length < 40)}>
              {busy === "extract" ? "Reading…" : facts ? "Re-extract facts" : "Extract facts"}
            </Button>
          </>
        }
      >
        <div className="grid gap-4 p-4">
          <Field label="Roles">
            <ToggleGroup options={ROLE_OPTIONS} value={answers.targetRoles} onChange={(v) => setAnswer("targetRoles", v)} />
          </Field>
          <Field label="Other roles" hint="Anything not listed above, comma-separated.">
            <Input
              defaultValue={answers.targetRoles.filter((r) => !(ROLE_OPTIONS as readonly string[]).includes(r)).join(", ")}
              onBlur={(e) => {
                const listed = answers.targetRoles.filter((r) => (ROLE_OPTIONS as readonly string[]).includes(r));
                setAnswer("targetRoles", [...listed, ...splitList(e.target.value)]);
              }}
              placeholder="e.g. Solutions Engineer, Community Manager"
            />
          </Field>
          <Field label="Sectors">
            <ToggleGroup options={SECTORS} value={answers.preferredSectors} onChange={(v) => setAnswer("preferredSectors", v)} />
          </Field>
          <Field label="Stage">
            <ToggleGroup options={STAGE_BUCKETS.filter((s) => s !== "Other")} value={answers.preferredStages} onChange={(v) => setAnswer("preferredStages", v)} />
          </Field>
          <Field label="Cities">
            <ToggleGroup options={CITY_OPTIONS} value={answers.preferredCities} onChange={(v) => setAnswer("preferredCities", v)} />
          </Field>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Hometown" hint="Matched against company cities.">
              <Input value={answers.hometown} onChange={(e) => setAnswer("hometown", e.target.value)} placeholder="e.g. Lucknow" />
            </Field>
            <label className="flex items-center gap-2 self-center pt-4 text-[13px]">
              <input type="checkbox" checked={answers.openToRelocate} onChange={(e) => setAnswer("openToRelocate", e.target.checked)} className="accent-accent" />
              Open to relocating
            </label>
          </div>
        </div>
      </Step>

      {error && <div className="mb-6 ml-14"><Notice tone="bad">{error}</Notice></div>}

      {facts && (
        <>
          <Step n={3} done title="Check what was read" meta="Emails only use what's here, so fix anything wrong.">
            <div className="grid gap-5 p-4">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Name">
                  <Input value={facts.name} onChange={(e) => setFacts({ ...facts, name: e.target.value })} />
                </Field>
                <Field label="Headline">
                  <Input value={facts.headline} onChange={(e) => setFacts({ ...facts, headline: e.target.value })} />
                </Field>
              </div>
              <Field label="Education">
                <RowsEditor
                  columns={[
                    { key: "institution", label: "Institution", width: "1.4fr" },
                    { key: "degree", label: "Degree" },
                    { key: "field", label: "Field" },
                    { key: "years", label: "Years", width: "0.8fr" },
                  ]}
                  rows={facts.education}
                  blank={{ institution: "" }}
                  addLabel="Add education"
                  onChange={(education) => setFacts({ ...facts, education })}
                />
              </Field>
              <Field label="Experience">
                <RowsEditor
                  columns={[
                    { key: "company", label: "Company" },
                    { key: "role", label: "Role", width: "1.4fr" },
                    { key: "years", label: "Years", width: "0.8fr" },
                  ]}
                  rows={facts.experience}
                  blank={{ company: "" }}
                  addLabel="Add experience"
                  onChange={(experience) => setFacts({ ...facts, experience })}
                />
              </Field>
              <Field label="Projects">
                <RowsEditor
                  columns={[
                    { key: "name", label: "Project" },
                    { key: "summary", label: "One-line summary", width: "2fr" },
                  ]}
                  rows={facts.projects}
                  blank={{ name: "" }}
                  addLabel="Add project"
                  onChange={(projects) => setFacts({ ...facts, projects })}
                />
              </Field>
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Skills" hint="Comma-separated.">
                  <Textarea rows={3} value={facts.skills.join(", ")} onChange={(e) => setFacts({ ...facts, skills: splitList(e.target.value) })} />
                </Field>
                <Field label="Activities and interests" hint="One per line.">
                  <Textarea rows={3} value={facts.interests.join("\n")} onChange={(e) => setFacts({ ...facts, interests: splitList(e.target.value) })} />
                </Field>
              </div>
            </div>
          </Step>

          <Step id="send" n={4} done={!!sender || !authEnabled} title="Send from your Gmail" meta="Emails go out from your own address, so replies land in your inbox. Nothing sends without your click.">
            <div className="flex flex-wrap items-center gap-3 p-4">
              {sender ? (
                <span className="flex items-center gap-2 text-[13px]">
                  <Check size={15} className="text-good" /> Connected as <span className="font-mono">{sender}</span>
                </span>
              ) : authEnabled ? (
                <a href="/api/auth/google?next=/onboarding%23send" className="press inline-flex items-center gap-2 rounded-md border border-line-strong bg-card px-3 py-1.5 text-[13px] font-medium shadow-card hover:bg-raised">
                  <Mail size={14} /> Continue with Google
                </a>
              ) : null}
              {!sender && authEnabled && (
                <span className="text-xs text-muted">Optional. Skip it and each email opens in Gmail, ready to send.</span>
              )}
              {!sender && !authEnabled && (
                <span className="flex items-center gap-2 text-[13px] text-muted">
                  <Check size={15} className="text-good" /> Nothing to set up: each email opens in Gmail, ready to send.
                </span>
              )}
              <div className="ml-auto">
                <Button variant="primary" onClick={save} disabled={busy !== null || facts.education.some((e) => e.institution.length < 2)}>
                  {busy === "save" ? "Saving…" : "Save and see people"}
                </Button>
              </div>
            </div>
          </Step>
        </>
      )}
    </div>
  );
}
