import { AibOnlineGuide } from "@/features/universities/AibOnlineGuide";
import { AIB_SLUG, AIB_NAME, AIB_ONLINE_NOTICE } from "@/lib/aib-online";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { StatusBadge } from "@/components/StatusBadge";
import { AdmissionsRequirementFacts } from "@/components/site/AdmissionsRequirementFacts";
import { UniversityAtAGlance } from "@/components/site/UniversityAtAGlance";
import { GO8_SLUGS, isRegionalCity } from "@/lib/australia";
import { PageJumpLinks } from "@/components/site/PageJumpLinks";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { DeadlineTable } from "@/components/site/DeadlineTable";
import { VuPolytechnicDates } from "@/features/universities/VuPolytechnicDates";
import { VU_POLYTECHNIC_SLUG } from "@/features/universities/vu-polytechnic-dates";
import { GuideContent } from "@/components/site/GuideContent";
import { CheckBadgeIcon } from "@/components/site/icons";
import { Fact, FactBox, ProfileSection } from "@/components/site/ProfileSection";
import { HowToApply } from "@/components/site/HowToApply";
import { MELBOURNE_POLYTECHNIC_APPLICATION } from "@/features/universities/targeted-application-guidance";
import { OutboundLink } from "@/components/site/OutboundLink";
import { LastVerified } from "@/components/site/LastVerified";
import { VerifiedInline } from "@/components/site/VerifiedInline";
import { WhyTrust } from "@/components/site/WhyTrust";
import { ProgramsList } from "@/components/site/ProgramsList";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { FaqSection } from "@/components/site/FaqSection";
import { faqJsonLd, universityFaq } from "@/lib/faq";
import { INTAKE_YEAR, SITE_URL, SITE_YEAR } from "@/lib/site-config";
import { SYDNEY_DEADLINE_SLUG, SYDNEY_DEADLINE_YEAR } from "@/features/universities/sydney-deadlines";
import { MELBOURNE_DEADLINE_ENTRY_YEAR, MELBOURNE_DEADLINE_SLUG } from "@/lib/deadline-detail";
import { deadlineBadgeStatus, formatDeadlineDateLong } from "@/lib/deadline-status";
import { formatCurrency, selectivityLabel } from "@/lib/format";
import { getPublishedProgramsForUniversity, toPublicProgramListRow } from "@/lib/queries/public-programs";
import {
  getPublishedDeadlinesForUniversity,
  getPublishedScholarshipsForUniversity,
  getPublishedUniversity,
  getRelatedUniversities,
  getUniversityRedirect,
  listPublishedUniversitySlugs,
} from "@/lib/queries/public-universities";
import { pickPrimarySource } from "@/lib/sources";
import { JsonLd } from "@/lib/json-ld";
import { composeTitle, pageMetadata } from "@/lib/page-metadata";

// Indicative single-student annual living cost in Australia when a
// city-specific figure isn't set — anchored to the Home Affairs financial
// capacity figure. Deliberately conservative/round.
const NATIONAL_LIVING_COST_AUD = 29_710;

// Guides that apply to essentially every Australian university — shown as
// "related reading" on every AU profile. Kept as a short curated list rather
// than a link table since they're universally relevant.
const AU_RELATED_GUIDES = [
  { slug: "real-cost-of-studying-in-australia", title: "The real cost of studying in Australia" },
  { slug: "study-to-permanent-residence-pathway-australia", title: "The study-to-PR pathway in Australia" },
  { slug: "proving-funds-for-an-australian-student-visa", title: "Proving you can afford to study in Australia" },
  { slug: "ielts-vs-pte-for-australian-university-admission", title: "IELTS vs PTE for Australian admission" },
];

// Largest degree-seeking source countries. Every AU profile links these so a
// reader lands on what is different for their nationality (agent rules,
// credential recognition, student-visa evidence level). Full set at
// /international.
const AU_TOP_ORIGIN_COUNTRIES = [
  { slug: "india", name: "India" },
  { slug: "nepal", name: "Nepal" },
  { slug: "china", name: "China" },
  { slug: "vietnam", name: "Vietnam" },
  { slug: "philippines", name: "the Philippines" },
  { slug: "pakistan", name: "Pakistan" },
];

