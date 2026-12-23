import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { PageJumpLinks } from "@/components/site/PageJumpLinks";
import { StudentTypeToggle } from "@/components/site/StudentTypeToggle";
import { ProfileSection } from "@/components/site/ProfileSection";
import { VerifiedInline } from "@/components/site/VerifiedInline";
import { WhyTrust } from "@/components/site/WhyTrust";
import { ProgramAdmissionsBlock } from "@/components/site/ProgramAdmissionsBlock";
import { ProgramSidebar } from "@/components/site/ProgramSidebar";
import { OutboundLink } from "@/components/site/OutboundLink";
import { ArrowUpRightIcon, BookIcon, PassportIcon } from "@/components/site/icons";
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
import { TITLE_MAX, composeTitle, pageMetadata } from "@/lib/page-metadata";
import { parseCurriculum } from "@/lib/curriculum-parser";

/**
 * `name, University Name` when it fits the title budget; drops the
 * university suffix entirely (rather than truncating it mid-word) when the
 * program name alone already eats most or all of the budget.
 */
function programTitleCore(name: string, universityName: string): string {
  const withUniversity = `${name}, ${universityName}`;
  return withUniversity.length <= TITLE_MAX ? withUniversity : name;
}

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

export const revalidate = 3600;

// No paths returned: this template has ~4,100 programs, too many to
// prerender at build time without materially slowing every deploy. Defining
// the function at all (even returning none) is what matters — it opts this
// route into static-with-fallback rendering instead of the fully dynamic,
// uncached rendering it silently had with no generateStaticParams at all
// (verified via `next build`'s route summary: this template printed as
// `ƒ Dynamic` with no cache TTL columns, unlike every sibling `[slug]`
// template, which prints `● SSG`). The first request per program now
// renders once and is served from the `revalidate = 3600` cache after that,
// same as every other content template on the site.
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
        title: composeTitle(programTitleCore(archived.name, archived.university.name), [
          "No longer offered",
        ]),
        description: `${archived.name} at ${archived.university.name} is no longer listed by the university. See related ${archived.subject?.name ?? "programs"} still open to international students.`,
        path: `/universities/${slug}/programs/${archived.slug}`,
        type: "website",
        robots: { index: false, follow: true },
      });
    }
    return {};
  }

  const title = composeTitle(programTitleCore(program.name, program.university!.name), [
    `Fees & Entry Requirements ${SITE_YEAR}`,
    `Fees & Entry ${SITE_YEAR}`,
    `${SITE_YEAR}`,
  ]);
  const description = `${program.name} at ${program.university!.name}${program.university!.city ? ` in ${program.university!.city}` : ""}${program.subject?.name ? `, a ${program.subject.name} degree` : ""} for international students: tuition fees, entry requirements, English score and duration.`;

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
    robots: { index: isProgramIndexable(program), follow: true },
  });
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
      )
    : [];

  const university = program.university!;
  const curriculumTerms = parseCurriculum(program.curriculum);

  const hasDescription = Boolean(program.description?.trim());

  // English scores: take IELTS/PTE as a whole set from the program when it
  // sets its own overall (its per-skill bands may be null, and are then just
  // omitted), otherwise from the university. Never mix a program's overall
  // with the university's bands.
  const ielts = program.ielts_overall != null ? program : university;
  const pte = program.pte_overall != null ? program : university;

  const hasStructuredEnglishScore = Boolean(
    (program.ielts_overall ?? university.ielts_overall) ||
      (program.pte_overall ?? university.pte_overall),
  );

  const hasAdmissionDetails = Boolean(
    program.admission_requirements || (program.english_requirements && !hasStructuredEnglishScore),
  );
  const intlTuition = program.tuition_international ?? university.tuition_international;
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
    ...(occupations.length
      ? {
          occupationalCategory: occupations
            .map((o) => o.occupation && `${o.occupation.anzsco_code} ${o.occupation.name}`)
            .filter(Boolean),
        }
      : {}),
    ...(intlTuition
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
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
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
          {(program.application_url ?? university.apply_url) && (
            <OutboundLink
              event="apply_click"
              eventParams={{
                university: university.name,
                program: program.name,
                location: "program_page",
              }}
              href={program.application_url ?? university.apply_url!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-full bg-brand px-5 py-2.5 font-body text-sm font-medium text-paper shadow-md shadow-brand/25 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-ink/15"
            >
              Apply on provider site
              <ArrowUpRightIcon className="h-3.5 w-3.5" />
            </OutboundLink>
          )}
        </div>
      </div>

      <PageJumpLinks items={[
        { id: "course-facts", label: "Fees & entry scores" },
        { id: "about-program", label: "About this course" },
        hasAdmissionDetails && { id: "admissions", label: "Admissions" },
        Boolean(curriculumTerms?.length) && { id: "course-structure", label: "Course structure" },
        subjectOccupations.length > 0 && { id: "career-pathways", label: "Careers" },
        Boolean(relatedPrograms.length && program.subject) && { id: "related-programs", label: "Similar courses" },
      ]} />

      <section id="course-facts" className="mt-6 scroll-mt-6" aria-labelledby="course-facts-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="course-facts-title" className="font-display text-2xl font-semibold text-ink">At a glance</h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-body text-xs text-slate">Student type:</span>
            <StudentTypeToggle />
          </div>
        </div>
        <div className="mt-3">
          <ProgramSidebar
            durationYears={program.duration_years}
            tuitionDomestic={program.tuition_domestic ?? university.tuition_domestic}
            tuitionDomesticFromUniversity={program.tuition_domestic == null && university.tuition_domestic != null}
            tuitionInternationalFromUniversity={program.tuition_international == null && university.tuition_international != null}
            ieltsFromUniversity={program.ielts_overall == null && university.ielts_overall != null}
            pteFromUniversity={program.pte_overall == null && university.pte_overall != null}
            tuitionDomesticIsCsp={program.tuition_domestic_is_csp ?? university.tuition_domestic_is_csp}
            tuitionInternational={program.tuition_international ?? university.tuition_international}
            applicationFee={university.application_fee}
            currency={program.currency ?? university.currency}
            ieltsOverall={ielts.ielts_overall}
            ieltsListening={ielts.ielts_listening}
            ieltsReading={ielts.ielts_reading}
            ieltsWriting={ielts.ielts_writing}
            ieltsSpeaking={ielts.ielts_speaking}
            pteOverall={pte.pte_overall}
            pteListening={pte.pte_listening}
            pteReading={pte.pte_reading}
            pteWriting={pte.pte_writing}
            pteSpeaking={pte.pte_speaking}
          />
          <VerifiedInline
            date={program.last_verified_at}
            source={program.source_url}
            label="Data last checked"
          />
        </div>
      </section>

      <section id="about-program" className="mt-8 scroll-mt-6 border-t border-line pt-6">
        {!hasDescription && (
          <>
          <h2 className="mb-4 font-display text-xl font-semibold text-ink">About this program</h2>
          <div className="mb-6 rounded-2xl border border-line bg-mist p-6 font-body text-sm leading-7 text-slate sm:p-7">
            <p className="text-ink">
              This course is listed in the Commonwealth Register of Institutions and Courses for
              Overseas Students (CRICOS
              {program.cricos_code ? ` ${program.cricos_code}` : ""}), the official list of courses
              Australian providers may offer to international students.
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
            <div className="mb-6 flex flex-col gap-5 font-body text-base leading-relaxed text-ink">
              {program.description!.split("\n\n").map((paragraph, i) => (
                <p key={i} className={i === 0 ? "text-pretty font-medium" : undefined}>
                  {paragraph.split("\n").map((line, j, lines) => (
                    <span key={j}>
                      {line}
                      {j < lines.length - 1 && <br />}
                    </span>
                  ))}
                </p>
              ))}
            </div>
          </>
        )}

      </section>

      {hasAdmissionDetails && (
        <ProfileSection id="admissions" title="Admissions">
          <ProgramAdmissionsBlock
            admissionRequirements={program.admission_requirements}
            englishRequirements={program.english_requirements}
            hasStructuredEnglishScore={hasStructuredEnglishScore}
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
          <p className="mb-4 flex items-center gap-2 font-body text-sm text-slate">
            <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-status-open/10 text-status-open">
              <PassportIcon className="h-3.5 w-3.5" />
            </span>
            Occupations this degree typically leads to, and their skilled-migration list status
          </p>
          <div className="flex flex-col gap-3">
            {occupations.map(({ occupation, relevance, pathway_note }) => {
              if (!occupation) return null;
              const lists = [
                occupation.mltssl && "MLTSSL",
                occupation.stsol && "STSOL",
                occupation.rol && "ROL",
                occupation.csol && "CSOL",
              ].filter(Boolean) as string[];
              return (
                <div
                  key={occupation.slug}
                  className="relative block rounded-xl border border-line bg-mist p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-status-open/30 hover:shadow-[0_14px_36px_-18px_rgba(22,35,63,0.28)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-body text-sm font-semibold text-ink">
                      {/* Stretched link: only the occupation name is the anchor
                          text; the pseudo-element makes the whole card clickable. */}
                      <Link
                        href={`/occupations/${occupation.slug}`}
                        className="after:absolute after:inset-0 after:rounded-xl after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-status-open"
                      >
                        {occupation.name}
                      </Link>
                      <span className="ml-2 font-utility text-[11px] font-normal text-slate">
                        ANZSCO {occupation.anzsco_code}
                      </span>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {relevance === "primary" && (
                        <span className="rounded-full bg-status-open/10 px-2 py-0.5 font-utility text-[10px] font-semibold text-status-open">
                          Primary outcome
                        </span>
                      )}
                      {lists.map((list) => (
                        <span
                          key={list}
                          className="rounded-full bg-ink/[0.05] px-2 py-0.5 font-utility text-[10px] text-slate"
                        >
                          {list}
                        </span>
                      ))}
                    </div>
                  </div>
                  {(pathway_note ?? occupation.visa_pathway_note ?? occupation.summary) && (
                    <p className="mt-2 font-body text-sm text-slate">
                      {pathway_note ?? occupation.visa_pathway_note ?? occupation.summary}
                    </p>
                  )}
                  {occupation.assessing_authority && (
                    <p className="mt-1.5 font-body text-xs text-slate">
                      Assessed by {occupation.assessing_authority}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-3 font-body text-xs text-slate">
            List membership changes over time and does not guarantee an invitation. See the{" "}
            <Link href="/guides/skilled-occupation-lists-explained" className="underline underline-offset-2 hover:text-ink">
              skilled occupation lists guide
            </Link>{" "}
            and the{" "}
            <Link href="/visas/points-calculator" className="underline underline-offset-2 hover:text-ink">
              points calculator
            </Link>{" "}
            before relying on this for a visa decision.
          </p>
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

      {relatedPrograms.length > 0 && program.subject && (
        <ProfileSection id="related-programs" title={`More ${program.subject.name} programs`}>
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
        // no id to exclude — pass a sentinel the `neq` can't match
        "00000000-0000-0000-0000-000000000000",
        archived.degree_level_id,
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
            {archived.cricos_code ? ` ${archived.cricos_code}` : ""})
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

      {relatedPrograms.length > 0 && archived.subject && (
        <ProfileSection title={`Current ${archived.subject.name} programs`}>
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
