import { AibOnlineNotice } from "@/features/universities/AibOnlineGuide";
import { AIB_ABOUT, AIB_SLUG, AIB_PROFILE, AIB_ONLINE_NOTICE, AIB_NAME, AIB_ENTRY, AIB_FEES, AIB_APPLY, AIB_REGISTER, isAibUndergraduate } from "@/lib/aib-online";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { PageJumpLinks } from "@/components/site/PageJumpLinks";
import { StudentTypeToggle } from "@/components/site/StudentTypeToggle";
import { ProfileSection } from "@/components/site/ProfileSection";
import { VerifiedInline } from "@/components/site/VerifiedInline";
import { WhyTrust } from "@/components/site/WhyTrust";
import { ProgramAdmissionsBlock } from "@/components/site/ProgramAdmissionsBlock";
import { ProgramOverview } from "@/features/universities/ProgramOverview";
import { getPriorityCourseSearchDetails, PRIORITY_COURSE_DEADLINE_NOTE } from "@/features/universities/priority-course-search";
import { CourseCareerPathways } from "@/features/universities/CourseCareerPathways";
import { ProgramSidebar } from "@/components/site/ProgramSidebar";
import { OutboundLink } from "@/components/site/OutboundLink";
import { ArrowUpRightIcon, BookIcon } from "@/components/site/icons";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { SITE_URL, SITE_YEAR } from "@/lib/site-config";
import {
  getArchivedProgramBySlug,
  getProgramOccupations,
  getPublishedProgramBySlug,
  getRelatedProgramsBySubject,
  isProgramIndexable,
  resolveProgramSlugById,
} from "@/lib/queries/public-programs";
import { filterOccupationsForProgram } from "@/lib/program-occupation-evidence";
import { JsonLd } from "@/lib/json-ld";
import { composeProgramTitle, pageMetadata } from "@/lib/page-metadata";
import { parseCurriculum } from "@/lib/curriculum-parser";
import { needsInternationalConfirmation, recognizableCricosCode, standaloneUnconfirmed, STANDALONE_UNCONFIRMED_LABEL } from "@/lib/course-registration";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Legacy `/programs/{uuid}` URLs (everything indexed before program slugs
 * shipped) 301 to the slug URL. The UUID is the immutable primary key, so
 * this redirect is permanent.
 */
async function redirectIfLegacyId(slug: string, programParam: string) {
  if (!UUID_RE.test(programParam)) return;
  const resolved = await resolveProgramSlugById(programParam);
  if (resolved && resolved.universitySlug === slug) {
    permanentRedirect(
      `/universities/${resolved.universitySlug}/programs/${resolved.programSlug}`,
    );
  }
  notFound();
}

// Time-based fallback for course detail only. The public query TTLs match;
// published edits keep their existing tag/path invalidation.
export const revalidate = 86400;

// No paths returned: this template has ~4,100 programs, too many to
// prerender at build time without materially slowing every deploy. Defining
// the function at all (even returning none) is what matters — it opts this
// route into static-with-fallback rendering instead of the fully dynamic,
// uncached rendering it silently had with no generateStaticParams at all
// (verified via `next build`'s route summary: this template printed as
// `ƒ Dynamic` with no cache TTL columns, unlike every sibling `[slug]`
// template, which prints `● SSG`). The first request per program now
// renders once and is served from the daily ISR cache after that.
// Other pages retain their existing freshness policy.
export async function generateStaticParams() {
  return [];
}

