import type { College } from "./college-types";
import { normalizeCode } from "./courses";
import type { Alert, ImmigrationInfo, Term, TermStatus } from "./types";

// Simplified rules for the demo. Visa rules must always be confirmed with
// the school's DSO.

const GRADE_POINTS: Record<string, number> = {
  A: 4, "A-": 3.7, "B+": 3.3, B: 3, "B-": 2.7, "C+": 2.3, C: 2,
  "C-": 1.7, "D+": 1.3, D: 1, "D-": 0.7, F: 0,
};

/** Grades that can appear on a transcript, with what they mean. */
export const GRADE_OPTIONS: { grade: string; label: string }[] = [
  ...Object.keys(GRADE_POINTS).map((g) => ({ grade: g, label: g })),
  { grade: "P", label: "P (pass)" },
  { grade: "S", label: "S (satisfactory)" },
  { grade: "U", label: "U (unsatisfactory)" },
  { grade: "V", label: "V (unofficial withdrawal)" },
  { grade: "W", label: "W (withdrawal)" },
  { grade: "I", label: "I (incomplete)" },
  { grade: "N", label: "N (audit)" },
];
export const KNOWN_GRADES = new Set(GRADE_OPTIONS.map((g) => g.grade));

const PASSING = new Set(["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-", "P", "S"]);
/** Grades that mean the course was failed and should be retaken if it's needed. */
const FAILING = new Set(["F", "U", "V"]);

/** Earned credit: a passing letter grade, P or S. */
export function isPassing(grade?: string) {
  return grade !== undefined && PASSING.has(grade);
}

export function isFailing(grade?: string) {
  return grade !== undefined && FAILING.has(grade);
}

export function termCredits(term: Term) {
  return term.courses.reduce((sum, c) => sum + c.credits, 0);
}

export function earnedCredits(terms: Term[]) {
  return terms
    .filter((t) => t.state === "completed")
    .flatMap((t) => t.courses)
    .filter((c) => isPassing(c.grade))
    .reduce((sum, c) => sum + c.credits, 0);
}

/** Credits in progress or planned. A course planned again (a backup retake) counts once. */
export function plannedCredits(terms: Term[]) {
  const passed = new Set(
    terms
      .filter((t) => t.state === "completed")
      .flatMap((t) => t.courses)
      .filter((c) => isPassing(c.grade))
      .map((c) => normalizeCode(c.code)),
  );
  const ahead = new Map<string, number>();
  for (const c of terms.filter((t) => t.state !== "completed").flatMap((t) => t.courses)) {
    const code = normalizeCode(c.code);
    if (!passed.has(code)) ahead.set(code, c.credits);
  }
  return [...ahead.values()].reduce((sum, n) => sum + n, 0);
}

/**
 * Cumulative GPA. When a course was taken more than once, only the highest
 * grade counts, as Bellevue College's course repeat policy (3010) does.
 */
export function gpa(terms: Term[]): number | null {
  const best = new Map<string, { credits: number; grade: string }>();
  for (const c of terms.flatMap((t) => t.courses)) {
    if (c.grade === undefined || !(c.grade in GRADE_POINTS)) continue;
    const code = normalizeCode(c.code);
    const prev = best.get(code);
    if (!prev || GRADE_POINTS[c.grade] > GRADE_POINTS[prev.grade]) best.set(code, { credits: c.credits, grade: c.grade });
  }
  const graded = [...best.values()];
  const credits = graded.reduce((sum, c) => sum + c.credits, 0);
  if (credits === 0) return null;
  const points = graded.reduce((sum, c) => sum + GRADE_POINTS[c.grade!] * c.credits, 0);
  return points / credits;
}

/**
 * Credits that count toward full-time for an F-1 student: online classes
 * beyond the allowed number (largest ones counted first) don't count.
 */
