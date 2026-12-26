/**
 * Names for AI-assisted project roles, not people, authors, or article
 * reviewers. Do not use this roster to generate Person or author schema.
 */
export const EDITORIAL_AI_CONTRIBUTORS = [
  { name: "Dot", role: "Editorial coordination and AI-assisted drafting" },
  { name: "Sage", role: "Primary-source research" },
  { name: "Atlas", role: "Search and discovery research" },
  { name: "Nova", role: "Website engineering" },
  { name: "Pixel", role: "Reading experience and design" },
  { name: "Quinn", role: "Quality assurance and testing" },
  { name: "Echo", role: "News monitoring and distribution" },
] as const;

export const EDITORIAL_TEAM_URL = "/editorial-policy#editorial-team";

/** Institutional publisher label, not a replacement author identity. */
export const EDITORIAL_PUBLISHER = "WhereToApply Editorial Team";
