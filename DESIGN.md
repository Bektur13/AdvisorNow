---
name: AdvisorNow
description: A student dashboard set like a metro map, in Bellevue College colors.
colors:
  rainy-night: "#162f57"
  brutus-blue: "#003d79"
  bulldog-silver: "#a7a9ac"
  fountain-cyan: "#00aeef"
  cyan-ink: "#00577a"
  cyan-tint: "#e2f6fd"
  beehive-gold: "#f2c01e"
  gold-ink: "#765600"
  gold-tint: "#fdf4d4"
  rain-garden-green: "#aab720"
  green-ink: "#4f5a06"
  green-tint: "#f2f6d6"
  line-sky: "#5b9be6"
  sky-tint: "#e8f0fb"
  ink: "#14203a"
  ink-muted: "#5a6478"
  paper: "#ffffff"
  panel: "#f5f7fb"
  hairline: "#e2e7ef"
  sidebar-muted: "#b9c7dd"
  lily-orange: "#e36f1e"
  lily-orange-text: "#a8480a"
  lily-orange-tint: "#fdf0e4"
  maple-red: "#c4122f"
  maple-red-text: "#b3102b"
  maple-red-tint: "#fcebee"
typography:
  page-title:
    fontFamily: "Source Sans 3, Myriad Pro, Arial, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  section-title:
    fontFamily: "Source Sans 3, Myriad Pro, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.4
  stat:
    fontFamily: "Source Sans 3, Myriad Pro, Arial, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1.25
    fontFeature: "tnum"
  card-title:
    fontFamily: "Source Sans 3, Myriad Pro, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.375
  body:
    fontFamily: "Source Sans 3, Myriad Pro, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
  body-sm:
    fontFamily: "Source Sans 3, Myriad Pro, Arial, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Source Sans 3, Myriad Pro, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  caption:
    fontFamily: "Source Sans 3, Myriad Pro, Arial, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.33
rounded:
  md: "9.6px"
  lg: "12px"
  xl: "16.8px"
  2xl: "21.6px"
  full: "9999px"
spacing:
  row: "14px"
  panel: "20px"
  section: "32px"
  page: "40px"
components:
  button-primary:
    backgroundColor: "{colors.brutus-blue}"
    textColor: "{colors.paper}"
    rounded: "{rounded.lg}"
    height: "32px"
  sidebar:
    backgroundColor: "{colors.rainy-night}"
    textColor: "{colors.sidebar-muted}"
  stat-tile-cyan:
    backgroundColor: "{colors.cyan-tint}"
    textColor: "{colors.cyan-ink}"
    rounded: "{rounded.xl}"
    padding: "16px 20px"
  stat-tile-gold:
    backgroundColor: "{colors.gold-tint}"
    textColor: "{colors.gold-ink}"
    rounded: "{rounded.xl}"
    padding: "16px 20px"
  stat-tile-green:
    backgroundColor: "{colors.green-tint}"
    textColor: "{colors.green-ink}"
    rounded: "{rounded.xl}"
    padding: "16px 20px"
  status-perfect:
    backgroundColor: "{colors.green-tint}"
    textColor: "{colors.green-ink}"
    rounded: "{rounded.full}"
  status-warning:
    backgroundColor: "{colors.lily-orange-tint}"
    textColor: "{colors.lily-orange-text}"
    rounded: "{rounded.full}"
  status-bad:
    backgroundColor: "{colors.maple-red-tint}"
    textColor: "{colors.maple-red-text}"
    rounded: "{rounded.full}"
  chat-bubble-student:
    backgroundColor: "{colors.brutus-blue}"
    textColor: "{colors.paper}"
    rounded: "{rounded.2xl}"
    padding: "8px 14px"
---

# Design System: AdvisorNow

## Overview

**North star: your degree is a route.** AdvisorNow is set like a metro map in Bellevue College's own colors. Every page is a colored line, the student's quarters are stations, and "You are here" is always obvious. It stays a calm, readable student dashboard first (Notion is the bar for calm); the map supplies color, a little motion and one signature: the degree line.

Key characteristics:
- A Rainy Night Blue sidebar like an enamel map, with each page marked by its line color.
- One leading line color per page from BC's secondary palette: Dashboard cyan, Calendar gold, My Plan green, Policies sky blue.
- Tinted tiles and chips in line colors with dark same-hue text, never grey on grey.
- Brutus Blue for actions; Maple Red and Day Lily Orange only for problems and warnings.
- Motion that shows state: the degree line draws in once, the current station pulses, everything else moves in 200 to 300 ms.

