import { SavedComparisons } from "@/components/site/SavedComparisons";
import { UniversityPicker } from "@/components/site/UniversityPicker";
import { COMPARISON_PAIRS, vsSlug } from "@/lib/comparisons";
import { listPublishedGuides } from "@/lib/queries/public-guides";
import { listPublishedUniversityOptions } from "@/lib/queries/public-universities";
import { pageMetadata } from "@/lib/page-metadata";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { itemListJsonLd } from "@/lib/itemlist-jsonld";
import { JsonLd } from "@/lib/json-ld";

export const revalidate = 3600;

export const metadata = pageMetadata({
  title: "Compare Australian Universities: Cost, Entry & Deadlines",
  description:
    "Side-by-side comparisons of Australian universities for international students: tuition, selectivity, entry requirements, and application deadlines.",
  path: "/compare",
  type: "website",
});

export default async function CompareIndexPage() {
  const [comparisons, options] = await Promise.all([
    listPublishedGuides({ category: "comparison" }),
    listPublishedUniversityOptions(),
  ]);
  const nameBySlug = new Map(options.map((o) => [o.slug, o.name]));

  const breadcrumbs = [{ label: "Home", href: "/" }, { label: "Compare" }];

  return (
    <main className="mx-auto w-full max-w-3xl px-6 pt-8 pb-16">
      <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
      <JsonLd
        data={itemListJsonLd({
          name: "Head-to-head comparisons of Australian universities",
          items: COMPARISON_PAIRS.map(([a, b]) => ({
            path: `/compare/${vsSlug(a, b)}`,
            name: `${nameBySlug.get(a) ?? a} vs ${nameBySlug.get(b) ?? b}`,
          })),
        })}
      />

      <Breadcrumbs items={breadcrumbs} />

      <h1 className="page-title">
        Compare Australian universities
      </h1>
      <p className="mt-2 font-body text-base text-slate">
        Pick any two universities for a side-by-side comparison of tuition,
        first-year budget, English requirements, intakes, selectivity, and
        whether the campus counts as regional for migration, plus a plain
        &ldquo;choose this one if&rdquo; verdict.
      </p>

      <div className="mt-8">
        <UniversityPicker universities={options} />
      </div>

      <SavedComparisons
        pairs={COMPARISON_PAIRS.map(([a, b]) => ({
          href: `/compare/${vsSlug(a, b)}`,
          title: `${nameBySlug.get(a) ?? a} vs ${nameBySlug.get(b) ?? b}`,
          universities: [nameBySlug.get(a) ?? a, nameBySlug.get(b) ?? b],
        }))}
        articles={comparisons.map((c) => ({
          href: `/compare/${c.slug}`, title: c.title, excerpt: c.excerpt,
        }))}
      />
    </main>
  );
}
