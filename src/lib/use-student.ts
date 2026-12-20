"use client";

import { DEGREES, SAMPLE_IMMIGRATION, SAMPLE_SEMESTERS } from "./mock-data";
import { useProfile } from "./profile";

/**
 * Everything the app shows about the signed-in student.
 * The profile comes from the main page; the courses are sample data
 * until we load real records (transcript upload, Canvas, degree audit).
 */
export function useStudent() {
  const profile = useProfile();
  if (!profile) return { profile, student: null } as const;

  const degree = DEGREES.find((d) => d.id === profile.degreeId) ?? DEGREES[0];
  return {
    profile,
    student: {
      profile,
      degree,
      semesters: SAMPLE_SEMESTERS,
      immigration: profile.international ? SAMPLE_IMMIGRATION : null,
    },
  } as const;
}

export type Student = NonNullable<ReturnType<typeof useStudent>["student"]>;
