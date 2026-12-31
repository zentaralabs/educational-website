import Link from "next/link";
import { CHINA_GUIDE_PATHS } from "@/features/international/china-planning-guide-data";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { PageJumpLinks } from "@/components/site/PageJumpLinks";
import { CountryApplication, CountryGuideParagraphs } from "@/features/international/CountryApplication";
import { AcademicEntryEvidence } from "@/features/international/AcademicEntryEvidence";
import { Fact, FactBox, ProfileSection } from "@/components/site/ProfileSection";
import { FaqSection } from "@/components/site/FaqSection";
import { LastVerified } from "@/components/site/LastVerified";
import { RelatedLinks } from "@/components/site/RelatedLinks";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { faqJsonLd } from "@/lib/faq";
import { flagEmoji } from "@/lib/flag";
import { SITE_YEAR } from "@/lib/site-config";
import {
  ORIGIN_COUNTRY_SLUGS,
  getOriginCountry,
} from "@/lib/origin-countries";
import { getApplyGuide } from "@/lib/apply-guides";
import { JsonLd } from "@/lib/json-ld";
import { composeTitle, pageMetadata } from "@/lib/page-metadata";
import { AUD_RATES, RATES_AS_OF, formatLocalRange } from "@/lib/fx";
import { studentVisaBaseChargeForPassport, STUDENT_VISA_CHARGES_SOURCE, STUDENT_VISA_CHARGES_REVIEWED, STUDENT_VISA_PRICING_URL } from "@/lib/student-visa-charges";
import { NEPAL_COST_EXAMPLE, NEPAL_DATA_REVIEWED, NEPAL_FX, NEPAL_GRANT_RATE_REPORT, STUDENT_FINANCIAL_CAPACITY_SOURCE, formatAud, nepalExampleLakh } from "@/lib/country-study-costs";

export const revalidate = 3600;

export function generateStaticParams() {
  return ORIGIN_COUNTRY_SLUGS.map((country) => ({ country }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ country: string }>;
}) {
  const { country } = await params;
  const c = getOriginCountry(country);
  if (!c) return {};
  const title = composeTitle(`Study in Australia from ${c.name}`, [
    `Cost, Visa & How to Apply ${SITE_YEAR}`,
    `Cost, Visa & Requirements ${SITE_YEAR}`,
    `Cost & Visa ${SITE_YEAR}`,
    `${SITE_YEAR} Guide`,
  ]);
  const description = `A practical guide for ${c.demonym} students applying to Australian universities: what a year costs, how the application and student visa work, credential and English requirements, and the pathway after graduation.`;
  return pageMetadata({
    title,
    description,
    path: `/international/${country}`,
    type: "article",
  });
}

