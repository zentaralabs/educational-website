import fs from "node:fs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const require = createRequire(import.meta.url);
const filename = "src/components/site/ProgramsList.tsx";
const changed = fs.readFileSync(filename, "utf8");

// Exercise the actual component's render with a fake link and controlled view-state.
// No network, browser, production database or Next server is used.
function compile(source, customRequire){const out=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}});const m={exports:{}};new Function('require','module','exports',out.outputText)(customRequire,m,m.exports);return m.exports}
const format=compile(fs.readFileSync('src/lib/format.ts','utf8'),require), registration=compile(fs.readFileSync('src/lib/course-registration.ts','utf8'),require);
let states=[];
const comp=compile(changed,id=>id==='next/link'?{default:({href,children,...p})=>React.createElement('a',{href,...p},children)}:id==='react'?{...React,useState:(initial)=>[states.length?states.shift():initial,()=>{}]}:id==='@/lib/format'?format:id==='@/lib/course-registration'?registration:require(id));
const base={id:'ordinary',slug:'ordinary',name:'Bachelor of Science (Honours) in International Environmental Studies',duration_years:3,tuition_international:25000,tuition_international_max:29000,currency:'AUD',source_url:'https://example.invalid/ordinary',cricos_code:'123456A',has_own_page:true,blurb:null,degree_level:{name:'Bachelor'},subject:{slug:'science',name:'Science'}};

const variant = (slug, props = {}) => ({
  ...base, id: slug, slug, source_url: `https://example.invalid/${slug}`, ...props,
});
const rows = [
  base,
  variant("unconfirmed", { id: "22d4c0ec-3d11-4783-bfd1-26dc30b79279" }),
  variant("short-course", { duration_years: .5 }),
  variant("missing-source", { source_url: null }),
  variant("zero-fee", { tuition_international: 0 }),
  variant("unknown-currency", { currency: null }),
  variant("invalid-range", { tuition_international_max: -1 }),
  variant("sibling-source", { source_url: "https://example.invalid/some-other-course" }),
  variant("unknown-duration", { duration_years: null }),
  variant("single-fee", { tuition_international_max: null }),
  variant("catalogue", { has_own_page: false }),
  ...Array.from({ length: 5 }, (_, i) => variant("extra-" + i, { name: "Extra " + i })),
];
function render(state=[]){states=[...state];return renderToStaticMarkup(React.createElement(comp.ProgramsList,{programs:rows,universitySlug:'fixture',countryCode:'AU',providerWebsite:'https://example.invalid'}))}
function card(html,slug){const start=html.indexOf('href="/universities/fixture/programs/'+slug+'"');assert.ok(start>=0,slug);return html.slice(start,html.indexOf('</a>',start))}

let h = render();
assert.match(card(h, "ordinary"), /Listed international tuition.*25,000.*29,000.*year.*confirm with provider/);
assert.match(card(h, "ordinary"), /3 years/);
assert.match(card(h, "ordinary"), /break-words text-ink/);
assert.match(card(h, "single-fee"), /Listed international tuition.*25,000.*year.*confirm with provider/);
for (const slug of ["short-course", "missing-source", "zero-fee", "unknown-currency", "invalid-range", "sibling-source", "unknown-duration", "unconfirmed"]) {
  assert.doesNotMatch(card(h, slug), /Listed international tuition|25,000/);
}
assert.match(card(h, "short-course"), /6 months/);
assert.doesNotMatch(card(h, "unconfirmed"), /3 years/);
assert.match(card(h, "unconfirmed"), /Standalone international admission and fees not confirmed/);
assert.match(h, /Search courses by name, level or subject/);
assert.match(h, /16 of 16 courses/);
assert.match(h, /Catalogue entry/);
assert.match(card(h, "extra-4"), /hidden=""/);
h = render(["Extra 4", 1]);
assert.match(h, /1 of 16 courses/);
assert.doesNotMatch(card(h, "extra-4"), /hidden=""/);
assert.match(card(h, "ordinary"), /hidden=""/);
h = render(["", 2]);
assert.match(card(h, "ordinary"), /hidden=""/);
assert.doesNotMatch(card(h, "extra-4"), /hidden=""/);
console.log("Standalone course-list rendering, source and fee guards, accessible result count, links, search and pagination passed.");
