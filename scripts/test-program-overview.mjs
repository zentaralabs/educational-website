import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

// Exercise the actual TSX components without a network or database connection.
const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const cache = new Map();
function load(relative) {
  const file = [relative, relative + ".ts", relative + ".tsx"]
    .map((entry) => path.resolve(root, entry))
    .find((entry) => fs.existsSync(entry) && fs.statSync(entry).isFile());
  assert.ok(file, relative);
  if (cache.has(file)) return cache.get(file).exports;
  const moduleBox = { exports: {} };
  cache.set(file, moduleBox);
  const output = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX,
    },
  }).outputText;
  const aliasRequire = (name) =>
    name.startsWith("@/") ? load("src/" + name.slice(2)) : require(name);
  new Function("require", "module", "exports", output)(aliasRequire, moduleBox, moduleBox.exports);
  return moduleBox.exports;
}

const { buildCourseOverview, readingParagraphs, readingUnits } = load("src/features/universities/course-overview");
const { ProgramOverview } = load("src/features/universities/ProgramOverview");
const { ProgramAdmissionsBlock } = load("src/components/site/ProgramAdmissionsBlock");
const description = "Looking for a master's in artificial intelligence at UNSW Sydney? The on-campus technical pathway is the Master of Information Technology (program 8543, CRICOS 061294J) with an Artificial Intelligence specialisation, COMPLS. You receive a Master of Information Technology award rather than a separate Master of Artificial Intelligence. The standard degree is 96 units of credit over two years at Kensington. UNSW Online's separate Master of AI Leadership and Strategy is designed for strategic management and governance; that online qualification is not the same on-campus technical program.\n\nChoose the AI specialisation if you want to develop machine learning, computer vision or intelligent software alongside broader computing foundations. The 2027 handbook includes subjects such as Machine Learning (COMP9417), Neural Networks and Deep Learning (COMP9444) and Computer Vision (COMP9517). Course selection depends on prerequisites, availability and your individual program rules. If you want to change careers from a non-computing degree, the Graduate Certificate pathway gives you a structured foundation before progressing to the master's. Mathematics is strongly recommended.\n\n2027 fees: UNSW publishes indicative first-year international tuition of A$65,500 and an indicative A$136,500 to complete the degree, which includes estimated study-related costs and fee growth. Neither is a fixed quote. A 20% International Student Award on the first-year tuition, if granted, would reduce that illustrative amount to A$52,400. Nepal is an eligible citizenship for the award; submit a statement of up to 500 words and confirm eligibility, including whether the packaged pathway is covered, before budgeting around it.\n\n2027 offshore application dates: the general Term 1 deadline has passed (15 November 2026); for Term 2 the published deadline is 25 February 2027, and for Term 3 it is 10 June 2027. Confirm course availability in those intakes, because places can fill. The university is transitioning to a new academic calendar in 2028, so check the study plan and completion date in your offer.\n\nApplying from Nepal: the usual online application fee is A$150. If your conditional offer requires a Genuine Student assessment, UNSW requires applicants who are Nepali citizens residing in Nepal to complete its financial declaration and assessment with an authorised UNSW agent or regional manager, including direct applicants. This admissions check is separate from Home Affairs' Student visa requirements.\n\nThe university lists professional-level Australian Computer Society accreditation. A particular AI specialisation does not guarantee a job or a migration skills assessment. Verify the requirements for your target occupation and any credit or shortened study duration before making a migration plan.\n\nOfficial UNSW degree, 2027 handbook, admissions calendar, English scores and scholarship guidance reviewed 24 December 2026.";
const normalized = (s) => s.replace(/\s+/g, " ").trim();
const overview = buildCourseOverview(description);
assert.equal(overview.compact, false);
assert.match(overview.lead, /Artificial Intelligence specialisation/);
assert.match(overview.lead, /rather than a separate Master of Artificial Intelligence/);
assert.ok(overview.lead.split(/\s+/).length <= 66);
assert.equal(overview.details.length, 6);
assert.deepEqual(overview.details.map((detail) => detail.title), [
  "More about this degree", "Study options and specialisations", "2027 fees",
  "2027 offshore application dates", "Applying from Nepal", "Accreditation and career considerations",
]);
assert.match(overview.sourceNote, /reviewed 24 December 2026/);
assert.match(overview.details[2].text, /Neither is a fixed quote/);
assert.match(overview.details[2].text, /if granted/);
assert.match(overview.details[3].text, /Confirm course availability/);
assert.match(overview.details[4].text, /If your conditional offer requires/);
const rebuilt = [
  overview.lead,
  ...overview.details.map(({title,text}) => ["2027 fees", "2027 offshore application dates", "Applying from Nepal"].includes(title) ? title + ": " + text : text),
  overview.sourceNote,
].join(" ");
assert.equal(normalized(rebuilt), normalized(description), "All words, conditions and figures retained");
assert.equal(normalized(readingParagraphs(description).join(" ")), normalized(description), "Reading units preserve full wording");
const html = renderToStaticMarkup(React.createElement(ProgramOverview,{description}));
assert.equal((html.match(/<details/g) || []).length, 6);
assert.match(html,/2027 offshore application dates/);
assert.match(html,/A\$65,500/);
assert.match(html,/A\$136,500/);
assert.match(html,/if granted/);
assert.match(html,/A\$52,400/);
assert.match(html,/Genuine Student/);
assert.match(html,/Neither is a fixed quote/);
assert.match(html,/Confirm course availability/);
assert.match(html,/reviewed 24 December 2026/);
assert.doesNotMatch(html,/<script|<details[^>]*open=/);
const short = "A particular course has a three-year structure. Check the provider for the details.";
assert.equal(buildCourseOverview(short).compact,true);
const shortHtml = renderToStaticMarkup(React.createElement(ProgramOverview,{description:short}));
assert.match(shortHtml,/Check the provider for the details/);
assert.doesNotMatch(shortHtml,/<details/);
const long = Array(12).fill("This is a long course note with a condition that applies only in certain circumstances.").join(" ");
const single = buildCourseOverview(long);
assert.equal(normalized([single.lead,...single.details.map(d=>d.text)].join(" ")),normalized(long));
const multiline = "Item one\nItem two\nItem three";
assert.equal(readingParagraphs(multiline)[0],multiline);
const admission = renderToStaticMarkup(React.createElement(ProgramAdmissionsBlock,{admissionRequirements:long,englishRequirements:"IELTS 7.0; conditional requirements apply."}));
assert.match(admission,/Entry requirements/);
assert.match(admission,/Course English requirements/);
assert.match(admission,/conditional requirements apply/);
assert.ok((admission.match(/<li/g)||[]).length > 2);
const page = fs.readFileSync(path.join(root,"src/app/(site)/universities/[slug]/programs/[programSlug]/page.tsx"), "utf8");
assert.match(page, /<ProgramOverview description=\{program.description!\}/);
assert.match(page, /We have not published a full guide to this program yet/);
console.log("Long and short course overview SSR, exact content retention, conditional facts, accessibility disclosure and admissions formatting passed.");

