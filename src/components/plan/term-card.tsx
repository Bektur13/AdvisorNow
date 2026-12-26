import { CalendarCheck, CircleDot, Monitor, RotateCcw, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { isFailing, termCredits } from "@/lib/academics";
import type { PlanIssue } from "@/lib/plan/types";
import type { Course, Term, TermStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATE: Record<Term["state"], { label: string; icon: typeof CircleDot; className: string }> = {
  completed: { label: "Completed", icon: CalendarCheck, className: "text-muted-foreground" },
  current: { label: "In progress", icon: CircleDot, className: "text-sky-700 dark:text-sky-400" },
  planned: { label: "Planned", icon: Sparkles, className: "text-violet-700 dark:text-violet-400" },
};

export type TermView = Term & {
  status: TermStatus;
  reasons: string[];
  note?: string;
  issues: PlanIssue[];
  /** Whether the planned courses come from a Claude plan. */
  generated: boolean;
};

/** One quarter: its courses, credits, status and any problems. */
export function TermCard({ term, requirementOf }: { term: TermView; requirementOf: (term: string, course: Course) => string | null }) {
  const state = STATE[term.state];
  const StateIcon = state.icon;
  const credits = termCredits(term);
  const problems = [
    ...term.reasons.map((message) => ({ level: term.status === "bad" ? "error" : "warning", message })),
    ...term.issues.filter((i) => !term.reasons.includes(i.message)),
  ];

  return (
    <Card
      className={cn(
        "gap-0 py-0",
        term.state === "current" && "ring-2 ring-sky-500/30",
        term.state === "planned" && "border-dashed",
      )}
    >
      <CardHeader className="flex flex-row items-start justify-between gap-3 border-b px-4 py-3 [.border-b]:pb-3">
        <div className="space-y-1">
          <CardTitle className="text-base">{term.term}</CardTitle>
          <p className={cn("flex items-center gap-1 text-xs font-medium", state.className)}>
            <StateIcon className="size-3.5" />
            {term.state === "planned" && term.generated ? "Planned for you" : state.label}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <StatusBadge status={term.status} />
          <span className="text-xs tabular-nums text-muted-foreground">{credits} credits</span>
        </div>
      </CardHeader>

      <CardContent className="px-0">
        <ul className="divide-y">
          {term.courses.map((c) => (
            <CourseRow key={c.code} course={c} requirement={requirementOf(term.term, c)} />
          ))}
        </ul>
      </CardContent>

      {(term.note || problems.length > 0) && (
        <CardFooter className="flex-col items-start gap-1.5 border-t bg-muted/30 px-4 py-3 [.border-t]:pt-3">
          {problems.map((p) => (
            <p
              key={p.message}
              className={cn(
                "text-xs font-medium",
                p.level === "error" ? "text-red-700 dark:text-red-400" : "text-amber-800 dark:text-amber-400",
              )}
            >
              {p.message}
            </p>
          ))}
          {term.note && <p className="text-xs text-muted-foreground">{term.note}</p>}
        </CardFooter>
      )}
    </Card>
  );
}

function CourseRow({ course, requirement }: { course: Course; requirement: string | null }) {
  const failed = isFailing(course.grade) || course.grade === "W";
  return (
    <li className={cn("flex items-start gap-3 px-4 py-2.5", failed && "bg-red-50/70 dark:bg-red-500/10")}>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-baseline gap-2">
          <span className="shrink-0 font-mono text-xs font-semibold">{course.code}</span>
          <span className={cn("truncate text-sm", failed && "text-muted-foreground line-through decoration-red-400/70")} title={course.title}>
            {course.title}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {requirement && (
            <Badge variant="secondary" className="h-5 px-1.5 text-[11px] font-normal">
              {requirement}
            </Badge>
          )}
          {course.online && (
            <Badge variant="outline" className="h-5 gap-1 px-1.5 text-[11px] font-normal">
              <Monitor className="size-3" />
              Online
            </Badge>
          )}
          {course.retake && (
            <Badge variant="outline" className="h-5 gap-1 border-amber-300 px-1.5 text-[11px] font-normal text-amber-800 dark:border-amber-500/40 dark:text-amber-400">
              <RotateCcw className="size-3" />
              Retake
            </Badge>
          )}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        {course.grade && <GradePill grade={course.grade} />}
        <span className="text-xs tabular-nums text-muted-foreground">{course.credits} cr</span>
      </div>
    </li>
  );
}

function GradePill({ grade }: { grade: string }) {
  const letter = grade[0];
  const className =
    letter === "A" || letter === "B" || grade === "P" || grade === "S"
      ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400"
      : letter === "C" || grade === "W" || grade === "I" || grade === "N"
        ? "bg-amber-50 text-amber-800 ring-amber-600/25 dark:bg-amber-500/10 dark:text-amber-400"
        : "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-500/10 dark:text-red-400";
  return (
    <span className={cn("rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums ring-1 ring-inset", className)}>
      {isFailing(grade) ? `${grade} · Failed` : grade === "W" ? "W · Withdrew" : grade}
    </span>
  );
}
