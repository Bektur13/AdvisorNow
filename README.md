# AdvisorNow

AI academic advisor for college students: degree planning, the academic calendar,
international student rules and policy Q&A. Starting with Bellevue College.

## Setup

Requires Node 22+ and PostgreSQL.

```bash
# 1. Start PostgreSQL and create the database (macOS with Homebrew)
brew services start postgresql@15
createdb advisornow

# 2. Environment: copy the example and add a secret
cp .env.example .env.local
openssl rand -base64 32   # paste into BETTER_AUTH_SECRET
# For the AI advisor, also set ANTHROPIC_API_KEY (Claude Console > API keys)

# 3. Install and create the database tables
npm install
npm run db:migrate

# 4. Run
npm run dev
```

Open http://localhost:3000 and create an account with a `@bellevuecollege.edu`
email (or tick "I haven't received my college email yet").

## AI advisor

The chat on the right calls Claude from the server (`src/app/api/advisor/route.ts`),
so the API key never reaches the browser.

- **Scope:** it answers only about the student's plan, courses, requirements,
  the college's policies and calendar, and F-1 / CPT / OPT rules. Anything else
  gets a one-line refusal. The rules and the context it sees are in
  `src/lib/advisor/context.ts`.
- **Grounding:** each request includes the college's data and the signed-in
  student's record, so answers are about this student.
- **Cost controls:** signed-in students only; 20 messages per student per day
  and 100 in total per day (change with `ADVISOR_DAILY_LIMIT_PER_STUDENT` and
  `ADVISOR_DAILY_LIMIT_TOTAL`); 2,000-character messages; only the last 12
  messages are sent; the college data is prompt-cached. The server log prints
  the tokens and estimated cost of every answer.

## My Plan (Claude-generated degree plans)

**Generate my plan** / **Re-plan** on the My Plan page (`src/app/api/plan/route.ts`):

1. Claude drafts a quarter-by-quarter plan as structured JSON
   (`src/lib/plan/generate.ts`), from the student's courses, grades, failed
   classes, credits and degree requirements. Re-plan accepts a short note such as
   "I'm failing CS 212".
2. `validatePlan` (`src/lib/plan/validate.ts`, pure code, no AI) checks it:
   F-1 full-time and online limits, no skipped quarters, failed classes
   retaken, nothing repeated, prerequisites in order, every degree requirement
   and the total credits, and the I-20 end date.
3. If the check finds errors, Claude gets the list and fixes the plan (up to
   2 times). The student sees the best version and any remaining problems.
4. Each plan is saved as a new version in `academic_plans`. The latest one
   replaces the planned quarters everywhere: dashboard, sidebar and AI chat.

Cost: about $0.06–0.08 per plan (measured). Limits: 5 plans per student and
30 in total per day (`PLAN_DAILY_LIMIT_PER_STUDENT`, `PLAN_DAILY_LIMIT_TOTAL`).
Prerequisites are a simplified list in
`src/data/colleges/bellevue-prerequisites.ts`. Run the checker's tests with
`npm test`.

## How college data works

Every college is described in one standard format (`src/lib/college-types.ts`).
The app only reads that format, so adding a college means adding a data file,
not changing code.

- `src/data/colleges/bellevue-college.ts`: Bellevue College's quarter system,
  2026-27 academic calendar and the AA-DTA degree requirements, each with a link
  to its official source.
- `src/data/colleges/bellevue-catalog.ts`: all 127 programs from the 2026-27
  catalog's Programs of Study page, grouped by type. Students can pick any of
  them. A program gets a full degree check once its detailed requirements are
  added to `DETAILED` in `bellevue-college.ts`; until then the dashboard links
  to its catalog page.
- `src/data/colleges/index.ts`: the registry of supported colleges.
- `src/lib/degree-audit.ts`: matches a student's courses to a program's requirements.
- `src/data/sample-student.ts`: a sample student record, used until transcript
  upload is built.
