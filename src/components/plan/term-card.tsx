import { CalendarCheck, CalendarClock, CircleDot, Monitor, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/status-badge";
import { isFailing, termCredits } from "@/lib/academics";
import type { PlanIssue } from "@/lib/plan/types";
import type { Course, Term, TermStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const STATE: Record<Term["state"], { label: string; icon: typeof CircleDot; className: string }> = {
  completed: { label: "Completed", icon: CalendarCheck, className: "text-muted-foreground" },
  current: { label: "In progress", icon: CircleDot, className: "text-primary" },
  planned: { label: "Planned", icon: CalendarClock, className: "text-planned" },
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
        term.state === "current" && "border-primary/40 ring-3 ring-primary/10",
        term.state === "planned" && "border-dashed",
      )}
    >
      <CardHeader className="flex flex-row items-start justify-between gap-3 border-b px-4 py-3 [.border-b]:pb-3">
        <div className="space-y-1">
          <CardTitle className="text-[1.0625rem] font-semibold">{term.term}</CardTitle>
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
                p.level === "error" ? "text-bad" : "text-warning",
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
    <li className={cn("flex items-start gap-3 px-4 py-2.5", failed && "bg-bad-soft/60")}>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-baseline gap-2">
          <span className="shrink-0 text-sm font-semibold">{course.code}</span>
          <span className={cn("truncate text-sm", failed && "text-muted-foreground line-through decoration-bad/50")} title={course.title}>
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
            <Badge variant="outline" className="h-5 gap-1 border-warning-mark/40 px-1.5 text-[11px] font-medium text-warning">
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
      ? "bg-good-soft text-good ring-good/15"
      : letter === "C" || grade === "W" || grade === "I" || grade === "N"
        ? "bg-warning-soft text-warning ring-warning-mark/25"
        : "bg-bad-soft text-bad ring-bad/15";
  return (
    <span className={cn("rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums ring-1 ring-inset", className)}>
      {isFailing(grade) ? `${grade} · Failed` : grade === "W" ? "W · Withdrew" : grade}
    </span>
  );
}
