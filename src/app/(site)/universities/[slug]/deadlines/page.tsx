import { AibOnlineGuide } from "@/features/universities/AibOnlineGuide";
import { AIB_SLUG, AIB_NAME, AIB_ONLINE_NOTICE } from "@/lib/aib-online";
import Link from "next/link";
import { SydneyDeadlinesGuide } from "@/features/universities/SydneyDeadlinesGuide";
import { isUwa2027DeadlinePage, UWA_2027_FAQ, UWA_2027_ITEM_LIST, UWA_DEADLINE_COHORTS, UWA_DEADLINE_CAUTION, UWA_DEADLINE_DESCRIPTION, UWA_DEADLINE_SOURCE, UWA_DEADLINE_VERIFIED, formatUwaCohortDate } from "@/features/universities/targeted-application-guidance";
import { SYDNEY_DEADLINE_SLUG, SYDNEY_DEADLINE_YEAR, SYDNEY_FAQ } from "@/features/universities/sydney-deadlines";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { DeadlineTable } from "@/components/site/DeadlineTable";
import { VuPolytechnicDates } from "@/features/universities/VuPolytechnicDates";
import { VU_POLYTECHNIC_SLUG, VU_POLYTECHNIC_FAQ } from "@/features/universities/vu-polytechnic-dates";
import { FaqSection } from "@/components/site/FaqSection";
import { VerifiedInline } from "@/components/site/VerifiedInline";
import { WhyTrust } from "@/components/site/WhyTrust";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { formatDeadlineDateLong } from "@/lib/deadline-status";
import { DEADLINE_PAGE_INDEXED, MELBOURNE_DEADLINE_SLUG as MELBOURNE_SLUG, MELBOURNE_DEADLINE_ENTRY_YEAR as MELBOURNE_ENTRY_YEAR } from "@/lib/deadline-detail";
import { faqJsonLd, RMIT_APPLICATION_FEE_NOTE, RMIT_SLUG } from "@/lib/faq";
import { formatCurrency } from "@/lib/format";
import { INTAKE_YEAR } from "@/lib/site-config";
import {
  getPublishedDeadlinesForUniversity,
  getPublishedScholarshipsForUniversity,
  getPublishedUniversity,
  listPublishedUniversitySlugs,
} from "@/lib/queries/public-universities";
import { getPublishedProgramsForUniversity } from "@/lib/queries/public-programs";
import { JsonLd } from "@/lib/json-ld";
import { composeTitle, pageMetadata } from "@/lib/page-metadata";

export const revalidate = 3600;

const FLINDERS_SLUG = "flinders-university";
const FLINDERS_APPLY_SOURCE = "https://www.flinders.edu.au/international/apply/how-to-apply";
const FLINDERS_AGENT_SOURCE = "https://www.flinders.edu.au/international/apply/how-to-apply/apply-through-registered-agent";
const FLINDERS_RESEARCH_SOURCE = "https://www.flinders.edu.au/international/apply/apply-research-degree/how-to-apply";
const FLINDERS_SCHOLARSHIP_SOURCE = "https://www.flinders.edu.au/international/apply/scholarships/academic";
const FLINDERS_AGENT_ANSWER = "Flinders requires applicants who are citizens of listed countries, including Nepal, India, Bangladesh and Pakistan, and who are applying from outside Australia, to submit through a registered Flinders agent. Check its current list; Australian Year 12 applicants have a separate application route.";
const MELBOURNE_UNDERGRAD_URL = "https://study.unimelb.edu.au/how-to-apply/undergraduate-study/international-applications/applications";
const MELBOURNE_GRAD_URL = "https://study.unimelb.edu.au/how-to-apply/graduate-coursework-study/international-applications/applications";
const MELBOURNE_FEE_ANSWER =
  "New direct international applicants generally pay a non-refundable A$154 per application. Check the University of Melbourne’s exemption rules before paying.";
const MELBOURNE_FAQ = [
  {
    q: "When is the University of Melbourne application deadline for international students?",
    a: "For direct undergraduate applications, start-year 2027 closed on 30 November 2026. The listed deadline for mid-year 2027 is 31 May 2027 where July entry is available. Graduate coursework dates vary by course and faculty.",
  },
  {
    q: "Can I apply to the University of Melbourne after the deadline?",
    a: "The university may consider late applications if places remain, but this is not guaranteed. Some courses, including those requiring auditions, set earlier strict deadlines. Check your particular course before submitting a late application.",
  },
  {
    q: "Can I apply to the University of Melbourne with Nepal Grade 12?",
    a: "Applicants with an overseas secondary qualification normally use the university’s direct application route. Nepal’s NEB Grade 12 is not named on the published recognised qualifications list; the university assesses unlisted qualifications when you apply. Confirm your course prerequisites, documents and English requirements before paying the application fee.",
  },
  {
    q: "Do I need an education agent for graduate coursework?",
    a: "Applicants who last studied in Nepal may generally apply directly. The university has different document-verification rules for some applicants who last studied elsewhere, including those who completed tertiary study in India. Check its authorised agent guidance based on where you studied, not just your citizenship.",
  },
  {
    q: "How much does it cost to apply to the University of Melbourne?",
    a: MELBOURNE_FEE_ANSWER,
  },
];

