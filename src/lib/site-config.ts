/**
 * Central site identity — every canonical URL, sitemap entry, and OG tag
 * reads from here rather than being hardcoded. NEXT_PUBLIC_SITE_URL should
 * also be set in Vercel's project env vars to this same value; the fallback
 * here just keeps local dev and any deploy that forgets the env var correct.
 */
export const SITE_NAME = "Where To Apply";

/**
 * Official profiles for the site's brand entity. Emitted as `sameAs` on the
 * Organization schema so search and answer engines can tie the site to a
 * known entity. Add new ones only once the profile is actually live.
 */
export const SITE_SAME_AS = [
  "https://www.facebook.com/61594062508044",
  "https://www.instagram.com/where_to_apply/",
  "https://www.linkedin.com/company/wheretoapply",
  "https://www.f6s.com/where-to-apply",
  "https://www.indiehackers.com/product/where-to-apply",
];

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.wheretoapply.xyz"
).replace(/\/$/, "");

/**
 * The year international students actually search with ("... in australia
 * 2026"). Evaluated at build / ISR-revalidate time, so pages self-update
 * each new year without a manual edit. Used only in <title>/description
 * strings, never in visible page copy or dated facts.
 */
export const SITE_YEAR = new Date().getFullYear();

/**
 * Verified intake cycle represented by the current deadline and scholarship
 * catalogue. Application planning dates may fall in the previous calendar
 * year. Advance this only when the next intake cycle has been audited and
 * published: crossing 1 January must not relabel 2027 dates as 2028.
 */
export const INTAKE_YEAR = 2027;

// Australia only, and the public URL structure commits to it: routes are flat
// and un-prefixed (no /australia/ segment). A future second country would get
// its own path prefix (/uk/...) rather than triggering a site-wide migration.
// See PROJECT_STATUS.md Section 1 + 4 and SEO_CHANGELOG.md (2026-08-30).
// Update this string only once a second country actually goes live.
export const SITE_TITLE = "Study, Work & Visas in Australia";
export const SITE_DESCRIPTION =
  "Compare Australian universities, course fees and scholarships. Explore skilled work pathways, visa requirements and practical tools for your next step.";
