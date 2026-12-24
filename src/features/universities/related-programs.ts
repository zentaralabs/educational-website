// Titles are evidence of possible comparison, not equivalent accreditation.
const EXIT_ONLY = /\bexit[\s-]*only\b/i;

/** A bounded, literal title prefix for the PostgREST ILIKE query.
 * Do not turn wildcard characters in a stored title into a broad match.
 */
export function relatedTitlePrefix(name: string): string | null {
  const title = name.trim();
  if (!title || EXIT_ONLY.test(title) || /[%_*\\\x00-\x1f]/.test(title)) return null;
  return title;
}

export function isComparableCourseTitle(source: string, candidate: string): boolean {
  const prefix = relatedTitlePrefix(source)?.toLowerCase();
  const title = candidate.trim().toLowerCase();
  if (!prefix || EXIT_ONLY.test(candidate)) return false;
  if (title === prefix) return true;

  // Explicit variants only. A different qualification or discipline
  // should not appear merely because it shares a broad subject category.
  if (!title.startsWith(prefix)) return false;
  const suffix = title.slice(prefix.length);
  return /^\s+(?:\(|\[|[-–—]\s)/.test(suffix);
}
