import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { ArrowUpRightIcon } from "@/components/site/icons";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { itemListJsonLd } from "@/lib/itemlist-jsonld";
import {
  listPublishedScholarships,
  listScholarshipStudyLevels,
} from "@/lib/queries/public-scholarships";
import { listPageCanonical } from "@/lib/list-page-metadata";
import {
  SCHOLARSHIP_SCOPE_LABELS,
  SCHOLARSHIP_SCOPE_ORDER,
} from "@/lib/scholarship-scopes";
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
  const [scholarships, levels] = await Promise.all([
    listPublishedScholarships({ studyLevel: level }),
    listScholarshipStudyLevels(),
  ]);

  const byScope = new Map<string, typeof scholarships>();
  for (const s of scholarships) {
    const list = byScope.get(s.scope) ?? [];
    list.push(s);
    byScope.set(s.scope, list);
  }
  const scopes = SCHOLARSHIP_SCOPE_ORDER.filter((s) => byScope.has(s));

  const breadcrumbs = [{ label: "Home", href: "/" }, { label: "Scholarships" }];

  return (
    <main className="mx-auto w-full max-w-3xl px-6 pt-8 pb-16">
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

      <h1 className="page-title">
        Scholarships for studying in Australia
      </h1>
      {scholarships.length > 0 && (
        <p className="mt-2 font-utility text-xs font-semibold tracking-wide text-slate uppercase">
          {scholarships.length} scholarships{level ? ` for ${level}` : ""}, each
          with value, level and deadline
        </p>
      )}
      <p className="mt-3 text-base text-slate">Browse funding by study level. Check value, eligibility, deadline and how to apply.</p>

      {levels.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/scholarships"
            className={`rounded-full border px-3 py-1 font-utility text-xs transition-colors ${
              !level
                ? "border-status-open bg-status-open/10 text-ink"
                : "border-ink/15 text-slate hover:border-status-open/40"
            }`}
          >
            All levels
          </Link>
          {levels.map((l) => (
            <Link
              key={l}
              href={`/scholarships?level=${encodeURIComponent(l)}`}
              className={`rounded-full border px-3 py-1 font-utility text-xs transition-colors ${
                level === l
                  ? "border-status-open bg-status-open/10 text-ink"
                  : "border-ink/15 text-slate hover:border-status-open/40"
              }`}
            >
              {l}
            </Link>
          ))}
        </div>
      )}

      {scholarships.length === 0 ? (
        <p className="mt-8 font-body text-base text-slate">
          No scholarships match that filter.
        </p>
      ) : (
        <div className="mt-5 flex flex-col gap-8">
          {scopes.map((scope) => (
            <section key={scope}>
              <h2 className="mb-4 font-body text-xs font-semibold tracking-wide text-slate uppercase">
                {SCHOLARSHIP_SCOPE_LABELS[scope] ?? scope}
              </h2>
              <ul className="flex flex-col gap-4">
                {byScope.get(scope)!.map((s) => (
                  <li key={s.slug}>
                    <Link
                      href={`/scholarships/${s.slug}`}
                      className="group flex flex-col gap-1.5 rounded-2xl border border-line bg-mist p-5 transition-all duration-150 hover:-translate-y-0.5 hover:border-status-open/30 hover:shadow-[0_14px_36px_-18px_rgba(22,35,63,0.28)] sm:p-6"
                    >
                      <span className="flex items-start justify-between gap-3">
                        <h3 className="font-display text-lg font-semibold text-ink text-balance group-hover:underline">
                          {s.name}
                        </h3>
                        <ArrowUpRightIcon className="mt-1 h-4 w-4 flex-shrink-0 text-slate transition-colors duration-150 group-hover:text-status-open" />
                      </span>
                      {s.amount && (
                        <span className="font-utility text-sm font-medium text-status-open">
                          {s.amount}
                        </span>
                      )}
                      <span className="mt-1 flex flex-wrap gap-x-3 gap-y-1 font-utility text-xs text-slate">
                        {s.study_level && <span>{s.study_level}</span>}
                        <span>
                          {s.separate_application === true
                            ? "Separate application"
                            : s.separate_application === false
                              ? "Automatic on admission"
                              : null}
                        </span>
                        {s.universities.length > 0 && (
                          <span>{s.universities[0].name}</span>
                        )}
                        {s.deadline_date &&
                          (() => {
                            const { label, passed } = formatDeadline(s.deadline_date);
                            return (
                              <span>
                                {passed
                                  ? `Last round closed ${label}, check for the next`
                                  : `Closes ${label}`}
                              </span>
                            );
                          })()}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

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
