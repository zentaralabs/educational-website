/**
 * Source-checked search descriptions and application links for two existing
 * high-impression course URLs. Keep this small: never infer a year or annual
 * fee basis from duration, a university-wide fee, or a route slug alone.
 */
type CourseSearchRecord = {
  id: string;
  slug: string;
  name: string;
  cricos_code: string | null;
  duration_years: number | null;
  tuition_international: number | null;
  tuition_international_max: number | null;
  currency: string | null;
  intake_dates: string | null;
  source_url: string | null;
  last_verified_at: string | null;
  has_own_page: boolean;
};

export type PriorityCourseSearchDetails = {
  year: number;
  description: string;
  deadlineHref: string;
  deadlineLabel: string;
  sourceUrl: string;
};

const VERIFIED_YEAR = 2027;
const VERIFIED_ON = "2026-12-24";
const PILOTS = {
  "monash-university/bachelor-of-engineering-honours": {
    id: "7cb167ea-00e4-4ca2-bfaf-f36b64370bc1",
    name: "Bachelor of Engineering (Honours)",
    cricos: "001722B",
    duration: 4,
    fee: 63040,
    intakes: "February, July",
    sourceUrl: "https://www.monash.edu/study/courses/find-a-course/engineering-e3001?international=true",
    description: "Monash Engineering (Honours), 2027: A$63,040 per 48 credit points. Check maths and science prerequisites, specialisations and intake availability.",
    deadlineHref: "/universities/monash-university/deadlines",
    deadlineLabel: "Read Monash University international application dates",
  },
  "university-of-sydney/bachelor-of-science": {
    id: "6f57074a-7cad-4c66-b652-b643ff023b8c",
    name: "Bachelor of Science",
    cricos: "000719E",
    duration: 3,
    fee: 63600,
    intakes: "February, August",
    sourceUrl: "https://www.sydney.edu.au/courses/courses/uc/bachelor-of-science.html",
    description: "Sydney Bachelor of Science, 2027: A$63,600 indicative first-year tuition. Compare science majors, mathematics preparation and February/August entry.",
    deadlineHref: "/universities/university-of-sydney/deadlines",
    deadlineLabel: "Read University of Sydney international application dates",
  },
} as const;

export function getPriorityCourseSearchDetails(
  universitySlug: string,
  program: CourseSearchRecord,
  siteYear: number,
): PriorityCourseSearchDetails | null {
  const key = `${universitySlug}/${program.slug}`;
  const pilot = Object.prototype.hasOwnProperty.call(PILOTS, key)
    ? PILOTS[key as keyof typeof PILOTS]
    : null;
  // Fall back to ordinary metadata if the reviewed facts have since changed.
  // Retire the 2027 pilot automatically after the intake year.
  if (
    !pilot || siteYear > VERIFIED_YEAR || !program.has_own_page ||
    program.id !== pilot.id || program.name !== pilot.name ||
    program.cricos_code !== pilot.cricos || program.duration_years !== pilot.duration ||
    program.tuition_international !== pilot.fee || program.tuition_international_max != null ||
    program.currency !== "AUD" || program.intake_dates !== pilot.intakes ||
    program.source_url !== pilot.sourceUrl ||
    !program.last_verified_at || program.last_verified_at < VERIFIED_ON
  ) return null;

  return {
    year: VERIFIED_YEAR,
    description: pilot.description,
    deadlineHref: pilot.deadlineHref,
    deadlineLabel: pilot.deadlineLabel,
    sourceUrl: pilot.sourceUrl,
  };
}

export const PRIORITY_COURSE_DEADLINE_NOTE =
  "These are university-level dates, not a guarantee that your chosen course or specialisation is open. Confirm your exact intake and deadline on the";
