/** Only emit a lastmod when we have a valid, non-future content revision.
 * A build/cache timestamp is not a page revision. Missing dates are allowed
 * by the sitemap protocol and preferable to fabricated freshness.
 */
export function sitemapLastmod(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || date.getTime() > Date.now()) return undefined;
  return date.toISOString();
}

export function latestSitemapLastmod(...values: (string | null | undefined)[]): string | undefined {
  return values.map(sitemapLastmod).filter((value): value is string => Boolean(value)).sort().at(-1);
}

/** Significant source-backed changes to individual pages. Update only when
 * primary content or useful links actually change; never set today's date
 * just because a sitemap is rebuilt. The database-backed pages also use
 * their published content dates.
 */
const editorialRevisions: Record<string, string> = {
  "": "2026-12-26", // #206: homepage pathways and useful links
  "/universities": "2026-12-27", // #208: university directory discovery
  "/compare": "2026-12-27", // #208: saved comparisons and directory
  "/guides": "2026-12-27", // #208: guide discovery links
  "/deadlines": "2026-12-24", // #195: deadline guidance
  "/best/cheapest-universities-in-sydney-for-international-students": "2027-01-01", // verified 2027 course fees and provider categories
  "/best/best-australian-universities-for-business": "2027-01-01", // distinguish AIB online
  "/best/best-mba-programs-in-australia": "2027-01-01", // exclude AIB from campus fees
  "/universities/australian-institute-of-business": "2027-01-01", // verified online eligibility
  "/best/cheapest-universities-in-perth-for-international-students": "2026-12-23", // #185
  "/best/private-universities-in-australia-for-international-students": "2027-01-01", // verified fee and provider guidance
  "/universities/university-of-western-australia/deadlines": "2026-12-30", // verified application fee
  "/universities/flinders-university/deadlines": "2026-12-30", // verified applicant routes and scholarship guidance
  "/visas/victorian-points-calculator": "2026-12-24", // #190
  "/editorial-policy": "2026-12-23", // #185: editorial transparency
};

export function editorialSitemapLastmod(path: string): string | undefined {
  return sitemapLastmod(editorialRevisions[path]);
}

export function sitemapXmlEscape(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
