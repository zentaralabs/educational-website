import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import vm from "node:vm";

function load(file) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, { exports, require: (specifier) => {
    if (specifier === "@/lib/student-visa-charges") return load("src/lib/student-visa-charges.ts");
    throw new Error(`Unexpected dependency ${specifier}`);
  } });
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

const { INTAKE_HUBS } = load("src/lib/intakes.ts");
for (const hub of INTAKE_HUBS) {
  const healthCover = hub.timeline.findIndex(x => /arrange OSHC/.test(x.step));
  const lodge = hub.timeline.findIndex(x => /Lodge your student visa/.test(x.step));
  assert.ok(healthCover >= 0 && healthCover < lodge);
  assert.match(hub.timeline[healthCover].detail, /proposed visa period/);
  assert.match(hub.timeline[lodge].detail, /OSHC evidence/);
  assert.doesNotMatch(hub.timeline.slice(lodge + 1).map(x => x.detail).join(" "), /Buy Overseas Student Health Cover/);
  assert.match(hub.faq.find(x => x.q.startsWith("When should I lodge")).a, /OSHC evidence/);
  assert.ok(hub.publishedAt < hub.lastVerified);
  assert.doesNotMatch(JSON.stringify(hub), /every Australian university|32\.5 percent|weeks or months/);
  assert.ok(hub.sources.includes("https://immi.homeaffairs.gov.au/visas/web-evidentiary-tool"));
}
const july = INTAKE_HUBS.find(x => x.slug === "july-2027-intake");
assert.match(july.startWindow, /August/);
assert.match(july.intro.join(" "), /15 May 2027.*29 May 2027.*2 August/);
assert.match(readFileSync("src/app/(site)/deadlines/[intake]/page.tsx", "utf8"), /datePublished: `\$\{hub.publishedAt\}/);
console.log("Both intake guides retain accurate deadlines, visa sequence and publication dates.");
