import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { auditDegree } from "@/lib/degree-audit";
import { SAMPLE_TERMS } from "@/data/sample-student";
import { getCollegeData } from "@/data/colleges";

// Run with: npm test

const { programs } = getCollegeData("bellevue-college");
const detailed = programs.filter((p) => p.requirements.length > 0);
const degrees = programs.filter((p) => p.category !== "certificate" && p.category !== "baccalaureate_certificate");

describe("Bellevue College degree requirements", () => {
  it("loads requirements for almost every degree", () => {
    const missing = degrees.filter((p) => !p.requirements.length).map((p) => p.name);
    assert.ok(detailed.length >= 56, `only ${detailed.length} programs have requirements`);
    assert.ok(missing.length <= 3, `missing: ${missing.join(", ")}`);
  });

  for (const p of detailed) {
    it(`${p.name} is well formed`, () => {
      assert.ok(p.totalCredits && p.totalCredits >= 60, "total credits");
      const ids = p.requirements.map((r) => r.id);
      assert.equal(new Set(ids).size, ids.length, "requirement ids are unique");
      for (const r of p.requirements) {
        assert.ok(r.credits > 0, `${r.name} needs credits`);
        for (const c of r.courses) assert.match(c, /^[A-Z]{2,6} \d{3}$/, `${r.name}: course code ${c}`);
      }
      const sum = p.requirements.reduce((s, r) => s + r.credits, 0);
      // Exact programs add up to their catalog total (a "5-6 CR" area may add 1); approximate ones are within two courses.
      const slack = p.approximate ? 10 : 1;
      assert.ok(sum >= p.totalCredits! - 0.01 && sum <= p.totalCredits! + slack, `requirements add to ${sum}, total ${p.totalCredits}`);
    });
  }

  it("audits every program without errors", () => {
    for (const p of detailed) {
      const audit = auditDegree(p, SAMPLE_TERMS);
      assert.equal(audit.requirements.length, p.requirements.length, p.name);
      assert.ok(audit.requirements.every(Boolean), `${p.name}: every requirement has a result`);
    }
  });
});
