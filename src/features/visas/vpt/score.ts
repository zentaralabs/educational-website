// Victorian Government VPT table, 2026–27 program, checked 2026-12-24.
// Source: https://liveinmelbourne.vic.gov.au/migrate/skilled-migration-visas/vpt
// These are state ROI ranking points, NOT federal SkillSelect visa points.
export const VPT_CHECKED = "24 December 2026";
export const VPT_SOURCE = "https://liveinmelbourne.vic.gov.au/migrate/skilled-migration-visas/vpt";
export const VPT_EARNINGS = "https://liveinmelbourne.vic.gov.au/migrate/skilled-migration-visas/earnings-calculator";
export const VPT_PROGRAM = "https://liveinmelbourne.vic.gov.au/migrate/skilled-migration-visas/2026-27-skilled-visa-nomination-program";
export const VPT_ROI = "https://liveinmelbourne.vic.gov.au/migrate/skilled-migration-visas/registration-of-interest-for-victorian-state-visa-nomination";
export const FEDERAL_CHANGE = "https://immi.homeaffairs.gov.au/news-media/archive/article?itemId=1470";

type Option = { value: string; label: string; points: number };
type Factor = { id: string; title: string; help: string; options: Option[] };
const opt = (value: string, label: string, points: number): Option => ({ value, label, points });

const ages: Option[] = [
  opt("18", "18", 265), opt("19", "19", 282), opt("20-29", "20–29", 300),
  ...[286,270,256,240,226,210,196,180,166,150,136,106,76,46,16]
    .map((points, i) => opt(String(i + 30), String(i + 30), points)),
];
const salaryPoints = [8,16,24,32,39,47,55,63,71,79,87,95,103,111,118,126,134,142,150];
const aud = (amount: number) => "A$" + amount.toLocaleString("en-AU");
const salaries = salaryPoints.map((points, i) => {
  const lower = 80_000 + 5_000 * i;
  return opt(String(lower), i === salaryPoints.length - 1 ? `${aud(lower)} or above` : `${aud(lower)} – ${aud(lower+4_999)}`, points);
});

export const VPT_FACTORS: Factor[] = [
  { id: "age", title: "Age", help: "Use the age that applies to your current ROI / EOI. Victoria’s table covers 18–44.", options: ages },
  { id: "english", title: "English level", help: "Choose your evidenced federal English category, not a guessed conversion from an overall test score.",
    options: [opt("competent","Competent",0),opt("proficient","Proficient",100),opt("superior","Superior",200)] },
  { id: "experience", title: "Relevant skilled employment", help: "Completed whole years in your nominated occupation, in Australia and/or overseas, consistent with your EOI and skills assessment. Do not round up.",
    options: [opt("under1","Less than 1 year",0),opt("1","1 year",20),opt("2-3","2–3 years",40),opt("4-5","4–5 years",60),opt("6-7","6–7 years",80),opt("8+","8 years or more",100)] },
  { id: "education", title: "Educational qualification", help: "Select the applicable recognised qualification used for your EOI.",
    options: [opt("other","Other",25),opt("bachelor","Bachelor or honours",50),opt("masters","Master’s",75),opt("phd","PhD",100)] },
  { id: "occupation", title: "Nominated occupation skill level", help: "Use the ANZSCO skill level of the nominated occupation, not your job title or years of experience.",
    options: [opt("3","Skill level 3",0),opt("2","Skill level 2",0),opt("1","Skill level 1",50)] },
  { id: "partner", title: "Partner’s skills", help: "Claim 50 only if you claimed 10 federal Partner Skills points, include your partner in the nominated visa, AND their occupation is on Victoria’s current priority-industry occupation list.",
    options: [opt("no","Single, Australian partner, or not all three criteria met",0),opt("yes","All three criteria met",50)] },
  { id: "earnings", title: "Eligible Victorian annual earnings", help: "Use Victoria’s official adjusted annual estimate if you live and work in Victoria in eligible skilled employment. If offshore or ineligible to claim, select No eligible earnings. Do not include overseas salary.",
    options: [opt("none","No eligible earnings / offshore",0),opt("under80000","Eligible earnings below A$80,000 (no listed points)",0),...salaries] },
];

export type VptAnswers = Partial<Record<string, string>>;

export function calculateVpt(answers: VptAnswers) {
  const breakdown = VPT_FACTORS.map(factor => ({
    id: factor.id,
    title: factor.title,
    points: factor.options.find(option => option.value === answers[factor.id])?.points ?? null,
  }));
  const answered = breakdown.filter(row => row.points !== null).length;
  return {
    breakdown,
    answered,
    total: answered === VPT_FACTORS.length ? breakdown.reduce((sum,row) => sum + (row.points ?? 0),0) : null,
  };
}