export function creditsTowardFullTime(term: Term, college: College) {
  const online = term.courses
    .filter((c) => c.online)
    .map((c) => c.credits)
    .sort((a, b) => b - a);
  const excluded = online
    .slice(college.international.maxOnlineCoursesTowardFullTime)
    .reduce((sum, c) => sum + c, 0);
  return termCredits(term) - excluded;
}

export function evaluateTerm(
  term: Term,
  college: College,
  international: boolean,
): { status: TermStatus; reasons: string[] } {
  const bad: string[] = [];
  const warn: string[] = [];
  const credits = termCredits(term);
  const fullTime = college.fullTimeCredits;
  const summerOff = term.term.startsWith("Summer") && college.international.summerOptional;

  if (term.state === "completed") {
    for (const c of term.courses.filter((c) => isFailing(c.grade))) {
      bad.push(`Failed ${c.code}: retake needed`);
    }
    for (const c of term.courses.filter((c) => c.grade === "W" || c.grade === "I")) {
      warn.push(`${c.grade === "W" ? "Withdrew from" : "Incomplete in"} ${c.code}: no credit yet`);
    }
    const termGpa = gpa([term]);
    if (termGpa !== null && termGpa < 2) bad.push(`Term GPA ${termGpa.toFixed(2)} is below 2.0`);
    else if (termGpa !== null && termGpa < 2.5) warn.push(`Term GPA ${termGpa.toFixed(2)}`);
  } else if (!summerOff) {
    if (international) {
      const counted = creditsTowardFullTime(term, college);
      const onlineCount = term.courses.filter((c) => c.online).length;
      const maxOnline = college.international.maxOnlineCoursesTowardFullTime;
      const inPerson = term.courses.filter((c) => !c.online).reduce((sum, c) => sum + c.credits, 0);
      const minInPerson = college.international.minInPersonCredits ?? 0;
      if (credits < fullTime) {
        bad.push(`${credits} credits: F-1 students need at least ${fullTime}`);
      } else if (counted < fullTime) {
        bad.push(
          `${onlineCount} online classes: only ${maxOnline} counts toward F-1 full-time, leaving ${counted} credits`,
        );
      } else if (inPerson < minInPerson) {
        bad.push(`${inPerson} in-person credits: F-1 students need at least ${minInPerson} in person or hybrid`);
      }
    } else if (credits < fullTime) {
      warn.push(`${credits} credits is part-time; this may affect financial aid`);
    }
  }

  const status: TermStatus = bad.length ? "bad" : warn.length ? "warning" : "perfect";
  return { status, reasons: [...bad, ...warn] };
}

export function parseDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function daysUntil(iso: string, today: Date) {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((parseDate(iso).getTime() - start.getTime()) / 86_400_000);
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = {}) {
  return parseDate(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...opts,
  });
}

export function immigrationAlerts(info: ImmigrationInfo, today = new Date()): Alert[] {
  const alerts: Alert[] = [];

  const passportDays = daysUntil(info.passportExpiry, today);
  if (passportDays < 0) {
    alerts.push({ level: "danger", title: "Passport expired", detail: `Expired ${formatDate(info.passportExpiry)}. Renew it right away.` });
  } else if (passportDays < 180) {
    alerts.push({ level: "warning", title: "Passport expires soon", detail: `Expires ${formatDate(info.passportExpiry)} (${passportDays} days). Keep it valid at least 6 months ahead.` });
  }

  const i20Days = daysUntil(info.i20EndDate, today);
  if (i20Days < 0) {
    alerts.push({ level: "danger", title: "I-20 end date passed", detail: `Your program end date was ${formatDate(info.i20EndDate)}. Contact your DSO now.` });
  } else if (i20Days < 120) {
    alerts.push({ level: "warning", title: "I-20 ending soon", detail: `Ends ${formatDate(info.i20EndDate)}. Ask your DSO about an extension or OPT.` });
  } else {
    alerts.push({ level: "info", title: "I-20 valid", detail: `Program end date ${formatDate(info.i20EndDate)}. OPT applications open 90 days before it.` });
  }

  return alerts;
}
