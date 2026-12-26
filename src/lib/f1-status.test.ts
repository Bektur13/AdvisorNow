import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BELLEVUE_CALENDAR, BELLEVUE_COLLEGE as college } from "@/data/colleges/bellevue-college";
import { SAMPLE_IMMIGRATION, SAMPLE_TERMS } from "@/data/sample-student";
import { addDays, f1Overview } from "./f1-status";
import type { Term } from "./types";

// Run with: npm test

const record = SAMPLE_TERMS.filter((t) => t.state !== "planned");
const spring: Term = { term: "Spring 2027", state: "planned", courses: [{ code: "SOC& 101", title: "", credits: 5 }] };
const base = { college, calendar: BELLEVUE_CALENDAR, immigration: SAMPLE_IMMIGRATION };
const today = new Date(2026, 11, 26);

describe("f1Overview", () => {
  it("flags a current quarter with too many online classes", () => {
    const o = f1Overview({ ...base, programCategory: "transfer_associate", terms: record }, today);
    assert.equal(o.enrollment.tone, "bad");
    assert.ok(o.enrollment.details.some((d) => d.includes("2 online classes")));
  });

  it("says CPT is unlikely for the transfer degree", () => {
    const o = f1Overview({ ...base, programCategory: "transfer_associate", terms: record }, today);
    assert.equal(o.cpt.headline, "Probably not available for your program");
  });

  it("finds the earliest CPT quarter for professional programs", () => {
    // Started Fall 2026, Winter 2027 in progress: the third quarter is Spring 2027, so Summer 2027.
    const newer = record.filter((t) => t.term === "Fall 2026" || t.term === "Winter 2027");
    const o = f1Overview({ ...base, programCategory: "professional_technical", terms: newer }, today);
    assert.equal(o.cpt.headline, "Not yet: earliest Summer 2027");
  });

  it("uses the plan's last quarter for the OPT window", () => {
    const o = f1Overview({ ...base, programCategory: "transfer_associate", terms: [...record, spring] }, today);
    // Spring 2027 ends 2027-06-23 per the calendar.
    assert.equal(o.opt.programEnd, "2027-06-23");
    assert.equal(o.opt.windowOpens, addDays("2027-06-23", -90));
    assert.equal(o.opt.windowCloses, addDays("2027-06-23", 60));
    assert.ok(o.opt.details.some((d) => d.includes("20-credit concentration")));
  });

  it("ignores a plan that doesn't finish the degree, and a record with no plan", () => {
    const short = f1Overview({ ...base, programCategory: "transfer_associate", totalCredits: 90, terms: [...record, spring] }, today);
    assert.equal(short.opt.programEnd, SAMPLE_IMMIGRATION.i20EndDate);
    const noPlan = f1Overview({ ...base, programCategory: "transfer_associate", totalCredits: 90, terms: record }, today);
    assert.equal(noPlan.opt.programEnd, SAMPLE_IMMIGRATION.i20EndDate);
    assert.ok(noPlan.opt.details.some((d) => d.includes("Make a plan")));
  });

  it("falls back to the I-20 end date without a plan", () => {
    const o = f1Overview({ ...base, programCategory: "professional_technical", terms: [] }, today);
    assert.equal(o.opt.programEnd, SAMPLE_IMMIGRATION.i20EndDate);
    assert.equal(o.enrollment.headline, "No current quarter in your record");
  });

  it("shows the window as open or passed depending on today", () => {
    const input = { ...base, programCategory: "professional_technical" as const, terms: [...record, spring] };
    assert.match(f1Overview(input, new Date(2027, 4, 1)).opt.headline, /open/);
    assert.match(f1Overview(input, new Date(2027, 8, 1)).opt.headline, /passed/);
  });

  it("orders the timeline by date", () => {
    const { timeline } = f1Overview({ ...base, programCategory: "professional_technical", terms: [...record, spring] }, today);
    const dates = timeline.map((t) => t.date);
    assert.deepEqual(dates, [...dates].sort());
    assert.ok(timeline.some((t) => t.title === "Renew your passport by now" && t.date === "2026-10-02"));
  });
});
