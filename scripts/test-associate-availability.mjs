import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { load as parseHtml } from "cheerio";
import ts from "typescript";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const componentStub = () => null;
let current;
let occupationCalls = 0;
const mocks = {
  "next/link": { default: ({ href, children }) => createElement("a", { href }, children) },
  "next/navigation": { notFound: () => { throw new Error("not found"); }, permanentRedirect: () => { throw new Error("unexpected redirect"); } },
  "@/lib/breadcrumb-jsonld": { breadcrumbJsonLd: () => ({ "@type": "BreadcrumbList" }) },
  "@/lib/site-config": { SITE_URL: "https://wheretoapply.xyz", SITE_YEAR: 2027 },
  "@/lib/queries/public-programs": {
    getArchivedProgramBySlug: async () => null,
    getProgramOccupations: async () => { occupationCalls++; throw new Error("ordinary course path"); },
    getPublishedProgramBySlug: async () => current,
    getRelatedProgramsBySubject: async () => { throw new Error("unexpected related query"); },
    isProgramIndexable: (row) => {
      assert.equal(row.seo_noindex, false);
      assert.equal(row.tuition_international, 39000);
      return true;
    },
    resolveProgramSlugById: async () => null,
  },
  "@/lib/program-occupation-evidence": {},
  "@/lib/page-metadata": { composeProgramTitle: (name) => name, pageMetadata: (data) => data },
  "@/lib/curriculum-parser": {},
};
for (const name of ["Breadcrumbs", "PageJumpLinks", "StudentTypeToggle", "ProfileSection", "VerifiedInline", "WhyTrust", "ProgramAdmissionsBlock", "ProgramSidebar", "OutboundLink"]) {
  mocks[`@/components/site/${name}`] = { [name]: componentStub };
}
mocks["@/features/universities/ProgramOverview"] = { ProgramOverview: componentStub };
mocks["@/features/universities/CourseCareerPathways"] = { CourseCareerPathways: componentStub };
mocks["@/components/site/icons"] = { ArrowUpRightIcon: componentStub, BookIcon: componentStub };
const actual = {
  "@/features/universities/priority-course-search": "src/features/universities/priority-course-search.ts",
  "@/lib/course-registration": "src/lib/course-registration.ts",
  "@/lib/json-ld": "src/lib/json-ld.tsx",
};
function compile(file) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, {
    exports,
    require: (specifier) => Object.hasOwn(mocks, specifier)
      ? mocks[specifier] : Object.hasOwn(actual, specifier) ? compile(actual[specifier]) : require(specifier),
  }, { filename: file });
  return exports;
}
const { standaloneUnconfirmed, STANDALONE_UNCONFIRMED_IDS, STANDALONE_UNCONFIRMED_LABEL } = compile(actual["@/lib/course-registration"]);
const expected = {
  "22d4c0ec-3d11-4783-bfd1-26dc30b79279": "115656D",
  "566df3a2-1d0c-403c-a66c-8d8810eb1b90": "115662F",
  "fed0bccf-45d2-43f3-a6b6-c8029e721725": "115663E",
  "3f4b5d01-ef85-41df-ad83-06cb8066c95f": "115670F",
  "7053881d-27d6-49c5-b03f-e718d1a2f2f1": "115671E",
};
assert.deepEqual([...STANDALONE_UNCONFIRMED_IDS].sort(), Object.keys(expected).sort());
assert.equal(standaloneUnconfirmed("115656D"), null);
assert.equal(standaloneUnconfirmed("not-listed"), null);
const { generateMetadata, default: page } = compile("src/app/(site)/universities/[slug]/programs/[programSlug]/page.tsx");
for (const [id, cricos] of Object.entries(expected)) {
  current = {
    id, name: "Associate Degree Fixture", slug: "associate-degree-fixture", has_own_page: true,
    seo_noindex: false, tuition_international: 39000, tuition_international_max: 49000,
    cricos_code: cricos, duration_years: 2, ielts_overall: 6.5,
    intake_dates: "UNVERIFIED INTAKE", description: "UNVERIFIED DESCRIPTION",
    curriculum: "UNVERIFIED CURRICULUM", admission_requirements: "UNVERIFIED ADMISSION",
    application_url: "https://example.invalid/application",
    university: {
      slug: "adelaide-university", name: "Adelaide University", status: "published",
      tuition_international: 55000, apply_url: "https://example.invalid/university-apply",
      country: { code: "AU", name: "Australia" },
    },
  };
  const params = Promise.resolve({ slug: current.university.slug, programSlug: current.slug });
  const meta = await generateMetadata({ params });
  assert.ok(meta.description.includes(STANDALONE_UNCONFIRMED_LABEL));
  assert.equal(meta.path, "/universities/adelaide-university/programs/associate-degree-fixture");
  assert.equal(meta.robots.index, true);
  const html = renderToStaticMarkup(await page({ params }));
  const $ = parseHtml(html);
  assert.match($("main").text(), /Standalone international admission and fees not confirmed/);
  assert.ok($("main").text().includes(cricos));
  assert.match($("main").text(), /historical CRICOS identifier/);
  assert.match($("main").text(), /does not mean the award has closed/);
  assert.ok($(`a[href="${standaloneUnconfirmed(id).relatedUrl}"]`).length);
  assert.equal($('a[href="https://example.invalid/application"],a[href="https://example.invalid/university-apply"]').length, 0);
  assert.doesNotMatch(html, /UNVERIFIED (CURRICULUM|ADMISSION|DESCRIPTION|INTAKE)|39000|49000|55000|Apply on provider site/);
  const schema = $("script[type='application/ld+json']").map((_, el) => JSON.parse($(el).text())).get();
  assert.ok(schema.some(item => item["@type"] === "WebPage"));
  assert.ok(!schema.some(item => item.offers || item["@type"] === "EducationalOccupationalProgram"));
}
assert.equal(occupationCalls, 0);
current = { ...current, id: "other-record-same-cricos" };
const params = Promise.resolve({ slug: current.university.slug, programSlug: current.slug });
assert.doesNotMatch((await generateMetadata({ params })).description, /Standalone international admission and fees not confirmed/);
await assert.rejects(page({ params }), /ordinary course path/);
assert.equal(occupationCalls, 1);
console.log("Five exact public course routes retain canonical/index flags, hide misleading facts and offer schema, and preserve ordinary-course behavior.");
