"use client";

import { useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  CalendarClock,
  CircleAlert,
  CircleCheck,
  CircleX,
  ExternalLink,
  GraduationCap,
  Info,
  MessageCircle,
  Plane,
  Search,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useStudent } from "@/components/student-context";
import { askAdvisor } from "@/lib/ask-advisor";
import { POLICY_CATEGORY_LABELS, type PolicyCategory, type PolicyTopic } from "@/lib/college-types";
import { f1Overview, iso, type F1Card, type Tone } from "@/lib/f1-status";
import { cn } from "@/lib/utils";

const TONES: Record<Tone, { icon: typeof Info; ring: string; text: string }> = {
  good: { icon: CircleCheck, ring: "border-emerald-200 dark:border-emerald-500/30", text: "text-emerald-700 dark:text-emerald-400" },
  warning: { icon: CircleAlert, ring: "border-amber-200 dark:border-amber-500/30", text: "text-amber-800 dark:text-amber-400" },
  bad: { icon: CircleX, ring: "border-red-200 dark:border-red-500/30", text: "text-red-700 dark:text-red-400" },
  info: { icon: Info, ring: "", text: "text-sky-700 dark:text-sky-400" },
};

const AUDIENCE_LABEL: Record<PolicyTopic["audience"], string> = {
  all: "Everyone",
  international: "F-1 students",
  domestic: "Residents",
};

const CATEGORY_ORDER: PolicyCategory[] = ["status", "work", "money", "academics", "enrollment"];