function MelbourneDeadlinesGuide() {
  const linkClass = "font-medium text-status-open underline underline-offset-2";
  return (
    <section aria-labelledby="melbourne-dates" className="mt-6">
      <div className="rounded-xl border border-line bg-mist px-5 py-4">
        <p className="font-body text-xs font-semibold tracking-wide text-slate uppercase">
          Direct international undergraduate · mid-year 2027
        </p>
        <p className="mt-1 font-display text-2xl font-semibold text-ink sm:text-3xl">
          <time dateTime="2027-05-31">31 May 2027</time>
        </p>
        <p className="mt-1 font-body text-sm text-slate">
          Only for degrees that offer July entry. Postgraduate dates vary by course.
        </p>
      </div>
      <div className="mt-6 space-y-4 font-body text-base leading-relaxed text-ink">
        <h2 id="melbourne-dates" className="font-display text-xl font-semibold">
          Application dates for 2027 entry
        </h2>
        <div className="overflow-x-auto rounded-xl border border-line">
          <table className="w-full min-w-[25rem] border-collapse text-left text-sm">
            <thead className="bg-mist text-slate">
              <tr>
                <th scope="col" className="px-3 py-3">Application route</th>
                <th scope="col" className="px-3 py-3">Start-year 2027</th>
                <th scope="col" className="px-3 py-3">Mid-year 2027</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-line">
                <th scope="row" className="px-3 py-3 font-medium">Direct international undergraduate</th>
                <td className="px-3 py-3"><time dateTime="2026-11-30">30 Nov 2026</time></td>
                <td className="px-3 py-3"><time dateTime="2027-05-31">31 May 2027</time></td>
              </tr>
              <tr className="border-t border-line">
                <th scope="row" className="px-3 py-3 font-medium">International graduate coursework</th>
                <td className="px-3 py-3">Check your course</td>
                <td className="px-3 py-3">Check your course</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-sm text-slate">
          Sources: <a className={linkClass} href={MELBOURNE_UNDERGRAD_URL}>Undergraduate application dates</a>
          {" · "}<a className={linkClass} href={MELBOURNE_GRAD_URL}>Graduate application dates</a>.
          {" "}The start-year undergraduate date has passed. Some degrees have earlier cut-offs.
        </p>
        <h3 className="font-display text-lg font-semibold">Applying from Nepal</h3>
        <p>
          If you completed Nepal’s NEB Grade 12, use Melbourne’s direct international
          undergraduate application route. That is an application method, not a guarantee of
          direct entry. NEB is not named on the university’s published
          {" "}<a className={linkClass} href="https://study.unimelb.edu.au/how-to-apply/undergraduate-study/recognised-vce-equivalent-qualifications">recognised qualifications list</a>.
          {" "}Unlisted qualifications are assessed individually when you apply; a foundation
          pathway may be necessary. Check your preferred degree’s subject and English requirements
          and ask the university what documents it needs before paying.
          {" "}<a className={linkClass} href="https://study.unimelb.edu.au/how-to-apply/undergraduate-study/international-applications/entry-requirements">Entry requirements</a>
          {" · "}<a className={linkClass} href="https://study.unimelb.edu.au/support/contact">Contact Future Students</a>.
        </p>
        <p>
          For a direct undergraduate application, list up to three course preferences in one
          submission, in your preferred order. Once the university can offer your highest
          eligible preference, it does not assess the remaining choices. Do not submit duplicate
          applications; multiple separate submissions may hold up assessment. The standard
          non-refundable fee for new direct international applicants is A$154 per application
          unless exempt.
          {" "}<a className={linkClass} href={MELBOURNE_UNDERGRAD_URL}>Application instructions</a>
          {" · "}<a className={linkClass} href="https://study.unimelb.edu.au/how-to-apply/fees/application-fee">Fee and exemptions</a>.
        </p>
        <p>
          If you are completing Australian Year 12 (even overseas) or the IB Diploma in
          Australia or New Zealand, the start-year application is normally through VTAC, with
          different dates. For mid-year entry these applicants apply directly to Melbourne.
          {" "}<a className={linkClass} href="https://vtac.edu.au/dates.html">VTAC dates</a>.
        </p>
        <h3 className="font-display text-lg font-semibold">Graduate coursework and earlier course deadlines</h3>
        <p>
          Choose your exact course, open its How to apply tab and select the international
          applicant information. Check the application deadline and any separate portfolio,
          interview or document requirements before choosing an intake. The Melbourne School
          of Design publishes a 30 April deadline for its international graduate coursework
          July intake; this is faculty guidance, not a university-wide postgraduate deadline.
          {" "}<a className={linkClass} href="https://msd.unimelb.edu.au/study-with-us/how-to-apply">Design faculty dates</a>.
        </p>
        <p>
          Applicants who most recently studied in Nepal can generally lodge graduate
          coursework applications directly. The university has separate verification rules
          for some applicants who studied in other countries, including those who completed
          tertiary study in India. Check its
          {" "}<a className={linkClass} href="https://study.unimelb.edu.au/how-to-apply/authorised-education-agent">authorised agent requirements</a>
          {" "}before assuming a direct application is permitted.
        </p>
        <p>
          Creative courses can close far earlier than general dates. For example, the
          Bachelor of Fine Arts (Music Theatre) required a 2027 start-year course
          application and audition submission by 28 September 2026. That round has closed.
          {" "}<a className={linkClass} href="https://study.unimelb.edu.au/how-to-apply/creative-application-requirements/bachelor-of-fine-arts-music-theatre-auditions-and-interviews">Music Theatre application timeline</a>.
        </p>
        <div className="rounded-xl border border-line bg-mist p-4">
          <h3 className="font-display text-lg font-semibold">Before you apply for July 2027</h3>
          <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm">
            <li>Confirm your course offers a mid-year intake and save its own closing date.</li>
            <li>Collect transcripts, proof of prerequisites, English results and any additional documents.</li>
            <li>Check scholarship deadlines separately from your admission deadline.</li>
            <li>Allow time for your offer, acceptance, Confirmation of Enrolment and visa process.</li>
          </ol>
          <p className="mt-3 text-sm">
            Standard mid-year orientation runs 19–23 July 2027 and teaching begins 26 July.
            These are calendar dates, not deadlines for admission.
            {" "}<a className={linkClass} href="https://www.unimelb.edu.au/dates/future">University calendar</a>.
          </p>
        </div>
        <p className="text-xs text-slate">
          Official university sources checked 23 December 2026. Verify course-specific dates
          and requirements again before submitting your application.
        </p>
      </div>
    </section>
  );
}



