import { studentVisaBaseChargeForPassport } from "@/lib/student-visa-charges";

export const STUDENT_LIVING_EVIDENCE_AUD = 29_710;
export const STUDENT_FINANCIAL_CAPACITY_SOURCE = "https://www.legislation.gov.au/F2019L01366/latest/details";
export const STUDENT_VISA_SOURCE = "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500";

// A country-agnostic illustration. The caller must choose the actual or
// hypothetical course, living and travel assumptions and the passport code.
// This is a spending subtotal, not a visa financial-capacity assessment.
export function studyCostIllustration(input: {
  passportCode: string;
  tuitionAud: number;
  livingAud: number;
  travelAud: number;
}) {
  const { passportCode, tuitionAud, livingAud, travelAud } = input;
  if (![tuitionAud, livingAud, travelAud].every((n) => Number.isFinite(n) && n >= 0)) {
    throw new RangeError("Invalid cost illustration assumptions");
  }
  const visaAud = studentVisaBaseChargeForPassport(passportCode);
  return { tuitionAud, livingAud, travelAud, visaAud, subtotalAud: tuitionAud + livingAud + travelAud + visaAud };
}

export const NEPAL_COST_EXAMPLE = studyCostIllustration({
  passportCode: "NP",
  tuitionAud: 30_000,
  livingAud: STUDENT_LIVING_EVIDENCE_AUD,
  travelAud: 2_000,
});

// Separate dated official indicative SELL rate, not the site's older
// general exchange table and not a live bank-transfer or conversion quote.
export const NEPAL_FX = {
  rate: 97.20,
  date: "2026-12-26",
  source: "https://www.nrb.org.np/forex/",
} as const;

export const NEPAL_DATA_REVIEWED = "2026-12-26";
export const NEPAL_GRANT_RATE_REPORT = "https://www.homeaffairs.gov.au/research-and-stats/files/student-temporary-grad-program-report-dec-2025.pdf#page=49";
export const NEPAL_NOC_SOURCE = "https://noc.moest.gov.np/noc/apply-otp/";
export const SCU_NEPALESE_EQUIVALENCE = "https://www.scu.edu.au/media/scu-dep/study/pathways-to-scu/main-reports/Comparable-prior-learning---Nepal.pdf";
export const DEAKIN_NEPAL_MQP = "https://www.deakincollege.edu.au/how-apply/international/academic-entry-requirements/";

export const formatAud = (amount: number) => `A$${amount.toLocaleString("en-AU")}`;
export const nepalExampleLakh = () => (NEPAL_COST_EXAMPLE.subtotalAud * NEPAL_FX.rate / 100_000).toFixed(1);

export function nepalCostAnswer() {
  const e = NEPAL_COST_EXAMPLE;
  return `For illustration only, ${formatAud(e.tuitionAud)} first-year tuition + ${formatAud(e.livingAud)} assumed living costs + ${formatAud(e.travelAud)} assumed travel + ${formatAud(e.visaAud)} ordinary offshore student visa base charge = ${formatAud(e.subtotalAud)} before Overseas Student Health Cover, medical or document charges and setup expenses. At Nepal Rastra Bank's indicative AUD selling rate on 26 December 2026 (NPR 97.20), that subtotal is about NPR ${nepalExampleLakh()} lakh. Actual living costs, bank rates, fees and visa charges vary. Use your offer and actual quotes; the visa living-cost evidence benchmark is not your actual budget.`;
}
