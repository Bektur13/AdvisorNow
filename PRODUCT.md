# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

College students at Bellevue College (the first college; more later), mostly on a laptop, sometimes checking a phone between classes. Two groups with different stakes:

- **F-1 international students**, who must keep full-time status (12+ credits, at least 7 in person or hybrid, one online class counted) and need to understand CPT and OPT timing.
- **Resident and domestic students**, who care about residency for tuition, financial aid (FAFSA or WASFA) and keeping it.

Both are current or upcoming students. The job: know where they stand, rebuild a plan when something goes wrong (a failed class, being dropped for an unpaid balance), and understand the rules without waiting weeks for an advisor appointment.

## Product Purpose

AdvisorNow is an AI academic advisor that gives students advisor-grade answers now instead of in weeks. It reads their unofficial transcript, builds a quarter-by-quarter degree plan that accounts for passed, failed and in-progress classes, explains the policies that apply to them, and answers questions in a chat limited to student and college topics. Success: a student who just failed a class or lost their registration has a valid new plan and knows their next step in minutes.

## Positioning

Plans are drafted by AI but checked by a rules engine (credits, prerequisites, F-1 rules, degree requirements, I-20 dates) before a student sees them, and every policy cites its official source with the date it was checked. Personal F-1 dates (CPT eligibility, OPT window, grace period) are computed from the student's own record, not guessed.

## Operating Context

- Sign in with a college email (or a personal email for incoming students who don't have one yet).
- Students upload the unofficial transcript PDF from ctcLink; the file is read, reviewed and corrected by the student, then discarded. Only confirmed courses are saved.
- Used alongside Canvas, ctcLink, the college's academic calendar and appointments with International Education or Enrollment Services.
- Peak stress moments: the start of fall quarter (advisors fully booked), grades posting, balance-due drops.

## Capabilities and Constraints

- Pages: Dashboard, Academic Calendar, My Plan (transcript upload, then plan), Policies (personal F-1 status for international students; residency and aid for residents), sign-in and sign-up.
- Layout is fixed: navigation on the left, the main view in the middle, the account card and AI advisor chat on the right.
- Built with Next.js, Tailwind and shadcn/ui components (Radix underneath); those components stay.
- User-visible text never names the AI vendor ("AI advisor", not a model or company name).
- Passport and I-20 dates are still sample data; a form for them is not built yet.
- Daily usage limits on plan generation, transcript reading and chat.

## Brand Commitments

- Product name: AdvisorNow.
- Follows Bellevue College's brand (user decision, 2026-12-27): primary palette BC Brutus Blue #003D79 and BC Bulldog Silver #A7A9AC; secondary palette Fall Maple Red #C4122F, Rain Garden Green #AAB720, Day Lily Orange #E36F1E, Beehive Gold #F2C01E, Fountain Blue #00AEEF, Rainy Night Blue #162F57. BC's rules: use only one or two secondary colors in a single piece; never green or gold text on a light background; Rainy Night Blue mainly as a background. Source: https://www.bellevuecollege.edu/faculty-staff/style-guide/bc-colors/
- BC's typeface is Myriad Pro (substitutes: Arial, Calibri, Cambria). Source: https://www.bellevuecollege.edu/faculty-staff/style-guide/typography/
- Never redraw or alter the Bellevue College logo, and never use the official seal decoratively. AdvisorNow does not use the BC logo.
- Look: colorful, smooth and lightly animated (user, 2026-12-27, replacing an earlier plain blue-and-grey look they disliked). Uses BC's secondary palette across the app, one leading line color per page; Notion stays the bar for calm and readability.
- Voice: plain words, short sentences, calm and direct; tells the student what to do next and to confirm with an advisor.

## Evidence on Hand

- Real Bellevue College data: 127 programs, degree requirements for loaded programs, the academic calendar, 12 sourced policy topics (`src/data/colleges/`).
- A sample transcript and sample immigration dates for demos (synthetic, labeled as samples).
- No testimonials, usage numbers or college endorsements exist; do not invent any. AdvisorNow is a hackathon project (ForgeHacks, AI Education track), not an official Bellevue College service.

## Product Principles

1. Rules decide, AI drafts: never show a plan the checks haven't passed without saying what failed.
2. Cite the source: every policy claim links to where it came from and when it was checked.
3. Next step first: every screen tells a stressed student what to do now.
4. Private by default: transcripts aren't stored, and names and IDs are ignored.
5. Confirm with a human: the product prepares students for their advisor; it doesn't replace them.

## Accessibility & Inclusion

Many users are international students reading in a second language: plain English, no idioms, no jargon without explanation. Keyboard and screen-reader support through Radix components must be kept; meet WCAG AA contrast.
