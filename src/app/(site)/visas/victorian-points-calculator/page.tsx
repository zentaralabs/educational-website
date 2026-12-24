import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FaqSection } from "@/components/site/FaqSection";
import { JsonLd } from "@/lib/json-ld";
import { faqJsonLd } from "@/lib/faq";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { pageMetadata } from "@/lib/page-metadata";
import { VptCalculator } from "@/features/visas/vpt/VptCalculator";
import { VPT_CHECKED, VPT_SOURCE, VPT_PROGRAM, VPT_ROI, VPT_EARNINGS, FEDERAL_CHANGE } from "@/features/visas/vpt/score";

export const revalidate = 3600;
const path = "/visas/victorian-points-calculator";
const linkClass = "text-status-open font-medium underline underline-offset-2";
export const metadata = pageMetadata({
  title: "Victorian Points Test (VPT) Calculator 2026–27",
  description: "Estimate your Victorian skilled visa nomination score for 190 and 491. Calculate the seven VPT factors and understand how they differ from federal PR points.",
  path,
  type: "website",
});

const faq = [
  {q:"How is the Victorian Points Test different from federal PR points?",a:"Victoria ranks Registrations of Interest (ROIs) for state nomination using seven weighted factors. The federal SkillSelect points test assesses skilled visa eligibility. You need to meet both sets of requirements; the two scores are not added together."},
  {q:"How many Victorian points do I need to be invited?",a:"There is no fixed VPT threshold. Invitation outcomes depend on the relative scores of applicants, priority occupations and available nomination places. A high VPT score cannot guarantee an invitation."},
  {q:"Can I claim my overseas salary for Victoria?",a:"No. The earnings factor applies to eligible current skilled employment for applicants living and working in Victoria. Offshore applicants cannot claim salary points, but may qualify to submit a subclass 190 ROI under Victoria’s other criteria."},
  {q:"Can I apply for Victorian 491 nomination now?",a:"As checked on 24 December 2026, Victoria was not accepting new subclass 491 ROIs pending confirmation of its allocation. The VPT methodology covers 190 and 491, but calculating a score does not establish whether a program is open. Check the state program page."},
  {q:"What happens to federal migration points on 1 July 2027?",a:"Home Affairs has announced a new federal points test starting 1 July 2027 for subclasses 189, 190 and 491. This Victorian calculator uses the separately published 2026–27 state scoring table, not the future federal rules."},
];

const breadcrumbs = [{label:"Home",href:"/"},{label:"Visas",href:"/visas"},{label:"Victorian Points Test calculator"}];

export default function VictorianPointsCalculatorPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 pt-8 pb-16 sm:px-6">
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      <JsonLd data={faqJsonLd(faq)} />
      <Breadcrumbs items={breadcrumbs} />
      <p className="mt-5 page-eyebrow">Australia · Skilled migration · 2026–27</p>
      <h1 className="page-title">Victorian Points Test (VPT) calculator</h1>
      <p className="mt-3 text-base leading-relaxed text-ink/85">
        Calculate your estimated Victoria state nomination ranking points using the seven published scoring factors for subclasses 190 and 491. This is a different score from the{" "}
        <Link href="/visas/points-calculator" prefetch={false} className={linkClass}>Australian federal skilled migration points test</Link>.
      </p>
      <div className="mt-5 border-l-2 border-status-pending bg-mist px-4 py-3 text-sm leading-relaxed">
        <strong>No fixed pass mark.</strong> A VPT score ranks your ROI against others; it does not determine visa eligibility. As checked {VPT_CHECKED}, Victoria’s 491 program was not accepting new ROIs. Check{" "}
        <a className={linkClass} href={VPT_PROGRAM}>live program availability</a>{" "}before preparing a nomination application.
      </div>
      <VptCalculator />
      <section className="mt-9 space-y-4 leading-relaxed">
        <h2 className="font-display text-xl font-semibold">Example: why VPT and federal points differ</h2>
        <p>Consider a hypothetical 28-year-old with Proficient English, three completed years of eligible skilled employment, a master’s degree, an ANZSCO skill-level 1 occupation, no qualifying partner skills and A$100,000 in eligible Victorian annual earnings.</p>
        <p className="border-y border-line py-3 font-medium tabular-nums">300 + 100 + 40 + 75 + 50 + 0 + 39 = 604 VPT points.</p>
        <p>If the same applicant lives overseas, they cannot claim those Victorian earnings: the example score becomes 565. Neither figure is an invitation cut-off, and neither can be combined with a federal score.</p>
        <h2 className="font-display text-xl font-semibold">What your score does and does not mean</h2>
        <p>Victoria ranks eligible registrations across occupations and within nominated priority sectors, including health, social assistance, education and construction. Only particular occupations are prioritised. Check the{" "}
          <a className={linkClass} href={VPT_SOURCE}>current occupation list and points table</a>{" "}rather than assuming your whole industry qualifies.
        </p>
        <p>For the earnings factor, use the state’s{" "}<a className={linkClass} href={VPT_EARNINGS}>earnings estimation tool</a>{" "}first; employer superannuation is excluded, and part-time or casual work may need adjustment. Evidence is required if invited. No earnings is not an automatic bar to nomination.</p>
        <h2 className="font-display text-xl font-semibold">Before submitting a Victorian ROI</h2>
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          <li>Confirm visa eligibility and the relevant state nomination requirements, including a suitable valid skills assessment, age and English.</li>
          <li>Prepare or update the federal SkillSelect Expression of Interest (EOI), including accurate claims. The current minimum federal score is 65, not a guarantee of invitation.</li>
          <li>Submit a separate <a className={linkClass} href={VPT_ROI}>Victorian Registration of Interest (ROI)</a> when the relevant program is open.</li>
          <li>If selected, apply for Victorian nomination. A state nomination application or selection is not a visa grant.</li>
        </ol>
        <h2 className="font-display text-xl font-semibold">Federal points test changes from July 2027</h2>
        <p>Home Affairs announced a new federal system on 15 December 2026, with changes due to begin on 1 July 2027. People without an invitation will be able to update their EOI for the new test from 2 April 2027. Current-test invitees must meet their individual 60-day deadline and lodge by 30 June 2027 to be assessed under the current test. Read the <a className={linkClass} href={FEDERAL_CHANGE}>official transitional guidance</a>. This VPT calculator is separate and does not estimate future federal points.</p>
      </section>
      <FaqSection grid={false} heading="Victorian Points Test: common questions" items={faq} />
      <section className="mt-9 border-t border-line pt-5 text-sm text-slate">
        <h2 className="font-display text-lg font-semibold text-ink">Official sources</h2>
        <p className="mt-2">Scoring and program guidance checked {VPT_CHECKED} for the 2026–27 program.</p>
        <ul className="mt-2 space-y-2">
          <li><a className={linkClass} href={VPT_SOURCE}>Victorian Government — VPT scoring and priority occupations</a></li>
          <li><a className={linkClass} href={VPT_PROGRAM}>Victorian nomination program status</a></li>
          <li><a className={linkClass} href={VPT_EARNINGS}>Annual earnings estimation</a></li>
          <li><a className={linkClass} href={FEDERAL_CHANGE}>Home Affairs — new federal points test</a></li>
          <li><a className={linkClass} href="https://www.act.gov.au/migration/skilled-migrants/canberra-matrix">ACT Canberra Matrix (separate nomination system)</a></li>
        </ul>
        <p className="mt-4 text-xs leading-relaxed">This independent calculator is general information, not migration advice or an official government tool. Seek advice from a registered migration agent or Australian legal practitioner if you need help with your individual circumstances.</p>
        <Link href="/visas/points-calculator" prefetch={false} className={`mt-3 inline-block ${linkClass}`}>Compare with the federal points calculator →</Link>
      </section>
    </main>
  );
}
