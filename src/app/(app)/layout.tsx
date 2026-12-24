import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getSession } from "@/lib/auth";
import { buildStudent } from "@/lib/student";
import type { StudentType } from "@/lib/types";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh items-center justify-center text-sm text-muted-foreground">
          Loading your dashboard…
        </div>
      }
    >
      <SignedInShell>{children}</SignedInShell>
    </Suspense>
  );
}

/** Reads the session per request, so it streams inside Suspense. */
async function SignedInShell({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  const { user } = session;
  const student = buildStudent({
    name: user.name,
    email: user.email,
    collegeId: user.collegeId,
    studentType: user.studentType as StudentType,
    programId: user.programId,
    startTerm: user.startTerm,
    international: user.international,
  });

  return <AppShell student={student}>{children}</AppShell>;
}
