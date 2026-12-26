import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { load as parseHtml } from "cheerio";
import ts from "typescript";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const SITE = "https://www.wheretoapply.xyz";
const EN = "/international/china/planning-guide";
const ZH = "/zh-cn/international/china/planning-guide";
const actual = {
  "@/lib/site-config": "src/lib/site-config.ts",
  "@/lib/page-metadata": "src/lib/page-metadata.ts",
  "@/lib/json-ld": "src/lib/json-ld.tsx",
  "@/lib/origin-countries": "src/lib/origin-countries.ts",
  "@/lib/student-visa-charges": "src/lib/student-visa-charges.ts",
  "@/features/international/CountryApplication": "src/features/international/CountryApplication.tsx",
  "@/features/international/china-planning-guide-data": "src/features/international/china-planning-guide-data.ts",
  "@/features/international/ChinaPlanningGuide": "src/features/international/ChinaPlanningGuide.tsx",
};
const wrap = ({ children }) => createElement("div", {}, children);
const empty = () => null;
const mocks = {
  "next/link": { default: ({ children, href, ...props }) => createElement("a", { href, ...props }, children) },
  "next/navigation": { notFound: () => { throw new Error("not found"); } },
  "@/components/site/Breadcrumbs": { Breadcrumbs: empty },
  "@/components/site/PageJumpLinks": { PageJumpLinks: empty },
  "@/components/site/ProfileSection": { Fact: empty, FactBox: wrap, ProfileSection: wrap },
  "@/components/site/FaqSection": { FaqSection: empty },
  "@/components/site/LastVerified": { LastVerified: empty },
  "@/components/site/RelatedLinks": { RelatedLinks: empty },
  "@/lib/breadcrumb-jsonld": { breadcrumbJsonLd: () => ({ "@type": "BreadcrumbList" }) },
  "@/lib/faq": { faqJsonLd: () => ({ "@type": "FAQPage" }) },
  "@/lib/flag": { flagEmoji: () => "" },
  "@/lib/apply-guides": { getApplyGuide: () => null, APPLY_GUIDE_SLUGS: [] },
  "@/lib/fx": { formatLocalRange: () => null, AUD_RATES: {}, RATES_AS_OF: "2026-12-25" },
  "@/lib/collections": { COLLECTIONS: [] },
  "@/lib/subjects": { SUBJECT_CONTENT: {} },
  "@/lib/cities": { CITY_COSTS: [] },
  "@/lib/comparisons": { COMPARISON_PAIRS: [], vsSlug: () => "" },
  "@/lib/australia": { AU_STATES: [] },
  "@/lib/deadline-detail": { DEADLINE_PAGE_INDEXED: new Set() },
  "@/lib/intakes": { INTAKE_HUB_SLUGS: [] },
  "@/lib/queries/public-blog-posts": { listAllBlogPostSlugsForSitemap: async () => [] },
  "@/lib/queries/public-guides": { listPublishedGuideSlugsForSitemap: async () => [] },
  "@/lib/queries/public-scholarships": { listPublishedScholarshipSlugsForSitemap: async () => [] },
  "@/lib/queries/public-subjects": { listPublishedSubjects: async () => [] },
  "@/lib/queries/public-universities": { listPublishedUniversitySlugsForSitemap: async () => [] },
  "@/lib/queries/public-visas": { listPublishedVisaSlugsForSitemap: async () => [] },
  "@/lib/queries/public-occupations": { listPublishedOccupationSlugsForSitemap: async () => [] },
};
const cache = new Map();
function compile(file) {
  if (cache.has(file)) return cache.get(file);
  const exports = {};
  cache.set(file, exports);
  vm.runInNewContext(ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText, {
    exports, process: { env: { NEXT_PUBLIC_SITE_URL: SITE } }, Response, URL,
    console,
    require: (specifier) => Object.hasOwn(actual, specifier) ? compile(actual[specifier])
      : Object.hasOwn(mocks, specifier) ? mocks[specifier] : require(specifier),
  }, { filename: file });
  return exports;
}

