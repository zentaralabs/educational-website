import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import vm from "node:vm";

function load(file) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, { exports });
  return exports;
}
const { APPLY_GUIDES } = load("src/lib/apply-guides.ts");
const { ORIGIN_COUNTRIES } = load("src/lib/origin-countries.ts");
const { SUBJECT_CONTENT } = load("src/lib/subjects.ts");
const nepal = APPLY_GUIDES.nepal;
const india = APPLY_GUIDES.india;
assert.ok(nepal.steps.findIndex(x => x.title.includes("No Objection")) < nepal.steps.findIndex(x => x.title.includes("tuition deposit")));
assert.match(nepal.intro.join(" "), /not a general subclass 500 visa requirement/);
assert.match(nepal.faq.find(x => x.q.includes("No Objection")).a, /not a general Australian student visa requirement/);
assert.match(ORIGIN_COUNTRIES.nepal.faq.find(x => x.q.includes("No Objection")).a, /not as a general Australian student visa requirement/);
assert.match(nepal.timeline[2].task, /NOC before remitting tuition/);
for (const guide of [nepal, india]) {
  assert.match(guide.steps.find(x => x.title.includes("subclass 500")).body.join(" "), /OSHC before lodgement/);
  assert.ok(guide.sources.includes("https://immi.homeaffairs.gov.au/visas/web-evidentiary-tool"));
}
assert.match(india.steps.find(x => x.title.includes("LRS")).body.join(" "), /2026-27.*2 percent.*10 lakh/);
assert.match(india.faq.find(x => x.q.includes("tax collected")).a, /2026-27.*2 percent.*10 lakh/);
assert.doesNotMatch(JSON.stringify(india), /5 percent on the amount above 10 lakh/);
const it = SUBJECT_CONTENT["information-technology"];
assert.match(it.faq.find(x => x.q.includes("Professional Year")).a, /1 July 2027/);
assert.match(it.faq.find(x => x.q.includes("city")).a, /only if/);
assert.match(SUBJECT_CONTENT.psychology.requirements.join(" "), /Australian Psychological Society/);
assert.match(SUBJECT_CONTENT.psychology.faq[0].a, /National Psychology Exam/);
console.log("Country application sequence, cross-page NOC, TCS, OSHC and subject pathways are consistent.");
