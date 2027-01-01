import { AIB_SLUG } from "@/lib/aib-online";
import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { CostCalculator } from "@/components/site/CostCalculator";
import { FaqSection } from "@/components/site/FaqSection";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { faqJsonLd } from "@/lib/faq";
import { SITE_YEAR } from "@/lib/site-config";
import { listCollectionUniversities } from "@/lib/queries/public-collections";
import { JsonLd } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/page-metadata";

export const revalidate = 3600;

const title = `Cost of Studying in Australia Calculator (${SITE_YEAR})`;
const description =
  "Work out the full cost of studying in Australia as an international student: tuition, rent, food, transport, health cover, the student visa, and flights, for one year and the whole degree. Includes what you need to show for the visa.";

export const metadata = pageMetadata({
  title,
  description,
  path: "/cost-calculator",
  type: "website",
});

const FAQ = [
  {
    q: "How much does it cost to study in Australia for international students?",
    a: "It depends on the course, city, accommodation and personal expenses. Enter the actual course tuition and check current quotes for health cover, transport and visa charges. The calculator estimates a single student’s first year and full degree, not a guaranteed total.",
  },
  {
    q: "How much money do I need to show for an Australian student visa?",
    a: "For a solo student staying at least 12 months, the funds method includes A$29,710 in annual living costs, applicable course fees and travel costs. Payments already made and other circumstances affect the figure. Other evidence methods exist; check Home Affairs. Family members require an exemption under rules effective 2 October 2026, and this calculator does not estimate dependent costs.",
  },
  {
    q: "Is this cost calculator accurate?",
    a: "It gives a planning estimate using indicative 2026 ranges, not a quote. Rent is the largest and most variable cost and the calculator uses a midpoint. Tuition depends on your exact course, and OSHC and airfares vary by provider and season. Use it to plan, then get real figures before you commit.",
  },
  {
    q: "What is the cheapest way to study in Australia?",
    a: "Compare the published fee and duration for the exact course, local rent, transport, and confirmed scholarships. A less expensive university or shared accommodation may lower costs, but do not assume all regional cities or courses are cheaper.",
  },
  {
    q: "Does the calculator include working part-time?",
    a: "No. The budget does not assume any income from employment. Work eligibility, limits and job availability vary; check your visa conditions before planning around employment.",
  },
];

const breadcrumbs = [
  { label: "Home", href: "/" },
  { label: "Cost calculator" },
];

export default async function CostCalculatorPage() {
  const raw = await listCollectionUniversities();
  const universities = raw
    .filter((u) => u.slug !== AIB_SLUG)
    .map((u) => ({ slug: u.slug, name: u.name, minTuition: u.minTuition }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const jsonLd = [breadcrumbJsonLd(breadcrumbs), faqJsonLd(FAQ)];

  return (
    <main className="mx-auto w-full max-w-5xl px-5 pt-8 pb-16 sm:px-6">
      {jsonLd.map((block, i) => (
        <JsonLd key={i} data={block} />
      ))}

      <Breadcrumbs items={breadcrumbs} />

      <h1 className="page-title">
        Cost of studying in Australia calculator
      </h1>
      <p className="mt-3 max-w-2xl text-base text-slate">Estimate tuition, living costs and one-off expenses for one international student. Your totals update instantly as you change your plan.</p>

      <div className="mt-4">
        <CostCalculator universities={universities} />
      </div>

      <FaqSection heading="Cost of studying in Australia: common questions" items={FAQ} />

      <div className="mt-10 border-t border-ink/10 pt-6">
        <h2 className="mb-3 font-body text-xs font-semibold tracking-wide text-slate uppercase">
          Bring the cost down
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {[
            { href: "/best/affordable-australian-universities-for-international-students", label: "Most affordable universities" },
            { href: "/best/regional-australian-universities-for-skilled-migration", label: "Regional universities (migration points)" },
            { href: "/cost-of-living", label: "Cost of living by city" },
            { href: "/scholarships", label: "Scholarships for international students" },
            { href: "/universities", label: "Browse all universities" },
            { href: "/best/australian-universities-with-no-application-fee", label: "Universities with no application fee" },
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
