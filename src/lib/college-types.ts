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
  /** The month (1-12) each term usually starts, used to tell past terms from upcoming ones. */
  termStartMonths: Record<string, number>;
  fullTimeCredits: number;
  international: {
    /** Federal rule: at most one online class per term counts toward full-time. */
    maxOnlineCoursesTowardFullTime: number;
    /** The college's own rule: credits each term that must be in person or hybrid. */
    minInPersonCredits?: number;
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

export type ProgramCategory =
  | "transfer_associate"
  | "non_transfer_associate"
  | "professional_technical"
  | "bachelors"
  | "baccalaureate_certificate"
  | "certificate";

export const PROGRAM_CATEGORY_LABELS: Record<ProgramCategory, string> = {
  transfer_associate: "Transfer associate degrees",
  non_transfer_associate: "Non-transfer associate degrees",
  professional_technical: "Professional/technical degrees",
  bachelors: "Bachelor's degrees",
  baccalaureate_certificate: "Baccalaureate certificates",
  certificate: "Certificates",
};

export type Program = {
  id: string;
  collegeId: string;
  name: string;
  category: ProgramCategory;
  catalogYear: string;
  /** Unknown until the program's detailed requirements are loaded. */
  totalCredits?: number;
  minGpa: number;
  /** Credits that must be earned at this college. */
  minResidentCredits?: number;
  /** Requirements were read from the catalog automatically and don't match its credits exactly. */
  approximate?: boolean;
  /** Empty when only the catalog listing is loaded, not the detailed requirements. */
  requirements: Requirement[];
  /** The program's page in the official catalog. */
  catalogUrl?: string;
  /** Courses that meet the diversity requirement (applied inside another area). */
  diversityCourses?: string[];
  source: Source;
};

/** Who a policy applies to. "domestic" means U.S. citizens, permanent residents and other non-F-1 students. */
export type PolicyAudience = "all" | "international" | "domestic";

export type PolicyCategory = "status" | "work" | "academics" | "money" | "enrollment";

export const POLICY_CATEGORY_LABELS: Record<PolicyCategory, string> = {
  status: "Visa status",
  work: "Working",
  academics: "Grades and standing",
  money: "Tuition and financial aid",
  enrollment: "Registration and withdrawal",
};

/** One policy, written in plain words, with its official sources. */
export type PolicyTopic = {
  id: string;
  title: string;
  audience: PolicyAudience;
  category: PolicyCategory;
  /** One or two sentences: what it is and why it matters. */
  summary: string;
  /** The rules, one per line. */
  points: string[];
  /** What to do, in order, if there's a process. */
  steps?: string[];
  /** A question a student could ask the AI advisor about it. */
  askExample: string;
  /** Extra search words. */
  keywords?: string[];
  sources: Source[];
  /** When the sources were last checked, YYYY-MM-DD. */
  checked: string;
};
