"use client";

import { createContext, useContext } from "react";
import type { Student } from "@/lib/student";

const StudentContext = createContext<Student | null>(null);

export function StudentProvider({ student, children }: { student: Student; children: React.ReactNode }) {
  return <StudentContext.Provider value={student}>{children}</StudentContext.Provider>;
}

/** The signed-in student. Only usable inside the app layout. */
export function useStudent(): Student {
  const student = useContext(StudentContext);
  if (!student) throw new Error("useStudent must be used inside StudentProvider");
  return student;
}
