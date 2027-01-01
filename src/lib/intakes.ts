import type { FaqItem } from "@/lib/faq";

/**
 * Per-intake deadline hubs (/deadlines/{slug}). Each hub is an editorial
 * landing page that wraps the live per-university deadline table for one
 * intake: a "when to start" timeline, the February-versus-July decision,
 * a dated "what changed" log, and an FAQ. The master table itself is
 * queried live (listIntakeDeadlines) so it stays accurate; only the
 * surrounding copy lives here.
 *
 * Cloning for a future intake: copy an entry, change `slug`, `intakeName`,
 * `startWindow`, `deadlineTypes` stays ["Semester 1"] for a February intake
 * or ["Semester 2"] for a July one, rewrite the timeline dates, and point
 * `altIntake` at the sibling. Then add the slug to the sitemap.
 */

export type IntakeTimelineStep = {
  when: string;
  step: string;
  detail: string;
};

export type IntakeChangeLogEntry = {
  date: string;
  note: string;
};

export type IntakeHub = {
  slug: string;
  /** How the intake is written in prose, e.g. "February 2027". */
  intakeName: string;
  /** The deadline_type names whose rows belong to this intake. */
  deadlineTypes: string[];
  /** When courses in this intake actually start. */
  startWindow: string;
  /** The sibling intake for the "is this the right intake" section. */
  altIntake: { slug: string | null; name: string };
  metaTitle: string;
  metaDescription: string;
  intro: string[];
  /** The February-versus-July (or equivalent) decision framing. */
  decision: string[];
  timeline: IntakeTimelineStep[];
  /** Reverse-chronological; the newest entry is the most load-bearing. */
  whatChanged: IntakeChangeLogEntry[];
  faq: FaqItem[];
  sources: string[];
  publishedAt: string;
  lastVerified: string;
};

