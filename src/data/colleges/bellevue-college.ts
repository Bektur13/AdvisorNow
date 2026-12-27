import type { CalendarEvent, College, Program, Source } from "@/lib/college-types";
import { parseCourseList } from "@/lib/courses";
import { BC_CATALOG_PROGRAMS, BC_CATALOG_YEAR } from "./bellevue-catalog";
import { BC_REQUIREMENTS, type GeneratedProgram } from "./bellevue-requirements";

export const BELLEVUE_COLLEGE: College = {
  id: "bellevue-college",
  name: "Bellevue College",
  emailDomains: ["bellevuecollege.edu"],
  termSystem: "quarter",
  terms: ["Winter", "Spring", "Summer", "Fall"],
  termStartMonths: { Winter: 1, Spring: 4, Summer: 7, Fall: 9 },
  fullTimeCredits: 12,
  international: {
    maxOnlineCoursesTowardFullTime: 1,
    // "A minimum of 12 credits with a minimum 7 credits in-person or hybrid" (International Education, Basic Regulations).
    minInPersonCredits: 7,
    summerOptional: true,
  },
  links: {
    catalog: "https://catalog.bellevuecollege.edu",
    calendar: "https://www.bellevuecollege.edu/studentcentral/calendar/",
    international: "https://www.bellevuecollege.edu/international/",
    advising: "https://www.bellevuecollege.edu/advising/",
  },
  advisingPhone: "(425) 564-2212",
};

// ---------------------------------------------------------------------------
// Academic calendar 2026-27
// ---------------------------------------------------------------------------

const CALENDAR_PDF: Source = {
  label: "Bellevue College 2026-27 Academic Calendar",
  url: "https://www.bellevuecollege.edu/wp-content/uploads/2026/07/2026-27-Academic-Calendar_small_PRINT-ONLY.pdf",
};
// The PDF marks holidays without naming them. These are Washington State's
// legal holidays (RCW 1.16.050), on which state colleges close.
const WA_HOLIDAYS: Source = {
  label: "Washington State legal holidays (RCW 1.16.050)",
  url: "https://app.leg.wa.gov/rcw/default.aspx?cite=1.16.050",
};

function quarter(
  term: string,
  start: string,
  finalsStart: string,
  end: string,
): CalendarEvent[] {
  return [
    { date: start, title: `${term} quarter begins`, type: "term_start", term, source: CALENDAR_PDF },
    { date: finalsStart, endDate: end, title: `${term} finals`, type: "finals", term, source: CALENDAR_PDF },
    { date: end, title: `${term} quarter ends`, type: "term_end", term, source: CALENDAR_PDF },
  ];
}

function holiday(date: string, name: string): CalendarEvent {
  return { date, title: `Holiday: ${name} (college closed)`, type: "holiday", source: WA_HOLIDAYS };
}

function campus(date: string, title: string, term: string): CalendarEvent {
  return { date, title, type: "campus", term, source: CALENDAR_PDF };
}

export const BELLEVUE_CALENDAR: CalendarEvent[] = [
  ...quarter("Summer 2026", "2026-07-06", "2026-08-19", "2026-08-19"),
  holiday("2026-07-03", "Independence Day (observed)"),

  campus("2026-09-16", "Opening Day", "Fall 2026"),
  ...quarter("Fall 2026", "2026-09-22", "2026-12-09", "2026-12-11"),
  holiday("2026-09-07", "Labor Day"),
  campus("2026-10-13", "Equity Professional Development Day", "Fall 2026"),
  holiday("2026-11-11", "Veterans Day"),
  holiday("2026-11-26", "Thanksgiving"),
  holiday("2026-11-27", "Native American Heritage Day"),
  campus("2026-12-08", "Student Success Day (special faculty hours)", "Fall 2026"),
  holiday("2026-12-25", "Christmas Day"),

  ...quarter("Winter 2027", "2027-01-04", "2027-03-23", "2027-03-25"),
  holiday("2027-01-01", "New Year's Day"),
  holiday("2027-01-18", "Martin Luther King Jr. Day"),
  campus("2027-02-11", "Campus Community Day", "Winter 2027"),
  holiday("2027-02-15", "Presidents' Day"),
  campus("2027-03-02", "Professional Development Day", "Winter 2027"),
  campus("2027-03-22", "Student Success Day (special faculty hours)", "Winter 2027"),

  ...quarter("Spring 2027", "2027-04-05", "2027-06-21", "2027-06-23"),
  campus("2027-04-20", "Campus Community Day", "Spring 2027"),
  holiday("2027-05-31", "Memorial Day"),
  campus("2027-06-17", "Student Success Day (special faculty hours)", "Spring 2027"),
  holiday("2027-06-18", "Juneteenth (observed)"),
  {
    date: "2027-06-20",
    endDate: "2027-06-27",
    title: "Commencement (tentative date, week of June 20)",
    type: "campus",
    term: "Spring 2027",
    source: CALENDAR_PDF,
  },

  ...quarter("Summer 2027", "2027-07-06", "2027-08-19", "2027-08-19"),
  holiday("2027-07-05", "Independence Day (observed)"),
];

