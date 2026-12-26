import { evaluateTerm } from "./academics";
import type { CalendarEvent, College, ProgramCategory } from "./college-types";
import { graduationSummary } from "./graduation";
import { approxTermEnd, nextTerms, termOrder } from "./terms";
import type { ImmigrationInfo, Term, TermStatus } from "./types";

// A personal summary of an F-1 student's status, CPT and OPT, from their
// record, plan and I-20. Pure: no database, no network, no AI. The rules
// come from Bellevue College International Education's pages (see
// src/data/colleges/bellevue-policies.ts).

export type Tone = "good" | "warning" | "bad" | "info";

export type F1Card = { tone: Tone; headline: string; details: string[] };

export type TimelineItem = { date: string; title: string; detail: string; tone: Tone };

export type F1Overview = {
  enrollment: F1Card;
  cpt: F1Card;
  opt: F1Card & { programEnd: string | null; windowOpens: string | null; windowCloses: string | null };
  timeline: TimelineItem[];
};

type Input = {
  college: College;
  programCategory: ProgramCategory;
  /** The record followed by planned terms, in order. */
  terms: Term[];
  immigration: ImmigrationInfo;
  calendar: CalendarEvent[];
  /** The program's total credits; undefined when its requirements aren't loaded. */
  totalCredits?: number;
};

/** Quarters of full-time study F-1 students need before CPT or OPT. */
export const ACADEMIC_YEAR_QUARTERS = 3;
const OPT_OPENS_BEFORE = 90;
/** Also the end of the 60-day grace period. */
const OPT_CLOSES_AFTER = 60;
/** International Education recommends applying at least 2 weeks before the 60 days end. */
const APPLY_BUFFER_DAYS = 14;
const PASSPORT_RENEW_MONTHS = 6;

export function iso(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function addDays(isoDate: string, days: number) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return iso(new Date(y, m - 1, d + days));
}

function addMonths(isoDate: string, months: number) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return iso(new Date(y, m - 1 + months, d));
}

/** Last day of a term: from the academic calendar when it's there, otherwise estimated. */
export function termEndDate(college: College, calendar: CalendarEvent[], term: string): string | null {
  const exact = calendar.find((e) => e.type === "term_end" && e.term === term)?.date;
  if (exact) return exact;
  const approx = approxTermEnd(college, term);
  return approx ? iso(approx) : null;
}

const isMainQuarter = (term: string) => !term.startsWith("Summer");

