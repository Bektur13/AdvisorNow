"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, FileUp, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ProgramPicker, type ProgramOption } from "@/components/program-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { authClient } from "@/lib/auth-client";
import type { StudentType } from "@/lib/types";
import { cn } from "@/lib/utils";

const STUDENT_TYPES: { value: StudentType; title: string; text: string; icon: typeof BookOpen }[] = [
  { value: "current", title: "Current student", text: "I'm already taking classes", icon: BookOpen },
  { value: "upcoming", title: "Upcoming student", text: "I'm admitted or about to start", icon: Sparkles },
];

export type StartTermLists = { current: string[]; upcoming: string[] };

type Props = {
  college: { id: string; name: string; emailDomain: string };
  programs: ProgramOption[];
  /** Null while the date-based lists are loading. */
  startTerms: StartTermLists | null;
};

export function SignUpForm({ college, programs, startTerms: termLists }: Props) {
  const router = useRouter();
  const [studentType, setStudentType] = useState<StudentType>("current");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [collegeEmailPending, setCollegeEmailPending] = useState(false);
  const [programId, setProgramId] = useState(programs.length === 1 ? programs[0].id : "");
  const [startTerm, setStartTerm] = useState("");
  const [international, setInternational] = useState(false);
  const [i20File, setI20File] = useState<File | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const startTerms = termLists?.[studentType] ?? [];
  const selectedProgram = programs.find((p) => p.id === programId);
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  const isCollegeEmail = domain === college.emailDomain || domain.endsWith(`.${college.emailDomain}`);
  const errors = {
    name: name.trim() ? null : "Enter your name",
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ? "Enter a valid email"
      : !collegeEmailPending && !isCollegeEmail
        ? `Use your college email (@${college.emailDomain})`
        : null,
    password: password.length >= 8 ? null : "At least 8 characters",
    program: programId ? null : "Choose your program",
    startTerm: startTerm ? null : "Choose your start term",
  };
  const valid = Object.values(errors).every((e) => e === null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setServerError(null);
    if (!valid) return;
    setPending(true);
    const { error } = await authClient.signUp.email({
      name: name.trim(),
      email: email.trim(),
      password,
      collegeId: college.id,
      studentType,
      programId,
      startTerm,
      international,
      collegeEmailPending,
    });
    if (error) {
      setServerError(error.message ?? "Couldn't create your account. Try again.");
      setPending(false);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  const show = (msg: string | null) =>
    submitted && msg ? <p className="text-xs text-destructive">{msg}</p> : null;

  return (
    <Card className="w-full max-w-lg">
      <CardHeader>
        <CardTitle className="text-xl">Create your account</CardTitle>
        <CardDescription>{college.name} · Tell us where you are, and we&apos;ll build your plan.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <RadioGroup
            value={studentType}
            onValueChange={(v) => {
              setStudentType(v as StudentType);
              // Past and upcoming terms are different lists, so the old pick no longer applies.
              setStartTerm("");
            }}
            className="grid grid-cols-2 gap-3"
            aria-label="Student type"
          >
            {STUDENT_TYPES.map(({ value, title, text, icon: Icon }) => (
              <Label
                key={value}
                htmlFor={`type-${value}`}
                className={cn(
                  "flex cursor-pointer flex-col items-start gap-2 rounded-lg border p-4 font-normal transition-colors hover:bg-muted/50",
                  studentType === value && "border-primary bg-muted/50 ring-1 ring-primary",
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <Icon className="size-5 text-primary" />
                  <RadioGroupItem id={`type-${value}`} value={value} />
                </div>
                <span className="font-medium">{title}</span>
                <span className="text-xs text-muted-foreground">{text}</span>
              </Label>
            ))}
          </RadioGroup>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              {show(errors.name)}
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">{collegeEmailPending ? "Personal email" : "College email"}</Label>
              <Input
                id="email"
                type="email"
                placeholder={collegeEmailPending ? "you@gmail.com" : `you@${college.emailDomain}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
              {show(errors.email)}
            </div>
          </div>
          <Label className="flex items-center gap-2 font-normal text-muted-foreground">
            <Checkbox
              checked={collegeEmailPending}
              onCheckedChange={(v) => setCollegeEmailPending(v === true)}
            />
            I haven&apos;t received my college email yet
          </Label>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
            {show(errors.password)}
          </div>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
            <div className="space-y-2">
              <Label>Program</Label>
              <ProgramPicker programs={programs} value={programId} onChange={setProgramId} />
              {selectedProgram && !selectedProgram.detailed && (
                <p className="text-xs text-muted-foreground">
                  Detailed requirements for this program aren&apos;t loaded yet. You can still sign up
                  and track credits, GPA and quarter status.
                </p>
              )}
              {show(errors.program)}
            </div>
            <div className="space-y-2">
              <Label>{studentType === "current" ? "Started in" : "Starting in"}</Label>
              <Select value={startTerm} onValueChange={setStartTerm} disabled={!termLists}>
                <SelectTrigger className="w-full sm:w-36" aria-label="Start term">
                  <SelectValue placeholder="Term" />
                </SelectTrigger>
                <SelectContent>
                  {startTerms.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {show(errors.startTerm)}
            </div>
          </div>

          <div className="space-y-4 rounded-lg border p-4">
            <Label className="flex items-center justify-between gap-4 font-normal">
              <span className="space-y-1">
                <span className="block font-medium">I&apos;m an international student</span>
                <span className="block text-xs text-muted-foreground">
                  We&apos;ll track full-time rules, I-20 and passport dates, CPT and OPT.
                </span>
              </span>
              <Switch checked={international} onCheckedChange={setInternational} />
            </Label>
            {international && (
              <label
                htmlFor="i20"
                className="flex cursor-pointer items-center gap-3 rounded-md border border-dashed p-4 text-sm transition-colors hover:bg-muted/50"
              >
                <FileUp className="size-5 shrink-0 text-muted-foreground" />
                <span className="min-w-0">
                  <span className="block truncate font-medium">
                    {i20File ? i20File.name : "Upload your I-20 (optional)"}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    We&apos;ll read your SEVIS ID and program dates from it. Coming soon.
                  </span>
                </span>
                <input
                  id="i20"
                  type="file"
                  accept=".pdf,image/*"
                  className="sr-only"
                  onChange={(e) => setI20File(e.target.files?.[0] ?? null)}
                />
              </label>
            )}
          </div>

          {serverError && (
            <p role="alert" className="text-sm text-destructive">
              {serverError}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? "Creating your account…" : "Create account"}
            {!pending && <ArrowRight />}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href="/sign-in" className="font-medium text-foreground underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
