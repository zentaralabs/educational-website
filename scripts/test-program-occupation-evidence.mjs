import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";

const source = fs.readFileSync(new URL("../src/lib/program-occupation-evidence.ts", import.meta.url), "utf8");
const output = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const { hasProgramOccupationEvidence: matches, filterOccupationsForProgram: filter } = await import("data:text/javascript;base64," + Buffer.from(output).toString("base64"));
const cases = [
  ["261313", "Associate Degree in Arts Studies", "Undergraduate", false],
  ["261313", "Bachelor of Visual Effects", "Undergraduate", false],
  ["261313", "Master of Digital and Social Media", "Graduate", false],
  ["261313", "Bachelor of Software Engineering", "Undergraduate", true],
  ["254418", "Bachelor of Dental Surgery", "Undergraduate", false],
  ["254418", "Master of Public Health", "Graduate", false],
  ["254418", "Bachelor of Nursing", "Undergraduate", true],
  ["254411", "Bachelor of Nursing", "Undergraduate", false],
  ["254411", "Master of Nurse Practitioner", "Graduate", true],
  ["254422", "Bachelor of Nursing", "Undergraduate", false],
  ["254422", "Master of Mental Health Nursing", "Graduate", true],
  ["254111", "Bachelor of Midwifery", "Undergraduate", true],
  ["252511", "Bachelor of Physiotherapy", "Undergraduate", true],
  ["221111", "Master of Business Administration", "Graduate", false],
  ["221111", "Master of Professional Accounting", "Graduate", true],
  ["261313", "Doctor of Philosophy in Computing", "PhD", false],
  ["261313", "Diploma of Computing", "Foundation/Pathway", false],
];
for (const [code, name, level, expected] of cases) {
  assert.equal(matches(code, name, level), expected, `${name} / ${code}`);
  const links = [{ occupation: { anzsco_code: code } }];
  assert.equal(filter(links, name, level).length, Number(expected));
}
console.log("Program occupation evidence checks passed in both directions.");
