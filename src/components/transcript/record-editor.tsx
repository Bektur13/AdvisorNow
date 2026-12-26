"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { GRADE_OPTIONS, isFailing, termCredits } from "@/lib/academics";
import type { Course, Term } from "@/lib/types";
import { cn } from "@/lib/utils";

/** A course row being edited; `key` keeps React rows stable while codes change. */
export type EditCourse = Course & { key: string };
export type EditTerm = Omit<Term, "courses"> & { courses: EditCourse[] };

const IN_PROGRESS = "in-progress";

let nextKey = 0;
export const newKey = () => `row-${nextKey++}`;

export function toEditTerms(terms: Term[]): EditTerm[] {
  return terms.map((t) => ({ ...t, courses: t.courses.map((c) => ({ ...c, key: newKey() })) }));
}

export function fromEditTerms(terms: EditTerm[]): Term[] {
  return terms.map((t) => ({
    ...t,
    // A quarter with an ungraded course is in progress.
    state: t.courses.some((c) => !c.grade) ? "current" : "completed",
    courses: t.courses.map((c) => ({ code: c.code, title: c.title, credits: c.credits, grade: c.grade, online: c.online })),
  }));
}

/** Editable table of the courses read from a transcript, one card per quarter. */
export function RecordEditor({ terms, onChange }: { terms: EditTerm[]; onChange: (terms: EditTerm[]) => void }) {
  const update = (ti: number, key: string, patch: Partial<EditCourse>) =>
    onChange(terms.map((t, i) => (i !== ti ? t : { ...t, courses: t.courses.map((c) => (c.key === key ? { ...c, ...patch } : c)) })));
  const remove = (ti: number, key: string) =>
    onChange(terms.map((t, i) => (i !== ti ? t : { ...t, courses: t.courses.filter((c) => c.key !== key) })));
  const add = (ti: number) =>
    onChange(terms.map((t, i) => (i !== ti ? t : { ...t, courses: [...t.courses, { key: newKey(), code: "", title: "", credits: 5 }] })));

  return (
    <div className="space-y-4">
      {terms.map((t, ti) => {
        const inProgress = t.courses.some((c) => !c.grade);
        return (
          <Card key={t.term} className="gap-0 py-0">
            <CardHeader className="flex flex-row items-center justify-between border-b px-4 py-3 [.border-b]:pb-3">
              <CardTitle className="text-base">{t.term}</CardTitle>
              <span className="text-xs text-muted-foreground">
                {inProgress ? "In progress · " : ""}
                {termCredits(t)} credits
              </span>
            </CardHeader>
            <CardContent className="px-0">
              <div className="hidden grid-cols-[6.5rem_minmax(0,1fr)_4rem_7.5rem_4rem_2rem] gap-2 border-b px-4 py-2 text-xs font-medium text-muted-foreground sm:grid">
                <span>Code</span>
                <span>Title</span>
                <span>Credits</span>
                <span>Grade</span>
                <span title="Online classes matter for F-1 rules">Online</span>
                <span className="sr-only">Remove</span>
              </div>
              <ul className="divide-y">
                {t.courses.map((c) => (
                  <li
                    key={c.key}
                    className={cn(
                      "grid grid-cols-[6.5rem_minmax(0,1fr)_4rem_7.5rem_4rem_2rem] items-center gap-2 px-4 py-2",
                      isFailing(c.grade) && "bg-red-50/70 dark:bg-red-500/10",
                    )}
                  >
                    <Input
                      aria-label="Course code"
                      value={c.code}
                      onChange={(e) => update(ti, c.key, { code: e.target.value.toUpperCase() })}
                      className="h-8 font-mono text-xs"
                      placeholder="ENGL& 101"
                    />
                    <Input
                      aria-label="Course title"
                      value={c.title}
                      onChange={(e) => update(ti, c.key, { title: e.target.value })}
                      className="h-8 text-sm"
                      placeholder="Course title"
                    />
                    <Input
                      aria-label="Credits"
                      type="number"
                      min={0.5}
                      max={15}
                      step={0.5}
                      value={Number.isFinite(c.credits) ? c.credits : ""}
                      onChange={(e) => update(ti, c.key, { credits: e.target.valueAsNumber })}
                      className="h-8 text-sm tabular-nums"
                    />
                    <Select
                      value={c.grade ?? IN_PROGRESS}
                      onValueChange={(v) => update(ti, c.key, { grade: v === IN_PROGRESS ? undefined : v })}
                    >
                      <SelectTrigger aria-label="Grade" size="sm" className="h-8 w-full text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={IN_PROGRESS}>In progress</SelectItem>
                        {GRADE_OPTIONS.map((g) => (
                          <SelectItem key={g.grade} value={g.grade}>
                            {g.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Switch
                      aria-label="Online class"
                      checked={!!c.online}
                      onCheckedChange={(v) => update(ti, c.key, { online: v || undefined })}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 text-muted-foreground hover:text-destructive"
                      aria-label={`Remove ${c.code || "course"}`}
                      onClick={() => remove(ti, c.key)}
                    >
                      <Trash2 />
                    </Button>
                  </li>
                ))}
              </ul>
              <div className="px-4 py-2">
                <Button type="button" variant="ghost" size="sm" className="text-muted-foreground" onClick={() => add(ti)}>
                  <Plus />
                  Add a course
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
