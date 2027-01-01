import Link from "next/link";
import { SYDNEY_BUSINESS_FEES } from "@/lib/sydney-affordability";
import { formatCurrency } from "@/lib/format";

const aud = (value: number) => formatCurrency(value, "AUD");
const sourceLink = "underline underline-offset-4 decoration-line hover:decoration-ink";

export function SydneyFeeComparison() {
  return (
    <section aria-labelledby="sydney-2027-costs" className="mt-8 space-y-4">
      <div>
        <p className="font-utility text-xs font-semibold uppercase tracking-wide text-status-open">Checked 1 January 2027</p>
        <h2 id="sydney-2027-costs" className="mt-2 font-display text-2xl font-semibold text-ink">2027 international tuition: business and commerce</h2>
        <p className="mt-2 font-body text-sm leading-relaxed text-slate">
          All are three-year full-time bachelor degrees. The amounts are Australian dollars before any scholarship, sorted from lowest to highest among these five examples. Other universities, subjects and campuses may have different rates.
        </p>
      </div>
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full border-collapse text-left font-body text-sm">
          <caption className="sr-only">Published 2027 international business and commerce tuition examples for five Sydney-area universities</caption>
          <thead className="bg-mist">
            <tr>
              <th scope="col" className="w-2/3 px-3 py-3 font-semibold text-ink sm:px-4">University and course</th>
              <th scope="col" className="px-3 py-3 font-semibold text-ink sm:px-4">2027 tuition (AUD)</th>
            </tr>
          </thead>
          <tbody>
            {SYDNEY_BUSINESS_FEES.map((row) => (
              <tr key={row.slug} className="border-t border-line align-top">
                <th scope="row" className="px-3 py-3 font-normal sm:px-4">
                  <Link href={`/universities/${row.slug}`} className={`font-semibold text-ink ${sourceLink}`}>{row.name}</Link>
                  <span className="mt-1 block text-slate">{row.course}</span>
                  <span className="mt-1 block text-xs text-slate">{row.campus} · CRICOS {row.cricos}</span>
                  <span className="mt-2 block space-x-2 text-xs text-status-open">
                    <a href={row.feeSource} className={sourceLink}>Official fees</a>
                    {row.courseSource !== row.feeSource && <a href={row.courseSource} className={sourceLink}>Course</a>}
                    <a href={row.register} className={sourceLink}>TEQSA</a>
                  </span>
                </th>
                <td className="px-3 py-3 text-ink sm:px-4">
                  <span className="whitespace-nowrap font-semibold">{aud(row.amount)}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-slate">{row.basis}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="font-body text-sm leading-relaxed text-slate">
        The figures are not guaranteed for all three years. Universities may review fees annually and some charge by subject. Compare your own intake and official offer; do not assume a course-wide discount.
      </p>
      <section aria-labelledby="sydney-budget-example" className="rounded-xl border border-line bg-mist p-4 font-body text-sm leading-relaxed text-ink">
        <h3 id="sydney-budget-example" className="font-display text-lg font-semibold">Build your first-year budget</h3>
        <p className="mt-2">A worked scenario, not a market rent estimate: at Southern Cross University’s A$27,000 tuition, suppose you find a room for A$350 a week and budget A$150 a week for food, transport, utilities and other living costs.</p>
        <dl className="mt-3 space-y-1">
          <div className="flex justify-between gap-3"><dt>Tuition</dt><dd>{aud(27000)}</dd></div>
          <div className="flex justify-between gap-3"><dt>Rent (52 weeks × A$350)</dt><dd>{aud(350 * 52)}</dd></div>
          <div className="flex justify-between gap-3"><dt>Other living (52 × A$150)</dt><dd>{aud(150 * 52)}</dd></div>
          <div className="flex justify-between gap-3 border-t border-line pt-2 font-semibold"><dt>Illustrative subtotal</dt><dd>{aud(27000 + 52 * (350 + 150))}</dd></div>
        </dl>
        <p className="mt-3">Add your actual OSHC, visa, flights, deposits, temporary accommodation, setup and any student-services fees. Check <a href="https://transportnsw.info/tickets-fares/fares/adult-opal-fares" className={sourceLink}>current Opal fares</a> against your likely campus commute. Visa financial-capacity requirements are separate: consult <a href="https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500" className={sourceLink}>Home Affairs</a>.</p>
        <p className="mt-3">Scholarship example: a confirmed 20% fee award on A$37,661 would reduce the first-year fee by roughly A$7,532 to A$30,129. This is arithmetic, not an advertised award. Check eligibility, renewal and exclusions before subtracting any scholarship.</p>
      </section>
      <section className="rounded-xl border border-line p-4 font-body text-sm leading-relaxed text-ink">
        <h3 className="font-display text-lg font-semibold">Other universities and non-university options</h3>
        <p className="mt-2">The University of Notre Dame Australia offers a Sydney <a href="https://www.notredame.edu.au/programs/school-of-business/undergraduate/bachelor-of-commerce" className={sourceLink}>Bachelor of Commerce</a>. Its <a href="https://www.notredame.edu.au/__data/assets/pdf_file/0029/460595/2027-Indicative-Annual-International-Fees.pdf" className={sourceLink}>2027 fee schedule</a> quotes discipline-based prices rather than a fixed course fee. Request a personalised quote; it is not ranked above.</p>
        <p className="mt-3">A low-cost institute is not necessarily a university. For example, <a href="https://www.teqsa.gov.au/provider/kaplan-business-school-pty-limited" className={sourceLink}>Kaplan Business School</a> is listed by TEQSA as an Institute of Higher Education, distinct from an Australian University. It may suit some students, but compare registration, the exact qualification, CRICOS listing, campus and written fees separately.</p>
        <p className="mt-3">Use <a href="https://www.teqsa.gov.au/students/checking-provider-registration-or-course-accreditation" className={sourceLink}>TEQSA’s registration guidance</a> and <a href="https://cricos.education.gov.au/" className={sourceLink}>CRICOS</a> before paying an international course deposit. See our <Link href="/best/private-universities-in-australia-for-international-students" className={sourceLink}>private university and provider guide</Link> for alternative pathways.</p>
      </section>
    </section>
  );
}
