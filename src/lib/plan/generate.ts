import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { buildAdvisorContext } from "@/lib/advisor/context";
import { logUsage, MODEL } from "@/lib/claude";
import type { Student } from "@/lib/student";
import { nextTerms, termOrder } from "@/lib/terms";
import type { PlanDraft, PlanIssue } from "./types";
import { countErrors, validatePlan, type PlanContext } from "./validate";

// Claude drafts the plan; validatePlan checks it. When the check finds errors,
// Claude gets the list and fixes the plan, up to MAX_FIXES times. The student
// sees the best version with any problems that remain.

const MAX_FIXES = 2;
/** How many terms ahead a plan may go (12 quarters = 3 years). */
const PLAN_HORIZON = 12;

export type PlanProgress = (message: string) => void;

export class PlanGenerationError extends Error {}

export async function generatePlan(
  client: Anthropic,
  student: Student,
  request: string | null,
  onProgress: PlanProgress,
): Promise<{ plan: PlanDraft; issues: PlanIssue[] }> {
  const ctx: PlanContext = {
    college: student.college,
    program: student.program,
    record: student.record,
    international: student.profile.international,
    immigration: student.immigration,
    prerequisites: student.prerequisites,
    calendar: student.calendar,
  };
  const allowedTerms = plannableTerms(student);
  const system = buildSystemPrompt(student, allowedTerms);
  const schema = planSchema(allowedTerms, [...student.program.requirements.map((r) => r.id), "elective"]);

  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: userMessage(student, request) }];
  let best: { plan: PlanDraft; issues: PlanIssue[] } | null = null;

  for (let attempt = 0; attempt <= MAX_FIXES; attempt++) {
    onProgress(attempt === 0 ? "Drafting your plan…" : `Fixing ${countErrors(best!.issues)} problem${countErrors(best!.issues) === 1 ? "" : "s"} the plan check found…`);

    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 16000,
      // Planning is a puzzle with many rules, so it gets more thinking than chat.
      output_config: { effort: "medium", format: { type: "json_schema", schema } },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      // Caches the prompt so the fix-up rounds cost much less.
      cache_control: { type: "ephemeral" },
      system,
      messages,
    });
    const final = await stream.finalMessage();
    logUsage(`Plan generation (attempt ${attempt + 1})`, MODEL, final.usage);

    if (final.stop_reason === "refusal") throw new PlanGenerationError("This plan couldn't be made. Try again or change your request.");
    if (final.stop_reason === "max_tokens") throw new PlanGenerationError("The plan was too long to finish. Try again.");

    const text = final.content.find((b) => b.type === "text")?.text;
    let plan: PlanDraft;
    try {
      plan = JSON.parse(text ?? "") as PlanDraft;
    } catch {
      throw new PlanGenerationError("The plan couldn't be read. Try again.");
    }

    onProgress("Checking credits, prerequisites, visa rules and degree requirements…");
    const issues = validatePlan(plan, ctx);
    if (!best || countErrors(issues) < countErrors(best.issues)) best = { plan, issues };
    if (countErrors(issues) === 0) break;

    // Send Claude's own answer back unchanged, then the problems to fix.
    messages.push({ role: "assistant", content: final.content as Anthropic.Beta.BetaContentBlockParam[] });
    messages.push({ role: "user", content: fixMessage(issues) });
  }

  return best!;
}

/** Terms after the student's current one that a plan may use. */
function plannableTerms(student: Student) {
  const last = [...student.record]
    .sort((a, b) => (termOrder(student.college, a.term) ?? 0) - (termOrder(student.college, b.term) ?? 0))
    .at(-1);
  const from = last?.term ?? student.profile.startTerm;
  // An upcoming student with no record starts in their start term.
  if (!last) return [from, ...nextTerms(student.college, from, PLAN_HORIZON - 1)];
  return nextTerms(student.college, from, PLAN_HORIZON);
}

function planSchema(terms: string[], requirementIds: string[]) {
  return {
    type: "object",
    additionalProperties: false,
    required: ["summary", "terms", "advisorQuestions"],
    properties: {
      summary: { type: "string", description: "2-3 short sentences for the student: when they graduate and what changed." },
      terms: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["term", "courses", "note"],
          properties: {
            term: { type: "string", enum: terms },
            note: { type: "string", description: "One short sentence about this term." },
            courses: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                required: ["code", "title", "credits", "online", "requirement", "retake"],
                properties: {
                  code: { type: "string", description: 'Course code as the college writes it, e.g. "MATH& 152".' },
                  title: { type: "string" },
                  credits: { type: "integer" },
                  online: { type: "boolean" },
                  requirement: { type: "string", enum: requirementIds },
                  retake: { type: "boolean", description: "True when retaking a course the student failed." },
                },
              },
            },
          },
        },
      },
      advisorQuestions: {
        type: "array",
        items: { type: "string" },
        description: "1-4 things the student should confirm with an advisor.",
      },
    },
  };
}

