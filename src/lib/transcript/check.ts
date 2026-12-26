import { earnedCredits, gpa, isPassing, KNOWN_GRADES } from "@/lib/academics";
import { normalizeCode } from "@/lib/courses";
import { termOrder } from "@/lib/terms";
import type { Course, Term } from "@/lib/types";

// Turns what Claude read from a transcript into the student's record, and
// checks it. Pure: no database, no network, no AI.

/** Courses from other colleges, shown before the first quarter. */
export const TRANSFER_TERM = "Transfer credits";

/** What Claude returns from a transcript. */
export type TranscriptExtraction = {
  isTranscript: boolean;
  institution: string;
  terms: { term: string; courses: { code: string; title: string; credits: number; grade: string }[] }[];
  /** The totals printed on the transcript, when it shows them. */
  totals: { earnedCredits: number | null; gpa: number | null };
  /** Parts Claude couldn't read clearly. */
  unreadable: string[];
};

export type TranscriptIssue = { level: "error" | "warning"; message: string };

type TermNames = { terms: string[]; termStartMonths: Record<string, number> };

/** "FALL 2025", "2025 Fall", "Fall Quarter 2025" → "Fall 2025". Null if it isn't a term. */
export function normalizeTermName(college: TermNames, raw: string): string | null {
  const text = raw.trim();
  if (/transfer/i.test(text)) return TRANSFER_TERM;
  const year = text.match(/\b(19|20)\d{2}\b/)?.[0];
  const season = college.terms.find((t) => new RegExp(`\\b${t}\\b`, "i").test(text));
  return year && season ? `${season} ${year}` : null;
}

/** Grades shown as "in progress" or blank mean the course isn't finished. */
function normalizeGrade(raw: string | undefined): string | undefined {
  const g = (raw ?? "").trim().toUpperCase();
  if (!g || g === "Y" || g === "IP" || g === "IN PROGRESS") return undefined;
  return g;
}

/**
 * The record from an extraction: terms in calendar order, transfer credits
 * first, a term with ungraded courses marked "current".
 */
export function toRecord(college: TermNames, extraction: TranscriptExtraction): Term[] {
  const byTerm = new Map<string, Course[]>();
  for (const t of extraction.terms) {
    const name = normalizeTermName(college, t.term) ?? t.term.trim();
    const list = byTerm.get(name) ?? [];
    for (const c of t.courses) {
      list.push({
        code: c.code.replace(/\s+/g, " ").trim().toUpperCase(),
        title: c.title.trim(),
        credits: c.credits,
        grade: name === TRANSFER_TERM ? (normalizeGrade(c.grade) ?? "P") : normalizeGrade(c.grade),
      });
    }
    byTerm.set(name, list);
  }
  return sortTerms(
    college,
    [...byTerm].map(([term, courses]) => ({
      term,
      courses,
      state: courses.some((c) => c.grade === undefined) ? ("current" as const) : ("completed" as const),
    })),
  );
}

export function sortTerms(college: TermNames, terms: Term[]): Term[] {
  const order = (t: Term) => (t.term === TRANSFER_TERM ? -Infinity : (termOrder(college, t.term) ?? Infinity));
  return [...terms].sort((a, b) => order(a) - order(b));
}

/** Problems a student should look at before saving. */
export function checkRecord(
  college: TermNames,
  terms: Term[],
  totals?: TranscriptExtraction["totals"],
): TranscriptIssue[] {
  const issues: TranscriptIssue[] = [];
  const error = (message: string) => issues.push({ level: "error", message });
  const warn = (message: string) => issues.push({ level: "warning", message });

  if (terms.every((t) => t.courses.length === 0)) warn("No courses were found.");

  for (const t of terms) {
    if (t.term !== TRANSFER_TERM && termOrder(college, t.term) === null) {
      error(`"${t.term}" isn't a quarter name like "Fall 2025".`);
    }
    const seen = new Set<string>();
    for (const c of t.courses) {
      const label = `${t.term}, ${c.code || "a course"}`;
      if (!c.code.trim()) error(`${t.term}: a course has no code.`);
      if (!(c.credits > 0 && c.credits <= 15)) error(`${label}: ${c.credits} credits isn't valid.`);
      if (c.grade !== undefined && !KNOWN_GRADES.has(c.grade)) error(`${label}: "${c.grade}" isn't a grade we know.`);
      const code = normalizeCode(c.code);
      if (seen.has(code)) warn(`${label} is listed twice in the same quarter.`);
      seen.add(code);
    }
  }
  if (terms.filter((t) => t.state === "current").length > 1) {
    warn("More than one quarter has courses without grades. Add the grades you've received.");
  }

  // Compare with the totals printed on the transcript.
  if (totals?.earnedCredits != null) {
    const ours = earnedCredits(terms);
    if (Math.abs(ours - totals.earnedCredits) > 0.01) {
      warn(`The courses add up to ${ours} earned credits, but the transcript says ${totals.earnedCredits}. Check for a missing or misread course.`);
    }
  }
  if (totals?.gpa != null) {
    const ours = gpa(terms.filter((t) => t.term !== TRANSFER_TERM));
    if (ours !== null && Math.abs(ours - totals.gpa) > 0.02) {
      warn(`The grades work out to a ${ours.toFixed(2)} GPA, but the transcript says ${totals.gpa.toFixed(2)}. Check for a misread grade.`);
    }
  }
  return issues;
}

/**
 * Checks a record sent from the browser and returns a clean copy, or an error
 * message. The browser can send anything, so nothing is trusted.
 */
export function parseRecord(college: TermNames, input: unknown): { terms: Term[] } | { error: string } {
  if (!Array.isArray(input) || input.length > 60) return { error: "The transcript couldn't be read." };
  const terms: Term[] = [];
  for (const t of input) {
    const term = typeof t?.term === "string" ? t.term.trim() : "";
    if (term !== TRANSFER_TERM && termOrder(college, term) === null) return { error: `"${term}" isn't a valid quarter.` };
    if (!Array.isArray(t.courses) || t.courses.length > 15) return { error: `${term} has too many courses.` };
    const courses: Course[] = [];
    for (const c of t.courses) {
      const code = typeof c?.code === "string" ? c.code.replace(/\s+/g, " ").trim().toUpperCase().slice(0, 20) : "";
      const title = typeof c?.title === "string" ? c.title.trim().slice(0, 120) : "";
      const credits = Number(c?.credits);
      const grade = typeof c?.grade === "string" && c.grade ? c.grade : undefined;
      if (!code) return { error: `${term}: every course needs a code.` };
      if (!(credits > 0 && credits <= 15)) return { error: `${term}, ${code}: credits must be between 0 and 15.` };
      if (grade !== undefined && !KNOWN_GRADES.has(grade)) return { error: `${term}, ${code}: "${grade}" isn't a valid grade.` };
      courses.push({ code, title: title || code, credits, grade, online: c?.online === true || undefined });
    }
    if (courses.length) {
      terms.push({ term, courses, state: courses.some((c) => c.grade === undefined) ? "current" : "completed" });
    }
  }
  return { terms: sortTerms(college, terms) };
}

/** Earned credits as the student would read them, for the review screen. */
export function recordTotals(terms: Term[]) {
  return {
    earned: earnedCredits(terms),
    gpa: gpa(terms.filter((t) => t.term !== TRANSFER_TERM)),
    inProgress: terms
      .filter((t) => t.state === "current")
      .flatMap((t) => t.courses)
      .filter((c) => !isPassing(c.grade))
      .reduce((sum, c) => sum + c.credits, 0),
  };
}
