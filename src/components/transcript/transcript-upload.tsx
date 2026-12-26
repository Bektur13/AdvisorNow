"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileUp,
  Loader2,
  OctagonAlert,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useStudent } from "@/components/student-context";
import { SAMPLE_TERMS } from "@/data/sample-student";
import { checkRecord, recordTotals, type TranscriptExtraction, type TranscriptIssue } from "@/lib/transcript/check";
import { cn } from "@/lib/utils";
import { fromEditTerms, RecordEditor, toEditTerms, type EditTerm } from "./record-editor";

const ACCEPT = "application/pdf,image/png,image/jpeg,image/webp";

type Source = "upload" | "sample" | "none";
type Step =
  | { name: "choose" }
  | { name: "reading"; fileName: string }
  | { name: "review"; source: Source; terms: EditTerm[]; totals: TranscriptExtraction["totals"] | null; notes: TranscriptIssue[] }
  | { name: "saving" };

/**
 * Upload an unofficial transcript → Claude reads it → the student checks and
 * fixes the courses → saved. `onSaved` runs after saving, to make the plan.
 */
export function TranscriptUpload({ onSaved, onCancel }: { onSaved: () => void; onCancel?: () => void }) {
  const { college, profile } = useStudent();
  const [step, setStep] = useState<Step>({ name: "choose" });
  const [error, setError] = useState<string | null>(null);

  async function read(file: File) {
    setError(null);
    setStep({ name: "reading", fileName: file.name });
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/transcript/read", { method: "POST", body: form });
      if (!res.ok) {
        setError((await res.text()) || "Couldn't read that file.");
        setStep({ name: "choose" });
        return;
      }
      const data = (await res.json()) as {
        terms: Parameters<typeof toEditTerms>[0];
        issues: TranscriptIssue[];
        totals: TranscriptExtraction["totals"];
      };
      // Extraction notes that aren't about the courses themselves (unreadable parts, other college).
      const notes = data.issues.filter((i) => i.message.startsWith("Couldn't read") || i.message.startsWith("This transcript is from"));
      setStep({ name: "review", source: "upload", terms: toEditTerms(data.terms), totals: data.totals, notes });
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
      setStep({ name: "choose" });
    }
  }

  async function save(source: Source, terms: EditTerm[]) {
    setError(null);
    setStep({ name: "saving" });
    try {
      const res = await fetch("/api/transcript", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ source, terms: fromEditTerms(terms) }),
      });
      if (!res.ok) throw new Error((await res.text()) || "Couldn't save your courses.");
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save your courses.");
      setStep(source === "none" ? { name: "choose" } : { name: "review", source, terms, totals: null, notes: [] });
    }
  }

  const useSample = () =>
    setStep({
      name: "review",
      source: "sample",
      terms: toEditTerms(SAMPLE_TERMS.filter((t) => t.state !== "planned")),
      totals: null,
      notes: [],
    });

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6 lg:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">My Plan</h1>
          <p className="text-sm text-muted-foreground">
            {step.name === "review" ? "Step 2 of 2: check your courses" : "Step 1 of 2: add your courses"}
          </p>
        </div>
        {onCancel && step.name !== "saving" && (
          <Button variant="ghost" onClick={onCancel}>
            <ArrowLeft />
            Back to my plan
          </Button>
        )}
      </header>

      {error && (
        <Alert variant="destructive">
          <OctagonAlert />
          <AlertTitle>Something went wrong</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {step.name === "choose" && (
        <ChooseFile
          onFile={read}
          onSample={useSample}
          onNoTranscript={profile.studentType === "upcoming" ? () => save("none", []) : undefined}
          collegeName={college.name}
        />
      )}
      {step.name === "reading" && (
        <Busy title="Reading your transcript…" detail={`${step.fileName} · usually 10–30 seconds`} />
      )}
      {step.name === "saving" && <Busy title="Saving your courses…" detail="Then we build your plan." />}
      {step.name === "review" && (
        <Review
          step={step}
          onChange={(terms) => setStep({ ...step, terms })}
          onBack={() => setStep({ name: "choose" })}
          onSave={() => save(step.source, step.terms)}
        />
      )}
    </div>
  );
}

