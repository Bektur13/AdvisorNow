"use client";

import { AlertTriangle, BookOpen, GraduationCap, Info, Monitor, OctagonAlert, TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { STATUS_STYLES, StatusBadge } from "@/components/status-badge";
import { evaluateSemester, gpa, immigrationAlerts, semesterCredits } from "@/lib/academics";
import { graduationSummary } from "@/lib/graduation";
import type { Alert, AlertLevel } from "@/lib/types";
import { useStudent } from "@/lib/use-student";
import { cn } from "@/lib/utils";

const ALERT_STYLES: Record<AlertLevel, { icon: typeof Info; className: string }> = {
  danger: { icon: OctagonAlert, className: "border-red-200 bg-red-50 text-red-900 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200" },
  warning: { icon: AlertTriangle, className: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200" },
  info: { icon: Info, className: "border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-200" },
};

export default function DashboardPage() {
  const { student } = useStudent();
  if (!student) return null;

  const { profile, degree, semesters, immigration } = student;
  const evaluated = semesters.map((s) => ({ ...s, ...evaluateSemester(s, profile.international) }));
  const current = evaluated.find((s) => s.state === "current");
  const grad = graduationSummary(semesters, degree.totalCredits);
  const cumulative = gpa(semesters);

  const alerts: Alert[] = [];
  if (current && current.status === "bad") {
    alerts.push({
      level: "danger",
      title: `${current.term} needs attention`,
      detail: current.reasons.join(". ") + ".",
    });
  }
  if (immigration) alerts.push(...immigrationAlerts(immigration));
  const order: AlertLevel[] = ["danger", "warning", "info"];
  alerts.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6 lg:p-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome back, {profile.name.split(" ")[0]}
        </h1>
        <p className="text-sm text-muted-foreground">
          {degree.level} in {degree.name} · Started {profile.startTerm}
        </p>
      </header>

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
        <StatCard icon={GraduationCap} label="Credits earned" value={`${grad.earned} / ${grad.total}`}>
          <Progress value={grad.percent} className="mt-3" aria-label="Credits earned" />
        </StatCard>
        <StatCard icon={TrendingUp} label="Cumulative GPA" value={cumulative?.toFixed(2) ?? "N/A"} />
        <StatCard
          icon={BookOpen}
          label={current ? `${current.term} credits` : "This term"}
          value={current ? String(semesterCredits(current)) : "0"}
          hint={profile.international ? "F-1 needs 12+" : "Full-time is 12+"}
        />
        <StatCard
          icon={GraduationCap}
          label="Expected graduation"
          value={grad.expectedTerm ?? "Off track"}
          hint={grad.onTrack ? "Plan covers all credits" : `${grad.missing} credits not planned`}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {current && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-2">
                Current classes
                <StatusBadge status={current.status} />
              </CardTitle>
              <CardDescription>{current.term}</CardDescription>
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

        <Card>
          <CardHeader>
            <CardTitle>Progress by semester</CardTitle>
            <CardDescription>Perfect, Warning or Bad, based on grades, credits and visa rules</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1">
              {evaluated.map((s) => (
                <li key={s.term} className="rounded-md px-2 py-2 hover:bg-muted/50">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{s.term}</span>
                      {s.state !== "completed" && (
                        <span className="text-xs text-muted-foreground capitalize">{s.state}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground tabular-nums">{semesterCredits(s)} cr</span>
                      <StatusBadge status={s.status} />
                    </div>
                  </div>
                  {s.reasons.length > 0 && (
                    <p className="mt-1 text-xs text-muted-foreground">{s.reasons.join(" · ")}</p>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <GraduationTimeline semesters={evaluated} expectedTerm={grad.expectedTerm} />
    </div>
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
  semesters,
  expectedTerm,
}: {
  semesters: { term: string; state: string; status: keyof typeof STATUS_STYLES }[];
  expectedTerm: string | null;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Road to graduation</CardTitle>
        <CardDescription>
          {expectedTerm ? `On track to graduate in ${expectedTerm}` : "Your plan doesn't cover all required credits yet"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="flex items-start overflow-x-auto pb-2">
          {semesters.map((s) => (
            <li key={s.term} className="flex min-w-16 flex-1 flex-col items-center gap-2 text-center">
              <div className="flex w-full items-center">
                <span className="h-px flex-1 bg-border" />
                <span
                  className={cn(
                    "size-3 shrink-0 rounded-full",
                    STATUS_STYLES[s.status].dot,
                    s.state === "planned" && "opacity-40",
                    s.state === "current" && "ring-4 ring-primary/20",
                  )}
                />
                <span className="h-px flex-1 bg-border" />
              </div>
              <span className={cn("text-[11px] whitespace-nowrap", s.state === "current" ? "font-semibold" : "text-muted-foreground")}>
                {s.term}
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
