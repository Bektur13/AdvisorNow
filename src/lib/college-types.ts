// The standard format every college is converted into. The app only reads
// these types, so adding a college means adding data, not changing code.

export type Source = { label: string; url: string };

export type College = {
  id: string;
  name: string;
  /** Students must sign up with an address at one of these domains. */
  emailDomains: string[];
  termSystem: "quarter" | "semester";
  /** Term names in calendar order, e.g. Winter, Spring, Summer, Fall. */
  terms: string[];
  fullTimeCredits: number;
  international: {
    /** Federal rule: at most one online class per term counts toward full-time. */
    maxOnlineCoursesTowardFullTime: number;
    /** Summer is a vacation term for continuing F-1 students. */
    summerOptional: boolean;
  };
  links: {
    catalog: string;
    calendar: string;
    international: string;
    advising: string;
  };
  advisingPhone?: string;
};

export type CalendarEventType =
  | "term_start"
  | "term_end"
  | "finals"
  | "holiday"
  | "campus"
  | "deadline";

export type CalendarEvent = {
  /** ISO date, YYYY-MM-DD. */
  date: string;
  endDate?: string;
  title: string;
  type: CalendarEventType;
  /** Term the event belongs to, e.g. "Winter 2027". */
  term?: string;
  source: Source;
};

/** One requirement area of a degree, e.g. "Humanities: 15 credits". */
export type Requirement = {
  id: string;
  name: string;
  /** Requirements with the same group are shown together, e.g. Written Communication A and B. */
  group?: string;
  credits: number;
  /** Course codes that count, e.g. "ENGL 101". Empty means any college-level course (electives). */
  courses: string[];
  /** Courses must come from at least this many different subjects. */
  minSubjects?: number;
  /** At least one course must have a lab. */
  labCourses?: string[];
  /** Caps on how many credits may come from a subset of `courses`. */
  limits?: { label: string; courses: string[]; maxCredits: number }[];
  note?: string;
};

export type Program = {
  id: string;
  collegeId: string;
  name: string;
  award: string;
  catalogYear: string;
  totalCredits: number;
  minGpa: number;
  /** Credits that must be earned at this college. */
  minResidentCredits?: number;
  requirements: Requirement[];
  /** Courses that meet the diversity requirement (applied inside another area). */
  diversityCourses?: string[];
  source: Source;
};
