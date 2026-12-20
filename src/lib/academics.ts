import type { Alert, ImmigrationInfo, Semester, SemesterStatus } from "./types";

// Simplified rules for the demo. Real limits differ by college, and visa
// rules must always be confirmed with the school's DSO.
export const FULL_TIME_CREDITS = 12;
export const MAX_CREDITS = 18;
/** F-1: at most one online class (3 credits) counts toward full-time. */
export const F1_ONLINE_CREDIT_CAP = 3;

const GRADE_POINTS: Record<string, number> = {
  A: 4, "A-": 3.7, "B+": 3.3, B: 3, "B-": 2.7, "C+": 2.3, C: 2,
  "C-": 1.7, "D+": 1.3, D: 1, "D-": 0.7, F: 0,
};

export function isPassing(grade?: string) {
  return grade !== undefined && grade !== "F" && grade !== "W";
}

export function semesterCredits(semester: Semester) {
  return semester.courses.reduce((sum, c) => sum + c.credits, 0);
}

export function earnedCredits(semesters: Semester[]) {
  return semesters
    .flatMap((s) => s.courses)
    .filter((c) => isPassing(c.grade))
    .reduce((sum, c) => sum + c.credits, 0);
}

export function plannedCredits(semesters: Semester[]) {
  return semesters
    .filter((s) => s.state !== "completed")
    .reduce((sum, s) => sum + semesterCredits(s), 0);
}

export function gpa(semesters: Semester[]): number | null {
  const graded = semesters
    .flatMap((s) => s.courses)
    .filter((c) => c.grade !== undefined && c.grade in GRADE_POINTS);
  const credits = graded.reduce((sum, c) => sum + c.credits, 0);
  if (credits === 0) return null;
  const points = graded.reduce((sum, c) => sum + GRADE_POINTS[c.grade!] * c.credits, 0);
  return points / credits;
}

function isSummer(term: string) {
  return term.startsWith("Summer");
}

export function evaluateSemester(
  semester: Semester,
  international: boolean,
): { status: SemesterStatus; reasons: string[] } {
  const bad: string[] = [];
  const warn: string[] = [];
  const credits = semesterCredits(semester);

  if (semester.state === "completed") {
    const failed = semester.courses.filter((c) => c.grade === "F");
    for (const c of failed) bad.push(`Failed ${c.code}: retake needed`);
    const termGpa = gpa([semester]);
    if (termGpa !== null && termGpa < 2) bad.push(`Term GPA ${termGpa.toFixed(2)} is below 2.0`);
    else if (termGpa !== null && termGpa < 2.5) warn.push(`Term GPA ${termGpa.toFixed(2)}`);
  } else if (!isSummer(semester.term)) {
    if (international) {
      const onlineCredits = semester.courses
        .filter((c) => c.online)
        .reduce((sum, c) => sum + c.credits, 0);
      const countable = credits - Math.max(0, onlineCredits - F1_ONLINE_CREDIT_CAP);
      if (credits < FULL_TIME_CREDITS) {
        bad.push(`${credits} credits: F-1 students need at least ${FULL_TIME_CREDITS}`);
      } else if (countable < FULL_TIME_CREDITS) {
        bad.push(`Too many online classes: only ${countable} credits count toward full-time`);
      }
      if (onlineCredits > F1_ONLINE_CREDIT_CAP) {
        warn.push(`Only one online class (${F1_ONLINE_CREDIT_CAP} cr) counts toward F-1 full-time`);
      }
    } else if (credits < FULL_TIME_CREDITS) {
      warn.push(`${credits} credits is part-time; this may affect financial aid`);
    }
  }
  if (credits > MAX_CREDITS) warn.push(`${credits} credits is above the ${MAX_CREDITS}-credit limit`);

  const status: SemesterStatus = bad.length ? "bad" : warn.length ? "warning" : "perfect";
  return { status, reasons: [...bad, ...warn] };
}

function parseDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function daysUntil(iso: string, today: Date) {
  return Math.ceil((parseDate(iso).getTime() - today.getTime()) / 86_400_000);
}

export function formatDate(iso: string) {
  return parseDate(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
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