/** Shown in the calendar until registration deadlines are loaded. */
export const BELLEVUE_MISSING_DATA = {
  title: "Registration, add/drop and withdrawal deadlines aren't loaded yet",
  detail:
    "They're published on Bellevue College's enrollment calendar, separate from the academic calendar.",
  url: BELLEVUE_COLLEGE.links.calendar,
};

// ---------------------------------------------------------------------------
// Associate in Arts & Sciences (AAS-DTA), 2025-26 Degree Completion Worksheet
// ---------------------------------------------------------------------------

const MATH_QSR = parseCourseList(
  "MATH 107, 130, 131, 132, 138, 141, 142, 148, 150, 151, 152, 153, 208, 238, 240, 254, 255, 270; PHIL 120",
);

const SOCIAL_SCIENCES = parseCourseList(`
  ANTH 100, 107, 108, 180, 204, 206, 208, 219, 220, 222, 224, 230, 232, 234, 235, 236;
  BUS 101;
  CMST 102, 230;
  CES 100, 104, 109, 115, 120, 121, 130, 140, 150, 170, 181, 200, 201, 210, 211, 257, 285, 286, 125, 263;
  ECON 100, 201, 202, 250, 260;
  GEOG 100, 102, 105, 123, 200, 250, 258;
  HIST 101, 102, 103, 120, 146, 147, 148, 150, 185, 205, 210, 212, 214, 223, 230, 236, 245, 246, 250, 261, 280;
  INTST 105, 123, 150, 200, 201, 202, 204, 227;
  PHIL 102, 112, 122, 160, 201, 206, 248, 260, 263, 265;
  POLS 101, 121, 122, 123, 125, 155, 160, 175, 201, 202, 203, 204, 206, 210, 220, 221, 222, 223, 227, 230, 250;
  PSYC 100, 109, 110, 200, 203, 205, 209, 210, 220, 225, 240, 250, 257, 260;
  SOC 101, 105, 122, 150, 201, 210, 215, 222, 230, 240, 244, 246, 248, 249, 250, 252, 253, 254, 255, 256, 257, 258, 260, 262, 264, 265, 268, 270, 275, 278
`);

const NATURAL_SCIENCES = parseCourseList(`
  ANTH 205, 215(L);
  ASTR 100, 101(L), 201(L);
  BIOL 100(L), 108(L), 112(L), 125, 135, 150(L), 160(L), 162(L), 211(L), 212(L), 213(L), 241(L), 242(L), 260(L), 275(L), 276(L);
  BOTAN 110(L), 113(L), 120(L);
  CHEM 100, 110(L), 121(L), 131(L), 140(L), 161(L), 162(L), 163(L), 261(L), 262(L), 263(L), 272(L), 275(L);
  ENVS 100, 105, 110, 150(L), 107(L);
  GEOG 108, 205, 206(L);
  GEOL 101(L), 103(L), 107, 208(L);
  METR 101, 102(L), 111;
  NUTR 100, 101;
  OCEA 101(L), 110;
  PHYS 100, 104(L), 105(L), 109(L), 114(L), 115(L), 116(L), 121(L), 122(L), 123(L), 225;
  PSYC 202
`);

