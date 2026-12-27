# AdvisorNow pitch kit

Pitch deck: https://claude.ai/artifact/NNnshVakAHs8GacpC6RQJc (private to you until you share it; the speaker notes on each slide hold the 3-minute script).

Fill in the `[brackets]` before you present.

---

## One-liner

AdvisorNow is an AI academic advisor that turns a student's unofficial transcript into a checked degree plan and keeps international students' visa status safe, available any time, not just at the next appointment.

## 30-second pitch (elevator / intro)

> When a college student fails a class or gets dropped over a payment, their whole degree plan breaks, and fixing it means waiting for an advising appointment. For international students it's worse: one online class too many can put their visa at risk.
>
> AdvisorNow fixes that. Upload your unofficial transcript, and in about a minute you get a quarter-by-quarter plan to graduation. The AI drafts it, and plain code checks every rule: F-1 limits, prerequisites, requirements and credits. Next to it are your college's calendar, the policies that apply to you, and an advisor chat that only talks about your studies. It works today at Bellevue College, with full requirement checks for 56 degrees.

## 3-minute pitch (with the deck)

| Time | Slide | Say |
|---|---|---|
| 0:00 | Cover | "Hi, I'm Bektur, a student at Bellevue College. This is AdvisorNow, an academic advisor that's available the moment you need it. Your degree is a route: every quarter is a station, and AdvisorNow always shows where you are." |
| 0:20 | Problem | "[Your story, 15 seconds.] Students plan once with an advisor, then something happens: a failed class, a payment hold. Every later quarter moves, and you wait for the next appointment. The rules are spread over the catalog, two calendars and the international student pages. For F-1 students, under 12 credits or one online class too many can put their status at risk." |
| 0:55 | One place | "AdvisorNow puts it all in one place. The dashboard shows your route: a red station for the class to retake, a pulsing one for this quarter, and below it what needs attention, like a quarter that breaks F-1 rules or a passport that expires soon." |
| 1:20 | How a plan is made | "Upload the unofficial transcript from ctcLink. The AI reads it, code checks it against the transcript's own totals, and you confirm it. Then the AI drafts a plan, and plain code checks every rule. If anything fails, the AI fixes it. The AI drafts; code checks." |
| 1:50 | International students | "Every quarter is checked against F-1 full-time rules. It tells you whether CPT is possible for your program, works out your OPT window, and warns you before your I-20 or passport runs out." |
| 2:15 | Trust | "It stays on topic, it links every rule to its official source, it never stores your transcript file, and every plan passes a rules engine with automated tests." |
| 2:30 | Working today | "This isn't a mockup: 56 degrees with full requirement checks, 96 automated tests, about 6 to 8 cents per plan, with daily limits so costs stay capped." |
| 2:45 | Next | "Next: an advisor view to approve plans in minutes, then every program in full, then more colleges, which only need a data file each." |
| 2:55 | Close | "Your degree is a route. AdvisorNow shows you where you are. Let me show you." |

## Live demo script (2 minutes)

Before the demo:
- The dev server is running.
- Create a fresh account. Make it F-1 if you want the visa features.
- Have a second, ready account with a saved plan as backup.

1. **Sign up** (15s). Pick "Current student", choose a program out of 127, turn on "I'm an international student". Point out the coloured lines on the left.
2. **My Plan → Try a sample transcript** (30s). Show the table it read, the totals check against the transcript, and marking an online class. Click save: the plan is generated.
3. **The plan** (25s). Show the degree line with the red retake station and "You are here". Point at the Plan check tile and one quarter card with the F-1 problem it flags.
4. **Dashboard** (15s). The route draws in. Show "Needs your attention".
5. **Policies** (15s). The F-1 summary: this quarter, CPT, the OPT window. Click **Ask the advisor** on one card.
6. **Chat** (20s). Ask *"I failed CS 212. What changes?"*, then ask something off-topic such as *"Write me a poem"* to show it refuses.

If the network or AI is slow, switch to the backup account. Its saved plan loads without new AI calls.

## Judge Q&A

**How do you get student data without access to the college's systems?**
Students upload the unofficial transcript they can already download from ctcLink. We check what the AI read against the credit and GPA totals printed on the transcript, and the student confirms it before anything is saved.

**What if the AI makes a mistake in the plan?**
The AI only drafts. A rules engine written in plain code checks every plan, and it has automated tests:
- F-1 full-time and online limits;
- prerequisites;
- every requirement and total credits;
- failed classes retaken;
- the I-20 end date.

If the plan fails, the AI fixes it. Anything still wrong is shown to the student, not hidden.

**Can it give wrong visa advice?**
The F-1 summary is computed by code from Bellevue College's published rules, with sources linked. The app says it gives guidance, not legal advice, and tells students to confirm with their DSO.

**What about privacy?**
- Transcript files are never stored, and names, IDs and birth dates are ignored.
- Only the confirmed course list is saved.
- AI calls run on the server, so the key never reaches the browser.

**What does it cost to run?**
We measured about $0.06–0.08 per plan and about $0.03 per transcript read. Daily limits per student and in total cap the spend.

**Does it replace advisors?**
No. It handles the routine re-planning and rule lookups, so advisors spend their time on judgment calls. The next feature is an advisor view to review and approve plans.

**How does it scale to other colleges?**
Every college is one standard data format: calendar, catalog, requirements, policies. Adding a college is a data file, not new code.

**Why Bellevue College?**
[Your answer: for example, you study there and lived the problem.]

## Project write-up (Devpost style)

### Inspiration
[Your story.] At community colleges, a single failed class or a payment drop can break a degree plan, and the fix waits for an advising appointment. International students carry extra risk: F-1 rules on credits and online classes, and CPT and OPT timing.

### What it does
AdvisorNow turns a student's unofficial transcript into a quarter-by-quarter plan to graduation and checks it against every rule. It shows the degree as a metro line with "You are here". It flags what needs attention, explains the policies that apply to the student with official sources, and offers an AI advisor chat that only answers about the student's studies and college.

### How we built it
- Next.js 16, React 19, Tailwind v4 and shadcn/ui, with PostgreSQL and Better Auth.
- The Claude API reads transcripts, drafts plans and powers the advisor.
- A rules engine in plain TypeScript validates every plan and feeds problems back to the AI to fix.
- Bellevue College's calendar, policies and all 127 programs are encoded in one standard college format, with full requirements for 56 degrees read from the catalog.

### Challenges
- Getting reliable data without access to the college's systems: transcript reading plus a totals check plus student confirmation.
- Making AI output trustworthy: a code-based validator with an automatic fix loop.
- Encoding F-1, CPT and OPT rules correctly, including Bellevue College's Fall 2026 CPT change.

### Accomplishments
- It works end to end today: 56 degrees with full requirement checks, 96 automated tests, about 6 to 8 cents per plan.
- It works on laptops and phones.

### What we learned
[Your answer.]

### What's next
- An advisor review view.
- Detailed requirements for every program, plus registration deadlines.
- More Washington community colleges.

## Before you present: checklist

- [ ] Fill in the `[brackets]` in this file and in the deck (problem slide notes, closing slide).
- [ ] Rehearse the 3 minutes with a timer.
- [ ] Set up the fresh demo account and the backup account.
- [ ] Have API credits left for the live demo.
- [ ] Open the deck, then Share › Export to get a PDF backup.