export async function generateStaticParams() {
  const slugs = await listPublishedUniversitySlugs();
  return slugs.map((slug) => ({ slug }));
}

async function load(slug: string) {
  const university = await getPublishedUniversity(slug);
  if (!university || university.country?.code !== "AU") return null;
  const [rawDeadlines, programs, scholarships] = await Promise.all([
    getPublishedDeadlinesForUniversity(university.id),
    getPublishedProgramsForUniversity(university.id),
    getPublishedScholarshipsForUniversity(university.id),
  ]);
  const deadlines = slug === VU_POLYTECHNIC_SLUG ? [] : rawDeadlines;
  if (deadlines.length === 0 && slug !== VU_POLYTECHNIC_SLUG) return null;
  return { university, deadlines, programs, scholarships };
}

type LevelSummary = {
  level: string;
  count: number;
  tuition: [number, number] | null;
  ielts: [number, number] | null;
  currency: string;
};

/** Per degree level: how many published programs, and the real min-max of
 *  the listed international tuition and IELTS overall across them. Only
 *  figures actually stored on program rows; nothing is estimated. */
function summariseLevels(
  programs: Awaited<ReturnType<typeof getPublishedProgramsForUniversity>>,
  fallbackCurrency: string,
): LevelSummary[] {
  const byLevel = new Map<string, typeof programs>();
  for (const p of programs) {
    const key = p.degree_level?.name;
    if (!key) continue;
    byLevel.set(key, [...(byLevel.get(key) ?? []), p]);
  }
  const range = (xs: number[]): [number, number] | null =>
    xs.length ? [Math.min(...xs), Math.max(...xs)] : null;
  return [...byLevel.entries()]
    .map(([level, ps]) => ({
      level,
      count: ps.length,
      tuition: range(
        ps.map((p) => p.tuition_international).filter((n): n is number => n != null && n > 0),
      ),
      ielts: range(ps.map((p) => p.ielts_overall).filter((n): n is number => n != null)),
      currency: ps.find((p) => p.currency)?.currency ?? fallbackCurrency,
    }))
    .sort((a, b) => b.count - a.count);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug === AIB_SLUG) return pageMetadata({ title: `${AIB_NAME}: Online applications`, description: AIB_ONLINE_NOTICE, path: `/universities/${slug}/deadlines`, type: "article", robots: { index: false, follow: true } });
  const data = await load(slug);
  if (!data) return {};
  const { university } = data;
  const isMelbourne = slug === MELBOURNE_SLUG;
  const isSydney = slug === SYDNEY_DEADLINE_SLUG;
  const year = isMelbourne ? MELBOURNE_ENTRY_YEAR : isSydney ? SYDNEY_DEADLINE_YEAR : slug === VU_POLYTECHNIC_SLUG ? 2027 : INTAKE_YEAR;
  const title = composeTitle(`${university.name} Deadlines ${year}`, [
    "International Students",
  ]);
  const description = isUwa2027DeadlinePage(slug, INTAKE_YEAR) ? UWA_DEADLINE_DESCRIPTION : slug === VU_POLYTECHNIC_SLUG ? "International VU TAFE course intake examples and how to confirm your application closing date." : isMelbourne
    ? "University of Melbourne 2027 international application deadlines: 31 May for eligible direct undergraduate July entry, course-specific graduate dates, and how to apply from Nepal."
    : isSydney
      ? "University of Sydney 2027 international application deadlines: 29 May for August coursework entry, scholarship offer deadlines, application fee and applying from Nepal."
      : slug === FLINDERS_SLUG
        ? "Flinders University 2027 application planning dates, course-specific closures, registered agent requirements for offshore applicants and scholarship guidance."
        : `When to apply to ${university.name} as an international student for the ${year} intakes: closing dates by degree level, how the intakes work, and how early to lodge for a student visa.`;
  return pageMetadata({
    title,
    description,
    path: `/universities/${slug}/deadlines`,
    type: "article",
    ...(DEADLINE_PAGE_INDEXED.has(slug)
      ? {}
      : { robots: { index: false, follow: true } }),
  });
}

