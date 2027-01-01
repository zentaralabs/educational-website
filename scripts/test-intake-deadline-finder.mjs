import assert from "node:assert/strict";
import { chromium } from "playwright";
import { load } from "cheerio";
import { createServer } from "node:http";

// Synthetic local-only PostgREST stand-in. No external requests or real institutions.
// Run: node scripts/test-intake-deadline-finder.mjs --serve-fixture
// Serve the isolated Next app with NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:34329,
// a dummy anon key, analytics disabled, and port 3229. Then run this script normally.
if (process.argv.includes("--serve-fixture")) {
  const rows = Array.from({ length: 36 }, (_, i) => {
    const n = String(i + 1).padStart(2, "0");
    return ["Undergraduate", "Postgraduate coursework", "Research"].map((level, j) => ({
      id: `fixture-${n}-${j}`,
      deadline_date: "2027-04-30",
      is_rolling: j === 2,
      date_kind: j === 2 ? "recommended" : "closing_date",
      notes: "Synthetic fixture only; not a university deadline.",
      last_verified_at: "2026-12-26",
      source_url: `https://fixture.invalid/${n}/${j}`,
      university: { name: `Fixture University ${n}`, slug: `fixture-university-${n}`, country: { is_launched: true } },
      degree_level: { name: level },
      deadline_type: { name: "Semester 1" },
    }));
  }).flat();
  // Stale online-only data must never become a Student visa intake row.
  rows.push(...["Undergraduate", "Graduate"].map((name, i) => ({
    ...rows[0], id: "stale-aib-" + i, university: { name: "Australian Institute of Business", slug: "australian-institute-of-business", country: { is_launched: true } }, degree_level: { name },
  })));
  createServer((request, response) => {
    const url = new URL(request.url, "http://127.0.0.1");
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405).end(); return;
    }
    const result = url.pathname === "/rest/v1/deadlines" ? rows.map(row => ({
      ...row,
      deadline_type: { name: url.searchParams.get("deadline_type.name")?.includes("Semester 2") ? "Semester 2" : "Semester 1" },
    })) : url.pathname === "/rest/v1/programs" && url.searchParams.get("university.slug") === "eq.australian-institute-of-business" ? [{
      id: "fixture-aib-mba", slug: "master-of-business-administration", name: "Master of Business Administration", has_own_page: true, seo_noindex: false, description: "Fixture: an online postgraduate management course.", curriculum: "Fixture: Leadership and Strategic Management", degree_level: { name: "Graduate" }, source_url: "https://www.aib.edu.au/courses/online-mba/", tuition_international: 99999, cricos_code: "123456A",
      ...(url.searchParams.get("slug") === "eq.stale-undergraduate-fixture" ? {
        id: "fixture-aib-undergraduate",
        slug: "stale-undergraduate-fixture",
        name: "Stale undergraduate fixture",
        degree_level: { name: "Undergraduate" },
        description: "Fixture: historical undergraduate information must not render",
      } : {}),
      university: { id: "fixture-aib", slug: "australian-institute-of-business", name: "Australian Institute of Business", status: "published", country: { code: "AU", name: "Australia", is_launched: true } },
    }] : [];
    response.writeHead(200, { "content-type": "application/json" });
    response.end(request.method === "HEAD" ? undefined : JSON.stringify(result));
  }).listen(34329, "127.0.0.1");
} else {

const base = process.env.INTAKE_TEST_URL ?? "http://127.0.0.1:3229";
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
const slugs = ["february-2027-intake", "july-2027-intake"];
const paths = slugs.map(slug => `/deadlines/${slug}`);
for (const path of paths) {
  const response = await fetch(base + path, { redirect: "manual" });
  assert.equal(response.status, 200);
  const $ = load(await response.text());
  assert.equal($('link[rel="canonical"]').attr("href"), "https://www.wheretoapply.xyz" + path);
  assert.equal($("#intake-deadlines tbody[data-university]").length, 36);
  assert.equal($("#intake-deadlines tbody tr").length, 108);
  assert.doesNotMatch($("#intake-deadlines tbody").text(), /Australian Institute of Business/);
  assert.match($("main").text(), /cannot enrol Student visa holders/);
  assert.equal($("#intake-deadlines tbody a[href*='fixture']").length, 144);
  assert.equal($('a[href="#intake-deadlines"]').length, 1);
  assert.equal($("#intake-deadlines table caption").length, 1);
  assert.ok($("#intake-deadlines tbody").text().includes("Recommended"));
  assert.ok($("#intake-deadlines tbody").text().includes("Synthetic fixture"));
  console.log(path + ": 36 groups, 108 rows, 144 links (36 detail + 108 source), metadata and jump retained in SSR");
}

const aibRoutes = [
  "/universities/australian-institute-of-business",
  "/universities/australian-institute-of-business/deadlines",
  "/universities/australian-institute-of-business/programs/master-of-business-administration",
];
for (const path of aibRoutes) {
  const response = await fetch(base + path, { redirect: "manual" });
  assert.equal(response.status, 200, path);
  const $ = load(await response.text());
  assert.equal($('link[rel="canonical"]').attr("href"), "https://www.wheretoapply.xyz" + path);
  assert.match($("main").text(), /cannot enrol Australian Student visa holders/);
  if (path.endsWith("/deadlines")) assert.match($('meta[name="robots"]').attr("content"), /noindex/);
  assert.doesNotMatch($("main").text(), /99,999|123456A|Semester 1 and Semester 2|first-year budget|recommended date is/);
  assert.ok($('a[href="https://www.aib.edu.au/about-us/"]').length);
  assert.ok($('a[href="https://www.teqsa.gov.au/provider/australian-institute-business-pty-ltd"]').length);
  assert.ok($('a[href="https://www.aib.edu.au/study-with-us/how-to-apply/"]').length);
  if (path.includes("/programs/")) assert.match($("main").text(), /Fixture: Leadership and Strategic Management/);
  console.log(path + ": online-only eligibility and canonical server-rendered");
}
const stalePath = "/universities/australian-institute-of-business/programs/stale-undergraduate-fixture";
const staleResponse = await fetch(base + stalePath, { redirect: "manual" });
assert.equal(staleResponse.status, 200);
const stale = load(await staleResponse.text());
assert.equal(stale('link[rel="canonical"]').attr("href"), "https://www.wheretoapply.xyz" + stalePath);
assert.match(stale('meta[name="robots"]').attr("content"), /noindex/);
assert.match(stale("main").text(), /Historical course listing/);
assert.match(stale("main").text(), /does not currently list undergraduate courses/);
assert.doesNotMatch(stale("main").text(), /historical undergraduate information must not render|99,999|123456A|Online postgraduate catalogue/);
console.log(stalePath + ": stale undergraduate identity preserved without indexing, fees or admissions claims");
const browser = await chromium.launch({
  headless: true,
  ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {}),
});
try {
  for (const javaScriptEnabled of [false, true]) {
    const context = await browser.newContext({ javaScriptEnabled, viewport: { width: 390, height: 844 } });
    await context.route("**/*", route => route.request().url().startsWith(base + "/") ? route.continue() : route.abort());
    const p = await context.newPage();
    for (const path of paths) {
      await p.goto(base + path, { waitUntil: "networkidle" });
      const section = p.locator("#intake-deadlines");
      const field = p.getByLabel("Find a university in this intake");
      const groups = section.locator("tbody[data-university]");
      assert.equal(await groups.count(), 36);
      const table = section.getByRole("region", { name: /intake deadline table/ });
      assert.ok(await table.evaluate(el => el.scrollWidth > el.clientWidth));
      assert.ok(await section.evaluate(el => el.scrollWidth <= el.clientWidth + 2));
      if (javaScriptEnabled) {
        await field.fill("  FIXTURE UNIVERSITY  12 ");
        await p.getByRole("status").filter({ hasText: "Showing 1 of 36" }).waitFor();
        assert.equal(await groups.count(), 1);
        assert.equal(await groups.locator("tr").count(), 3);
        assert.equal(await groups.locator("a").count(), 4);
        await field.fill("nonsense no matching university");
        await p.getByText("No universities match.").waitFor();
        assert.equal(await groups.count(), 0);
        await p.getByRole("button", { name: "Clear search" }).click();
        assert.equal(await groups.count(), 36);
      } else {
        assert.ok(await field.isDisabled());
        assert.ok(await section.getByText("Search requires JavaScript.").isVisible());
      }
      await p.setViewportSize({ width: 1280, height: 900 });
      assert.ok(await section.evaluate(el => el.scrollWidth <= el.clientWidth + 2));
      await p.setViewportSize({ width: 390, height: 844 });
      console.log(path + ": " + (javaScriptEnabled ? "live filtering, group integrity, empty/reset" : "no-JavaScript fallback") + ", mobile and desktop passed");
    }
    for (const path of aibRoutes) {
      await p.goto(base + path, { waitUntil: "networkidle" });
      assert.ok(await p.locator("main").getByText("Online only, not a Student visa option.").isVisible());
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2));
      await p.setViewportSize({ width: 1280, height: 900 });
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2));
      await p.setViewportSize({ width: 390, height: 844 });
    }
    console.log("AIB profile/deadline/course: desktop/mobile, with JS " + javaScriptEnabled);
    await context.close();
  }
} finally {
  await browser.close();
}

}
