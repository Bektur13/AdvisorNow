import type { StudentType } from "./types";

type TermCalendar = { terms: string[]; termStartMonths: Record<string, number> };

/** How far back a current student's start term can go. */
export const START_TERM_YEARS_BACK = 15;
/** How far ahead an upcoming student's start term can go. */
export const START_TERM_YEARS_AHEAD = 2;

/**
 * Start terms a student can choose, based on today's date.
 * Current students: terms that have already started, newest first, up to 15 years back.
 * Upcoming students: terms that haven't started yet, soonest first, up to 2 years ahead.
 */
export function startTermOptions(
  college: TermCalendar,
  studentType: StudentType,
  today = new Date(),
): string[] {
  const year = today.getFullYear();
  const month = today.getMonth() + 1;
  const all: { label: string; started: boolean }[] = [];
  for (let y = year - START_TERM_YEARS_BACK; y <= year + START_TERM_YEARS_AHEAD; y++) {
    for (const name of college.terms) {
      const start = college.termStartMonths[name] ?? 1;
      all.push({ label: `${name} ${y}`, started: y < year || (y === year && start <= month) });
    }
  }
  return studentType === "current"
    ? all.filter((t) => t.started).map((t) => t.label).reverse()
    : all.filter((t) => !t.started).map((t) => t.label);
}

/** "Spring 2027" → a number that sorts terms in calendar order, or null if it isn't a valid term. */
export function termOrder(college: TermCalendar, term: string): number | null {
  const match = term.trim().match(/^([A-Za-z]+) (\d{4})$/);
  if (!match) return null;
  const index = college.terms.indexOf(match[1]);
  if (index === -1) return null;
  return Number(match[2]) * college.terms.length + index;
}

/** The `count` terms that come after `term`, in order. */
export function nextTerms(college: TermCalendar, term: string, count: number): string[] {
  const start = termOrder(college, term);
  if (start === null) return [];
  const n = college.terms.length;
  return Array.from({ length: count }, (_, i) => {
    const order = start + i + 1;
    return `${college.terms[order % n]} ${Math.floor(order / n)}`;
  });
}

/** Approximate last day of a term: the day before the next term's start month. */
export function approxTermEnd(college: TermCalendar, term: string): Date | null {
  const order = termOrder(college, term);
  if (order === null) return null;
  const [next] = nextTerms(college, term, 1);
  const [name, year] = next.split(" ");
  const month = college.termStartMonths[name];
  if (!month) return null;
  return new Date(Number(year), month - 1, 0);
}