async function loadProgram(slug: string, programSlug: string) {
  const program = await getPublishedProgramBySlug(slug, programSlug);
  if (!program || !program.university || program.university.status !== "published") {
    return null;
  }
  return program;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; programSlug: string }>;
}) {
  const { slug, programSlug } = await params;
  if (UUID_RE.test(programSlug)) return {};
  const program = await loadProgram(slug, programSlug);
  if (!program) {
    const archived = await getArchivedProgramBySlug(slug, programSlug);
    if (archived?.university) {
      return pageMetadata({
        title: composeProgramTitle(archived.name, archived.university.name, {
          year: SITE_YEAR,
          archived: true,
        }),
        description: `${archived.name} at ${archived.university.name} is no longer listed by the university. See related ${archived.subject?.name ?? "programs"} still open to international students.`,
        path: `/universities/${slug}/programs/${archived.slug}`,
        type: "website",
        robots: { index: false, follow: true },
      });
    }
    return {};
  }

  const standalone = standaloneUnconfirmed(program.id);
  if (slug === AIB_SLUG && !standalone) {
    const undergraduate = isAibUndergraduate(slug, program.degree_level?.name);
    return pageMetadata({
      title: composeProgramTitle(program.name, AIB_NAME, { year: SITE_YEAR, archived: undergraduate }),
      description: undergraduate ? `${program.name}: AIB does not currently list undergraduate courses. ${AIB_ONLINE_NOTICE}` : `${program.name}: online postgraduate catalogue. ${AIB_ONLINE_NOTICE}`,
      path: `${AIB_PROFILE}/programs/${program.slug}`, type: "website",
      robots: { index: !undergraduate && isProgramIndexable(program), follow: true },
    });
  }
  const internationalUnverified = needsInternationalConfirmation(program.university!.country?.code, program.tuition_international, program.cricos_code);
  const priorityCourseSearch = !standalone && !internationalUnverified
    ? getPriorityCourseSearchDetails(slug, program, SITE_YEAR)
    : null;
  const title = composeProgramTitle(program.name, program.university!.name, { year: priorityCourseSearch?.year ?? SITE_YEAR });
  const description = standalone
    ? `${STANDALONE_UNCONFIRMED_LABEL}. ${program.name} at ${program.university!.name}: confirm current registration and direct entry with the provider.`
    : internationalUnverified
    ? `International entry and fees not confirmed. ${program.name} at ${program.university!.name}: check current course details and availability.`
    : priorityCourseSearch?.description ?? `${program.name} at ${program.university!.name}${program.university!.city ? ` in ${program.university!.city}` : ""}${program.subject?.name ? `, a ${program.subject.name} degree` : ""} for international students: tuition fees, entry requirements, English score and duration.`;

  return pageMetadata({
    title,
    description,
    path: `/universities/${slug}/programs/${program.slug}`,
    type: "website",
    // Index only programs with real sourced content of their own — a parsed
    // curriculum or an "About this program" description of 110+ words (see
    // `isProgramIndexable`). The short templated long-tail cards stay
    // noindex, still live for users and internal links, pending a later
    // verification wave. See PROJECT_STATUS "Description pass".
    robots: { index: !standalone && isProgramIndexable(program), follow: true },
  });
}

/** Keep the published URL and accurate identity while withholding outdated
 * bachelor-derived fees, entry scores, curriculum and application pathways. */
function UnconfirmedCatalogueAward({
  program,
  evidence,
}: {
  program: NonNullable<Awaited<ReturnType<typeof loadProgram>>>;
  evidence: NonNullable<ReturnType<typeof standaloneUnconfirmed>>;
}) {
  const university = program.university!;
  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: university.name, href: `/universities/${university.slug}` },
    { label: program.name },
  ];
  return (
    <main className="mx-auto w-full max-w-3xl px-6 pt-8 pb-16">
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: program.name,
        url: `${SITE_URL}/universities/${university.slug}/programs/${program.slug}`,
        description: STANDALONE_UNCONFIRMED_LABEL,
      }} />
      <Breadcrumbs items={breadcrumbs} />
      <h1 className="page-title">{program.name}</h1>
      <p className="mt-2 font-body text-base text-slate">
        <Link href={`/universities/${university.slug}`} className="underline underline-offset-2">{university.name}</Link>
      </p>
      <section className="mt-6 rounded-xl border border-line bg-mist/30 p-5 font-body text-ink">
        <h2 className="font-display text-xl font-semibold">{STANDALONE_UNCONFIRMED_LABEL}</h2>
        <p className="mt-3">Our catalogue retains historical CRICOS identifier <strong>{evidence.cricos}</strong>. We have not confirmed current registration or a separate international student intake for 2027. This does not mean the award has closed.</p>
        <p className="mt-3">{evidence.note}</p>
        <p className="mt-3">Before planning study or paying fees, ask Adelaide University whether this exact award accepts direct applicants or is awarded through another degree. Confirm the course registration, study mode, duration, entry and English requirements, available intakes, curriculum and tuition.</p>
        <p className="mt-3">Check the <a className="text-status-open underline underline-offset-2" href="https://cricos.education.gov.au/">official CRICOS register</a> when available and the <a className="text-status-open underline underline-offset-2" href="https://adelaide.edu.au/study/international-students/">university’s international student information</a>.</p>
      </section>
      <section className="mt-8 border-t border-line pt-6">
        <h2 className="font-display text-xl font-semibold text-ink">Related bachelor information</h2>
        <p className="mt-2 text-sm text-slate">For context only. The related bachelor is a distinct program; its fee, admissions and curriculum are not verified for this associate award.</p>
        <a href={evidence.relatedUrl} className="mt-3 inline-block text-status-open underline underline-offset-2">{evidence.relatedName} at Adelaide University ↗</a>
        <p className="mt-4"><Link href={`/universities/${university.slug}#programs`} className="text-status-open underline underline-offset-2">Browse Adelaide University’s catalogue</Link></p>
      </section>
    </main>
  );
}

