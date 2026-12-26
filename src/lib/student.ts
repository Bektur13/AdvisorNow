import { getCollegeData } from "@/data/colleges";
import { SAMPLE_IMMIGRATION, SAMPLE_TERMS } from "@/data/sample-student";
import { planToTerms, type SavedPlan } from "./plan/types";
import type { StudentProfile } from "./types";

/**
 * Everything the app shows about one student: their account, their college's
 * data, their record and their latest generated plan. The record is sample
 * data until students can upload a transcript or degree audit.
 *
 * `terms` is the record followed by the plan: the latest generated plan if
 * there is one, otherwise the planned terms from the record.
 */
export function buildStudent(profile: StudentProfile, plan: SavedPlan | null = null) {
  const { college, programs, calendar, missingData, prerequisites } = getCollegeData(profile.collegeId);
  const program = programs.find((p) => p.id === profile.programId) ?? programs[0];
  const record = SAMPLE_TERMS.filter((t) => t.state !== "planned");
  const planned = plan ? planToTerms(plan) : SAMPLE_TERMS.filter((t) => t.state === "planned");
  return {
    profile,
    college,
    program,
    calendar,
    prerequisites,
    missingData: missingData ?? null,
    record,
    terms: [...record, ...planned],
    plan,
    immigration: profile.international ? SAMPLE_IMMIGRATION : null,
  };
}

export type Student = ReturnType<typeof buildStudent>;
