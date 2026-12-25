import type { Metadata } from "next";
import { SignUpForm } from "@/components/sign-up-form";
import { DEFAULT_COLLEGE_ID, getCollegeData, startTermOptions } from "@/data/colleges";

export const metadata: Metadata = { title: "Create account · AdvisorNow" };

export default function SignUpPage() {
  const { college, programs } = getCollegeData(DEFAULT_COLLEGE_ID);
  return (
    <SignUpForm
      college={{ id: college.id, name: college.name, emailDomain: college.emailDomains[0] }}
      programs={programs.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        detailed: p.requirements.length > 0,
      }))}
      startTerms={startTermOptions(college)}
    />
  );
}