const FEBRUARY_2027: IntakeHub = {
  slug: "february-2027-intake",
  intakeName: "February 2027",
  deadlineTypes: ["Semester 1"],
  startWindow: "late February or early March 2027",
  altIntake: { slug: "july-2027-intake", name: "July 2027" },
  metaTitle: "February 2027 Intake Deadlines for Australian Universities",
  metaDescription:
    "Compare published and recommended February 2027 application dates for Australian universities, with course-specific caveats, planning steps and source links.",
  intro: [
    "Semester 1 usually starts in February or March. The University of Sydney lists 1 December 2026 as its standard international coursework closing date; ANU central admissions lists 31 December 2026, although some ANU colleges publish earlier dates. Check your specific course and any exceptions. For rolling admissions, apply early because places can fill.",
    "Use the table for published closing dates or approximate recommended apply-by months. Check the row’s source and your course page: earlier course and scholarship deadlines may apply. If you have not secured a place and prepared your visa documents, consider the mid-year intake instead.",
  ],
  decision: [
    "February (Semester 1) is the larger of the two intakes. Almost every course runs in it, scholarship rounds are fuller, and the academic year runs in step with the standard progression, so you are not joining a course mid-sequence. The trade-off is timing: to start in February 2027 you are applying, accepting, and lodging a student visa across the last quarter of 2026 and into January 2027, which is tight if you still need to sit an English test or assemble financial evidence.",
    "July (Semester 2) is the fallback and a sensible target in its own right. Fewer courses take a mid-year intake, and some structured programs only start in February, but the extra five to six months is often the difference between a rushed application and a strong one. If a February start means cutting corners on the Genuine Student statement or showing funds that only just appeared, a July start is usually the better decision.",
  ],
  timeline: [
    {
      when: "By September 2026",
      step: "Shortlist courses and sit your English test",
      detail:
        "Confirm each course is open to international students for Semester 1 2027 and is CRICOS registered. Book IELTS or PTE early; results can take up to two weeks and you may need to resit.",
    },
    {
      when: "September to December 2026",
      step: "Submit applications",
      detail:
        "Apply before any firm closing date, and as early as you can where admission is rolling. Postgraduate coursework and competitive courses close first. Applying to several universities at once is normal.",
    },
    {
      when: "October 2026 to January 2027",
      step: "Compare offers, accept and arrange OSHC",
      detail:
        "Read the offer conditions, fees and scholarship terms. Accept, pay any required deposit, obtain your Confirmation of Enrolment (CoE), and arrange paid Overseas Student Health Cover (OSHC) for the proposed visa period unless exempt.",
    },
    {
      when: "November 2026 to January 2027",
      step: "Lodge your student visa (subclass 500)",
      detail:
        "Lodge as soon as you have your CoE, OSHC evidence (unless exempt), and required documents. Check offshore/onshore eligibility and the current Home Affairs checklist. Offshore processing priority is set at lodgement and is not a guarantee of the decision or its timing.",
    },
    {
      when: "December 2026 to February 2027",
      step: "Plan travel, funds and housing",
      detail:
        "Plan funds and temporary accommodation. Wait for your visa outcome before committing to non-refundable travel; confirm your accommodation and orientation dates with the provider.",
    },
    {
      when: "Late February 2027",
      step: "Semester 1 starts",
      detail:
        "Attend orientation, complete enrolment, and give your university a residential address within seven days of arriving, which is a student visa condition.",
    },
  ],
  whatChanged: [
    { date: "1 January 2027", note: "Excluded online-only Australian Institute of Business from campus intakes after checking its Student visa eligibility with the provider." },
    {
      date: "25 December 2026",
      note: "Updated the application timeline: arrange OSHC and required evidence before lodging, distinguish processing priority from approval, and check course-specific dates before relying on the table.",
    },
    {
      date: "3 September 2026",
      note: "Page published. Deadline rows in the table below carry their own last-checked date; this log tracks changes to the guidance around them.",
    },
    {
      date: "14 November 2025",
      note: "Ministerial Direction 115 introduced three offshore student visa processing priorities. Check your provider and applicable category at lodgement; priority is not an approval criterion.",
    },
  ],
  faq: [
    {
      q: "Can I still apply for the February 2027 intake?",
      a: "Some courses may still accept applications, but others have already closed. Confirm availability and the exact deadline directly with the provider. Allow time for an offer, CoE, health cover and visa decision. If the remaining time is unrealistic, target the mid-year intake.",
    },
    {
      q: "Is the February or July intake better for international students?",
      a: "February is the main intake, with the widest choice of courses and fuller scholarship rounds, and it keeps you in step with the standard academic year. July is smaller but gives you more time to prepare a strong application and student visa. If a February start would force a rushed Genuine Student statement or thin financial evidence, July is the better choice.",
    },
    {
      q: "When should I lodge my student visa for a February 2027 start?",
      a: "Apply as early as eligible once you have your CoE, OSHC evidence unless exempt, and required documents. Check the current document checklist and processing priorities. A decision before your course starts is not guaranteed.",
    },
    {
      q: "Do all Australian universities have a fixed application deadline?",
      a: "No. Some universities publish firm coursework closing dates; other providers use rolling or course-specific deadlines. Our recommended dates are approximate planning guidance, not confirmed closing dates.",
    },
    {
      q: "What is a Confirmation of Enrolment and when do I get one?",
      a: "A Confirmation of Enrolment, or CoE, is the electronic document a university issues once you have accepted your offer and paid the required tuition deposit. You cannot lodge a student visa without it. For a February intake, most students receive their CoE between November 2026 and January 2027.",
    },
    {
      q: "Are scholarship deadlines the same as the application deadline?",
      a: "Not always. Many merit scholarships are assessed automatically from your admission application, so the application deadline is the effective one. Others need a separate form with its own, usually earlier, closing date. Check the scholarship page for each award you are targeting.",
    },
    {
      q: "How early can I apply for the February 2027 intake?",
      a: "Most universities open Semester 1 2027 applications around a year ahead, so from roughly early to mid 2026. Applying early is an advantage where admission is rolling, both for your place and for scholarship consideration, as long as your application and documents are complete.",
    },
  ],
  sources: [
    "https://www.studyaustralia.gov.au/en/plan-your-studies/how-to-apply-to-study-in-australia",
    "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500",
    "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-processing-times/visa-processing-priorities/student-visa",
    "https://immi.homeaffairs.gov.au/visas/web-evidentiary-tool",
    "https://www.sydney.edu.au/study/applying/application-dates.html",
    "https://study.anu.edu.au/apply/international-applications",
  ],
  publishedAt: "2026-09-03",
  lastVerified: "2027-01-01",
};

