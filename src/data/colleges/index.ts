import type { CalendarEvent, College, Program } from "@/lib/college-types";
import {
  BELLEVUE_CALENDAR,
  BELLEVUE_COLLEGE,
  BELLEVUE_MISSING_DATA,
  BELLEVUE_PROGRAMS,
} from "./bellevue-college";

type CollegeData = {
  college: College;
  programs: Program[];
  calendar: CalendarEvent[];
  missingData?: { title: string; detail: string; url: string };
};

// Add a college by adding its data file here.
const REGISTRY: Record<string, CollegeData> = {
  [BELLEVUE_COLLEGE.id]: {
    college: BELLEVUE_COLLEGE,
    programs: BELLEVUE_PROGRAMS,
    calendar: BELLEVUE_CALENDAR,
    missingData: BELLEVUE_MISSING_DATA,
  },
};

export const DEFAULT_COLLEGE_ID = BELLEVUE_COLLEGE.id;
export const COLLEGES = Object.values(REGISTRY).map((d) => d.college);

export function getCollegeData(collegeId: string): CollegeData {
  return REGISTRY[collegeId] ?? REGISTRY[DEFAULT_COLLEGE_ID];
}

export function findCollegeByEmail(email: string): College | undefined {
  const domain = email.trim().toLowerCase().split("@")[1];
  return COLLEGES.find((c) => c.emailDomains.some((d) => domain === d || domain?.endsWith(`.${d}`)));
}

/** Terms a student can pick as their start term, e.g. Fall 2024 to Fall 2027. */
export function startTermOptions(college: College, from = 2024, to = 2027): string[] {
  const order = college.terms;
  const list: string[] = [];
  for (let year = from; year <= to; year++) {
    for (const name of order) list.push(`${name} ${year}`);
  }
  const first = list.indexOf(`Fall ${from}`);
  const last = list.indexOf(`Fall ${to}`);
  return list.slice(first === -1 ? 0 : first, last === -1 ? undefined : last + 1);
}
