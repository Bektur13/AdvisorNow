import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BELLEVUE_COLLEGE as college } from "@/data/colleges/bellevue-college";
import { checkRecord, normalizeTermName, parseRecord, toRecord, TRANSFER_TERM, type TranscriptExtraction } from "./check";

// Run with: npm test

const extraction = (over: Partial<TranscriptExtraction> = {}): TranscriptExtraction => ({
  isTranscript: true,
  institution: "Bellevue College",
  terms: [
    { term: "2026 Winter", courses: [{ code: "cs  212", title: "CS III", credits: 5, grade: "" }] },
    { term: "FALL 2025", courses: [
      { code: "ENGL& 101", title: "English Composition I", credits: 5, grade: "A" },
      { code: "MATH& 151", title: "Calculus I", credits: 5, grade: "F" },
      { code: "ART 101", title: "Art Appreciation", credits: 5, grade: "W" },
    ] },
    { term: "Transfer Credit", courses: [{ code: "PSYC& 100", title: "General Psychology", credits: 5, grade: "" }] },
  ],
  totals: { earnedCredits: 10, gpa: 2.0 },
  unreadable: [],
  ...over,
});

describe("normalizeTermName", () => {
  it("reads the common ways terms are written", () => {
    assert.equal(normalizeTermName(college, "FALL 2025"), "Fall 2025");
    assert.equal(normalizeTermName(college, "2026 Winter"), "Winter 2026");
    assert.equal(normalizeTermName(college, "Spring Quarter 2027"), "Spring 2027");
    assert.equal(normalizeTermName(college, "Transfer work"), TRANSFER_TERM);
    assert.equal(normalizeTermName(college, "Semester 1"), null);
  });
});

describe("toRecord", () => {
  const record = toRecord(college, extraction());

  it("sorts terms with transfer credit first", () => {
    assert.deepEqual(record.map((t) => t.term), [TRANSFER_TERM, "Fall 2025", "Winter 2026"]);
  });

  it("marks ungraded terms in progress and finished terms completed", () => {
    assert.equal(record.find((t) => t.term === "Winter 2026")!.state, "current");
    assert.equal(record.find((t) => t.term === "Fall 2025")!.state, "completed");
  });

  it("gives transfer courses a passing grade and cleans up codes", () => {
    assert.equal(record[0].courses[0].grade, "P");
    assert.equal(record.at(-1)!.courses[0].code, "CS 212");
    assert.equal(record.at(-1)!.courses[0].grade, undefined);
  });
});

describe("checkRecord", () => {
  it("passes when totals match the transcript", () => {
    // Earned: ENGL 5 + transfer PSYC 5 = 10. GPA: A (4) and F (0) over 10 credits = 2.0.
    assert.deepEqual(checkRecord(college, toRecord(college, extraction())), []);
    assert.deepEqual(checkRecord(college, toRecord(college, extraction()), { earnedCredits: 10, gpa: 2 }), []);
  });

  it("warns when credits or GPA don't match the transcript", () => {
    const issues = checkRecord(college, toRecord(college, extraction()), { earnedCredits: 15, gpa: 2.5 });
    assert.ok(issues.some((i) => i.message.includes("transcript says 15")));
    assert.ok(issues.some((i) => i.message.includes("transcript says 2.50")));
  });

  it("flags unknown grades, bad credits and bad term names", () => {
    const bad = toRecord(college, extraction({
      terms: [{ term: "Semester 1", courses: [{ code: "BIO 1", title: "", credits: 40, grade: "Q" }] }],
    }));
    const messages = checkRecord(college, bad).map((i) => i.message);
    assert.ok(messages.some((m) => m.includes("isn't a quarter name")));
    assert.ok(messages.some((m) => m.includes("40 credits")));
    assert.ok(messages.some((m) => m.includes('"Q"')));
  });
});

describe("GPA with repeated courses", () => {
  it("counts only the highest grade, like the course repeat policy", () => {
    const record = toRecord(college, extraction({
      terms: [
        { term: "Fall 2025", courses: [{ code: "CS 212", title: "", credits: 5, grade: "F" }, { code: "ENGL& 101", title: "", credits: 5, grade: "B" }] },
        { term: "Winter 2026", courses: [{ code: "CS 212", title: "", credits: 5, grade: "A" }] },
      ],
    }));
    // A (4) and B (3) = 3.5. Averaging all three attempts would give 2.33.
    assert.deepEqual(checkRecord(college, record, { earnedCredits: 10, gpa: 3.5 }), []);
  });
});

describe("parseRecord", () => {
  it("accepts a clean record and drops empty quarters", () => {
    const result = parseRecord(college, [
      { term: "Fall 2025", courses: [{ code: "engl& 101", title: "Comp", credits: 5, grade: "A", online: true }] },
      { term: "Winter 2026", courses: [] },
    ]);
    assert.ok("terms" in result);
    assert.equal(result.terms.length, 1);
    assert.deepEqual(result.terms[0].courses[0], { code: "ENGL& 101", title: "Comp", credits: 5, grade: "A", online: true });
  });

  it("rejects anything the browser shouldn't send", () => {
    assert.ok("error" in parseRecord(college, "nope"));
    assert.ok("error" in parseRecord(college, [{ term: "Fall 2025", courses: [{ code: "X 1", credits: 99 }] }]));
    assert.ok("error" in parseRecord(college, [{ term: "Fall 2025", courses: [{ code: "X 1", credits: 5, grade: "Z" }] }]));
    assert.ok("error" in parseRecord(college, [{ term: "Someday", courses: [] }]));
    assert.ok("error" in parseRecord(college, [{ term: "Fall 2025", courses: [{ code: "", credits: 5 }] }]));
  });
});
