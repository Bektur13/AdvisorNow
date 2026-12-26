import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getCollegeData } from "@/data/colleges";
import { SAMPLE_IMMIGRATION, SAMPLE_TERMS } from "@/data/sample-student";
import type { PlanCourse, PlanDraft, PlanTerm } from "./types";
import { approxTermEnd } from "@/lib/terms";
import { countErrors, validatePlan, type PlanContext } from "./validate";

// Run with: npm test

const { college, programs, prerequisites } = getCollegeData("bellevue-college");
const dta = programs.find((p) => p.id === "bc-aa-dta")!;
const record = SAMPLE_TERMS.filter((t) => t.state !== "planned");

const ctx: PlanContext = {
  college,
  program: dta,
  record,
  international: true,
  immigration: { ...SAMPLE_IMMIGRATION, i20EndDate: "2028-12-31" },
  prerequisites,
};

const course = (code: string, requirement = "elective", extra: Partial<PlanCourse> = {}): PlanCourse => ({
  code,
  title: code,
  credits: 5,
  online: false,
  requirement,
  retake: false,
  ...extra,
});
const term = (name: string, ...courses: PlanCourse[]): PlanTerm => ({ term: name, courses, note: "" });
const plan = (...terms: PlanTerm[]): PlanDraft => ({ summary: "", terms, advisorQuestions: [] });

// The sample student has 70 credits done or in progress after Winter 2027, so a
// valid plan needs 20+ more that finish Natural Sciences and Social Sciences.
const GOOD = plan(
  term("Spring 2027", course("PHYS 122", "natural-sciences"), course("SOC& 101", "social-sciences"), course("MUSC 105", "humanities")),
  term("Fall 2027", course("PHYS 123", "natural-sciences"), course("CS 250"), course("MATH 208")),
);

const messages = (p: PlanDraft, c = ctx) => validatePlan(p, c).filter((i) => i.level === "error").map((i) => i.message);

