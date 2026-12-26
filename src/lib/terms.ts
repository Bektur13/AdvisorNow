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
