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
const regional = {
  slug: "regional-fixture", name: "Regional Fixture", city: "Perth, WA",
  firstYearBudget: 65000,
};
const metro = { ...regional, slug: "metro-fixture", name: "Metro Fixture", city: "Sydney, NSW" };
const unknown = { ...regional, slug: "unknown-fixture", name: "Unknown Fixture", city: "Unknown location" };
const empty = () => null;
const mocks = {
  "next/link": { default: ({ href, children }) => React.createElement("a", { href }, children) },
  "next/navigation": { notFound: () => { throw new Error("Unexpected notFound"); } },
  "@/lib/queries/public-collections": { listCollectionUniversities: async () => [metro, regional, unknown] },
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

const slug = "regional-australian-universities-for-skilled-migration";
const { getCollection } = load("src/lib/collections");
const { default: Page, generateMetadata } = load("src/app/(site)/best/[slug]/page.tsx");
const entries = getCollection(slug).build([metro, regional, unknown]);
assert.deepEqual(entries.map((e) => e.slug), [regional.slug]);
assert.match(entries[0].note, /actual campus postcode and regional study eligibility/);
const params = Promise.resolve({ slug });
const metadata = await generateMetadata({ params });
assert.equal(metadata.alternates.canonical, "/best/" + slug);
assert.match(metadata.description, /may qualify for regional study points/);
const $ = parseHtml(renderToStaticMarkup(await Page({ params })));
assert.equal($('a[href="/universities/regional-fixture"]').length, 1);
assert.equal($('a[href="/universities/metro-fixture"],a[href="/universities/unknown-fixture"]').length, 0);
assert.match($("main").text(), /eligible applicants may claim 5 regional study points/);
assert.match($("main").text(), /without distance education/);
assert.match($("main").text(), /nomination or eligible family sponsorship/);
assert.match($("main").text(), /1 July 2027/);
assert.match($("main").text(), /within 60 days of invitation and by 30 June 2027/);
assert.match($("main").text(), /state- or territory-nominated applicants/);
assert.doesNotMatch($("main").text(), /opens the Skilled Work Regional|Studying here earns/);
for (const source of [
  "https://immi.homeaffairs.gov.au/visas/working-in-australia/skill-occupation-list/regional-postcodes",
  "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skilled-work-regional-provisional-491/points-table",
  "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skilled-work-regional-provisional-491/application",
  "https://immi.homeaffairs.gov.au/news-media/archive/article?itemId=1470",
]) assert.equal($('a').filter((_, el) => $(el).attr("href") === source).length, 1);
const itemList = $('script[type="application/ld+json"]').map((_, el) => JSON.parse($(el).text())).get().find(x => x["@type"] === "ItemList");
assert.deepEqual(itemList.itemListElement.map(x => x.url), ["/universities/regional-fixture"]);

const { universityFaq, faqJsonLd } = load("src/lib/faq");
const { FaqSection } = load("src/components/site/FaqSection");
for (const u of [regional, metro, unknown]) {
  const items = universityFaq({
    ...u, application_fee: null, ielts_overall: null, pte_overall: null,
    apply_url: null, website_url: null, intakeTypes: [], budgetLow: null, budgetHigh: null,
    minTuition: null, livingCost: 29710,
  });
  const item = items.find(x => x.q.includes("regional area for skilled migration"));
  assert.ok(item);
  const visible = parseHtml(renderToStaticMarkup(React.createElement(FaqSection, { heading: "Common questions", items })));
  const structured = faqJsonLd(items).mainEntity.find(x => x.name === item.q);
  const answer = visible("h3").filter((_, el) => visible(el).text() === item.q).next("p").text();
  assert.equal(answer, structured.acceptedAnswer.text);
  if (u === regional) {
    assert.match(answer, /eligible applicants/);
    assert.match(answer, /separate nomination or sponsorship/);
    assert.match(answer, /1 July 2027/);
  } else assert.match(answer, /does not confirm regional eligibility/);
  assert.doesNotMatch(answer, /opens the Skilled Work Regional|earns 5 extra points|main campus is in a major metropolitan area/);
}

const { UniversityAtAGlance } = load("src/components/site/UniversityAtAGlance");
const glance = (isMetro, isRegional) => renderToStaticMarkup(React.createElement(UniversityAtAGlance, {
  tuition: null, tuitionIsFrom: false, currency: "AUD", applicationFee: null,
  budgetLow: null, budgetHigh: null, ielts: null, pte: null, selectivity: null,
  intakeTypes: [], degreeLevels: [], isGo8: false, isMetro, isRegional,
}));
assert.match(glance(false, true), /Listed location \(indicative\)/);
assert.match(glance(false, true), /Likely regional/);
assert.match(glance(true, false), />Metro</);
assert.doesNotMatch(glance(false, false), /Listed location \(indicative\)/);

const quizForm = fs.readFileSync(path.join(root,"src/components/site/QuizForm.tsx"),"utf8");
const results = fs.readFileSync(path.join(root,"src/app/(site)/quiz/results/page.tsx"),"utf8");
assert.match(quizForm, /Regional location preference \(check campus eligibility\)/);
assert.match(quizForm, /Prefer a listed regional location/);
assert.match(results, /Listed regional location \(verify campus\)/);
assert.match(results, /regional location preference/);
assert.match(results, /regional: sp\.regional === "1"/); // unchanged filter.
console.log("Regional collection SSR + source links + canonical + filters + ItemList, 3 university FAQ visible/schema fixtures, at-a-glance states, quiz labels/criteria passed.");
