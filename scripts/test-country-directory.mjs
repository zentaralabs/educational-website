import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";

const base = process.env.COUNTRY_DIRECTORY_TEST_URL ?? "http://127.0.0.1:3212";
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
const expected = [...readFileSync("src/lib/origin-countries.ts", "utf8").matchAll(/^    slug: "([^"]+)",/gm)].map((m) => m[1]).sort();
const screenshotDir = process.env.COUNTRY_DIRECTORY_SCREENSHOT_DIR ?? "/tmp";
mkdirSync(screenshotDir, { recursive: true });
const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), args: ["--no-sandbox"] });
try {
  const noJs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 1000 } });
  await noJs.route("**/*", (route) => route.request().url().startsWith(base) ? route.continue() : route.abort());
  const staticPage = await noJs.newPage();
  const res = await staticPage.goto(base + "/international");
  assert.equal(res.status(), 200);
  const canonical = await staticPage.locator("link[rel=canonical]").getAttribute("href");
  assert.equal(new URL(canonical).pathname, "/international");
  const hrefs = await staticPage.locator('main a[href^="/international/"]').evaluateAll((links) => [...new Set(links.map((a) => a.getAttribute("href").split("/").at(-1)))].sort());
  assert.deepEqual(hrefs, expected, "all previous country links in server-rendered HTML");
  const schema = await staticPage.locator('script[type="application/ld+json"]').evaluateAll((scripts) => scripts.map((s) => JSON.parse(s.textContent)));
  const list = schema.find((x) => x["@type"] === "ItemList");
  assert.deepEqual(list.itemListElement.map((item) => new URL(item.url ?? item.item.url ?? item.item).pathname.split("/").at(-1)).sort(), expected);
  await noJs.close();
  for (const width of [320, 390, 1280]) {
    const ctx = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 1040 } });
    await ctx.route("**/*", (route) => route.request().url().startsWith(base) ? route.continue() : route.abort());
    const page = await ctx.newPage();
    await page.goto(base + "/international");
    await page.getByRole("button", { name: "Decline", exact: true }).click();
    const search = page.getByRole("searchbox", { name: "Search countries" });
    await search.fill("nepal");
    await page.getByRole("status").filter({hasText:"1 guide"}).waitFor();
    assert.equal(await page.locator('main a[href^="/international/"]').count(), 1);
    assert.equal(await page.getByRole("link", { name: "Study in Australia from Nepal" }).getAttribute("href"), "/international/nepal");
    await search.fill("zzzz");
    await page.getByText("No country guide matches your search.").waitFor();
    await page.getByRole("button", { name: "Show all countries" }).click();
    await page.getByRole("status").filter({hasText:`${expected.length} guides`}).waitFor();
    assert.equal(await search.inputValue(), "");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, "no horizontal overflow");
    await page.evaluate(() => document.fonts.ready);
    const flags = page.locator('main img[src^="/flags/"]');
    assert.equal(await flags.count(), expected.length + 5);
    for (const flag of await flags.all()) {
      await flag.scrollIntoViewIfNeeded();
      await flag.evaluate(img => img.decode());
      assert.equal(await flag.evaluate(img=>img.complete && img.naturalWidth>0), true);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.mouse.move(0, 0);
    await page.screenshot({ path: `${screenshotDir}/WhereToApply-Country-Directory-${width}.png`, fullPage: width === 1280, animations: "disabled" });
    assert.equal(await page.locator('main img[src^="/photos/"]').evaluate(img=>img.complete && img.naturalWidth>0), true, "hero image loads");
    console.log(`PASS ${width}px: filter, empty state, clear, image and layout`);
    await ctx.close();
  }
  console.log(`PASS SSR: ${expected.length} original country URLs and ItemList, canonical unchanged`);
} finally {
  await browser.close();
}
