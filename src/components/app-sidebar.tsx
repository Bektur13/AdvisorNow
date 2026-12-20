"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookMarked, CalendarDays, LayoutDashboard, Route } from "lucide-react";
import { Logo } from "@/components/logo";
import { Progress } from "@/components/ui/progress";
import { gpa } from "@/lib/academics";
import { graduationSummary } from "@/lib/graduation";
import type { Student } from "@/lib/use-student";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/calendar", label: "Academic Calendar", icon: CalendarDays },
  { href: "/plan", label: "My Plan", icon: Route },
  { href: "/policies", label: "Policies", icon: BookMarked },
] as const;

export function AppSidebar({ student }: { student: Student }) {
  const pathname = usePathname();
  const grad = graduationSummary(student.semesters, student.degree.totalCredits);
  const cumulative = gpa(student.semesters);

  return (
    <aside className="flex h-full flex-col gap-6 border-r bg-sidebar p-4 text-sidebar-foreground">
      <Logo className="px-2 pt-1" />

      <nav className="flex flex-col gap-1" aria-label="Main">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
              )}
            >
              <Icon className="size-4" />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3 rounded-lg border bg-background p-4">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Degree status
        </p>
        <div>
          <p className="text-sm font-medium leading-tight">{student.degree.name}</p>
          <p className="text-xs text-muted-foreground">{student.degree.level}</p>
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Credits</span>
            <span className="font-medium tabular-nums">
              {grad.earned} / {grad.total}
            </span>
          </div>
          <Progress value={grad.percent} aria-label="Degree progress" />
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">GPA</span>
          <span className="font-medium tabular-nums">{cumulative?.toFixed(2) ?? "N/A"}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Graduation</span>
          <span className="font-medium">{grad.expectedTerm ?? "Not on track"}</span>
        </div>
      </div>
    </aside>
  );
}
