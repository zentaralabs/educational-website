import Link from "next/link";
import { SYDNEY_APPLY_URL, SYDNEY_DATES_URL, SYDNEY_FEE_ANSWER, SYDNEY_FEE_URL, SYDNEY_SCHOLARSHIP_URL } from "./sydney-deadlines";

const linkClass = "font-medium text-status-open underline underline-offset-2";

export function SydneyDeadlinesGuide() {
  return (
    <section aria-labelledby="sydney-dates" className="mt-6 space-y-5 font-body text-base leading-relaxed text-ink">
      <div className="border-y border-line py-4">
        <p className="page-eyebrow">Direct international coursework · August 2027</p>
        <p className="mt-2 font-display text-3xl font-semibold"><time dateTime="2027-05-29">29 May 2027</time></p>
        <p className="mt-1 text-sm text-slate">Standard application closing date; some courses close earlier or do not offer mid-year entry.</p>
      </div>
      <h2 id="sydney-dates" className="font-display text-xl font-semibold">2027 deadlines and teaching dates</h2>
      <div className="overflow-x-auto border-y border-line">
        <table className="w-full min-w-[25rem] text-left text-sm">
          <thead className="bg-mist text-slate">
            <tr><th scope="col" className="p-3">Intake</th><th scope="col" className="p-3">Standard international coursework deadline</th><th scope="col" className="p-3">Teaching begins</th></tr>
          </thead>
          <tbody>
            <tr className="border-t border-line"><th scope="row" className="p-3 font-medium">Semester 1</th><td className="p-3"><time dateTime="2026-12-01">1 Dec 2026</time><span className="block text-xs text-slate">Standard date passed</span></td><td className="p-3"><time dateTime="2027-02-22">22 Feb 2027</time></td></tr>
            <tr className="border-t border-line"><th scope="row" className="p-3 font-medium">Semester 2</th><td className="p-3"><time dateTime="2027-05-29">29 May 2027</time></td><td className="p-3"><time dateTime="2027-08-02">2 Aug 2027</time></td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-sm text-slate">Both undergraduate and postgraduate coursework use these standard dates. Honours, research and some professional degrees follow separate schedules. Source: <a className={linkClass} href={SYDNEY_DATES_URL}>Sydney’s official application and semester dates</a>.</p>
      <h2 className="font-display text-xl font-semibold">Did you miss February 2027?</h2>
      <p>Do not submit a late application before confirming your course is still accepting applicants. If it is closed, check whether the course offers August entry or plan for the next available start. Sydney’s mid-year semester begins in August, not July.</p>
      <p>For example, the university’s <a className={linkClass} href="https://www.sydney.edu.au/dam/corporate/documents/study/how-to-apply/international-admission-guide.pdf">2027 international undergraduate admission guide</a> lists both February and August starts for the Bachelor of Commerce (CRICOS 012849G) and Bachelor of Advanced Computing (093855E), but lists February only for the Bachelor of Media and Communications (115421A). Confirm live course availability before applying; an advertised intake is not a guarantee of a place.</p>
      <p>Professional degrees can close much earlier. The <a className={linkClass} href="https://www.sydney.edu.au/content/dam/corporate/documents/faculty-of-medicine-and-health/md-dmd/admissions-timeline-dmd.pdf#page=2">Doctor of Dental Medicine international timeline</a>, for instance, closed 2027 applications on 18 June 2026.</p>
      <h2 className="font-display text-xl font-semibold">Scholarship applicants: do not wait until May</h2>
      <p>The <a className={linkClass} href={SYDNEY_SCHOLARSHIP_URL}>Vice-Chancellor’s International Scholarships Scheme</a> has three Semester 2 offer deadlines: <strong>15 February, 22 March and 3 May 2027</strong>. An eligible student must have an unconditional admission offer by the applicable round; no separate scholarship form is required. Awards are merit-based, not guaranteed.</p>
      <p>The final scholarship round is 26 days before the general coursework application deadline. If funding is essential, apply early enough to satisfy any admission conditions before the scholarship round. Do not subtract an unconfirmed scholarship from your tuition budget.</p>
      <h2 className="font-display text-xl font-semibold">Applying from Nepal or overseas</h2>
      <p>Sydney lists the Nepalese Higher Secondary Education Certificate among its <a className={linkClass} href="https://www.sydney.edu.au/study/applying/how-to-apply/undergraduate/recognised-qualifications.html">recognised overseas qualifications</a>. Recognition does not establish your entry score: confirm the exact certificate, grades, subject prerequisites and English requirements for your degree. Applicants with overseas qualifications can normally use the university’s direct application or an authorised agent. International undergraduates studying Australian Year 12 in any country or the IB Diploma in Australia use <a className={linkClass} href="https://www.uac.edu.au/">UAC</a> and its own closing dates.</p>
      <p>{SYDNEY_FEE_ANSWER} <a className={linkClass} href={SYDNEY_FEE_URL}>Official fee and exemption rules</a>.</p>
      <div className="border-y border-line bg-mist px-4 py-4">
        <h2 className="font-display text-lg font-semibold">Your August intake checklist</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
          <li>Check your course’s August entry and decide if you need an earlier offer for a scholarship.</li>
          <li>Prepare academic records, English evidence, passport and any course-specific submissions.</li>
          <li>Follow the <a className={linkClass} href={SYDNEY_APPLY_URL}>university’s international application instructions</a>; verify the standard fee and exemptions.</li>
          <li>Allow time for the unconditional offer, fee payment, health cover, Confirmation of Enrolment and <Link className={linkClass} href="/visas/student-500">student visa</Link>. Check current visa processing guidance rather than assuming approval by a fixed date.</li>
        </ol>
      </div>
      <p className="text-xs text-slate">Official university sources checked 24 December 2026. Reconfirm your degree’s dates before applying.</p>
    </section>
  );
}
