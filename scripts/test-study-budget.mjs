import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const exports = {};
vm.runInNewContext(ts.transpile(fs.readFileSync("src/lib/study-budget.ts", "utf8"), {
  module: ts.ModuleKind.CommonJS,
  target: ts.ScriptTarget.ES2022,
}), { exports });
const { calculateStudyTuition } = exports;
const check = (yearOne, years, override, expected, used) => {
  const result = calculateStudyTuition(yearOne, years, override);
  assert.equal(result.total, expected);
  assert.equal(result.usedPublishedTotal, used);
};
check(31200, 2, "", 62400, false);
check(31200, 2, "50700", 50700, true);
check(18400, 3, "65600", 65600, true);
check(19000, 1.5, "", 28500, false);
check(19000, 1, "30000", 19000, false);
check(31200, 2, "1000", null, false);
check(31200, 2, "-2", null, false);
check(31200, 2, "Infinity", null, false);
check(31200, 2, "abc", null, false);
check(31200, 2, "  ", 62400, false);
check(0, 2, "0", 0, true);
check(NaN, 2, "", null, false);
const component = fs.readFileSync("src/components/site/CostCalculator.tsx", "utf8");
assert.match(component, /calculateStudyTuition\(tuition, years, wholeTuition\)/);
assert.match(component, /studyTuition\.total \+/);
assert.match(component, /FINANCIAL_CAPACITY_12MO \+ Math\.round\(tuition\)/);
assert.match(component, /<details/);
console.log("Variable whole-course tuition, default annual calculation, validation and visa-funds separation passed.");
