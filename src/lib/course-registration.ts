/** A recognizable course registration number is not proof of current registration.
 * Provider-internal course identifiers (CRS..., national VET codes) are not CRICOS.
 */
export function recognizableCricosCode(code: string | null | undefined): string | null {
  const normalized = code?.trim().toUpperCase();
  return normalized && /^[0-9]{6,7}[A-Z]$/.test(normalized) ? normalized : null;
}

/** Only flag rows with neither a course-level fee nor a recognizable registration
 * number. Never infer that a course is closed or that a syntactically valid code
 * is registered. Existing sourced course prices remain visible.
 */
export function needsInternationalConfirmation(
  countryCode: string | null | undefined,
  courseFee: number | null | undefined,
  cricosCode: string | null | undefined,
): boolean {
  return countryCode === "AU" && !(typeof courseFee === "number" && Number.isFinite(courseFee) && courseFee > 0)
    && !recognizableCricosCode(cricosCode);
}
