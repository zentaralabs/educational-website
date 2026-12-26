import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";

const source = fs.readFileSync(new URL("../src/lib/comparisons.ts", import.meta.url), "utf8");
const output = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const { COMPARISON_PAIRS, relatedComparisonPairs, vsSlug } = await import("data:text/javascript;base64," + Buffer.from(output).toString("base64"));

const links = (slug, limit) => relatedComparisonPairs(slug, limit).map(([a, b]) => vsSlug(a, b));
for (const [a, b] of COMPARISON_PAIRS) {
  const slug = vsSlug(a, b);
  const list = links(slug);
  assert.equal(list.length, 6);
  assert.equal(new Set(list).size, 6);
  assert.ok(!list.includes(slug));
  assert.ok(!list.includes(vsSlug(b, a)));
  assert.deepEqual(list, links(vsSlug(b, a)));
}

const deakin = links("deakin-university-vs-monash-university");
assert.ok(deakin.every((s) => s.includes("deakin-university") || s.includes("monash-university")));
assert.equal(deakin.filter((s) => s.includes("deakin-university")).length, 3);
assert.equal(deakin.filter((s) => s.includes("monash-university")).length, 3);
const monash = links("monash-university-vs-unsw-sydney");
assert.ok(monash.includes("deakin-university-vs-monash-university"));
assert.equal(monash.filter((s) => s.includes("monash-university")).length, 3);
assert.equal(monash.filter((s) => s.includes("unsw-sydney")).length, 3);

const sparse = links("bond-university-vs-university-of-newcastle");
assert.deepEqual(sparse.slice(0, 3), [
  "bond-university-vs-university-of-queensland",
  "university-of-newcastle-vs-university-of-wollongong",
  "university-of-melbourne-vs-university-of-sydney",
]);
assert.equal(new Set(sparse).size, 6);

const fallback = COMPARISON_PAIRS.slice(0, 6).map(([a, b]) => vsSlug(a, b));
assert.deepEqual(links("missing-a-vs-missing-b"), fallback);
assert.deepEqual(links("not-a-pair"), fallback);
assert.deepEqual(links("monash-university-vs-unsw-sydney", 2), monash.slice(0, 2));
assert.deepEqual(links("monash-university-vs-unsw-sydney", 0), []);

const page = fs.readFileSync(new URL("../src/app/(site)/compare/[slug]/page.tsx", import.meta.url), "utf8");
assert.match(page, /\{relatedComparisonPairs\(slug\)\s*\.map\(\(\[x, y\]\)/);
console.log(`Passed curated comparison recommendation regressions (${COMPARISON_PAIRS.length} pairs).`);
