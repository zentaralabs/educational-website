import assert from "node:assert/strict";
import { createServer } from "node:http";
import { load } from "cheerio";
import { chromium } from "playwright";
import { COMPARISON_PAIRS, vsSlug } from "../src/lib/comparisons.ts";

// Local fixture only; no live database calls. Run --serve-fixture as a
// stand-in for Supabase at 127.0.0.1:34339. Start an isolated Next dev
// at 127.0.0.1:3239 with a dummy anon key and the fixture URL.
if (process.argv.includes("--serve-fixture")) {
  const universities = [...new Set(COMPARISON_PAIRS.flat())].map(slug => ({
    slug, name: slug.split("-").map(word => word[0].toUpperCase() + word.slice(1)).join(" "),
    country: { name: "Australia", is_launched: true },
  }));
  const guides = Array.from({ length: 6 }, (_, i) => ({
    slug: `fixture-saved-comparison-${i}`,
    title: `Synthetic comparison ${i + 1}${i === 5 ? " Monash" : ""}`,
    excerpt: "Synthetic fixture text; not published advice.",
    category: "comparison", created_at: "2026-12-25", last_verified_at: "2026-12-25", country: null,
  }));
  createServer((request, response) => {
    if (request.method !== "GET" && request.method !== "HEAD") return response.writeHead(405).end();
    const pathname = new URL(request.url, "http://127.0.0.1").pathname;
    const data = pathname === "/rest/v1/universities" ? universities :
      pathname === "/rest/v1/guides" ? guides : [];
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(request.method === "HEAD" ? undefined : JSON.stringify(data));
  }).listen(34339, "127.0.0.1");
} else {
  const base = process.env.COMPARE_TEST_URL ?? "http://127.0.0.1:3239";
  assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
  const response = await fetch(base + "/compare", { redirect: "manual" });
  assert.equal(response.status, 200);
  const $ = load(await response.text());
  assert.equal($('link[rel="canonical"]').attr("href"), "https://www.wheretoapply.xyz/compare");
  const pairs = COMPARISON_PAIRS.map(([a, b]) => "/compare/" + vsSlug(a, b));
  const links = $("#saved-comparisons a").map((_, a) => $(a).attr("href")).get();
  assert.deepEqual(links.slice(0, pairs.length), pairs);
  assert.equal(links.length, pairs.length + 6);
  const itemList = $('script[type="application/ld+json"]').map((_, node) => JSON.parse($(node).text())).get().find(x => x["@type"] === "ItemList");
  assert.equal(itemList.itemListElement.length, pairs.length);
  assert.match($("#saved-comparisons").text(), /Synthetic fixture text; not published advice/);
  console.log("SSR retained 34 pair links, 6 written fixture links, exact order and canonical/schema");

  const browser = await chromium.launch({ headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {}) });
  try {
    for (const javaScriptEnabled of [false, true]) {
      const context = await browser.newContext({ javaScriptEnabled, viewport: { width: 390, height: 844 } });
      await context.route("**/*", route => route.request().url().startsWith(base + "/") ? route.continue() : route.abort());
      const p = await context.newPage();
      await p.goto(base + "/compare", { waitUntil: "networkidle" });
      const section = p.locator("#saved-comparisons");
      assert.equal(await section.locator("a").count(), 40);
      assert.equal(await section.locator("a:visible").count(), 12);
      await section.getByText("View 26 more head-to-heads").click();
      assert.equal(await section.locator("a:visible").count(), 38);
      await section.getByText("View 2 more written comparisons").click();
      assert.equal(await section.locator("a:visible").count(), 40);
      const search = section.getByLabel("Search existing comparisons");
      if (javaScriptEnabled) {
        await search.fill("  MONASH   ");
        const expected = pairs.filter(href => href.includes("monash")).length;
        assert.equal(await section.locator("a").count(), expected + 1);
        assert.ok((await section.locator("a").allTextContents()).every(value => value.toLowerCase().includes("monash")));
        await search.fill("none of these exist");
        assert.equal(await section.locator("a").count(), 0);
        await section.getByText("No matching comparisons.").waitFor();
        await section.getByRole("button", {name:"Clear"}).click();
        assert.equal(await section.locator("a").count(), 40);
        assert.equal(await section.locator("a:visible").count(), 12);
        assert.equal(await p.getByLabel("Search universities to compare").inputValue(), "");
      } else {
        assert.ok(await search.isDisabled());
      }
      assert.ok(await section.evaluate(el => el.scrollWidth <= el.clientWidth + 2));
      await p.setViewportSize({ width: 1280, height: 900 });
      assert.ok(await section.evaluate(el => el.scrollWidth <= el.clientWidth + 2));
      console.log(javaScriptEnabled ? "Hydrated search, reveal/reset, separate university picker, both viewports passed" : "No-JS native reveal, all links accessible, both viewports passed");
      await context.close();
    }
  } finally { await browser.close(); }
}
