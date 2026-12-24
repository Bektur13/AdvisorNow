import { earnedCredits, plannedCredits } from "./academics";
import type { Term } from "./types";

export function graduationSummary(terms: Term[], totalCredits: number) {
  const earned = earnedCredits(terms);
  const planned = plannedCredits(terms);
  const onTrack = earned + planned >= totalCredits;
  return {
    earned,
    planned,
    total: totalCredits,
    percent: Math.min(100, Math.round((earned / totalCredits) * 100)),
    onTrack,
    expectedTerm: onTrack ? (terms.at(-1)?.term ?? null) : null,
    missing: Math.max(0, totalCredits - earned - planned),
  };
}
