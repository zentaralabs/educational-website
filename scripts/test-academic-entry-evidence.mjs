import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import ts from 'typescript';
import vm from 'node:vm';
const require = createRequire(import.meta.url);
const paths = {
 './academic-entry-evidence': 'src/features/international/academic-entry-evidence.ts',
 './AcademicBenchmarkCheck': 'src/features/international/AcademicBenchmarkCheck.tsx',
 './AcademicEntryEvidence': 'src/features/international/AcademicEntryEvidence.tsx',
};
const cache = new Map();
function compile(path) {
 if (cache.has(path)) return cache.get(path);
 const exports = {}; cache.set(path,exports);
 vm.runInNewContext(ts.transpileModule(readFileSync(path,'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText,{exports,require: spec => paths[spec] ? compile(paths[spec]) : require(spec)}, {filename:path});
 return exports;
}
const { ACADEMIC_ENTRY_EVIDENCE: rules, compareAcademicBenchmark: compare, evidenceForCountry } = compile(paths['./academic-entry-evidence']);
assert.equal(rules.length,7);
assert.equal(new Set(rules.map(r=>r.provider)).size,5);
assert.equal(new Set(rules.map(r=>r.id)).size,7);
assert.equal(evidenceForCountry('IN').length,0);
assert.equal(rules.filter(r=>r.benchmark).length,3);
for(const rule of rules){ assert.ok(rule.sourceUrl.startsWith('https://')); assert.equal(rule.checkedAt,'2026-12-26'); assert.ok(rule.scopeId && rule.credentialId && rule.limitations); }
const base = {countryCode:'NP',credentialId:'np-senior-slc',provider:'University of Wollongong',scopeId:'uow-bachelor-group1',scale:'gpa-4',score:3};
assert.equal(compare(base),'benchmark-met');
assert.equal(compare({...base,score:2.99}),'benchmark-not-met');
assert.equal(compare({...base,scopeId:'uow-bachelor-group2',score:3.4}),'benchmark-met');
assert.equal(compare({...base,scopeId:'uow-bachelor-group2',score:3.39}),'benchmark-not-met');
for(const changes of [{countryCode:'IN'},{credentialId:'np-bachelor-three-year'},{provider:'Other'},{scopeId:'uow-bachelor-group3'},{scale:'percentage'},{scopeId:'nursing'}]) assert.equal(compare({...base,...changes}),'unverified');
for(const score of [NaN,Infinity,4.01,-0.01]) assert.equal(compare({...base,score}),'invalid-score');
const mqp={countryCode:'NP',credentialId:'np-bachelor-three-year',provider:'Deakin College',scopeId:'deakin-college-mqp',scale:'percentage',score:50};
assert.equal(compare(mqp),'benchmark-met');
assert.equal(compare({...mqp,score:49.99}),'benchmark-not-met');
assert.equal(compare({...mqp,credentialId:'np-bachelor-four-year'}),'unverified');
assert.equal(compare({...mqp,scopeId:'deakin-university-masters'}),'unverified');
assert.equal(compare({...mqp,scale:'gpa-4'}),'unverified');
assert.equal(compare({...mqp,score:101}),'invalid-score');
const bond = rules.find(r => r.id==='np-bond-management');
assert.equal(compare({countryCode:bond.countryCode,credentialId:bond.credentialId,provider:bond.provider,scopeId:bond.scopeId,scale:'gpa-4',score:2}),'unverified');
const {AcademicEntryEvidence}=compile(paths['./AcademicEntryEvidence']);
const html=renderToStaticMarkup(createElement(AcademicEntryEvidence,{countryCode:'NP'}));
assert.equal((html.match(/<article/g)||[]).length,7);
assert.equal((html.match(/Official requirements/g)||[]).length,7);
assert.match(html,/not a visa assessment/);
assert.match(html,/Compare your score privately/);
assert.equal(renderToStaticMarkup(createElement(AcademicEntryEvidence,{countryCode:'IN'})),'');
const client=readFileSync(paths['./AcademicBenchmarkCheck'],'utf8');
for(const forbidden of ['fetch(', 'localStorage', 'sessionStorage', 'URLSearchParams', 'document.cookie', 'analytics.track', '<form']) assert.ok(!client.includes(forbidden));
console.log('Academic entry: all evidence, scope/scale boundaries and component rendering checks passed.');