const HUMANITIES = parseCourseList(`
  ANTH 208;
  ART 101, 103, 105, 110*, 111*, 112*, 120*, 121*, 150*, 151*, 153*, 154*, 201, 202, 203, 205, 206, 207, 208,
      221*, 222*, 230*, 235*, 240*, 242*, 245*, 247*, 253*, 254*, 260*, 261*, 280*, 281*;
  CMST 101, 115, 116, 119, 120, 121, 131, 132, 133, 134, 136, 138, 141, 143, 144, 145, 146, 151, 161, 163, 202,
      210, 216, 220, 250, 252, 260, 261, 280, 285;
  CES 100, 104, 115, 120, 121, 130, 140, 150, 170, 181, 200, 201, 210, 211, 257, 285, 286;
  DANCE 100, 130*, 131*, 140*, 141*, 151*, 152*, 170, 171, 202*, 203*;
  DRMA 101, 106, 141, 151*, 154*, 159*, 161*, 210, 212, 215, 224, 241, 251*, 252*, 254*, 256*, 270, 280*, 281*, 284*, 285*;
  ENGL 111, 112, 113, 114, 115, 210, 215, 219, 220, 221, 223, 224, 226, 228, 237, 238, 239, 244, 245, 246, 247,
      248, 249, 253, 254, 255, 260, 261, 266, 276, 279;
  HIST 101, 102, 103, 120, 146, 147, 148, 150, 185, 205, 210, 212, 214, 223, 230, 236, 245, 246, 250, 261, 280;
  HUMAN 205, 220;
  MUSC 100*, 101*, 102*, 103*, 105, 106*, 107, 109*, 110, 111, 112, 113, 114, 115, 116, 117, 118, 120*, 130*,
      131*, 132*, 135*, 136*, 137*, 140*, 143*, 150, 156, 157, 158, 165*, 200*, 203*, 205*, 206*, 210, 211, 212, 240*, 243*;
  PHIL 101, 102, 112, 115, 122, 145, 201, 206, 248, 260, 265, 267
`);

const LANGUAGES = parseCourseList(`
  ARAB 121, 122, 123;
  ASL 121, 122, 123, 221, 222, 223;
  CHIN 121, 122, 123, 221, 222, 223;
  FRCH 121, 122, 123, 131, 132, 133, 221, 222, 223, 231, 232, 233;
  GERM 121, 122, 123, 221, 222, 223;
  ITAL 121, 122, 123;
  JAPN 121, 122, 123, 221, 222, 223;
  SPAN 121, 122, 123, 221, 222, 223, 231, 232, 233
`);

const DIVERSITY = parseCourseList(`
  ANTH 100, 108, 180, 206, 208, 219, 220, 222, 224, 235; BA 180, 241; BUS 120, 241;
  CES 100, 104, 109, 115, 120, 140, 150, 170, 181, 200, 201, 210, 211, 234, 257; CJ 242;
  CMST 250, 252, 254, 280; EDUC 150, 240; ENGL 260, 261; HD 140; HIST 173, 185; INDES 255;
  INTST 150; MKTG 200; PHIL 102, 260, 265; POLS 210; PSYC 250;
  SOC 101, 105, 240, 249, 253, 254, 256, 257, 258, 262, 264, 278
`);

const DTA_WORKSHEET: Source = {
  label: "Associate in Arts & Sciences (DTA) Worksheet 2025-26",
  url: "https://www.bellevuecollege.edu/wp-content/uploads/2025/08/AssociateArtsScienceWorksheet_2025-26.pdf",
};

function catalogUrl(poid: number) {
  return `https://catalog.bellevuecollege.edu/preview_program.php?catoid=16&poid=${poid}`;
}

const AA_DTA_POID = 4953;

export const BELLEVUE_AA_DTA: Program = {
  id: "bc-aa-dta",
  collegeId: BELLEVUE_COLLEGE.id,
  name: "Associate in Arts and Sciences, AAS-DTA",
  category: "transfer_associate",
  catalogYear: "2025-26",
  catalogUrl: catalogUrl(AA_DTA_POID),
  totalCredits: 90,
  minGpa: 2.0,
  minResidentCredits: 30,
  source: DTA_WORKSHEET,
  diversityCourses: DIVERSITY.codes,
  requirements: [
    {
      id: "written-a",
      group: "Written Communication",
      name: "Written Communication A",
      credits: 5,
      courses: ["ENGL 101"],
    },
    {
      id: "written-b",
      group: "Written Communication",
      name: "Written Communication B",
      credits: 5,
      courses: ["ENGL 201", "ENGL 235", "ENGL 271", "ENGL 272"],
    },
    {
      id: "quantitative",
      name: "Quantitative / Symbolic Reasoning",
      credits: 5,
      courses: MATH_QSR.codes,
    },
    {
      id: "natural-sciences",
      name: "Natural Sciences",
      credits: 15,
      courses: [...NATURAL_SCIENCES.codes, ...MATH_QSR.codes],
      minSubjects: 2,
      labCourses: NATURAL_SCIENCES.labs,
      limits: [{ label: "Math / PHIL 120", courses: MATH_QSR.codes, maxCredits: 5 }],
      note: "Two different subjects, one course with a lab. At most 5 credits of math.",
    },
    {
      id: "humanities",
      name: "Humanities",
      credits: 15,
      courses: [...HUMANITIES.codes, ...LANGUAGES.codes],
      minSubjects: 2,
      limits: [
        { label: "Performance / skills courses", courses: HUMANITIES.starred, maxCredits: 5 },
        {
          label: "100-level foreign language",
          courses: LANGUAGES.codes.filter((c) => / 1\d\d$/.test(c)),
          maxCredits: 5,
        },
      ],
      note: "Two different subjects. At most 5 credits of performance courses.",
    },
    {
      id: "social-sciences",
      name: "Social Sciences",
      credits: 15,
      courses: SOCIAL_SCIENCES.codes,
      minSubjects: 2,
      note: "Two different subjects.",
    },
    {
      id: "electives",
      name: "Electives",
      credits: 30,
      courses: [],
      note: "Any college-level credits up to 90. At most 15 restricted (non-transfer) credits.",
    },
  ],
};

