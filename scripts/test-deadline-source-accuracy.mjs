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
const names = {
  "university-of-western-australia": "University of Western Australia",
  "flinders-university": "Flinders University",
  "rmit-university": "RMIT University",
};
const empty = () => null;
const mocks = {
  "next/link": { default: ({ href, children }) => React.createElement("a", { href }, children) },
  "next/navigation": { notFound: () => { throw new Error("Unexpected notFound"); } },
  "@/lib/queries/public-universities": {
    listPublishedUniversitySlugs: async () => Object.keys(names),
    getPublishedUniversity: async slug => ({ id: slug, slug, name: names[slug], country: { code: "AU" }, currency: "AUD", application_fee: slug === "university-of-western-australia" ? 150 : 0, last_verified_at: "2026-08-29" }),
    getPublishedDeadlinesForUniversity: async () => [{ id: "d", deadline_type: { name: "Semester 2" }, degree_level: { name: "Graduate" }, deadline_date: "2027-04-01", date_kind: "recommended", is_rolling: false, notes: "Flinders recommends applying no later than 12 weeks before your intended start date.", source_url: "https://example.edu/apply", last_verified_at: "2026-08-29" }],
    getPublishedScholarshipsForUniversity: async () => [{ id: "s", name: "Fixture academic scholarship", slug: "fixture-academic", deadline_date: null, amount: "20% to 50%" }],
  },
  "@/lib/queries/public-programs": { getPublishedProgramsForUniversity: async () => [] },
  "@/components/site/Breadcrumbs": { Breadcrumbs: empty },
  "@/components/site/DeadlineTable": { DeadlineTable: empty },
  "@/components/site/VerifiedInline": { VerifiedInline: empty },
  "@/components/site/WhyTrust": { WhyTrust: empty },
  "@/features/universities/SydneyDeadlinesGuide": { SydneyDeadlinesGuide: empty },
  "@/features/universities/VuPolytechnicDates": { VuPolytechnicDates: empty },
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

const { default: Page, generateMetadata } = load("src/app/(site)/universities/[slug]/deadlines/page.tsx");
const render = async slug => parseHtml(renderToStaticMarkup(await Page({ params: Promise.resolve({ slug }) })));
const getFaq = $ => $('script[type="application/ld+json"]').map((_, el) => JSON.parse($(el).text())).get().find(x => x["@type"] === "FAQPage");
const flinders = await render("flinders-university");
const ftext = flinders("main").text();
assert.match(ftext, /limited places can close without notice/);
assert.match(ftext, /citizens of listed countries, including Nepal, India, Bangladesh and Pakistan/);
assert.match(ftext, /applying from outside Australia/);
assert.match(ftext, /12-week recommendation is published for its higher degree by research/);
assert.match(ftext, /not a confirmed coursework closing date/);
assert.match(ftext, /universal fee-free policy is not verified/);
assert.match(ftext, /Semester 1 2027 deadline as to be confirmed/);
assert.match(ftext, /closing date not listed; check provider/);
assert.doesNotMatch(ftext, /Often, yes|no fixed closing date|one to three months|Flinders recommends applying no later than 12 weeks/);
for (const path of [
  "https://www.flinders.edu.au/international/apply/how-to-apply",
  "https://www.flinders.edu.au/international/apply/how-to-apply/apply-through-registered-agent",
  "https://www.flinders.edu.au/international/apply/apply-research-degree/how-to-apply",
  "https://www.flinders.edu.au/international/apply/scholarships/academic",
  "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-processing-times/global-visa-processing-times?visatype=500"
]) assert.ok(flinders("a").filter((_, el) => flinders(el).attr("href") === path).length, path);
const fFaq = getFaq(flinders);
assert.match(fFaq.mainEntity.find(x => x.name.includes("directly to Flinders")).acceptedAnswer.text, /outside Australia/);
assert.match(fFaq.mainEntity.find(x => x.name.includes("after the deadline")).acceptedAnswer.text, /Do not assume/);
const metadata = await generateMetadata({ params: Promise.resolve({ slug: "flinders-university" }) });
assert.equal(metadata.alternates.canonical, "/universities/flinders-university/deadlines");
assert.match(metadata.description, /registered agent requirements/);
const uwa = await render("university-of-western-australia");
const utext = uwa("main").text();
assert.match(utext, /A\$150 international application fee for both direct applications and applications lodged by an agent/);
assert.doesNotMatch(utext, /Some universities waive this/);
for (const date of ["2026-12-21", "2027-01-11", "2027-02-19", "2027-05-17", "2027-06-07", "2027-07-16"]) assert.equal(uwa(`time[datetime="${date}"]`).length, 1);
const uFaq = getFaq(uwa);
assert.match(uFaq.mainEntity.find(x => x.name.includes("How much does it cost")).acceptedAnswer.text, /both direct applications and applications lodged by an agent/);
const rmit = await render("rmit-university");
assert.match(rmit("main").text(), /current official visa processing times/);
assert.doesNotMatch(rmit("main").text(), /one to three months|no fixed closing date/);
console.log("PASS Flinders and UWA actual deadline render, FAQ schema, official sources, unchanged UWA dates, canonical and generic visa/scholarship safety.");