const routes = [
  ["en", EN, ZH, "src/app/(site)/international/china/planning-guide/page.tsx"],
  ["zh-CN", ZH, EN, "src/app/(site)/zh-cn/international/china/planning-guide/page.tsx"],
];
for (const [locale, path, other, file] of routes) {
  const { metadata, default: Page } = compile(file);
  assert.equal(metadata.alternates.canonical, SITE + path);
  assert.equal(metadata.alternates.languages.en, SITE + EN);
  assert.equal(metadata.alternates.languages["zh-CN"], SITE + ZH);
  assert.equal(metadata.alternates.languages["x-default"], SITE + EN);
  assert.equal(metadata.openGraph.locale, locale === "zh-CN" ? "zh_CN" : "en_AU");
  assert.ok(metadata.openGraph.images.length);
  assert.equal(metadata.robots?.index ?? true, true);

  const $ = parseHtml(renderToStaticMarkup(Page()));
  assert.equal($("main").attr("lang"), locale);
  assert.equal($("main h1").length, 1);
  assert.equal($("ol li.scroll-mt-6").length, 6);
  assert.equal($(`a[href="${other}"]`).length, 1);
  assert.equal($(`a[href="${other}"]`).attr("hreflang"), locale === "zh-CN" ? "en" : "zh-CN");
  assert.equal($("time").attr("datetime"), "2026-12-25");
  assert.equal($('a[href="https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500"]').length, 2);
  assert.equal($('a[href="https://china.studyaustralia.gov.au/plan-your-studies/how-to-apply-to-study"]').length, 3);
  const schema = JSON.parse($("script[type='application/ld+json']").text());
  assert.equal(schema.inLanguage, locale);
  assert.equal(schema.url, SITE + path);
  const text = $("main").text();
  assert.match(text, /70%/);
  assert.match(text, /85%/);
  assert.match(text, /525/);
  assert.match(text, locale === "zh-CN" ? /2026年10月2日/ : /2 October 2026/);
  assert.match(text, locale === "zh-CN" ? /学信网/ : /CHSI/);
  assert.ok(locale !== "zh-CN" || /[\u4e00-\u9fff]/u.test($("h1").text()));
  assert.doesNotMatch(text, /3\.5%|29,710|2,500|Evidence Level 2/);
}
const { CHINA_GUIDE_COPY } = compile(actual["@/features/international/china-planning-guide-data"]);
assert.deepEqual(Array.from(CHINA_GUIDE_COPY.en.sections, s => s.id), Array.from(CHINA_GUIDE_COPY["zh-CN"].sections, s => s.id));
assert.deepEqual(Array.from(CHINA_GUIDE_COPY.en.sources, s => s.href), Array.from(CHINA_GUIDE_COPY["zh-CN"].sources, s => s.href));
for (let i = 0; i < CHINA_GUIDE_COPY.en.sections.length; i++) {
  assert.deepEqual(Array.from(CHINA_GUIDE_COPY.en.sections[i].links ?? [], x => x.href), Array.from(CHINA_GUIDE_COPY["zh-CN"].sections[i].links ?? [], x => x.href));
}
const { default: HubPage } = compile("src/app/(site)/international/[country]/page.tsx");
for (const country of ["china", "nepal"]) {
  const $ = parseHtml(renderToStaticMarkup(await HubPage({ params: Promise.resolve({ country }) })));
  assert.equal($(`a[href="${ZH}"]`).length, country === "china" ? 1 : 0);
  assert.equal($(`a[href="${EN}"]`).length, country === "china" ? 1 : 0);
}
const { ORIGIN_COUNTRIES: { china } } = compile(actual["@/lib/origin-countries"]);
assert.match(china.credentials[0], /maximum provincial score, not the provincial first-tier cutoff/);
assert.match(china.faq[0].a, /Melbourne does not accept Gaokao/);
assert.match(china.visaNote[2], /do not guarantee/);
assert.match(china.faq.find(f => f.q.includes("assessment level")).a, /historical report does not establish/);
assert.equal(china.lastVerified, "2026-09-13");
const { GET } = compile("src/app/sitemap-pages.xml/route.ts");
const sitemap = parseHtml(await (await GET()).text(), { xml: true });
for (const path of [EN, ZH]) {
  const entry = sitemap("url").filter((_, e) => sitemap(e).find("loc").text() === SITE + path);
  assert.equal(entry.length, 1);
  assert.equal(entry.find("lastmod").text(), "2026-12-25T00:00:00.000Z");
}
const { default: robots } = compile("src/app/robots.ts");
const wildcard = robots().rules.find(rule => rule.userAgent === "*");
assert.equal(wildcard.allow, "/");
assert.ok(!wildcard.disallow.some(prefix => EN.startsWith(prefix) || ZH.startsWith(prefix)));
console.log("Bilingual pilot routes, locale/schema, equivalent reciprocal metadata, sources, country link, dated sitemap and crawl rules passed.");
