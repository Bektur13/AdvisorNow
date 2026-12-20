"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, FileUp, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { DEGREES, START_TERMS } from "@/lib/mock-data";
import { isCollegeEmail, saveProfile } from "@/lib/profile";
import type { StudentType } from "@/lib/types";
import { cn } from "@/lib/utils";

const STUDENT_TYPES: { value: StudentType; title: string; text: string; icon: typeof BookOpen }[] = [
  { value: "current", title: "Current student", text: "I'm already taking classes", icon: BookOpen },
  { value: "upcoming", title: "Upcoming student", text: "I'm admitted or about to start", icon: Sparkles },
];

const LEVELS = ["Associate", "Bachelor's", "Master's"] as const;

export function OnboardingForm() {
  const router = useRouter();
  const [studentType, setStudentType] = useState<StudentType>("current");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [noCollegeEmail, setNoCollegeEmail] = useState(false);
  const [degreeId, setDegreeId] = useState("");
  const [startTerm, setStartTerm] = useState("");
  const [international, setInternational] = useState(false);
  const [i20File, setI20File] = useState<File | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const emailError = !email.trim()
    ? "Enter your email"
    : !noCollegeEmail && !isCollegeEmail(email)
      ? "Use your college email (ending in .edu)"
      : null;
  const errors = {
    name: name.trim() ? null : "Enter your name",
    email: emailError,
    degree: degreeId ? null : "Choose your degree",
    startTerm: startTerm ? null : "Choose your start term",
  };
  const valid = Object.values(errors).every((e) => e === null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    if (!valid) return;
    saveProfile({
      name: name.trim(),
      email: email.trim(),
      studentType,
      degreeId,
      startTerm,
      international,
    });
    router.push("/dashboard");
  }

  const show = (msg: string | null) =>
    submitted && msg ? <p className="text-xs text-destructive">{msg}</p> : null;

  return (
    <Card className="w-full max-w-lg">
      <CardHeader>
        <CardTitle className="text-xl">Get started</CardTitle>
        <CardDescription>Tell us where you are, and we&apos;ll build your plan.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <RadioGroup
            value={studentType}
            onValueChange={(v) => setStudentType(v as StudentType)}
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
              <Label htmlFor="email">{noCollegeEmail ? "Personal email" : "College email"}</Label>
              <Input
                id="email"
                type="email"
                placeholder={noCollegeEmail ? "you@gmail.com" : "you@college.edu"}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
              {show(errors.email)}
            </div>
          </div>
          <Label className="flex items-center gap-2 font-normal text-muted-foreground">
            <Checkbox checked={noCollegeEmail} onCheckedChange={(v) => setNoCollegeEmail(v === true)} />
            I haven&apos;t received my college email yet
          </Label>

          <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
            <div className="space-y-2">
              <Label>Degree</Label>
              <Select value={degreeId} onValueChange={setDegreeId}>
                <SelectTrigger className="w-full" aria-label="Degree">
                  <SelectValue placeholder="Choose your degree" />
                </SelectTrigger>
                <SelectContent>
                  {LEVELS.map((level) => (
                    <SelectGroup key={level}>
                      <SelectLabel>{level}</SelectLabel>
                      {DEGREES.filter((d) => d.level === level).map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
              {show(errors.degree)}
            </div>
            <div className="space-y-2">
              <Label>{studentType === "current" ? "Started in" : "Starting in"}</Label>
              <Select value={startTerm} onValueChange={setStartTerm}>
                <SelectTrigger className="w-full sm:w-36" aria-label="Start term">
                  <SelectValue placeholder="Term" />
                </SelectTrigger>
                <SelectContent>
                  {START_TERMS.map((t) => (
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
                    We read your SEVIS ID, program dates and degree from it. PDF or image.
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

          <Button type="submit" size="lg" className="w-full">
            Continue to my dashboard
            <ArrowRight />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
