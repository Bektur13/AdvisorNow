export type StudentType = "current" | "upcoming";

export type SemesterStatus = "perfect" | "warning" | "bad";

export type Degree = {
  id: string;
  name: string;
  level: "Associate" | "Bachelor's" | "Master's";
  totalCredits: number;
};

export type Course = {
  code: string;
  title: string;
  credits: number;
  online?: boolean;
  /** Letter grade once finished; undefined while in progress or planned. */
  grade?: string;
};

export type Semester = {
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

/** What the student fills in on the main page. Saved in the browser for now. */
export type StudentProfile = {
  name: string;
  email: string;
  studentType: StudentType;
  degreeId: string;
  startTerm: string;
  international: boolean;
};

export type AlertLevel = "info" | "warning" | "danger";

export type Alert = {
  level: AlertLevel;
  title: string;
  detail: string;
};
