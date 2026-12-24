import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { PointsCalculator } from "@/components/site/PointsCalculator";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { SITE_YEAR } from "@/lib/site-config";
import { JsonLd } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/page-metadata";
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
    <main className="mx-auto w-full max-w-2xl px-6 pt-8 pb-16">
      {jsonLd.map((block, i) => (
        <JsonLd key={i} data={block} />
      ))}

      <Breadcrumbs items={breadcrumbs} />

      <h1 className="page-title">
        Australia skilled migration points calculator
      </h1>
      <p className="mt-3 font-body text-base leading-relaxed text-slate">
        Add up your score for the points test that decides invitations for the{" "}
        <Link href="/visas/skilled-independent-189" className="text-status-open underline underline-offset-2">
          Skilled Independent (189)
        </Link>
        ,{" "}
        <Link href="/visas/skilled-nominated-190" className="text-status-open underline underline-offset-2">
          Skilled Nominated (190)
        </Link>
        , and{" "}
        <Link href="/visas/skilled-work-regional-491" className="text-status-open underline underline-offset-2">
          Skilled Work Regional (491)
        </Link>{" "}
        visas. The total updates as you change each answer.
      </p>

      <div className="mt-6 border-l-2 border-status-pending bg-mist p-4 text-sm leading-relaxed">
        <h2 className="font-display text-lg font-semibold">Federal points test changes: 1 July 2027</h2>
        <p className="mt-2">This calculator uses the current pre-July 2027 rules. Home Affairs announced changes to age, qualifications, priority housing-construction occupations, English and partner points, and removal of Professional Year points in the new test. It has not published the complete new scoring table in the 15 December announcement; do not treat this calculator as a forecast for the new test.</p>
        <p className="mt-2">EOI updates for the new test open 2 April 2027. If invited under the current test, lodge within your 60-day invitation period and by 30 June 2027 to be assessed under the current points test. <a href={FEDERAL_CHANGE} className="text-status-open underline underline-offset-2">Official announcement and transition dates</a>.</p>
      </div>
      <p className="mt-4 text-sm text-slate">Applying for Victorian nomination? The{" "}<Link href="/visas/victorian-points-calculator" prefetch={false} className="font-medium text-status-open underline underline-offset-2">Victorian Points Test calculator</Link>{" "}estimates the state’s separate ROI ranking score.</p>
      <div className="mt-8">
        <PointsCalculator />
      </div>

      <section className="mt-12">
        <h2 className="mb-4 font-display text-xl font-semibold text-ink">
          Points calculator: common questions
        </h2>
        <div className="flex flex-col gap-4">
          {FAQ.map((f) => (
            <div key={f.q}>
              <h3 className="font-body text-base font-semibold text-ink">{f.q}</h3>
              <p className="mt-1 font-body text-base leading-relaxed text-slate">
                {f.a}
              </p>
            </div>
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