export default async function OriginCountryPage({
  params,
}: {
  params: Promise<{ country: string }>;
}) {
  const { country } = await params;
  const c = getOriginCountry(country);
  if (!c) notFound();

  const hasApplyGuide = Boolean(getApplyGuide(country));
  const isMyanmar = c.code === "MM";
  const isNigeria = c.code === "NG";
  const hasCourseSpecificBudget = isNigeria || c.code === "MY" || c.code === "BT";
  const nepalExample = c.code === "NP" ? NEPAL_COST_EXAMPLE : null;
  const visaBaseCharge = studentVisaBaseChargeForPassport(c.code);
  const formattedVisaCharge = "A$" + visaBaseCharge.toLocaleString("en-AU");

  // The same A$40,000 to A$80,000 first-year band shown in the fact box, in
  // the reader's own currency and counting unit. Null for a country with no
  // rate on file, in which case the block simply does not render.
  const localBudget = c.currency && !nepalExample && !hasCourseSpecificBudget
    ? formatLocalRange(40_000, 80_000, c.currency)
    : null;

  const otherCountries = ORIGIN_COUNTRY_SLUGS.filter((s) => s !== country)
    .map((s) => getOriginCountry(s)!)
    .sort((a, b) => a.name.localeCompare(b.name));

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "By country", href: "/international" },
    { label: c.name },
  ];

  const jsonLd: Record<string, unknown>[] = [
    breadcrumbJsonLd(breadcrumbs),
    faqJsonLd(c.faq),
  ];

  const countryGuides: Record<string, { href: string; label: string }[]> = {
    nepal: [
      {
        href: "/guides/cost-of-studying-in-australia-from-nepal",
        label: "The cost of studying in Australia from Nepal",
      },
      {
        href: "/guides/australian-student-visa-from-nepal",
        label: "The Australian student visa from Nepal, step by step",
      },
    ],
    india: [
      {
        href: "/guides/cost-of-studying-in-australia-from-india",
        label: "The cost of studying in Australia from India",
      },
      {
        href: "/guides/australian-student-visa-from-india",
        label: "The Australian student visa from India, step by step",
      },
    ],
  };
  const related = [
    { href: "/universities", label: "Browse all Australian universities" },
    ...(countryGuides[country] ?? []),
    { href: "/deadlines/february-2027-intake", label: "February 2027 intake deadlines" },
    { href: "/visas/student-500", label: "Student visa (subclass 500) explained" },
    { href: "/best/affordable-australian-universities-for-international-students", label: "Most affordable universities" },
    { href: "/scholarships", label: "Scholarships for international students" },
    { href: "/visas/points-calculator", label: "Skilled migration points calculator" },
  ];

  return (
    <main className="mx-auto w-full max-w-4xl px-6 pt-8 pb-16">
      {jsonLd.map((block, i) => (
        <JsonLd key={i} data={block} />
      ))}

      <Breadcrumbs items={breadcrumbs} />

      <div className="page-hero">
        <p className="page-eyebrow">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-status-open" />
          Study in Australia
        </p>
        <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1 page-title">
          <span aria-hidden="true">{flagEmoji(c.code)}</span>
          <span>Study in Australia from {c.name}</span>
        </h1>
      </div>

      {country === "china" && (
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-mist/40 p-4 text-sm">
          <Link href={CHINA_GUIDE_PATHS["zh-CN"]} hrefLang="zh-CN" lang="zh-CN" className="font-semibold text-status-open underline underline-offset-2">
            澳大利亚留学申请规划指南（简体中文）
          </Link>
          <Link href={CHINA_GUIDE_PATHS.en} className="text-status-open underline underline-offset-2">
            Read the same planning guide in English
          </Link>
        </div>
      )}

      <div className="mt-6 flow-copy flow-lead">
        {c.intro.map((p) => (
          <p key={p.slice(0, 24)}>{p}</p>
        ))}
      </div>

      <PageJumpLinks items={[
        { id: "at-a-glance", label: "At a glance" },
        { id: "applying", label: "How to apply" },
        { id: "costs", label: "Costs" },
        { id: "qualifications", label: "Entry requirements" },
        { id: "student-visa", label: "Student visa" },
        c.faq.length > 0 && { id: "common-questions", label: "Common questions" },
      ]} />

      <ProfileSection id="at-a-glance" title="At a glance">
        <FactBox>
          <Fact label={nepalExample ? "Illustrative first-year subtotal" : "First-year budget"} value={nepalExample ? `${formatAud(nepalExample.subtotalAud)} + extras` : (isMyanmar || hasCourseSpecificBudget) ? "Calculate for your course" : "A$40,000 to A$80,000"} />
          <Fact label={nepalExample ? "Illustrative tuition (year one)" : "Tuition (per year)"} value={nepalExample ? formatAud(nepalExample.tuitionAud) : (isMyanmar || hasCourseSpecificBudget) ? "Check university quote" : "A$28,000 to A$55,000"} />
          <Fact label="Living costs (visa minimum)" value="A$29,710 / 12 months" />
          <Fact label="Student visa (500) base charge" value={formattedVisaCharge} />
          <Fact label="Work rights" value="48 hrs / fortnight in session" />
          <Fact label="Health cover (OSHC)" value="Required unless exempt" />
        </FactBox>
        {nepalExample && (
          <p className="mt-3 text-sm text-ink">
            <strong>About NPR {nepalExampleLakh()} lakh before extras</strong> at
            Nepal Rastra Bank&apos;s indicative AUD selling rate of NPR {NEPAL_FX.rate.toFixed(2)} on{" "}
            <time dateTime={NEPAL_FX.date}>26 December 2026</time>.{" "}
            <a href={NEPAL_FX.source} className="font-medium text-status-open underline underline-offset-2">NRB exchange rates</a>.
            Your bank&apos;s actual rate and fees may differ.{" "}
            <a href="#costs" className="font-medium text-status-open underline underline-offset-2">See the assumptions below</a>.
          </p>
        )}
        {localBudget && (
          <p className="mt-3 font-body text-sm text-ink">
            <span className="font-semibold">In {c.currency}:</span> a first year
            of roughly {localBudget}, at A$1 = {c.currency}{" "}
            {AUD_RATES[c.currency!]!.toLocaleString("en-US")} on{" "}
            {new Date(RATES_AS_OF).toLocaleDateString("en-AU", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
            . Indicative only: the rate moves, so price your own course at the
            rate on the day you transfer.
          </p>
        )}
        <p className="mt-2 font-body text-xs text-slate">
          Base charge shown for a main applicant using a valid {c.name} passport, with
          the ordinary higher education course assumption. Concessions, waivers and
          additional charges may apply; fees and application eligibility are separate.
          Visa pricing checked <time dateTime={STUDENT_VISA_CHARGES_REVIEWED}>25 December 2026</time>.
          {" "}<a href={STUDENT_VISA_PRICING_URL} className="text-brand underline">Check your visa fee</a>{" "}
          (<a href={STUDENT_VISA_CHARGES_SOURCE} className="text-brand underline">official legislation</a>).
          The visa living-cost benchmark is not your actual living budget.
        </p>
      </ProfileSection>

      <ProfileSection id="applying" narrow title={`Applying from ${c.name}`}>
        <CountryApplication country={c} />
        {hasApplyGuide && (
          <Link
            href={`/international/${country}/how-to-apply`}
            className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-status-open/30 bg-status-open/[0.04] px-4 py-3 font-body text-sm transition-colors duration-150 hover:border-status-open/50"
          >
            <span className="text-ink">
              <span className="font-semibold">
                How to apply from {c.name}, step by step:
              </span>{" "}
              the full process, a documents checklist, and a working timeline
            </span>
            <span aria-hidden="true" className="text-status-open">
              &rarr;
            </span>
          </Link>
        )}
      </ProfileSection>

      {c.pathways && c.pathways.length > 0 && (
        <ProfileSection narrow title="Pathway and twinning programs">
          <div className="flow-copy">
            <CountryGuideParagraphs country={c} section="pathways" />
          </div>
        </ProfileSection>
      )}

      <ProfileSection id="costs" narrow title="What it costs">
        {nepalExample ? (
          <div className="space-y-4">
            <p className="text-slate">This is an illustrative subtotal for one student applying from Nepal, not a quote or fixed national price. Replace the assumed amounts with your actual course fees, travel and living budget.</p>
            <dl className="overflow-hidden rounded-xl border border-line bg-paper divide-y divide-line">
              {[
                ["First-year tuition (example)", nepalExample.tuitionAud],
                ["Living costs (example uses visa evidence benchmark)", nepalExample.livingAud],
                ["Travel (example)", nepalExample.travelAud],
                ["Ordinary offshore student visa base charge", nepalExample.visaAud],
              ].map(([label, amount]) => (
                <div key={label} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3">
                  <dt className="text-sm text-slate">{label}</dt>
                  <dd className="font-semibold text-ink">{formatAud(Number(amount))}</dd>
                </div>
              ))}
              <div className="flex flex-wrap items-baseline justify-between gap-2 bg-status-open/5 px-4 py-3">
                <dt className="font-semibold text-ink">Example subtotal before extras</dt>
                <dd className="font-semibold text-status-open">{formatAud(nepalExample.subtotalAud)}</dd>
              </div>
            </dl>
            <p className="text-sm text-slate">Add actual Overseas Student Health Cover, any medical or document charges, setup costs and other expenses. The visa financial-capacity evidence requirement is separate from total spending.{" "}
              <a href={STUDENT_FINANCIAL_CAPACITY_SOURCE} className="font-medium text-status-open underline underline-offset-2">Official financial-capacity instrument</a>.
              Budget and example assumptions checked <time dateTime={NEPAL_DATA_REVIEWED}>26 December 2026</time>.
            </p>
            <Link href="/cost-calculator" prefetch={false} className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-3 font-semibold text-paper">Build your own cost estimate <span aria-hidden="true">→</span></Link>
          </div>
        ) : (
        <div className="flow-copy">
          {localBudget && (
            <p>
              A first year in Australia costs roughly {localBudget} for a
              student from {c.name}, converted from A$40,000 to A$80,000 at the
              rate above. This is a planning illustration, not a quote. Actual tuition,
              living costs and health cover vary, and the visa charge depends on your
              application circumstances.
            </p>
          )}
          {isMyanmar ? (
            <p>
              Price your studies using the university&apos;s actual AUD tuition quote and
              your expected living expenses. Myanmar&apos;s exchange rates can differ
              substantially between reference and transaction rates. Obtain a
              current lawful payment quote from an authorised bank; do not use a
              generic kyat currency conversion as the amount you can transfer.
            </p>
          ) : hasCourseSpecificBudget ? (
            <p>Start with the international tuition quote for your chosen course and the city where you will be living. The student visa living-cost benchmark is separate from your actual budget. Request a current AUD payment quote from your bank, including foreign-exchange and transfer charges.</p>
          ) : (
            <p>
              Tuition runs from the low A$30,000s at regional and newer
              universities to the high A$40,000s and beyond at the Group of Eight.
              Living costs depend on the city: budget around A$30,000 a year, more
              in Sydney and Melbourne, less in Adelaide, Perth, and regional
              centres.
            </p>
          )}
          <p>
            Add the {formattedVisaCharge} student visa base charge (subject to your
            circumstances), a current Overseas Student Health Cover quote, flights,
            and initial setup. See the{" "}
            <Link
              href="/cost-of-living"
              className="font-medium text-status-open underline underline-offset-2"
            >
              cost-of-living breakdowns by city
            </Link>{" "}
            and the{" "}
            <Link
              href="/best/affordable-australian-universities-for-international-students"
              className="font-medium text-status-open underline underline-offset-2"
            >
              most affordable universities
            </Link>
            .
          </p>
        </div>
        )}
      </ProfileSection>

      {c.scholarships && c.scholarships.items.length > 0 && (
        <ProfileSection narrow title={`Scholarships for ${c.demonym} students`}>
          <div className="flow-copy">
            <p>{c.scholarships.intro}</p>
          </div>
          <ul className="mt-4 flex flex-col gap-2">
            {c.scholarships.items.map((s) => {
              const internal = s.href.startsWith("/");
              const linkProps = internal
                ? { href: s.href }
                : { href: s.href, target: "_blank", rel: "noopener noreferrer nofollow" };
              const LinkComponent = internal ? Link : "a";
              return (
                <li key={s.name}>
                  <LinkComponent
                    {...linkProps}
                    className="flex items-center justify-between gap-3 rounded-xl border border-line bg-mist px-4 py-3 font-body text-sm font-medium text-ink transition-colors duration-150 hover:border-status-open/40 hover:text-status-open"
                  >
                    {s.name}
                    <span aria-hidden="true" className="text-slate">
                      &rarr;
                    </span>
                  </LinkComponent>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 font-body text-xs text-slate">
            Official pages, on this site or the funding body&rsquo;s own. See also the{" "}
            <Link
              href="/scholarships"
              className="font-medium text-status-open underline underline-offset-2"
            >
              scholarships hub
            </Link>{" "}
            for scholarships offered directly by Australian universities.
          </p>
        </ProfileSection>
      )}

      <ProfileSection id="qualifications" title="Your qualifications and English">
        <div className="flow-copy">
          <CountryGuideParagraphs country={c} section="credentials" />
        </div>
        {c.qualificationTable && (
          <div className="mt-5">
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full border-collapse text-left font-body text-sm">
<caption className="sr-only">Qualification recognition and entry requirements</caption>
                <thead>
                  <tr className="bg-mist">
                    {c.qualificationTable.columns.map((col) => (
                      <th scope="col"
                        key={col}
                        className="whitespace-nowrap px-4 py-2.5 font-utility text-xs font-semibold tracking-wide text-slate uppercase"
                      >
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {c.qualificationTable.rows.map((row, i) => (
                    <tr key={i} className="border-t border-line align-top">
                      {row.map((cell, j) => (
                        <td key={j} className="px-4 py-2.5 text-ink">
                          {cell ?? "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {c.qualificationTable.note && (
              <p className="mt-2 font-body text-xs text-slate">{c.qualificationTable.note}</p>
            )}
          </div>
        )}
        <AcademicEntryEvidence countryCode={c.code} />
      </ProfileSection>

      <ProfileSection id="student-visa" narrow title="The student visa">
        <div className="flow-copy">
          <p>
            International students hold the subclass 500 student visa. You apply
            after you receive and accept an offer and the university issues a
            Confirmation of Enrolment. You must meet the Genuine Student
            requirement, which replaced the Genuine Temporary Entrant test in
            March 2024, and show genuine access to funds.
          </p>
          <CountryGuideParagraphs country={c} section="visaNote" />
          {nepalExample && (
            <p className="text-sm text-slate">
              Historical figures:{" "}<a href={NEPAL_GRANT_RATE_REPORT} className="font-medium text-status-open underline underline-offset-2">Home Affairs December 2025 report, table 3.03</a> (source checked <time dateTime={NEPAL_DATA_REVIEWED}>26 December 2026</time>). Newer decision counts not independently verified.
            </p>
          )}
          <p>
            Full detail on the visa itself, conditions, and family members is on
            the{" "}
            <Link
              href="/visas/student-500"
              className="font-medium text-status-open underline underline-offset-2"
            >
              subclass 500 page
            </Link>
            .
          </p>
        </div>
      </ProfileSection>

      <ProfileSection narrow title="After you graduate">
        <div className="flow-copy">
          <p>
            Eligible graduates of Australian degrees may apply for a{" "}
            <Link
              href="/visas/temporary-graduate-485"
              className="font-medium text-status-open underline underline-offset-2"
            >
              Temporary Graduate visa (subclass 485)
            </Link>
            , if they meet the age, qualification, study, English and other
            requirements that apply when they lodge. Temporary work rights and
            future skilled migration or permanent residence are not guaranteed.
            {(isMyanmar || isNigeria) && " Australia Awards recipients must leave Australia for at least two years after completing the scholarship; check your individual award and visa conditions."}
          </p>
          <p>
            Check where you stand with the{" "}
            <Link
              href="/visas/points-calculator"
              className="font-medium text-status-open underline underline-offset-2"
            >
              points calculator
            </Link>{" "}
            and track demand in the{" "}
            <Link
              href="/visas/invitation-rounds"
              className="font-medium text-status-open underline underline-offset-2"
            >
              SkillSelect invitation rounds
            </Link>
            .
          </p>
        </div>
      </ProfileSection>

      <ProfileSection narrow title={(isMyanmar || hasCourseSpecificBudget) ? "Fields to explore" : `Popular fields for ${c.demonym} students`}>
        <ul className="flex flex-col gap-1.5">
          {c.popularFields.map((f) => (
            <li key={f} className="flex gap-2 font-body text-base text-ink">
              <span className="text-status-open">·</span>
              {f}
            </li>
          ))}
        </ul>
        <p className="mt-3 font-body text-sm text-slate">
          Browse{" "}
          <Link
            href="/study"
            className="font-medium text-status-open underline underline-offset-2"
          >
            programs by subject
          </Link>{" "}
          to compare entry requirements, courses and fees.
        </p>
      </ProfileSection>

      <FaqSection id="common-questions" heading={`Studying in Australia from ${c.name}: common questions`} items={c.faq} />

      <ProfileSection narrow title="Applying from another country">
        <p className="mb-3 font-body text-sm text-slate">
          The generic steps are the same everywhere. What changes by country is
          agent-versus-direct application, how your qualifications convert,
          and the evidence required for your individual application.
        </p>
        <ul className="flex flex-wrap gap-2">
          {otherCountries.map((o) => (
            <li key={o.slug}>
              <Link
                href={`/international/${o.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-mist px-3 py-1 font-body text-sm text-ink transition-colors duration-150 hover:border-status-open/40 hover:text-status-open"
              >
                <span aria-hidden="true">{flagEmoji(o.code)}</span>
                {o.name}
              </Link>
            </li>
          ))}
        </ul>
      </ProfileSection>

      <div className="mt-10">
        <LastVerified date={c.lastVerified} sources={c.sources} />
      </div>

      <RelatedLinks items={related} className="mt-10 border-t border-ink/10 pt-8" />

      <p className="mt-8 font-body text-xs text-slate">
        This is general information for {c.demonym} applicants, not migration
        advice. Fees, visa rules, and university requirements change. Confirm
        every figure with the university and the Australian Government before you
        rely on it.
      </p>
    </main>
  );
}
