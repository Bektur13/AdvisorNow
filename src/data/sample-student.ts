import type { ImmigrationInfo, Term } from "@/lib/types";

// Sample record for a Bellevue College AA-DTA student on a computer science
// path. Course codes are real BC courses from the degree worksheet; grades,
// online flags and course titles are made up for the demo. This will be
// replaced by the student's uploaded transcript or degree audit.

export const SAMPLE_TERMS: Term[] = [
  {
    term: "Fall 2025",
    state: "completed",
    courses: [
      { code: "ENGL& 101", title: "English Composition I", credits: 5, grade: "A-" },
      { code: "MATH& 151", title: "Calculus I", credits: 5, grade: "B+" },
      { code: "PSYC& 100", title: "General Psychology", credits: 5, grade: "A" },
    ],
  },
  {
    term: "Winter 2026",
    state: "completed",
    courses: [
      { code: "CS 210", title: "Fundamentals of Computer Science I", credits: 5, grade: "A" },
      { code: "MATH& 152", title: "Calculus II", credits: 5, grade: "B" },
      { code: "ENGL& 235", title: "Technical Writing", credits: 5, grade: "B+" },
    ],
  },
  {
    term: "Spring 2026",
    state: "completed",
    courses: [
      { code: "CS 211", title: "Fundamentals of Computer Science II", credits: 5, grade: "A-" },
      { code: "MATH& 153", title: "Calculus III", credits: 5, grade: "B" },
      { code: "ECON& 201", title: "Microeconomics", credits: 5, grade: "A" },
    ],
  },
  {
    term: "Fall 2026",
    state: "completed",
    courses: [
      { code: "CS 212", title: "Fundamentals of Computer Science III", credits: 5, grade: "F" },
      { code: "PHYS 121", title: "General Engineering Physics I (lab)", credits: 5, grade: "C+" },
      { code: "PHIL& 101", title: "Introduction to Philosophy", credits: 5, grade: "B", online: true },
    ],
  },
  {
    term: "Winter 2027",
    state: "current",
    courses: [
      { code: "CS 212", title: "Fundamentals of Computer Science III (retake)", credits: 5 },
      { code: "CMST& 220", title: "Public Speaking", credits: 5, online: true },
      { code: "ART 101", title: "Art Appreciation", credits: 5, online: true },
    ],
  },
  {
    term: "Spring 2027",
    state: "planned",
    courses: [
      { code: "PHYS 122", title: "General Engineering Physics II (lab)", credits: 5 },
      { code: "PHYS 123", title: "General Engineering Physics III (lab)", credits: 5 },
      { code: "CS 250", title: "Computer Science elective", credits: 5 },
    ],
  },
  {
    term: "Fall 2027",
    state: "planned",
    courses: [
      { code: "SOC& 101", title: "Introduction to Sociology", credits: 5 },
      { code: "MATH 208", title: "Linear Algebra", credits: 5 },
      { code: "ECON& 202", title: "Macroeconomics", credits: 5 },
    ],
  },
];

export const SAMPLE_IMMIGRATION: ImmigrationInfo = {
  visa: "F-1",
  sevisId: "N0012345678",
  i20EndDate: "2027-12-11",
  passportExpiry: "2027-04-02",
};
