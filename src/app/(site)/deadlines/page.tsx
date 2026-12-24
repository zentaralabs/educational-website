import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { DEADLINE_PAGE_INDEXED, universityDeadlineHref } from "@/lib/deadline-detail";
import { SITE_NAME, SITE_URL } from "@/lib/site-config";
import {
  listDeadlineFilterOptions,
  listPublishedDeadlines,
} from "@/lib/queries/public-deadlines";
import { listPublishedUniversityOptions } from "@/lib/queries/public-universities";
import { JsonLd } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/page-metadata";
import { DeadlinesExplorer } from "./DeadlinesExplorer";
import { DeadlinesStaticList } from "./DeadlinesStaticList";

// Filtering/pagination moved client-side (DeadlinesExplorer) specifically so
// this page reads no searchParams: that was forcing full per-request dynamic
// rendering (Cache-Control: no-store, no bfcache) on the site's
// most-revisited page type. Filtered/paginated states are now a client-side
// view over this single cached document rather than separate SSR'd pages, so
// there's one canonical rather than a per-filter one.
export const revalidate = 3600;

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Australian University Application Deadline Calendar",
    description:
      "International application dates for every intake at Australian universities, by degree level: firm closing dates where they exist, recommended apply-by dates where admissions are rolling.",
    path: "/deadlines",
    type: "website",
  }),
};

export default async function DeadlinesPage() {
  const [{ rows: deadlines, totalCount, pageSize }, options, universities] = await Promise.all([
    listPublishedDeadlines({}, 1),
    listDeadlineFilterOptions(),
    listPublishedUniversityOptions(),
  ]);

  // The explorer serialises its props into the page's RSC payload, on top of
  // the static fallback list already in the HTML. It only renders a handful
  // of fields, so drop the nested country objects (unused by the row UI) to
  // keep that second copy small.
  const initialRows = deadlines.map((d) => ({
    ...d,
    country: null,
    university: d.university
      ? { name: d.university.name, slug: d.university.slug }
      : null,
  }));

  const indexedUniversities = universities.filter((u) =>
    DEADLINE_PAGE_INDEXED.has(u.slug),
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "University application deadlines",
    description: "Aggregated, sourced application deadlines for universities in Australia.",
    url: `${SITE_URL}/deadlines`,
    variableMeasured: "Application deadline date",
    isAccessibleForFree: true,
    creator: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
    license: `${SITE_URL}/terms`,
  };

  const breadcrumbs = [{ label: "Home", href: "/" }, { label: "Deadlines" }];

  return (
    <main className="mx-auto w-full max-w-4xl px-6 pt-8 pb-16">
      <JsonLd data={jsonLd} />
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />

      <Breadcrumbs items={breadcrumbs} />

      <div className="page-hero">
        <p className="page-eyebrow">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-status-open" />
          {totalCount} upcoming sourced dates
        </p>
        <h1 className="page-title">
          Application deadline calendar
        </h1>
        <p className="mt-2 max-w-2xl font-body text-base text-ink/80">
          Recommended international application dates for each intake, filterable
          by country, degree level, and intake.
        </p>
      </div>

      <p className="mt-3 text-sm text-slate">Published closing dates and approximate planning dates are labelled separately. Confirm your course’s exact deadline.</p>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        {[
          { href: "/deadlines/february-2027-intake", label: "February 2027 intake" },
          { href: "/deadlines/july-2027-intake", label: "July 2027 intake" },
        ].map((hub) => (
          <Link
            key={hub.href}
            href={hub.href}
            className="flex flex-1 items-center justify-between gap-3 rounded-xl border border-status-open/30 bg-status-open/[0.04] px-4 py-3 font-body text-sm transition-colors duration-150 hover:border-status-open/50"
          >
            <span className="text-ink">
              <span className="font-semibold">{hub.label}:</span> full table,
              timeline, and what changed
            </span>
            <span aria-hidden="true" className="text-status-open">
              &rarr;
            </span>
          </Link>
        ))}
      </div>

      <Suspense fallback={<DeadlinesStaticList deadlines={deadlines} />}>
        <DeadlinesExplorer
          initialRows={initialRows}
          initialTotalCount={totalCount}
          pageSize={pageSize}
          options={options}
        />
      </Suspense>

      <details className="mt-6 rounded-lg border border-line p-4">
        <summary className="cursor-pointer font-semibold text-ink">How to interpret these dates</summary>
      <p className="mt-4 rounded-xl border border-status-pending/25 bg-status-pending/5 px-4 py-3 font-body text-sm text-slate">
        Australian universities run fixed intakes (Semester 1 starts in February
        or March, Semester 2 in July; a few use terms or trimesters). Some, such
        as the University of Sydney and ANU, publish a firm international closing
        date; others assess applications on a rolling basis and close courses
        once full, so the date shown is the recommended time to apply, roughly
        three to four months before the intake. Postgraduate coursework and
        competitive courses (medicine, law, portfolio-based programs) close
        earlier. Confirm the date for your specific course with the university.
      </p>

      </details>

      {indexedUniversities.length > 0 && (
        <section className="mt-12 border-t border-ink/10 pt-8">
          <h2 className="font-display text-xl font-semibold text-ink">
            Deadlines by university
          </h2>
          <p className="mt-1 max-w-2xl font-body text-sm text-slate">
            Full deadline detail, by intake and degree level, for every
            university with a dedicated deadlines page.
          </p>
          <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2 md:grid-cols-3">
            {indexedUniversities.map((u) => (
              <li key={u.slug}>
                <Link
                  href={universityDeadlineHref(u.slug)}
                  className="font-body text-sm text-status-open underline underline-offset-2"
                >
                  {u.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
