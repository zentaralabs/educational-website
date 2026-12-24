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


const { CourseCareerPathways } = load("src/features/universities/CourseCareerPathways");
const occupation = {
  slug: "software-engineer-261313", name: "Software Engineer", anzsco_code: "261313",
  summary: "Summary fallback.", assessing_authority: "Australian Computer Society (ACS)",
  visa_pathway_note: "Listed on MLTSSL and CSOL. Confirm the current visa criteria. A listed degree does not guarantee a visa.",
  mltssl: true, stsol: false, rol: false, csol: true,
};
const note = "Course-specific note. Confirm registration requirements. Never assume eligibility.";
const entry = {occupation,relevance:"related",pathway_note:note};
const html = renderToStaticMarkup(React.createElement(CourseCareerPathways,{occupations:[entry]}));
assert.match(html, /How to explore a pathway/);
assert.match(html, /Explore a career/);
assert.match(html, /Check professional requirements/);
assert.match(html, /Check visa criteria/);
assert.match(html, /Related occupations/);
assert.match(html, /ANZSCO 261313/);
assert.match(html, /Assessing authority:/);
assert.match(html, /Australian Computer Society/);
assert.match(html, /MLTSSL/);
assert.match(html, /CSOL/);
assert.doesNotMatch(html, />STSOL<|>ROL</);
assert.match(html, /<details/);
assert.doesNotMatch(html, /<details[^>]*open=/);
assert.match(html, /Course-specific note/);
assert.match(html, /Confirm registration requirements/);
assert.match(html, /Never assume eligibility/);
assert.match(html, /href="\/occupations\/software-engineer-261313"/);
assert.doesNotMatch(html, /after:absolute after:inset-0/);
assert.doesNotMatch(html, /Summary fallback/);
assert.match(html, /not confirmed professional or migration eligibility/);
const fallback = renderToStaticMarkup(React.createElement(CourseCareerPathways,{occupations:[{...entry,pathway_note:null}]}));
assert.match(fallback, /A listed degree does not guarantee a visa/);
const summary = renderToStaticMarkup(React.createElement(CourseCareerPathways,{occupations:[{...entry,pathway_note:null,occupation:{...occupation,visa_pathway_note:null}}]}));
assert.match(summary, /Summary fallback/);
assert.equal(renderToStaticMarkup(React.createElement(CourseCareerPathways,{occupations:[]})), "");
assert.equal(renderToStaticMarkup(React.createElement(CourseCareerPathways,{occupations:[{...entry,occupation:null}]})), "");
const page = fs.readFileSync(path.join(root,"src/app/(site)/universities/[slug]/programs/[programSlug]/page.tsx"),"utf8");
assert.match(page, /<CourseCareerPathways occupations=\{occupations\}/);
assert.match(page, /filterOccupationsForProgram\(/);
assert.match(page, /occupations.length === 0 && subjectOccupations.length > 0/);
console.log("Pathway guide, compact roles, list facts, native disclosures, note preservation and existing evidence guard passed.");
