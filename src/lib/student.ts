import { getCollegeData } from "@/data/colleges";
import { SAMPLE_IMMIGRATION, SAMPLE_TERMS } from "@/data/sample-student";
import type { StudentProfile } from "./types";

/**
 * Everything the app shows about one student: their account, their college's
 * data, and their record. The record is sample data until students can
 * upload a transcript or degree audit.
 */
export function buildStudent(profile: StudentProfile) {
  const { college, programs, calendar, missingData } = getCollegeData(profile.collegeId);
  const program = programs.find((p) => p.id === profile.programId) ?? programs[0];
  return {
    profile,
    college,
    program,
    calendar,
    missingData: missingData ?? null,
    terms: SAMPLE_TERMS,
    immigration: profile.international ? SAMPLE_IMMIGRATION : null,
  };
}

export type Student = ReturnType<typeof buildStudent>;
