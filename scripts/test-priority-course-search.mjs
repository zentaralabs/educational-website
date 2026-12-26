import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), "utf8");
const dataModule = (source) => "data:text/javascript;base64," + Buffer.from(ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText).toString("base64");
const helperUrl = dataModule(read("../src/features/universities/priority-course-search.ts"));
const { getPriorityCourseSearchDetails, PRIORITY_COURSE_DEADLINE_NOTE } = await import(helperUrl);
const pageMetadataUrl = dataModule(read("../src/lib/page-metadata.ts").replace('import { SITE_NAME } from "@/lib/site-config";', 'const SITE_NAME = "Where To Apply";'));
const page = read("../src/app/(site)/universities/[slug]/programs/[programSlug]/page.tsx");
const start = page.indexOf("export async function generateMetadata(");
const end = page.indexOf("/** Keep the published URL", start);
assert.ok(start >= 0 && end > start);
const metadataModule = await import(dataModule(`
import { getPriorityCourseSearchDetails } from "${helperUrl}";
import { composeProgramTitle, pageMetadata } from "${pageMetadataUrl}";
let fixture = null;
let SITE_YEAR = 2026;
export function configure(value, year = 2026) { fixture = value; SITE_YEAR = year; }
const UUID_RE = /^[0-9a-f-]{36}$/i;
const loadProgram = async () => fixture;
const getArchivedProgramBySlug = async () => null;
const needsInternationalConfirmation = () => false;
const standaloneUnconfirmed = () => null;
const STANDALONE_UNCONFIRMED_LABEL = "Standalone international admission and fees not confirmed";
const isProgramIndexable = () => true;
${page.slice(start, end)}
`));

const cases = [
  {
    university: { slug: "monash-university", name: "Monash University", city: "Melbourne, VIC", country: { code: "AU" } },
    subject: { name: "Engineering" },
    id: "7cb167ea-00e4-4ca2-bfaf-f36b64370bc1", slug: "bachelor-of-engineering-honours",
    name: "Bachelor of Engineering (Honours)", cricos_code: "001722B", duration_years: 4,
    tuition_international: 63040, tuition_international_max: null, currency: "AUD",
    intake_dates: "February, July", source_url: "https://www.monash.edu/study/courses/find-a-course/engineering-e3001?international=true",
    last_verified_at: "2026-12-24", has_own_page: true,
    expected: "Monash Engineering (Honours), 2027: A$63,040 per 48 credit points. Check maths and science prerequisites, specialisations and intake availability.",
    expectedTitle: "Bachelor of Engineering (Honours), Monash University: 2027",
  },
  {
    university: { slug: "university-of-sydney", name: "University of Sydney", city: "Sydney, NSW", country: { code: "AU" } },
    subject: { name: "Biology & Life Sciences" },
    id: "6f57074a-7cad-4c66-b652-b643ff023b8c", slug: "bachelor-of-science",
    name: "Bachelor of Science", cricos_code: "000719E", duration_years: 3,
    tuition_international: 63600, tuition_international_max: null, currency: "AUD",
    intake_dates: "February, August", source_url: "https://www.sydney.edu.au/courses/courses/uc/bachelor-of-science.html",
    last_verified_at: "2026-12-24", has_own_page: true,
    expected: "Sydney Bachelor of Science, 2027: A$63,600 indicative first-year tuition. Compare science majors, mathematics preparation and February/August entry.",
    expectedTitle: "Bachelor of Science, University of Sydney: Fees & Entry 2027",
  },
];
for (const fixture of cases) {
  const { university, slug } = fixture;
  const params = Promise.resolve({ slug: university.slug, programSlug: slug });
  for (const year of [2026, 2027]) {
    const details = getPriorityCourseSearchDetails(university.slug, fixture, year);
    assert.equal(details.year, 2027);
    assert.equal(details.deadlineHref, `/universities/${university.slug}/deadlines`);
    assert.equal(details.deadlineLabel, `Read ${university.name} international application dates`);
    assert.equal(details.sourceUrl, fixture.source_url);
    assert.equal(details.description, fixture.expected);
    assert.ok(details.description.length <= 155);
    metadataModule.configure(fixture, year);
    const meta = await metadataModule.generateMetadata({ params });
    assert.equal(meta.openGraph.title, fixture.expectedTitle);
    assert.equal(meta.description, fixture.expected);
    assert.equal(meta.openGraph.description, fixture.expected);
    assert.equal(meta.twitter.description, fixture.expected);
    assert.equal(meta.alternates.canonical, `/universities/${university.slug}/programs/${slug}`);
    assert.deepEqual(meta.robots, { index: true, follow: true });
  }
  assert.equal(getPriorityCourseSearchDetails(university.slug, fixture, 2028), null);
  assert.equal(getPriorityCourseSearchDetails("another-university", fixture, 2026), null);
  for (const patch of [{ id: "different" }, { slug: "different" }, { name: "Different degree" },
    { tuition_international: fixture.tuition_international + 1000 }, { tuition_international_max: 70000 },
    { source_url: null }, { cricos_code: "different" }, { intake_dates: null },
    { has_own_page: false }, { last_verified_at: "2026-12-23" }]) {
    const changed = { ...fixture, ...patch };
    assert.equal(getPriorityCourseSearchDetails(university.slug, changed, 2026), null);
  }
  metadataModule.configure({...fixture, tuition_international: null});
  const fallback = await metadataModule.generateMetadata({ params });
  assert.ok(!fallback.description.includes("2027: A$"));
  assert.match(fallback.openGraph.title, /2026/);
  assert.match(PRIORITY_COURSE_DEADLINE_NOTE, /university-level dates.*not a guarantee.*exact intake and deadline/);
}
assert.match(page, /href=\{priorityCourseSearch\.deadlineHref\}\s+prefetch=\{false\}/);
assert.match(page, /\{priorityCourseSearch\.deadlineLabel\}/);
assert.match(page, /href=\{priorityCourseSearch\.sourceUrl\}/);
assert.match(page, /PRIORITY_COURSE_DEADLINE_NOTE/);
assert.match(page, /href=\{providerActionUrl\}/);
console.log("Passed source-checked 2027 metadata and application links (two exact course fixtures and safe fallbacks).");
