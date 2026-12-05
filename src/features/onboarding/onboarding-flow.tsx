"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, CardHeader, Field, Input, Notice, Textarea } from "@/components/ui";
import { ToggleGroup } from "@/components/ui/toggle-group";
import { RowsEditor } from "@/components/ui/rows-editor";
import { CITY_OPTIONS, ROLE_OPTIONS, SECTORS, STAGE_BUCKETS } from "@/lib/options";
import type { OnboardingAnswers, ProfileFacts } from "@/types/profile";

type Props = {
  initialFacts: ProfileFacts | null;
  initialRawText: string;
  initialTestEmail: string;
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

const splitList = (s: string) => s.split(/\n|,/).map((x) => x.trim()).filter(Boolean);

export function OnboardingFlow({ initialFacts, initialRawText, initialTestEmail }: Props) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [pasted, setPasted] = useState("");
  const [answers, setAnswers] = useState<OnboardingAnswers>(answersFrom(initialFacts));
  const [facts, setFacts] = useState<ProfileFacts | null>(initialFacts);
  const [rawText, setRawText] = useState(initialRawText);
  const [testEmail, setTestEmail] = useState(initialTestEmail);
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
    if (testEmail.trim()) {
      const patch = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ testEmail }),
      });
      if (!patch.ok) {
        setBusy(null);
        return setError((await patch.json()).error);
      }
    }
    router.push("/discover");
    router.refresh();
  }

  return (
    <div className="grid max-w-5xl gap-4">
      <Card>
        <CardHeader title="Resume" meta="PDF up to 5 MB, or paste the text. The file is read once and not stored." />
        <div className="grid gap-4 p-4 md:grid-cols-2">
          <Field label="Upload PDF" hint={file ? `${file.name} · ${(file.size / 1024).toFixed(0)} KB` : undefined}>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="text-[13px] file:mr-3 file:rounded-md file:border file:border-line-strong file:bg-card file:px-3 file:py-1.5 file:text-[13px] file:font-medium hover:file:bg-page"
            />
          </Field>
          <Field label="Or paste resume text">
            <Textarea rows={3} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="Education, experience, projects…" />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title="What you're looking for" meta="Used for ranking. Leave anything blank that doesn't matter to you." />
        <div className="grid gap-4 p-4">
          <Field label="Roles">
            <ToggleGroup options={ROLE_OPTIONS} value={answers.targetRoles} onChange={(v) => setAnswer("targetRoles", v)} />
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
        <div className="flex items-center justify-end gap-3 border-t border-line px-4 py-2.5">
          {facts && <span className="text-xs text-muted">Re-extracting replaces the facts below.</span>}
          <Button variant="primary" onClick={extract} disabled={busy !== null || (!file && pasted.trim().length < 40)}>
            {busy === "extract" ? "Reading…" : facts ? "Re-extract facts" : "Extract facts"}
          </Button>
        </div>
      </Card>

      {error && <Notice tone="bad">{error}</Notice>}

      {facts && (
        <>
          <Card>
            <CardHeader title="Extracted facts" meta="Check these. Emails only use what is here, so fix anything wrong." />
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
          </Card>

          <Card>
            <CardHeader title="Test inbox" meta="Every test send goes here and nowhere else. Startup domains are refused." />
            <div className="flex items-end gap-3 p-4">
              <div className="w-80">
                <Field label="Your email">
                  <Input type="email" value={testEmail} onChange={(e) => setTestEmail(e.target.value)} placeholder="you@gmail.com" />
                </Field>
              </div>
              <div className="ml-auto">
                <Button variant="primary" onClick={save} disabled={busy !== null || facts.education.some((e) => e.institution.length < 2)}>
                  {busy === "save" ? "Saving…" : "Save and see people"}
                </Button>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
