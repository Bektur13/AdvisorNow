import type { CalendarEvent, College, PolicyTopic, Program } from "@/lib/college-types";
import {
  BELLEVUE_CALENDAR,
  BELLEVUE_COLLEGE,
  BELLEVUE_MISSING_DATA,
  BELLEVUE_PROGRAMS,
} from "./bellevue-college";
import { BELLEVUE_POLICIES } from "./bellevue-policies";
import { BELLEVUE_PREREQUISITES } from "./bellevue-prerequisites";

type CollegeData = {
  college: College;
  programs: Program[];
  calendar: CalendarEvent[];
  missingData?: { title: string; detail: string; url: string };
  /** Simplified course sequences: course code → codes that must be passed first. */
  prerequisites: Record<string, string[]>;
  policies: PolicyTopic[];
};

// Add a college by adding its data file here.
const REGISTRY: Record<string, CollegeData> = {
  [BELLEVUE_COLLEGE.id]: {
    college: BELLEVUE_COLLEGE,
    programs: BELLEVUE_PROGRAMS,
    calendar: BELLEVUE_CALENDAR,
    missingData: BELLEVUE_MISSING_DATA,
    prerequisites: BELLEVUE_PREREQUISITES,
    policies: BELLEVUE_POLICIES,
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
