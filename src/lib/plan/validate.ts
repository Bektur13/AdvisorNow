import { evaluateTerm, isFailing, isPassing, termCredits } from "@/lib/academics";
import type { CalendarEvent, College, Program } from "@/lib/college-types";
import { normalizeCode } from "@/lib/courses";
import { auditDegree } from "@/lib/degree-audit";
import { approxTermEnd, termOrder } from "@/lib/terms";
import type { ImmigrationInfo, Term } from "@/lib/types";
import { planToTerms, type PlanDraft, type PlanIssue } from "./types";

// Checks a drafted plan against the rules. Pure: no database, no network, no
// AI. Claude drafts plans; this decides whether they're valid.

export type PlanContext = {
  college: College;
  program: Program;
  /** Completed and current terms. */
  record: Term[];
  international: boolean;
  immigration: ImmigrationInfo | null;
  prerequisites: Record<string, string[]>;
  /** Used for exact term end dates; otherwise they're estimated. */
  calendar?: CalendarEvent[];
};

/** Above this many credits a quarter, a plan gets a warning. */
export const HEAVY_TERM_CREDITS = 20;

export function validatePlan(draft: PlanDraft, ctx: PlanContext): PlanIssue[] {
  const { college, program, record, international } = ctx;
  const issues: PlanIssue[] = [];
  const error = (message: string, term?: string) => issues.push({ level: "error", term, message });
  const warn = (message: string, term?: string) => issues.push({ level: "warning", term, message });

  const recordOrders = record.map((t) => termOrder(college, t.term) ?? -Infinity);
  const lastRecord = Math.max(-Infinity, ...recordOrders);
  const terms = draft.terms.filter((t) => t.courses.length > 0);

  if (terms.length === 0) {
    error("The plan has no courses.");
    return issues;
  }

  // Term names and order.
  let previous = lastRecord;
  const orders: number[] = [];
  for (const t of terms) {
    const order = termOrder(college, t.term);
    if (order === null) {
      error(`"${t.term}" isn't a valid ${college.termSystem} name.`, t.term);
      continue;
    }
    if (order <= lastRecord) error(`${t.term} is already in your record; plans start after it.`, t.term);
    else if (order <= previous) error(`${t.term} is out of order or listed twice.`, t.term);
    previous = Math.max(previous, order);
    orders.push(order);
  }

  // F-1 students must enroll every term except summer.
  if (orders.length > 0) {
    const planned = new Set(orders);
    const first = Number.isFinite(lastRecord) ? lastRecord + 1 : Math.min(...orders);
    for (let o = first; o < Math.max(...orders); o++) {
      if (planned.has(o)) continue;
      const name = `${college.terms[o % college.terms.length]} ${Math.floor(o / college.terms.length)}`;
      if (name.startsWith("Summer") && college.international.summerOptional) continue;
      if (international) error(`${name} is skipped: F-1 students must enroll every fall, winter and spring.`, name);
      else warn(`${name} is skipped. That's allowed, but it delays graduation.`, name);
    }
  }

  // Each term's credits and online classes.
  for (const t of planToTerms({ ...draft, terms })) {
    const { status, reasons } = evaluateTerm(t, college, international);
    if (status === "bad") reasons.forEach((r) => error(r, t.term));
    else if (status === "warning") reasons.forEach((r) => warn(r, t.term));
    const credits = termCredits(t);
    if (credits > HEAVY_TERM_CREDITS) {
      warn(`${credits} credits is a heavy load; more than ${HEAVY_TERM_CREDITS} usually needs approval.`, t.term);
    }
    for (const c of t.courses) {
      if (!Number.isInteger(c.credits) || c.credits < 1 || c.credits > 10) {
        error(`${c.code} has ${c.credits} credits, which isn't valid.`, t.term);
      }
    }
  }

  // Courses already passed, in progress, or failed.
  const passed = new Set<string>();
  const inProgress = new Set<string>();
  const failed = new Set<string>();
  for (const t of record) {
    for (const c of t.courses) {
      const code = normalizeCode(c.code);
      if (t.state === "current") inProgress.add(code);
      else if (isPassing(c.grade)) passed.add(code);
      else if (isFailing(c.grade)) failed.add(code);
    }
  }
  for (const code of passed) failed.delete(code);
  for (const code of inProgress) failed.delete(code);

  const seen = new Map<string, string>();
  for (const t of terms) {
    for (const c of t.courses) {
      const code = normalizeCode(c.code);
      if (passed.has(code)) error(`${c.code} is already passed.`, t.term);
      else if (inProgress.has(code) && c.retake) {
        // The student said they're failing or were dropped from a class they're taking now.
        warn(`${c.code} is planned again in case it isn't passed this ${college.termSystem}. Update your record when grades are posted.`, t.term);
      } else if (inProgress.has(code)) error(`${c.code} is already in progress this ${college.termSystem}.`, t.term);
      if (seen.has(code)) error(`${c.code} is planned twice (also in ${seen.get(code)}).`, t.term);
      else seen.set(code, t.term);
    }
  }
  for (const code of failed) {
    if (!seen.has(code)) error(`${code} was failed and isn't retaken in the plan.`);
  }

  // Prerequisites: passed, in progress now, or planned in an earlier term.
  const termOf = new Map<string, number>();
  terms.forEach((t) => {
    const order = termOrder(college, t.term) ?? Infinity;
    t.courses.forEach((c) => termOf.set(normalizeCode(c.code), order));
  });
  for (const t of terms) {
    const order = termOrder(college, t.term) ?? Infinity;
    for (const c of t.courses) {
      for (const pre of ctx.prerequisites[normalizeCode(c.code)] ?? []) {
        const preTerm = termOf.get(pre);
        // A course in progress counts, unless it's planned again as a retake.
        if (passed.has(pre) || (inProgress.has(pre) && preTerm === undefined)) continue;
        if (preTerm === undefined) error(`${c.code} needs ${pre} first, and it isn't in the plan.`, t.term);
        else if (preTerm >= order) error(`${c.code} needs ${pre} in an earlier ${college.termSystem}.`, t.term);
      }
    }
  }

  // Degree requirements.
  if (program.requirements.length) {
    for (const t of terms) {
      for (const c of t.courses) {
        const req = program.requirements.find((r) => r.id === c.requirement);
        if (!req && c.requirement !== "elective") {
          warn(`${c.code} is tagged "${c.requirement}", which isn't one of this degree's requirements.`, t.term);
        } else if (req && req.courses.length && !req.courses.includes(normalizeCode(c.code))) {
          warn(`${c.code} isn't on the ${req.name} list, so it may only count as an elective. Check the catalog.`, t.term);
        }
      }
    }

    const audit = auditDegree(program, [...record, ...planToTerms({ ...draft, terms })]);
    for (const r of audit.requirements) {
      if (r.status === "missing") error(`${r.requirement.name}: ${r.issues.join("; ")}.`);
    }
    const { done, inProgress: now, planned, needed } = audit.totalCredits;
    if (needed !== null && done + now + planned < needed) {
      error(`The plan reaches ${done + now + planned} of ${needed} credits.`);
    }
    if (!audit.diversity.met) error("No course in the plan meets the diversity requirement.");
  } else {
    warn("This program's requirements aren't loaded, so the plan wasn't checked against them. Check it with an advisor.");
  }

  // The plan should finish before the I-20 ends.
  const last = terms.at(-1);
  if (ctx.immigration && last) {
    const exact = ctx.calendar?.find((e) => e.type === "term_end" && e.term === last.term)?.date;
    const end = exact ? new Date(`${exact}T00:00:00`) : approxTermEnd(college, last.term);
    if (end && end > new Date(`${ctx.immigration.i20EndDate}T00:00:00`)) {
      warn(`The plan ends in ${last.term}, after your I-20 end date (${ctx.immigration.i20EndDate}). Ask International Student Services about an extension.`, last.term);
    }
  }

  return issues;
}

export function countErrors(issues: PlanIssue[]) {
  return issues.filter((i) => i.level === "error").length;
}