export function PoliciesView() {
  const student = useStudent();
  const { policies, profile, college } = student;
  const international = profile.international;
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<PolicyCategory | "all">("all");

  const mine = policies.filter((p) => p.audience === "all" || p.audience === (international ? "international" : "domestic"));
  const filter = (list: PolicyTopic[]) => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return list.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      const text = [p.title, p.summary, ...p.points, ...(p.steps ?? []), ...(p.keywords ?? [])].join(" ").toLowerCase();
      return words.every((w) => text.includes(w));
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6 lg:p-8">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Policies</h1>
          <Badge variant="secondary">{international ? "F-1 international student" : "Resident / domestic student"}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {college.name} rules that apply to you, in plain words, with the official source for each.
        </p>
      </header>

      {international && <F1Section />}

      <Tabs defaultValue="mine" className="gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="mine">For you ({mine.length})</TabsTrigger>
            <TabsTrigger value="all">All policies ({policies.length})</TabsTrigger>
          </TabsList>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search: OPT, refund, GPA…"
              className="pl-8"
              aria-label="Search policies"
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by topic">
          {(["all", ...CATEGORY_ORDER] as const).map((c) => (
            <Button
              key={c}
              size="sm"
              variant={category === c ? "default" : "outline"}
              className="h-7 rounded-full px-3 text-xs"
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
            >
              {c === "all" ? "All topics" : POLICY_CATEGORY_LABELS[c]}
            </Button>
          ))}
        </div>
        <TabsContent value="mine">
          <PolicyList topics={filter(mine)} />
        </TabsContent>
        <TabsContent value="all">
          <PolicyList topics={filter(policies)} />
        </TabsContent>
      </Tabs>

      <p className="text-xs text-muted-foreground">
        Policies change. Confirm with {international ? "International Education" : "Enrollment Services or Financial Aid"} before
        you act on anything here. This is guidance, not legal advice.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------

function F1Section() {
  const { college, program, terms, immigration, calendar } = useStudent();
  const overview = useMemo(
    () => (immigration ? f1Overview({ college, programCategory: program.category, totalCredits: program.totalCredits, terms, immigration, calendar }, new Date()) : null),
    [college, program.category, program.totalCredits, terms, immigration, calendar],
  );
  if (!overview) return null;
  const today = iso(new Date());

  return (
    <section className="space-y-4" aria-label="Your F-1 status">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold tracking-tight">Your F-1 status</h2>
        <span className="text-xs text-muted-foreground">From your record, plan and I-20</span>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <StatusCard icon={GraduationCap} label="This quarter" card={overview.enrollment} ask="Does my schedule this quarter keep my F-1 status?" />
        <StatusCard icon={BriefcaseBusiness} label="CPT: internships while you study" card={overview.cpt} ask="Can I do CPT, and what are my options for working while I study?" />
        <StatusCard icon={Plane} label="OPT: work after you finish" card={overview.opt} ask="Walk me through applying for OPT with my dates." />
      </div>

      <Card className="gap-3">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarClock className="size-4" />
            Your key dates
          </CardTitle>
          <CardDescription>What comes next for your status, OPT and documents.</CardDescription>
        </CardHeader>
        <CardContent>
          <ol className="relative space-y-4 border-l pl-5">
            {overview.timeline.map((t) => {
              const past = t.date < today;
              return (
                <li key={t.title + t.date} className={cn("relative", past && "opacity-55")}>
                  <span
                    className={cn(
                      "absolute top-1.5 -left-[25px] size-2.5 rounded-full ring-4 ring-card",
                      t.tone === "bad" ? "bg-red-500" : t.tone === "warning" ? "bg-amber-500" : "bg-sky-500",
                    )}
                  />
                  <div className="flex flex-wrap items-baseline gap-x-3">
                    <span className="w-28 shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
                      {formatIso(t.date)}
                      {past ? " · past" : ""}
                    </span>
                    <span className="text-sm font-medium">{t.title}</span>
                  </div>
                  <p className="text-sm text-muted-foreground sm:pl-31">{t.detail}</p>
                </li>
              );
            })}
          </ol>
        </CardContent>
      </Card>
    </section>
  );
}

function StatusCard({ icon: Icon, label, card, ask }: { icon: typeof Info; label: string; card: F1Card; ask: string }) {
  const tone = TONES[card.tone];
  const ToneIcon = tone.icon;
  return (
    <Card className={cn("gap-3", tone.ring)}>
      <CardHeader>
        <CardDescription className="flex items-center gap-1.5">
          <Icon className="size-4" />
          {label}
        </CardDescription>
        <CardTitle className={cn("flex items-start gap-1.5 text-base leading-snug", tone.text)}>
          <ToneIcon className="mt-0.5 size-4 shrink-0" />
          {card.headline}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        <ul className="list-disc space-y-1 pl-4 text-sm text-muted-foreground">
          {card.details.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
        <Button variant="outline" size="sm" className="mt-auto self-start" onClick={() => askAdvisor(ask)}>
          <MessageCircle />
          Ask the advisor
        </Button>
      </CardContent>
    </Card>
  );
}

function PolicyList({ topics }: { topics: PolicyTopic[] }) {
  if (topics.length === 0) {
    return (
      <Card className="items-center py-10 text-center">
        <CardContent className="space-y-1">
          <p className="font-medium">No policies match</p>
          <p className="text-sm text-muted-foreground">Try another word, or ask the AI advisor in the chat.</p>
        </CardContent>
      </Card>
    );
  }
  const groups = CATEGORY_ORDER.map((c) => ({ category: c, items: topics.filter((t) => t.category === c) })).filter((g) => g.items.length);
  return (
    <div className="space-y-6">
      {groups.map((g) => (
        <section key={g.category} className="space-y-2">
          <h3 className="text-sm font-medium text-muted-foreground">{POLICY_CATEGORY_LABELS[g.category]}</h3>
          <Card className="py-0">
            <Accordion type="multiple" className="px-4">
              {g.items.map((p) => (
                <PolicyItem key={p.id} topic={p} />
              ))}
            </Accordion>
          </Card>
        </section>
      ))}
    </div>
  );
}

function PolicyItem({ topic }: { topic: PolicyTopic }) {
  return (
    <AccordionItem value={topic.id}>
      <AccordionTrigger className="py-4 hover:no-underline">
        <div className="space-y-1 pr-2 text-left">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{topic.title}</span>
            <Badge variant="outline" className="h-5 px-1.5 text-[11px] font-normal">
              {AUDIENCE_LABEL[topic.audience]}
            </Badge>
          </div>
          <p className="text-sm font-normal text-muted-foreground">{topic.summary}</p>
        </div>
      </AccordionTrigger>
      <AccordionContent className="space-y-4 pb-5">
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          {topic.points.map((pt) => (
            <li key={pt}>{pt}</li>
          ))}
        </ul>
        {topic.steps && (
          <div className="rounded-lg border bg-muted/30 p-3">
            <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">How to do it</p>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm">
              {topic.steps.map((st) => (
                <li key={st}>{st}</li>
              ))}
            </ol>
          </div>
        )}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Sources (checked {formatIso(topic.checked)}):</p>
            <ul className="space-y-0.5">
              {topic.sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                    {s.label}
                    <ExternalLink className="size-3" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <Button variant="outline" size="sm" onClick={() => askAdvisor(topic.askExample)}>
            <MessageCircle />
            Ask: “{topic.askExample}”
          </Button>
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}

function formatIso(isoDate: string) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
