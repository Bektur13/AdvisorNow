"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  FileUp,
  CheckCircle2,
  Circle,
  CircleDashed,
  ExternalLink,
  Info,
  Monitor,
  OctagonAlert,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { DegreeLine } from "@/components/degree-line";
import { StatusBadge } from "@/components/status-badge";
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
import type { Alert, AlertLevel } from "@/lib/types";
import { cn } from "@/lib/utils";

const ALERT_STYLES: Record<AlertLevel, { icon: typeof Info; className: string }> = {
  danger: { icon: OctagonAlert, className: "bg-bad-soft text-bad" },
  warning: { icon: AlertTriangle, className: "bg-warning-soft text-warning" },
  info: { icon: Info, className: "bg-line-soft text-line-ink" },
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
    <div className="mx-auto max-w-5xl space-y-8 px-6 py-8 lg:px-10 lg:py-10">
      <header className="space-y-1.5">
        <h1 className="text-[1.875rem] leading-tight font-semibold tracking-tight">
          Welcome back, {profile.name.split(" ")[0]}
        </h1>
        <p className="text-base text-muted-foreground">
          {program.name} · {college.name} · Started {profile.startTerm}
        </p>
      </header>

      {terms.length > 0 && (
        <section aria-labelledby="route" className="rounded-2xl border px-2 pt-5 pb-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4">
            <h2 id="route" className="text-lg font-semibold tracking-tight">Your route to graduation</h2>
            <p className="text-sm text-muted-foreground">
              {grad.onTrack === null
                ? "Graduation can be checked once your program's requirements are loaded"
                : grad.expectedTerm
                  ? `On track for ${grad.expectedTerm}`
                  : "Your plan doesn't cover all required credits yet"}
            </p>
          </div>
          <DegreeLine terms={evaluated} expectedTerm={grad.expectedTerm} className="mt-2" />
        </section>
      )}

      {!transcript && (
        <Link
          href="/plan"
          className="flex items-center gap-4 rounded-lg border border-primary/20 bg-good-soft p-4 transition-colors hover:border-primary/40"
        >
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <FileUp className="size-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Upload your unofficial transcript</p>
            <p className="text-sm text-muted-foreground">
              Your credits, GPA and progress show up here once your classes and grades are read from your transcript.
            </p>
          </div>
          <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      )}

      {alerts.length > 0 && (
        <section aria-labelledby="attention" className="space-y-3">
          <h2 id="attention" className="text-lg font-semibold tracking-tight">
            {alerts.some((a) => a.level !== "info") ? "Needs your attention" : "Your status"}
          </h2>
          <ul className="divide-y rounded-lg border">
            {alerts.map((a) => {
              const { icon: Icon, className } = ALERT_STYLES[a.level];
              return (
                <li key={a.title} className="flex gap-3.5 px-4 py-3.5">
                  <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", className)}>
                    <Icon className="size-4" />
                  </span>
                  <div className="space-y-0.5">
                    <p className="font-semibold">{a.title}</p>
                    <p className="text-[0.9375rem] text-muted-foreground">{a.detail}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Summary">
        <StatCard
          line="dashboard"
          label="Credits earned"
          value={grad.total ? `${grad.earned} / ${grad.total}` : String(grad.earned)}
          hint={grad.total ? undefined : "Program total not loaded yet"}
        >
          {grad.percent !== null && (
            <Progress value={grad.percent} className="mt-2.5 h-1.5 bg-white/70 [&>[data-slot=progress-indicator]]:bg-line" aria-label="Credits earned" />
          )}
        </StatCard>
        <StatCard
          line="plan"
          label="Cumulative GPA"
          value={cumulative?.toFixed(2) ?? "N/A"}
          hint={`${program.minGpa.toFixed(1)} required to graduate`}
        />
        <StatCard
          line="policies"
          label={current ? `${current.term} credits` : `This ${termWord}`}
          value={current ? String(termCredits(current)) : "0"}
          hint={`${profile.international ? "F-1 needs" : "Full-time is"} ${college.fullTimeCredits}+`}
        />
        <StatCard
          line="calendar"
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
                        <p className="font-semibold">{c.code}</p>
                        <p className="truncate text-sm text-muted-foreground">{c.title}</p>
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
              approximate={program.approximate}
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
                <li key={t.term} className="rounded-md px-2 py-2 transition-colors hover:bg-muted">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{t.term}</span>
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

    </div>
  );
}

const REQ_STATUS = {
  complete: { icon: CheckCircle2, className: "text-good", label: "Done" },
  on_track: { icon: CircleDashed, className: "text-planned", label: "In plan" },
  missing: { icon: Circle, className: "text-bad", label: "Missing" },
} as const;

function DegreeRequirements({
  results,
  diversity,
  source,
  approximate,
}: {
  results: RequirementResult[];
  diversity: { met: boolean; course?: string };
  source: { label: string; url: string };
  approximate?: boolean;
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
          {approximate && ". Some areas may not match the catalog exactly: check them with your advisor."}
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
                  {r.issues.length > 0 && <p className="text-xs text-bad">{r.issues.join(" · ")}</p>}
                </div>
              </li>
            );
          })}
          <li className="flex gap-3">
            {diversity.met ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-good" />
            ) : (
              <Circle className="mt-0.5 size-4 shrink-0 text-bad" />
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

/** A number on a tile tinted with one of the map's line colours. */
function StatCard({
  line,
  label,
  value,
  hint,
  children,
}: {
  line: "dashboard" | "calendar" | "plan" | "policies";
  label: string;
  value: string;
  hint?: string;
  children?: React.ReactNode;
}) {
  return (
    <div data-line={line} className="rounded-xl bg-line-soft px-5 py-4 text-line-ink">
      <p className="text-sm font-semibold opacity-85">{label}</p>
      <p className="mt-1 text-[1.75rem] leading-tight font-bold tracking-tight tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-sm opacity-85">{hint}</p>}
      {children}
    </div>
  );
}