export default async function UniversityDeadlinesPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug === AIB_SLUG) return <AibOnlineGuide deadlines />;
  const data = await load(slug);
  if (!data) notFound();
  const { university, deadlines, programs, scholarships } = data;
  const name = university.name;
  const isMelbourne = slug === MELBOURNE_SLUG;
  const isSydney = slug === SYDNEY_DEADLINE_SLUG;
  const isVuPolytechnic = slug === VU_POLYTECHNIC_SLUG;
  const isUwa = isUwa2027DeadlinePage(slug, INTAKE_YEAR);
  const isFlinders = slug === FLINDERS_SLUG;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const levels = summariseLevels(programs, university.currency ?? "AUD");
  const topSubjects = [
    ...programs
      .reduce((m, p) => {
        if (p.subject?.name) m.set(p.subject.name, (m.get(p.subject.name) ?? 0) + 1);
        return m;
      }, new Map<string, number>())
      .entries(),
  ]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([n]) => n);
  const nextScholarships = scholarships
    .filter((sch) => (!sch.deadline_date || new Date(sch.deadline_date) >= today) &&
      !(isSydney && sch.name.toLowerCase().includes("vice-chancellor") && sch.name.toLowerCase().includes("international")))
    .slice()
    .sort((a, b) => (a.deadline_date ?? "9999").localeCompare(b.deadline_date ?? "9999"))
    .slice(0, 5);

  // Lead with a published closing date where one exists, and otherwise with
  // our own recommendation. A university without a firm date used to fall
  // through to "Rolling admissions", which answered "when should I apply?"
  // with nothing at all.
  const upcoming = deadlines
    .filter((d) => new Date(d.deadline_date) >= today)
    .sort((a, b) => a.deadline_date.localeCompare(b.deadline_date));
  const next =
    upcoming.find((d) => d.date_kind === "closing_date") ?? upcoming[0];
  const nextIsPublished = next?.date_kind === "closing_date";
  const allRolling = deadlines.every((d) => d.is_rolling);

  const intakeTypes = [
    ...new Set(deadlines.map((d) => d.deadline_type?.name).filter(Boolean)),
  ] as string[];

  // RMIT's fee is country-conditional, not a flat figure (see faq.ts), so it
  // gets its own note instead of reading university.application_fee.
  const feeAnswer =
    isUwa
      ? "UWA publishes a non-refundable A$150 international application fee for both direct applications and applications lodged by an agent. The application is processed after successful payment."
      : isFlinders
        ? "Confirm any current application charge with Flinders or its registered agent before submitting. A universal fee-free policy is not verified."
        : slug === RMIT_SLUG
          ? RMIT_APPLICATION_FEE_NOTE
          : university.application_fee != null
        ? university.application_fee === 0
          ? `No. ${name} does not charge international students an application fee when you apply directly or through an authorised agent. Third-party application platforms may add their own service fee.`
          : `${name} charges a non-refundable application fee of about ${formatCurrency(university.application_fee, "AUD")} per application, payable when you submit online. Some universities waive this for applications lodged through an authorised agent, so check before you pay.`
        : null;

  // The seed appends the same university-wide guidance to every deadline
  // row (only the intake month differs). On a page that is nothing but the
  // deadline table that repeats badly, so normalise the intake reference,
  // dedupe, and show the guidance once below the table instead of per-row.
  const guidance = isFlinders ? [
    "The international coursework application page does not list a universal closing date and warns that courses with limited places can close without notice. Check your chosen course and intake before submitting.",
    "The university's 12-week recommendation is published for its higher degree by research application route. It is not a confirmed coursework closing date.",
    FLINDERS_AGENT_ANSWER,
  ] : [
    ...new Set(
      deadlines
        .map((d) => d.notes)
        .filter((n): n is string => Boolean(n))
        .map((n) =>
          n.replace(
            /for the [A-Za-z]+( or [A-Za-z]+)? \d{4}( \(Term \d\))? intake/gi,
            "for your intended intake",
          ),
        ),
    ),
  ];

  const source =
    deadlines.find((d) => d.source_url && !/^https?:\/\/[^/]+\/?$/.test(d.source_url))
      ?.source_url ?? university.website_url ?? null;

  const verifiedAt =
    deadlines
      .map((d) => d.last_verified_at)
      .filter((d): d is string => Boolean(d))
      .sort()
      .at(-1) ?? university.last_verified_at;

  const nextIntake = next?.deadline_type?.name
    ? ` (${next.deadline_type.name})`
    : "";

  const answer = isFlinders
    ? `We have not verified a university-wide closing date for every Flinders international coursework application. ${next ? `For ${next.deadline_type?.name ?? "the next intake"}, aim to apply ${formatDeadlineDateLong(next.deadline_date, next.date_kind)}; this is our planning recommendation, not a published deadline. ` : ""}Limited-place courses may close without notice, so check your chosen course directly.`
    : !next
    ? `${name} runs fixed intakes rather than one hard deadline. Apply about three to four months before your intended intake; later applications are often still accepted while places and visa-processing time remain.`
    : nextIsPublished
      ? `The closing date for international applications to ${name} for its next intake${nextIntake} is ${formatDeadlineDateLong(next.deadline_date, next.date_kind)}. Individual courses can close earlier.`
      : allRolling
        ? `${name} assesses international applications on a rolling basis rather than to a single published closing date. For a ${INTAKE_YEAR} start, aim to apply ${formatDeadlineDateLong(next.deadline_date, next.date_kind)}, and no later than about three months before your intake, to leave time for the offer, Confirmation of Enrolment, and student visa.`
        : `${name} does not publish a single closing date for international applications. For its next intake${nextIntake} we recommend applying ${formatDeadlineDateLong(next.deadline_date, next.date_kind)}, roughly three to four months ahead; later applications are often still accepted while places and visa-processing time remain.`;

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Universities", href: "/universities" },
    { label: name, href: `/universities/${slug}` },
    { label: "Deadlines" },
  ];

  const faq = isVuPolytechnic ? VU_POLYTECHNIC_FAQ : isMelbourne ? MELBOURNE_FAQ : isSydney ? SYDNEY_FAQ : isUwa ? [...UWA_2027_FAQ, ...(feeAnswer ? [{ q: `How much does it cost to apply to ${name}?`, a: feeAnswer }] : [])] : [
    {
      q: `When is the ${name} application deadline for international students?`,
      a: answer,
    },
    {
      q: `Can I apply to ${name} after the deadline?`,
      a: isFlinders
        ? "Do not assume a later application will be considered. Flinders warns that available places are limited for some courses and applications can close without notice. Ask the university about your specific course and intake."
        : allRolling
        ? `Often, yes. ${name} assesses applications on a rolling basis, so there is no single cut-off to miss. If places remain in your course and there is enough time to arrange a student visa before the intake starts, a late application is usually still considered. Competitive and quota courses (medicine, some design and health programs) are the exception and do close firmly.`
        : nextIsPublished
          ? `Possibly, but do not plan on it. ${name} publishes a closing date, and individual courses can close earlier. If places remain and there is time to arrange a student visa, a late application may still be considered. Competitive and quota courses (medicine, some design and health programs) close firmly.`
          : `Often, yes. ${name} does not publish one hard closing date for every course. If places remain in your course and there is enough time to arrange a student visa before the intake starts, a late application is usually still considered. Competitive and quota courses close firmly.`,
    },
    {
      q: `What intakes does ${name} have?`,
      a: intakeTypes.length
        ? `${name} takes international students for ${
            intakeTypes.length === 1
              ? "one intake"
              : `${intakeTypes.length} intakes`
          }: ${new Intl.ListFormat("en").format(intakeTypes)}. Not every course is available in every intake, so check the course page.`
        : `Check the ${name} course pages for the intakes available in your program.`,
    },
    {
      q: `How early should I apply to ${name}?`,
      a: `${
        next
          ? `For ${name}'s next intake${nextIntake}, the ${nextIsPublished ? "published" : "recommended"} date is ${formatDeadlineDateLong(next.deadline_date, next.date_kind)}. `
          : ""
      }Three to four months before your intended intake is the usual advice, and earlier for competitive courses or if you are from a country where the student visa takes longer to process.${
        nextScholarships.length
          ? ` ${name} lists ${nextScholarships.length === 1 ? "a scholarship" : `${scholarships.length} scholarships`} with their own deadlines, so check those too.`
          : ""
      }`,
    },
    ...(isFlinders ? [{
      q: "Can I apply directly to Flinders University from Nepal?",
      a: FLINDERS_AGENT_ANSWER,
    }] : []),
    ...(feeAnswer
      ? [{ q: `How much does it cost to apply to ${name}?`, a: feeAnswer }]
      : []),
  ];

  const jsonLd: Record<string, unknown>[] = [
    breadcrumbJsonLd(breadcrumbs),
    faqJsonLd(faq),
    ...(!isVuPolytechnic ? [{
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: `${name} application deadlines`,
      itemListElement: isUwa
        ? UWA_2027_ITEM_LIST
        : isMelbourne
        ? [
            { "@type": "ListItem", position: 1, name: "Direct international undergraduate start-year 2027 — 30 November 2026" },
            { "@type": "ListItem", position: 2, name: "Direct international undergraduate mid-year 2027 — 31 May 2027" },
          ]
        : isSydney
          ? [
              { "@type": "ListItem", position: 1, name: "Standard international coursework February 2027 – 1 December 2026" },
              { "@type": "ListItem", position: 2, name: "Standard international coursework August 2027 – 29 May 2027" },
            ]
          : deadlines.map((d, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: [d.deadline_type?.name, d.degree_level?.name]
          .filter(Boolean)
          .join(" "),
      })),
    }] : []),
  ];

  return (
    <main className="mx-auto w-full max-w-2xl px-6 pt-8 pb-16">
      {jsonLd.map((block, i) => (
        <JsonLd key={i} data={block} />
      ))}

      <Breadcrumbs items={breadcrumbs} />

      <h1 className="page-title">
        {name} application deadlines {isMelbourne ? MELBOURNE_ENTRY_YEAR : isSydney ? SYDNEY_DEADLINE_YEAR : isVuPolytechnic ? 2027 : INTAKE_YEAR}
      </h1>

      {isVuPolytechnic ? <div className="mt-6"><VuPolytechnicDates /></div> : isMelbourne ? <MelbourneDeadlinesGuide /> : isSydney ? <SydneyDeadlinesGuide /> : <>
      {isUwa ? (
        <section className="mt-6 rounded-xl border border-line bg-mist/40 p-4 sm:p-5">
          <h2 className="font-display text-xl font-semibold text-ink">Which application date applies to you?</h2>
          <p className="mt-2 text-sm text-slate">University of Western Australia publishes different 2027 deadlines depending on where you are applying from.</p>
          <div className="mt-4 overflow-x-auto rounded-lg border border-line">
            <table className="w-full min-w-[27rem] border-collapse text-left text-sm">
              <caption className="sr-only">2027 UWA application deadlines by applicant group</caption>
              <thead className="bg-mist text-ink">
                <tr><th scope="col" className="p-3">Applicant group</th><th scope="col" className="p-3">Semester 1</th><th scope="col" className="p-3">Semester 2</th></tr>
              </thead>
              <tbody>
                {UWA_DEADLINE_COHORTS.map((cohort) => (
                  <tr key={cohort.label} className="border-t border-line align-top">
                    <th scope="row" className="p-3 text-left font-medium text-ink">{cohort.label}</th>
                    <td className="p-3 text-slate"><time dateTime={cohort.semester1}>{formatUwaCohortDate(cohort.semester1)}</time></td>
                    <td className="p-3 font-semibold text-ink"><time dateTime={cohort.semester2}>{formatUwaCohortDate(cohort.semester2)}</time></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-slate">{UWA_DEADLINE_CAUTION}</p>
          <a href={UWA_DEADLINE_SOURCE} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-medium text-status-open underline underline-offset-2">Check UWA&rsquo;s official country list and application dates ↗</a>
          <VerifiedInline date={UWA_DEADLINE_VERIFIED} source={UWA_DEADLINE_SOURCE} />
        </section>
      ) : <>
      {/* The date is the whole reason for this page, so it leads as a display
          figure rather than sitting mid-sentence in the prose below. When the
          university has no firm date we say so here instead of inventing one. */}
      <div className="mt-6 rounded-xl border border-line bg-mist px-5 py-4">
        <p className="font-body text-xs font-semibold tracking-wide text-slate uppercase">
          {!next
            ? "How applications close"
            : nextIsPublished
              ? "Next deadline"
              : "Recommended"}
        </p>
        <p className="mt-1 font-display text-2xl font-semibold text-ink sm:text-3xl">
          {!next ? (
            "Fixed intakes, no single deadline"
          ) : nextIsPublished ? (
            <time dateTime={next.deadline_date}>
              {formatDeadlineDateLong(next.deadline_date, next.date_kind)}
            </time>
          ) : (
            `Apply by ${formatDeadlineDateLong(next.deadline_date, next.date_kind)}`
          )}
        </p>
        {next?.deadline_type?.name && (
          <p className="mt-1 font-body text-sm text-slate">
            {next.deadline_type.name}
            {next.degree_level && ` · ${next.degree_level.name}`}
            {!nextIsPublished && " · our guidance, not a published date"}
          </p>
        )}
      </div>

      <p className="mt-4 rounded-md border border-ink/15 bg-ink/[0.02] px-4 py-3 font-body text-base text-ink">
        {answer}
      </p>

      <div className="mt-8">
        <DeadlineTable
          items={deadlines.map((d) => ({
            id: d.id,
            label: [d.deadline_type?.name, d.degree_level?.name]
              .filter(Boolean)
              .join(" · "),
            deadlineDate: d.deadline_date,
            isRolling: d.is_rolling,
            dateKind: d.date_kind,
          }))}
        />
      </div>

      <VerifiedInline date={verifiedAt} source={source} />
      </>}

      {feeAnswer && (
        <div className="mt-4 flex flex-col gap-2 rounded-xl border border-line bg-mist p-4">
          <h2 className="font-body text-xs font-semibold tracking-wide text-slate uppercase">
            {name} application fee
          </h2>
          <p className="font-body text-sm leading-relaxed text-ink">
            {feeAnswer}
          </p>
        </div>
      )}

      {!isUwa && guidance.length > 0 && (
        <div className="mt-4 flex flex-col gap-2 rounded-xl border border-line bg-mist p-4">
          <h2 className="font-body text-xs font-semibold tracking-wide text-slate uppercase">
            How {name} handles application dates
          </h2>
          {guidance.map((g) => (
            <p key={g} className="font-body text-sm leading-relaxed text-ink">
              {g}
            </p>
          ))}
          {isFlinders && (
            <p className="font-body text-sm text-slate">
              Official sources checked 30 December 2026:{" "}
              <a href={FLINDERS_APPLY_SOURCE} className="underline underline-offset-2">International coursework applications</a>
              {" · "}<a href={FLINDERS_AGENT_SOURCE} className="underline underline-offset-2">Registered agent requirements</a>
              {" · "}<a href={FLINDERS_RESEARCH_SOURCE} className="underline underline-offset-2">Research applications</a>.
            </p>
          )}
        </div>
      )}

      </>}

      {levels.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-xl font-semibold text-ink">
            Applying to {name} at a glance
          </h2>
          <p className="mt-2 font-body text-sm leading-relaxed text-slate">
            {name} has {programs.length} published program
            {programs.length === 1 ? "" : "s"} on this site
            {topSubjects.length > 0 && <>, most in {new Intl.ListFormat("en").format(topSubjects.slice(0, 4))}</>}.
            The figures below are the lowest and highest listed across those
            programs, so check the specific course page for yours.
          </p>
          <div className="mt-4 overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[32rem] border-collapse text-left font-body text-sm text-ink">
              <thead className="bg-mist text-xs font-semibold tracking-wide text-slate uppercase">
                <tr>
                  <th className="px-4 py-2">Level</th>
                  <th className="px-4 py-2">Programs</th>
                  <th className="px-4 py-2">International tuition listed</th>
                  <th className="px-4 py-2">IELTS overall</th>
                </tr>
              </thead>
              <tbody>
                {levels.map((l) => (
                  <tr key={l.level} className="border-t border-line">
                    <td className="px-4 py-2 font-medium">{l.level}</td>
                    <td className="px-4 py-2">{l.count}</td>
                    <td className="px-4 py-2">
                      {l.tuition
                        ? l.tuition[0] === l.tuition[1]
                          ? formatCurrency(l.tuition[0], l.currency)
                          : `${formatCurrency(l.tuition[0], l.currency)} to ${formatCurrency(l.tuition[1], l.currency)}`
                        : "Not listed"}
                    </td>
                    <td className="px-4 py-2">
                      {l.ielts
                        ? l.ielts[0] === l.ielts[1]
                          ? l.ielts[0].toFixed(1)
                          : `${l.ielts[0].toFixed(1)} to ${l.ielts[1].toFixed(1)}`
                        : "Not listed"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 font-body text-xs text-slate">
            <Link
              href={`/universities/${slug}`}
              className="underline underline-offset-2"
            >
              See every {name} program
            </Link>
            .
          </p>
        </section>
      )}

      {(nextScholarships.length > 0 || isFlinders) && (
        <section className="mt-8">
          <h2 className="font-display text-xl font-semibold text-ink">
            {name} scholarship deadlines
          </h2>
          <ul className="mt-3 flex flex-col gap-2">
            {nextScholarships.map((sch) => (
              <li
                key={sch.id}
                className="rounded-xl border border-line bg-mist px-4 py-3 font-body text-sm text-ink"
              >
                {sch.slug ? (
                  <Link
                    href={`/scholarships/${sch.slug}`}
                    className="font-medium underline underline-offset-2"
                  >
                    {sch.name}
                  </Link>
                ) : (
                  <span className="font-medium">{sch.name}</span>
                )}
                <span className="text-slate">
                  {sch.amount ? ` · ${sch.amount}` : ""}
                  {sch.deadline_date
                    ? ` · closes ${formatDeadlineDateLong(sch.deadline_date, "closing_date")}`
                    : " · closing date not listed; check provider"}
                </span>
              </li>
            ))}
          </ul>
          {isFlinders && (
            <p className="mt-3 font-body text-sm text-slate">
              The competitive Vice-Chancellor Excellence Scholarship lists its Semester 1 2027 deadline as to be confirmed. Check the{" "}
              <a href={FLINDERS_SCHOLARSHIP_SOURCE} className="underline underline-offset-2">official scholarship page</a>{" "}
              for the latest dates, selection steps and eligibility.
            </p>
          )}
        </section>
      )}

      <div className="mt-8 flow-copy flow-lead">
        <p>
          {isVuPolytechnic ? "The examples above are international course start dates, not application closing dates. Always confirm the actual deadline on" : isUwa ? "These dates depend on your applicant group; course-specific dates can differ. Always confirm on" : "These dates are for international applicants. Domestic dates and course-specific dates can differ. Always confirm on"}{" "}
          {name}&rsquo;s own website before you rely on a date.
        </p>
        <p>
          Once you have an offer, you accept it, pay the deposit, and receive a
          Confirmation of Enrolment, then you apply for the{" "}
          <Link
            href="/visas/student-500"
            className="font-medium text-status-open underline underline-offset-2"
          >
            subclass 500 student visa
          </Link>
          . Check{" "}
          <a href="https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-processing-times/global-visa-processing-times?visatype=500" className="font-medium text-status-open underline underline-offset-2">current official visa processing times</a>{" "}
          and allow time for all required steps. Estimates are not guarantees.
        </p>
      </div>

      <FaqSection
        heading={`${name} deadlines: common questions`}
        items={faq}
      />

      <WhyTrust className="mt-10" />

      <div className="mt-10 border-t border-ink/10 pt-6">
        <h2 className="mb-3 font-body text-xs font-semibold tracking-wide text-slate uppercase">
          Keep planning
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {[
            { href: `/universities/${slug}`, label: `${name} full profile` },
            { href: "/deadlines", label: "All Australian university deadlines" },
            { href: "/universities", label: "Browse all universities" },
            { href: "/visas/student-500", label: "Student visa (subclass 500)" },
            { href: "/international", label: "Applying from your country" },
            { href: "/scholarships", label: "Scholarships" },
          ].map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="block rounded-xl border border-line bg-mist px-4 py-3 font-body text-sm font-medium text-ink transition-all duration-150 hover:-translate-y-0.5 hover:border-status-open/30 hover:underline"
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
