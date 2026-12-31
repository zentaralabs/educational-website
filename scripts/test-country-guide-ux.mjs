import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import vm from "node:vm";
import { chromium } from "playwright";

function load(file) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText, { exports, require: specifier => {
    if (specifier === "@/lib/student-visa-charges") return load("src/lib/student-visa-charges.ts");
    if (specifier === "@/lib/country-study-costs") return load("src/lib/country-study-costs.ts");
    throw new Error(`Unexpected dependency ${specifier}`);
  } });
  return exports;
}
const { getOriginCountry } = load("src/lib/origin-countries.ts");
const baseURL = process.env.COUNTRY_GUIDE_TEST_URL ?? "http://127.0.0.1:3089";
assert.match(baseURL, /^http:\/\/127\.0\.0\.1:\d+$/);
const normalize = (text) => text.replace(/\s+/g, " ").trim();
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  // Prevent external network traffic or analytics during the isolated preview.
  await context.route("**/*", route => route.request().url().startsWith(baseURL + "/") ? route.continue() : route.abort());
  const page = await context.newPage();
  for (const country of ["bangladesh", "india", "nepal", "china", "myanmar", "malaysia", "bhutan", "nigeria"]) {
    const c = getOriginCountry(country);
    assert.ok(c, country);
    const response = await page.goto(baseURL + "/international/" + country, { waitUntil: "domcontentloaded" });
    assert.equal(response.status(), 200, country);
    assert.equal(await page.locator("h1").count(), 1);
    assert.match(await page.locator("h1").innerText(), new RegExp(c.name));
    assert.equal(await page.locator("link[rel=canonical]").getAttribute("href"), "https://www.wheretoapply.xyz/international/" + country);
    const nav = page.getByRole("navigation", { name: "On this page" });
    assert.ok(await nav.isVisible());
    const links = await nav.locator("a").evaluateAll(nodes => nodes.map(node => node.getAttribute("href")));
    for (const link of links) {
      assert.equal(await page.locator(link).count(), 1, country + " " + link);
      assert.ok(await page.locator(link).isVisible());
    }
    const applicationText = normalize(await page.locator("#applying").innerText());
    for (const paragraph of c.applying) assert.ok(applicationText.includes(normalize(paragraph)), country + " lost source paragraph: " + paragraph.slice(0, 50));
    const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
    const faq = scripts.map(x => JSON.parse(x)).find(x => x["@type"] === "FAQPage");
    assert.equal(faq.mainEntity.length, c.faq.length);
    for (const item of c.faq) assert.ok(faq.mainEntity.some(q => q.name === item.q && q.acceptedAnswer.text === item.a));
    assert.ok(await page.locator("#applying").evaluate(el => el.scrollWidth <= el.clientWidth + 2), country + " application section overflows");
    if (country === "bangladesh") {
      assert.equal(await page.locator("#applying ol > li").count(), 3);
      assert.equal(await page.locator("#agent-safety li").count(), 5);
      assert.ok(await page.getByRole("heading", { name: "Before you pay an education agent" }).isVisible());
      assert.ok(await page.getByRole("link", { name: "Australian High Commission: visa scam warnings" }).isVisible());
      assert.ok(await page.getByRole("heading", { name: "Why checking your agent matters" }).isVisible());
      assert.ok(await page.getByRole("heading", { name: "Official visa fraud warnings and response" }).isVisible());
      assert.equal(await page.locator("#applying details").count(), 0);
      assert.ok((await page.locator("#applying p").count()) > c.applying.length);
      await page.setViewportSize({ width: 1280, height: 900 });
      assert.ok(await page.locator("#applying").evaluate(el => el.scrollWidth <= el.clientWidth + 2));
      await page.setViewportSize({ width: 390, height: 844 });
    } else {
      assert.equal(await page.locator("#agent-safety").count(), 0);
    }
    console.log(country + ": actual route, source text, navigation anchors, canonical and FAQ schema passed");
  }
} finally {
  await browser.close();
}