const JULY_2027: IntakeHub = {
  slug: "july-2027-intake",
  intakeName: "July 2027",
  deadlineTypes: ["Semester 2"],
  startWindow: "July or August 2027",
  altIntake: { slug: "february-2027-intake", name: "February 2027" },
  metaTitle: "July 2027 Intake Deadlines for Australian Universities",
  metaDescription:
    "Compare Australian university July–August 2027 intake deadlines, with published and recommended dates, source links and an international application timeline.",
  intro: [
    "The mid-year intake usually starts in July or August, depending on the university. ANU publishes 15 May 2027 for standard international Semester 2 coursework applications; the University of Sydney publishes 29 May 2027, with standard classes starting 2 August. Course-specific deadlines and availability vary.",
    "Use the table to compare published closing dates and recommended apply-by months. Aim to submit by March where feasible, or earlier if the course or scholarship requires it. A recommended date is planning guidance, not a university deadline or a guarantee that places remain.",
  ],
  decision: [
    "July (Semester 2) suits you if a February start would mean a rushed application or thin financial evidence, if you are finishing a qualification in late 2026 or early 2027, or if you missed the Semester 1 cut-off. The extra months are often the difference between a weak application and a strong one.",
    "The trade-offs: fewer courses take a mid-year intake, some structured programs (parts of medicine, some engineering and education degrees) only start in February, scholarship rounds can be smaller, and you may join a course slightly out of the standard unit sequence. Check that your specific course and any scholarship you want are open for Semester 2 before you commit to the timeline.",
  ],
  timeline: [
    {
      when: "By January 2027",
      step: "Shortlist courses and sit your English test",
      detail:
        "Confirm each course runs in Semester 2 2027, is open to international students, and is CRICOS registered. Book IELTS or PTE early.",
    },
    {
      when: "January to March 2027",
      step: "Submit applications",
      detail:
        "Apply before any firm closing date, and as early as you can where admission is rolling. Postgraduate coursework and competitive courses close first.",
    },
    {
      when: "February to May 2027",
      step: "Compare offers, accept and arrange OSHC",
      detail:
        "Read the offer conditions, pay any required deposit, obtain your CoE and arrange paid overseas student health cover (OSHC) for the proposed visa period before lodgement, unless exempt.",
    },
    {
      when: "March to May 2027",
      step: "Lodge your student visa (subclass 500)",
      detail:
        "Lodge once you have your CoE, OSHC evidence (unless exempt), and required documents. Check offshore/onshore eligibility before applying. Under MD115, offshore processing priority depends on the provider and applicable category at lodgement, not simply the intake date.",
    },
    {
      when: "May to July 2027",
      step: "Plan travel, funds and housing",
      detail:
        "Plan funds and temporary accommodation. Avoid non-refundable travel commitments until your visa is granted; confirm orientation dates with the provider.",
    },
    {
      when: "July to August 2027",
      step: "Semester 2 starts",
      detail:
        "Attend orientation, complete enrolment, and give your university a residential address within seven days of arriving, which is a student visa condition.",
    },
  ],
  whatChanged: [
    { date: "1 January 2027", note: "Excluded online-only Australian Institute of Business from campus intakes after checking its Student visa eligibility with the provider." },
    {
      date: "25 December 2026",
      note: "Updated the application timeline: arrange OSHC and required evidence before lodging, distinguish processing priority from approval, and check course-specific dates before relying on the table.",
    },
    {
      date: "3 September 2026",
      note: "Page published. Deadline rows in the table below carry their own last-checked date; this log tracks changes to the guidance around them.",
    },
    {
      date: "14 November 2025",
      note: "Ministerial Direction 115 introduced three offshore student visa processing priorities. Check your provider and applicable category at lodgement; priority is not an approval criterion.",
    },
  ],
  faq: [
    {
      q: "Can I still apply for the July 2027 intake?",
      a: "Many courses accept mid-year applications, but availability and deadlines vary. Check the specific course and apply well before its closing date to allow time for your offer, CoE, health cover and visa decision.",
    },
    {
      q: "Do all Australian courses have a July intake?",
      a: "No. Semester 2 is the smaller intake and not every course takes mid-year entry. Some structured programs, including parts of medicine and some engineering and education degrees, only start in February. Check that your specific course runs in Semester 2 before you plan around a July start.",
    },
    {
      q: "Is July or February a better intake for international students?",
      a: "February is the main intake, with the widest choice of courses and fuller scholarship rounds. July is smaller but gives you more time to prepare a strong application and student visa. If a February start would force a rushed Genuine Student statement or thin financial evidence, July is the better choice.",
    },
    {
      q: "When should I lodge my student visa for a July 2027 start?",
      a: "Aim for March to May if your course, offer and documents allow. Lodge once you have your CoE, OSHC evidence unless exempt, and required documents. The timing of a decision is not guaranteed.",
    },
    {
      q: "Do Australian universities publish a firm July deadline?",
      a: "Yes. ANU publishes 15 May 2027 and the University of Sydney 29 May 2027 for standard international coursework, subject to course-specific exceptions. A recommended apply-by month in our table is planning guidance only.",
    },
  ],
  sources: [
    "https://www.studyaustralia.gov.au/en/plan-your-studies/how-to-apply-to-study-in-australia",
    "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500",
    "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-processing-times/visa-processing-priorities/student-visa",
    "https://immi.homeaffairs.gov.au/visas/web-evidentiary-tool",
    "https://www.sydney.edu.au/study/applying/application-dates.html",
    "https://study.anu.edu.au/apply/international-applications",
  ],
  publishedAt: "2026-09-03",
  lastVerified: "2027-01-01",
};

export const INTAKE_HUBS: IntakeHub[] = [FEBRUARY_2027, JULY_2027];

export const INTAKE_HUB_SLUGS = INTAKE_HUBS.map((h) => h.slug);

export function getIntakeHub(slug: string): IntakeHub | undefined {
  return INTAKE_HUBS.find((h) => h.slug === slug);
}
