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
const fixtures = [{ slug: "unverified-provider", name: "Unverified Provider", city: "Sydney", institution_type: "private", minTuition: 1, firstYearBudget: 1 }];
const empty = () => null;
const mocks = {
  "next/link": { default: ({ href, children }) => React.createElement("a", { href }, children) },
  "next/navigation": { notFound: () => { throw new Error("Unexpected notFound"); } },
  "@/lib/queries/public-collections": { listCollectionUniversities: async () => { throw new Error("Sydney must not query historical dataset minima"); } },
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

const slug = "cheapest-universities-in-sydney-for-international-students";
const { getCollection } = load("src/lib/collections");
const { SYDNEY_BUSINESS_FEES } = load("src/lib/sydney-affordability");
const { default: Page, generateMetadata } = load("src/app/(site)/best/[slug]/page.tsx");
const entries = getCollection(slug).build(fixtures);
assert.deepEqual(entries.map(e => e.slug), SYDNEY_BUSINESS_FEES.map(e => e.slug));
assert.deepEqual(SYDNEY_BUSINESS_FEES.map(e => e.amount), [27000,36016,37661,46900,59100]);
assert.equal(new Set(SYDNEY_BUSINESS_FEES.map(e => e.cricos)).size, 5);
const params = Promise.resolve({ slug });
const metadata = await generateMetadata({ params });
assert.equal(metadata.alternates.canonical, "/best/" + slug);
assert.match(String(metadata.title), /2027/);
assert.match(metadata.description, /five verified 2027/);
const $ = parseHtml(renderToStaticMarkup(await Page({ params })));
assert.equal($("h1").text().trim(), "The cheapest universities in Sydney for international students");
const table = $("#sydney-2027-costs").closest("section").find("table");
assert.equal(table.length, 1);
assert.equal(table.find("tbody tr").length, 5);
assert.equal(table.find("tbody th[scope=row]").length, 5);
assert.equal(table.find("thead th[scope=col]").length, 2);
for (const row of SYDNEY_BUSINESS_FEES) {
  assert.equal(table.find(`a[href="/universities/${row.slug}"]`).length, 1);
  assert.equal(table.find(`a[href="${row.feeSource}"]`).length, 1);
  assert.equal(table.find(`a[href="${row.register}"]`).length, 1);
}
const text = $("main").text();
assert.match(text, /A\$53,000/);
assert.match(text, /not an advertised award/);
assert.match(text, /Institute of Higher Education/);
assert.match(text, /not ranked above/);
assert.doesNotMatch(text, /Unverified Provider|Tuition from|ranked by estimated first-year budget/);
const itemList = $('script[type="application/ld+json"]').map((_, el) => JSON.parse($(el).text())).get().find(x => x["@type"] === "ItemList");
assert.deepEqual(itemList.itemListElement.map(x => x.url), entries.map(e => "/universities/" + e.slug));
console.log("PASS Sydney: actual route SSR, canonical and year, five official rows, independent registration, budget arithmetic, data-independent rendering, ItemList.");
