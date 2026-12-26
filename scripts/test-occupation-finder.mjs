import fs from "node:fs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import ts from "typescript";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { load } from "cheerio";
const require = createRequire(import.meta.url);
let states=[];
const source=fs.readFileSync("src/components/site/OccupationFinder.tsx","utf8");
const output=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
const m={exports:{}};
new Function("require","module","exports",output)(id=>{
  if(id==="next/link")return{default:({href,prefetch,children,...props})=>React.createElement("a",{href,"data-prefetch":String(prefetch),...props},children)};
  if(id==="react")return{...React,useState:(initial)=>[states.length?states.shift():initial,()=>{}],useMemo:(fn)=>fn()};
  if(id==="@/components/site/icons")return{ArrowUpRightIcon:props=>React.createElement("svg",props)};
  return require(id);
},m,m.exports);
const {OccupationFinder,occupationMatches}=m.exports;
const rows=Array.from({length:60},(_,i)=>({
 slug:"fixture-"+i,name:i===0?"Accountant (General)":i===1?"Accountant (Taxation)":"Fixture Occupation "+i,
 anzscoCode:String(221111+i),summary:i%4?"Fixture summary "+i+" with original sentence retained.":null,
 mltssl:i%3===0,stsol:i%5===0,rol:i%7===0,csol:i%4===0,
}));
rows[59].mltssl=null;rows[59].stsol=null;rows[59].rol=null;rows[59].csol=null;
assert.ok(occupationMatches(rows[0],"Accountant General",""));
assert.ok(occupationMatches(rows[1],"accountant taxation",""));
assert.ok(occupationMatches(rows[0],"221111","mltssl"));
assert.ok(occupationMatches(rows[0],"ANZSCO 221-111","mltssl"));
assert.ok(occupationMatches(rows[1],"22111",""));
assert.ok(!occupationMatches(rows[1],"221111",""));
assert.ok(!occupationMatches(rows[1],"Accountant","mltssl"));
assert.ok(!occupationMatches(rows[59],"","mltssl"));
assert.ok(!occupationMatches(rows[0],"","unsupported"));
assert.ok(occupationMatches(rows[0],"","csol"));
function render(state=[]){states=[...state];return load(renderToStaticMarkup(React.createElement(OccupationFinder,{rows})));}
function visible($){return $("a[href^='/occupations/fixture-']").filter((_,e)=>!$(e).closest("li").hasClass("hidden"));}
const $=render();
assert.equal($("a[href^='/occupations/fixture-']").length,60);
assert.equal($("a[href^='/occupations/fixture-'][data-prefetch='false']").length,60);
assert.equal(visible($).length,12);
assert.equal($(".occupation-over-limit").length,48);
assert.match($("noscript").html(),/occupation-over-limit\{display:list-item!important\}/);
assert.match($.root().text(),/No list membership recorded/);
assert.match($.root().text(),/Fixture summary 58 with original sentence retained/);
assert.match($("[aria-live='polite']").text(),/60 of 60 occupations/);
assert.equal(visible(render(["","",24])).length,24);
assert.equal(visible(render(["221111","",12])).length,1);
assert.equal(visible(render(["accountant","mltssl",12])).length,1);
const none=render(["missing","",12]);assert.equal(visible(none).length,0);assert.match(none.root().text(),/No occupations match/);
const page=fs.readFileSync("src/app/(site)/occupations/page.tsx","utf8");
assert.equal((page.match(/await listPublishedOccupations\(/g)||[]).length,1);
assert.match(page,/itemListJsonLd/);
assert.match(page,/path: "\/occupations"/);
assert.match(page,/assessing authority where available/);
assert.match(page,/List membership alone does not establish visa eligibility/);
assert.doesNotMatch(page,/assessing_authority/);
console.log("Occupation finder: 60 links SSR, no-JS reveal, exact name/code and membership, no-match, null status, full source summary, canonical metadata and one query passed.");
