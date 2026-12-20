import type { Degree, ImmigrationInfo, Semester } from "./types";

// Sample data so the UI works before we load a real college catalog.

export const DEGREES: Degree[] = [
  { id: "bs-cs", name: "Computer Science", level: "Bachelor's", totalCredits: 120 },
  { id: "bs-ds", name: "Data Science", level: "Bachelor's", totalCredits: 120 },
  { id: "bs-ba", name: "Business Administration", level: "Bachelor's", totalCredits: 120 },
  { id: "bs-me", name: "Mechanical Engineering", level: "Bachelor's", totalCredits: 128 },
  { id: "as-cs", name: "Computer Science", level: "Associate", totalCredits: 60 },
  { id: "ms-cs", name: "Computer Science", level: "Master's", totalCredits: 30 },
];

export const START_TERMS = [
  "Fall 2025",
  "Spring 2026",
  "Fall 2026",
  "Spring 2027",
  "Fall 2027",
];

export const SAMPLE_SEMESTERS: Semester[] = [
  {
    term: "Fall 2025",
    state: "completed",
    courses: [
      { code: "CS 1400", title: "Intro to Programming", credits: 3, grade: "A" },
      { code: "MATH 1210", title: "Calculus I", credits: 4, grade: "B+" },
      { code: "ENGL 1010", title: "Academic Writing", credits: 3, grade: "A-" },
      { code: "PHYS 2210", title: "Physics I", credits: 4, grade: "B" },
      { code: "FYE 1000", title: "First-Year Seminar", credits: 1, grade: "A" },
    ],
  },
  {
    term: "Spring 2026",
    state: "completed",
    courses: [
      { code: "CS 1410", title: "Object-Oriented Programming", credits: 3, grade: "A-" },
      { code: "MATH 1220", title: "Calculus II", credits: 4, grade: "B" },
      { code: "CS 2100", title: "Discrete Structures", credits: 3, grade: "B+" },
      { code: "COMM 1020", title: "Public Speaking", credits: 3, grade: "A" },
      { code: "PHYS 2215", title: "Physics I Lab", credits: 2, grade: "A" },
    ],
  },
  {
    term: "Fall 2026",
    state: "completed",
    courses: [
      { code: "CS 2420", title: "Data Structures & Algorithms", credits: 3, grade: "F" },
      { code: "CS 2810", title: "Computer Organization", credits: 3, grade: "C+" },
      { code: "MATH 2270", title: "Linear Algebra", credits: 3, grade: "B-" },
      { code: "HIST 1700", title: "American Civilization", credits: 3, grade: "B", online: true },
    ],
  },
  {
    term: "Spring 2027",
    state: "current",
    courses: [
      { code: "CS 2420", title: "Data Structures & Algorithms (retake)", credits: 3 },
      { code: "CS 3100", title: "Software Engineering", credits: 3, online: true },
      { code: "STAT 2050", title: "Statistics for Engineers", credits: 3, online: true },
    ],
  },
  {
    term: "Fall 2027",
    state: "planned",
    courses: [
      { code: "CS 3500", title: "Software Practice", credits: 4 },
      { code: "CS 3810", title: "Computer Architecture", credits: 4 },
      { code: "CS 4150", title: "Algorithms", credits: 3 },
      { code: "BIOL 1610", title: "Biology I", credits: 4 },
    ],
  },
  {
    term: "Spring 2028",
    state: "planned",
    courses: [
      { code: "CS 4400", title: "Computer Systems", credits: 4 },
      { code: "CS 4550", title: "Compilers", credits: 4 },
      { code: "CS 3200", title: "Scientific Computing", credits: 3 },
      { code: "PHIL 3500", title: "Ethics in Technology", credits: 4 },
    ],
  },
  {
    term: "Summer 2028",
    state: "planned",
    courses: [
      { code: "CS 4970", title: "Internship (CPT)", credits: 3 },
      { code: "ECON 2010", title: "Microeconomics", credits: 3, online: true },
      { code: "ART 1010", title: "Intro to Visual Arts", credits: 3, online: true },
      { code: "MUSC 1010", title: "Music Appreciation", credits: 3, online: true },
    ],
  },
  {
    term: "Fall 2028",
    state: "planned",
    courses: [
      { code: "CS 4500", title: "Senior Capstone I", credits: 3 },
      { code: "CS 5350", title: "Machine Learning", credits: 4 },
      { code: "CS 4480", title: "Computer Networks", credits: 4 },
      { code: "GEOG 1000", title: "Physical Geography", credits: 4 },
    ],
  },
  {
    term: "Spring 2029",
    state: "planned",
    courses: [
      { code: "CS 4510", title: "Senior Capstone II", credits: 3 },
      { code: "CS 5460", title: "Operating Systems", credits: 4 },
      { code: "CS 5530", title: "Database Systems", credits: 4 },
      { code: "CS 4540", title: "Web Development", credits: 4 },
    ],
  },
];

export const SAMPLE_IMMIGRATION: ImmigrationInfo = {
  visa: "F-1",
  sevisId: "N0012345678",
  i20EndDate: "2029-05-15",
  passportExpiry: "2027-04-02",
};
