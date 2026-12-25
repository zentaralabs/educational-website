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
const { ProgramSidebar } = load("src/components/site/ProgramSidebar");
const { ProgramAdmissionsBlock } = load("src/components/site/ProgramAdmissionsBlock");
const { StudentTypeProvider } = load("src/lib/student-type");
const empty = {
  durationYears: 3, tuitionDomestic: null, tuitionDomesticIsCsp: null,
  tuitionInternational: 40775, applicationFee: 0, currency: "AUD",
  ieltsOverall: null, ieltsListening: null, ieltsReading: null,
  ieltsWriting: null, ieltsSpeaking: null, pteOverall: null,
  pteListening: null, pteReading: null, pteWriting: null, pteSpeaking: null,
};
const sidebar = (props) => renderToStaticMarkup(React.createElement(
  StudentTypeProvider, null, React.createElement(ProgramSidebar, { ...empty, ...props }),
));
const { formatTuitionRange, tuitionFitsBudget } = load("src/lib/format");
assert.match(formatTuitionRange(55556, 65344, "AUD"), /55,556.*65,344/);
assert.match(formatTuitionRange(55556, null, "AUD"), /55,556/);
assert.equal(formatTuitionRange(null, 65344, "AUD"), null);
assert.equal(tuitionFitsBudget(55556, 65344, 60000), false);
assert.equal(tuitionFitsBudget(55556, 65344, 65344), true);
assert.equal(tuitionFitsBudget(55556, null, 60000), true);
assert.equal(tuitionFitsBudget(null, null, 60000), false);
const ranged = sidebar({tuitionInternational: 55556, tuitionInternationalMax: 65344});
assert.match(ranged, /55,556.*65,344/);
assert.match(ranged, /Indicative annual tuition range/);
assert.match(ranged, /Actual fees depend on subject choices/);
const shortWithoutAnnual = sidebar({
  durationYears: 0.7, tuitionInternational: 41900, tuitionInternationalFromUniversity: true,
});
assert.match(shortWithoutAnnual, /Check the program details for whole-course fees/);
assert.doesNotMatch(shortWithoutAnnual, /41,900|University fee guide/);
const standardWithGuide = sidebar({
  durationYears: 3, tuitionInternational: 41900, tuitionInternationalFromUniversity: true,
});
assert.match(standardWithGuide, /41,900/);
assert.match(standardWithGuide, /University fee guide/);
const unconfirmed = sidebar({tuitionInternational: 41900, tuitionInternationalFromUniversity: true, internationalEntryUnverified:true});
assert.match(unconfirmed, /International entry not confirmed/);
assert.match(unconfirmed, /International intake not confirmed/);
assert.doesNotMatch(unconfirmed, /41,900|University fee guide/);
const {recognizableCricosCode, needsInternationalConfirmation} = load("src/lib/course-registration");
assert.equal(recognizableCricosCode(" 117776b "), "117776B");
assert.equal(recognizableCricosCode("CRS1201415"), null);
assert.equal(recognizableCricosCode("SIT50422"), null);
assert.equal(needsInternationalConfirmation("AU", null, null), true);
assert.equal(needsInternationalConfirmation("AU", null, "CRS1201415"), true);
assert.equal(needsInternationalConfirmation("AU", 23600, "CRS1201415"), false);
assert.equal(needsInternationalConfirmation("AU", null, "117776B"), false);
assert.equal(needsInternationalConfirmation("NZ", null, null), false);
const absent = sidebar({ hasCourseEnglishNote: false });
assert.match(absent, /Course-specific numeric scores are not listed/);
assert.doesNotMatch(absent, /IELTS \(university guide\)|PTE \(university guide\)|href="#admissions"/);
assert.match(absent, /40,775/);
const prose = sidebar({ hasCourseEnglishNote: true });
assert.match(prose, /href="#admissions"/);
const partial = sidebar({ ieltsOverall: 7, ieltsListening: 7, ieltsWriting: 6.5,
  hasCourseEnglishNote: true });
assert.match(partial, /7 overall \(L7 W6\.5\)/);
assert.match(partial, /score for the other test is not listed/);
assert.doesNotMatch(partial, /R6|PTE \(university guide\)/);
const both = sidebar({ ieltsOverall: 7, pteOverall: 65, hasCourseEnglishNote: true });
assert.match(both, /65 overall/);
assert.match(both, /href="#admissions"/);
assert.doesNotMatch(both, /other test is not listed/);
const note = renderToStaticMarkup(React.createElement(ProgramAdmissionsBlock, {
  admissionRequirements: null, englishRequirements: "Course PTE threshold changed; confirm intake.",
}));
assert.match(note, /Course PTE threshold changed; confirm intake/);
assert.match(note, /Course English requirements/);
assert.equal(renderToStaticMarkup(React.createElement(ProgramAdmissionsBlock, {
  admissionRequirements: "  ", englishRequirements: null,
})), "");

// Route wiring: use only the course fields and retain the prose section.
const page = fs.readFileSync(path.join(root, "src/app/(site)/universities/[slug]/programs/[programSlug]/page.tsx"), "utf8");
for (const exam of ["ielts", "pte"]) {
  for (const skill of ["overall", "listening", "reading", "writing", "speaking"]) {
    assert.ok(page.includes(`{${"program." + exam + "_" + skill}}`));
  }
}
assert.doesNotMatch(page, /university\.(ielts|pte)_|hasStructuredEnglishScore/);
assert.match(page, /program\.admission_requirements\?\.trim\(\) \|\| hasCourseEnglishNote/);
console.log("Course score display, missing values, admissions notes and route wiring passed.");
