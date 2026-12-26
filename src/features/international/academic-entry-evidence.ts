export type ScoreScale = "gpa-4" | "percentage";
export type RuleType = "indicative-benchmark" | "qualifying-pathway" | "individual-assessment" | "prior-learning";
export type EntryEvidence = {
  id: string;
  countryCode: string;
  credentialId: string;
  credentialLabel: string;
  provider: string;
  scopeId: string;
  scopeLabel: string;
  ruleType: RuleType;
  benchmark?: { minimum: number; scale: ScoreScale };
  summary: string;
  limitations: string;
  sourceUrl: string;
  checkedAt: string;
};

const checkedAt = "2026-12-26";
const uow = "https://www.uow.edu.au/study/international/representatives/international-entry-requirements/";
const uowBase = {
  countryCode: "NP", credentialId: "np-senior-slc", credentialLabel: "Nepal senior School Leaving Certificate Examination (overall GPA out of 4)",
  provider: "University of Wollongong", ruleType: "indicative-benchmark" as const, sourceUrl: uow, checkedAt,
  limitations: "This is a group-level guideline, not an admission decision. Check your exact course, prerequisites and English requirements.",
};
export const ACADEMIC_ENTRY_EVIDENCE: readonly EntryEvidence[] = [
  { ...uowBase, id: "np-uow-group1", scopeId: "uow-bachelor-group1", scopeLabel: "Bachelor Group 1", benchmark: { minimum: 3, scale: "gpa-4" }, summary: "Published overall GPA: 3.0/4. Group 1 includes business, IT, engineering, education, nursing, science and other listed disciplines." },
  { ...uowBase, id: "np-uow-group2", scopeId: "uow-bachelor-group2", scopeLabel: "Bachelor Group 2", benchmark: { minimum: 3.4, scale: "gpa-4" }, summary: "Published overall GPA: 3.4/4. Group 2 includes economics and finance, and social work." },
  { ...uowBase, id: "np-uow-group3", ruleType: "individual-assessment", scopeId: "uow-bachelor-group3", scopeLabel: "Bachelor Group 3", summary: "The senior School Leaving Certificate has no Group 3 entry threshold in the provider table.", limitations: "Do not use the Group 1 or 2 threshold for Group 3. Check alternative qualifications or ask admissions." },
  { id: "np-rmit-bachelor", countryCode: "NP", credentialId: "np-hsc-slc-pc", credentialLabel: "Nepal HSC, senior SLC (Grades XI and XII) or Proficiency Certificate", provider: "RMIT University", scopeId: "rmit-bachelor", scopeLabel: "Bachelor entry", ruleType: "individual-assessment", summary: "The published table does not list direct bachelor entry based on these school qualifications alone. A completed first year at a recognised tertiary institution with 65% or equivalent GPA can be considered individually.", limitations: "The foundation benchmark is 60% or CGPA 2.8; fast-track pathway and diploma/associate degree benchmarks are 70% or CGPA 3.2. These are not bachelor admission thresholds.", sourceUrl: "https://www.rmit.edu.au/study-with-us/international-students/apply-to-rmit-international-students/entry-requirements/country-equivalency", checkedAt },
  { id: "np-deakin-college-mqp", countryCode: "NP", credentialId: "np-bachelor-three-year", credentialLabel: "Completed Nepal three-year bachelor's (percentage result)", provider: "Deakin College", scopeId: "deakin-college-mqp", scopeLabel: "Masters Qualifying Program", ruleType: "qualifying-pathway", benchmark: { minimum: 50, scale: "percentage" }, summary: "A completed three-year bachelor with 50% is the published pathway benchmark. The separate four-year route lists 50–54%.", limitations: "Deakin College's qualifying program is not direct entry to a Deakin University master's. Confirm the applicable progression and English requirements.", sourceUrl: "https://www.deakincollege.edu.au/how-apply/international/academic-entry-requirements/", checkedAt },
  { id: "np-scu-prior-learning", countryCode: "NP", credentialId: "np-bachelor-three-year", credentialLabel: "Nepal full-time three-year bachelor", provider: "Southern Cross University", scopeId: "scu-prior-learning", scopeLabel: "Prior-learning comparability", ruleType: "prior-learning", summary: "The Nepal comparability table maps a full-time three-year bachelor to an Australian associate degree. Four or more years maps to a bachelor degree.", limitations: "This table concerns comparable prior learning and credit. It is not a course admission threshold.", sourceUrl: "https://www.scu.edu.au/media/scu-dep/study/pathways-to-scu/main-reports/Comparable-prior-learning---Nepal.pdf#page=1", checkedAt },
  { id: "np-bond-management", countryCode: "NP", credentialId: "np-bachelor-four-year", credentialLabel: "Recognised Nepal four-year bachelor equivalent to Australian bachelor", provider: "Bond University", scopeId: "bond-master-management-bn13142", scopeLabel: "Master of Management (BN-13142)", ruleType: "individual-assessment", summary: "The course lists a recognised four-year bachelor with a score of 2.00 for Nepal. The grading scale is not specified in the Nepal row.", limitations: "There is no automatic comparison because the scale is unclear. Qualifications not listed can be assessed individually. The course lists IELTS Academic 6.5 with each band at least 6.0, or PTE Academic 58 with communicative scores at least 50, where English testing is required.", sourceUrl: "https://bond.edu.au/program/master-of-management/entry_requirements", checkedAt },
];

export function evidenceForCountry(countryCode: string) {
  return ACADEMIC_ENTRY_EVIDENCE.filter(rule => rule.countryCode === countryCode);
}
export type EntryInput = { countryCode: string; credentialId: string; provider: string; scopeId: string; scale: ScoreScale; score: number };
export type BenchmarkResult = "benchmark-met" | "benchmark-not-met" | "unverified" | "invalid-score";
export function compareAcademicBenchmark(input: EntryInput): BenchmarkResult {
  const rule = ACADEMIC_ENTRY_EVIDENCE.find(r => r.countryCode === input.countryCode && r.credentialId === input.credentialId && r.provider === input.provider && r.scopeId === input.scopeId);
  if (!rule?.benchmark || rule.benchmark.scale !== input.scale || !["indicative-benchmark", "qualifying-pathway"].includes(rule.ruleType)) return "unverified";
  const maximum = input.scale === "gpa-4" ? 4 : 100;
  if (!Number.isFinite(input.score) || input.score < 0 || input.score > maximum) return "invalid-score";
  return input.score >= rule.benchmark.minimum ? "benchmark-met" : "benchmark-not-met";
}
