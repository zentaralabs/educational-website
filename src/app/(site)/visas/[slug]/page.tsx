import Link from "next/link";
import { notFound } from "next/navigation";
import { PageJumpLinks } from "@/components/site/PageJumpLinks";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FieldNotes } from "@/components/site/FieldNotes";
import { GuideContent } from "@/components/site/GuideContent";
import { ReadableCourseText } from "@/features/universities/ProgramOverview";
import { LastVerified } from "@/components/site/LastVerified";
import { ArrowUpRightIcon, CheckBadgeIcon } from "@/components/site/icons";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { FaqSection } from "@/components/site/FaqSection";
import { Fact, FactGrid } from "@/components/site/FactGrid";
import { RelatedLinks } from "@/components/site/RelatedLinks";
import { SectionHeading } from "@/components/site/SectionHeading";
import {
  EligibilityChecklist,
  VisaStreams,
  type VisaStream,
} from "@/components/site/visa-blocks";
import { faqJsonLd, visaFaq } from "@/lib/faq";
import { RELATED_LIMIT, guidesLinkingToVisa, visaRelated } from "@/lib/related-content";
import { ORGANIZATION_ID, personJsonLd } from "@/lib/author-jsonld";
import { SITE_URL, SITE_YEAR } from "@/lib/site-config";
import { extractFaqItems } from "@/lib/extract-faq";
import { authorInitials } from "@/lib/format";
import {
  getPublishedVisa,
  listPublishedInvitationRounds,
  listPublishedVisaSlugs,
} from "@/lib/queries/public-visas";
import { VISA_CATEGORY_LABELS } from "@/lib/visa-categories";
import { JsonLd } from "@/lib/json-ld";
import { composeTitle, pageMetadata } from "@/lib/page-metadata";

export const revalidate = 3600;

export async function generateStaticParams() {
  const slugs = await listPublishedVisaSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const visa = await getPublishedVisa(slug);
  if (!visa) return {};
  // Lead with "Subclass NNN" — that, not the Department's full official name,
  // is what people type. The old title spent its first 55 characters on
  // "Skilled Employer Sponsored Regional (Provisional) visa" and pushed the
  // subclass number out of the visible part of the snippet entirely.
  //
  // `meta_title` overrides that lead for rows where the code is not the query.
  // The bridging row spans 010/020/030, a string nobody searches, so it leads
  // with "Bridging visa" instead. See 0028_add_visa_meta_title.sql.
  const title = composeTitle(
    visa.meta_title ?? `Subclass ${visa.code} Visa`,
    [
      `Eligibility, ${visa.is_points_tested ? "Points" : "Requirements"} & Cost ${SITE_YEAR}`,
      `Eligibility & Cost ${SITE_YEAR}`,
      `${SITE_YEAR} Guide`,
    ],
  );
  const description =
    visa.short_description ??
    visa.summary ??
    `${visa.name} (subclass ${visa.code}): who it is for, eligibility, cost, processing time, and the pathway to permanent residence.`;
  return pageMetadata({
    title,
    description,
    path: `/visas/${slug}`,
    type: "article",
    image: `/visas/${slug}/og`,
  });
}

