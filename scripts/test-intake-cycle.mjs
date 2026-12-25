import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const source = fs.readFileSync("src/lib/site-config.ts", "utf8");
const compiled = ts.transpile(source, {
  module: ts.ModuleKind.CommonJS,
  target: ts.ScriptTarget.ES2022,
});

for (const [date, calendarYear] of [
  ["2026-12-31T12:00:00Z", 2026],
  ["2027-01-01T12:00:00Z", 2027],
  ["2027-07-01T12:00:00Z", 2027],
]) {
  const exports = {};
  class FixedDate extends Date {
    constructor(...args) { super(...(args.length ? args : [date])); }
  }
  vm.runInNewContext(compiled, { exports, Date: FixedDate, process: { env: {} } });
  assert.equal(exports.SITE_YEAR, calendarYear);
  assert.equal(exports.INTAKE_YEAR, 2027);
}
console.log("Calendar-year rollover preserves the verified 2027 intake cycle.");