const labelled = readingUnits("- Tuition: A$65,500 (indicative).\n- Scholarship: 20%, if granted.\n- Confirm eligibility before budgeting.");
assert.equal(labelled[0].kind,"list");
assert.deepEqual(labelled[0].items[0],{label:"Tuition",text:"A$65,500 (indicative)."});
assert.deepEqual(labelled[0].items[1],{label:"Scholarship",text:"20%, if granted."});
const plain = readingUnits("First-year price is indicative. Neither is a fixed quote. Confirm with the provider.",true);
assert.equal(plain[0].items.length,3);
assert.match(html,/<ul[^>]*role="list"/);
assert.match(html,/<li[^>]*odd:bg-\[#e7f4ea\] even:bg-\[#f7faf7\]/);
assert.match(html,/<span aria-hidden="true"[^>]*bg-status-open\/70/);
const bullets = renderToStaticMarkup(React.createElement(ProgramAdmissionsBlock,{
  admissionRequirements:"- Term 2: 25 February 2027.\n- Term 3: 10 June 2027.\n- Check availability before applying."
}));
assert.match(bullets,/<strong[^>]*>Term 2:<\/strong><span[^>]*>25 February 2027/);
assert.match(bullets,/<strong[^>]*>Term 3:<\/strong><span[^>]*>10 June 2027/);
assert.match(bullets,/Check availability before applying/);
const literal = renderToStaticMarkup(React.createElement(ProgramAdmissionsBlock,{admissionRequirements:"- Safety: <script>not executable</script>"}));
assert.doesNotMatch(literal,/<script>/);
assert.match(literal,/&lt;script&gt;/);
console.log("Editorial bullet labels and native lists render; legacy sentences and conditions remain intact.");
const editorial = `The course is delivered over two years and students should check their individual study plan before applying. The information below describes published estimates and general application dates.

2027 fees and scholarships:
- First-year international tuition: A$65,500 indicative.
- Total degree estimate: A$136,500 indicative. Neither figure is a fixed quote.
- International Student Award: A 20% award, if granted, would reduce the illustrative first-year amount to A$52,400.
- Scholarship application: Confirm eligibility and course coverage before budgeting.

2027 offshore application dates:
- Term 1: 15 November 2026 (general deadline has passed).
- Term 2: 25 February 2027 (published general deadline).
- Term 3: 10 June 2027 (published general deadline).
- Check availability: Places can fill; confirm this course is available.

International application requirements:
- Country-specific checks: Follow the instructions in your conditional offer.
- Student visa: University admissions assessments are separate from visa requirements.

Official sources reviewed 24 December 2026.`;
const editorialHtml = renderToStaticMarkup(React.createElement(ProgramOverview, { description: editorial }));
assert.match(editorialHtml, /International application requirements/);
assert.match(editorialHtml, /<strong[^>]*>First-year international tuition:<\/strong><span[^>]*>A\$65,500 indicative/);
assert.match(editorialHtml, /<strong[^>]*>Term 2:<\/strong><span[^>]*>25 February 2027/);
assert.match(editorialHtml, /Neither figure is a fixed quote/);
assert.match(editorialHtml, /if granted/);
assert.match(editorialHtml, /Check availability/);
assert.match(editorialHtml, /Official sources reviewed 24 December 2026/);
console.log("Structured course overview renders labelled fee, date and international requirement lists.");

assert.match(editorialHtml, /md:grid-cols-\[minmax\(0,1fr\)_minmax\(0,2\.6fr\)\]/);
console.log("Alternating subtle theme rows retain list semantics and content.");

const pluralApplicationHeading = buildCourseOverview("This is a course overview. ".repeat(28) + "\n\n2027 applications: Apply before the provider deadline.");
assert.ok(pluralApplicationHeading.details.some((section) => section.title === "2027 applications"));