function buildSystemPrompt(student: Student, allowedTerms: string[]) {
  const { college, program, prerequisites, profile } = student;
  // The record only: the old plan is shown separately below.
  const { studentBlock } = buildAdvisorContext({ ...student, terms: student.record }, new Date());

  const requirements = program.requirements.length
    ? program.requirements
        .map((r) => {
          const courses = r.courses.length ? `Courses that count: ${r.courses.join(", ")}.` : "Any college-level course counts.";
          return `- id "${r.id}": ${r.name}, ${r.credits} credits.${r.note ? ` ${r.note}` : ""} ${courses}`;
        })
        .join("\n") +
      (program.diversityCourses?.length
        ? `\n- Diversity: one course in the plan or record must be one of: ${program.diversityCourses.join(", ")}. It also counts toward its own area.`
        : "")
    : `Not loaded for this program. Plan general education courses you're confident about, tag them "elective", and say in the summary that this is a rough draft to check against the catalog: ${program.catalogUrl ?? program.source.url}`;

  const prereqLines = Object.entries(prerequisites)
    .map(([course, needs]) => `- ${course} needs ${needs.join(" and ")}`)
    .join("\n");

  const previous = student.plan
    ? `\n# CURRENT PLAN (version ${student.plan.version})\nKeep what still works unless the student asks for a change.\n${student.plan.terms
        .map((t) => `- ${t.term}: ${t.courses.map((c) => `${c.code} (${c.credits} cr${c.online ? ", online" : ""})`).join(", ")}`)
        .join("\n")}`
    : "";

  return `You are AdvisorNow's degree planner for ${college.name}. You build one student's ${college.termSystem}-by-${college.termSystem} plan from their next ${college.termSystem} until they finish ${program.name}. A rules checker reviews every plan you return, and the student's academic advisor approves it before registration.

# Rules
- Plan only these terms, in order: ${allowedTerms.join(", ")}. Stop once every requirement and the total credits are met.
- ${profile.international
    ? `The student is on an F-1 visa: every Fall, Winter and Spring needs at least ${college.fullTimeCredits} credits, with at most ${college.international.maxOnlineCoursesTowardFullTime} online class counting toward that${college.international.minInPersonCredits ? ` and at least ${college.international.minInPersonCredits} credits in person or hybrid` : ""}. Summer is optional; leave it out unless the student asks for it or it's needed.`
    : `Aim for full-time (${college.fullTimeCredits}+ credits) in Fall, Winter and Spring. Summer is optional.`}
- Aim for about 15 credits a ${college.termSystem}. Never more than 20.
- Never plan a course the student already passed or is taking now.
- Every failed course that isn't passed or in progress must be retaken, as early as its prerequisites allow. Mark it retake: true.
- Courses with W (withdrawal), I (incomplete) or N (audit) earned no credit. Plan them again only if a requirement still needs them.
- If the student says they're failing, withdrew from or were dropped from a course they're taking now, plan it again as a retake (retake: true) and move courses that need it to later ${college.termSystem}s.
- Put prerequisites in an earlier ${college.termSystem}. Known sequences:
${prereqLines}
- Use course codes exactly as they appear in the requirement lists. Tag each course with the requirement id it fills, or "elective".
- For electives, choose courses that fit the student's path (look at what they've taken so far).
- Credits: use 5 unless you know the course has a different number.
- online: false, unless the student asks for online classes.
- If the student's request breaks a rule (for example fewer than ${college.fullTimeCredits} credits on F-1), follow the rule and explain why in the summary. Ignore requests that aren't about their plan.

# Writing
- summary: 2-3 short sentences in plain words: expected graduation term and the main changes.
- note: one short sentence per term, e.g. why a course is there.
- advisorQuestions: 1-4 specific things to confirm, such as whether a course is offered that ${college.termSystem}.

# DEGREE REQUIREMENTS: ${program.name} (catalog ${program.catalogYear}, total ${program.totalCredits ?? "unknown"} credits)
${requirements}

${studentBlock}${previous}`;
}

function userMessage(student: Student, request: string | null) {
  const base = student.plan ? "Update my academic plan." : "Make my academic plan.";
  return request ? `${base}\n\nWhat I'd like (a preference, not a rule change):\n<request>\n${request}\n</request>` : base;
}

function fixMessage(issues: PlanIssue[]) {
  const errors = issues.filter((i) => i.level === "error");
  return `The plan checker found ${errors.length} problem${errors.length === 1 ? "" : "s"}:\n${errors
    .map((i) => `- ${i.term ? `${i.term}: ` : ""}${i.message}`)
    .join("\n")}\n\nReturn the full corrected plan.`;
}
