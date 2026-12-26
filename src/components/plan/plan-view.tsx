"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  Loader2,
  MessageSquareQuote,
  OctagonAlert,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useStudent } from "@/components/student-context";
import { evaluateTerm } from "@/lib/academics";
import { normalizeCode } from "@/lib/courses";
import { auditDegree } from "@/lib/degree-audit";
import { graduationSummary } from "@/lib/graduation";
import type { PlanEvent, PlanIssue } from "@/lib/plan/types";
import type { Course } from "@/lib/types";
import { cn } from "@/lib/utils";
import { TermCard, type TermView } from "./term-card";

const MAX_REQUEST = 500;

/** Starters for the re-plan box; the student finishes the sentence. */
const QUICK_REQUESTS = [
  { label: "I'm failing a class", text: "I'm failing this class this quarter: " },
  { label: "Dropped for unpaid balance", text: "I was dropped for an unpaid balance from: " },
  { label: "Summer classes", text: "I want to take summer classes to finish sooner." },
  { label: "Lighter quarters", text: "I'd like lighter quarters, even if it takes longer." },
];

export function PlanView() {
  const student = useStudent();
  const { program, college, profile, plan, terms, record } = student;
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [request, setRequest] = useState("");
  const [progress, setProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generating = progress !== null;
  const issues = plan?.issues ?? [];
  const errors = issues.filter((i) => i.level === "error");
  const warnings = issues.filter((i) => i.level === "warning");

  const views = useMemo(() => buildViews(student), [student]);
  const requirementOf = useMemo(() => requirementLookup(student), [student]);
  const grad = graduationSummary(terms, program.totalCredits);
  const upcoming = views.filter((t) => t.state !== "completed");
  const lastTerm = terms.at(-1)?.term;

  async function generate(wish: string) {
    setOpen(false);
    setError(null);
    setProgress("Starting…");
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ request: wish.trim() || null }),
      });
      if (!res.ok || !res.body) {
        setError((await res.text()) || "Couldn't make a plan. Please try again.");
        return;
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      let finished = false;
      while (!finished) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines.filter(Boolean)) {
          const event = JSON.parse(line) as PlanEvent;
          if (event.type === "progress") setProgress(event.message);
          else if (event.type === "error") {
            setError(event.message);
            finished = true;
          } else {
            setRequest("");
            finished = true;
            // Reload the student so the dashboard and AI chat see the new plan too.
            router.refresh();
          }
        }
      }
      if (!finished) setError("The connection was lost. Your plan may still be saved: reload the page in a minute.");
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setProgress(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6 lg:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">My Plan</h1>
          <p className="text-sm text-muted-foreground">
            {program.name} · Catalog {program.catalogYear}
            {plan && (
              <>
                {" · "}Version {plan.version}, made {new Date(plan.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </>
            )}
          </p>
        </div>
        <Button onClick={() => (plan ? setOpen(true) : generate(""))} disabled={generating}>
          {generating ? <Loader2 className="animate-spin" /> : plan ? <RefreshCw /> : <Sparkles />}
          {generating ? "Working…" : plan ? "Re-plan" : "Generate my plan"}
        </Button>
      </header>

      {error && (
        <Alert variant="destructive">
          <OctagonAlert />
          <AlertTitle>Couldn&apos;t make a plan</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <section className="grid gap-4 sm:grid-cols-3" aria-label="Plan summary">
        <CreditsCard earned={grad.earned} planned={grad.planned} total={grad.total} />
        <Stat
          icon={GraduationCap}
          label="Expected graduation"
          value={grad.onTrack === null ? (lastTerm ?? "—") : grad.onTrack ? (grad.expectedTerm ?? "—") : "Off track"}
          hint={grad.onTrack === null ? "Requirements not loaded" : grad.onTrack ? "If every planned class passes" : `${grad.missing} credits not planned`}
        />
        <CheckStat hasPlan={!!plan} errors={errors.length} warnings={warnings.length} />
      </section>

      {generating ? (
        <GeneratingState message={progress} count={Math.max(2, upcoming.length - 1)} />
      ) : plan ? (
        <ClaudeSummary
          summary={plan.summary}
          questions={plan.advisorQuestions}
          request={plan.request}
          issues={issues.filter((i) => !i.term)}
          advisingUrl={college.links.advising}
        />
      ) : (
        <EmptyState onGenerate={() => generate("")} />
      )}

      <Tabs defaultValue="upcoming" className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold tracking-tight">Quarter by quarter</h2>
          <TabsList>
            <TabsTrigger value="upcoming">Now and next ({upcoming.length})</TabsTrigger>
            <TabsTrigger value="all">All quarters ({views.length})</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="upcoming">
          <TermGrid terms={upcoming} requirementOf={requirementOf} dim={generating} />
        </TabsContent>
        <TabsContent value="all" className="space-y-6">
          <Section title="Completed" hint={`${record.filter((t) => t.state === "completed").length} quarters`}>
            <TermGrid terms={views.filter((t) => t.state === "completed")} requirementOf={requirementOf} />
          </Section>
          <Section title="This quarter and ahead">
            <TermGrid terms={upcoming} requirementOf={requirementOf} dim={generating} />
          </Section>
        </TabsContent>
      </Tabs>

      <p className="text-xs text-muted-foreground">
        {profile.international ? "F-1 rules are simplified. " : ""}Plans are drafts: course offerings and prerequisites
        change each quarter, so an academic advisor should approve your plan before you register.
      </p>

      <ReplanDialog
        open={open}
        onOpenChange={setOpen}
        request={request}
        setRequest={setRequest}
        onSubmit={() => generate(request)}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------

function buildViews(student: ReturnType<typeof useStudent>): TermView[] {
  const { terms, college, profile, plan } = student;
  const notes = new Map(plan?.terms.map((t) => [t.term, t.note]) ?? []);
  const issuesFor = (term: string) => plan?.issues.filter((i) => i.term === term) ?? [];
  return terms.map((t) => ({
    ...t,
    ...evaluateTerm(t, college, profile.international),
    note: notes.get(t.term) || undefined,
    issues: t.state === "planned" ? issuesFor(t.term) : [],
    generated: !!plan,
  }));
}

/** Which requirement each course counts toward, from the degree audit. */
function requirementLookup({ program, terms }: ReturnType<typeof useStudent>) {
  const names = new Map(program.requirements.map((r) => [r.id, r.name]));
  const byCourse = new Map<string, string>();
  if (program.requirements.length) {
    for (const r of auditDegree(program, terms).requirements) {
      for (const c of r.assigned) byCourse.set(`${c.term}|${c.code}`, r.requirement.name);
    }
  }
  return (term: string, course: Course) =>
    byCourse.get(`${term}|${normalizeCode(course.code)}`) ??
    (course.requirement ? (names.get(course.requirement) ?? (course.requirement === "elective" ? "Elective" : null)) : null);
}

function TermGrid({
  terms,
  requirementOf,
  dim,
}: {
  terms: TermView[];
  requirementOf: (term: string, course: Course) => string | null;
  dim?: boolean;
}) {
  if (terms.length === 0) return <p className="text-sm text-muted-foreground">No quarters here yet.</p>;
  return (
    <div className={cn("grid items-start gap-4 md:grid-cols-2", dim && "pointer-events-none opacity-50 transition-opacity")}>
      {terms.map((t) => (
        <TermCard key={t.term} term={t} requirementOf={requirementOf} />
      ))}
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="flex items-baseline gap-2 text-sm font-medium">
        {title}
        {hint && <span className="text-xs font-normal text-muted-foreground">{hint}</span>}
      </h3>
      {children}
    </section>
  );
}

function CreditsCard({ earned, planned, total }: { earned: number; planned: number; total: number | null }) {
  const pct = (n: number) => (total ? Math.min(100, (n / total) * 100) : 0);
  return (
    <Card className="gap-3">
      <CardHeader>
        <CardDescription>Credits</CardDescription>
        <CardTitle className="text-2xl tabular-nums">
          {earned + planned}
          {total && <span className="text-base font-normal text-muted-foreground"> / {total}</span>}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {total && (
          <div className="flex h-2 overflow-hidden rounded-full bg-muted" aria-label={`${earned} earned, ${planned} planned of ${total}`}>
            <div className="bg-emerald-500" style={{ width: `${pct(earned)}%` }} />
            <div className="bg-violet-400/80" style={{ width: `${pct(planned)}%` }} />
          </div>
        )}
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs whitespace-nowrap text-muted-foreground">
          <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-emerald-500" />{earned} earned</span>
          <span className="flex items-center gap-1" title="In progress now or planned"><span className="size-2 rounded-full bg-violet-400" />{planned} ahead</span>
        </div>
      </CardContent>
    </Card>
  );
}

function Stat({ icon: Icon, label, value, hint }: { icon: typeof GraduationCap; label: string; value: string; hint: string }) {
  return (
    <Card className="gap-3">
      <CardHeader>
        <CardDescription className="flex items-center gap-1.5"><Icon className="size-4" />{label}</CardDescription>
        <CardTitle className="text-2xl">{value}</CardTitle>
      </CardHeader>
      <CardContent className="text-xs text-muted-foreground">{hint}</CardContent>
    </Card>
  );
}

function CheckStat({ hasPlan, errors, warnings }: { hasPlan: boolean; errors: number; warnings: number }) {
  const ok = errors === 0;
  return (
    <Card className="gap-3">
      <CardHeader>
        <CardDescription className="flex items-center gap-1.5">
          {ok ? <CheckCircle2 className="size-4" /> : <AlertTriangle className="size-4" />}
          Plan check
        </CardDescription>
        <CardTitle className={cn("text-2xl", hasPlan && (ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"))}>
          {!hasPlan ? "Not run" : ok ? "Passes" : `${errors} problem${errors === 1 ? "" : "s"}`}
        </CardTitle>
      </CardHeader>
      <CardContent className="text-xs text-muted-foreground">
        {!hasPlan
          ? "Runs on every plan Claude makes"
          : `Credits, F-1 rules, prerequisites, requirements${warnings ? ` · ${warnings} to double-check` : ""}`}
      </CardContent>
    </Card>
  );
}

function ClaudeSummary({
  summary,
  questions,
  request,
  issues,
  advisingUrl,
}: {
  summary: string;
  questions: string[];
  request: string | null;
  issues: PlanIssue[];
  advisingUrl: string;
}) {
  return (
    <Card className="border-violet-200 bg-gradient-to-br from-violet-50/80 to-card dark:border-violet-500/30 dark:from-violet-500/10">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="size-4 text-violet-600 dark:text-violet-400" />
          Claude&apos;s summary
        </CardTitle>
        {request && (
          <CardDescription className="flex items-start gap-1.5">
            <MessageSquareQuote className="mt-0.5 size-3.5 shrink-0" />
            You asked: “{request}”
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm leading-relaxed">{summary}</p>
        {issues.length > 0 && (
          <ul className="space-y-1.5">
            {issues.map((i) => (
              <li
                key={i.message}
                className={cn(
                  "flex items-start gap-2 text-sm",
                  i.level === "error" ? "text-red-700 dark:text-red-400" : "text-amber-800 dark:text-amber-400",
                )}
              >
                {i.level === "error" ? <OctagonAlert className="mt-0.5 size-4 shrink-0" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0" />}
                {i.message}
              </li>
            ))}
          </ul>
        )}
        {questions.length > 0 && (
          <div className="rounded-lg border bg-card p-3">
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Confirm with your advisor</p>
            <ul className="list-disc space-y-1 pl-4 text-sm">
              {questions.map((q) => <li key={q}>{q}</li>)}
            </ul>
            <a
              href={advisingUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Academic advising <ExternalLink className="size-3" />
            </a>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function EmptyState({ onGenerate }: { onGenerate: () => void }) {
  return (
    <Card className="items-center border-dashed py-10 text-center">
      <CardContent className="flex max-w-md flex-col items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-full bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
          <Sparkles className="size-5" />
        </div>
        <h2 className="text-lg font-semibold">Let Claude build your plan</h2>
        <p className="text-sm text-muted-foreground">
          Claude reads your classes, grades and credits, retakes anything you failed, and plans every quarter until
          graduation. Every plan is checked against credit, visa, prerequisite and degree rules.
        </p>
        <Button onClick={onGenerate} className="mt-1">
          <Sparkles />
          Generate my plan
        </Button>
        <p className="text-xs text-muted-foreground">Below: the plan from your record so far.</p>
      </CardContent>
    </Card>
  );
}

function GeneratingState({ message, count }: { message: string | null; count: number }) {
  return (
    <Card aria-live="polite">
      <CardContent className="space-y-4">
        <div className="flex items-center gap-3">
          <Loader2 className="size-5 animate-spin text-violet-600" />
          <div>
            <p className="text-sm font-medium">{message}</p>
            <p className="text-xs text-muted-foreground">This usually takes under a minute. You can leave this page; the plan is saved when it&apos;s done.</p>
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: Math.min(count, 4) }, (_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function ReplanDialog({
  open,
  onOpenChange,
  request,
  setRequest,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  request: string;
  setRequest: (value: string) => void;
  onSubmit: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Re-plan</DialogTitle>
          <DialogDescription>
            Tell Claude what changed, or leave it empty to rebuild from your latest record. Your current plan is kept as
            an earlier version.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {QUICK_REQUESTS.map((q) => (
              <Button key={q.label} type="button" variant="outline" size="sm" className="h-auto py-1 text-xs" onClick={() => setRequest(q.text)}>
                {q.label}
              </Button>
            ))}
          </div>
          <Textarea
            value={request}
            onChange={(e) => setRequest(e.target.value)}
            maxLength={MAX_REQUEST}
            rows={4}
            placeholder="e.g. I'm failing CS 212 this quarter. I want to graduate by Fall 2027."
          />
          <p className="text-right text-xs text-muted-foreground">{request.length}/{MAX_REQUEST}</p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={onSubmit}>
            <Sparkles />
            Make new plan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
