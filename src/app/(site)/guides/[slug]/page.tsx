import { notFound, redirect } from "next/navigation";
import { ArticleMeta } from "@/components/site/ArticleMeta";
import { ArticleShell } from "@/components/site/ArticleShell";
import { GuideContent } from "@/components/site/GuideContent";
import { LastVerified } from "@/components/site/LastVerified";
import { CheckBadgeIcon } from "@/components/site/icons";
import { breadcrumbJsonLd } from "@/lib/breadcrumb-jsonld";
import { extractFaqItems } from "@/lib/extract-faq";
import { faqJsonLd } from "@/lib/faq";
import { GUIDE_CATEGORY_LABELS } from "@/lib/guide-categories";
import {
  getGuideRelatedContent,
  getPublishedGuide,
  listPublishedGuideSlugs,
} from "@/lib/queries/public-guides";
import { readingMinutes } from "@/lib/reading";
import { RELATED_LIMIT, guideRelated } from "@/lib/related-content";
import { RelatedLinks } from "@/components/site/RelatedLinks";
import { ORGANIZATION_ID, personJsonLd } from "@/lib/author-jsonld";
import { SITE_URL } from "@/lib/site-config";
import { extractToc } from "@/lib/toc";
import { JsonLd } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/page-metadata";

export const revalidate = 3600;

export async function generateStaticParams() {
  const slugs = await listPublishedGuideSlugs({ excludeCategory: "comparison" });
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = await getPublishedGuide(slug);
  if (!guide) return {};
  const url = `/guides/${slug}`;
  return pageMetadata({
    // See the blog route: `meta_title` is the short search-snippet version of
    // a long editorial headline, and falls back to the headline itself.
    title: guide.meta_title ?? guide.title,
    description: guide.excerpt ?? guide.content,
    path: url,
    type: "article",
    image: `${url}/og`,
  });
}

export default async function GuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = await getPublishedGuide(slug);
  if (!guide) notFound();

  // Comparison guides live at /compare/[slug] — keep one canonical URL per guide.
  if (guide.category === "comparison") redirect(`/compare/${guide.slug}`);

  const related = await getGuideRelatedContent(guide.id);
  // Feeds FaqPage JSON-LD only. These are pulled from question-shaped
  // headings already inside `guide.content`, which the body below renders
  // in full -- a visible <FaqSection> here would show every one of these
  // twice (once as an H2 in the article, once again in a card grid).
  const faqItems = extractFaqItems(guide.content).map((f) => ({ q: f.question, a: f.answer }));
  const toc = extractToc(guide.content);
  // A targeted treatment for English-test guidance; no content transformation.
  const englishReading = guide.category === "test-prep" ||
    guide.slug === "ielts-vs-pte-for-australian-university-admission" ||
    guide.slug === "studying-in-australia-without-ielts";

  const breadcrumbs = [
    { label: "Home", href: "/" },
    { label: "Guides", href: "/guides" },
    { label: guide.title },
  ];

  const guideUrl = `${SITE_URL}/guides/${guide.slug}`;
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.excerpt ?? undefined,
    url: guideUrl,
    mainEntityOfPage: { "@type": "WebPage", "@id": guideUrl },
    image: `${guideUrl}/og`,
    datePublished: guide.created_at ?? undefined,
    // last_verified_at is the real content-freshness signal; updated_at can
    // move on incidental row writes, so it's only a fallback.
    dateModified:
      guide.last_verified_at ?? guide.updated_at ?? guide.created_at ?? undefined,
    author: guide.author
      ? personJsonLd(guide.author)
      : { "@id": ORGANIZATION_ID },
    publisher: { "@id": ORGANIZATION_ID },
  };

  const jsonLdBlocks: Record<string, unknown>[] = [
    articleJsonLd,
    breadcrumbJsonLd(breadcrumbs),
  ];
  if (faqItems.length > 0) jsonLdBlocks.push(faqJsonLd(faqItems));

  return (
    <>
      {jsonLdBlocks.map((block, i) => (
        <JsonLd key={i} data={block} />
      ))}

      <ArticleShell
        breadcrumbs={breadcrumbs}
        eyebrow={
          <>
            {GUIDE_CATEGORY_LABELS[guide.category] ?? guide.category}
            {guide.country && ` · ${guide.country.name}`}
          </>
        }
        title={guide.title}
        meta={
          <ArticleMeta
            author={guide.author}
            reviewedBy={guide.reviewed_by}
            readingMinutes={readingMinutes(guide.content)}
            date={guide.last_verified_at}
            dateLabel="Updated"
          />
        }
        toc={toc}
        footer={
          <>
            <div className="mt-10 flex items-start gap-2 rounded-xl bg-status-open/5 px-4 py-3">
              <CheckBadgeIcon className="mt-0.5 h-4 w-4 flex-shrink-0 text-status-open" />
              <LastVerified date={guide.last_verified_at} sources={guide.source_urls} />
            </div>

            <RelatedLinks
              className="mt-12 border-t border-line pt-8"
              items={(() => {
                const dbLinks = [
                  ...related.guides.map((g) => ({
                    href: `/guides/${g.slug}`,
                    label: g.title,
                  })),
                  ...related.universities.map((u) => ({
                    href: `/universities/${u.slug}`,
                    label: u.name,
                  })),
                ];
                const seen = new Set(dbLinks.map((l) => l.href));
                const curated = guideRelated(guide.slug).filter(
                  (l) => !seen.has(l.href),
                );
                return [...dbLinks, ...curated].slice(0, RELATED_LIMIT);
              })()}
            />
          </>
        }
      >
        <GuideContent content={guide.content} variant="article" readingPace={englishReading} scanLists={englishReading} />
      </ArticleShell>
    </>
  );
}
