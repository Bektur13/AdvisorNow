import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getCurrentStudent } from "@/lib/current-student";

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
  const current = await getCurrentStudent();
  if (!current) redirect("/sign-in");

  return <AppShell student={current.student}>{children}</AppShell>;
}
