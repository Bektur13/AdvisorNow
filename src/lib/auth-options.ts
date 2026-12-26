import type { BetterAuthOptions } from "better-auth";
import { APIError } from "better-auth/api";
import { DEFAULT_COLLEGE_ID, getCollegeData } from "@/data/colleges";
import { startTermOptions } from "./terms";
import type { StudentType } from "./types";
import { db } from "./db";

const STUDENT_TYPES = ["current", "upcoming"];

function isCollegeEmail(email: string, domains: string[]) {
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  return domains.some((d) => domain === d || domain.endsWith(`.${d}`));
}

/** Shared by the app (auth.ts) and the migration script. */
export const authOptions = {
  database: db,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  user: {
    additionalFields: {
      collegeId: { type: "string", required: true, defaultValue: DEFAULT_COLLEGE_ID, input: true },
      studentType: { type: "string", required: true, input: true },
      programId: { type: "string", required: true, input: true },
      startTerm: { type: "string", required: true, input: true },
      international: { type: "boolean", required: true, defaultValue: false, input: true },
      /** True when the student signed up before getting a college email. */
      collegeEmailPending: { type: "boolean", required: true, defaultValue: false, input: true },
    },
  },
  databaseHooks: {
    user: {
      create: {
        // Server-side checks: the sign-up form can be bypassed, this can't.
        before: async (user) => {
          const collegeId = String(user.collegeId ?? DEFAULT_COLLEGE_ID);
          const { college, programs } = getCollegeData(collegeId);
          if (college.id !== collegeId) {
            throw new APIError("BAD_REQUEST", { message: "Unknown college" });
          }
          const collegeEmail = isCollegeEmail(user.email, college.emailDomains);
          if (!collegeEmail && !user.collegeEmailPending) {
            throw new APIError("BAD_REQUEST", {
              message: `Use your ${college.name} email (@${college.emailDomains[0]}), or check "I haven't received my college email yet".`,
            });
          }
          if (!STUDENT_TYPES.includes(String(user.studentType))) {
            throw new APIError("BAD_REQUEST", { message: "Choose current or upcoming student" });
          }
          if (!programs.some((p) => p.id === user.programId)) {
            throw new APIError("BAD_REQUEST", { message: "Choose a degree program" });
          }
          if (!startTermOptions(college, user.studentType as StudentType).includes(String(user.startTerm))) {
            throw new APIError("BAD_REQUEST", { message: "Choose a valid start term" });
          }
          return { data: { ...user, collegeEmailPending: !collegeEmail } };
        },
      },
    },
  },
} satisfies BetterAuthOptions;
