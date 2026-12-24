import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";

const source = fs.readFileSync(new URL("../src/features/universities/related-programs.ts", import.meta.url), "utf8");
const output = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const { relatedTitlePrefix, isComparableCourseTitle: matches } = await import("data:text/javascript;base64," + Buffer.from(output).toString("base64"));

const cases = [
  ["Bachelor of Nursing", "Bachelor of Nursing", true],
  ["Bachelor of Nursing", "Bachelor of Nursing (Graduate Entry)", true],
  ["Bachelor of Nursing", "Bachelor of Nursing - Regional", true],
  ["Bachelor of Nursing", "Associate Degree in Health [Exit Only Award]", false],
  ["Bachelor of Nursing", "Associate Degree of Veterinary Nursing", false],
  ["Bachelor of Nursing", "Bachelor of Nursing (Exit-only)", false],
  ["Bachelor of Nursing", "Bachelor of Nursing Studies", false],
  ["Master of Information Technology", "Master of Information Technology (Cyber Security)", true],
  ["Master of Information Technology", "Graduate Certificate in Artificial Intelligence", false],
  ["Master of Information Technology", "Graduate Certificate in Artificial Intelligence (Exit only)", false],
  ["Bachelor of Engineering (Honours) (Civil Engineering)", "Bachelor of Engineering (Honours) (Mechanical Engineering)", false],
  ["Master of Information Technology", "master of information technology", true],
  ["Graduate Certificate in AI (Exit Only)", "Graduate Certificate in AI (Exit Only)", false],
];
for (const [source, candidate, expected] of cases) assert.equal(matches(source, candidate), expected, `${source} / ${candidate}`);
for (const value of ["", "Bachelor of Nursing (Exit Only)", "A%B", "A_B", "A*B", "A\\B"]) assert.equal(relatedTitlePrefix(value), null);
const query = fs.readFileSync(new URL("../src/lib/queries/public-programs.ts", import.meta.url), "utf8");
assert.match(query, /\.ilike\("name", `\$\{prefix\}%`\)/);
assert.match(query, /\.not\("name", "ilike", "%exit%only%"\)/);
assert.match(query, /\.filter\(\(candidate\) => isComparableCourseTitle/);
const page = fs.readFileSync(new URL("../src/app/(site)/universities/[slug]/programs/[programSlug]/page.tsx", import.meta.url), "utf8");
assert.match(page, /program\.degree_level_id,\s+program\.name,/);
assert.match(page, /archived\.degree_level_id,\s+archived\.name,/);
assert.match(page, /\{program\.subject && \(\s+<ProfileSection id="related-programs"/);
assert.match(page, /\{archived\.subject && \(\s+<ProfileSection title="Explore current courses"/);
console.log("Related course title evidence, exit-only exclusion, query guards and browse-link wiring passed.");
