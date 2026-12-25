/** The published whole-course amount can differ from a repeated annual fee. */
export function calculateStudyTuition(firstYear: number, years: number, enteredTotal: string): {
  total: number | null;
  usedPublishedTotal: boolean;
} {
  if (!Number.isFinite(firstYear) || firstYear < 0 || !Number.isFinite(years) || years <= 0) {
    return { total: null, usedPublishedTotal: false };
  }
  const annual = Math.round(firstYear);
  if (years <= 1 || enteredTotal.trim() === "") {
    return { total: Math.round(annual * years), usedPublishedTotal: false };
  }
  const total = Number(enteredTotal);
  if (!Number.isFinite(total) || total < firstYear) {
    return { total: null, usedPublishedTotal: false };
  }
  return { total: Math.round(total), usedPublishedTotal: true };
}