export default async function VisaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const visa = await getPublishedVisa(slug);
  if (!visa) notFound();

  const rounds = visa.is_points_tested
    ? await listPublishedInvitationRounds({ visaCode: visa.code, limit: 6 })
    : [];

  const streams = (visa.streams as VisaStream[] | null) ?? null;

  const contentFaq = (
    visa.content ? extractFaqItems(visa.content) : []
  ).map((f) => ({ q: f.question, a: f.answer }));
  const faqItems = [...visaFaq(visa), ...contentFaq];

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Visas", href: "/visas" },
    { label: `Subclass ${visa.code}` },
  ];

  const visaUrl = `${SITE_URL}/visas/${slug}`;
  // Article (not bare WebPage) so the byline, publisher and freshness date
  // the page already shows are machine-readable too -- the guides carry the
  // same block. `about` ties the page to the visa subclass it covers.
  const webPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${visaUrl}#article`,
    headline: visa.name,
    description: visa.short_description ?? visa.summary ?? undefined,
    url: visaUrl,
    mainEntityOfPage: { "@type": "WebPage", "@id": visaUrl },
    image: `${visaUrl}/og`,
    dateModified: visa.last_verified_at ?? undefined,
    about: `Australian visa subclass ${visa.code}`,
    author: visa.author
      ? personJsonLd(visa.author)
      : { "@id": ORGANIZATION_ID },
    publisher: { "@id": ORGANIZATION_ID },
  };

  const jsonLdBlocks: Record<string, unknown>[] = [webPageJsonLd, breadcrumbJsonLd(breadcrumbs)];
  if (faqItems.length > 0) {
    jsonLdBlocks.push(faqJsonLd(faqItems));
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-6 pt-8 pb-16">
      {jsonLdBlocks.map((block, i) => (
        <JsonLd key={i} data={block} />
      ))}

      <Breadcrumbs items={breadcrumbs} />

      <div className="page-hero">
        <p className="page-eyebrow">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-status-open" />
          Subclass {visa.code}
          {" · "}
          {VISA_CATEGORY_LABELS[visa.category] ?? visa.category}
          {visa.stream && ` · ${visa.stream}`}
        </p>
        {/* The subclass number is the strongest on-page signal for how people
            actually search ("student visa 500" beats "student visa"), and
            the eyebrow line above already carries it but a heading is worth
            more to both search and AI-answer engines than a badge is. Skip
            it for the bridging-visa row: its code is "010/020/030" (nobody
            searches that string) and its name already reads fine alone --
            same special-casing rationale as the meta_title override above. */}
        <h1 className="page-title">
          {visa.name}
          {!visa.code.includes("/") && ` (Subclass ${visa.code})`}
        </h1>
      </div>

      <section id="jump-visa-facts" className="mt-4 scroll-mt-6 rounded-xl border border-line bg-mist/30 p-4 sm:p-5" aria-labelledby="visa-facts-title">
      <h2 id="visa-facts-title" className="font-body text-base font-semibold text-ink">Visa at a glance</h2>
      <div className="mt-3 rounded-lg border border-line bg-paper p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate">Application charges</p>
        <p className="mt-1 break-words font-body text-base font-normal leading-relaxed text-neutral-900">{visa.base_application_charge || "Check current official visa charges"}</p>
        <div className="mt-2"><LastVerified date={visa.last_verified_at} /></div>
        <a href="https://immi.homeaffairs.gov.au/visas/getting-a-visa/fees-and-charges" className="mt-2 inline-block text-sm font-medium text-status-open underline underline-offset-2">Official visa fees ↗</a>
      </div>
      {visa.summary && (
        <div className="mt-4">
          <h3 className="mb-2 font-body text-sm font-semibold text-ink">Overview and key rules</h3>
          <ReadableCourseText text={visa.summary} bullets small />
        </div>
      )}
      <div className="mt-3 rounded-lg border border-line bg-paper px-3 py-2"><FactGrid>
        <Fact label="Stay period" value={visa.stay_period} />
        <Fact
          label="Permanent residence"
          value={
            visa.leads_to_pr
              ? "Yes, PR or a pathway to it"
              : "No, temporary only"
          }
        />
        <Fact
          label="Points tested"
          value={
            visa.is_points_tested
              ? `Yes${visa.min_points != null ? `, ${visa.min_points} minimum points; invitations may require more` : ""}`
              : "No"
          }
        />
      </FactGrid></div>
      {(visa.age_limit || visa.processing_time || visa.english_requirement || visa.work_experience_requirement || visa.occupation_list) && (
      <details className="mt-3 rounded-lg border border-line bg-paper p-3">
        <summary className="cursor-pointer text-sm font-semibold text-status-open">More visa requirements and processing information</summary>
        <FactGrid>
        <Fact label="Age limit" value={visa.age_limit} />
        <Fact label="Processing time" value={visa.processing_time} />
        <Fact label="English requirement" value={visa.english_requirement} />
        <Fact
          label="Work experience"
          value={visa.work_experience_requirement}
        />
        <Fact label="Skilled occupation list" value={visa.occupation_list} />
        </FactGrid>
      </details>)}
      <p className="mt-3 rounded-lg border border-line bg-paper px-3 py-2 font-body text-sm text-slate">
        These are general reference facts. <a href="https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing" target="_blank" rel="noopener noreferrer" className="font-medium text-brand underline underline-offset-4">Check current Home Affairs requirements ↗</a> before applying.
      </p>
      </section>

        {visa.author && (
          <div className="mt-5 flex items-center gap-3">
            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-ink font-utility text-xs font-semibold text-paper">
              {authorInitials(visa.author.name)}
            </span>
            <p className="font-body text-sm text-slate">
              By <span className="font-medium text-ink">{visa.author.name}</span>
              {visa.author.credentials && `, ${visa.author.credentials}`}
              {visa.reviewed_by && (
                <>
                  {" "}
                  &middot; Reviewed by {visa.reviewed_by.name}
                  {visa.reviewed_by.credentials &&
                    `, ${visa.reviewed_by.credentials}`}
                </>
              )}
            </p>
          </div>
        )}
      <PageJumpLinks items={[
        { id: "jump-visa-facts", label: "Fees & key facts" },
        Boolean(visa.eligibility || streams?.length) && { id: "jump-eligibility", label: "Eligibility" },
        Boolean(visa.pr_pathway) && { id: "jump-pr-pathway", label: "PR pathways" },
        Boolean(visa.content) && { id: "jump-visa-guide", label: "How it works" },
        Boolean(visa.conditions) && { id: "jump-conditions", label: "Conditions" },
        faqItems.length > 0 && { id: "jump-common-questions", label: "Common questions" },
        rounds.length > 0 && { id: "jump-invitation-rounds", label: "Invitation rounds" },
        Boolean(visa.last_verified_at || visa.source_urls?.length) && { id: "jump-sources", label: "Official sources" },
      ]} />
      {/* Eligibility checklist + streams sidebar. A two-column grid only when
          the visa actually has streams to show alongside; otherwise the
          checklist runs in the contained reading column. */}
      {(() => {
        const hasChecklist = Boolean(
          visa.eligibility && visa.eligibility.includes("\n- "),
        );
        const eligibilityBlock = hasChecklist ? (
          <EligibilityChecklist
            content={visa.eligibility as string}
            heading="Who it's for"
          />
        ) : visa.eligibility ? (
          <section>
            <SectionHeading>Who it&rsquo;s for</SectionHeading>
            <GuideContent content={visa.eligibility} />
          </section>
        ) : null;

        if (streams && streams.length > 0) {
          return (
            <div id="jump-eligibility" className="mt-8 scroll-mt-6 grid items-start gap-x-10 gap-y-8 lg:grid-cols-[1.6fr_1fr]">
              <div>{eligibilityBlock}</div>
              <VisaStreams streams={streams} />
            </div>
          );
        }
        return eligibilityBlock ? <div id="jump-eligibility" className="mt-8 max-w-2xl scroll-mt-6">{eligibilityBlock}</div> : null;
      })()}

      {visa.field_notes && (
        <div className="max-w-2xl">
          <FieldNotes date={visa.field_notes_observed_at} content={visa.field_notes} />
        </div>
      )}

      {visa.pr_pathway && (
        <section id="jump-pr-pathway" className="mt-8 max-w-2xl scroll-mt-6">
          <SectionHeading>Pathway to permanent residence</SectionHeading>
          <p className="font-body text-base leading-relaxed text-ink">
            {visa.pr_pathway}
          </p>
        </section>
      )}

      {visa.content && (
        <section id="jump-visa-guide" className="mt-8 max-w-2xl scroll-mt-6">
          <GuideContent content={visa.content} variant="steps" />
        </section>
      )}

      {visa.conditions && (
        <section id="jump-conditions" className="mt-8 max-w-2xl scroll-mt-6">
          <SectionHeading>Visa conditions</SectionHeading>
          <GuideContent content={visa.conditions} />
        </section>
      )}

      <FaqSection
        id="jump-common-questions"
        grid
        heading={`${visa.name} (subclass ${visa.code}): common questions`}
        items={faqItems}
      />

      {rounds.length > 0 && (
        <section id="jump-invitation-rounds" className="mt-10 scroll-mt-6 border-t border-ink/10 pt-6">
          <div className="flex items-baseline justify-between gap-3">
            <SectionHeading className="mb-0">
              Recent invitation rounds
            </SectionHeading>
            <Link
              href="/visas/invitation-rounds"
              className="font-body text-sm text-status-open underline underline-offset-2"
            >
              Full history
            </Link>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse font-utility text-sm">
<caption className="sr-only">Recent SkillSelect invitation rounds for subclass {visa.code}</caption>
              <thead>
                <tr className="border-b border-ink/15 text-left text-xs tracking-wide text-slate uppercase">
                  <th scope="col" className="py-2 pr-4 font-semibold">Round</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">Stream</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">Invitations</th>
                  <th scope="col" className="py-2 font-semibold">Min points</th>
                </tr>
              </thead>
              <tbody>
                {rounds.map((r) => (
                  <tr key={r.id} className="border-b border-ink/10">
                    <td className="py-2 pr-4 whitespace-nowrap">
                      {new Date(r.round_date).toLocaleDateString("en-AU", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                      {r.is_estimated && (
                        <span className="ml-1 text-status-pending">(est.)</span>
                      )}
                    </td>
                    <td className="py-2 pr-4">{r.stream ?? "—"}</td>
                    <td className="py-2 pr-4">
                      {r.invitations_issued?.toLocaleString("en-AU") ?? "—"}
                    </td>
                    <td className="py-2">{r.min_points ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 font-body text-sm text-slate">
            Not sure where you stand?{" "}
            <Link
              href="/visas/points-calculator"
              className="text-status-open underline underline-offset-2"
            >
              Work out your points
            </Link>{" "}
            for the {visa.code} and related visas.
          </p>
        </section>
      )}

      <RelatedLinks
        className="mt-12 border-t border-ink/10 pt-6"
        heading="Related guides and visas"
        items={visaRelated(slug).slice(0, RELATED_LIMIT)}
      />

      <RelatedLinks
        className="mt-8"
        heading="More guides that cover this visa"
        items={guidesLinkingToVisa(slug)}
      />

      <div id="jump-sources" className="mt-10 scroll-mt-6 flex items-center gap-2 rounded-xl bg-status-open/5 px-4 py-3">
        <CheckBadgeIcon className="h-4 w-4 flex-shrink-0 text-status-open" />
        <LastVerified date={visa.last_verified_at} sources={visa.source_urls} />
      </div>

      <p className="mt-4 font-body text-sm text-slate">
        Been through the {visa.name.toLowerCase()} yourself?{" "}
        <Link
          href={`/share-your-experience?page=${encodeURIComponent(`/visas/${slug}`)}&label=${encodeURIComponent(`${visa.name} (subclass ${visa.code})`)}`}
          rel="nofollow"
          className="font-medium text-status-open underline underline-offset-2"
        >
          Share what actually happened
        </Link>{" "}
        — it helps the next applicant more than another summary of the rules.
      </p>

      <p className="mt-6 font-body text-xs text-slate">
        This is general information, not immigration advice, and Where To
        Apply is not a registered migration agent. Visa criteria change
        often, so always confirm the current rules on the Department of Home
        Affairs website or with a registered migration agent (check their
        MARN on the OMARA website) before you apply.
      </p>

      <div className="mt-8 border-t border-ink/10 pt-6">
        <Link
          href="/visas"
          className="group inline-flex items-center gap-2 font-body text-sm font-medium text-ink"
        >
          <ArrowUpRightIcon className="h-3.5 w-3.5 rotate-[225deg] text-slate transition-colors group-hover:text-status-open" />
          All visa subclasses
        </Link>
      </div>
    </main>
  );
}
