export type StudentType = "current" | "upcoming";

export type TermStatus = "perfect" | "warning" | "bad";

export type Course = {
  code: string;
  title: string;
  credits: number;
  online?: boolean;
  /** Letter grade once finished; undefined while in progress or planned. */
  grade?: string;
  /** In a generated plan: the degree requirement this course fills. */
  requirement?: string;
  /** In a generated plan: retaking a course that was failed. */
  retake?: boolean;
};

/** One quarter or semester of a student's record or plan. */
export type Term = {
  term: string;
  state: "completed" | "current" | "planned";
  courses: Course[];
};

export type ImmigrationInfo = {
  visa: "F-1" | "J-1";
  sevisId: string;
  i20EndDate: string;
  passportExpiry: string;
};

/** The signed-in student, as stored on their account. */
export type StudentProfile = {
  name: string;
  email: string;
  collegeId: string;
  studentType: StudentType;
  programId: string;
  startTerm: string;
  international: boolean;
};

export type AlertLevel = "info" | "warning" | "danger";

export type Alert = {
  level: AlertLevel;
  title: string;
  detail: string;
};
