import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { ArrowUpRightIcon } from "@/components/site/icons";
import { SydneyFeeComparison } from "@/components/site/SydneyFeeComparison";
import { SYDNEY_AFFORDABILITY_SLUG } from "@/lib/sydney-affordability";
import { UniversityScholarships } from "@/components/site/UniversityScholarships";
import { listPublishedScholarships } from "@/lib/queries/public-scholarships";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { SITE_YEAR } from "@/lib/site-config";
import { formatCurrency } from "@/lib/format";
import { COLLECTIONS, getCollection } from "@/lib/collections";
import { listCollectionUniversities } from "@/lib/queries/public-collections";
import { JsonLd } from "@/lib/json-ld";
import { composeTitle, pageMetadata } from "@/lib/page-metadata";

// Checked against the universities' published 2027 international fee schedules
// on 23 December 2026. Notre Dame is a discipline rate, not a fixed course fee.
const PERTH_BUSINESS_FEES = [
  {
    name: "University of Notre Dame Australia",
    course: "Management and commerce discipline (Fremantle)",
    amount: 33200,
    basis: "Discipline rate",
    source: "https://www.notredame.edu.au/__data/assets/pdf_file/0029/460595/2027-Indicative-Annual-International-Fees.pdf",
  },
  {
    name: "Murdoch University",
    course: "Bachelor of Business (B1367)",
    amount: 37800,
    basis: "First-year indicative course fee",
    source: "https://www.murdoch.edu.au/study/fees/course-fees/2027-fees",
  },
  {
    name: "Curtin University",
    course: "Bachelor of Commerce",
    amount: 41146,
    basis: "First-year indicative course fee",
    source: "https://www.curtin.edu.au/study/offering/course-ug-bachelor-of-commerce--b-comrce/?region=int",
  },
  {
    name: "University of Western Australia",
    course: "Bachelor of Commerce (BP002)",
    amount: 53000,
    basis: "Annual international course fee",
    source: "https://www.fees.uwa.edu.au/Browse/BrowseCourses?feeType=INTUG&feeYear=2027",
  },
] as const;

