"use client";

import { useState } from "react";
import { ExternalLink, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStudent } from "@/components/student-context";
import { daysUntil, formatDate, parseDate } from "@/lib/academics";
import type { CalendarEvent, CalendarEventType } from "@/lib/college-types";
import { cn } from "@/lib/utils";

type PersonalType = "immigration";
type Event = Omit<CalendarEvent, "type" | "source"> & {
  type: CalendarEventType | PersonalType;
  source?: CalendarEvent["source"];
};

const TYPE_STYLES: Record<Event["type"], { label: string; dot: string }> = {
  term_start: { label: "Quarter starts", dot: "bg-green" },
  term_end: { label: "Quarter ends", dot: "bg-[var(--bc-silver)]" },
  finals: { label: "Finals", dot: "bg-sky" },
  holiday: { label: "Holiday", dot: "bg-warning-mark" },
  campus: { label: "Campus", dot: "bg-cyan" },
  deadline: { label: "Deadline", dot: "bg-bad-mark" },
  immigration: { label: "Your visa dates", dot: "bg-rose-500" },
};

function addDays(iso: string, days: number) {
  const d = parseDate(iso);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function CalendarPage() {
  const { college, calendar, immigration, missingData } = useStudent();
  const [showPast, setShowPast] = useState(false);
  const today = new Date();

  const events: Event[] = [...calendar];
  if (immigration) {
    events.push(
      { date: immigration.passportExpiry, title: "Your passport expires", type: "immigration" },
      { date: addDays(immigration.i20EndDate, -90), title: "OPT application window opens (90 days before I-20 end)", type: "immigration" },
      { date: immigration.i20EndDate, title: "Your I-20 program end date", type: "immigration" },
    );
  }
  events.sort((a, b) => a.date.localeCompare(b.date));

  const visible = showPast ? events : events.filter((e) => daysUntil(e.endDate ?? e.date, today) >= 0);
  const byMonth = new Map<string, Event[]>();
  for (const e of visible) {
    const month = parseDate(e.date).toLocaleDateString("en-US", { month: "long", year: "numeric" });
    byMonth.set(month, [...(byMonth.get(month) ?? []), e]);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-6 py-8 lg:px-10 lg:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-[1.875rem] leading-tight font-semibold tracking-tight">Academic Calendar</h1>
          <p className="text-sm text-muted-foreground">
            {college.name} 2026-27, plus your own visa dates
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setShowPast((v) => !v)}>
          {showPast ? "Hide past dates" : "Show past dates"}
        </Button>
      </header>

      {missingData && (
        <div className="flex gap-3 rounded-lg border bg-muted/60 p-4">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold">{missingData.title}</p>
            <p className="text-muted-foreground">
              {missingData.detail}{" "}
              <a href={missingData.url} target="_blank" rel="noreferrer" className="font-medium text-primary underline underline-offset-4">
                Open the enrollment calendar
              </a>
            </p>
          </div>
        </div>
      )}

      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground" aria-label="Legend">
        {Object.entries(TYPE_STYLES)
          .filter(([type]) => type !== "deadline" && (type !== "immigration" || immigration))
          .map(([type, s]) => (
            <li key={type} className="flex items-center gap-1.5">
              <span className={cn("size-2 rounded-full", s.dot)} />
              {s.label}
            </li>
          ))}
      </ul>

      <div className="space-y-6">
        {[...byMonth.entries()].map(([month, list]) => (
          <section key={month} className="space-y-2">
            <h2 className="text-sm font-semibold text-muted-foreground">{month}</h2>
            <ul className="divide-y rounded-xl border bg-background">
              {list.map((e) => {
                const days = daysUntil(e.date, today);
                return (
                  <li key={`${e.date}-${e.title}`} className={cn("flex items-start gap-4 p-3", days < 0 && "opacity-60")}>
                    <div className="w-14 shrink-0 rounded-lg bg-line-soft py-1 text-center text-line-ink">
                      <p className="text-xs font-semibold uppercase opacity-80">
                        {parseDate(e.date).toLocaleDateString("en-US", { weekday: "short" })}
                      </p>
                      <p className="text-lg font-bold tabular-nums leading-tight">{parseDate(e.date).getDate()}</p>
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="flex items-center gap-2 text-sm font-medium">
                        <span className={cn("size-2 shrink-0 rounded-full", TYPE_STYLES[e.type].dot)} />
                        {e.title}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {e.endDate && e.endDate !== e.date
                          ? `${formatDate(e.date, { year: undefined })} to ${formatDate(e.endDate, { year: undefined })}`
                          : formatDate(e.date)}
                        {days === 0 ? " · today" : days === 1 ? " · tomorrow" : days > 0 && days <= 60 ? ` · in ${days} days` : ""}
                      </p>
                    </div>
                    {e.source && (
                      <a
                        href={e.source.url}
                        target="_blank"
                        rel="noreferrer"
                        title={`Source: ${e.source.label}`}
                        aria-label={`Source: ${e.source.label}`}
                        className="shrink-0 p-1 text-muted-foreground hover:text-foreground"
                      >
                        <ExternalLink className="size-3.5" />
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
