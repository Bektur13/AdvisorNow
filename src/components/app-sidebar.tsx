"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookMarked, CalendarDays, LayoutDashboard, Route } from "lucide-react";
import { Logo } from "@/components/logo";
import { Progress } from "@/components/ui/progress";
import { gpa } from "@/lib/academics";
import { graduationSummary } from "@/lib/graduation";
import { useStudent } from "@/components/student-context";
import { cn } from "@/lib/utils";

/** Each page is a "line" on the map, with its own colour. */
export const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, line: "dashboard", color: "bg-cyan" },
  { href: "/calendar", label: "Academic Calendar", icon: CalendarDays, line: "calendar", color: "bg-gold" },
  { href: "/plan", label: "My Plan", icon: Route, line: "plan", color: "bg-green" },
  { href: "/policies", label: "Policies", icon: BookMarked, line: "policies", color: "bg-sky" },
] as const;

export function AppSidebar() {
  const pathname = usePathname();
  const { college, program, terms } = useStudent();
  const grad = graduationSummary(terms, program.totalCredits);
  const cumulative = gpa(terms);

  return (
    <aside className="flex h-full flex-col gap-7 border-r bg-sidebar px-3 py-5 text-sidebar-foreground">
      <div className="space-y-0.5 px-2">
        <Logo inverted />
        <p className="pl-10 text-sm text-sidebar-muted">{college.name}</p>
      </div>

      <nav className="flex flex-col gap-1" aria-label="Main">
        {NAV.map(({ href, label, icon: Icon, color }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-2.5 py-2 text-[0.9375rem] transition-colors duration-200",
                active
                  ? "bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                  : "text-sidebar-muted hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
              )}
            >
              <Icon className="size-[1.125rem] shrink-0" />
              <span className="flex-1">{label}</span>
              <span
                aria-hidden
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300 ease-out",
                  color,
                  active ? "w-6" : "w-2.5 opacity-70 group-hover:w-4 group-hover:opacity-100",
                )}
              />
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3 rounded-xl border border-sidebar-border bg-sidebar-accent p-4">
        <div>
          <p className="text-sm font-semibold leading-snug">{program.name}</p>
          <p className="text-xs text-sidebar-muted">Catalog {program.catalogYear}</p>
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-sidebar-muted">Credits</span>
            <span className="font-medium tabular-nums">
              {grad.total ? `${grad.earned} / ${grad.total}` : `${grad.earned} earned`}
            </span>
          </div>
          {grad.percent !== null && (
            <Progress value={grad.percent} aria-label="Degree progress" className="bg-white/12 [&>[data-slot=progress-indicator]]:bg-cyan" />
          )}
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-sidebar-muted">GPA</span>
          <span className="font-medium tabular-nums">{cumulative?.toFixed(2) ?? "N/A"}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-sidebar-muted">Graduation</span>
          <span className="font-medium">
            {terms.length === 0 ? "No plan yet" : grad.onTrack === null ? "Not checked yet" : (grad.expectedTerm ?? "Not on track")}
          </span>
        </div>
      </div>
    </aside>
  );
}
