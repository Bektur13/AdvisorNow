# AdvisorNow

**Your academic advisor, available right now.**

AdvisorNow is an AI academic advisor for college students. It builds a quarter-by-quarter degree plan from a student's unofficial transcript, checks F-1 visa rules every quarter, and answers questions about the student's plan and college with sources. It starts with Bellevue College.

Built for ForgeHacks, AI Education track.

![Dashboard: the route to graduation, items needing attention and the AI advisor](docs/screenshots/dashboard.png)

## The problem

- **Plans go stale.** Fail a class or get dropped over an unpaid balance, and every later quarter moves. Fixing the plan means waiting for another advising appointment.
- **The rules are scattered.** The catalog, the academic and enrollment calendars, financial aid and international student pages all live in different places.
- **F-1 students have more at stake.** Too few credits, or one online class too many, can put a student's visa status at risk. CPT and OPT dates depend on the plan.

## What it does

| Page | What the student gets |
|---|---|
| **Dashboard** | Their degree drawn as a metro line: finished quarters, failed classes to retake, "You are here", and graduation. Plus what needs attention now, credits, GPA and next quarter's classes. |
| **Academic Calendar** | Bellevue College's 2026-27 dates plus the student's own visa dates, each linked to its source. |
| **My Plan** | Upload an unofficial transcript, confirm it, and get a checked plan to graduation, with full requirement checks for 56 degrees. Re-plan with a note such as "I'm failing CS 212". |
| **Policies** | The rules that apply to *this* student, in plain words with official sources. F-1 students get a personal summary: full-time status, CPT, the OPT window, I-20 and passport dates. Residents see residency, FAFSA/WASFA and financial aid rules. |
| **AI Advisor** | A chat that knows the student's record and the college's data. It answers only about their studies, college and visa rules. |

It works on laptops and phones; below 1024px the side panels become drawers.

| My Plan | Policies (F-1 student) | Phone |
|---|---|---|
| ![My Plan](docs/screenshots/plan.png) | ![Policies](docs/screenshots/policies.png) | ![Phone](docs/screenshots/phone.png) |

## How a plan is made: AI drafts, code checks

1. **Upload.** The student uploads the unofficial transcript PDF or a screenshot from ctcLink. Colleges don't give us their systems, but every student can download this.
2. **AI reads it** into structured JSON (`src/lib/transcript/extract.ts`). The file is never stored, and names, student IDs and birth dates are ignored.
3. **Totals are checked.** `checkRecord` (`src/lib/transcript/check.ts`, plain code) compares the courses with the credit and GPA totals printed on the transcript, so a misread grade or a missing course is flagged.
4. **The student confirms** in an editable table and marks online classes, which the F-1 rules need.
5. **AI drafts a plan**, quarter by quarter, from their courses, grades, failed classes and degree requirements (`src/lib/plan/generate.ts`).
6. **Code checks every rule.** `validatePlan` (`src/lib/plan/validate.ts`, no AI) checks:
   - F-1 full-time and online limits;
   - no skipped quarters;
   - failed classes retaken and nothing repeated;
   - prerequisites in order;
   - every requirement and the total credits;
   - the I-20 end date.
7. **AI fixes problems.** If the check fails, the AI gets the list of problems and fixes the plan, up to 2 times. The student sees the best version and anything that's still wrong.
8. **The plan is saved** as a new version. The latest plan feeds the dashboard, the sidebar, the policies and the chat.

## Why it can be trusted

- **Stays on topic.** The advisor answers only about the student's plan, courses, college policies, calendar and F-1/CPT/OPT rules. Anything else gets a one-line refusal (`src/lib/advisor/context.ts`).
- **Grounded and sourced.** Every request includes the college's data and the student's record. Every policy and date links to its official Bellevue College page, with the date it was checked.
- **Private by default.** Transcript files are never stored, and only the confirmed courses are saved. The API key stays on the server.
- **Guidance, not legal advice.** Students are told to confirm visa questions with their school's DSO, and each plan lists questions to confirm with an advisor.

## Cost and limits

All AI calls run on the server through the Claude API (model `claude-opus-5-5`). The figures below are measured:

| Action | Cost | Default daily limit (per student / total) |
|---|---|---|
| Read a transcript | about $0.03 | 10 / 60 |
| Generate a plan | about $0.06–0.08 | 5 / 30 |
| Advisor message | logged per answer | 20 / 100 |

