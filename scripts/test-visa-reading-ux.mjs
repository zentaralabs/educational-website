import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { load as parse } from "cheerio";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const cache = new Map();
function load(relative) {
  const file = [relative, relative + ".ts", relative + ".tsx"]
    .map((entry) => path.resolve(root, entry))
    .find((entry) => fs.existsSync(entry) && fs.statSync(entry).isFile());
  assert.ok(file, relative);
  if (cache.has(file)) return cache.get(file).exports;
  const box = { exports: {} };
  cache.set(file, box);
  const output = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: {
      target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
      jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
    },
  }).outputText;
  const aliasRequire = (name) => name.endsWith(".module.css")
    ? { scanLists: "scanLists", readingPace: "readingPace" }
    : name.startsWith("@/") ? load("src/" + name.slice(2)) : require(name);
  new Function("require", "module", "exports", output)(aliasRequire, box, box.exports);
  return box.exports;
}

const { GuideContent } = load("src/components/site/GuideContent");
const { EligibilityChecklist } = load("src/components/site/visa-blocks");
const fixture = [
  "Check the conditions for your circumstances.",
  "- **Condition 8105:** check work restrictions and any exception.",
  "- **Condition 8501:** maintain cover. See [official guidance](https://example.org/conditions).",
  "  - Keep this nested explanation.",
  "",
  "This caveat applies to both rules.",
  "",
  "## Application steps",
  "1. First, check the current rules.",
  "2. Then apply.",
  "",
  "- [ ] Actual Markdown task",
].join("\n");
// Ensure explicit Markdown content survives exactly, including existing links,
// bold labels, nested lists, ordered steps, tasks and post-list caveats.
const render = (component, props) => parse(renderToStaticMarkup(React.createElement(component, props)));
const before = render(GuideContent,{content:fixture,variant:"steps"});
const after = render(GuideContent,{content:fixture,variant:"steps",scanLists:true});
const clean = (s) => s.replace(/\s+/g," ").trim();
assert.equal(clean(after("body").text()),clean(before("body").text()));
assert.equal(after("ul[role=list]").length,3);
assert.equal(after("ol[role=list] > li").length,2);
assert.equal(after(".scanLists > ul:not(.contains-task-list) > li").length,2);
assert.equal(after("li ul > li").length,1);
assert.equal(after(".contains-task-list input[type=checkbox]").length,1);
assert.equal(after("li strong").first().text(),"Condition 8105:");
assert.equal(after("a").attr("href"),"https://example.org/conditions");
assert.equal(after("h2").attr("id"),"application-steps");
assert.equal(before(".scanLists").length,0);
const eligibility = render(EligibilityChecklist,{content:fixture,heading:"Who it's for"});
assert.match(eligibility("body").text(),/This caveat applies to both rules\./);
assert.equal(eligibility("a").attr("href"),"https://example.org/conditions");
assert.equal(eligibility("ul[role=list]").length,3);
assert.equal(eligibility("h2").first().text(),"Who it's for");
assert.equal(render(EligibilityChecklist,{content:"A paragraph with no list."})("ul").length,0);
assert.equal(after("script,button").length,0);
const page=fs.readFileSync(path.join(root,"src/app/(site)/visas/[slug]/page.tsx"),"utf8");
assert.match(page, /<EligibilityChecklist content=\{visa\.eligibility\}/);
assert.match(page, /content=\{visa\.conditions\} scanLists/);
assert.match(page, /content=\{visa\.content\} variant="steps" scanLists/);
const css=fs.readFileSync(path.join(root,"src/components/site/GuideContent.module.css"),"utf8");
assert.match(css,/border-top: 1px dashed/);
assert.match(css,/border-radius: 50%/);
assert.match(css,/overflow-wrap: anywhere/);
assert.match(css,/ul:not\(:global\(\.contains-task-list\)\)/);
console.log("Visa eligibility, conditions and guide lists: SSR text/link/heading integrity, nested lists, ordered steps, GFM task isolation and opt-in presentation passed.");

// The explanatory guide treatment must remain a rendering adjustment, not a
// rewrite of content, links, facts, heading aliases or table structure.
const articleFixture = [
  "Preparing for an English test? Check the current conditions.",
  "",
  "## Route 1: check the requirements",
  "",
  "Read the [test provider's rules](https://example.org/test). Fees may be A$300 or more.",
  "",
  "- **English test:** confirm which one is accepted.",
  "- **Exemption:** check your circumstances.",
  "",
  "### Verify your documents",
  "",
  "| Test | Check |",
  "| --- | --- |",
  "| IELTS | Current rules |",
  "",
  "## How do I check my score?",
  "",
  "Use your provider's published information.",
  "",
  "1. Check the rules.",
  "2. Confirm any exception.",
].join("\n");
const initialArticle = render(GuideContent,{content:articleFixture,variant:"article"});
const pacedArticle = render(GuideContent,{content:articleFixture,variant:"article",scanLists:true,readingPace:true});
assert.equal(clean(initialArticle("body").text()),clean(pacedArticle("body").text()));
assert.deepEqual(pacedArticle("h2,h3").map((_,e)=>pacedArticle(e).attr("id")).get(),
  initialArticle("h2,h3").map((_,e)=>initialArticle(e).attr("id")).get());
assert.equal(pacedArticle(".readingPace.scanLists").length,1);
assert.equal(initialArticle(".readingPace,.scanLists").length,0);
assert.equal(pacedArticle(".is-question + p").text(),"Use your provider's published information.");
assert.equal(pacedArticle(".table-wrap table tbody td").length,2);
assert.equal(pacedArticle("a").attr("href"),"https://example.org/test");
assert.equal(pacedArticle("ol > li").length,2);
assert.equal(pacedArticle("ul[role=list] > li").length,2);
assert.equal(pacedArticle(".figure-chip").text(),"A$300");
assert.equal(render(GuideContent,{content:articleFixture,readingPace:true})(".readingPace").length,0);
const guidePage = fs.readFileSync(path.join(root,"src/app/(site)/guides/[slug]/page.tsx"),"utf8");
assert.match(guidePage, /guide\.category === "test-prep"/);
assert.match(guidePage, /guide\.slug === "ielts-vs-pte-for-australian-university-admission"/);
assert.match(guidePage, /guide\.slug === "studying-in-australia-without-ielts"/);
assert.match(guidePage, /variant="article" readingPace=\{englishReading\} scanLists=\{englishReading\}/);
assert.match(css, /max-width: 66ch/);
assert.match(css, /line-height: 1\.85/);
assert.match(css, /@media \(min-width: 640px\)/);
console.log("English guidance: exact rendered content, heading ids, links, tables, FAQ and ordered steps retained; targeted reading pace passed.");
