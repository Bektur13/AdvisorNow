import type { PolicyTopic, Source } from "@/lib/college-types";

// Bellevue College policies in plain words. Every rule here comes from the
// sources listed with it; anything not in a source is left out. Rules change,
// so each topic records when its sources were checked.

const CHECKED = "2026-12-26";

const intl = (path: string, label: string): Source => ({
  label: `BC International Education: ${label}`,
  url: `https://www.bellevuecollege.edu/international/current-students/${path}/`,
});
const BASIC_REGS = intl("basic-regulations", "Basic Regulations and Maintaining Status");
const CPT_PAGE = intl("cpt", "Curricular Practical Training (CPT)");
const OPT_PAGE = intl("opt", "Optional Practical Training (OPT)");
const F1_RULES: Source = {
  label: "Federal F-1 rules, 8 CFR 214.2(f)",
  url: "https://www.ecfr.gov/current/title-8/chapter-I/subchapter-B/part-214/section-214.2#p-214.2(f)",
};
const USCIS_OPT: Source = {
  label: "USCIS: Optional Practical Training for F-1 students",
  url: "https://www.uscis.gov/working-in-the-united-states/students-and-exchange-visitors/optional-practical-training-opt-for-f-1-students",
};
const STANDING: Source = { label: "BC Policy 3200P: Academic Standing (Procedures)", url: "https://www.bellevuecollege.edu/policies/id-3200p/" };
const REPEAT: Source = { label: "BC Policy 3010: Course Repeat", url: "https://www.bellevuecollege.edu/policies/id-3010/" };
const WITHDRAWAL: Source = { label: "BC Policy 2450: Official Withdrawal", url: "https://www.bellevuecollege.edu/policies/id-2450/" };
const REFUNDS: Source = { label: "BC Tuition and Fee Refunds", url: "https://www.bellevuecollege.edu/admissions-aid/tuition-fees/refunds/" };
const SAP: Source = {
  label: "BC Financial Aid: Satisfactory Academic Progress",
  url: "https://www.bellevuecollege.edu/admissions-aid/financial-aid/receiving-aid/academic-progress/",
};
const GETTING_STARTED: Source = { label: "BC Getting Started (residency status)", url: "https://www.bellevuecollege.edu/admissions-aid/getting-started/" };
const RESIDENCY_LAW: Source = { label: "Washington law, RCW 28B.15.012", url: "https://app.leg.wa.gov/rcw/default.aspx?cite=28B.15.012" };
const FAFSA: Source = { label: "Federal Student Aid: FAFSA", url: "https://studentaid.gov/h/apply-for-aid/fafsa" };
const WASFA: Source = { label: "Washington Student Achievement Council: WASFA", url: "https://wsac.wa.gov/wasfa" };
const CALENDAR: Source = { label: "BC Academic Calendar", url: "https://www.bellevuecollege.edu/studentcentral/calendar/" };