const CATALOG_SOURCE: Source = {
  label: `Bellevue College ${BC_CATALOG_YEAR} Catalog`,
  url: "https://catalog.bellevuecollege.edu/content.php?catoid=16&navoid=1105",
};

/** The AAS-DTA distribution lists that other programs point to ("Humanities from the AAS-DTA list"). */
const DTA_LISTS: Record<string, string[]> = {
  humanities: [...HUMANITIES.codes, ...LANGUAGES.codes],
  "social-sciences": SOCIAL_SCIENCES.codes,
  "natural-sciences": [...NATURAL_SCIENCES.codes, ...MATH_QSR.codes],
};

/** Turns a program parsed from its catalog page into the app's format. */
function fromCatalog(poid: number, name: string, category: Program["category"], g: GeneratedProgram): Program {
  const url = catalogUrl(poid);
  return {
    id: `bc-${poid}`,
    collegeId: BELLEVUE_COLLEGE.id,
    name,
    category,
    catalogYear: BC_CATALOG_YEAR,
    catalogUrl: url,
    totalCredits: g.totalCredits,
    minGpa: 2.0,
    minResidentCredits: g.minResidentCredits,
    approximate: g.approximate,
    diversityCourses: g.diversity ? DIVERSITY.codes : undefined,
    source: { label: `${name}, Bellevue College ${BC_CATALOG_YEAR} Catalog`, url },
    requirements: g.requirements.map((req) => {
      const courses =
        typeof req.courses === "string"
          ? [...new Set(req.courses.replace(/^@/, "").split("+").flatMap((list) => DTA_LISTS[list] ?? []))]
          : req.courses;
      const needsLab = /\blab\b/i.test(`${req.name} ${req.note ?? ""}`);
      const labCourses = needsLab ? NATURAL_SCIENCES.labs.filter((c) => courses.includes(c)) : [];
      return {
        id: req.id,
        name: req.name,
        credits: req.credits,
        courses,
        ...(req.minSubjects ? { minSubjects: req.minSubjects } : {}),
        ...(req.limits ? { limits: req.limits } : {}),
        ...(labCourses.length ? { labCourses } : {}),
        ...(req.note ? { note: req.note } : {}),
      };
    }),
  };
}

/** Programs with detailed requirements, by catalog id. The rest are listed from the catalog only. */
const DETAILED: Record<number, Program> = {
  ...Object.fromEntries(
    BC_CATALOG_PROGRAMS.filter((p) => BC_REQUIREMENTS[p.poid]).map((p) => [
      p.poid,
      fromCatalog(p.poid, p.name, p.category, BC_REQUIREMENTS[p.poid]),
    ]),
  ),
  [AA_DTA_POID]: BELLEVUE_AA_DTA,
};

/** Every program in the catalog, in catalog order. */
export const BELLEVUE_PROGRAMS: Program[] = BC_CATALOG_PROGRAMS.map(
  ({ poid, name, category }) =>
    DETAILED[poid] ?? {
      id: `bc-${poid}`,
      collegeId: BELLEVUE_COLLEGE.id,
      name,
      category,
      catalogYear: BC_CATALOG_YEAR,
      // Bellevue College requires a 2.00 GPA in the courses applied to any degree or certificate.
      minGpa: 2.0,
      requirements: [],
      catalogUrl: catalogUrl(poid),
      source: CATALOG_SOURCE,
    },
);
