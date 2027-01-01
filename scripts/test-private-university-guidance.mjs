import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { load as parseHtml } from "cheerio";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const cache = new Map();
const fixtures = [
  { slug: "australian-institute-of-business", name: "Australian Institute of Business", city: "Adelaide, SA", institution_type: "private", minTuition: 999, firstYearBudget: 999, ieltsOverall: 6, applicationFee: 0, selectivityBand: "broadly-accessible", intakes: ["Jan","Feb","Mar"], automaticScholarships: [{slug:"fixture"}] },
  { slug: "avondale-university", name: "Avondale University", city: "Cooranbong, NSW", institution_type: "private", minTuition: null },
  { slug: "bond-university", name: "Bond University", city: "Gold Coast, QLD", institution_type: "private", minTuition: 999 },
  { slug: "university-of-notre-dame-australia", name: "University of Notre Dame Australia", city: "Fremantle, WA", institution_type: "private", minTuition: 999 },
  { slug: "other-provider", name: "Other Provider", city: "Sydney, NSW", institution_type: "private", minTuition: null },
  { slug: "public-fixture", name: "Public Fixture", city: "Perth, WA", institution_type: "public", minTuition: 999 },
];
const empty = () => null;
const mocks = {
  "next/link": { default: ({ href, children }) => React.createElement("a", { href }, children) },
  "next/navigation": { notFound: () => { throw new Error("Unexpected notFound"); } },
  "@/lib/queries/public-collections": { listCollectionUniversities: async () => fixtures },
  "@/lib/queries/public-scholarships": { listPublishedScholarships: async () => { throw new Error("Unexpected scholarship lookup"); } },
  "@/components/site/UniversityScholarships": { UniversityScholarships: empty },
  "@/components/site/Breadcrumbs": { Breadcrumbs: empty },
};
function load(relative) {
  const file = [relative, relative + ".ts", relative + ".tsx"]
    .map((entry) => path.resolve(root, entry))
    .find((entry) => fs.existsSync(entry) && fs.statSync(entry).isFile());
  assert.ok(file, relative);
  if (cache.has(file)) return cache.get(file).exports;
  const moduleBox = { exports: {} };
  cache.set(file, moduleBox);
  const output = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    reportDiagnostics: true,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
    },
  });
  assert.equal(output.diagnostics?.length ?? 0, 0, file);
  const aliasRequire = (name) =>
    Object.hasOwn(mocks, name) ? mocks[name] :
      name.startsWith("@/") ? load("src/" + name.slice(2)) : require(name);
  new Function("require", "module", "exports", output.outputText)(aliasRequire, moduleBox, moduleBox.exports);
  return moduleBox.exports;
}

const slug = "private-universities-in-australia-for-international-students";
const { getCollection } = load("src/lib/collections");
const { default: Page, generateMetadata } = load("src/app/(site)/best/[slug]/page.tsx");
const entries = getCollection(slug).build(fixtures);
assert.deepEqual(entries.map(e => e.slug), ["australian-institute-of-business", "avondale-university", "bond-university", "other-provider", "university-of-notre-dame-australia"]);
assert.deepEqual(entries.map(e => e.headline), ["Institute of Higher Education · online only", "Australian University", "Australian University", "Private provider", "Australian University"]);
const params = Promise.resolve({ slug });
const metadata = await generateMetadata({ params });
assert.equal(metadata.alternates.canonical, "/best/" + slug);
assert.match(metadata.description, /fee differences, accreditation/);
const $ = parseHtml(renderToStaticMarkup(await Page({ params })));
assert.equal($("h1").text().trim(), "Private universities in Australia");
assert.equal($('a[href="/universities/public-fixture"]').length, 0);
assert.equal($('a[href="/universities/avondale-university"]').length, 1);
assert.equal($('a[href="/universities/bond-university"]').length, 1);
assert.equal($('a[href="/universities/other-provider"]').length, 1);
assert.equal($('a[href="/universities/university-of-notre-dame-australia"]').length, 1);
const text = $("main").text();
assert.match(text, /Examples include Avondale University/);
assert.match(text, /The five named universities have been checked against TEQSA/);
assert.match(text, /Some private providers offer Commonwealth supported places/);
assert.match(text, /Notre Dame is one example/);
assert.match(text, /international students are not eligible for CSPs or HELP loans/);
assert.match(text, /Domestic and overseas fees need not match/);
assert.match(text, /exact course and campus on CRICOS/);
assert.match(text, /not a complete national register or a ranking/);
assert.doesNotMatch(text, /None offer Commonwealth Supported Places|receive no government funding|pay the same fee|Tuition from/);
for (const source of getCollection(slug).sources) {
  assert.equal($("a").filter((_, el) => $(el).attr("href") === source.href).length, 1, source.href);
}
assert.equal(getCollection(slug).sources.length, 9);
for (const c of load("src/lib/collections").COLLECTIONS) {
  if (c.slug !== slug) {
    assert.ok(!c.build(fixtures.map(x => ({ intakes: [], automaticScholarships: [], ...x }))).some(x => x.slug === "australian-institute-of-business"), c.slug);
  }
}
assert.match(text, /not eligible for Australian Student visa enrolment/);
for (const key of ["best-mba-programs-in-australia", "best-australian-universities-for-business"]) {
  const rendered = parseHtml(renderToStaticMarkup(await Page({ params: Promise.resolve({ slug: key }) })));
  assert.doesNotMatch(rendered("table tbody").text(), /Australian Institute of Business/);
  assert.doesNotMatch(rendered("main").text(), /Australian Institute of Business is the exception|AUD 34,000 at the Australian Institute of Business/);
  assert.match(rendered("main").text(), /cannot enrol Australian Student visa holders/);
}
const itemList = $('script[type="application/ld+json"]').map((_, el) => JSON.parse($(el).text())).get().find(x => x["@type"] === "ItemList");
assert.deepEqual(itemList.itemListElement.map(x => x.url), entries.map(e => "/universities/" + e.slug));
console.log("PASS private universities: actual page render, unchanged canonical, accurate guidance, scoped membership, source links and ItemList.");
