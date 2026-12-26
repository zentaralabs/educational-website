import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
const read = (path) => fs.readFileSync(new URL(path, import.meta.url), "utf8");
const dataModule = (s) => "data:text/javascript;base64," + Buffer.from(ts.transpileModule(s, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText).toString("base64");
const helperUrl = dataModule(read("../src/features/universities/targeted-application-guidance.ts"));
const h = await import(helperUrl);
assert.equal(h.isUwa2027DeadlinePage("university-of-western-australia", 2027), true);
assert.equal(h.isUwa2027DeadlinePage("another-university", 2027), false);
assert.equal(h.isUwa2027DeadlinePage("university-of-western-australia", 2028), false);
assert.deepEqual(h.UWA_DEADLINE_COHORTS.map((c) => c.semester1), ["2026-12-21", "2027-01-11", "2027-02-19"]);
assert.deepEqual(h.UWA_DEADLINE_COHORTS.map((c) => c.semester2), ["2027-05-17", "2027-06-07", "2027-07-16"]);
for (const date of ["17 May 2027", "7 June 2027", "16 July 2027"]) {
  assert.ok(h.UWA_2027_FAQ[0].a.includes(date));
  assert.ok(h.UWA_2027_ITEM_LIST.some((item) => item.name.includes(date)));
}
assert.equal(h.UWA_2027_ITEM_LIST.length, 6);
assert.match(h.UWA_2027_FAQ[0].a, /Nepal, India.*specified list.*all other countries.*Domestic and onshore/);
assert.match(h.UWA_DEADLINE_CAUTION, /official country list.*specific course/);
assert.ok(h.UWA_DEADLINE_DESCRIPTION.length <= 155);

const datePage = read("../src/app/(site)/universities/[slug]/deadlines/page.tsx");
assert.match(datePage, /isUwa2027DeadlinePage\(slug, INTAKE_YEAR\)/);
assert.match(datePage, /isUwa2027DeadlinePage\(slug, INTAKE_YEAR\)\s*\? UWA_DEADLINE_DESCRIPTION/);
assert.match(datePage, /isUwa \? \[\.\.\.UWA_2027_FAQ/);
assert.match(datePage, /faqJsonLd\(faq\)/);
assert.match(datePage, /items=\{faq\}/);
assert.match(datePage, /isUwa\s*\? UWA_2027_ITEM_LIST/);
assert.match(datePage, /UWA_DEADLINE_COHORTS\.map\(/);
assert.match(datePage, /href=\{UWA_DEADLINE_SOURCE\}/);
assert.match(datePage, /\{!isUwa && guidance\.length/);
assert.match(datePage, /path: `\/universities\/\$\{slug\}\/deadlines`/);

const faq = read("../src/lib/faq.ts")
  .replace('import { GO8_SLUGS, isRegionalCity } from "@/lib/australia";', "const GO8_SLUGS = new Set(); const isRegionalCity = () => false;")
  .replace('import { formatCurrency } from "@/lib/format";', 'const formatCurrency = (n) => String(n);')
  .replace('import { SYDNEY_DEADLINE_SLUG, SYDNEY_FEE_ANSWER } from "@/features/universities/sydney-deadlines";', 'const SYDNEY_DEADLINE_SLUG = "university-of-sydney"; const SYDNEY_FEE_ANSWER = "Sydney fee";')
  .replace('"@/features/universities/targeted-application-guidance"', JSON.stringify(helperUrl));
const { universityFaq, faqJsonLd } = await import(dataModule(faq));
const input = { name: "Melbourne Polytechnic", slug: h.MELBOURNE_POLYTECHNIC_APPLICATION.slug, city: null, application_fee: 0, ielts_overall: null, pte_overall: null, apply_url: h.MELBOURNE_POLYTECHNIC_APPLICATION.sourceUrl, website_url: null, intakeTypes: [], budgetLow: null, budgetHigh: null, minTuition: null, livingCost: 0 };
const specific = universityFaq(input).find((f) => f.q.startsWith("How do I apply"));
assert.equal(specific.a, h.MELBOURNE_POLYTECHNIC_APPLICATION_FAQ);
assert.match(specific.a, /outside Australia must apply through an authorised.*currently in Australia may apply directly/);
assert.equal(faqJsonLd([specific]).mainEntity[0].acceptedAnswer.text, specific.a);
const other = universityFaq({ ...input, slug: "other-university", name: "Other University" }).find((f) => f.q.startsWith("How do I apply"));
assert.match(other.a, /apply online through the university's admissions portal or through an authorised agent/);
assert.ok(!other.a.includes("Melbourne Polytechnic"));
const profile = read("../src/app/(site)/universities/[slug]/page.tsx");
assert.match(profile, /slug === MELBOURNE_POLYTECHNIC_APPLICATION\.slug/);
assert.match(profile, /MELBOURNE_POLYTECHNIC_APPLICATION\.description/);
assert.match(profile, /MELBOURNE_POLYTECHNIC_APPLICATION\.offshore/);
assert.match(profile, /MELBOURNE_POLYTECHNIC_APPLICATION\.onshore/);
assert.match(profile, /href=\{MELBOURNE_POLYTECHNIC_APPLICATION\.agentUrl\}/);
assert.match(profile, /href=\{MELBOURNE_POLYTECHNIC_APPLICATION\.sourceUrl\}/);
assert.match(profile, /<HowToApply\b/);
assert.match(profile, /faqJsonLd\(faqItems\)/);
assert.match(profile, /items=\{faqItems\}/);

assert.equal(h.JULY_2027_COURSE_EXAMPLES.length, 2);
assert.deepEqual(h.JULY_2027_COURSE_EXAMPLES.map((x) => x.href), [
  "/universities/monash-university/programs/bachelor-of-engineering-honours",
  "/universities/university-of-sydney/programs/bachelor-of-science",
]);
assert.match(h.JULY_2027_COURSE_EXAMPLES[0].note, /Biomedical engineering is not available for July/);
assert.match(h.JULY_2027_COURSE_EXAMPLES[1].note, /August, not July/);
const intake = read("../src/app/(site)/deadlines/[intake]/page.tsx");
assert.match(intake, /hub\.slug === "july-2027-intake"/);
assert.match(intake, /JULY_2027_COURSE_EXAMPLES\.map\(/);
assert.match(intake, /href=\{example\.href\}\s+prefetch=\{false\}/);
assert.match(intake, /href=\{example\.sourceUrl\}/);
console.log("Passed UWA cohort dates and schema alignment, provider-specific Melbourne Polytechnic FAQ, and July 2027 course links.");
