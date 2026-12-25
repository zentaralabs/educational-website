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

/**
 * Exact catalogue records whose 2027 standalone international entry and fees
 * cannot be confirmed. A recorded CRICOS code is historical evidence, not
 * proof of a current onshore intake. Revisit individually when the provider
 * and registration evidence become available; do not broaden by title/code.
 */
const STANDALONE_UNCONFIRMED = {
  "22d4c0ec-3d11-4783-bfd1-26dc30b79279": {
    cricos: "115656D",
    relatedUrl: "https://adelaide.edu.au/study/degrees/2027/bachelor-of-arts/int/?student=future",
    relatedName: "Bachelor of Arts",
    note: "The 2027 international guide lists the separate Bachelor of Arts, not this exact associate award. Its majors and entry requirements should not be assumed to apply here.",
  },
  "566df3a2-1d0c-403c-a66c-8d8810eb1b90": {
    cricos: "115662F",
    relatedUrl: "https://adelaide.edu.au/study/degrees/bachelor-of-cyber-security/",
    relatedName: "Bachelor of Cyber Security",
    note: "The 2027 international guide lists the separate Bachelor of Cyber Security, but not this exact associate award. Its accreditation and entry requirements cannot be assumed to apply here.",
  },
  "fed0bccf-45d2-43f3-a6b6-c8029e721725": {
    cricos: "115663E",
    relatedUrl: "https://adelaide.edu.au/study/degrees/bachelor-of-information-technology/",
    relatedName: "Bachelor of Information Technology",
    note: "The university also advertises an online Associate Degree in Data Analytics that is unavailable for students wishing to study in Australia on a student visa. We have not established that it corresponds to this catalogue identifier.",
  },
  "3f4b5d01-ef85-41df-ad83-06cb8066c95f": {
    cricos: "115670F",
    relatedUrl: "https://adelaide.edu.au/study/degrees/2027/bachelor-of-laws-honours/int/",
    relatedName: "Bachelor of Laws (Honours)",
    note: "The related bachelor describes an associate exit award, but its published information does not establish that this is the exact registered award. Do not assume this degree qualifies you for legal practice.",
  },
  "7053881d-27d6-49c5-b03f-e718d1a2f2f1": {
    cricos: "115671E",
    relatedUrl: "https://adelaide.edu.au/study/degrees/2027/bachelor-of-mathematics-honours/int/",
    relatedName: "Bachelor of Mathematics (Honours)",
    note: "The related bachelor describes an associate exit award, but its published information does not establish that this is the exact registered award. Confirm applicable subjects and credit separately.",
  },
} as const;

export const STANDALONE_UNCONFIRMED_IDS = Object.keys(STANDALONE_UNCONFIRMED);
export const STANDALONE_UNCONFIRMED_LABEL = "Standalone international admission and fees not confirmed";

export function standaloneUnconfirmed(id: string | null | undefined) {
  return id && Object.hasOwn(STANDALONE_UNCONFIRMED, id)
    ? STANDALONE_UNCONFIRMED[id as keyof typeof STANDALONE_UNCONFIRMED]
    : null;
}
