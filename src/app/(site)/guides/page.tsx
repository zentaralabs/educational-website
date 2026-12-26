import Link from "next/link";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { ArrowUpRightIcon } from "@/components/site/icons";
import { GuidesBrowser } from "@/components/site/GuidesBrowser";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { GUIDE_CATEGORY_LABELS } from "@/lib/guide-categories";
import { itemListJsonLd } from "@/lib/itemlist-jsonld";
import { listPublishedGuides } from "@/lib/queries/public-guides";
import { JsonLd } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/page-metadata";

export const revalidate = 3600;

export const metadata = pageMetadata({
  title: "Study in Australia Guides for International Students",
  description:
    "Step-by-step guides for international students applying to Australia: personal statements, letters of recommendation, transfers, financial aid, and how the application system works.",
  path: "/guides",
  type: "website",
});

// Tab order for the category browser.
const CATEGORY_ORDER = ["how-to", "country-guide", "test-prep"];

function shortDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return null;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

const CATEGORY_BLURB: Record<string, string> = {
  "how-to": "Step-by-step walkthroughs of the parts of an application you actually write.",
  "country-guide": "How the system works in Australia: fees, visas, accreditation, and the path to PR.",
  "test-prep": "Choosing and preparing for the English and admissions tests universities ask for.",
};

export default async function GuidesIndexPage() {
  const guides = await listPublishedGuides({ excludeCategory: "comparison" });

  const categoryKeys = [
    ...CATEGORY_ORDER.filter((c) => guides.some((g) => g.category === c)),
    ...[...new Set(guides.map((g) => g.category))].filter((c) => !CATEGORY_ORDER.includes(c)),
  ];
  const groups = categoryKeys.map((key) => ({
    key,
    label: GUIDE_CATEGORY_LABELS[key] ?? key,
    blurb: CATEGORY_BLURB[key],
  }));

  const breadcrumbs = [{ label: "Home", href: "/" }, { label: "Guides" }];

  return (
    <main className="mx-auto w-full max-w-3xl px-6 pt-8 pb-16">
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      {guides.length > 0 && (
        <JsonLd data={itemListJsonLd({
                name: "Application guides for international students applying to Australia",
                items: guides.map((g) => ({ path: `/guides/${g.slug}`, name: g.title })),
              })} />
      )}

      <Breadcrumbs items={breadcrumbs} />

      <h1 className="page-title">
        Application guides for studying in Australia
      </h1>
      <p className="mt-2 max-w-2xl font-body text-base text-slate">
        Personal statements, letters of recommendation, transfers, financial aid,
        test prep, and more. Last-check dates are shown where recorded.
      </p>

      <Link
        href="/best"
        className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-line bg-mist px-5 py-4 transition-colors duration-150 hover:border-status-open/40"
      >
        <span>
          <span className="font-body text-sm font-semibold text-ink">
            Looking for decision guides?
          </span>
          <span className="mt-0.5 block font-body text-sm text-slate">
            Ranked shortlists of Australian universities by cost, intakes, and migration advantages.
          </span>
        </span>
        <ArrowUpRightIcon className="h-4 w-4 flex-shrink-0 text-slate" />
      </Link>

      {guides.length === 0 ? (
        <p className="mt-10 font-body text-base text-slate">No guides published yet.</p>
      ) : (
        <>
          <section className="mt-10">
            <h2 className="font-display text-lg font-semibold text-ink">Recently added</h2>
            <p className="mt-1 font-body text-xs text-slate">Added dates show when a guide entered the catalogue. Last checked is the recorded content-review date.</p>
            <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line">
              {guides.slice(0, 4).map((g) => {
                const added = shortDate(g.created_at);
                const checked = shortDate(g.last_verified_at);
                return (
                  <li key={g.slug}>
                    <Link
                      href={`/guides/${g.slug}`}
                      className="flex flex-col gap-1.5 px-4 py-3 transition-colors duration-150 hover:bg-mist sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                    >
                      <span className="min-w-0 font-body text-sm font-medium text-ink">
                        {g.title}
                      </span>
                      <span className="flex flex-wrap gap-x-3 gap-y-1 font-body text-xs text-slate sm:shrink-0 sm:flex-col sm:items-end">
                        {added && <span>Added <time dateTime={g.created_at}>{added}</time></span>}
                        {checked && g.last_verified_at ? (
                          <span>Last checked <time dateTime={g.last_verified_at}>{checked}</time></span>
                        ) : (
                          <span>No check date recorded</span>
                        )}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>

          <GuidesBrowser guides={guides} groups={groups} />
        </>
      )}
    </main>
  );
}
