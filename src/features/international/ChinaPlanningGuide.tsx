import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/lib/json-ld";
import { SITE_URL } from "@/lib/site-config";
import { pageMetadata } from "@/lib/page-metadata";
import {
  CHINA_GUIDE_LAST_VERIFIED,
  CHINA_GUIDE_PATHS,
  CHINA_GUIDE_COPY,
  type ChinaGuideLocale,
} from "@/features/international/china-planning-guide-data";

export function chinaPlanningGuideMetadata(locale: ChinaGuideLocale): Metadata {
  const copy = CHINA_GUIDE_COPY[locale];
  const path = CHINA_GUIDE_PATHS[locale];
  const base = pageMetadata({
    title: copy.title,
    description: copy.description,
    path,
    type: "article",
    modifiedTime: `${CHINA_GUIDE_LAST_VERIFIED}T00:00:00Z`,
  });
  // Reciprocal HTML hreflang; sitemap needs only the two discoverable URLs.
  return {
    ...base,
    alternates: {
      canonical: `${SITE_URL}${path}`,
      languages: {
        en: `${SITE_URL}${CHINA_GUIDE_PATHS.en}`,
        "zh-CN": `${SITE_URL}${CHINA_GUIDE_PATHS["zh-CN"]}`,
        "x-default": `${SITE_URL}${CHINA_GUIDE_PATHS.en}`,
      },
    },
    openGraph: {
      ...base.openGraph,
      locale: locale === "zh-CN" ? "zh_CN" : "en_AU",
      alternateLocale: locale === "zh-CN" ? ["en_AU"] : ["zh_CN"],
    },
  };
}

export function ChinaPlanningGuide({ locale }: { locale: ChinaGuideLocale }) {
  const copy = CHINA_GUIDE_COPY[locale];
  const chinese = locale === "zh-CN";
  const other: ChinaGuideLocale = chinese ? "en" : "zh-CN";
  const path = CHINA_GUIDE_PATHS[locale];
  return (
    <main
      lang={locale}
      className="mx-auto w-full max-w-3xl px-6 pt-8 pb-16"
      style={chinese ? { fontFamily: 'system-ui, "PingFang SC", "Microsoft YaHei", sans-serif' } : undefined}
    >
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: copy.title,
        description: copy.description,
        url: `${SITE_URL}${path}`,
        inLanguage: locale,
        dateModified: CHINA_GUIDE_LAST_VERIFIED,
      }} />
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate">
        <Link href="/international/china" hrefLang="en" className="underline underline-offset-2">
          {chinese ? "中国学生留学概览（英文）" : "China study overview"}
        </Link>
        <Link href={CHINA_GUIDE_PATHS[other]} hrefLang={other} lang={other} className="rounded-full border border-line bg-mist px-4 py-2 font-semibold text-status-open hover:underline">
          {chinese ? "Read in English" : "简体中文"}
        </Link>
      </div>
      <div className="mt-5 page-hero">
        <h1 className={chinese ? "text-3xl font-bold leading-tight text-ink sm:text-4xl" : "page-title"}>{copy.title}</h1>
        <p className="mt-4 text-base leading-relaxed text-slate">{copy.intro}</p>
        <p className="mt-3 text-xs text-slate">{copy.verifiedLabel}{": "}<time dateTime={CHINA_GUIDE_LAST_VERIFIED}>{CHINA_GUIDE_LAST_VERIFIED}</time></p>
      </div>

      <section className="mt-8" aria-labelledby="china-planning-steps">
        <h2 id="china-planning-steps" className="mb-5 text-2xl font-semibold text-ink">{copy.stepsHeading}</h2>
        <ol className="flex flex-col gap-5">
          {copy.sections.map((step, index) => (
            <li key={step.id} id={step.id} className="flex scroll-mt-6 items-start gap-3 sm:gap-4">
              <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white">{index + 1}</span>
              <div className="min-w-0 flex-1 border-b border-line pb-5">
                <h3 className="text-xl font-semibold text-ink">{step.title}</h3>
                {step.paragraphs.map((paragraph, i) => <p key={i} className="mt-2 text-base leading-relaxed text-ink">{paragraph}</p>)}
                {step.links && (
                  <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
                    {step.links.map((link) => <li key={link.href}><a href={link.href} hrefLang={link.lang} className="text-status-open underline underline-offset-2">{link.label}</a></li>)}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <aside className="mt-8 rounded-xl border border-line bg-mist p-5 text-sm leading-relaxed text-ink">{copy.caveat}</aside>

      <section className="mt-8" aria-labelledby="china-planning-tools">
        <h2 id="china-planning-tools" className="mb-3 text-xl font-semibold text-ink">{copy.toolsHeading}</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {copy.links.map((link) => <li key={link.href}><Link href={link.href} hrefLang={link.lang} className="block rounded-lg border border-line px-4 py-3 text-sm text-status-open hover:underline">{link.label}</Link></li>)}
        </ul>
      </section>

      <section className="mt-8 border-t border-line pt-6" aria-labelledby="china-planning-sources">
        <h2 id="china-planning-sources" className="mb-3 text-xl font-semibold text-ink">{copy.sourcesHeading}</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm text-slate">
          {copy.sources.map((link) => <li key={link.href}><a href={link.href} hrefLang={link.lang} className="text-status-open underline underline-offset-2">{link.label}</a></li>)}
        </ul>
      </section>
    </main>
  );
}
