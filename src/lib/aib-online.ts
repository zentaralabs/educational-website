/** Provider-specific restriction verified 1 January 2027 against AIB and TEQSA.
 * AIB withdrew CRICOS in January 2019; online postgraduate education is valid
 * but not a Student visa intake, Australian-campus budget or migration pathway.
 */
export const AIB_SLUG = "australian-institute-of-business";
export const AIB_NAME = "Australian Institute of Business";
export const AIB_PROFILE = `/universities/${AIB_SLUG}`;
export const AIB_ABOUT = "https://www.aib.edu.au/about-us/";
export const AIB_REGISTER = "https://www.teqsa.gov.au/provider/australian-institute-business-pty-ltd";
export const AIB_MBA = "https://www.aib.edu.au/courses/online-mba/";
export const AIB_ENTRY = "https://www.aib.edu.au/courses/online-mba/mba-entry-requirements/";
export const AIB_FEES = "https://www.aib.edu.au/courses/online-mba/fees/";
export const AIB_APPLY = "https://www.aib.edu.au/study-with-us/how-to-apply/";
export const AIB_ONLINE_NOTICE = "AIB withdrew its CRICOS registration in January 2019. It delivers postgraduate education online and cannot enrol Australian Student visa holders.";

/** AIB's currently advertised courses are postgraduate; a stale undergraduate
 * row must not become an indexable online course or a fee/admissions claim. */
export function isAibUndergraduate(universitySlug: string | null | undefined, degreeLevel: string | null | undefined): boolean {
  return universitySlug === AIB_SLUG && degreeLevel === "Undergraduate";
}
