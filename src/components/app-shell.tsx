"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppSidebar } from "@/components/app-sidebar";
import { RightPanel } from "@/components/right-panel";
import { useStudent } from "@/lib/use-student";

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { profile, student } = useStudent();

  // No saved profile means the student hasn't finished the main page yet.
  useEffect(() => {
    if (profile === null) router.replace("/");
  }, [profile, router]);

  if (!student) {
    return <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">Loading…</div>;
  }

  return (
    <div className="grid h-dvh grid-cols-[15rem_minmax(0,1fr)_21rem] overflow-hidden">
      <AppSidebar student={student} />
      <main className="min-h-0 overflow-y-auto bg-muted/30">{children}</main>
      <RightPanel student={student} />
    </div>
  );
}