export const BELLEVUE_POLICIES: PolicyTopic[] = [
  // ---------------------------------------------------------------- F-1
  {
    id: "f1-full-time",
    title: "Staying in F-1 status: full-time enrollment",
    audience: "international",
    category: "status",
    summary: "To keep F-1 status you must be enrolled full-time every fall, winter and spring, and most of it must be in person.",
    points: [
      "Take at least 12 credits each fall, winter and spring quarter.",
      "At least 7 of those credits must be in person or hybrid.",
      "Under federal rules, only one online class each term counts toward full-time.",
      "Summer is your vacation quarter once you've finished a full academic year (three quarters). You can take classes, but you don't have to.",
      "Make normal progress toward your degree before your I-20 end date. If you need more time, ask your International Advisor about an extension before it ends.",
      "Never drop below full-time without your International Advisor's approval first.",
    ],
    askExample: "Is my schedule this quarter enough to keep my F-1 status?",
    keywords: ["credits", "online", "hybrid", "in person", "vacation", "summer", "maintain status"],
    sources: [BASIC_REGS, F1_RULES],
    checked: CHECKED,
  },
  {
    id: "f1-documents",
    title: "Passport, visa, I-20 and travel",
    audience: "international",
    category: "status",
    summary: "Your documents must stay valid, and you need a travel signature on your I-20 before you travel abroad.",
    points: [
      "Renew your passport at least 6 months before it expires. A visa renewal can take two months or more.",
      "Get your International Advisor's travel signature on your I-20 before you travel outside the U.S. and plan to come back to study.",
      "Bring your passport, F-1 visa and I-20 every time you enter the U.S.",
      "Report a change of address or phone number within 10 days: update it in ctcLink (My Profile, then Contact Info) and email your International Advisor.",
      "Keep your I-20 accurate: your program and education level must match what you're studying.",
    ],
    askExample: "My passport expires soon. What should I do before I travel?",
    keywords: ["passport", "visa", "travel signature", "address", "I-20", "SEVIS"],
    sources: [BASIC_REGS],
    checked: CHECKED,
  },
  {
    id: "f1-on-campus-work",
    title: "Working on campus",
    audience: "international",
    category: "work",
    summary: "F-1 students can work on campus, within an hour limit, but only after an International Advisor approves it.",
    points: [
      "Meet with your International Advisor before you start any job, on or off campus.",
      "Federal rules allow up to 20 hours a week of on-campus work while classes are in session, and full-time during breaks and your vacation quarter.",
      "Off-campus work needs separate authorization (CPT or OPT). Working without it can end your F-1 status.",
      "Stop on-campus work when you finish your studies at Bellevue College, even if an OPT application is pending.",
    ],
    askExample: "Can I work on campus while I study, and how many hours?",
    keywords: ["job", "employment", "hours", "on-campus"],
    sources: [BASIC_REGS, F1_RULES, OPT_PAGE],
    checked: CHECKED,
  },
  {
    id: "f1-cpt",
    title: "CPT: internships during your studies",
    audience: "international",
    category: "work",
    summary:
      "Curricular Practical Training lets you do an internship while you study, when the internship is part of your program. Bellevue College paused most CPT approvals starting Fall 2026.",
    points: [
      "Update (Fall 2026): after new federal SEVP guidance, Bellevue College paused CPT for programs where the internship is an elective. Only internships required for every student in the program can be approved for now.",
      "If your program lets you choose between a Capstone and an Internship, F-1 students must take the Capstone while the pause lasts.",
      "You must have been enrolled full-time for one full academic year (three consecutive quarters) at the college level.",
      "The internship must be required for graduation and directly related to your major. The Associate in Arts and Sciences (transfer degree) and certificates may not be eligible.",
      "You must register for your program's internship or practicum course (or an EXPRL course) to earn credit.",
      "CPT is approved for one employer, one quarter at a time. Part-time CPT means under 20 hours a week.",
      "Never start an internship, paid or unpaid, before your International Advisor approves it.",
      "12 months or more of full-time CPT ends your OPT eligibility. Part-time CPT doesn't affect OPT.",
    ],
    steps: [
      "Get an internship offer letter on company letterhead. It must say the internship is for practical training and list the dates, address, position, hours and a hiring manager's signature.",
      "Ask your International Advisor for the CPT Request Form and fill in the student section.",
      "Meet your program advisor to confirm the internship is part of your major.",
      "Meet an Experiential Learning Coordinator (Center for Career Connections) about registering for the internship course.",
      "Submit the form at least two weeks before the internship starts, then pick up your new I-20.",
    ],
    askExample: "Can I do CPT with my degree, and when would I be eligible?",
    keywords: ["internship", "curricular practical training", "work", "practicum", "EXPRL", "pause"],
    sources: [CPT_PAGE, F1_RULES],
    checked: CHECKED,
  },
  {
    id: "f1-opt",
    title: "OPT: working after you finish",
    audience: "international",
    category: "work",
    summary:
      "Optional Practical Training lets you work in the U.S. for 12 months in your field after you finish your degree. Timing matters: apply early.",
    points: [
      "12 months of OPT per degree level. You don't need a job offer to apply.",
      "You must have been enrolled full-time for one academic year (three quarters) by the OPT start date.",
      "Certificates of Accomplishment and programs under one year don't qualify.",
      "Associate in Arts and Sciences (transfer) students with no specific major also need the equivalent of a 20-credit concentration in the field they want to work in, such as BUS, ECON or ART.",
      "Apply as early as 90 days before your program end date, and no later than 60 days after. USCIS review takes about 75 to 90 days, so applying late can cost you OPT time.",
      "Your application must reach USCIS within 30 days of the date your OPT I-20 is issued, or it's denied.",
      "You can work only after your EAD card arrives and its start date has passed.",
      "During OPT, report your job and any changes within 10 days in the SEVP Portal. You can be unemployed for up to 90 days in total.",
      "The 24-month STEM extension requires a STEM bachelor's degree and an E-Verify employer, so an associate degree alone doesn't qualify.",
      "Avoid leaving the U.S. while your application is pending.",
    ],
    steps: [
      "Plan at least one quarter before you graduate, and talk to your International Advisor.",
      "Complete the OPT Request in the International Student Portal.",
      "Get your I-20 with the OPT recommendation.",
      "Prepare Form I-765 in your USCIS online account and share the PDF with your advisor to review.",
      "Pay the fee (listed as $470 online) and submit it.",
    ],
    askExample: "When should I apply for OPT, based on my graduation date?",
    keywords: ["optional practical training", "EAD", "I-765", "work after graduation", "STEM", "unemployment"],
    sources: [OPT_PAGE, USCIS_OPT, F1_RULES],
    checked: CHECKED,
  },
  {
    id: "f1-after-program",
    title: "When your program ends: grace period, transfer or OPT",
    audience: "international",
    category: "status",
    summary: "After you finish, you have a limited time to leave, transfer to another school, apply for OPT or change status.",
    points: [
      "If you kept your status and finished your program, you may stay up to 60 days afterward.",
      "If you withdraw early with your International Advisor's approval, the grace period is up to 15 days.",
      "If your status ends because you didn't maintain it, there is no grace period.",
      "During the grace period you can prepare to leave, transfer to a new school, apply for post-completion OPT or change status.",
      "Avoid travel to Canada or Mexico during the grace period unless you're leaving for home.",
      "Moving on to a university? Ask your International Advisor about the SEVIS transfer and how it fits with OPT before you decide.",
      "Note: the Department of Homeland Security is changing how F-1 'duration of status' works, so grace periods may change. Check with International Education.",
    ],
    askExample: "I'm graduating soon. Should I transfer or apply for OPT?",
    keywords: ["grace period", "60 days", "transfer", "university", "graduation", "duration of status"],
    sources: [BASIC_REGS],
    checked: CHECKED,
  },

  // ---------------------------------------------------------------- Residents
  {
    id: "residency-tuition",
    title: "Washington residency for tuition",
    audience: "domestic",
    category: "money",
    summary: "Washington residents pay much lower tuition. Your residency status for tuition is decided from your application.",
    points: [
      "Bellevue College decides your residency for tuition from your admission application. Your welcome email shows the result.",
      "If you think it's wrong, contact the college's residency office.",
      "In general, Washington law asks that you've lived in Washington for 12 months before the quarter starts, mostly for reasons other than school. There are other ways to qualify, including for some students regardless of immigration status.",
      "Time spent mainly as a student usually doesn't count toward the 12 months.",
    ],
    askExample: "How do I know if I pay resident tuition?",
    keywords: ["resident", "in-state", "out-of-state", "tuition", "domicile", "12 months"],
    sources: [GETTING_STARTED, RESIDENCY_LAW],
    checked: CHECKED,
  },
  {
    id: "financial-aid-apply",
    title: "Applying for financial aid (FAFSA or WASFA)",
    audience: "domestic",
    category: "money",
    summary: "One application each year puts you in line for federal and Washington state aid, including the Washington College Grant.",
    points: [
      "File the FAFSA, or the WASFA if you can't or prefer not to file the FAFSA (for example, because of immigration status). Don't file both.",
      "Either one automatically considers you for the Washington College Grant. There's no separate application.",
      "Washington College Grant awards depend on your income, family size and program.",
      "Apply every year. The 2027-28 FAFSA and WASFA opened October 1, 2026.",
      "Dependent students need a parent to sign.",
    ],
    askExample: "Which should I file, the FAFSA or the WASFA?",
    keywords: ["FAFSA", "WASFA", "grant", "Washington College Grant", "aid", "scholarship"],
    sources: [FAFSA, WASFA],
    checked: CHECKED,
  },
  {
    id: "financial-aid-sap",
    title: "Keeping your financial aid (Satisfactory Academic Progress)",
    audience: "domestic",
    category: "money",
    summary: "To keep receiving aid you must keep your GPA up, finish most of your credits, and graduate within a credit limit.",
    points: [
      "Keep at least a 2.0 cumulative GPA.",
      "Complete at least 67% of the credits you attempt.",
      "Finish your degree within 150% of the credits it requires.",
      "Full-time students (12+ credits) who complete only 8 to 11 credits get a warning; 7 or fewer cancels aid.",
      "A quarter GPA below 2.0 gives a warning; a second one in a row cancels aid.",
      "If your aid is cancelled you can appeal with the Appeal for Financial Aid Reinstatement form, by the first day of the quarter for priority review. There's no limit on appeals.",
      "Withdrawing from all your classes can mean paying aid back.",
    ],
    askExample: "If I fail a class, will I lose my financial aid?",
    keywords: ["SAP", "aid", "67%", "warning", "probation", "appeal", "cancel"],
    sources: [SAP, REFUNDS],
    checked: CHECKED,
  },

  // ---------------------------------------------------------------- Everyone
  {
    id: "academic-standing",
    title: "Academic standing: if your GPA drops below 2.0",
    audience: "all",
    category: "academics",
    summary: "Bellevue College has four steps when your cumulative GPA stays below 2.0. Each step clears once your cumulative GPA is back to 2.0.",
    points: [
      "Level 1, Academic Concern: after your first quarter with a cumulative GPA below 2.0. It's a heads-up; there's nothing to appeal.",
      "Level 2, Academic Intervention: after a second quarter with both cumulative and quarter GPA below 2.0. You must complete a workshop, class or other step before you can register again.",
      "Level 3, Credit Restriction: after a third such quarter. You're limited to 8 credits a quarter (10 after two quarters at 2.0+). You can appeal with the Credit Restriction appeal form.",
      "Level 4, Academic Dismissal: after a fourth such quarter. You can't register for one year (four quarters), unless an appeal with an advisor-signed education plan is approved.",
      "International Education students are among those exempt from dismissal, but a credit limit below 12 would conflict with F-1 full-time rules, so talk to your International Advisor early.",
    ],
    askExample: "My GPA dropped below 2.0. What happens next?",
    keywords: ["probation", "GPA", "dismissal", "concern", "intervention", "restriction", "2.0"],
    sources: [STANDING],
    checked: CHECKED,
  },
  {
    id: "course-repeat",
    title: "Repeating a course",
    audience: "all",
    category: "academics",
    summary: "You can retake a course to raise your grade. Only your highest grade counts in your GPA.",
    points: [
      "You can repeat any course to improve your skills, grade and GPA.",
      "For letter-graded courses taken at Bellevue College, only the highest grade counts in your cumulative GPA. The other attempt stays on your transcript with a repeat note.",
      "You can take a course at most three times, unless the catalog says otherwise.",
      "You pay tuition each time you take the course.",
      "Other colleges may count repeats differently, so check before you transfer.",
    ],
    askExample: "If I retake CS 212, will my F still count in my GPA?",
    keywords: ["retake", "repeat", "failed", "F grade", "GPA"],
    sources: [REPEAT],
    checked: CHECKED,
  },
  {
    id: "withdrawal-refunds",
    title: "Dropping classes, withdrawals and refunds",
    audience: "all",
    category: "enrollment",
    summary: "To get money back you must drop by the refund deadline on the academic calendar. Withdrawing later still affects your grades and aid.",
    points: [
      "You can officially withdraw during the deadlines on the academic and enrollment calendar.",
      "Refunds depend on when you drop. Check the academic calendar for each quarter's refund deadlines. Summer and classes with unusual dates are prorated.",
      "Refunds have a $10 processing fee and take two to three weeks. They go back to your original payment method.",
      "After the deadline, a full refund is possible only for medical reasons or some military service situations, by appeal.",
      "If financial aid paid your tuition, the Financial Aid Office must approve any refund, and you may owe aid back.",
      "F-1 students: talk to your International Advisor before dropping below 12 credits.",
    ],
    askExample: "What happens if I drop a class after the quarter starts?",
    keywords: ["drop", "withdraw", "refund", "W grade", "deadline", "medical"],
    sources: [WITHDRAWAL, REFUNDS, CALENDAR],
    checked: CHECKED,
  },
];