function ChooseFile({
  onFile,
  onSample,
  onNoTranscript,
  collegeName,
}: {
  onFile: (file: File) => void;
  onSample: () => void;
  onNoTranscript?: () => void;
  collegeName: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <Card
        className={cn(
          "items-center justify-center border-2 border-dashed py-14 text-center transition-colors",
          dragging && "border-violet-400 bg-violet-50/60 dark:bg-violet-500/10",
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files[0];
          if (file) onFile(file);
        }}
      >
        <CardContent className="flex max-w-md flex-col items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-full bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
            <FileUp className="size-6" />
          </div>
          <h2 className="text-lg font-semibold">Upload your unofficial transcript</h2>
          <p className="text-sm text-muted-foreground">
            We read your classes, grades and credits, you check them, and then we build your plan around what
            you&apos;ve passed and what you need to retake.
          </p>
          <input
            ref={input}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            aria-label="Transcript file"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) onFile(file);
            }}
          />
          <Button className="mt-1" onClick={() => input.current?.click()}>
            <FileUp />
            Choose a file
          </Button>
          <p className="text-xs text-muted-foreground">PDF or a screenshot (PNG, JPG), up to 10 MB. Or drop it here.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button variant="ghost" size="sm" onClick={onSample}>
              <Sparkles />
              Try a sample transcript
            </Button>
            {onNoTranscript && (
              <Button variant="ghost" size="sm" onClick={onNoTranscript}>
                <UserPlus />
                I&apos;m new and don&apos;t have one yet
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <Card className="gap-3">
          <CardHeader>
            <CardTitle className="text-sm">Where to find it</CardTitle>
            <CardDescription>{collegeName} uses ctcLink.</CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="list-decimal space-y-1.5 pl-4 text-sm">
              <li>Sign in to ctcLink.</li>
              <li>Open Academic Records.</li>
              <li>Choose View Unofficial Transcript.</li>
              <li>Save the PDF and upload it here.</li>
            </ol>
          </CardContent>
        </Card>
        <Card className="gap-3">
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5 text-sm">
              <ShieldCheck className="size-4 text-emerald-600" />
              Your privacy
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1.5 text-sm text-muted-foreground">
            <p>The file is read once and never stored. Only the courses you confirm are saved.</p>
            <p>Your name, student ID and birth date are ignored.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Busy({ title, detail }: { title: string; detail: string }) {
  return (
    <Card aria-live="polite" className="items-center py-16 text-center">
      <CardContent className="flex flex-col items-center gap-3">
        <Loader2 className="size-8 animate-spin text-violet-600" />
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  );
}

function Review({
  step,
  onChange,
  onBack,
  onSave,
}: {
  step: Extract<Step, { name: "review" }>;
  onChange: (terms: EditTerm[]) => void;
  onBack: () => void;
  onSave: () => void;
}) {
  const { college } = useStudent();
  const terms = useMemo(() => fromEditTerms(step.terms), [step.terms]);
  // Re-checked on every edit, so fixing a row clears its warning.
  const issues = [...step.notes, ...checkRecord(college, terms, step.totals ?? undefined)];
  const errors = issues.filter((i) => i.level === "error");
  const totals = recordTotals(terms);
  const courseCount = terms.reduce((n, t) => n + t.courses.length, 0);
  const matches = step.totals && issues.every((i) => !i.message.includes("transcript says"));

  return (
    <div className="space-y-6">
      <Card className="gap-4">
        <CardHeader>
          <CardTitle className="text-base">
            {step.source === "sample" ? "Sample transcript" : "Here's what we found"}
          </CardTitle>
          <CardDescription>
            {terms.length} quarters · {courseCount} courses · {totals.earned} credits earned
            {totals.inProgress ? ` · ${totals.inProgress} in progress` : ""}
            {totals.gpa !== null ? ` · GPA ${totals.gpa.toFixed(2)}` : ""}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {matches && (
            <p className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="size-4" />
              Credits and GPA match the totals on your transcript.
            </p>
          )}
          {issues.map((i) => (
            <p
              key={i.message}
              className={cn(
                "flex items-start gap-2 text-sm",
                i.level === "error" ? "text-red-700 dark:text-red-400" : "text-amber-800 dark:text-amber-400",
              )}
            >
              {i.level === "error" ? <OctagonAlert className="mt-0.5 size-4 shrink-0" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0" />}
              {i.message}
            </p>
          ))}
          <p className="text-sm text-muted-foreground">
            Check each course, fix anything that&apos;s wrong, and turn on <strong>Online</strong> for online classes
            (it matters for F-1 rules). Classes without a grade count as in progress.
          </p>
        </CardContent>
      </Card>

      <RecordEditor terms={step.terms} onChange={onChange} />

      <div className="sticky bottom-0 -mx-6 flex flex-wrap items-center justify-end gap-2 border-t bg-background/90 px-6 py-3 backdrop-blur lg:-mx-8 lg:px-8">
        {errors.length > 0 && (
          <span className="mr-auto text-sm text-red-700 dark:text-red-400">
            Fix {errors.length} problem{errors.length === 1 ? "" : "s"} to continue
          </span>
        )}
        <Button variant="outline" onClick={onBack}>
          Use a different file
        </Button>
        <Button onClick={onSave} disabled={errors.length > 0 || courseCount === 0}>
          <Sparkles />
          Save and make my plan
        </Button>
      </div>
    </div>
  );
}
