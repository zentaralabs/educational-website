/** Privacy boundary: only fixed public page categories may leave the browser.
 * Dynamic route values, query strings, fragments and titles are never sent. */
const publicPages = new Set([
  "/", "/about", "/best", "/blog", "/compare", "/compare/universities",
  "/cost-calculator", "/cost-of-living", "/deadlines", "/disclaimer",
  "/editorial-policy", "/guides", "/ielts-pte-calculator", "/international",
  "/methodology", "/occupations", "/photo-credits", "/privacy", "/scholarships",
  "/study", "/terms", "/universities", "/universities/in", "/updates",
  "/visas", "/visas/invitation-rounds", "/visas/points-calculator",
  "/visas/victorian-points-calculator", "/wam-calculator",
  "/international/china/planning-guide", "/zh-cn/international/china/planning-guide",
]);

// Slug values are only used locally to identify consecutive navigations.
// No user-supplied path segment is copied into any measurement field.
const dynamicPages: [RegExp, string][] = [
  [/^\/universities\/[a-z0-9-]+\/programs\/[a-z0-9-]+$/, "/universities/:university/programs/:program"],
  [/^\/universities\/[a-z0-9-]+\/deadlines$/, "/universities/:university/deadlines"],
  [/^\/universities\/in\/[a-z0-9-]+$/, "/universities/in/:state"],
  [/^\/universities\/[a-z0-9-]+$/, "/universities/:university"],
  [/^\/international\/[a-z0-9-]+\/how-to-apply$/, "/international/:country/how-to-apply"],
  [/^\/international\/[a-z0-9-]+$/, "/international/:country"],
  [/^\/occupations\/[a-z0-9-]+\/page\/[0-9]+$/, "/occupations/:occupation/page/:page"],
  [/^\/occupations\/[a-z0-9-]+$/, "/occupations/:occupation"],
  [/^\/best\/[a-z0-9-]+$/, "/best/:collection"],
  [/^\/blog\/[a-z0-9-]+$/, "/blog/:article"],
  [/^\/compare\/[a-z0-9-]+$/, "/compare/:comparison"],
  [/^\/cost-of-living\/[a-z0-9-]+$/, "/cost-of-living/:city"],
  [/^\/deadlines\/[a-z0-9-]+$/, "/deadlines/:intake"],
  [/^\/guides\/[a-z0-9-]+$/, "/guides/:guide"],
  [/^\/scholarships\/[a-z0-9-]+$/, "/scholarships/:scholarship"],
  [/^\/study\/[a-z0-9-]+$/, "/study/:subject"],
  [/^\/visas\/[a-z0-9-]+$/, "/visas/:visa"],
];

export function safeAnalyticsPage(url: Pick<Location, "pathname" | "search" | "hash">) {
  // Fail closed on unrecognised query/fragment values, not merely strip them.
  if (url.search || url.hash) return null;
  const path = url.pathname.replace(/\/$/, "") || "/";
  const category = publicPages.has(path) ? path : dynamicPages.find(([pattern]) => pattern.test(path))?.[1];
  if (!category) return null;
  return {
    page_location: `https://www.wheretoapply.xyz${category}`,
    page_title: category,
    page_referrer: "",
    ignore_referrer: true,
  };
}

type EventParams = Record<string, string | number | boolean | undefined>;

const allowedValues: Record<string, { field: string; values: readonly string[] }> = {
  calculator_used: { field: "calculator", values: ["wam", "ielts_pte", "points", "cost"] },
  house_ad_click: { field: "slot", values: ["left-points", "right-updates", "right-cost", "left-quiz"] },
  email_signup: { field: "source", values: ["homepage", "homepage-deadlines", "side-rail"] },
  apply_click: { field: "location", values: ["how_to_apply", "profile_header", "program_page", "cricos_note", "discontinued_note"] },
  university_site_click: { field: "location", values: ["profile_header"] },
};

/** Only known event names and fixed values; never pass arbitrary caller fields. */
export function safeAnalyticsEvent(name: string, params?: EventParams) {
  if (!Object.hasOwn(allowedValues, name)) return null;
  const rule = allowedValues[name];
  const value = params?.[rule.field];
  if (typeof value !== "string" || !rule.values.includes(value)) return null;
  return { [rule.field]: value };
}
