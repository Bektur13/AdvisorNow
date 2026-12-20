import { earnedCredits, plannedCredits } from "./academics";
import type { Semester } from "./types";

export function graduationSummary(semesters: Semester[], totalCredits: number) {
  const earned = earnedCredits(semesters);
  const planned = plannedCredits(semesters);
  const onTrack = earned + planned >= totalCredits;
  const lastTerm = semesters.at(-1)?.term ?? null;
  return {
    earned,
    planned,
    total: totalCredits,
    percent: Math.min(100, Math.round((earned / totalCredits) * 100)),
    onTrack,
    expectedTerm: onTrack ? lastTerm : null,
    missing: Math.max(0, totalCredits - earned - planned),
  };
}
