import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FaqSection } from "@/components/site/FaqSection";
import { RelatedLinks } from "@/components/site/RelatedLinks";
import { WhyTrust } from "@/components/site/WhyTrust";
import { ArrowUpRightIcon } from "@/components/site/icons";
import { VisasBrowser } from "@/components/site/VisasBrowser";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { faqJsonLd, terminated, type FaqItem } from "@/lib/faq";
import { itemListJsonLd } from "@/lib/itemlist-jsonld";
import { listAllBlogPostSlugs } from "@/lib/queries/public-blog-posts";
import { listPublishedVisas, type PublicVisaListRow } from "@/lib/queries/public-visas";
import { VISA_CATEGORY_LABELS, VISA_CATEGORY_ORDER } from "@/lib/visa-categories";
import { JsonLd } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/page-metadata";

export const revalidate = 3600;

export const metadata = pageMetadata({
  title: "Australia Visa Subclasses for Students Explained",
  description:
    "Every Australian visa subclass an international student meets, from the student visa (subclass 500) to the graduate and skilled visas that follow. Plain-English breakdowns of eligibility, points, cost, and the pathway to permanent residence.",
  path: "/visas",
  type: "website",
});

// Existing comparison data stays available below the discovery directory.
const COMPARISON_CODES = ["500", "485", "189", "190", "491"];
const STUDENT_RULES_POST_SLUG = "student-visa-rules-changed-2-october-2026-whats-in-force";
const STUDENT_VISA_SOURCE = "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500";
const VISA_FINDER_SOURCE = "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-finder";
const VISA_LIST_SOURCE = "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing";
const GRADUATE_VISA_SOURCE = "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/temporary-graduate-485";
const SPONSORED_VISA_SOURCE = "https://immi.homeaffairs.gov.au/visas/employing-and-sponsoring-someone/sponsoring-workers/learn-about-sponsoring/visa-options";
const SKILLSELECT_ROUNDS_SOURCE = "https://immi.homeaffairs.gov.au/visas/working-in-australia/skillselect/rounds";

function byCode(visas: PublicVisaListRow[], code: string) {
  return visas.find((v) => v.code === code) ?? null;
}

function hubFaq(student500: PublicVisaListRow | null): FaqItem[] {
  const items: FaqItem[] = [
    {
      q: "What visa do I need to study in Australia?",
      a: "The Student visa (subclass 500) allows eligible international students to study in Australia. Since 2 October 2026, applicants normally need to be overseas both when applying and when the visa is granted. Only holders of eligible visas who qualify for an onshore exemption can apply in Australia. Course packaging is subject to eligibility rules, and Overseas Student Health Cover is generally required for the visa period. Confirm your circumstances with the Department of Home Affairs.",
    },
    {
      q: "How much does the Australian student visa cost?",
      a: student500?.base_application_charge
        ? `Base application charge for the subclass 500 student visa: ${terminated(student500.base_application_charge)} Charges are re-indexed on 1 July each year, and family members included in the application pay extra. See the subclass 500 page for the current figure and its source.`
        : "See the subclass 500 page for the current base application charge; it is re-indexed on 1 July each year.",
    },
    {
      q: "Can I stay in Australia after I finish my degree?",
      a: "Some graduates may qualify for the Temporary Graduate visa (subclass 485). It allows eligible graduates to stay temporarily, subject to its stream-specific requirements. Completing a course alone does not establish eligibility or grant permission to stay.",
    },
    {
      q: "Which visa leads to permanent residence after studying?",
      a: "There is no automatic or guaranteed route from study to permanent residence. Skilled independent (189) and state-nominated (190) visas are permanent options for eligible applicants. Subclass 491 is provisional and may be followed by a separate permanent visa application if its requirements are met. Employer-sponsored options include subclass 186; each visa and stream has separate criteria. You do not have to follow a single study-to-work sequence.",
    },
    {
      q: "Are student visas points-tested?",
      a: "No. The points test applies only to the skilled migration visas (189, 190, 491). The student visa is assessed on the Genuine Student requirement, financial capacity, English, health, and character, not on a points score.",
    },
    {
      q: "How often does Australia issue skilled visa invitations?",
      a: "Federal SkillSelect rounds cover the subclass 189 points-tested visa and subclass 491 family-sponsored stream. Their timing, invitation numbers and points cut-offs vary; there is no guaranteed monthly schedule. States and territories separately select candidates for subclass 190 and state-nominated subclass 491 visas. Our invitation-rounds tracker records published federal results.",
    },
  ];
  return items;
}

