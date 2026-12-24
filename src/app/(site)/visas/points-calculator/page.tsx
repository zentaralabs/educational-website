import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { PointsCalculator } from "@/components/site/PointsCalculator";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { SITE_YEAR } from "@/lib/site-config";
import { JsonLd } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/page-metadata";
import { CalculatorSwitcher } from "@/features/visas/calculators/CalculatorSwitcher";
import { FEDERAL_CHANGE } from "@/features/visas/vpt/score";

export const revalidate = 3600;

export const metadata = pageMetadata({
  title: `Australia PR Points Calculator ${SITE_YEAR} (189, 190, 491)`,
  description:
    "Free calculator for the Australian skilled migration points test. Add up your points for the subclass 189, 190, and 491 visas from age, English, work experience, qualifications, study, partner, and nomination.",
  path: "/visas/points-calculator",
  type: "website",
});

const FAQ = [
  {
    q: "How many points do I need for the 189 visa?",
    a: "Under the current federal test the minimum is 65 points. Actual invitation scores vary by occupation and invitation round. State and territory nomination has separate selection criteria; the minimum federal score does not guarantee nomination or invitation.",
  },
  {
    q: "How are points awarded under the current test?",
    a: "The current test awards up to 30 points for age, 20 for English, 20 for qualifications and 20 for combined skilled work experience. Other eligible factors and nomination or sponsorship can add points. Only claim categories you can substantiate.",
  },
  {
    q: "Does the 189, 190, or 491 use the same points test?",
    a: "Yes, the same federal points test applies to all three. The difference is nomination: the 190 adds 5 points for state nomination and the 491 adds 15 for regional nomination or eligible family sponsorship. The 189 has no nomination and no bonus.",
  },
  {
    q: "How can I increase my points?",
    a: "Under the current test, qualifying English, partner skills, Professional Year, community-language credentials and further skilled work experience can add points if all relevant conditions are met. The announced July 2027 changes remove Professional Year points, so check the rules that will apply to your intended lodgement.",
  },
  {
    q: "Is this calculator official?",
    a: "No. It uses the current published points values but does not replace the Department of Home Affairs points tool or advice from a registered migration agent. It does not check your occupation, skills assessment, or exact age at invitation.",
  },
];

const breadcrumbs = [
  { label: "Home", href: "/" },
  { label: "Visas", href: "/visas" },
  { label: "Points calculator" },
];

export default function PointsCalculatorPage() {
  const jsonLd = [
    breadcrumbJsonLd(breadcrumbs),
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQ.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ];

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pt-6 pb-16 sm:px-6">
      {jsonLd.map((block, i) => (
        <JsonLd key={i} data={block} />
      ))}

      <Breadcrumbs items={breadcrumbs} />

      <header className="mt-4">
        <p className="page-eyebrow">Australia · Skilled migration tools</p>
        <h1 className="mt-1 font-display text-2xl leading-tight font-semibold text-ink sm:text-4xl">Australian PR points calculator</h1>
        <p className="mt-2 text-sm text-slate sm:text-base">Choose a test and estimate your points.</p>
      </header>
      <CalculatorSwitcher active="federal" />

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-l-2 border-status-pending bg-mist/60 px-3 py-2 text-xs leading-relaxed sm:text-sm">
        <strong className="text-ink">Current federal rules</strong>
        <span className="text-slate">New points test starts 1 July 2027.</span>
        <a href="#federal-changes" className="font-semibold text-status-open underline underline-offset-2">What changes?</a>
      </div>
      <PointsCalculator />

      <section id="federal-changes" className="mt-9 scroll-mt-28 border-y border-line py-5">
        <h2 className="font-display text-xl font-semibold text-ink">Federal points test changes: 1 July 2027</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate">This tool uses the current pre-July 2027 rules. The future scoring table was not published in the December announcement. Do not use this calculation to forecast your new-test score.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[["2 Apr 2027", "EOIs can be updated for the new test."], ["30 Jun 2027", "Last day to lodge under the current test; also meet your individual 60-day invitation deadline."], ["1 Jul 2027", "New federal points test begins."]].map(([date, detail]) => (
            <div key={date} className="border-t-2 border-status-pending bg-mist/50 p-3">
              <p className="font-semibold text-ink">{date}</p>
              <p className="mt-1 text-xs leading-relaxed text-slate">{detail}</p>
            </div>
          ))}
        </div>
        <details className="mt-4 text-sm text-slate">
          <summary className="cursor-pointer font-semibold text-status-open">Read the announced changes</summary>
          <p className="mt-2 leading-relaxed">Home Affairs announced changes to age, qualifications, priority housing-construction occupations, English and partner points, and removal of Professional Year points. <a href={FEDERAL_CHANGE} className="text-status-open underline underline-offset-2">Official announcement and transition dates</a>.</p>
        </details>
      </section>

      <section className="mt-12">
        <h2 className="mb-4 font-display text-xl font-semibold text-ink">
          Points calculator: common questions
        </h2>
        <div className="flex flex-col gap-4">
          {FAQ.map((f) => (
            <details key={f.q} className="border-b border-line pb-3">
              <summary className="cursor-pointer font-body text-base font-semibold text-ink">{f.q}</summary>
              <p className="mt-1 font-body text-base leading-relaxed text-slate">
                {f.a}
              </p>
            </details>
          ))}
        </div>
      </section>

      <p className="mt-10 font-body text-xs text-slate">
        This is general information, not immigration advice, and Where To
        Apply is not a registered migration agent. This calculator estimates
        points from published rules; it is not the Department of Home
        Affairs&rsquo; own tool and does not check your occupation or skills
        assessment — always confirm your score with a registered migration
        agent (check their MARN on the OMARA website) before you rely on it.
      </p>

      <div className="mt-6 border-t border-line pt-6">
        <Link
          href="/visas"
          className="font-body text-sm text-slate underline underline-offset-2 hover:text-ink"
        >
          ← All visa subclasses
        </Link>
      </div>
    </main>
  );
}
