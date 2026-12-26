import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { SignUpForm, type StartTermLists } from "@/components/sign-up-form";
import { DEFAULT_COLLEGE_ID, getCollegeData } from "@/data/colleges";
import { startTermOptions } from "@/lib/terms";

export const metadata: Metadata = { title: "Create account · AdvisorNow" };

function formProps() {
  const { college, programs } = getCollegeData(DEFAULT_COLLEGE_ID);
  return {
    college,
    props: {
      college: { id: college.id, name: college.name, emailDomain: college.emailDomains[0] },
      programs: programs.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        detailed: p.requirements.length > 0,
      })),
    },
  };
}

/** Start terms depend on today's date, so they're worked out per request, like the server-side check. */
async function SignUpWithTerms() {
  await io();
  const { college, props } = formProps();
  const today = new Date();
  const startTerms: StartTermLists = {
    current: startTermOptions(college, "current", today),
    upcoming: startTermOptions(college, "upcoming", today),
  };
  return <SignUpForm {...props} startTerms={startTerms} />;
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<SignUpForm {...formProps().props} startTerms={null} />}>
      <SignUpWithTerms />
    </Suspense>
  );
}
