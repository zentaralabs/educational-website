/**
 * Small, independently source-checked application guides for existing,
 * impression/citation-bearing pages. These are not general provider rules.
 */
export const UWA_DEADLINE_SLUG = "university-of-western-australia";
export const UWA_DEADLINE_YEAR = 2027;
export const UWA_DEADLINE_SOURCE = "https://www.uwa.edu.au/study/how-to-apply/international-applicants";
export const UWA_DEADLINE_VERIFIED = "2026-12-26";
export const UWA_DEADLINE_COHORTS = [
  { label: "Offshore applicants from Nepal, India and other countries on UWA's specified list", semester1: "2026-12-21", semester2: "2027-05-17" },
  { label: "Offshore applicants from all other countries", semester1: "2027-01-11", semester2: "2027-06-07" },
  { label: "Domestic and onshore applicants", semester1: "2027-02-19", semester2: "2027-07-16" },
] as const;
export const UWA_DEADLINE_CAUTION =
  "Check UWA's official country list and your specific course. Some courses have earlier or different closing dates, and dates may change.";
export const UWA_DEADLINE_DESCRIPTION =
  "UWA 2027 Semester 2 deadlines: 17 May for Nepal, India and listed countries; 7 June other offshore; 16 July domestic/onshore. Course dates vary.";

export function isUwa2027DeadlinePage(slug: string, intakeYear: number): boolean {
  return slug === UWA_DEADLINE_SLUG && intakeYear === UWA_DEADLINE_YEAR;
}

export function formatUwaCohortDate(iso: string): string {
  return new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
}

function uwaCohortAnswer(semester: "semester1" | "semester2"): string {
  return UWA_DEADLINE_COHORTS.map((cohort) => `${cohort.label}: ${formatUwaCohortDate(cohort[semester])}`).join("; ") + ". " + UWA_DEADLINE_CAUTION;
}

export const UWA_2027_FAQ = [
  { q: "Which UWA Semester 2 application deadline applies to me in 2027?", a: uwaCohortAnswer("semester2") },
  { q: "What are UWA's Semester 1 application deadlines for 2027?", a: uwaCohortAnswer("semester1") },
  { q: "Do all UWA courses use these dates?", a: UWA_DEADLINE_CAUTION + " Confirm that your chosen course is available for your intended intake." },
  { q: "Can I apply after my applicable UWA deadline?", a: "Do not assume a late application will be accepted. Contact UWA about the specific course and intake, and allow time for the offer, enrolment and visa steps." },
];

export const UWA_2027_ITEM_LIST = UWA_DEADLINE_COHORTS.flatMap((cohort) => [
  `${cohort.label} — Semester 1: ${formatUwaCohortDate(cohort.semester1)}`,
  `${cohort.label} — Semester 2: ${formatUwaCohortDate(cohort.semester2)}`,
]).map((name, index) => ({ "@type": "ListItem", position: index + 1, name }));

export const MELBOURNE_POLYTECHNIC_APPLICATION = {
  slug: "melbourne-polytechnic",
  sourceUrl: "https://www.melbournepolytechnic.edu.au/students/international-students/how-to-apply-as-an-international-student/",
  agentUrl: "https://www.melbournepolytechnic.edu.au/students/international-students/education-agents/find-an-agent/",
  offshore: "Applicants outside Australia must apply through an authorised Melbourne Polytechnic education agent.",
  onshore: "Applicants currently in Australia may apply directly by email or through an authorised Melbourne Polytechnic education agent.",
  description: "Applying to Melbourne Polytechnic as an international student? Offshore applicants need an authorised agent. Onshore applicants may apply directly.",
} as const;

export const MELBOURNE_POLYTECHNIC_APPLICATION_FAQ =
  MELBOURNE_POLYTECHNIC_APPLICATION.offshore + " " + MELBOURNE_POLYTECHNIC_APPLICATION.onshore +
  " Confirm your course availability, entry requirements and documents before submitting an application.";

export const JULY_2027_COURSE_EXAMPLES = [
  {
    label: "Monash University — Bachelor of Engineering (Honours)",
    href: "/universities/monash-university/programs/bachelor-of-engineering-honours",
    sourceUrl: "https://www.monash.edu/study/courses/find-a-course/engineering-e3001?international=true",
    note: "February and July entry are listed. Biomedical engineering is not available for July entry; confirm your specialisation and exact application date.",
  },
  {
    label: "University of Sydney — Bachelor of Science",
    href: "/universities/university-of-sydney/programs/bachelor-of-science",
    sourceUrl: "https://www.sydney.edu.au/courses/courses/uc/bachelor-of-science.html",
    note: "February and August entry are listed. Sydney's mid-year intake is in August, not July. Confirm the course-specific deadline.",
  },
] as const;
