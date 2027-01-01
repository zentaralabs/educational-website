import { AIB_SLUG, AIB_PROFILE } from "@/lib/aib-online";
import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import {
  UniversityDirectory,
  type DirectoryUniversity,
} from "@/components/site/UniversityDirectory";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { datasetJsonLd } from "@/lib/dataset-jsonld";
import { AU_STATES, GO8_SLUGS, isRegionalCity, statesFromCity } from "@/lib/australia";
import { SITE_URL, SITE_YEAR } from "@/lib/site-config";
import { listCollectionUniversities } from "@/lib/queries/public-collections";
import { JsonLd } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/page-metadata";

export const revalidate = 3600;

const title = `Australian Universities for International Students (${SITE_YEAR})`;
const description =
  "Every university and college in Australia that takes international students, in one filterable list: tuition, English requirements, intakes, state, and whether it counts as regional for migration points.";

export const metadata = pageMetadata({
  title,
  description,
  path: "/universities",
  type: "website",
});

const RELATED = [
  { label: "Group of Eight universities", href: "/best/group-of-eight-universities-in-australia" },
  { label: "Most affordable universities", href: "/best/affordable-australian-universities-for-international-students" },
  { label: "Regional universities (migration points)", href: "/best/regional-australian-universities-for-skilled-migration" },
  { label: "Universities with no application fee", href: "/best/australian-universities-with-no-application-fee" },
  { label: "Universities accepting IELTS 6.0", href: "/best/australian-universities-accepting-ielts-6-0-for-international-students" },
  { label: "Universities with multiple intakes", href: "/best/australian-universities-with-multiple-intakes-per-year" },
];

export default async function UniversitiesIndexPage() {
  const raw = await listCollectionUniversities();

  const universities: DirectoryUniversity[] = raw.filter((u) => u.slug !== AIB_SLUG).map((u) => ({
    slug: u.slug,
    name: u.name,
    city: u.city,
    states: statesFromCity(u.city),
    type: u.institution_type,
    isGo8: GO8_SLUGS.has(u.slug),
    isRegional: isRegionalCity(u.city),
    minTuition: u.minTuition,
    ielts: u.ieltsOverall,
    hasJulyIntake: u.intakes.includes("July"),
    intakeCount: u.intakes.length,
  }));

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Universities" },
  ];

  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Universities in Australia for international students",
    numberOfItems: universities.length,
    itemListElement: universities.map((u, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${SITE_URL}/universities/${u.slug}`,
      name: u.name,
    })),
  };

  const datasetLd = datasetJsonLd({
    name: "Australian universities for international students",
    description:
      "Filterable dataset of every Australian university and higher-education provider that enrols international students: international tuition, English-test minimums (IELTS and PTE), application fees, intake months, state, and regional-migration status.",
    url: "/universities",
    keywords: [
      "Australian universities",
      "international students",
      "tuition fees",
      "IELTS",
      "PTE Academic",
      "regional universities",
    ],
    variableMeasured: [
      "International tuition (annual)",
      "IELTS overall minimum",
      "PTE Academic overall minimum",
      "Application fee",
      "Intake month",
      "State or territory",
      "Regional-migration status",
    ],
  });

  return (
    <main className="mx-auto w-full max-w-7xl px-6 pt-8 pb-16">
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      <JsonLd data={itemListJsonLd} />
      <JsonLd data={datasetLd} />

      <Breadcrumbs items={breadcrumbs} />

      <header className="rounded-2xl border border-line bg-mist/45 p-4 sm:p-7">
        <p className="mb-2 font-body text-xs font-semibold text-status-open">Study in Australia</p>
        <h1 className="font-body text-[1.8rem] font-semibold leading-tight tracking-tight text-ink sm:text-[2.3rem]">
          Australian universities for international students
        </h1>
        <p className="mt-3 max-w-3xl font-body text-sm leading-relaxed text-slate sm:text-base">
          Explore {universities.length} universities and colleges. Filter by location, cost and entry requirements.
        </p>
        <p className="mt-2 max-w-3xl font-body text-sm text-slate">Tuition is the lowest listed course fee; English and intake requirements vary by course.</p>
      </header>

      <p className="mt-4 text-sm text-slate">Looking for offshore online postgraduate study? <Link href={AIB_PROFILE} className="underline underline-offset-2">Australian Institute of Business</Link> is online only and is not a Student visa option, so is listed separately.</p>
      <UniversityDirectory universities={universities} />
      <details className="mt-6 rounded-lg border border-line p-4">
        <summary className="cursor-pointer font-semibold text-ink">How to compare university options</summary>
      <div className="mt-3 max-w-3xl space-y-3 font-body text-sm leading-relaxed text-slate">
        <p>
          All {universities.length} universities and colleges in Australia that
          enrol international students, with the numbers that actually decide
          where you apply: the lowest international tuition on record, the
          English score the institution accepts, which intakes it runs, and
          whether its campus counts as regional for skilled-migration points.
        </p>
        <p>
          Filter the list below, or open any university for its full profile:
          deadlines, first-year budget, scholarships, entry requirements, and how
          to apply. To weigh two side by side, use the{" "}
          <Link
            href="/compare/universities"
            className="font-medium text-status-open underline underline-offset-2"
          >
            comparison tool
          </Link>
          ; to get a shortlist from your budget and preferences, try the{" "}
          <Link
            href="/quiz"
            className="font-medium text-status-open underline underline-offset-2"
          >
            quiz
          </Link>
          .
        </p>
        <p>
          Two things the list leaves out on purpose. The tuition figure is the
          lowest course on record at each institution, usually a low-cost arts or
          IT program rather than the one you want, so read it as a floor and
          check your actual course. And there are no world rankings here: they
          shift a few places a year, say little about life as an international
          student, and the things that do affect you, cost, location, intake
          timing, and regional status, are all in the filters below.
        </p>
      </div>

      </details>

      <div className="mt-10 border-t border-ink/10 pt-6">
        <h2 className="mb-3 font-body text-xs font-semibold tracking-wide text-slate uppercase">
          Browse by state
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {AU_STATES.map((s) => (
            <li key={s.slug}>
              <Link
                href={`/universities/in/${s.slug}`}
                className="block rounded-xl border border-line bg-mist px-4 py-3 font-body text-sm font-medium text-ink transition-all duration-150 hover:-translate-y-0.5 hover:border-status-open/30 hover:underline"
              >
                Universities in {s.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-10 border-t border-ink/10 pt-6">
        <h2 className="mb-3 font-body text-xs font-semibold tracking-wide text-slate uppercase">
          Ready-made shortlists
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {RELATED.map((r) => (
            <li key={r.href}>
              <Link
                href={r.href}
                className="block rounded-xl border border-line bg-mist px-4 py-3 font-body text-sm font-medium text-ink transition-all duration-150 hover:-translate-y-0.5 hover:border-status-open/30 hover:underline"
              >
                {r.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <p className="mt-8 font-body text-xs text-slate">
        Tuition figures are the lowest on record and vary widely by course.
        English scores are the institution-wide minimum; individual courses set
        their own. Confirm every figure on the university&rsquo;s official site
        before applying.
      </p>
    </main>
  );
}
