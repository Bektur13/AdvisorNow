---
version: 1
slug: "src-app-app-layout-tsx"
primary_target: "src/app/(app)/layout.tsx"
related_targets: ["src/app/(auth)/layout.tsx"]
---

# AdvisorNow app shell and pages

Scope: every signed-in page (Dashboard, Academic Calendar, My Plan with transcript upload, Policies), the right panel (account and AI advisor chat), and the sign-in / sign-up pages.
Mode: Operate.
Audience: Bellevue College students, F-1 international and resident, on a laptop; often stressed (failed class, dropped for balance).
Job: see where they stand, fix their plan, understand the rules, ask the advisor.
Constraints: keep the 3-column layout (drawers below 1024px) and every shadcn/Radix component; BC palette and Myriad-lineage type; no vendor name in UI; plain English.
History: replaces "The usual" (blue and grey), which the user rejected as too plain; user asked for smooth, a little animation, more colorful.

## Direction contract

- THESIS: Your degree is a route: a calm student dashboard set like a metro map, where every page is a colored line and your quarters are stations. It refuses the grey dashboard with one blue accent.
- OWN-WORLD: Rainy Night Blue #162F57 enamel sidebar with colored line markers; white work area; BC's secondary palette as line colors, one leading per page: Dashboard Fountain Blue #00AEEF, Calendar Beehive Gold #F2C01E, My Plan Rain Garden Green #AAB720, Policies a bright Brutus Blue; tinted tiles and chips in the page's line color with dark same-hue text; Maple Red and Day Lily Orange only for problems and warnings. Source Sans 3, tabular figures, 12px rounded corners, no grey-on-grey.
- STORY: The student sees their degree as a line with a "you are here" station, reads what needs attention, moves between colored lines in the sidebar, and asks the advisor on the right.
- FIRST VIEWPORT: Dashboard: greeting; the degree line across the page (finished stations filled cyan, a failed quarter red, this quarter a pulsing ring, planned stations hollow on a dashed line, graduation as a terminus ring); three tinted number tiles (cyan, green, gold); attention list with colored dots; chat with colored suggestion chips. Signature move: the degree line draws itself in once on load (about 900 ms, ease-out) and the current station pulses; everything else moves only to show state (200 ms).
- FORM: Challenger "Metro Map" (wayfinding-cartography-signage-midnight-transit-diagram), bolder re-roll round 1, won the weighing and was picked by the user. seed:e1ae6740f9c03045
- FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