The limits can be changed with environment variables (see `.env.example`). Chat messages are capped at 2,000 characters. Only the last 12 messages are sent, and the college data is prompt-cached.

## Tech stack

- **Next.js 16** (App Router) and **React 19**.
- **Tailwind CSS v4** and **shadcn/ui** (Radix).
- **PostgreSQL**, with **Better Auth** for sign-in.
- **Anthropic SDK** (`@anthropic-ai/sdk`) for transcript reading, plan drafting and the advisor.
- Tests use Node's test runner through `tsx`.

## Run it locally

Requires Node 22+ and PostgreSQL.

```bash
# 1. Start PostgreSQL and create the database (macOS with Homebrew)
brew services start postgresql@15
createdb advisornow

# 2. Environment
cp .env.example .env.local
openssl rand -base64 32   # paste into BETTER_AUTH_SECRET
# Set ANTHROPIC_API_KEY for the AI features (Claude Console > API keys)

# 3. Install and create the tables
npm install
npm run db:migrate

# 4. Run
npm run dev
```

Open http://localhost:3000 and create an account. Use a `@bellevuecollege.edu` email, or tick "I haven't received my college email yet". On My Plan, **Try a sample transcript** loads demo data, so you don't need a real transcript.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm test` | Rules tests: plan checker, transcript checker, F-1 status, degree data (96 tests) |
| `npm run lint` | ESLint |
| `npm run build` | Production build |
| `npm run db:migrate` | Create or update the database tables |

## Project layout

```
src/
  app/
    (auth)/            sign in and sign up
    (app)/             dashboard, calendar, plan, policies
    api/advisor        AI advisor chat
    api/transcript     read and save a transcript
    api/plan           generate and check a plan
  components/          app shell, sidebar, chat panel, degree line, plan, policies
  lib/
    plan/              plan drafting (AI) and validation (code)
    transcript/        transcript reading (AI) and checking (code)
    advisor/           advisor scope, context and usage limits
    f1-status.ts       F-1 full-time, CPT and OPT summary
    degree-audit.ts    matches courses to requirements
  data/colleges/       Bellevue College calendar, catalog, policies, prerequisites
```

## Adding a college

Every college is described in one standard format (`src/lib/college-types.ts`), and the app only reads that format. Adding a college means adding data files, not changing code.

- `bellevue-college.ts`: the quarter system, the 2026-27 calendar, and detailed degree requirements in `DETAILED`.
- `bellevue-catalog.ts`: all 127 programs from the 2026-27 catalog.
- `bellevue-requirements.ts`: requirements for 55 more degrees, generated from the catalog's program pages (see below).
- `bellevue-policies.ts`: policies in plain words. Each lists who it applies to, its sources and when it was checked.
- `bellevue-prerequisites.ts`: a simplified prerequisite list.
- `index.ts`: the registry of supported colleges.

A program gets a full degree check once its detailed requirements are added. Until then the dashboard links to its catalog page.

### Degree requirements from the catalog

56 of the 59 degrees have full requirements: every transfer and non-transfer associate degree, 23 of the 25 bachelor's entries and 22 of the 23 professional/technical degrees. Certificates are listed but not checked yet.

- The AAS-DTA was entered by hand from its degree worksheet.
- The other 55 are parsed from the program pages saved in `catalog/` by `scripts/parse-catalog.py`. `scripts/build-requirements.py` then writes `src/data/colleges/bellevue-requirements.ts`.
- Rebuild after saving new pages with `python3 scripts/build-requirements.py`.
- 42 match the catalog's credits exactly. 13 are within a course of it and marked `approximate`; their dashboard asks the student to check with an advisor.
- Not loaded: Eastern at Bellevue College (a partnership page), Allied Health AAS-T (four certificate tracks) and Interior Design BAA (its parsed credits don't match the catalog).
- `npm test` checks every program's data: unique ids, valid course codes, and credits that add up to the catalog total.

## Design

Metro Map: the degree is a route, and every page is a colored line in Bellevue College's palette. See `DESIGN.md` for the full design system and `PRODUCT.md` for the product brief.

## Roadmap

- **Advisor review:** advisors approve a student's plan in minutes.
- **Every program in full,** plus registration and add/drop deadlines.
- **More colleges,** starting with other Washington community colleges.

---

AdvisorNow gives guidance, not legal advice. Always confirm visa questions with your school's DSO.
