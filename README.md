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

# 3. Install and create the auth tables
npm install
npm run db:migrate

# 4. Run
npm run dev
```

Open http://localhost:3000 and create an account with a `@bellevuecollege.edu`
email (or tick "I haven't received my college email yet").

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