export default async function VisasIndexPage() {
  // A cached, slug-only publication check keeps the curated link from pointing
  // to a withdrawn article. Failure of this optional read must not hide the
  // visa guidance or official sources.
  const [visas, blogSlugs] = await Promise.all([
    listPublishedVisas(),
    listAllBlogPostSlugs().catch(() => [] as string[]),
  ]);
  const hasStudentRulesPost = blogSlugs.includes(STUDENT_RULES_POST_SLUG);

  const presentCategories = new Set(visas.map((v) => v.category));
  const firstCategories = ["student", "graduate", "skilled", "employer-sponsored"];
  const groups = [
    ...firstCategories.filter((c) => presentCategories.has(c)),
    ...VISA_CATEGORY_ORDER.filter((c) => presentCategories.has(c) && !firstCategories.includes(c)),
    ...[...presentCategories].filter((c) => !VISA_CATEGORY_ORDER.includes(c)),
  ].map((key) => ({ key, label: VISA_CATEGORY_LABELS[key] ?? key }));

  const breadcrumbs = [{ label: "Home", href: "/" }, { label: "Visas" }];

  const comparison = COMPARISON_CODES.map((c) => byCode(visas, c)).filter(
    (v): v is PublicVisaListRow => v != null,
  );
  const lastVerified = visas
    .map((v) => v.last_verified_at)
    .filter((d): d is string => Boolean(d))
    .sort()
    .at(-1) ?? null;

  const faqItems = hubFaq(byCode(visas, "500"));

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 sm:px-6">
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      {visas.length > 0 && (
        <JsonLd data={itemListJsonLd({
                name: "Australian student, graduate, and skilled visa subclasses",
                items: visas.map((v) => ({ path: `/visas/${v.slug}`, name: v.name })),
              })} />
      )}
      <JsonLd data={faqJsonLd(faqItems)} />

      <Breadcrumbs items={breadcrumbs} />

      <header className="mt-4 rounded-xl border border-line bg-mist/40 p-4 sm:p-6">
        <h1 className="font-body text-[1.8rem] leading-tight font-semibold tracking-tight text-ink sm:text-[2.3rem]">
          Australian visas
        </h1>
        <p className="mt-2 max-w-[65ch] font-body text-base leading-relaxed text-slate">
          Browse visas for study, work, family or visits to Australia.
        </p>
        <p className="mt-3 max-w-[65ch] font-body text-sm text-ink">
          Each visa has separate requirements. Study does not guarantee permanent residence.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 font-body text-sm">
          <a href={VISA_FINDER_SOURCE} className="font-semibold text-status-open underline underline-offset-2">Official visa finder ↗</a>
          <a href={VISA_LIST_SOURCE} className="font-medium text-status-open underline underline-offset-2">Full Home Affairs visa list ↗</a>
        </div>
      </header>

      <nav aria-label="Useful visa tools" className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-line bg-paper px-3 py-2.5 font-body text-sm">
        <span className="font-semibold text-ink">Visa tools:</span>
        {[
          { href: "/visas/points-calculator", label: "Federal points calculator" },
          { href: "/visas/victorian-points-calculator", label: "Victorian Points Test" },
          { href: "/visas/invitation-rounds", label: "Invitation rounds" },
        ].map((tool) => (
          <Link key={tool.href} href={tool.href} prefetch={false} className="inline-flex min-h-10 items-center gap-1 font-medium text-status-open underline underline-offset-2">
            {tool.label}<ArrowUpRightIcon className="h-3.5 w-3.5 shrink-0" />
          </Link>
        ))}
      </nav>

      {visas.length === 0 ? (
        <p className="mt-8 font-body text-base text-slate">No visa subclasses published yet.</p>
      ) : (
        <VisasBrowser visas={visas} groups={groups} />
      )}

      {hasStudentRulesPost && (
        <p className="mt-6 rounded-lg border border-line bg-mist/40 p-3 font-body text-sm text-slate">
          Planning a student visa application? Read our{" "}
          <Link href={`/blog/${STUDENT_RULES_POST_SLUG}`} prefetch={false} className="text-status-open underline underline-offset-2">
            guide to the student visa rules in force since 2 October 2026
          </Link>
          , including who can still apply from within Australia.
        </p>
      )}

      {comparison.length >= 2 && (
        <details className="mt-6 rounded-xl border border-line p-4 sm:p-5">
          <summary className="cursor-pointer font-body text-lg font-semibold text-ink">Compare selected student, graduate and skilled visas</summary>
          <p className="my-3 font-body text-sm text-slate">Recorded figures for selected subclasses. A points floor is not an invitation; any permanent residence pathway is conditional.</p>
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[40rem] border-collapse text-left font-body text-sm">
<caption className="sr-only">Australian visa subclasses compared</caption>
              <thead>
                <tr className="border-b border-line bg-mist">
                  <th scope="col" className="px-4 py-3 font-body text-xs font-semibold text-slate">
                    Visa
                  </th>
                  <th scope="col" className="px-4 py-3 font-body text-xs font-semibold text-slate">
                    Stay
                  </th>
                  <th scope="col" className="px-4 py-3 font-body text-xs font-semibold text-slate">
                    Points-tested
                  </th>
                  <th scope="col" className="px-4 py-3 font-body text-xs font-semibold text-slate">
                    Base charge
                  </th>
                  <th scope="col" className="px-4 py-3 font-body text-xs font-semibold text-slate">
                    PR or potential pathway
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {comparison.map((v) => (
                  <tr key={v.slug}>
                    <td className="px-4 py-3">
                      <Link
                        href={`/visas/${v.slug}`}
                        className="font-medium text-ink underline decoration-slate/30 underline-offset-2 hover:decoration-ink"
                      >
                        {v.name}
                      </Link>
                      <span className="mt-0.5 block font-utility text-xs text-slate">
                        Subclass {v.code}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate">{v.stay_period ?? "—"}</td>
                    <td className="px-4 py-3 text-slate">
                      {v.is_points_tested
                        ? v.min_points != null
                          ? `Yes (floor ${v.min_points})`
                          : "Yes"
                        : "No"}
                    </td>
                    <td className="px-4 py-3 text-slate">
                      {v.base_application_charge ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-slate">
                      {v.leads_to_pr ? "PR or potential pathway; check criteria" : "Not marked as a pathway"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 font-body text-xs text-slate">Check current charges, sources and verification dates on each subclass page.</p>
        </details>
      )}

      <FaqSection heading="Australian visas: common questions" items={faqItems} />
      <p className="mt-3 font-body text-sm text-slate">
        Official sources:{" "}
        <a href={STUDENT_VISA_SOURCE} className="text-status-open underline underline-offset-2">
          Student visa eligibility and application location
        </a>
        {" · "}
        <a href={SKILLSELECT_ROUNDS_SOURCE} className="text-status-open underline underline-offset-2">
          SkillSelect invitation rounds
        </a>
        {" · "}
        <a href={GRADUATE_VISA_SOURCE} className="text-status-open underline underline-offset-2">Temporary Graduate visa</a>
        {" · "}
        <a href={SPONSORED_VISA_SOURCE} className="text-status-open underline underline-offset-2">Employer-sponsored visa options</a>.
      </p>

      <RelatedLinks
        className="mt-12"
        items={[
          {
            href: "/guides/study-to-permanent-residence-pathway-australia",
            label: "Explore possible study-to-PR pathways",
          },
          {
            href: "/guides/proving-funds-for-an-australian-student-visa",
            label: "Proving you can afford to study in Australia",
          },
          {
            href: "/guides/working-while-you-study-in-australia",
            label: "Working while you study: the 48-hour rule",
          },
          {
            href: "/guides/what-to-do-if-your-student-visa-is-refused",
            label: "What to do if your student visa is refused",
          },
          {
            href: "/international",
            label: "How the student visa works for applicants from your country",
          },
          {
            href: "/guides/how-the-australian-points-test-works",
            label: "How the skilled migration points test works",
          },
        ]}
      />

      <WhyTrust className="mt-10" />
      {lastVerified && (
        <p className="mt-6 font-body text-xs text-slate">
          Most recent recorded subclass verification:{" "}
          <time dateTime={lastVerified}>{new Date(lastVerified).toLocaleDateString("en-US", {
            year: "numeric", month: "long", day: "numeric",
          })}</time>. Individual pages have their own verification dates and sources.
        </p>
      )}
    </main>
  );
}
