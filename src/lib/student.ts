import { getCollegeData } from "@/data/colleges";
import { SAMPLE_IMMIGRATION } from "@/data/sample-student";
import { planToTerms, type SavedPlan } from "./plan/types";
import { termOrder } from "./terms";
import type { StudentProfile, Term } from "./types";

/** The parts of a saved transcript the app needs. */
export type StudentTranscript = { terms: Term[]; source: "upload" | "sample" | "none"; createdAt: string };

/**
 * Everything the app shows about one student: their account, their college's
 * data, their record (from the transcript they uploaded) and their latest plan.
 *
 * `terms` is the record followed by the plan's quarters that come after it.
 * Until a transcript is uploaded, the record is empty.
 */
export function buildStudent(
  profile: StudentProfile,
  transcript: StudentTranscript | null = null,
  plan: SavedPlan | null = null,
) {
  const { college, programs, calendar, missingData, prerequisites, policies } = getCollegeData(profile.collegeId);
  const program = programs.find((p) => p.id === profile.programId) ?? programs[0];
  const record = transcript?.terms ?? [];

  // A plan made before a newer transcript may include quarters that are now in the record.
  const last = Math.max(-Infinity, ...record.map((t) => termOrder(college, t.term) ?? -Infinity));
  const planned = plan ? planToTerms(plan).filter((t) => (termOrder(college, t.term) ?? Infinity) > last) : [];

  return {
    profile,
    college,
    program,
    calendar,
    prerequisites,
    policies,
    missingData: missingData ?? null,
    transcript: transcript ? { source: transcript.source, createdAt: transcript.createdAt } : null,
    record,
    terms: [...record, ...planned],
    plan,
    // Immigration dates are sample data until students can enter their I-20 and passport details.
    immigration: profile.international ? SAMPLE_IMMIGRATION : null,
  };
}

export type Student = ReturnType<typeof buildStudent>;
