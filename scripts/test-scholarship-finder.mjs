import fs from "node:fs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
const require = createRequire(import.meta.url);
function compile(filename, customRequire = require) {
  const output = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  });
  const m = { exports: {} };
  new Function("require", "module", "exports", output.outputText)(customRequire, m, m.exports);
  return m.exports;
}
const scopes = compile("src/lib/scholarship-scopes.ts");
let states = [];
const { ScholarshipFinder, scholarshipMatches } = compile("src/components/site/ScholarshipFinder.tsx", (id) => {
  if (id === "next/link") return { default: ({ href, prefetch, children, ...props }) => React.createElement("a", { href, "data-prefetch": String(prefetch), ...props }, children) };
  if (id === "react") return { ...React, useState: (initial) => [states.length ? states.shift() : initial, () => {}], useMemo: (fn) => fn() };
  if (id === "@/lib/scholarship-scopes") return scopes;
  if (id === "@/components/site/icons") return { ArrowUpRightIcon: (props) => React.createElement("svg", props) };
  return require(id);
});
const rows = Array.from({length:45}, (_, i) => ({
  slug: "fixture-" + i, name: "Fixture award " + i, scope: i < 2 ? "national" : i < 40 ? "university-specific" : "external/foundation",
  amount: i % 2 ? "Illustrative value" : null,
  studyLevel: ["Any", "Research", "Undergraduate", null][i % 4],
  separateApplication: [true, false, null][i % 3],
  universities: ["Fixture University " + (i % 5), "Second institution"],
  deadline: i % 3 === 0 ? { label: "1 Jan 2025", passed: true } : i % 3 === 1 ? { label: "1 Jan 2030", passed: false } : null,
}));
const all = {query:"", level:"", scope:"", application:""};
assert.equal(rows.filter((r) => scholarshipMatches(r, all)).length,45);
assert.ok(scholarshipMatches(rows[0], {...all, query:"fixture   university 0"}));
assert.ok(!scholarshipMatches(rows[0], {...all, query:"award university 0"}));
assert.ok(scholarshipMatches(rows[0], {...all, query:"SECOND institution"}));
assert.ok(!scholarshipMatches(rows[0], {...all, level:"Research"}));
assert.ok(!scholarshipMatches(rows[3], {...all, level:"Any"}));
assert.ok(scholarshipMatches(rows[0], {...all, level:"Any", application:"separate", scope:"national"}));
assert.ok(!scholarshipMatches(rows[2], {...all, application:"automatic"}));
assert.ok(scholarshipMatches(rows[2], {...all, application:"unspecified"}));

function render(initialLevel="", state=[]) {
  states=[...state];
  return load(renderToStaticMarkup(React.createElement(ScholarshipFinder,{rows, initialLevel})));
}
const base = render();
const links = base("a[href^='/scholarships/']");
assert.equal(links.length,45);
assert.equal(links.filter("[data-prefetch='false']").length,45);
assert.equal(links.filter((_, e) => !base(e).closest("li").hasClass("hidden")).length,12);
assert.equal(base(".scholarship-over-limit").length,33);
assert.equal(base(".scholarship-group-over-limit").length,1);
assert.match(base("noscript").html(), /scholarship-over-limit\{display:list-item!important\}/);
assert.match(base.root().text(),/Last round closed 1 Jan 2025; check for the next/);
assert.match(base.root().text(),/Listed deadline: 1 Jan 2030/);
assert.match(base.root().text(),/Deadline not listed/);
assert.match(base.root().text(),/Any \(as listed\)/);
assert.match(base.root().text(),/Level not specified/);
assert.match(base.root().text(),/Application not specified/);
assert.match(base.root().text(),/Show 12 more scholarships/);
assert.match(base("[aria-live='polite']").text(),/45 of 45 scholarships/);

const narrowed = render("Research");
assert.equal(narrowed(".scholarship-over-limit").length,0);
assert.equal(narrowed("a[href^='/scholarships/']").filter((_, e) => !narrowed(e).closest("li").hasClass("hidden")).length,11);
assert.match(narrowed("[aria-live='polite']").text(),/11 of 45 scholarships/);
const expanded = render("", ["", "", "", "", 24]);
assert.equal(expanded("a[href^='/scholarships/']").filter((_, e) => !expanded(e).closest("li").hasClass("hidden")).length,24);
const noMatches = render("", ["missing", "", "", "", 12]);
assert.match(noMatches.root().text(), /No scholarships match/);
assert.equal(noMatches("a[href^='/scholarships/']").filter((_, e) => !noMatches(e).closest("li").hasClass("hidden")).length,0);
const page = fs.readFileSync("src/app/(site)/scholarships/page.tsx","utf8");
assert.equal((page.match(/await listPublishedScholarships\(/g)||[]).length,1);
assert.doesNotMatch(page,/listScholarshipStudyLevels/);
assert.match(page,/itemListJsonLd/);
assert.match(page,/listPageCanonical/);
console.log("Synthetic scholarship finder: 45 server-visible anchors, exact filters, reveal, no-JS fallback, null handling, source deadlines and metadata guards passed.");