## Colors

### Primary
- **Brutus Blue** (`brutus-blue`): buttons, links, focus, the student's chat bubbles, the "You are here" station ring.
- **Rainy Night Blue** (`rainy-night`): the sidebar, the phone top bar and the sign-in panel.

### Secondary
The page lines. Each sets `--line`, `--line-ink` and `--line-soft` through `data-line` on the shell (or on any element, such as a tile):
- **Fountain Cyan** (`fountain-cyan` / `cyan-ink` / `cyan-tint`): Dashboard.
- **Beehive Gold** (`beehive-gold` / `gold-ink` / `gold-tint`): Academic Calendar.
- **Rain Garden Green** (`rain-garden-green` / `green-ink` / `green-tint`): My Plan, and the "Perfect" state.
- **Sky** (`line-sky` / `brutus-blue` / `sky-tint`): Policies.

### Tertiary
- **Day Lily Orange** for warnings and holidays; **Fall Maple Red** for problems, failed quarters and visa deadlines.

### Neutral
- `ink`, `ink-muted`, `paper` for the work area, `panel` behind the account card and chat, `hairline` for borders, `sidebar-muted` for sidebar text.

### Named Rules
**The One Line Per Page Rule.** Each page leads with one line color; other line colors appear only in small doses (stat tiles, chat chips, the sidebar markers). This keeps BC's "one or two secondary colors" guidance true screen by screen.

**The Dark Ink Rule.** Gold and green are never text on a light ground (BC's rule). Tiles and chips use the matching `-ink` color on the `-tint`; the bright color is only for lines, dots and markers.

**The Status Rule.** Green means fine, orange means check this, red means fix this. Line colors never stand in for status.

## Typography

Source Sans 3 everywhere (the open-source sibling of BC's Myriad Pro), tabular figures for all numbers.

### Hierarchy
- `page-title` once per page; `section-title` inside pages; `stat` on tiles (bold); `card-title` for panels; `body` and `body-sm` (sidebar items, chat, attention details) for content; `label` for hints; `caption` for station notes ("You are here", "Retake"). Sentence case; the only capitals are short weekday labels on calendar dates.

## Layout

Three columns on laptops: 15rem sidebar, the page, 21rem account and chat. Below 1024px the side columns become drawers opened from the Rainy Night top bar. Pages sit in a centered column with 40px padding and 32px between sections. The degree line sits near the top of the Dashboard and above the quarters on My Plan, and scrolls sideways on narrow screens, starting at "You are here".

## Elevation & Depth

Flat. Depth comes from the dark sidebar, tinted tiles and hairline borders. Shadows appear only on open drawers and as a soft line-colored glow under a hovered chat chip.

## Shapes

12px corners on panels and buttons, 16 to 22px on tiles, the route box and chat bubbles; full pills for status badges, chips and sidebar line markers; circles for stations.

## Components

- **Degree line:** solid line in the page color up to the current quarter, dashed after it; filled stations for finished quarters (red if failed, orange if warning), a white station with a pulsing blue ring for this quarter, hollow stations for planned ones, and a heavy ink ring for graduation.
- **Sidebar item:** icon, label and a small pill in the page's line color that grows when hovered and is longest when active.
- **Stat tile:** tinted in a line color with ink text; Dashboard uses cyan, green, sky and gold.
- **Attention list:** one bordered list, round tinted icons (red, orange, or the page line for info).
- **Status badge:** Perfect (green), Warning (orange), Bad (red).
- **Chat:** student bubbles Brutus Blue, advisor bubbles white; suggestion chips tinted in the four line colors, lifting slightly on hover.
- **Sign-in panel:** Rainy Night with four line colors meeting at an interchange, drawn in once.

## Do's and Don'ts

- Do keep every shadcn/Radix component and style it with the theme tokens and `data-line`.
- Do keep motion to the degree line, the current station and short state changes, and switch it all off under reduced motion.
- Don't put gold or green text on a light ground; use the ink colors.
- Don't use line colors to mean status, or more than one leading line color on a page.
- Don't add colors outside BC's palette, gradients, glass or purple "AI" accents, or sparkle icons for AI actions.
- Don't use small all-caps labels above headings.
