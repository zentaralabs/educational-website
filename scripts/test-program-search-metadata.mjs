import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";

// Execute the real metadata functions with controlled query responses. No DB,
// production HTTP requests, network notifications, or Next build is needed.
function load(relative, dependencies = {}) {
  const source = fs.readFileSync(new URL(`../${relative}`, import.meta.url), "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  }).outputText;
  const mod = { exports: {} };
  new Function("require", "module", "exports", output)(
    (name) => dependencies[name] ?? {}, mod, mod.exports,
  );
  return mod.exports;
}
const config = load("src/lib/site-config.ts");
const metadata = load("src/lib/page-metadata.ts", { "@/lib/site-config": config });
const { composeProgramTitle, TITLE_MAX, DESCRIPTION_MAX } = metadata;

const standard = composeProgramTitle("Bachelor of Science", "Monash University", { year: 2027 });
assert.equal(standard, "Bachelor of Science, Monash University: Fees & Entry 2027");
assert.ok(standard.length <= TITLE_MAX);
const degree = "Graduate Certificate in Business Administration";
const providers = [
  "Murdoch University", "Adelaide University", "Australian Catholic University",
  "Bond University", "Flinders University", "Kaplan Business School",
  "Griffith University", "University of Technology Sydney",
];
const titles = providers.map((name) => composeProgramTitle(degree, name, { year: 2027 }));
for (let i = 0; i < providers.length; i++) {
  assert.equal(titles[i], `${providers[i]}: ${degree}`);
  assert.ok(titles[i].includes(providers[i]));
  assert.ok(titles[i].includes(degree));
}
assert.equal(new Set(titles).size, providers.length, "same course at different institutions must have distinct titles");
const longCourse = "Bachelor of Engineering (Honours) and Diploma of Professional Practice (Co-Op Engineering)";
assert.equal(composeProgramTitle(longCourse, "CQUniversity Australia", { year: 2027 }), `CQUniversity Australia: ${longCourse}`);
assert.equal(composeProgramTitle(degree, providers[0], { year: 2027, archived: true }), `${degree}, ${providers[0]}: No longer offered`);

let current;
let archived;
const route = load("src/app/(site)/universities/[slug]/programs/[programSlug]/page.tsx", {
  "@/lib/site-config": config,
  "@/lib/page-metadata": metadata,
  "@/lib/course-registration": load("src/lib/course-registration.ts"),
  "@/lib/aib-online": load("src/lib/aib-online.ts"),
  "@/features/universities/priority-course-search": load("src/features/universities/priority-course-search.ts"),
  "@/lib/queries/public-programs": {
    getPublishedProgramBySlug: async () => current,
    getArchivedProgramBySlug: async () => archived,
    isProgramIndexable: (p) => !p.seo_noindex,
  },
});
const params = Promise.resolve({ slug: "university-of-technology-sydney", programSlug: "graduate-certificate-in-business-administration" });
const canonical = "/universities/university-of-technology-sydney/programs/graduate-certificate-in-business-administration";
current = { name: degree, slug: "graduate-certificate-in-business-administration", university: { name: providers[7], status: "published" } };
let result = await route.generateMetadata({ params });
const expected = `${providers[7]}: ${degree}`;
assert.deepEqual(result.title, { absolute: expected }, "no duplicate brand or truncation");
assert.equal(result.openGraph.title, expected);
assert.equal(result.twitter.title, expected);
assert.equal(result.alternates.canonical, canonical);
assert.deepEqual(result.robots, { index: true, follow: true });
current = { ...current, university: {...current.university, country: {code:"AU"}}, tuition_international:null, cricos_code:"CRS1401163" };
result = await route.generateMetadata({ params });
assert.match(result.description, /International entry and fees not confirmed/);
assert.doesNotMatch(result.description, /for international students:/);
current = { ...current, seo_noindex: true };
result = await route.generateMetadata({ params });
assert.deepEqual(result.robots, { index: false, follow: true });
archived = current;
current = null;
result = await route.generateMetadata({ params });
assert.deepEqual(result.robots, { index: false, follow: true });
assert.equal(result.alternates.canonical, canonical);
assert.ok(result.title.absolute.includes("No longer offered"));
assert.ok(result.title.absolute.includes(degree));
assert.ok(result.title.absolute.includes(providers[7]));
archived = null;
assert.deepEqual(await route.generateMetadata({ params }), {});
assert.deepEqual(await route.generateMetadata({ params: Promise.resolve({slug:"example",programSlug:"00112233-4455-6677-8899-aabbccddeeff"}) }), {});

const aibSlug = "australian-institute-of-business";
const aibUndergrad = { name: "Bachelor of Business Administration", slug: "bachelor-of-business-administration", university: { name: "Australian Institute of Business", status: "published" }, degree_level: { name: "Undergraduate" }, seo_noindex: false };
const aibParams = Promise.resolve({ slug: aibSlug, programSlug: aibUndergrad.slug });
current = aibUndergrad;
result = await route.generateMetadata({ params: aibParams });
assert.deepEqual(result.robots, { index: false, follow: true });
assert.match(result.description, /does not currently list undergraduate courses/);
assert.doesNotMatch(result.description, /online postgraduate catalogue/);
assert.ok(result.title.absolute.includes("No longer offered"));
assert.equal(result.alternates.canonical, `/universities/${aibSlug}/programs/${aibUndergrad.slug}`);
archived = aibUndergrad; current = null;
result = await route.generateMetadata({ params: aibParams });
assert.deepEqual(result.robots, { index: false, follow: true });
assert.match(result.description, /no longer listed/);
archived = null;
current = { ...aibUndergrad, id: "fixture-mba", slug: "master-of-business-administration", name: "Master of Business Administration", degree_level: { name: "Graduate" } };
result = await route.generateMetadata({ params: Promise.resolve({slug: aibSlug, programSlug: current.slug}) });
assert.deepEqual(result.robots, { index: true, follow: true });
assert.match(result.description, /online postgraduate catalogue/);
current = { ...current, id: "22d4c0ec-3d11-4783-bfd1-26dc30b79279" };
result = await route.generateMetadata({ params: Promise.resolve({slug: aibSlug, programSlug: current.slug}) });
assert.deepEqual(result.robots, { index: false, follow: true });
assert.match(result.description, /Standalone international admission and fees not confirmed/);

const home = load("src/app/(site)/page.tsx", {
  "@/lib/site-config": config,
  "@/lib/page-metadata": metadata,
});
assert.equal(home.metadata.title, config.SITE_TITLE);
assert.equal(home.metadata.openGraph.title, config.SITE_TITLE);
assert.equal(home.metadata.twitter.title, config.SITE_TITLE);
assert.equal(home.metadata.alternates.canonical, "/");
assert.match(config.SITE_TITLE, /Study, Work & Visas in Australia/);
assert.ok(config.SITE_DESCRIPTION.length <= DESCRIPTION_MAX);
assert.match(home.metadata.description, /Australian universities.*course fees.*scholarships.*work pathways.*visa requirements/);
const root = load("src/app/layout.tsx", {
  "@/lib/site-config": config,
  "next/font/google": { Fraunces: () => ({}), Public_Sans: () => ({}), IBM_Plex_Mono: () => ({}) },
});
assert.equal(root.metadata.title.default, `${config.SITE_TITLE} | ${config.SITE_NAME}`);
assert.equal(root.metadata.openGraph.title, root.metadata.title.default);
assert.equal(root.metadata.twitter.title, root.metadata.title.default);
console.log("Course identity preserved across institutions and long names; archived/noindex/canonical behavior and homepage metadata passed.");
