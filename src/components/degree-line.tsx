"use client";

import { useEffect, useRef } from "react";
import type { Term, TermStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

type Station = { term: string; state: Term["state"]; status: TermStatus };

/** "Fall 2025" -> "Fall 25". */
function short(term: string) {
  const [name, year] = term.split(" ");
  return year ? `${name} ${year.slice(2)}` : term;
}

/**
 * The student's degree drawn as a metro line: finished quarters are filled
 * stations, the current one pulses, planned ones are hollow on a dashed line,
 * and graduation is the terminus. Uses the page's line colour.
 */
export function DegreeLine({
  terms,
  expectedTerm,
  className,
}: {
  terms: Station[];
  expectedTerm: string | null;
  className?: string;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const here = useRef<HTMLLIElement>(null);

  // On narrow screens the line scrolls sideways: start with "You are here" in view.
  useEffect(() => {
    const box = scroller.current;
    const station = here.current;
    if (box && station && box.scrollWidth > box.clientWidth) {
      box.scrollLeft = station.offsetLeft - box.clientWidth / 2;
    }
  }, []);

  if (terms.length === 0) return null;
  const points = terms.length + 1; // plus the terminus
  const pos = (i: number) => (i / (points - 1)) * 100;
  const currentIndex = terms.findIndex((t) => t.state === "current");
  const lastDone = currentIndex >= 0 ? currentIndex : terms.findLastIndex((t) => t.state === "completed");
  const solidEnd = lastDone >= 0 ? pos(lastDone) : 0;

  return (
    <div ref={scroller} className={cn("overflow-x-auto pb-1", className)}>
      <div className="relative mx-auto px-12 pt-4" style={{ minWidth: `${points * 4.25 + 6}rem` }}>
        <div className="relative h-24">
          {/* Track: solid up to where the student is, dashed for what's planned. */}
          <div
            aria-hidden
            className="absolute top-4 h-2 -translate-y-1/2 rounded-full opacity-60"
            style={{
              left: `${solidEnd}%`,
              right: 0,
              backgroundImage: "repeating-linear-gradient(90deg, var(--line) 0 10px, transparent 10px 18px)",
            }}
          />
          {solidEnd > 0 && (
            <div
              aria-hidden
              className="animate-line-draw absolute top-4 left-0 h-2 -translate-y-1/2 rounded-full bg-line"
              style={{ width: `${solidEnd}%` }}
            />
          )}

          <ol className="contents">
            {terms.map((t, i) => {
              const current = i === currentIndex;
              const failed = t.status === "bad" && t.state === "completed";
              return (
                <li
                  key={t.term}
                  ref={current ? here : undefined}
                  className="absolute top-0 flex w-20 -translate-x-1/2 flex-col items-center text-center"
                  style={{ left: `${pos(i)}%` }}
                  aria-label={`${t.term}: ${current ? "this quarter" : t.state}, ${t.status}`}
                >
                  <span className="flex h-8 items-center">
                    <span
                      className={cn(
                        "animate-station-in block rounded-full",
                        current
                          ? "animate-station-pulse size-7 border-[6px] border-primary bg-background"
                          : t.state === "completed"
                            ? cn("size-4.5 ring-4 ring-background", failed ? "bg-bad-mark" : t.status === "warning" ? "bg-warning-mark" : "bg-line")
                            : "size-4.5 border-4 border-line bg-background",
                      )}
                      style={{ animationDelay: `${120 + i * 70}ms` }}
                    />
                  </span>
                  <span className={cn("mt-1.5 text-sm whitespace-nowrap", current ? "font-semibold" : "text-muted-foreground")}>
                    {short(t.term)}
                  </span>
                  {current && <span className="text-xs font-semibold text-primary">You are here</span>}
                  {failed && <span className="text-xs font-semibold text-bad">Retake</span>}
                </li>
              );
            })}
            <li
              className="absolute top-0 flex w-28 -translate-x-1/2 flex-col items-center text-center"
              style={{ left: "100%" }}
              aria-label={expectedTerm ? `Graduation, ${expectedTerm}` : "Graduation"}
            >
              <span className="flex h-8 items-center">
                <span
                  className="animate-station-in block size-8 rounded-full border-[7px] border-foreground bg-background"
                  style={{ animationDelay: `${120 + terms.length * 70}ms` }}
                />
              </span>
              <span className="mt-1.5 text-sm font-semibold whitespace-nowrap">Graduate</span>
              {expectedTerm && <span className="text-xs text-muted-foreground">{expectedTerm}</span>}
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
