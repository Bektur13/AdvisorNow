"use client";

import { AppSidebar } from "@/components/app-sidebar";
import { RightPanel } from "@/components/right-panel";
import { StudentProvider } from "@/components/student-context";
import type { Student } from "@/lib/student";

export function AppShell({ student, children }: { student: Student; children: React.ReactNode }) {
  return (
    <StudentProvider student={student}>
      <div className="grid h-dvh grid-cols-[15rem_minmax(0,1fr)_21rem] overflow-hidden">
        <AppSidebar />
        <main className="min-h-0 overflow-y-auto bg-muted/30">{children}</main>
        <RightPanel />
      </div>
    </StudentProvider>
  );
}
