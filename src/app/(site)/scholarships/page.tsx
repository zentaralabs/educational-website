import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { ScholarshipFinder } from "@/components/site/ScholarshipFinder";
import { ContextPhoto } from "@/components/site/ContextPhoto";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { itemListJsonLd } from "@/lib/itemlist-jsonld";
import {
  listPublishedScholarships,
} from "@/lib/queries/public-scholarships";
import { listPageCanonical } from "@/lib/list-page-metadata";
import { JsonLd } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/page-metadata";
import { INTAKE_YEAR } from "@/lib/site-config";

export const revalidate = 3600;

/** "30 Sep 2026" from a YYYY-MM-DD column; `passed` once the date is behind
 * us, so a lapsed round is labelled as such instead of read as upcoming. */
function formatDeadline(date: string): { label: string; passed: boolean } {
  const d = new Date(`${date}T00:00:00Z`);
  const label = d.toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  return { label, passed: date < new Date().toISOString().slice(0, 10) };
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ level?: string }>;
}): Promise<Metadata> {
  const { level } = await searchParams;

  return {
    ...pageMetadata({
      title: `Scholarships in Australia for International Students ${INTAKE_YEAR}`,
      description:
        "Government, university, and external scholarships for international students in Australia. What each one is worth, who qualifies, and whether you need a separate application.",
      path: "/scholarships",
      type: "website",
    }),
    ...listPageCanonical({ base: "/scholarships", isFiltered: Boolean(level) }),
  };
}

export default async function ScholarshipsIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ level?: string }>;
}) {
  const { level } = await searchParams;
  // Fetch the published catalogue once, including legacy level-filter links.
  // Interactive facets operate on the existing projection, not the database.
  const scholarships = await listPublishedScholarships();
  const rows = scholarships.map((s) => ({
    slug: s.slug,
    name: s.name,
    scope: s.scope,
    amount: s.amount,
    studyLevel: s.study_level,
    separateApplication: s.separate_application,
    universities: s.universities.map((u) => u.name),
    deadline: s.deadline_date ? formatDeadline(s.deadline_date) : null,
  }));

  const breadcrumbs = [{ label: "Home", href: "/" }, { label: "Scholarships" }];

  return (
    <main className="mx-auto w-full max-w-7xl px-6 pt-8 pb-16">
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      {scholarships.length > 0 && !level && (
        <JsonLd data={itemListJsonLd({
                name: "Scholarships for international students in Australia",
                items: scholarships.map((s) => ({
                  path: `/scholarships/${s.slug}`,
                  name: s.name,
                })),
              })} />
      )}

      <Breadcrumbs items={breadcrumbs} />

      <header className="grid items-center gap-5 rounded-2xl border border-line bg-mist/45 p-4 sm:p-7 md:grid-cols-[minmax(0,1fr)_minmax(220px,300px)]">
        <div>
          <p className="mb-2 font-body text-xs font-semibold tracking-wide text-status-open uppercase">
            Funding your studies
          </p>
          <h1 className="font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl">
            Scholarships for studying in Australia
          </h1>
          <p className="mt-3 max-w-2xl font-body text-sm leading-relaxed text-slate sm:text-base">
            Find government, university and external funding by award or university name.
            Compare value, eligibility and application details.
          </p>
        </div>
        <ContextPhoto prefix="student-library" sizes="(min-width: 768px) 300px, calc(100vw - 5rem)" className="hidden md:block" />
      </header>

      <ScholarshipFinder key={level ?? ""} rows={rows} initialLevel={level ?? ""} />

      <details className="mt-6 rounded-lg border border-line p-4">
        <summary className="cursor-pointer font-semibold text-ink">How to choose and apply for scholarships</summary>
      <div className="mt-3 space-y-3 font-body text-sm leading-relaxed text-slate">
        <p>
          Government schemes, university awards, and external funding for
          international students, grouped by who runs them. Each entry says what
          it is worth, who it is for, and whether it needs a separate application
          or is applied automatically when you are admitted.
        </p>
        <p>
          Set your expectations before you start. Most awards labelled
          &ldquo;scholarship&rdquo; for international students are partial tuition
          reductions, often 10 to 50 percent off the course fee, decided on your
          academic record at the offer stage. The awards that also cover living
          costs, mainly Australia Awards and the Research Training Program for
          research degrees, are far fewer, far more competitive, and run on
          their own timelines rather than through your admission application.
        </p>
        <p>
          Use the &ldquo;separate application&rdquo; and &ldquo;automatic on
          admission&rdquo; labels to plan your effort. Automatic awards are assessed with admission; check each award’s conditions. The rest
          have their own forms, essays, and cut-off dates, sometimes six to
          twelve months before your intake, so check those first.
        </p>
      </div>

      </details>

      <p className="mt-10 font-body text-xs text-slate">
        Scholarship amounts, criteria, and deadlines change every year. Each page
        links its official source and shows when we last checked it. Always
        confirm the current terms on the provider&rsquo;s website before relying
        on them.
      </p>
    </main>
  );
}
