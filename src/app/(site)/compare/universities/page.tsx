import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { ComparisonTable } from "@/components/site/ComparisonTable";
import { UniversityPicker } from "@/components/site/UniversityPicker";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import {
  getUniversitiesForComparisonBySlugs,
  listPublishedUniversityOptions,
} from "@/lib/queries/public-universities";
import { listPageCanonical } from "@/lib/list-page-metadata";
import { JsonLd } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/page-metadata";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ u?: string }>;
}): Promise<Metadata> {
  const { u } = await searchParams;

  return {
    ...pageMetadata({
      title: "Compare Australian Universities Side by Side",
      description:
        "Pick any two or more Australian universities and compare tuition, admission requirements, deadlines, and selectivity in one table.",
      path: "/compare/universities",
      type: "website",
    }),
    ...listPageCanonical({
      base: "/compare/universities",
      isFiltered: Boolean(u?.trim()),
    }),
  };
}

export default async function CompareUniversitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ u?: string }>;
}) {
  const { u = "" } = await searchParams;
  const slugs = u
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const [universities, options] = await Promise.all([
    getUniversitiesForComparisonBySlugs(slugs),
    listPublishedUniversityOptions(),
  ]);

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Compare", href: "/compare" },
    { label: "Universities" },
  ];

  return (
    <main className="mx-auto w-full max-w-5xl px-6 pt-8 pb-16">
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />

      <div className="mx-auto max-w-3xl">
        <Breadcrumbs items={breadcrumbs} />

        <div className="page-hero">
          <p className="page-eyebrow">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-status-open" />
            Side-by-side
          </p>
          <h1 className="page-title">
            Compare universities
          </h1>
          <p className="mt-2 font-body text-base text-ink/80">
            Pick any two or more universities to compare tuition, selectivity, and requirements.
          </p>
        </div>

        {slugs.length > 0 && universities.length < 2 && (
          <p className="mt-4 font-body text-sm text-status-closed">
            Couldn&rsquo;t find enough of those universities to compare. Pick again below.
          </p>
        )}
      </div>

      {universities.length >= 2 && (
        <div className="mt-6">
          <ComparisonTable universities={universities} />
        </div>
      )}

      <div className="mx-auto max-w-3xl">
        <div className="mt-4">
          <UniversityPicker
            universities={options}
            initialSelection={universities.map((u) => u.slug)}
          />
        </div>

        <div className="mt-5">
          <h2 className="font-body text-sm font-semibold text-ink">Popular comparisons</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {[
              ["Melbourne vs Sydney", "/compare/university-of-melbourne-vs-university-of-sydney"],
              ["Monash vs UNSW", "/compare/monash-university-vs-unsw-sydney"],
              ["ANU vs Melbourne", "/compare/australian-national-university-vs-university-of-melbourne"],
            ].map(([label, href]) => (
              <Link key={href} href={href} className="rounded-lg border border-line bg-mist/40 px-3 py-2 text-sm font-medium text-status-open hover:underline">{label} →</Link>
            ))}
          </div>
          <p className="mt-3 text-sm text-slate">Compare like-for-like courses. Tuition estimates, location, requirements and total living costs can differ considerably.</p>
        </div>

        <Link
          href="/compare"
          className="mt-8 inline-block font-body text-sm text-slate underline underline-offset-2 hover:text-ink"
        >
          ← Back to comparisons
        </Link>
      </div>
    </main>
  );
}