export function f1Overview(input: Input, today: Date): F1Overview {
  const { college, terms, immigration, calendar, programCategory } = input;
  const todayIso = iso(today);
  const dated = terms.filter((t) => termOrder(college, t.term) !== null);

  // ------------------------------------------------------------ This quarter
  const current = dated.find((t) => t.state === "current");
  let enrollment: F1Card;
  if (!current) {
    enrollment = {
      tone: "info",
      headline: "No current quarter in your record",
      details: [`Each fall, winter and spring you need ${college.fullTimeCredits}+ credits, with at least ${college.international.minInPersonCredits ?? 0} in person or hybrid.`],
    };
  } else {
    const { status, reasons } = evaluateTerm(current, college, true);
    enrollment = {
      tone: toneOf(status),
      headline: status === "bad" ? `${current.term} doesn't meet F-1 rules` : `${current.term} meets F-1 full-time rules`,
      details: status === "bad" ? [...reasons, "Talk to your International Advisor before the quarter starts."] : reasons,
    };
  }

  // ------------------------------------------------------------ CPT
  const fullTimeQuarters = dated.filter((t) => t.state === "completed" && isMainQuarter(t.term)).length;
  const yearDone = fullTimeQuarters >= ACADEMIC_YEAR_QUARTERS;
  let eligibleFrom: string | null = null;
  if (!yearDone) {
    // The quarter after the third fall/winter/spring quarter, counting from the record.
    const anchor = dated.filter((t) => t.state === "completed").at(-1)?.term ?? dated[0]?.term;
    if (anchor) {
      const ahead = nextTerms(college, anchor, 12);
      let needed = ACADEMIC_YEAR_QUARTERS - fullTimeQuarters;
      for (let i = 0; i < ahead.length && needed > 0; i++) {
        if (isMainQuarter(ahead[i])) needed--;
        if (needed === 0) eligibleFrom = ahead[i + 1] ?? null;
      }
    }
  }
  const transferOrCertificate = programCategory === "transfer_associate" || programCategory === "certificate";
  const cpt: F1Card = transferOrCertificate
    ? {
        tone: "warning",
        headline: "Probably not available for your program",
        details: [
          "Transfer degrees and certificates may not be eligible: the internship has to be required for graduation.",
          "Since Fall 2026, Bellevue College has paused CPT for internships that aren't required for every student.",
          "On-campus jobs are still possible with your International Advisor's approval.",
        ],
      }
    : {
        tone: yearDone ? "info" : "warning",
        headline: yearDone ? "Possible if your program requires an internship" : `Not yet${eligibleFrom ? `: earliest ${eligibleFrom}` : ""}`,
        details: [
          yearDone
            ? `You've finished ${fullTimeQuarters} full-time quarters, so the one-year requirement is met.`
            : `You need ${ACADEMIC_YEAR_QUARTERS} full-time quarters first; your record shows ${fullTimeQuarters}.`,
          "Since Fall 2026, CPT is approved only when the internship is required for every student in your program.",
          "Ask your International Advisor before accepting any offer.",
        ],
      };

  // ------------------------------------------------------------ OPT
  // Use the plan's last quarter only if there is a plan and it finishes the degree.
  const hasPlan = dated.some((t) => t.state === "planned");
  const finishes = graduationSummary(terms, input.totalCredits).onTrack !== false;
  const lastPlanned = hasPlan && finishes ? dated.at(-1) : undefined;
  const planEnd = lastPlanned ? termEndDate(college, calendar, lastPlanned.term) : null;
  const programEnd = planEnd ?? immigration.i20EndDate;
  const opens = addDays(programEnd, -OPT_OPENS_BEFORE);
  const closes = addDays(programEnd, OPT_CLOSES_AFTER);
  const applyBy = addDays(closes, -APPLY_BUFFER_DAYS);

  const optDetails: string[] = [];
  if (programCategory === "certificate") {
    optDetails.push("Certificates of Accomplishment and programs under one year don't qualify for OPT. Check with your International Advisor.");
  }
  if (programCategory === "transfer_associate") {
    optDetails.push("For the transfer degree, you'll also need the equivalent of a 20-credit concentration in the field you want to work in.");
  }
  optDetails.push(
    `Based on ${planEnd ? `your plan ending ${lastPlanned!.term}` : "your I-20 end date"}: apply between ${fmt(opens)} and ${fmt(closes)}.`,
    ...(planEnd ? [] : ["Make a plan on My Plan to see dates based on when you'll actually graduate."]),
    "USCIS takes about 75 to 90 days, so apply early in the window. Start planning a quarter before you graduate.",
  );
  if (planEnd && planEnd > immigration.i20EndDate) {
    optDetails.push(`Your plan ends after your I-20 end date (${fmt(immigration.i20EndDate)}). Ask about an I-20 extension before it ends.`);
  }
  const optTone: Tone = todayIso > closes ? "bad" : todayIso >= opens ? "warning" : "info";
  const opt = {
    tone: optTone,
    headline:
      todayIso > closes ? "Your OPT filing window has passed" : todayIso >= opens ? "Your OPT window is open: apply soon" : `Window opens ${fmt(opens)}`,
    details: optDetails,
    programEnd,
    windowOpens: opens,
    windowCloses: closes,
  };

  // ------------------------------------------------------------ Timeline
  const timeline: TimelineItem[] = [
    {
      date: addMonths(immigration.passportExpiry, -PASSPORT_RENEW_MONTHS),
      title: "Renew your passport by now",
      detail: `It expires ${fmt(immigration.passportExpiry)}. Renew at least 6 months before.`,
      tone: "warning",
    },
    ...(eligibleFrom && !transferOrCertificate
      ? [{ date: quarterStart(college, calendar, eligibleFrom), title: "Earliest CPT", detail: `${eligibleFrom}, if your program requires an internship.`, tone: "info" as Tone }]
      : []),
    { date: opens, title: "OPT window opens", detail: "Up to 90 days before your program ends.", tone: "info" },
    { date: programEnd, title: planEnd ? `Program ends (${lastPlanned!.term})` : "I-20 end date", detail: "Your 60-day grace period starts.", tone: "info" },
    ...(planEnd && planEnd !== immigration.i20EndDate
      ? [{ date: immigration.i20EndDate, title: "I-20 end date", detail: "Your studies must finish by then, or ask for an extension.", tone: "info" as Tone }]
      : []),
    { date: applyBy, title: "Apply for OPT by", detail: "Recommended: at least 2 weeks before the window closes.", tone: "warning" },
    { date: closes, title: "Grace period and OPT window end", detail: "Leave, transfer, change status or have OPT filed by now.", tone: "bad" },
  ];
  const seen = new Set<string>();
  const sorted = timeline
    .filter((t) => (seen.has(t.title + t.date) ? false : seen.add(t.title + t.date)))
    .sort((a, b) => a.date.localeCompare(b.date));

  return { enrollment, cpt, opt, timeline: sorted };
}

function quarterStart(college: College, calendar: CalendarEvent[], term: string) {
  const exact = calendar.find((e) => e.type === "term_start" && e.term === term)?.date;
  if (exact) return exact;
  const [name, year] = term.split(" ");
  return `${year}-${String(college.termStartMonths[name] ?? 1).padStart(2, "0")}-01`;
}

function toneOf(status: TermStatus): Tone {
  return status === "bad" ? "bad" : status === "warning" ? "warning" : "good";
}

function fmt(isoDate: string) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