export const revalidate = 3600;

export async function generateStaticParams() {
  const slugs = await listPublishedUniversitySlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug === AIB_SLUG) return pageMetadata({ title: `${AIB_NAME}: Online MBA and postgraduate study`, description: AIB_ONLINE_NOTICE, path: `/universities/${slug}`, type: "website" });
  const university = await getPublishedUniversity(slug);
  if (!university) return {};

  const deadlineYear = slug === MELBOURNE_DEADLINE_SLUG ? MELBOURNE_DEADLINE_ENTRY_YEAR : slug === SYDNEY_DEADLINE_SLUG ? SYDNEY_DEADLINE_YEAR : slug === VU_POLYTECHNIC_SLUG ? 2027 : INTAKE_YEAR;
  const title = composeTitle(university.name, [
    `Fees, Entry Requirements & Deadlines ${deadlineYear}`,
    `Fees, Entry & Deadlines ${deadlineYear}`,
    `Fees & Entry Requirements ${SITE_YEAR}`,
    `Fees & Entry ${SITE_YEAR}`,
  ]);
  // Leads with a real number (tuition), not distinctive_summary's trivia --
  // sxo.md Finding 6 (2026-09-20 audit) flagged this exact page as an
  // example of a meta description that "answers no query": distinctive_summary
  // is genuinely interesting (still shown on-page, just not here) but assumes
  // context a searcher scanning a SERP doesn't have yet. The /study/[slug]
  // template's own description leads with numbers ("166 programs... Tuition
  // from $X across N universities") and that's the pattern to match.
  const tuitionBit =
    university.tuition_international != null
      ? `International tuition from ${formatCurrency(university.tuition_international, university.currency ?? "AUD")}/year. `
      : "";
  const description = slug === MELBOURNE_POLYTECHNIC_APPLICATION.slug ? MELBOURNE_POLYTECHNIC_APPLICATION.description : tuitionBit
    ? `${university.name}${university.city ? ` in ${university.city.split(",")[0]}` : ""}: ${tuitionBit}Entry requirements, application deadlines, and scholarships for international students.`
    : `${university.name}${university.city ? ` in ${university.city.split(",")[0]}` : ""}: entry requirements, application deadlines, and scholarships for international students.`;
  const url = `/universities/${slug}`;

  return pageMetadata({
    title,
    description,
    path: url,
    type: "website",
    image: `${url}/og`,
  });
}

