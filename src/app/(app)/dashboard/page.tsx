"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  FileUp,
  BookOpen,
  CheckCircle2,
  Circle,
  CircleDashed,
  ExternalLink,
  GraduationCap,
  Info,
  Monitor,
  OctagonAlert,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { STATUS_STYLES, StatusBadge } from "@/components/status-badge";
import { useStudent } from "@/components/student-context";
import {
  daysUntil,
  evaluateTerm,
  formatDate,
  gpa,
  immigrationAlerts,
  termCredits,
} from "@/lib/academics";
import { auditDegree, type RequirementResult } from "@/lib/degree-audit";
import { graduationSummary } from "@/lib/graduation";
import type { Alert, AlertLevel, TermStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const ALERT_STYLES: Record<AlertLevel, { icon: typeof Info; className: string }> = {
  danger: { icon: OctagonAlert, className: "border-red-200 bg-red-50 text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200" },
  warning: { icon: AlertTriangle, className: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200" },
  info: { icon: Info, className: "border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200" },
};

export default function DashboardPage() {
  const { profile, college, program, terms, immigration, calendar, transcript } = useStudent();
  const termWord = college.termSystem === "quarter" ? "quarter" : "semester";
  const evaluated = terms.map((t) => ({ ...t, ...evaluateTerm(t, college, profile.international) }));
  const current = evaluated.find((t) => t.state === "current");
  const grad = graduationSummary(terms, program.totalCredits);
  const audit = auditDegree(program, terms);
  const cumulative = gpa(terms);
  const today = new Date();
  const currentStart = current
    ? calendar.find((e) => e.type === "term_start" && e.term === current.term)
    : undefined;
  const startsIn = currentStart ? daysUntil(currentStart.date, today) : null;

  const alerts: Alert[] = [];
  if (current && current.status === "bad") {
    alerts.push({
      level: "danger",
      title: `${current.term} needs attention`,
      detail: current.reasons.join(". ") + ".",
    });
  }
  if (immigration) alerts.push(...immigrationAlerts(immigration, today));
  const order: AlertLevel[] = ["danger", "warning", "info"];
  alerts.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6 lg:p-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome back, {profile.name.split(" ")[0]}
        </h1>
        <p className="text-sm text-muted-foreground">
          {program.name} · {college.name} · Started {profile.startTerm}
        </p>
      </header>

      {!transcript && (
        <Link
          href="/plan"
          className="flex items-center gap-4 rounded-lg border border-violet-200 bg-violet-50/70 p-4 transition-colors hover:bg-violet-50 dark:border-violet-500/30 dark:bg-violet-500/10"
        >
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300">
            <FileUp className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">Upload your unofficial transcript</p>
            <p className="text-sm text-muted-foreground">
              Your credits, GPA and progress show up here once your classes and grades are read from your transcript.
            </p>
          </div>
          <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      )}

      {alerts.length > 0 && (
        <section className="grid gap-3 md:grid-cols-2" aria-label="Alerts">
          {alerts.map((a) => {
            const { icon: Icon, className } = ALERT_STYLES[a.level];
            return (
              <div key={a.title} className={cn("flex gap-3 rounded-lg border p-4", className)}>
                <Icon className="mt-0.5 size-4 shrink-0" />
                <div className="space-y-1">
                  <p className="text-sm font-medium">{a.title}</p>
                  <p className="text-sm opacity-90">{a.detail}</p>
                </div>
              </div>
            );
          })}
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Summary">
        <StatCard
          icon={GraduationCap}
          label="Credits earned"
          value={grad.total ? `${grad.earned} / ${grad.total}` : String(grad.earned)}
          hint={grad.total ? undefined : "Program total not loaded yet"}
        >
          {grad.percent !== null && (
            <Progress value={grad.percent} className="mt-3" aria-label="Credits earned" />
          )}
        </StatCard>
        <StatCard
          icon={TrendingUp}
          label="Cumulative GPA"
          value={cumulative?.toFixed(2) ?? "N/A"}
          hint={`${program.minGpa.toFixed(1)} required to graduate`}
        />
        <StatCard
          icon={BookOpen}
          label={current ? `${current.term} credits` : `This ${termWord}`}
          value={current ? String(termCredits(current)) : "0"}
          hint={`${profile.international ? "F-1 needs" : "Full-time is"} ${college.fullTimeCredits}+`}
        />
        <StatCard
          icon={GraduationCap}
          label="Expected graduation"
          value={terms.length === 0 ? "No plan yet" : grad.onTrack === null ? "Not checked" : (grad.expectedTerm ?? "Off track")}
          hint={
            terms.length === 0
              ? "Upload your transcript on My Plan"
              : grad.onTrack === null
              ? "Needs your program's requirements"
              : grad.onTrack
                ? "Plan covers all credits"
                : `${grad.missing} credits not planned`
          }
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          {current && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-2">
                  {startsIn !== null && startsIn > 0 ? `Next ${termWord}'s classes` : "Current classes"}
                  <StatusBadge status={current.status} />
                </CardTitle>
                <CardDescription>
                  {current.term}
                  {currentStart &&
                    (startsIn !== null && startsIn > 0
                      ? ` · starts ${formatDate(currentStart.date, { year: undefined })} (in ${startsIn} days)`
                      : ` · started ${formatDate(currentStart.date, { year: undefined })}`)}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="divide-y">
                  {current.courses.map((c) => (
                    <li key={c.code} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{c.code}</p>
                        <p className="truncate text-xs text-muted-foreground">{c.title}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                        {c.online && (
                          <span className="inline-flex items-center gap-1">
                            <Monitor className="size-3.5" /> Online
                          </span>
                        )}
                        <span className="tabular-nums">{c.credits} cr</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {program.requirements.length > 0 ? (
            <DegreeRequirements
              results={audit.requirements}
              diversity={audit.diversity}
              source={program.source}
            />
          ) : (
            <RequirementsNotLoaded name={program.name} catalogUrl={program.catalogUrl} />
          )}
        </div>

        <Card className="self-start">
          <CardHeader>
            <CardTitle>Progress by {termWord}</CardTitle>
            <CardDescription>Perfect, Warning or Bad, based on grades, credits and visa rules</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1">
              {evaluated.map((t) => (
                <li key={t.term} className="rounded-md px-2 py-2 hover:bg-muted/50">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{t.term}</span>
                      {t.state !== "completed" && (
                        <span className="text-xs text-muted-foreground capitalize">{t.state}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground tabular-nums">{termCredits(t)} cr</span>
                      <StatusBadge status={t.status} />
                    </div>
                  </div>
                  {t.reasons.length > 0 && (
                    <p className="mt-1 text-xs text-muted-foreground">{t.reasons.join(" · ")}</p>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <GraduationTimeline terms={evaluated} expectedTerm={grad.expectedTerm} checked={grad.onTrack !== null} />
    </div>
  );
}

const REQ_STATUS = {
  complete: { icon: CheckCircle2, className: "text-emerald-600", label: "Done" },
  on_track: { icon: CircleDashed, className: "text-sky-600", label: "In plan" },
  missing: { icon: Circle, className: "text-red-500", label: "Missing" },
} as const;

function DegreeRequirements({
  results,
  diversity,
  source,
}: {
  results: RequirementResult[];
  diversity: { met: boolean; course?: string };
  source: { label: string; url: string };
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Degree requirements</CardTitle>
        <CardDescription>
          From the{" "}
          <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 underline-offset-4 hover:underline">
            {source.label} <ExternalLink className="size-3" />
          </a>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {results.map((r) => {
            const s = REQ_STATUS[r.status];
            const total = r.credits.done + r.credits.inProgress + r.credits.planned;
            return (
              <li key={r.requirement.id} className="flex gap-3">
                <s.icon className={cn("mt-0.5 size-4 shrink-0", s.className)} aria-label={s.label} />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-medium">{r.requirement.name}</p>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      {Math.min(total, r.requirement.credits)} / {r.requirement.credits} cr
                    </span>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {r.assigned.length
                      ? r.assigned
                          .map((c) => (c.status === "done" ? c.displayCode : `${c.displayCode} (${c.status === "in_progress" ? "current" : "planned"})`))
                          .join(", ")
                      : "Nothing yet"}
                  </p>
                  {r.issues.length > 0 && <p className="text-xs text-red-600">{r.issues.join(" · ")}</p>}
                </div>
              </li>
            );
          })}
          <li className="flex gap-3">
            {diversity.met ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-sky-600" />
            ) : (
              <Circle className="mt-0.5 size-4 shrink-0 text-red-500" />
            )}
            <div className="space-y-0.5">
              <p className="text-sm font-medium">Diversity requirement</p>
              <p className="text-xs text-muted-foreground">
                {diversity.met ? `Met by ${diversity.course}` : "Take one course from the diversity list"}
              </p>
            </div>
          </li>
        </ul>
      </CardContent>
    </Card>
  );
}

function RequirementsNotLoaded({ name, catalogUrl }: { name: string; catalogUrl?: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Degree requirements</CardTitle>
        <CardDescription>{name}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex gap-3 rounded-lg border border-dashed p-4">
          <CircleDashed className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <div className="space-y-1">
            <p className="text-sm font-medium">Detailed requirements aren&apos;t loaded yet</p>
            <p className="text-xs text-muted-foreground">
              AdvisorNow can&apos;t check your courses against this program until its requirements are
              added. Your credits, GPA and quarter status above still work.
            </p>
          </div>
        </div>
        {catalogUrl && (
          <a
            href={catalogUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
          >
            See the requirements in the official catalog <ExternalLink className="size-3.5" />
          </a>
        )}
      </CardContent>
    </Card>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  children,
}: {
  icon: typeof Info;
  label: string;
  value: string;
  hint?: string;
  children?: React.ReactNode;
}) {
  return (
    <Card className="gap-0 py-4">
      <CardContent className="px-4">
        <div className="flex items-center justify-between text-muted-foreground">
          <span className="text-xs font-medium">{label}</span>
          <Icon className="size-4" />
        </div>
        <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        {children}
      </CardContent>
    </Card>
  );
}

function GraduationTimeline({
  terms,
  expectedTerm,
  checked,
}: {
  terms: { term: string; state: string; status: TermStatus }[];
  expectedTerm: string | null;
  checked: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Road to graduation</CardTitle>
        <CardDescription>
          {!checked
            ? "Your quarters so far. Graduation can be checked once your program's requirements are loaded."
            : expectedTerm
              ? `On track to graduate in ${expectedTerm}`
              : "Your plan doesn't cover all required credits yet"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="flex items-start overflow-x-auto pb-2">
          {terms.map((t) => (
            <li key={t.term} className="flex min-w-16 flex-1 flex-col items-center gap-2 text-center">
              <div className="flex w-full items-center">
                <span className="h-px flex-1 bg-border" />
                <span
                  className={cn(
                    "size-3 shrink-0 rounded-full",
                    STATUS_STYLES[t.status].dot,
                    t.state === "planned" && "opacity-40",
                    t.state === "current" && "ring-4 ring-primary/20",
                  )}
                />
                <span className="h-px flex-1 bg-border" />
              </div>
              <span className={cn("text-[11px] whitespace-nowrap", t.state === "current" ? "font-semibold" : "text-muted-foreground")}>
                {t.term}
              </span>
            </li>
          ))}
          <li className="flex min-w-16 flex-1 flex-col items-center gap-2 text-center">
            <div className="flex w-full items-center">
              <span className="h-px flex-1 bg-border" />
              <GraduationCap className="size-5 shrink-0 text-primary" />
              <span className="h-px flex-1" />
            </div>
            <span className="text-[11px] font-semibold">Graduation</span>
          </li>
        </ol>
      </CardContent>
    </Card>
  );
}
