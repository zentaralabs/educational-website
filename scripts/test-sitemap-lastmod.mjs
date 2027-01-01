import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import ts from "typescript";
import vm from "node:vm";
import { load } from "cheerio";

const nodeRequire = createRequire(import.meta.url);
let deadlineFailure = false;
const dated = [{ slug: "dated-record", updatedAt: "2026-12-22" }, { slug: "undated-record", updatedAt: null }, { slug: "bad-record", updatedAt: "not-a-date" }];
const mocks = {
  "@/lib/queries/public-universities": { listPublishedUniversitySlugsForSitemap: async () => [
    { slug: "university-of-sydney", updatedAt: "2026-09-27" },
    { slug: "monash-university", updatedAt: "2026-12-18" },
    { slug: "unsw-sydney", updatedAt: null },
    { slug: "university-of-western-australia", updatedAt: "2026-12-26" },
    { slug: "flinders-university", updatedAt: "2026-08-29" },
    { slug: "australian-institute-of-business", updatedAt: "2026-08-29" },
  ] },
  "@/lib/queries/public-deadlines": { listPublishedDeadlineSitemapDates: async () => {
    if (deadlineFailure) throw Error("fixture upstream failure");
    return [
      { universitySlug: "university-of-sydney", deadlineType: "Semester 1", lastVerified: "2026-12-26" },
      { universitySlug: "university-of-sydney", deadlineType: "Semester 2", lastVerified: "2026-12-27" },
      { universitySlug: "monash-university", deadlineType: "Semester 1", lastVerified: "2026-12-24" },
    ];
  } },
  "@/lib/queries/public-guides": { listPublishedGuideSlugsForSitemap: async (options) => options?.category === "comparison" ? [{ slug: "fixture-comparison-guide", updatedAt: "2026-12-20" }] : dated },
  "@/lib/queries/public-blog-posts": { listAllBlogPostSlugsForSitemap: async () => dated },
  "@/lib/queries/public-visas": { listPublishedVisaSlugsForSitemap: async () => dated },
  "@/lib/queries/public-occupations": { listPublishedOccupationSlugsForSitemap: async () => dated },
  "@/lib/queries/public-scholarships": { listPublishedScholarshipSlugsForSitemap: async () => dated },
  "@/lib/queries/public-subjects": { listPublishedSubjects: async () => [{ slug: "law" }, { slug: "fixture-no-editorial-content" }] },
  "@/lib/queries/public-programs": { listPublishedProgramsForSitemap: async () => [
    { slug: "verified-course", last_verified_at: "2026-12-24", university: { slug: "university-of-sydney", status: "published" } },
    { slug: "invalid-date-course", last_verified_at: "invalid", university: { slug: "university-of-sydney", status: "published" } },
    { slug: "hidden-course", last_verified_at: "2026-12-24", university: { slug: "university-of-sydney", status: "draft" } },
  ] },
};
const cache = new Map();
function compile(file) {
  file = resolve(file);
  if (cache.has(file)) return cache.get(file);
  const exports = {};
  cache.set(file, exports);
  vm.runInNewContext(ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, {
    exports, URL, Response, Date, process: { env: { NEXT_PUBLIC_SITE_URL: "https://www.wheretoapply.xyz" } },
    console: { ...console, error: () => {} },
    require: spec => {
      if (Object.hasOwn(mocks, spec)) return mocks[spec];
      if (spec.startsWith("@/") || spec.startsWith(".")) {
        const base = spec.startsWith("@/") ? resolve("src", spec.slice(2)) : resolve(dirname(file), spec);
        for (const path of [base + ".ts", base + ".tsx", base + "/index.ts"]) if (existsSync(path)) return compile(path);
        throw Error("Cannot resolve " + spec + " from " + file);
      }
      return nodeRequire(spec);
    },
  }, { filename: file });
  return exports;
}
const host = "https://www.wheretoapply.xyz";
const paths = async (file) => {
  const res = await compile(file).GET();
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /application\/xml/);
  const xml = await res.text();
  const $ = load(xml, { xmlMode: true });
  const rows = new Map();
  $("url").each((_, node) => {
    const loc = $(node).find("loc").text();
    assert.ok(loc.startsWith(host), loc);
    assert.ok(!rows.has(loc), "duplicate " + loc);
    rows.set(loc, $(node).find("lastmod").text());
  });
  return { xml, rows, $ };
};
const route = "src/app/sitemap-pages.xml/route.ts";
const { rows, xml } = await paths(route);
const get = path => rows.get(host + path);
const expectDate = (path, date) => assert.equal(get(path)?.slice(0,10), date, path);
expectDate("", "2026-12-26");
expectDate("/universities/university-of-sydney", "2026-12-27");
expectDate("/universities/university-of-sydney/deadlines", "2026-12-27");
expectDate("/deadlines/february-2027-intake", "2027-01-01");
expectDate("/deadlines/july-2027-intake", "2027-01-01");
expectDate("/compare/monash-university-vs-unsw-sydney", "2026-12-26");
expectDate("/best/cheapest-universities-in-sydney-for-international-students", "2027-01-01");
expectDate("/best/cheapest-universities-in-perth-for-international-students", "2026-12-23");
expectDate("/best/private-universities-in-australia-for-international-students", "2027-01-01");
expectDate("/universities/university-of-western-australia/deadlines", "2026-12-30");
expectDate("/universities/flinders-university/deadlines", "2026-12-30");
expectDate("/universities/australian-institute-of-business", "2027-01-01");
assert.equal(get("/universities/australian-institute-of-business/deadlines"), undefined);
expectDate("/guides/dated-record", "2026-12-22");
assert.equal(get("/guides/undated-record"), "");
assert.equal(get("/guides/bad-record"), "");
assert.equal(get("/cost-of-living/perth"), "");
assert.equal(get("/search"), undefined);
assert.equal(get("/study/fixture-no-editorial-content"), undefined);
assert.ok(!xml.includes("2026-09-16T00:00:00.000Z"));
const { COLLECTIONS } = compile("src/lib/collections.ts");
const { CITY_COSTS } = compile("src/lib/cities.ts");
const { COMPARISON_PAIRS, vsSlug } = compile("src/lib/comparisons.ts");
const { ORIGIN_COUNTRIES } = compile("src/lib/origin-countries.ts");
const { APPLY_GUIDES } = compile("src/lib/apply-guides.ts");
for (const collection of COLLECTIONS) assert.ok(rows.has(host + "/best/" + collection.slug));
for (const city of CITY_COSTS) assert.ok(rows.has(host + "/cost-of-living/" + city.slug));
for (const [a,b] of COMPARISON_PAIRS) assert.ok(rows.has(host + "/compare/" + vsSlug(a,b)));
for (const [slug, country] of Object.entries(ORIGIN_COUNTRIES)) expectDate("/international/" + slug, country.lastVerified);
for (const [slug, guide] of Object.entries(APPLY_GUIDES)) expectDate("/international/" + slug + "/how-to-apply", guide.lastVerified);
deadlineFailure = true;
const failure = await paths(route);
assert.deepEqual([...failure.rows.keys()], [...rows.keys()], "date query failure must not drop URLs");
assert.equal(failure.rows.get(host + "/universities/university-of-sydney/deadlines"), "");
assert.equal(failure.rows.get(host + "/deadlines/february-2027-intake").slice(0,10), "2027-01-01");
const program = await paths("src/app/sitemap-programs.xml/route.ts");
assert.equal(program.rows.size, 2);
assert.equal(program.rows.get(host + "/universities/university-of-sydney/programs/verified-course").slice(0,10), "2026-12-24");
assert.equal(program.rows.get(host + "/universities/university-of-sydney/programs/invalid-date-course"), "");
const index = await paths("src/app/sitemap-index.xml/route.ts");
assert.deepEqual(index.$("sitemap loc").map((_, el) => index.$(el).text()).get(), [host + "/sitemap-pages.xml", host + "/sitemap-programs.xml"]);
assert.equal(index.$("sitemap lastmod").length, 0);
assert.equal(index.xml, (await paths("src/app/sitemap-index.xml/route.ts")).xml);
const dates = compile("src/lib/sitemap-dates.ts");
assert.equal(dates.sitemapLastmod("2099-12-31"), undefined);
assert.equal(dates.sitemapLastmod("invalid"), undefined);
assert.equal(dates.latestSitemapLastmod("2026-12-25", "2026-12-24", null), "2026-12-25T00:00:00.000Z");
console.log("PASS", rows.size, "core fixture URLs; all country/best/comparison/city routes, deadline refreshes, fallback, program validity, unchanged sitemap index.");