export default async function UniversityProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug === AIB_SLUG) return <AibOnlineGuide />;
  const university = await getPublishedUniversity(slug);
  if (!university) {
    const newSlug = await getUniversityRedirect(slug);
    if (newSlug) redirect(`/universities/${newSlug}`);
    notFound();
  }

  const [rawDeadlines, scholarships, programs, relatedUniversities] =
    await Promise.all([
      getPublishedDeadlinesForUniversity(university.id),
      getPublishedScholarshipsForUniversity(university.id),
      getPublishedProgramsForUniversity(university.id),
      getRelatedUniversities(
        university.slug,
        university.country_id,
        university.tuition_international,
      ),
    ]);

  // Tuition to anchor the budget estimate on: the university-level figure if
  // set, otherwise the cheapest published program (matching the comparison
  // table's fillProgramFallbacks approach).
  const programTuitions = programs
    .map((p) => p.tuition_international)
    .filter((n): n is number => typeof n === "number" && n > 0);
  const anchorTuition =
    university.tuition_international ??
    (programTuitions.length ? Math.min(...programTuitions) : null);
  const tuitionIsFrom = university.tuition_international == null && anchorTuition != null;

  const currency = university.currency ?? "AUD";
  const livingCost = university.living_cost_annual ?? NATIONAL_LIVING_COST_AUD;
  const appFee = university.application_fee ?? 0;
  // First-year budget: tuition + living + application fee + a rough one-off
  // setup allowance (visa, OSHC, flights, initial deposits).
  const setupAllowance = 4_000;
  const budgetLow = anchorTuition
    ? Math.round((anchorTuition + livingCost + appFee + setupAllowance) / 1000) * 1000
    : null;
  const budgetHigh = budgetLow ? Math.round((budgetLow * 1.15) / 1000) * 1000 : null;

  const hasCostData = Boolean(anchorTuition || university.application_fee);

  // One source URL to surface inline next to the high-consequence fact
  // groups (entry requirements, tuition). No per-fact source column exists,
  // so this is the university's primary fact-check source.
  const primarySource = pickPrimarySource(
    university.source_urls,
    university.website_url,
  );

  const isVuPolytechnic = slug === VU_POLYTECHNIC_SLUG;
  const deadlines = isVuPolytechnic ? [] : rawDeadlines;
  const deadlineSource = pickPrimarySource(
    deadlines.map((d) => d.source_url).filter((u): u is string => Boolean(u)),
    primarySource,
  );
  const deadlineVerifiedAt =
    deadlines
      .map((d) => d.last_verified_at)
      .filter((d): d is string => Boolean(d))
      .sort()
      .at(-1) ?? university.last_verified_at;

  // Prefer a date the university actually published; fall back to our own
  // apply-by guidance, said as guidance rather than as a deadline.
  const today = new Date().toISOString().slice(0, 10);
  const upcomingDeadlines = deadlines
    .filter((d) => d.deadline_date >= today)
    .sort((a, b) => a.deadline_date.localeCompare(b.deadline_date));
  const nextDeadline =
    upcomingDeadlines.find((d) => d.date_kind === "closing_date") ??
    upcomingDeadlines[0];

  const intakeTypes = [
    ...new Set(
      deadlines
        .map((d) => d.deadline_type?.name)
        .filter((n): n is string => Boolean(n)),
    ),
  ];

  const isGo8 = GO8_SLUGS.has(university.slug);
  const isMetro = /Sydney|Melbourne/i.test(university.city ?? "") ||
    /^Brisbane,/i.test(university.city ?? "");
  const isRegional = isRegionalCity(university.city);

  // Overall admissions status for the header stamp — open beats upcoming
  // beats closed, so a school with any rolling/open path reads as open.
  const statusPriority = ["open", "upcoming", "closed"] as const;
  const overallStatus = statusPriority.find((s) =>
    deadlines.some((d) => d.date_kind === "closing_date" && deadlineBadgeStatus(d.deadline_date, d.is_rolling) === s),
  );

  // FactBox renders a visible tinted box even with zero facts inside, so
  // each section needs to know up front whether it has anything to show —
  // most AU universities in this dataset only have program-level facts, not
  // these university-level ones, so this is the common case, not an edge case.
  const hasAdmissionsData = [
    university.selectivity_band,
    university.gpa_requirement,
    university.atar_requirement,
    university.academic_requirement,
    university.academic_requirement_domestic,
    university.required_tests?.length,
    university.test_score_range,
    university.ielts_overall,
    university.pte_overall,
    university.required_documents?.length,
    university.application_platform?.name,
    university.degree_levels.length,
  ].some(Boolean);

  const hasAcademicsFacts = Boolean(
    university.popular_majors?.length || university.student_faculty_ratio,
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollegeOrUniversity",
    name: university.name,
    url: university.website_url ?? undefined,
    image: `${SITE_URL}/universities/${university.slug}/og`,
    address: {
      "@type": "PostalAddress",
      addressLocality: university.city ?? undefined,
      addressRegion: university.region ?? undefined,
      addressCountry: university.country?.code,
    },
    foundingDate: university.founded_year ? String(university.founded_year) : undefined,
    dateModified: deadlineVerifiedAt ?? undefined,
  };

  const breadcrumbs = [
    { label: "Home", href: "/" },
    ...(university.country
      ? [{ label: university.country.name, href: `/deadlines?country=${university.country.code}` }]
      : []),
    { label: university.name },
  ];

  const faqItems =
    university.country?.code === "AU"
      ? universityFaq({
          name: university.name,
          slug: university.slug,
          city: university.city,
          application_fee: university.application_fee,
          ielts_overall: university.ielts_overall,
          pte_overall: university.pte_overall,
          apply_url: university.apply_url,
          website_url: university.website_url,
          intakeTypes,
          budgetLow,
          budgetHigh,
          minTuition: anchorTuition,
          livingCost,
        })
      : [];

  return (
    <main className="mx-auto w-full max-w-4xl px-6 pt-8 pb-16">
      <JsonLd data={jsonLd} />
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      {faqItems.length > 0 && (
        <JsonLd data={faqJsonLd(faqItems)} />
      )}

      <Breadcrumbs items={breadcrumbs} />

      <div className="page-hero">
        <p className="page-eyebrow">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-status-open" />
          {[university.city, university.region, university.country?.name]
            .filter(Boolean)
            .join(", ")}
          {university.institution_type && ` · ${university.institution_type}`}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="page-title">
            {university.name}
          </h1>
          {overallStatus && <StatusBadge status={overallStatus} />}
        </div>

        {university.rankings.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {university.rankings.slice(0, 3).map((r) => (
              <span
                key={r.id}
                className="rounded-full border border-ink/15 bg-paper px-2.5 py-0.5 font-utility text-xs text-slate"
              >
                #{r.rank} {r.category ?? "Overall"} · {r.ranking_body?.name} {r.year}
              </span>
            ))}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-4">
          {university.website_url && (
            <OutboundLink
              event="university_site_click"
              eventParams={{ university: university.name, location: "profile_header" }}
              href={university.website_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block font-body text-base text-status-open underline underline-offset-2"
            >
              Official website ↗
            </OutboundLink>
          )}
          {(university.apply_url || slug === MELBOURNE_POLYTECHNIC_APPLICATION.slug) && (
            <OutboundLink
              event="apply_click"
              eventParams={{ university: university.name, location: "profile_header" }}
              href={slug === MELBOURNE_POLYTECHNIC_APPLICATION.slug ? MELBOURNE_POLYTECHNIC_APPLICATION.sourceUrl : university.apply_url!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-brand px-5 py-2.5 font-body text-sm font-medium text-paper shadow-md shadow-brand/25 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-ink/15"
            >
              {slug === MELBOURNE_POLYTECHNIC_APPLICATION.slug ? "Check how to apply" : "Apply"} ↗
            </OutboundLink>
          )}
        </div>
      </div>

      <div id="at-a-glance" className="scroll-mt-6">
      <UniversityAtAGlance
        tuition={anchorTuition}
        tuitionIsFrom={tuitionIsFrom}
        currency={currency}
        applicationFee={university.application_fee}
        budgetLow={budgetLow}
        budgetHigh={budgetHigh}
        ielts={university.ielts_overall}
        pte={university.pte_overall}
        selectivity={selectivityLabel(university.selectivity_band)}
        intakeTypes={intakeTypes}
        degreeLevels={university.degree_levels.map((d) => d.name)}
        isGo8={isGo8}
        isRegional={isRegional}
        isMetro={isMetro}
      />
      <VerifiedInline date={university.last_verified_at} source={primarySource} label="University data last checked" />
      </div>

      {/* Answer-first fact, per GEO strategy Section 5 — lead with the direct
          fact so it's citable without context. */}
      {nextDeadline && (
        <p className="mt-6 rounded-md border border-ink/15 bg-ink/[0.02] px-4 py-3 font-body text-base text-ink">
          {university.slug === MELBOURNE_DEADLINE_SLUG && nextDeadline.date_kind === "closing_date" ? (
            <>
              The next listed direct international undergraduate closing date is{" "}
              <strong className="font-semibold">
                {formatDeadlineDateLong(nextDeadline.deadline_date, nextDeadline.date_kind)}
              </strong>
              . Check your course for availability; graduate coursework deadlines differ by course.
            </>
          ) : nextDeadline.date_kind === "closing_date" ? (
            <>
              The closing date to apply to {university.name} for its next intake
              {nextDeadline.deadline_type?.name
                ? ` (${nextDeadline.deadline_type.name})`
                : ""}{" "}
              is{" "}
              <strong className="font-semibold">
                {formatDeadlineDateLong(
                  nextDeadline.deadline_date,
                  nextDeadline.date_kind,
                )}
              </strong>
              . Individual courses can close earlier.
            </>
          ) : (
            <>
              For an upcoming listed intake at {university.name}
              {nextDeadline.deadline_type?.name
                ? ` (${nextDeadline.deadline_type.name})`
                : ""}
              , we recommend applying{" "}
              <strong className="font-semibold">
                {formatDeadlineDateLong(
                  nextDeadline.deadline_date,
                  nextDeadline.date_kind,
                )}
              </strong>
              . This is a planning estimate, not an official closing date. Check your course.
            </>
          )}
        </p>
      )}

      <PageJumpLinks items={[
        { id: "at-a-glance", label: "Key facts" },
        hasAdmissionsData && { id: "admissions", label: "Entry requirements" },
        hasCostData && { id: "tuition", label: "Fees & budget" },
        programs.length > 0 && { id: "programs", label: "Courses" },
        scholarships.length > 0 && { id: "scholarships", label: "Scholarships" },
        (isVuPolytechnic || deadlines.length > 0) && { id: "deadlines", label: "Deadlines" },
        { id: "how-to-apply", label: "How to apply" },
        { id: "sources", label: "Sources" },
      ]} />

      {university.distinctive_summary && (
        <ProfileSection title="Overview">
          <p className="lead-card">
            {university.distinctive_summary}
          </p>
        </ProfileSection>
      )}

      {university.who_is_it_for && (
        <ProfileSection title="Who is this university for?">
          <div className="rounded-2xl border border-line bg-mist p-6">
            <GuideContent content={university.who_is_it_for} variant="section" />
          </div>
        </ProfileSection>
      )}

      {hasAdmissionsData && (
        <ProfileSection id="admissions" title="Admissions">
          <FactBox>
            <Fact label="Selectivity" value={selectivityLabel(university.selectivity_band)} />
            <Fact label="Test score range" value={university.test_score_range} />
            <AdmissionsRequirementFacts
              requiredTests={university.required_tests}
              gpaRequirement={university.gpa_requirement}
              atarRequirement={university.atar_requirement}
              academicRequirement={university.academic_requirement}
              academicRequirementDomestic={university.academic_requirement_domestic}
              ieltsOverall={university.ielts_overall}
              pteOverall={university.pte_overall}
            />
            <Fact
              label="Required documents"
              value={university.required_documents?.join(", ")}
            />
            <Fact
              label="Application platform"
              value={university.application_platform?.name}
            />
            <Fact
              label="Degree levels"
              value={university.degree_levels.map((d) => d.name).join(", ")}
            />
          </FactBox>
          <VerifiedInline
            date={university.last_verified_at}
            source={primarySource}
          />
          {university.selectivity_band && (
            <p className="mt-2 font-body text-sm text-slate">
              Australian universities do not publish official acceptance rates.
              Selectivity here is our editorial band, not a percentage.
              {university.selectivity_note ? ` ${university.selectivity_note}` : ""}{" "}
              Individual competitive courses stay harder to enter than the
              institution-wide band suggests.{" "}
              <Link href="/methodology" className="underline">
                How we assign it
              </Link>
              .
            </p>
          )}
        </ProfileSection>
      )}

      {hasCostData && (
        <ProfileSection id="tuition" title="Tuition & first-year budget">
          <FactBox>
            <Fact
              label={
                tuitionIsFrom
                  ? "International tuition (from)"
                  : "International tuition"
              }
              value={
                anchorTuition
                  ? `${formatCurrency(anchorTuition, currency)}/year`
                  : null
              }
            />
            <Fact
              label="Application fee"
              value={
                university.application_fee != null
                  ? university.application_fee === 0
                    ? "None"
                    : formatCurrency(university.application_fee, currency)
                  : null
              }
            />
            <Fact
              label="Living cost estimate"
              value={`${formatCurrency(livingCost, "AUD")}/year`}
            />
          </FactBox>
          <VerifiedInline
            date={university.last_verified_at}
            source={primarySource}
          />

          {budgetLow && budgetHigh && (
            <div className="mt-4 rounded-xl border border-status-pending/25 bg-status-pending/5 p-5">
              <p className="font-utility text-xs font-semibold tracking-wide text-slate uppercase">
                Estimated first-year budget
              </p>
              <p className="mt-1 font-display text-2xl font-semibold text-ink">
                {formatCurrency(budgetLow, "AUD")} to{" "}
                {formatCurrency(budgetHigh, "AUD")}
              </p>
              <p className="mt-2 font-body text-sm text-slate">
                Tuition{tuitionIsFrom ? " (cheapest published program)" : ""} plus
                about {formatCurrency(livingCost, "AUD")} living costs, the
                application fee, and roughly {formatCurrency(4000, "AUD")} in
                one-off setup costs (visa, health cover, flights, initial
                deposits). Tuition varies widely by course, so check your
                specific program.
              </p>
            </div>
          )}

          <p className="mt-3 font-body text-sm text-slate">
            The living-cost figure is an estimate for{" "}
            {university.city?.split(",")[0] ?? "this location"}, anchored to the
            Australian Government&rsquo;s{" "}
            <a
              href="https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500"
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="underline underline-offset-2 hover:text-ink"
            >
              AUD 29,710 minimum
            </a>{" "}
            for a single student visa applicant (2026) and adjusted for the city.
            Your actual costs depend most on rent and lifestyle.
          </p>
        </ProfileSection>
      )}

      {scholarships.length > 0 && (
        <ProfileSection id="scholarships" title="Financial aid & scholarships">
          <ul className="flex flex-col gap-2">
            {scholarships.map((s) => {
              const inner = (
                <>
                  <span className="font-body text-base font-medium text-ink">
                    {s.name}
                  </span>
                  {s.amount && (
                    <span className="font-utility text-xs font-medium text-status-open">
                      {s.amount}
                    </span>
                  )}
                </>
              );
              return (
                <li key={s.id}>
                  {s.slug ? (
                    <Link
                      href={`/scholarships/${s.slug}`}
                      className="group flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-line bg-mist px-4 py-3 transition-all duration-150 hover:-translate-y-0.5 hover:border-status-open/30"
                    >
                      {inner}
                      <span className="ml-auto font-utility text-xs text-slate group-hover:text-status-open">
                        Details →
                      </span>
                    </Link>
                  ) : (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-line bg-mist px-4 py-3">
                      {inner}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="mt-3 font-body text-sm text-slate">
            See all{" "}
            <Link
              href="/scholarships"
              className="underline underline-offset-2 hover:text-ink"
            >
              scholarships for studying in Australia
            </Link>
            , including national government schemes.
          </p>
        </ProfileSection>
      )}

      {(hasAcademicsFacts || programs.length > 0) && (
        <ProfileSection title="Academics">
          {hasAcademicsFacts && (
            <FactBox>
              <Fact
                label="Popular majors"
                value={university.popular_majors?.join(", ")}
              />
              <Fact label="Student:faculty ratio" value={university.student_faculty_ratio} />
            </FactBox>
          )}

          {programs.length > 0 && (
            <div id="programs" className="scroll-mt-24">
              <ProgramsList programs={programs.map(toPublicProgramListRow)} universitySlug={university.slug} providerWebsite={university.website_url} countryCode={university.country?.code} />
            </div>
          )}

          <p className="mt-4 font-body text-sm text-slate">
            Comparing options across universities?{" "}
            <Link href="/study" className="underline underline-offset-2 hover:text-ink">
              Browse programs by subject
            </Link>
            .
          </p>
        </ProfileSection>
      )}

      {university.international_student_notes && (
        <ProfileSection title="For international students">
          <p className="lead-card">
            {university.international_student_notes}
          </p>
        </ProfileSection>
      )}

      <ProfileSection id="how-to-apply" title="How to apply">
        {slug === MELBOURNE_POLYTECHNIC_APPLICATION.slug ? (
          <div className="space-y-3 text-sm text-ink">
            <p>Choose a course, check that it is open for your intake, and prepare the required academic, English and identity documents.</p>
            <div className="rounded-xl border border-line bg-mist/40 p-4">
              <h3 className="font-semibold text-ink">Applying from outside Australia</h3>
              <p className="mt-1 text-slate">{MELBOURNE_POLYTECHNIC_APPLICATION.offshore}</p>
              <OutboundLink event="apply_click" eventParams={{ university: university.name, location: "how_to_apply" }} href={MELBOURNE_POLYTECHNIC_APPLICATION.agentUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center font-semibold text-status-open underline underline-offset-2">Find an authorised Melbourne Polytechnic agent ↗</OutboundLink>
            </div>
            <div className="rounded-xl border border-line bg-mist/40 p-4">
              <h3 className="font-semibold text-ink">Applying from within Australia</h3>
              <p className="mt-1 text-slate">{MELBOURNE_POLYTECHNIC_APPLICATION.onshore}</p>
              <OutboundLink event="apply_click" eventParams={{ university: university.name, location: "how_to_apply" }} href={MELBOURNE_POLYTECHNIC_APPLICATION.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center font-semibold text-status-open underline underline-offset-2">Read official international application instructions ↗</OutboundLink>
            </div>
            <p className="text-slate">After accepting your offer, follow the provider&rsquo;s enrolment and payment instructions. If you need a student visa, check the current Confirmation of Enrolment and visa requirements before lodging.</p>
          </div>
        ) : (
          <HowToApply
            markdown={university.how_to_apply}
            applyUrl={university.apply_url}
            universityName={university.name}
          />
        )}
      </ProfileSection>

      {isVuPolytechnic ? (
        <ProfileSection id="deadlines" title="Application dates and intakes">
          <VuPolytechnicDates />
        </ProfileSection>
      ) : deadlines.length > 0 && (
        <ProfileSection id="deadlines" title="Application deadlines">
          {university.slug === MELBOURNE_DEADLINE_SLUG ? (
            <p className="mb-4 font-body text-base leading-relaxed text-slate">
              These are the published dates for direct international undergraduate
              entry. Graduate coursework application dates vary by faculty and course.
              Some degrees require earlier application or selection tasks. Read the{" "}
              <Link href={`/universities/${university.slug}/deadlines`} className="underline underline-offset-2">
                detailed international deadlines guide
              </Link>
              {" "}before applying.
            </p>
          ) : university.slug === SYDNEY_DEADLINE_SLUG ? (
            <p className="mb-4 font-body text-base leading-relaxed text-slate">
              These are Sydney’s standard international coursework closing dates. Mid-year teaching begins 2 August 2027; check your course’s intake, earlier deadlines and scholarship offer rounds in the{" "}
              <Link href={`/universities/${university.slug}/deadlines`} className="underline underline-offset-2">2027 deadlines guide</Link>.
            </p>
          ) : deadlines.every((d) => d.is_rolling) ? (
            <p className="mb-4 font-body text-base leading-relaxed text-slate">
              {university.name} assesses international applications on a rolling
              basis rather than by a single fixed date. Apply as early as you
              can: places in popular courses fill, and you need time afterward
              for the offer, Confirmation of Enrolment, and Student visa before
              your intake starts.
            </p>
          ) : (
            <p className="mb-4 font-body text-base leading-relaxed text-slate">
              Dates marked Recommended are planning estimates, not published closing dates.
              Confirm your course&rsquo;s actual deadline and availability with the provider.
            </p>
          )}
          <DeadlineTable
            items={deadlines.map((d) => ({
              id: d.id,
              label: [
                d.deadline_type?.name,
                d.degree_level?.name,
                d.application_platform?.name,
              ]
                .filter(Boolean)
                .join(" · "),
              deadlineDate: d.deadline_date,
              isRolling: d.is_rolling,
              dateKind: d.date_kind,
              notes: d.notes,
            }))}
          />
          <VerifiedInline
            date={deadlineVerifiedAt}
            source={deadlineSource}
          />
          <Link
            href={`/universities/${university.slug}/deadlines`}
            className="mt-3 inline-block font-body text-sm font-medium text-status-open underline underline-offset-2"
          >
            {university.name} deadlines, in detail →
          </Link>
        </ProfileSection>
      )}

      {faqItems.length > 0 && (
        <FaqSection
          heading={`${university.name}: common questions`}
          items={faqItems}
        />
      )}

      {(relatedUniversities.length > 0 || university.country?.code === "AU") && (
        <ProfileSection title="Related">
          {relatedUniversities.length > 0 && (
            <>
              <h3 className="mb-2 font-body text-xs font-semibold tracking-wide text-slate uppercase">
                Similar universities
              </h3>
              <ul className="mb-5 grid gap-2 sm:grid-cols-2">
                {relatedUniversities.map((u) => (
                  <li key={u.slug}>
                    <Link
                      href={`/universities/${u.slug}`}
                      className="group flex flex-col gap-0.5 rounded-xl border border-line bg-mist px-4 py-3 transition-all duration-150 hover:-translate-y-0.5 hover:border-status-open/30"
                    >
                      <span className="font-body text-sm font-medium text-ink group-hover:underline">
                        {u.name}
                      </span>
                      <span className="font-utility text-xs text-slate">
                        {u.city}
                        {u.tuition_international != null &&
                          ` · from ${formatCurrency(u.tuition_international, u.currency ?? "AUD")}/yr`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          {university.country?.code === "AU" && (
            <>
              <h3 className="mb-2 font-body text-xs font-semibold tracking-wide text-slate uppercase">
                Guides
              </h3>
              <ul className="grid gap-2 sm:grid-cols-2">
                {AU_RELATED_GUIDES.map((g) => (
                  <li key={g.slug}>
                    <Link
                      href={`/guides/${g.slug}`}
                      className="block rounded-xl border border-line bg-mist px-4 py-3 font-body text-sm font-medium text-ink transition-all duration-150 hover:-translate-y-0.5 hover:border-status-open/30 hover:underline"
                    >
                      {g.title}
                    </Link>
                  </li>
                ))}
              </ul>

              <h3 className="mt-5 mb-2 font-body text-xs font-semibold tracking-wide text-slate uppercase">
                Applying from your country
              </h3>
              <p className="mb-2 font-body text-sm text-slate">
                What changes by nationality: agent rules, how your degree
                converts, and how closely the student visa is checked.
              </p>
              <ul className="flex flex-wrap gap-2">
                {AU_TOP_ORIGIN_COUNTRIES.map((o) => (
                  <li key={o.slug}>
                    <Link
                      href={`/international/${o.slug}`}
                      className="inline-flex rounded-full border border-ink/15 bg-mist px-3 py-1 font-body text-sm text-ink transition-colors duration-150 hover:border-status-open/40 hover:text-status-open"
                    >
                      From {o.name}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href="/international"
                    className="inline-flex rounded-full border border-ink/15 bg-mist px-3 py-1 font-body text-sm text-ink transition-colors duration-150 hover:border-status-open/40 hover:text-status-open"
                  >
                    All countries →
                  </Link>
                </li>
              </ul>
            </>
          )}
        </ProfileSection>
      )}

      <WhyTrust className="mt-8" />

      <ProfileSection id="sources" title="Sources & verification">
        <div className="flex items-start gap-2 rounded-xl bg-status-open/5 px-4 py-3">
          <CheckBadgeIcon className="mt-0.5 h-4 w-4 flex-shrink-0 text-status-open" />
          <div>
            <LastVerified
              date={university.last_verified_at}
              sources={university.source_urls}
            />
            {(university.author || university.reviewed_by) && (
              <p className="mt-2 font-body text-sm text-slate">
                {university.author && <>Written by {university.author.name}</>}
                {university.author?.credentials && ` (${university.author.credentials})`}
                {university.reviewed_by && <>{university.author ? " · " : ""}Reviewed by {university.reviewed_by.name}</>}
              </p>
            )}
          </div>
        </div>
        <p className="mt-3 font-body text-sm text-slate">
          Spotted an out-of-date deadline, fee, or requirement?{" "}
          <a
            href={`mailto:admin@wheretoapply.xyz?subject=${encodeURIComponent(
              `Update: ${university.name}`,
            )}&body=${encodeURIComponent(
              `Page: /universities/${university.slug}\nWhat's outdated or incorrect:\n\nSource (if you have one):\n`,
            )}`}
            className="underline underline-offset-2 hover:text-ink"
          >
            Report an update
          </a>
          .
        </p>
      </ProfileSection>

      <Link
        href="/deadlines"
        className="mt-8 inline-block font-body text-sm text-slate underline underline-offset-2 hover:text-ink"
      >
        ← Back to deadline calendar
      </Link>
    </main>
  );
}
