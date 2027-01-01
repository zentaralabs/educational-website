import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { JsonLd } from "@/lib/json-ld";
import { AIB_ABOUT, AIB_APPLY, AIB_ENTRY, AIB_FEES, AIB_MBA, AIB_NAME, AIB_ONLINE_NOTICE, AIB_PROFILE, AIB_REGISTER } from "@/lib/aib-online";

const sourceClass = "font-medium text-status-open underline underline-offset-2";
const programmes = [
  ["Master of Business Administration", "master-of-business-administration"],
  ["MBA (Entrepreneurial Management)", "master-of-business-administration-entrepreneurial-management"],
  ["MBA (Finance)", "master-of-business-administration-finance"],
  ["MBA (Human Resource Management)", "master-of-business-administration-human-resource-management"],
  ["MBA (Logistics and Supply Chain Management)", "master-of-business-administration-logistics-and-supply-chain-management"],
  ["Graduate Certificate in Management", "graduate-certificate-in-management"],
  ["Graduate Diploma in Management", "graduate-diploma-in-management"],
  ["Master of Management", "master-of-management"],
  ["Doctor of Business Administration", "doctor-of-business-administration"],
  ["Doctor of Philosophy (Business)", "doctor-of-philosophy-business"],
] as const;

export function AibOnlineNotice() {
  return (
    <aside className="mt-4 rounded-xl border border-status-pending/30 bg-status-pending/5 p-4 font-body text-sm leading-relaxed text-ink">
      <strong>Online only, not a Student visa option.</strong>{" "}{AIB_ONLINE_NOTICE} See <a className={sourceClass} href={AIB_ABOUT}>AIB’s published registration and course information</a>.
    </aside>
  );
}

export function AibOnlineGuide({ deadlines = false }: { deadlines?: boolean }) {
  const breadcrumbs = [{ label: "Home", href: "/" }, { label: "Universities", href: "/universities" }, { label: AIB_NAME, ...(deadlines ? { href: AIB_PROFILE } : {}) }, ...(deadlines ? [{ label: "Online application information" }] : [])];
  return (
    <main className="mx-auto w-full max-w-3xl px-6 pt-8 pb-16">
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      <Breadcrumbs items={breadcrumbs} />
      <p className="page-eyebrow">Online postgraduate provider</p>
      <h1 className="page-title">{deadlines ? "Australian Institute of Business: online application dates" : AIB_NAME}</h1>
      <p className="mt-3 font-body text-base text-slate">A private Institute of Higher Education registered with TEQSA, based in Adelaide, offering postgraduate study through online delivery. It is not registered in the Australian University category.</p>
      <AibOnlineNotice />
      <section className="mt-8 space-y-3 font-body text-base leading-relaxed text-ink">
        <h2 className="font-display text-xl font-semibold">How to apply for online study</h2>
        <p>Applicants outside Australia may enquire about online eligibility and the next available start directly. Do not use Australian university semester dates, undergraduate intake recommendations or a Student visa timeline for AIB.</p>
        <p>The online MBA includes Graduate Certificate and Graduate Diploma milestones. Entry pathways consider relevant work experience as well as prior qualifications. A bachelor’s degree alone is not enough; check the exact direct MBA or Graduate Certificate pathway requirements.</p>
        <ul className="list-disc space-y-2 pl-5">
          <li><a className={sourceClass} href={AIB_APPLY}>Official application process and start-date enquiries</a></li>
          <li><a className={sourceClass} href={AIB_ENTRY}>MBA entry requirements</a></li>
          <li><a className={sourceClass} href={AIB_FEES}>Official MBA fees and payment options</a></li>
          <li><a className={sourceClass} href={AIB_REGISTER}>TEQSA registration and accredited courses</a></li>
        </ul>
        <p>Request a fee quote for your location and study plan. An Adelaide living-cost or visa budget does not apply to offshore online study.</p>
      </section>
      <section id="programs" className="mt-8 space-y-3 font-body text-sm leading-relaxed text-ink">
        <h2 className="font-display text-xl font-semibold">Postgraduate catalogue</h2>
        <p>Explore existing online postgraduate course profiles. Confirm whether the award is currently accepting applications on AIB’s <a className={sourceClass} href={AIB_ABOUT}>course and accreditation list</a>. No current undergraduate programme is listed.</p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {programmes.map(([name, slug]) => (
            <li key={slug}><Link className="block rounded-lg border border-line px-3 py-2 font-medium hover:bg-mist" href={`${AIB_PROFILE}/programs/${slug}`}>{name}</Link></li>
          ))}
        </ul>
        <a className={sourceClass} href={AIB_MBA}>Official online MBA overview</a>
      </section>
      <p className="mt-8 font-body text-sm text-slate">Eligibility checked 1 January 2027 against AIB and TEQSA. If you intend to travel to Australia on a Student visa, check <a className={sourceClass} href="https://cricos.education.gov.au/">CRICOS</a> and our <Link className={sourceClass} href="/deadlines">Australian campus application calendar</Link> for other providers.</p>
      {!deadlines && <Link className="mt-3 inline-block text-sm text-status-open underline" href={`${AIB_PROFILE}/deadlines`}>Online application information →</Link>}
    </main>
  );
}
