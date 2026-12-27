import type { Program, Requirement } from "./college-types";
import { normalizeCode, subjectOf } from "./courses";
import { isPassing } from "./academics";
import type { Term } from "./types";

export type CourseStatus = "done" | "in_progress" | "planned";

type Candidate = {
  code: string;
  displayCode: string;
  credits: number;
  status: CourseStatus;
  term: string;
};

export type RequirementResult = {
  requirement: Requirement;
  assigned: Candidate[];
  credits: { done: number; inProgress: number; planned: number };
  /** complete: met with finished courses. on_track: met once current and planned courses pass. */
  status: "complete" | "on_track" | "missing";
  issues: string[];
};

export type AuditResult = {
  requirements: RequirementResult[];
  totalCredits: { done: number; inProgress: number; planned: number; needed: number | null };
  diversity: { met: boolean; course?: string };
};

const STATUS_ORDER: Record<CourseStatus, number> = { done: 0, in_progress: 1, planned: 2 };

/** A repeated course counts once: the latest attempt replaces earlier ones. Terms must be in order. */
function candidatesFrom(terms: Term[]): Candidate[] {
  const byCode = new Map<string, Candidate>();
  for (const term of terms) {
    for (const c of term.courses) {
      if (term.state === "completed" && !isPassing(c.grade)) continue;
      // Keep a passed attempt over a later planned repeat.
      if (byCode.get(normalizeCode(c.code))?.status === "done") continue;
      byCode.set(normalizeCode(c.code), {
        code: normalizeCode(c.code),
        displayCode: c.code,
        credits: c.credits,
        status: term.state === "completed" ? "done" : term.state === "current" ? "in_progress" : "planned",
        term: term.term,
      });
    }
  }
  return [...byCode.values()];
}

function sumBy(list: Candidate[], status: CourseStatus) {
  return list.filter((c) => c.status === status).reduce((s, c) => s + c.credits, 0);
}

function fill(req: Requirement, pool: Candidate[], used: Set<Candidate>): Candidate[] {
  const allowed = req.courses.length ? new Set(req.courses) : null;
  const labs = new Set(req.labCourses ?? []);
  const picked: Candidate[] = [];
  let credits = 0;

  const limitUsed = (limitCourses: string[]) => {
    const set = new Set(limitCourses);
    return picked.filter((p) => set.has(p.code)).reduce((s, p) => s + p.credits, 0);
  };
  const fitsLimits = (c: Candidate) =>
    (req.limits ?? []).every(
      (l) => !l.courses.includes(c.code) || limitUsed(l.courses) + c.credits <= l.maxCredits,
    );

  while (credits < req.credits) {
    const subjects = new Set(picked.map((p) => subjectOf(p.code)));
    const needLab = labs.size > 0 && !picked.some((p) => labs.has(p.code));
    const needSubject = (req.minSubjects ?? 0) > subjects.size;

    const options = pool
      .filter((c) => !used.has(c) && (!allowed || allowed.has(c.code)) && fitsLimits(c))
      .map((c) => {
        let score = STATUS_ORDER[c.status];
        if (needLab && labs.has(c.code)) score -= 10;
        if (needSubject && !subjects.has(subjectOf(c.code))) score -= 5;
        return { c, score };
      })
      .sort((a, b) => a.score - b.score);

    const next = options[0]?.c;
    if (!next) break;
    used.add(next);
    picked.push(next);
    credits += next.credits;
  }
  return picked;
}

/** Matches a student's courses to a program's requirements, like a simple degree audit. */
export function auditDegree(program: Program, terms: Term[]): AuditResult {
  const pool = candidatesFrom(terms);
  const used = new Set<Candidate>();

  // Narrow lists claim their courses first, so a broad list (Humanities) or electives
  // don't take a course that a specific requirement needs. Results keep the program's order.
  const breadth = (r: Requirement) => (r.courses.length ? r.courses.length : Infinity);
  const order = program.requirements.map((_, i) => i).sort((a, b) => breadth(program.requirements[a]) - breadth(program.requirements[b]));
  const results: RequirementResult[] = [];
  for (const i of order) results[i] = check(program.requirements[i]);
  const requirements = results;

  function check(req: Requirement): RequirementResult {
    const assigned = fill(req, pool, used);
    const credits = {
      done: sumBy(assigned, "done"),
      inProgress: sumBy(assigned, "in_progress"),
      planned: sumBy(assigned, "planned"),
    };
    const issues: string[] = [];
    const meets = (list: Candidate[]) => {
      const total = list.reduce((s, c) => s + c.credits, 0);
      const subjects = new Set(list.map((c) => subjectOf(c.code))).size;
      const lab = !req.labCourses?.length || list.some((c) => req.labCourses!.includes(c.code));
      return total >= req.credits && subjects >= (req.minSubjects ?? 0) && lab;
    };

    const total = credits.done + credits.inProgress + credits.planned;
    if (total < req.credits) issues.push(`${req.credits - total} more credits needed`);
    if (req.minSubjects && new Set(assigned.map((c) => subjectOf(c.code))).size < req.minSubjects) {
      issues.push(`Needs courses from ${req.minSubjects} different subjects`);
    }
    if (req.labCourses?.length && !assigned.some((c) => req.labCourses!.includes(c.code))) {
      issues.push("Needs one course with a lab");
    }

    const status = meets(assigned.filter((c) => c.status === "done"))
      ? "complete"
      : meets(assigned)
        ? "on_track"
        : "missing";
    return { requirement: req, assigned, credits, status, issues };
  }

  const diversityCourse = program.diversityCourses
    ? pool.find((c) => program.diversityCourses!.includes(c.code))
    : undefined;

  return {
    requirements,
    totalCredits: {
      done: sumBy(pool, "done"),
      inProgress: sumBy(pool, "in_progress"),
      planned: sumBy(pool, "planned"),
      needed: program.totalCredits ?? null,
    },
    diversity: { met: !program.diversityCourses || !!diversityCourse, course: diversityCourse?.displayCode },
  };
}