function PerthFeeComparison() {
  const money = (value: number) => formatCurrency(value, "AUD");
  const livingBenchmark = 29710;
  return (
    <section className="mt-8 space-y-4" aria-labelledby="perth-2027-costs">
      <div>
        <p className="font-utility text-xs font-semibold uppercase tracking-wide text-status-open">Checked 23 December 2026</p>
        <h2 id="perth-2027-costs" className="mt-2 font-display text-2xl font-semibold text-ink">
          2027 international tuition: compare the same subject
        </h2>
        <p className="mt-2 font-body text-sm leading-relaxed text-slate">
          Business and commerce offer a useful starting point for comparing universities. These published fees are before scholarships and based on full-time study; other courses and subject choices can cost more or less.
        </p>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line">
        <table className="w-full border-collapse text-left font-body text-sm">
          <caption className="sr-only">2027 Perth business and commerce fees in Australian dollars</caption>
          <thead>
            <tr className="bg-mist">
              <th scope="col" className="px-4 py-3 font-semibold text-ink">University and fee basis</th>
              <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold text-ink">Annual tuition</th>
              <th scope="col" className="px-4 py-3 font-semibold text-ink">Tuition + living benchmark</th>
            </tr>
          </thead>
          <tbody>
            {PERTH_BUSINESS_FEES.map((row) => (
              <tr key={row.name} className="border-t border-line align-top">
                <th scope="row" className="min-w-44 px-4 py-3 font-normal">
                  <a href={row.source} className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-ink">{row.name}</a>
                  <span className="mt-1 block text-xs text-slate">{row.course}</span>
                  <span className="mt-1 block text-xs text-slate">{row.basis}</span>
                </th>
                <td className="whitespace-nowrap px-4 py-3 font-semibold text-ink">{money(row.amount)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-ink">{money(row.amount + livingBenchmark)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="font-body text-sm leading-relaxed text-slate">
        The last column adds the {money(livingBenchmark)} single-student annual living-cost benchmark in <a href="https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500" className="underline underline-offset-4">Home Affairs guidance</a> to tuition. It is an illustration, not your total budget or proof of funds. Add travel, OSHC, visa and other fees; actual living costs and visa rules can change.
      </p>
      <div className="rounded-xl border border-line bg-mist p-4 font-body text-sm leading-relaxed text-ink">
        <p><strong>Edith Cowan University:</strong> its <a href="https://www.ecu.edu.au/degrees/courses/bachelor-of-commerce" className="underline underline-offset-4">Bachelor of Commerce course page</a> currently shows A$42,400 estimated first-year international tuition, but does not label the fee year. Confirm the 2027 amount before using it in a comparison.</p>
        <p className="mt-3"><strong>Notre Dame:</strong> the A$33,200 figure is the published management and commerce discipline rate, not a guaranteed Bachelor of Commerce fee. Course mix can change the amount.</p>
        <p className="mt-3"><strong>Scholarship example:</strong> a confirmed 20% tuition award on Curtin&rsquo;s A$41,146 indicative fee would reduce that year&rsquo;s tuition to about A$32,917. Check your written offer and renewal conditions; do not assume you will get the award.</p>
      </div>
      <div className="rounded-xl border border-line p-4 font-body text-sm leading-relaxed text-ink">
        <h3 className="font-display text-lg font-semibold">A separate lower-cost pathway: TAFE</h3>
        <p className="mt-2"><Link href="/universities/south-metropolitan-tafe" className="underline underline-offset-4">South Metropolitan TAFE</Link> delivers vocational training, not university degrees. Compare its <a href="https://www.tafeinternational.wa.edu.au/sites/default/files/documents/tafe-wa-course-guide-international-students.pdf" className="underline underline-offset-4">international course guide</a> if a vocational qualification or pathway is your goal, including any confirmed university credit and the cost of the next course.</p>
      </div>
    </section>
  );
}

export const revalidate = 3600;

export function generateStaticParams() {
  return COLLECTIONS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const c = getCollection(slug);
  if (!c) return {};
  // `metaTitle` exists for the shortlists whose on-page H1 is longer than a
  // SERP title can carry; the rest reuse the H1.
  const year = slug === SYDNEY_AFFORDABILITY_SLUG ? 2027 : SITE_YEAR;
  const title = composeTitle(c.metaTitle ?? c.title, [`(${year})`, `${year}`]);
  return pageMetadata({
    title,
    description: c.metaDescription,
    path: `/best/${slug}`,
    type: "article",
  });
}

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const collection = getCollection(slug);
  if (!collection) notFound();

  const isSydney = slug === SYDNEY_AFFORDABILITY_SLUG;
  const universities = isSydney ? [] : await listCollectionUniversities();
  const entries = collection.build(universities);
  // Scholarship section is enabled per page, only where every listed row has been
  // checked against the university's own page.
  const showScholarships = slug === "cheapest-universities-in-perth-for-international-students";
  const scholarships = showScholarships ? await listPublishedScholarships({ scope: "university-specific" }) : [];

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Decision guides", href: "/best" },
    { label: collection.shortTitle },
  ];

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: collection.title,
    itemListElement: entries.map((e, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: e.name,
      url: `/universities/${e.slug}`,
    })),
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-6 pt-8 pb-16">
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      <JsonLd data={itemListJsonLd} />
      <Breadcrumbs items={breadcrumbs} />

      <h1 className="page-title">
        {collection.title}
      </h1>

      <div className="mt-4 flex flex-col gap-3">
        {collection.intro.map((p) => (
          <p key={p.slice(0, 24)} className="font-body text-base leading-relaxed text-ink">
            {p}
          </p>
        ))}
      </div>

      {slug === "regional-australian-universities-for-skilled-migration" && (
        <p className="mt-5 font-body text-sm leading-relaxed text-slate">
          Migration rules checked 26 December 2026. Confirm <a className="underline underline-offset-4" href="https://immi.homeaffairs.gov.au/visas/working-in-australia/skill-occupation-list/regional-postcodes">regional postcodes</a>, <a className="underline underline-offset-4" href="https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skilled-work-regional-provisional-491/points-table">current regional study points</a>, <a className="underline underline-offset-4" href="https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skilled-work-regional-provisional-491/application">subclass 491 eligibility</a> and the <a className="underline underline-offset-4" href="https://immi.homeaffairs.gov.au/news-media/archive/article?itemId=1470">2027 points-test transition</a> with Home Affairs.
        </p>
      )}

      {collection.sectionsBeforeList?.map((s) => (
        <section key={s.heading} className="mt-8">
          <h2 className="font-display text-xl font-semibold text-ink">{s.heading}</h2>
          <div className="mt-3 flex flex-col gap-3">
            {s.body.map((p) => (
              <p key={p.slice(0, 24)} className="font-body text-base leading-relaxed text-ink">
                {p}
              </p>
            ))}
          </div>
        </section>
      ))}

      {collection.table && (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-line">
          <table className="w-full border-collapse text-left font-body text-sm">
<caption className="sr-only">{collection.title}: universities compared</caption>
            <thead>
              <tr className="bg-mist">
                {collection.table.columns.map((c) => (
                  <th scope="col" key={c} className="whitespace-nowrap px-4 py-2.5 font-utility text-xs font-semibold tracking-wide text-slate uppercase">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {collection.table.rows.map((r, i) => (
                <tr key={i} className="border-t border-line">
                  {r.cells.map((cell, j) => (
                    <td key={j} className="whitespace-nowrap px-4 py-2.5 text-ink">
                      {cell ?? "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {collection.table.note && (
            <p className="border-t border-line bg-mist px-4 py-2.5 font-body text-xs text-slate">
              {collection.table.note}
            </p>
          )}
        </div>
      )}

      {showScholarships && (
        <>
          <PerthFeeComparison />
          <section className="mt-10">
            <h2 className="font-display text-xl font-semibold text-ink">Broader Perth university shortlist</h2>
            <p className="mt-2 font-body text-sm leading-relaxed text-slate">
              These separate estimates use the lowest tuition on record plus a living-cost estimate and setup allowance. They are not 2027 course-specific quotes; compare your actual offer instead.
            </p>
          </section>
        </>
      )}

      {isSydney ? <SydneyFeeComparison /> : entries.length === 0 ? (
        <p className="mt-8 font-body text-base text-slate">
          Nothing in the dataset currently matches these criteria.
        </p>
      ) : (
        <ol className="mt-8 flex flex-col gap-3">
          {entries.map((e) => (
            <li key={e.slug}>
              <Link
                href={`/universities/${e.slug}`}
                className="group flex flex-col gap-1 rounded-2xl border border-line bg-mist p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-status-open/30 hover:shadow-[0_14px_36px_-18px_rgba(22,35,63,0.28)]"
              >
                <span className="flex items-start justify-between gap-3">
                  <h2 className="font-display text-lg font-semibold text-ink group-hover:underline">
                    {e.name}
                  </h2>
                  <ArrowUpRightIcon className="mt-1 h-4 w-4 flex-shrink-0 text-slate transition-colors duration-150 group-hover:text-status-open" />
                </span>
                <span className="font-utility text-sm font-medium text-status-open">
                  {e.headline}
                </span>
                <span className="font-body text-sm text-slate">
                  {e.city ? `${e.city}. ` : ""}
                  {e.note}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}

      {showScholarships && (
        <UniversityScholarships
          heading="Scholarships that lower the Perth figures above"
          intro="The tuition figures above are before scholarships. These are scholarships recorded in our directory, not guaranteed awards. Eligibility and amounts change by intake, course and country, so verify current terms on the linked university website and in your offer before including an award in your budget."
          universities={entries.map((e) => ({ slug: e.slug, name: e.name }))}
          scholarships={scholarships}
        />
      )}

      {collection.sectionsAfterList?.map((s) => (
        <section key={s.heading} className="mt-10">
          <h2 className="font-display text-xl font-semibold text-ink">{s.heading}</h2>
          <div className="mt-3 flex flex-col gap-3">
            {s.body.map((p) => (
              <p key={p.slice(0, 24)} className="font-body text-base leading-relaxed text-ink">
                {p}
              </p>
            ))}
          </div>
        </section>
      ))}

      {showScholarships && (
        <p className="mt-5 font-body text-sm leading-relaxed text-slate">
          Verify migration rules with <a className="underline underline-offset-4" href="https://immi.homeaffairs.gov.au/visas/working-in-australia/regional-migration/eligible-regional-areas">Home Affairs</a>, the <a className="underline underline-offset-4" href="https://immi.homeaffairs.gov.au/supporting/Pages/Work/189-points-table.aspx">regional-study points criteria</a> and <a className="underline underline-offset-4" href="https://www.wa.gov.au/service/immigration/migrant-services/wa-migration-services">WA Migration Services</a> before relying on them.
        </p>
      )}

      <div className="mt-10 rounded-2xl border border-line bg-mist p-5">
        <h2 className="font-body text-[0.8rem] font-semibold tracking-wide text-slate uppercase">
          How this list was built
        </h2>
        <p className="mt-2 font-body text-sm text-slate">{collection.methodology}</p>
        {collection.sources && collection.sources.length > 0 && (
          <div className="mt-4">
            <h3 className="font-body text-sm font-semibold text-ink">Official sources</h3>
            <ul className="mt-2 space-y-2 font-body text-sm text-slate">
              {collection.sources.map((source) => (
                <li key={source.href}>
                  <a href={source.href} className="underline underline-offset-4 hover:text-ink">
                    {source.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {collection.faq && collection.faq.length > 0 && (
        <div className="mt-10">
          <JsonLd
            data={{
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: collection.faq.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            }}
          />
          <h2 className="font-display text-xl font-semibold text-ink">Frequently asked questions</h2>
          <div className="mt-4 flex flex-col gap-4">
            {collection.faq.map((f) => (
              <div key={f.q}>
                <p className="font-body text-base font-semibold text-ink">{f.q}</p>
                <p className="mt-1 font-body text-sm leading-relaxed text-slate">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {collection.relatedGuide && (
        <Link
          href={collection.relatedGuide.href}
          className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-status-open/30 bg-status-open/[0.04] px-4 py-3 font-body text-sm transition-colors duration-150 hover:border-status-open/50"
        >
          <span className="text-ink">
            <span className="font-semibold">The full explanation:</span>{" "}
            {collection.relatedGuide.label}
          </span>
          <span aria-hidden="true" className="text-status-open">
            &rarr;
          </span>
        </Link>
      )}

      {collection.seeAlso && (
        <Link
          href={collection.seeAlso.href}
          className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-line bg-mist px-4 py-3 font-body text-sm transition-colors duration-150 hover:border-status-open/30"
        >
          <span className="text-ink">
            <span className="font-semibold">Also see:</span>{" "}
            {collection.seeAlso.label}
          </span>
          <span aria-hidden="true" className="text-status-open">
            &rarr;
          </span>
        </Link>
      )}

      <div className="mt-10 border-t border-ink/10 pt-6">
        <h2 className="mb-3 font-body text-[0.8rem] font-semibold tracking-wide text-slate uppercase">
          Other decision guides
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {COLLECTIONS.filter((c) => c.slug !== collection.slug).map((c) => (
            <li key={c.slug}>
              <Link
                href={`/best/${c.slug}`}
                className="block rounded-xl border border-line bg-mist px-4 py-3 font-body text-sm font-medium text-ink transition-all duration-150 hover:-translate-y-0.5 hover:border-status-open/30 hover:underline"
              >
                {c.shortTitle}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