export default async function ProgramDetailPage({
  params,
}: {
  params: Promise<{ slug: string; programSlug: string }>;
}) {
  const { slug, programSlug } = await params;
  await redirectIfLegacyId(slug, programSlug);
  const program = await loadProgram(slug, programSlug);
  if (!program) {
    const archived = await getArchivedProgramBySlug(slug, programSlug);
    if (archived?.university) return <DiscontinuedProgram archived={archived} />;
    notFound();
  }

  // Thin rows merged into the university's course list (migration 0040) have
  // no page of their own; send the old URL to that list.
  if (!program.has_own_page) permanentRedirect(`/universities/${slug}#programs`);

  const standalone = standaloneUnconfirmed(program.id);
  if (standalone) return <UnconfirmedCatalogueAward program={program} evidence={standalone} />;
  if (slug === AIB_SLUG) {
    const breadcrumbs = [{ label: "Home", href: "/" }, { label: AIB_NAME, href: AIB_PROFILE }, { label: program.name }];
    const officialCourse = program.source_url?.startsWith("https://www.aib.edu.au/") ? program.source_url : AIB_ABOUT;
    if (isAibUndergraduate(slug, program.degree_level?.name)) return (
      <main className="mx-auto w-full max-w-3xl px-6 pt-8 pb-16">
        <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
        <Breadcrumbs items={breadcrumbs} />
        <p className="page-eyebrow">Historical course listing</p>
        <h1 className="page-title">{program.name}</h1>
        <p className="mt-4 font-body text-base text-ink">AIB does not currently list undergraduate courses. Do not use this historical catalogue record for admission, course fee or visa planning. Check <a className="underline" href={AIB_REGISTER}>TEQSA course records</a> and <a className="underline" href={AIB_ABOUT}>AIB’s current courses</a>.</p>
        <AibOnlineNotice />
        <Link className="mt-8 inline-block text-status-open underline" href={AIB_PROFILE}>Explore AIB postgraduate catalogue</Link>
      </main>
    );
    return (
      <main className="mx-auto w-full max-w-3xl px-6 pt-8 pb-16">
        <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
        <Breadcrumbs items={breadcrumbs} />
        <p className="page-eyebrow">Online postgraduate catalogue</p>
        <h1 className="page-title">{program.name}</h1>
        <AibOnlineNotice />
        <section className="mt-6 space-y-3 font-body text-base leading-relaxed text-ink">
          <h2 className="font-display text-xl font-semibold">Course and entry information</h2>
          <p>Confirm that this exact award is accepting applications, its current tuition, study load, prerequisites and start dates with AIB. It is not an Australian campus-based course or a basis for a Student visa. No campus budget or unverified fee is shown.</p>
          <p>For MBA pathways, check relevant work experience alongside academic and English-language requirements. Do not assume that a prior degree alone qualifies you.</p>
          {program.description?.trim() && (
            <section className="space-y-2">
              <h3 className="font-display text-lg font-semibold">About this online course</h3>
              <p className="whitespace-pre-line">{program.description}</p>
              <p className="text-sm text-slate">Catalogue description: verify current details on the linked provider website.</p>
            </section>
          )}
          {program.curriculum?.trim() && (
            <section className="space-y-2">
              <h3 className="font-display text-lg font-semibold">Course structure</h3>
              <p className="whitespace-pre-line">{program.curriculum}</p>
            </section>
          )}
          <ul className="list-disc space-y-2 pl-5 text-status-open">
            <li><a className="underline" href={officialCourse}>Official course information</a></li>
            <li><a className="underline" href={AIB_REGISTER}>TEQSA course registration</a></li>
            <li><a className="underline" href={AIB_ENTRY}>MBA entry requirements</a></li>
            <li><a className="underline" href={AIB_FEES}>MBA fees</a></li>
            <li><a className="underline" href={AIB_APPLY}>Ask AIB about online enrolment</a></li>
          </ul>
        </section>
        <Link className="mt-8 inline-block text-status-open underline" href={AIB_PROFILE}>Explore AIB postgraduate catalogue</Link>
      </main>
    );
  }


  // Occupations are linked by subject, so the raw list is the same on every
  // program in that subject. Keep only those the program's name evidences.
  const subjectOccupations = await getProgramOccupations(program.id);
  const occupations = filterOccupationsForProgram(
    subjectOccupations,
    program.name,
    program.degree_level?.name,
  );
  const relatedPrograms = program.subject
    ? await getRelatedProgramsBySubject(
        program.subject.slug,
        program.id,
        program.degree_level_id,
        program.name,
      )
    : [];

  const university = program.university!;
  const internationalUnverified = needsInternationalConfirmation(university.country?.code, program.tuition_international, program.cricos_code);
  const priorityCourseSearch = !internationalUnverified
    ? getPriorityCourseSearchDetails(slug, program, SITE_YEAR)
    : null;
  const cricos = recognizableCricosCode(program.cricos_code);
  const providerActionUrl = internationalUnverified
    ? program.source_url ?? program.application_url ?? university.apply_url
    : program.application_url ?? university.apply_url;
  const curriculumTerms = parseCurriculum(program.curriculum);

  const hasDescription = Boolean(program.description?.trim());

  // Individual courses may have stricter English requirements than the
  // university's general entry guide. Never substitute a university score.
  // Preserve the course notes even when structured scores are also present.
  const hasCourseEnglishNote = Boolean(program.english_requirements?.trim());
  const hasAdmissionDetails = Boolean(
    program.admission_requirements?.trim() || hasCourseEnglishNote,
  );
  const intlTuition = program.tuition_international;
  // `city` is stored as "Locality, REGION" (e.g. "Perth, WA"); split for the
  // PostalAddress. Messy multi-campus values fall through as the locality.
  const [addrLocality, ...addrRegionParts] = (university.city ?? "").split(",");
  const addrRegion = addrRegionParts.join(",").trim();
  const credentialByLevel: Record<string, string> = {
    Graduate: "Postgraduate degree",
    Undergraduate: "Undergraduate degree",
    PhD: "Doctoral degree",
    "Foundation/Pathway": "Foundation program",
  };
  const isoDuration =
    program.duration_years == null
      ? undefined
      : Number.isInteger(program.duration_years)
        ? `P${program.duration_years}Y`
        : `P${Math.round(program.duration_years * 12)}M`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "EducationalOccupationalProgram",
    name: program.name,
    url: `${SITE_URL}/universities/${university.slug}/programs/${program.slug}`,
    dateModified: program.last_verified_at ?? undefined,
    ...(hasDescription
      ? { description: program.description!.trim().split("\n\n")[0].replace(/\s+/g, " ") }
      : {}),
    provider: {
      "@type": "CollegeOrUniversity",
      name: university.name,
      url: `${SITE_URL}/universities/${university.slug}`,
      ...(university.city || university.country?.name
        ? {
            address: {
              "@type": "PostalAddress",
              ...(addrLocality ? { addressLocality: addrLocality.trim() } : {}),
              ...(addrRegion ? { addressRegion: addrRegion } : {}),
              ...(university.country?.name ? { addressCountry: university.country.name } : {}),
            },
          }
        : {}),
    },
    ...(university.country?.name ? { areaServed: university.country.name } : {}),
    ...(program.degree_level?.name
      ? {
          educationalCredentialAwarded:
            credentialByLevel[program.degree_level.name] ?? program.degree_level.name,
        }
      : {}),
    ...(isoDuration ? { timeToComplete: isoDuration } : {}),
    ...(intlTuition && !program.tuition_international_max
      ? {
          offers: {
            "@type": "Offer",
            category: "International tuition",
            price: intlTuition,
            priceCurrency: program.currency ?? university.currency ?? "AUD",
          },
        }
      : {}),
  };

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: university.name, href: `/universities/${university.slug}` },
    { label: program.name },
  ];

  return (
    <main className="mx-auto w-full max-w-3xl px-6 pt-8 pb-16">
      <JsonLd data={jsonLd} />
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />

      <Breadcrumbs items={breadcrumbs} />

      <div className="page-hero">
        <p className="flex flex-wrap items-center gap-2 font-utility text-xs font-semibold tracking-wide text-status-open uppercase">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-status-open" />
          {program.degree_level?.name && <span>{program.degree_level.name}</span>}
          {program.degree_level?.name && program.subject?.name && <span aria-hidden="true">·</span>}
          {program.subject?.name && (
            <Link
              href={`/study/${program.subject.slug}`}
              className="underline decoration-status-open/40 underline-offset-2 hover:decoration-status-open"
            >
              {program.subject.name}
            </Link>
          )}
        </p>
        <div className="mt-1">
          <div>
            <h1 className="page-title">
              {program.name}
            </h1>
            <p className="mt-2 font-body text-base text-slate">
              <Link href={`/universities/${university.slug}`} className="font-medium underline underline-offset-4 hover:text-ink">
                {university.name}
              </Link>
              {university.city && `, ${university.city}`}
              {university.country?.name && `, ${university.country.name}`}
            </p>
          </div>

        </div>
      </div>

      <section id="course-facts" className="mt-4 scroll-mt-6 rounded-xl border border-line bg-mist/30 p-4 sm:p-5" aria-labelledby="course-facts-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="course-facts-title" className="font-body text-base font-semibold text-ink">Course at a glance</h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-body text-xs text-slate">Student type:</span>
            <StudentTypeToggle />
          </div>
        </div>
        <div className="mt-3">
          <ProgramSidebar
            durationYears={program.duration_years}
            intakeDates={program.intake_dates}
            tuitionDomestic={program.tuition_domestic ?? university.tuition_domestic}
            tuitionDomesticFromUniversity={program.tuition_domestic == null && university.tuition_domestic != null}
            internationalEntryUnverified={internationalUnverified}
            tuitionInternationalFromUniversity={!internationalUnverified && program.tuition_international == null && university.tuition_international != null}
            hasCourseEnglishNote={hasCourseEnglishNote}
            tuitionDomesticIsCsp={program.tuition_domestic_is_csp ?? university.tuition_domestic_is_csp}
            tuitionInternational={internationalUnverified ? null : program.tuition_international ?? university.tuition_international}
            tuitionInternationalMax={program.tuition_international_max}
            applicationFee={university.application_fee}
            currency={program.currency ?? university.currency}
            ieltsOverall={program.ielts_overall}
            ieltsListening={program.ielts_listening}
            ieltsReading={program.ielts_reading}
            ieltsWriting={program.ielts_writing}
            ieltsSpeaking={program.ielts_speaking}
            pteOverall={program.pte_overall}
            pteListening={program.pte_listening}
            pteReading={program.pte_reading}
            pteWriting={program.pte_writing}
            pteSpeaking={program.pte_speaking}
          />
          <VerifiedInline
            date={program.last_verified_at}
            source={program.source_url}
            label="Data last checked"
          />
        </div>
      </section>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        {providerActionUrl && (
            <OutboundLink
              event="apply_click"
              eventParams={{
                university: university.name,
                program: program.name,
                location: "program_page",
              }}
              href={providerActionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-full bg-brand px-5 py-2.5 font-body text-sm font-medium text-paper shadow-md shadow-brand/25 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-ink/15"
            >
              {internationalUnverified ? "Check availability with provider" : "Apply on provider site"}
              <ArrowUpRightIcon className="h-3.5 w-3.5" />
            </OutboundLink>
          )}
        {hasAdmissionDetails && <a href="#admissions" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 py-2 text-sm font-semibold text-status-open hover:underline">Check entry requirements</a>}
        <a href="#about-program" className="text-sm font-medium text-status-open underline underline-offset-2">Explore this course ↓</a>
      </div>
      {priorityCourseSearch && (
        <section aria-label="Plan your application" className="mt-4 rounded-xl border border-line bg-mist/30 px-4 py-3 text-sm">
          <h2 className="font-semibold text-ink">Plan your application</h2>
          <Link href={priorityCourseSearch.deadlineHref} prefetch={false} className="mt-1 inline-block font-medium text-status-open underline underline-offset-2">
            {priorityCourseSearch.deadlineLabel}
          </Link>
          <p className="mt-1 text-slate">
            {PRIORITY_COURSE_DEADLINE_NOTE}{" "}
            <a href={priorityCourseSearch.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">official course page</a>.
          </p>
        </section>
      )}
      <PageJumpLinks items={[
        { id: "course-facts", label: "Fees & entry scores" },
        { id: "about-program", label: "About this course" },
        hasAdmissionDetails && { id: "admissions", label: "Admissions" },
        Boolean(curriculumTerms?.length) && { id: "course-structure", label: "Course structure" },
        subjectOccupations.length > 0 && { id: "career-pathways", label: "Careers" },
        Boolean(program.subject) && { id: "related-programs", label: "Explore courses" },
      ]} />

      <section id="about-program" className="mt-8 scroll-mt-6 border-t border-line pt-6">
        {!hasDescription && (
          <>
          <h2 className="mb-4 font-display text-xl font-semibold text-ink">About this program</h2>
          <div className="mb-6 rounded-2xl border border-line bg-mist p-6 font-body text-sm leading-7 text-slate sm:p-7">
            <p className="text-ink">
              {cricos
                ? <>Our catalogue records CRICOS course code {cricos}. Confirm current registration and intake with the <a className="underline" href="https://cricos.education.gov.au/">official CRICOS register</a> and provider.</>
                : <>Current CRICOS registration has not been verified here. Confirm with the provider and the <a className="underline" href="https://cricos.education.gov.au/">official CRICOS register</a> before planning student visa study.</>}
            </p>
            <p className="mt-3">
              We have not published a full guide to this program yet. For the current course
              structure, entry requirements and intake dates, check{" "}
              {university.apply_url ? (
                <OutboundLink
                  event="apply_click"
                  eventParams={{ university: university.name, program: program.name, location: "cricos_note" }}
                  href={university.apply_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2 hover:text-ink"
                >
                  {university.name}
                </OutboundLink>
              ) : (
                university.name
              )}{" "}
              directly, or see our{" "}
              <Link
                href={`/universities/${university.slug}`}
                className="underline underline-offset-2 hover:text-ink"
              >
                {university.name} overview
              </Link>
              .
            </p>
          </div>
          </>
        )}
        {hasDescription && (
          <>
            <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-semibold text-ink">
              <span
                className="inline-block h-5 w-1 rounded-full"
                style={{ backgroundColor: "color-mix(in srgb, var(--color-status-open) 60%, transparent)" }}
              />
              About this program
            </h2>
            <ProgramOverview description={program.description!} />
          </>
        )}

      </section>

      {hasAdmissionDetails && (
        <ProfileSection id="admissions" title="Admissions">
          <ProgramAdmissionsBlock
            admissionRequirements={program.admission_requirements}
            englishRequirements={program.english_requirements}
          />
        </ProfileSection>
      )}

      {curriculumTerms && curriculumTerms.length > 0 && (
        <ProfileSection id="course-structure" title="Course structure">
          {/* A parsed block is not necessarily a term (many programs store the
              whole structure as one block), so only describe a count when
              there are several; never claim "1 term" for a multi-year degree. */}
          {curriculumTerms.length > 1 && (
            <p className="mb-4 flex items-center gap-2 font-body text-sm text-slate">
              <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-status-open/10 text-status-open">
                <BookIcon className="h-3.5 w-3.5" />
              </span>
              Study plan in {curriculumTerms.length} parts
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            {curriculumTerms.map((term, i) => (
              <div
                key={i}
                className="rounded-xl border border-line bg-mist p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-status-open/30 hover:shadow-[0_14px_36px_-18px_rgba(22,35,63,0.28)]"
              >
                {(term.label || term.units) && (
                  <div className="flex items-center justify-between gap-2 border-b border-ink/10 pb-2">
                    {term.label && (
                      <p className="font-utility text-xs font-semibold uppercase tracking-wide text-status-open">
                        {term.label}
                      </p>
                    )}
                    {term.units && (
                      <span className="flex-shrink-0 rounded-full bg-ink/[0.05] px-2 py-0.5 font-utility text-[10px] text-slate">
                        {term.units}
                      </span>
                    )}
                  </div>
                )}
                {term.freeformText ? (
                  <p
                    className={
                      term.label || term.units
                        ? "mt-2 font-body text-sm leading-relaxed text-ink"
                        : "font-body text-sm leading-relaxed text-ink"
                    }
                  >
                    {term.freeformText}
                  </p>
                ) : (
                  <ul className={term.label || term.units ? "mt-2 flex flex-col gap-1.5" : "flex flex-col gap-1.5"}>
                    {term.items.map((item, j) => (
                      <li key={j} className="flex items-center gap-2 font-body text-sm text-ink">
                        {item.code ? (
                          <span className="flex-shrink-0 rounded-full bg-ink/[0.05] px-2 py-0.5 font-utility text-[10px] text-slate">
                            {item.code}
                          </span>
                        ) : (
                          <span
                            aria-hidden="true"
                            className="inline-block h-1 w-1 flex-shrink-0 rounded-full bg-status-open/50"
                          />
                        )}
                        <span>{item.text}</span>
                        {item.electiveCount && (
                          <span className="ml-auto flex-shrink-0 rounded-full bg-status-open/10 px-2 py-0.5 font-utility text-[10px] text-status-open">
                            {item.electiveCount} elective{item.electiveCount === "1" ? "" : "s"}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </ProfileSection>
      )}

      {occupations.length > 0 && (
        <ProfileSection id="career-pathways" title="Career & skilled migration pathways">
          <CourseCareerPathways occupations={occupations} />
        </ProfileSection>
      )}

      {occupations.length === 0 && subjectOccupations.length > 0 && (
        <ProfileSection id="career-pathways" title="Career & skilled migration pathways">
          <p className="font-body text-sm text-slate">
            Which careers {program.subject?.name ? `in ${program.subject.name} ` : ""}lead to
            skilled migration depends on the occupation, not the degree title. See the{" "}
            <Link href="/guides/skilled-occupation-lists-explained" className="underline underline-offset-2 hover:text-ink">
              skilled occupation lists guide
            </Link>{" "}
            for which occupations are on each list, and the{" "}
            <Link href="/visas/points-calculator" className="underline underline-offset-2 hover:text-ink">
              points calculator
            </Link>{" "}
            to check where you stand.
          </p>
        </ProfileSection>
      )}

      {program.subject && (
        <ProfileSection id="related-programs" title="Explore related courses">
          {relatedPrograms.length > 0 && (
            <p className="mb-3 text-sm text-slate">Courses with similar titles. Check each provider’s entry requirements, accreditation and fees separately.</p>
          )}
          <div className="flex flex-col gap-2">
            {relatedPrograms.map((rp) => (
              <Link
                key={`${rp.university?.slug}/${rp.slug}`}
                href={`/universities/${rp.university?.slug}/programs/${rp.slug}`}
                className="group flex items-center justify-between gap-4 rounded-md border border-ink/10 bg-paper py-3 pr-3 pl-3 text-sm transition-colors duration-150 hover:border-status-open/60 hover:bg-ink/[0.015]"
                style={{ borderLeftWidth: 3, borderLeftColor: "var(--color-status-open)" }}
              >
                <div className="min-w-0">
                  <p className="truncate text-ink">{rp.name}</p>
                  <p className="mt-0.5 truncate font-utility text-xs text-slate">
                    {[rp.university?.name, rp.degree_level?.name].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="flex-shrink-0 text-slate transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-status-open"
                >
                  →
                </span>
              </Link>
            ))}
          </div>
          <Link
            href={`/study/${program.subject.slug}`}
            className="mt-3 inline-block font-body text-sm text-slate underline underline-offset-2 hover:text-ink"
          >
            All {program.subject.name} programs in {university.country?.name ?? "Australia"} →
          </Link>
        </ProfileSection>
      )}

      <WhyTrust className="mt-8" />

      <Link
        href={`/universities/${university.slug}`}
        className="mt-6 inline-block font-body text-sm text-slate underline underline-offset-2 hover:text-ink"
      >
        ← Back to {university.name}
      </Link>
    </main>
  );
}

/**
 * "No longer offered" page shown when a URL points at an archived program.
 * Deliberately plain: a clear notice that the course is gone, then the same
 * same-subject alternatives block a live program page carries, so a visitor
 * who came for this exact course still has somewhere to go. Rendered with
 * `noindex, follow` (set in generateMetadata).
 */
async function DiscontinuedProgram({
  archived,
}: {
  archived: NonNullable<Awaited<ReturnType<typeof getArchivedProgramBySlug>>>;
}) {
  const university = archived.university!;
  const relatedPrograms = archived.subject
    ? await getRelatedProgramsBySubject(
        archived.subject.slug,
        // no id to exclude — pass a sentinel absent from published rows
        "00000000-0000-0000-0000-000000000000",
        archived.degree_level_id,
        archived.name,
      )
    : [];

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: university.name, href: `/universities/${university.slug}` },
    { label: archived.name },
  ];

  return (
    <main className="mx-auto w-full max-w-3xl px-6 pt-8 pb-16">
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      <Breadcrumbs items={breadcrumbs} />

      <div className="mt-4 rounded-2xl border border-line bg-mist p-6 sm:p-8">
        <p className="font-utility text-xs font-semibold tracking-wide text-slate uppercase">
          {[archived.degree_level?.name, archived.subject?.name].filter(Boolean).join(" · ")}
        </p>
        <h1 className="page-title">
          {archived.name}
        </h1>
        <p className="mt-4 font-body text-base leading-7 text-ink">
          {university.name} no longer lists this course. It may have been discontinued or
          renamed since it was last on the{" "}
          <span className="text-slate">
            Commonwealth Register of Institutions and Courses for Overseas Students (CRICOS
            {recognizableCricosCode(archived.cricos_code) ? ` ${recognizableCricosCode(archived.cricos_code)}` : ""})
          </span>
          .
        </p>
        {archived.discontinued_note && (
          <p className="mt-3 font-body text-base leading-7 text-ink">{archived.discontinued_note}</p>
        )}
        <p className="mt-3 font-body text-sm text-slate">
          For courses currently open to international students, see{" "}
          {university.apply_url ? (
            <OutboundLink
              event="apply_click"
              eventParams={{ university: university.name, program: archived.name, location: "discontinued_note" }}
              href={university.apply_url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-ink"
            >
              {university.name}
            </OutboundLink>
          ) : (
            university.name
          )}{" "}
          directly, or the{" "}
          <Link
            href={`/universities/${university.slug}`}
            className="underline underline-offset-2 hover:text-ink"
          >
            {university.name} overview
          </Link>
          .
        </p>
      </div>

      {archived.subject && (
        <ProfileSection title="Explore current courses">
          {relatedPrograms.length > 0 && (
            <p className="mb-3 text-sm text-slate">Courses with similar titles. Check each provider’s entry requirements, accreditation and fees separately.</p>
          )}
          <div className="flex flex-col gap-2">
            {relatedPrograms.map((rp) => (
              <Link
                key={`${rp.university?.slug}/${rp.slug}`}
                href={`/universities/${rp.university?.slug}/programs/${rp.slug}`}
                className="group flex items-center justify-between gap-4 rounded-md border border-ink/10 bg-paper py-3 pr-3 pl-3 text-sm transition-colors duration-150 hover:border-status-open/60 hover:bg-ink/[0.015]"
                style={{ borderLeftWidth: 3, borderLeftColor: "var(--color-status-open)" }}
              >
                <div className="min-w-0">
                  <p className="truncate text-ink">{rp.name}</p>
                  <p className="mt-0.5 truncate font-utility text-xs text-slate">
                    {[rp.university?.name, rp.degree_level?.name].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="flex-shrink-0 text-slate transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-status-open"
                >
                  →
                </span>
              </Link>
            ))}
          </div>
          <Link
            href={`/study/${archived.subject.slug}`}
            className="mt-3 inline-block font-body text-sm text-slate underline underline-offset-2 hover:text-ink"
          >
            All {archived.subject.name} programs in Australia →
          </Link>
        </ProfileSection>
      )}

      <WhyTrust className="mt-8" />

      <Link
        href={`/universities/${university.slug}`}
        className="mt-6 inline-block font-body text-sm text-slate underline underline-offset-2 hover:text-ink"
      >
        ← Back to {university.name}
      </Link>
    </main>
  );
}
