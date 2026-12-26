import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { load as parseHtml } from "cheerio";
import ts from "typescript";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const articleSlug = "student-visa-rules-changed-2-october-2026-whats-in-force";
const articlePath = `/blog/${articleSlug}`;
let slugs = [articleSlug];
let blogError = false;
let fixtureVisas = [];
const componentStub = () => null;
const mocks = {
  "next/link": { default: ({ href, children }) => createElement("a", { href }, children) },
  "@/lib/australia": {},
  "@/lib/format": {},
  "@/features/universities/sydney-deadlines": {},
  "@/features/universities/targeted-application-guidance": {},
  "@/lib/queries/public-blog-posts": {
    listAllBlogPostSlugs: async () => {
      if (blogError) throw new Error("fixture: blog unavailable");
      return slugs;
    },
  },
  "@/lib/queries/public-visas": { listPublishedVisas: async () => fixtureVisas },
  "@/lib/page-metadata": { pageMetadata: (value) => value },
  "@/lib/breadcrumb-jsonld": { breadcrumbJsonLd: () => ({ "@type": "BreadcrumbList" }) },
  "@/lib/itemlist-jsonld": { itemListJsonLd: () => ({ "@type": "ItemList" }) },
  "@/components/site/Breadcrumbs": { Breadcrumbs: componentStub },
  "@/components/site/LastVerified": { LastVerified: componentStub },
  "@/components/site/RelatedLinks": { RelatedLinks: componentStub },
  "@/components/site/WhyTrust": { WhyTrust: componentStub },
  "@/components/site/icons": { ArrowUpRightIcon: componentStub },
};
const actualModules = {
  "@/components/site/VisasBrowser": "src/components/site/VisasBrowser.tsx",
  "@/components/site/FaqSection": "src/components/site/FaqSection.tsx",
  "@/components/site/SectionHeading": "src/components/site/SectionHeading.tsx",
  "@/lib/json-ld": "src/lib/json-ld.tsx",
  "@/lib/faq": "src/lib/faq.ts",
  "@/lib/visa-categories": "src/lib/visa-categories.ts",
};
function compile(file) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText, {
    exports,
    require: (specifier) => {
      if (Object.hasOwn(mocks, specifier)) return mocks[specifier];
      if (Object.hasOwn(actualModules, specifier)) return compile(actualModules[specifier]);
      return require(specifier);
    },
  }, { filename: file });
  return exports;
}

const { default: VisasIndexPage, revalidate } = compile("src/app/(site)/visas/page.tsx");
assert.equal(revalidate, 3600);

async function check(expectArticle) {
  const $ = parseHtml(renderToStaticMarkup(await VisasIndexPage()));
  const schemas = $("script[type='application/ld+json']").map((_, el) => JSON.parse($(el).text())).get();
  const faq = schemas.find((data) => data["@type"] === "FAQPage");
  assert.ok(faq);
  for (const entry of faq.mainEntity) {
    const heading = $("h3").filter((_, el) => $(el).text() === entry.name);
    assert.equal(heading.length, 1);
    assert.equal(heading.next("p").text(), entry.acceptedAnswer.text);
  }
  const student = faq.mainEntity.find((entry) => entry.name.includes("need to study")).acceptedAnswer.text;
  assert.match(student, /2 October 2026/);
  assert.match(student, /overseas both when applying and when the visa is granted/);
  assert.match(student, /eligible visas who qualify for an onshore exemption/);
  assert.doesNotMatch(student, /outside or inside Australia/);
  const stay = faq.mainEntity.find((entry) => entry.name.includes("stay in Australia")).acceptedAnswer.text;
  assert.match(stay, /Some graduates may qualify/);
  const pr = faq.mainEntity.find((entry) => entry.name.includes("permanent residence after studying")).acceptedAnswer.text;
  assert.match(pr, /no automatic or guaranteed route/);
  assert.doesNotMatch(pr, /All require a positive skills assessment/);
  const rounds = faq.mainEntity.find((entry) => entry.name.includes("issue skilled visa")).acceptedAnswer.text;
  assert.match(rounds, /189 points-tested visa and subclass 491 family-sponsored stream/);
  assert.match(rounds, /no guaranteed monthly schedule/);
  assert.match(rounds, /States and territories separately select candidates for subclass 190 and state-nominated subclass 491/);
  assert.equal($(`a[href="${articlePath}"]`).length, expectArticle ? 1 : 0);
  assert.equal($('a[href="https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500"]').length, 1);
  assert.equal($('a[href="https://immi.homeaffairs.gov.au/visas/working-in-australia/skillselect/rounds"]').length, 1);
}

await check(true);
slugs = ["unrelated-article"];
await check(false);
blogError = true;
await check(false);
fixtureVisas = [
  ["student", "500"], ["graduate", "485"], ["skilled", "189"], ["employer-sponsored", "482"], ["family", "820"], ["visitor", "600"], ["other", "888"]
].map(([category,code])=>({slug:`fixture-${code}`,code,name:`Fixture ${code}`,category,stream:null,short_description:"Synthetic only",last_verified_at:"2026-12-24",leads_to_pr:false,is_points_tested:false}));
const $ = parseHtml(renderToStaticMarkup(await VisasIndexPage()));
assert.equal($("h1").text(),"Australian visas");
assert.match($("main").text(), /Study does not guarantee permanent residence/);
assert.doesNotMatch($("main").text(), /standard route from arriving/);
for(const v of fixtureVisas)assert.equal($(`#visa-directory a[href="/visas/${v.slug}"]`).length,1);
assert.equal($("#visa-directory button[aria-pressed=true]").length,1);
assert.equal($("#visa-directory button").length,8);
assert.equal($('a[href="https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-finder"]').length,1);
assert.equal($('time[datetime="2026-12-24"]').length,1);
assert.equal($("details[open]").length,0);
console.log("Visa hub entry point: visible and schema FAQs match; published-only contextual link and source fallback passed.");
