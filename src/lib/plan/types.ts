import type { Term } from "@/lib/types";

/** One course in a plan Claude drafted. */
export type PlanCourse = {
  code: string;
  title: string;
  credits: number;
  online: boolean;
  /** A requirement id from the program, or "elective". */
  requirement: string;
  retake: boolean;
};

export type PlanTerm = { term: string; courses: PlanCourse[]; note: string };

/** What Claude returns. */
export type PlanDraft = {
  summary: string;
  terms: PlanTerm[];
  advisorQuestions: string[];
};

/** A rule the plan breaks (error) or something to double-check (warning). */
export type PlanIssue = { level: "error" | "warning"; term?: string; message: string };

/** A plan as stored: every generation is a new version, never overwritten. */
export type SavedPlan = PlanDraft & {
  id: number;
  version: number;
  createdAt: string;
  issues: PlanIssue[];
  /** What the student asked for when re-planning, if anything. */
  request: string | null;
};

/** One line of /api/plan's streamed response (newline-delimited JSON). */
export type PlanEvent =
  | { type: "progress"; message: string }
  | { type: "done"; plan: SavedPlan }
  | { type: "error"; message: string };

/** The plan's quarters in the same shape as the student's record. */
export function planToTerms(plan: PlanDraft): Term[] {
  return plan.terms
    .filter((t) => t.courses.length > 0)
    .map((t) => ({
      term: t.term,
      state: "planned" as const,
      courses: t.courses.map((c) => ({
        code: c.code,
        title: c.title,
        credits: c.credits,
        online: c.online || undefined,
        requirement: c.requirement,
        retake: c.retake || undefined,
      })),
    }));
}
