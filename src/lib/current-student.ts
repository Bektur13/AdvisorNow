import "server-only";
import { getSession } from "./auth";
import { latestPlan } from "./plan/store";
import { buildStudent } from "./student";
import type { StudentType } from "./types";

/** The signed-in student with their college data and latest plan, or null when signed out. */
export async function getCurrentStudent() {
  const session = await getSession();
  if (!session) return null;
  const { user } = session;
  const plan = await latestPlan(user.id);
  const student = buildStudent({
    name: user.name,
    email: user.email,
    collegeId: user.collegeId,
    studentType: user.studentType as StudentType,
    programId: user.programId,
    startTerm: user.startTerm,
    international: user.international,
  }, plan);
  return { userId: user.id, student };
}