describe("validatePlan", () => {
  it("accepts a plan that meets every rule", () => {
    assert.deepEqual(messages(GOOD), []);
  });

  it("needs 12 credits a quarter for F-1 students", () => {
    const p = plan(term("Spring 2027", course("PHYS 122", "natural-sciences"), course("SOC& 101", "social-sciences")), GOOD.terms[1]);
    assert.ok(messages(p).some((m) => m.includes("10 credits")));
  });

  it("counts only one online class toward F-1 full-time", () => {
    const p = structuredClone(GOOD);
    p.terms[0].courses[1].online = true;
    p.terms[0].courses[2].online = true;
    assert.ok(messages(p).some((m) => m.includes("2 online classes")));
  });

  it("needs 7 in-person credits a quarter for F-1 students", () => {
    // 16 credits with one online class counts as full-time, but only 6 credits are in person.
    const p = structuredClone(GOOD);
    p.terms[0].courses = [
      course("PHYS 122", "natural-sciences", { credits: 3 }),
      course("SOC& 101", "social-sciences", { credits: 3 }),
      course("MUSC 105", "humanities", { online: true, credits: 10 }),
    ];
    assert.ok(messages(p).some((m) => m.includes("6 in-person credits")));
  });

  it("lets part-time students go under 12 credits with only a warning", () => {
    const p = plan(term("Spring 2027", course("PHYS 122", "natural-sciences"), course("SOC& 101", "social-sciences")), GOOD.terms[1]);
    const issues = validatePlan(p, { ...ctx, international: false, immigration: null });
    assert.ok(!issues.some((i) => i.level === "error" && i.message.includes("credits:")));
    assert.ok(issues.some((i) => i.level === "warning" && i.message.includes("part-time")));
  });

  it("rejects courses already passed or in progress", () => {
    const p = structuredClone(GOOD);
    p.terms[1].courses[2] = course("MATH& 151");
    p.terms[1].courses.push(course("CS 212"));
    const errs = messages(p);
    assert.ok(errs.some((m) => m.includes("MATH& 151 is already passed")));
    assert.ok(errs.some((m) => m.includes("CS 212 is already in progress")));
  });

  it("allows re-planning a class in progress as a retake, with a warning", () => {
    const p = structuredClone(GOOD);
    p.terms[0].courses.push(course("CS 212", "elective", { retake: true }));
    const issues = validatePlan(p, ctx);
    assert.ok(!issues.some((i) => i.level === "error" && i.message.includes("CS 212")));
    assert.ok(issues.some((i) => i.level === "warning" && i.message.includes("CS 212 is planned again")));
  });

  it("counts a backup retake's credits once", () => {
    // 70 done or in progress + 15 new credits = 85. Counting CS 212 twice would wrongly reach 90.
    const p = plan(
      term("Spring 2027", course("PHYS 122", "natural-sciences"), course("SOC& 101", "social-sciences"), course("CS 212", "elective", { retake: true })),
      term("Fall 2027", course("PHYS 123", "natural-sciences")),
    );
    assert.ok(messages(p).some((m) => m.includes("85 of 90 credits")));
  });

  it("puts courses after a class that's being retaken", () => {
    const withCs = (pre: string, next: string) => {
      const p = structuredClone(GOOD);
      p.terms[0].courses.push(course("CS 212", "elective", { retake: true }));
      prerequisites["CS 299"] = ["CS 212"];
      p.terms[pre === "same" ? 0 : 1].courses.push(course(next));
      return messages(p);
    };
    try {
      assert.ok(withCs("same", "CS 299").some((m) => m.includes("CS 299 needs CS 212 in an earlier quarter")));
      assert.ok(!withCs("later", "CS 299").some((m) => m.includes("CS 299 needs")));
    } finally {
      delete prerequisites["CS 299"];
    }
  });

  it("requires failed courses to be retaken", () => {
    // Pretend CS 212 failed in Fall 2026 and isn't being retaken now.
    const noRetake = record.map((t) => (t.state === "current" ? { ...t, courses: t.courses.filter((c) => !c.code.startsWith("CS 212")) } : t));
    const errs = messages(GOOD, { ...ctx, record: noRetake });
    assert.ok(errs.some((m) => m.includes("CS 212 was failed")));
  });

  it("puts prerequisites in an earlier quarter", () => {
    const p = plan(
      term("Spring 2027", course("PHYS 123", "natural-sciences"), course("SOC& 101", "social-sciences"), course("MUSC 105", "humanities")),
      term("Fall 2027", course("PHYS 122", "natural-sciences"), course("CS 250"), course("MATH 208")),
    );
    assert.ok(messages(p).some((m) => m.includes("PHYS 123 needs PHYS 122 in an earlier quarter")));
  });

  it("rejects F-1 plans that skip fall, winter or spring", () => {
    const p = plan(GOOD.terms[0], { ...GOOD.terms[1], term: "Winter 2028" });
    assert.ok(messages(p).some((m) => m.includes("Fall 2027 is skipped")));
  });

  it("allows skipping summer", () => {
    assert.ok(!messages(GOOD).some((m) => m.includes("Summer")));
  });

  it("rejects terms that are already in the record or out of order", () => {
    const errs = messages(plan(term("Winter 2027", course("MUSC 105")), ...GOOD.terms.slice().reverse()));
    assert.ok(errs.some((m) => m.includes("already in your record")));
    assert.ok(errs.some((m) => m.includes("out of order")));
  });

  it("checks the degree requirements and total credits", () => {
    const p = plan(GOOD.terms[0]);
    const errs = messages(p);
    assert.ok(errs.some((m) => m.includes("of 90 credits")));
    assert.ok(countErrors(validatePlan(p, ctx)) > 0);
  });

  it("warns when a course doesn't fit the requirement it's tagged with", () => {
    const p = structuredClone(GOOD);
    p.terms[1].courses[2].requirement = "humanities";
    const warnings = validatePlan(p, ctx).filter((i) => i.level === "warning");
    assert.ok(warnings.some((w) => w.message.includes("MATH 208 isn't on the Humanities list")));
  });

  it("estimates term end dates as the day before the next term starts", () => {
    assert.equal(approxTermEnd(college, "Fall 2027")?.toDateString(), new Date(2027, 11, 31).toDateString());
    assert.equal(approxTermEnd(college, "Winter 2028")?.toDateString(), new Date(2028, 2, 31).toDateString());
  });

  it("uses the real term end date when the calendar has it", () => {
    const i20 = { ...SAMPLE_IMMIGRATION, i20EndDate: "2027-06-22" };
    const end = (calendar: PlanContext["calendar"]) =>
      validatePlan(plan(GOOD.terms[0]), { ...ctx, immigration: i20, calendar }).some((i) => i.message.includes("I-20"));
    // Spring 2027 ends 2027-06-23 per the calendar, the estimate says 2027-06-30. Both are after 06-22.
    assert.equal(end(getCollegeData("bellevue-college").calendar), true);
    assert.equal(end([{ date: "2027-06-20", title: "", type: "term_end", term: "Spring 2027", source: { label: "", url: "" } }]), false);
  });

  it("warns when the plan ends after the I-20", () => {
    const issues = validatePlan(GOOD, { ...ctx, immigration: { ...SAMPLE_IMMIGRATION, i20EndDate: "2027-06-30" } });
    assert.ok(issues.some((i) => i.level === "warning" && i.message.includes("I-20")));
  });

  it("only warns for programs whose requirements aren't loaded", () => {
    const other = programs.find((p) => p.requirements.length === 0)!;
    const issues = validatePlan(GOOD, { ...ctx, program: other });
    assert.equal(countErrors(issues), 0);
    assert.ok(issues.some((i) => i.message.includes("aren't loaded")));
  });
});
