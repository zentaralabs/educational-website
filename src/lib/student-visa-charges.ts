/**
 * Subclass 500 first-instalment BASE charges for valid primary applications.
 * Migration Regulations 1994, compilation 296 (16 Dec 2026), Schedule 1
 * item 1222(2)(a)(ia)-(ic), (ii), (5A); Pacific list in regulation 1.03.
 * This is a planning allowance, not an eligibility or fee-waiver assessment.
 */
export const STUDENT_VISA_CHARGES_REVIEWED = "2026-12-25";
export const STUDENT_VISA_CHARGES_SOURCE = "https://www.legislation.gov.au/F1996B03551/2026-12-16/2026-12-16/text/original/epub/OEBPS/document_1/document_1.html";
export const STUDENT_VISA_PRICING_URL = "https://immi.homeaffairs.gov.au/visas/visa-pricing-estimator";
export const STANDARD_STUDENT_BASE_CHARGE = 2_500;
export const ASEAN_STUDENT_BASE_CHARGE = 2_050;
export const PACIFIC_STUDENT_BASE_CHARGE = 745;
export const INDEPENDENT_ELICOS_BASE_CHARGE = 2_050;

// ISO 3166-1 alpha-2. Timor-Leste is in the Pacific pricing category.
const ASEAN_PASSPORT_CODES = new Set(["BN", "KH", "ID", "LA", "MY", "MM", "PH", "SG", "TH", "VN"]);
const PACIFIC_PASSPORT_CODES = new Set(["FM", "FJ", "KI", "NR", "PW", "PG", "MH", "WS", "SB", "TL", "TO", "TV", "VU"]);

export function studentVisaBaseChargeForPassport(passportCountryCode: string, independentElicosOrNonAward = false): number {
  const code = passportCountryCode.trim().toUpperCase();
  if (PACIFIC_PASSPORT_CODES.has(code)) return PACIFIC_STUDENT_BASE_CHARGE;
  if (ASEAN_PASSPORT_CODES.has(code)) return ASEAN_STUDENT_BASE_CHARGE;
  if (independentElicosOrNonAward) return INDEPENDENT_ELICOS_BASE_CHARGE;
  return STANDARD_STUDENT_BASE_CHARGE;
}

export function studentVisaBudgetAnswer(passportCountryCode: string): string {
  const charge = studentVisaBaseChargeForPassport(passportCountryCode).toLocaleString("en-AU");
  return `Use your chosen course's first-year tuition and realistic accommodation and living costs, plus Overseas Student Health Cover, travel and setup expenses. The primary subclass 500 base charge for eligible holders of a valid passport from this country is AUD ${charge} as at 25 December 2026. Fee waivers and other charges may apply. Check the official visa pricing estimator before lodging. The visa living-cost benchmark is not your actual cost of living.`;
}
