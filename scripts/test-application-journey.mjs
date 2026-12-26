import assert from "node:assert/strict";
import { load } from "cheerio";
import { APPLY_GUIDES } from "../src/lib/apply-guides.ts";

const baseURL = process.env.APPLICATION_GUIDE_TEST_URL ?? "http://127.0.0.1:3219";
assert.match(baseURL, /^http:\/\/127\.0\.0\.1:\d+$/);
const normalize = value => value.replace(/\s+/g, " ").trim();
const path = country => `${baseURL}/international/${country}/how-to-apply`;
const canonical = country => `https://www.wheretoapply.xyz/international/${country}/how-to-apply`;

for (const [country, guide] of Object.entries(APPLY_GUIDES)) {
  const response = await fetch(path(country), { redirect: "manual" });
  assert.equal(response.status, 200);
  const $ = load(await response.text());
  assert.equal($("h1").length, 1);
  assert.equal($("link[rel=canonical]").attr("href"), canonical(country));
  const main = normalize($("main").text());
  for (const intro of guide.intro) assert.ok(main.includes(normalize(intro)));
  assert.equal($('a[href^="#application-step-"]').length, guide.steps.length);
  for (const [i, step] of guide.steps.entries()) {
    const section = normalize($(`#application-step-${i + 1}`).text());
    assert.ok(section.includes(step.title));
    for (const paragraph of step.body) assert.ok(section.includes(normalize(paragraph)));
  }
  for (const link of $('a[href^="#application-"]').toArray()) {
    assert.equal($($(link).attr("href")).length, 1);
  }
  const documents = guide.documents.flatMap(group => group.items);
  assert.equal($("input[data-document]").length, documents.length);
  assert.deepEqual($('label[for^="document-"]').map((_, el) => normalize($(el).text())).get(), documents.map(normalize));
  assert.equal($("fieldset").length, guide.documents.length);
  for (const input of $("input[data-document]").toArray()) {
    const id = $(input).attr("id");
    assert.equal($(`label[for="${id}"]`).length, 1);
    assert.ok(!$(input).attr("name"));
  }
  for (const row of guide.timeline) {
    assert.ok(main.includes(normalize(row.when)));
    assert.ok(main.includes(normalize(row.task)));
  }
  for (const item of guide.pitfalls) assert.ok(main.includes(normalize(item)));
  const schemas = $('script[type="application/ld+json"]').map((_, el) => JSON.parse($(el).text())).get();
  const article = schemas.find(schema => schema["@type"] === "Article");
  assert.equal(article.dateModified, `${guide.lastVerified}T00:00:00Z`);
  const faq = schemas.find(schema => schema["@type"] === "FAQPage");
  assert.equal(faq.mainEntity.length, guide.faq.length);
  for (const item of guide.faq) {
    assert.ok(faq.mainEntity.some(q => q.name === item.q && q.acceptedAnswer.text === item.a));
  }
  for (const source of guide.sources) assert.ok($(`a[href="${source}"]`).length);
  console.log(country + ": SSR HTML, native labels, exact source content, navigation, canonical and schema passed");
}

if (process.env.APPLICATION_GUIDE_BROWSER_TEST === "1") {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {}),
  });
  try {
    for (const javascript of [false, true]) {
      const context = await browser.newContext({ javaScriptEnabled: javascript, viewport: { width: 390, height: 844 } });
      await context.route("**/*", route => route.request().url().startsWith(baseURL + "/") ? route.continue() : route.abort());
      const page = await context.newPage();
      for (const country of Object.keys(APPLY_GUIDES)) {
        await page.goto(path(country), { waitUntil: "domcontentloaded" });
        const checkbox = page.locator("input[data-document]").first();
        const docs = page.locator("#application-documents");
        assert.ok(await docs.evaluate(el => el.scrollWidth <= el.clientWidth + 2));
        await checkbox.check({ force: true });
        assert.ok(await checkbox.isChecked());
        if (javascript) {
          await page.getByText("1 of", { exact: false }).first().waitFor({state: "visible"});
          const remember = page.getByLabel("Remember checks on this device");
          const key = "wta:application-checklist:v1:" + country;
          assert.equal(await page.evaluate(key => localStorage.getItem(key), key), null);
          await remember.check();
          await page.reload({ waitUntil: "domcontentloaded" });
          await page.getByText("Saved on this device.").waitFor();
          assert.ok(await checkbox.isChecked());
          await page.getByRole("button", { name: "Reset checks" }).click();
          assert.ok(!(await checkbox.isChecked()));
          await remember.uncheck();
          assert.equal(await page.evaluate(key => localStorage.getItem(key), key), null);
        }
        await page.setViewportSize({width: 1280, height: 900});
        assert.ok(await docs.evaluate(el => el.scrollWidth <= el.clientWidth + 2));
        await page.emulateMedia({ media: "print" });
        assert.ok(await docs.isVisible());
        assert.ok(!(await page.locator("header").first().isVisible()));
        await page.emulateMedia({ media: "screen" });
        await page.setViewportSize({width: 390, height: 844});
        console.log(country + ": browser, " + (javascript ? "hydrated progress and opt-in storage" : "no JavaScript native checks") + ", mobile/desktop and print passed");
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
}
