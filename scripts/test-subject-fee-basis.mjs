import assert from "node:assert/strict";
import { load } from "cheerio";
import { chromium } from "playwright";

const base = process.env.UX_TEST_URL;
const fixture = process.env.UX_FIXTURE_URL;
assert.match(base ?? "", /^http:\/\/127\.0\.0\.1:\d+$/);
assert.match(fixture ?? "", /^http:\/\/127\.0\.0\.1:\d+$/);
const expectPhoto = process.env.UX_EXPECT_CONTEXT_PHOTO === "1";
const subject = "/study/information-technology";
const generic = "/study/fixture-subject";
const links = [
  "https://immi.homeaffairs.gov.au/visas/working-in-australia/skill-occupation-list",
  "https://immi.homeaffairs.gov.au/visas/working-in-australia/skillselect/expression-of-interest",
  "https://immi.homeaffairs.gov.au/visas/working-in-australia/skills-assessment",
];
const normalized = text => text.replace(/\s+/g, " ").trim();

async function inspect(path) {
  const response = await fetch(base + path);
  assert.equal(response.status, 200, path);
  const $ = load(await response.text());
  assert.equal(new URL($("link[rel=canonical]").attr("href")).pathname, path);
  const desc = $("meta[name=description]").attr("content");
  assert.match(desc, /catalogued/i);
  assert.match(desc, /listed tuition/i);
  assert.doesNotMatch(desc, /cheapest|\/yr|\/year|pathway to permanent residence/i);
  const text = normalized($("main").text());
  assert.doesNotMatch(text, /tuition from|cheapest tuition|leads nowhere for migration|tuition \/ yr|annual budget/i);
  assert.match(text, /A course or university alone does not determine visa eligibility, and rules can change/i);
  for (const link of links) assert.ok($("main a").toArray().some(el => $(el).attr("href") === link), link);
  if (path === "/study") {
    assert.equal($("main a[href='/study/information-technology']").length, 1);
    assert.doesNotMatch(text, /(?:A\$|AUD)\s*\d|\/yr/);
    assert.match(text, /Check current international availability with the provider/);
    assert.equal($('img[src="/photos/campus-books-384.webp"]').length, expectPhoto ? 1 : 0);
  } else {
    assert.match(desc, /fee period may vary/i);
    assert.match(text, /fee period with the provider/);
    assert.match(text, /not a budget estimate/);
    assert.match(text, /unavailable or unconfirmed/);
    assert.equal($("main > dl > div").length, 2);
    assert.ok($("#compare-programs h3 a").length > 0);
    if (path === generic) {
      assert.match($("meta[name=robots]").attr("content"), /noindex/i);
      assert.match(text, /Our catalogue includes 6 Fixture Subject programs/);
    } else {
      assert.doesNotMatch($("meta[name=robots]").attr("content") ?? "", /noindex/i);
      const schema = $('script[type="application/ld+json"]').map((_, e) => JSON.parse($(e).text())).get();
      const courses = schema.find(item => item["@type"] === "ItemList");
      assert.ok(courses);
      assert.ok(courses.itemListElement.every(e => e.item.description.startsWith("Catalogued ")));
    }
  }
  console.log(path, "catalogue wording, safe metadata, canonical and migration sources passed");
}
await inspect("/study");
await inspect(subject);
await inspect(generic);

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  const external = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/*", route => {
    if (route.request().url().startsWith(base + "/")) return route.continue();
    external.push(route.request().url());
    return route.abort();
  });
  const fit = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2));
  await page.goto(base + "/study", { waitUntil: "networkidle" });
  const decline = page.getByRole("button", { name: "Decline", exact: true });
  if (await decline.isVisible()) { await decline.click(); await decline.waitFor({state:"hidden"}); }
  await fit();
  if (expectPhoto) {
    const photo = page.locator('img[src="/photos/campus-books-384.webp"]');
    await photo.scrollIntoViewIfNeeded();
    await photo.evaluate(img => img.decode());
    assert.ok(await photo.locator("..").locator('a[href="/photo-credits#campus-books"]').isVisible());
    const credited = await fetch(base + "/photo-credits");
    const credits = load(await credited.text());
    assert.match(credits("#campus-books").text(), /Zen Chung/);
  }
  await page.setViewportSize({width:1280,height:900}); await fit();
  await page.setViewportSize({width:390,height:844});
  await page.goto(base + subject, { waitUntil: "networkidle" });
  const section = page.locator("#compare-programs");
  const cards = section.locator(":scope > ul > li");
  const search = section.getByRole("searchbox", {name:"Search courses"});
  const scoped = async () => (await (await fetch(fixture + "/metrics")).json()).filter(r=>r.subject==="eq.information-technology").length;
  const before = await scoped();
  assert.equal(await cards.count(),12);
  assert.ok(await section.locator(".subject-nojs-directory a").count() > 0);
  assert.equal(await section.locator(".subject-nojs-directory").isVisible(),false);
  await section.getByRole("button",{name:/Show 12 more programs/}).click();
  assert.equal(await cards.count(),24);
  await search.fill("Fixture Range Course");
  assert.equal(await cards.count(),1);
  assert.match(await cards.first().innerText(), /Listed tuition[\s\S]*A\$15,000[\s\S]*A\$32,000[\s\S]*Fee period may vary/);
  await cards.first().getByRole("button",{name:/Add to comparison/}).click();
  await search.fill("Fixture Catalogue Course");
  assert.equal(await cards.count(),1);
  assert.ok(await cards.first().getByRole("link",{name:/University catalogue/}).isVisible());
  await cards.first().getByRole("button",{name:/Add to comparison/}).click();
  await section.getByRole("button",{name:"Compare selected"}).click();
  const compare = section.getByRole("table",{name:"Selected courses compared side by side"});
  assert.ok(await compare.getByRole("row",{name:/Listed tuition \(fee period may vary\)/}).isVisible());
  await section.getByRole("button",{name:"Table",exact:true}).click();
  const table = section.locator('div[aria-label="Scrollable course comparison"] table');
  assert.ok(await table.getByRole("columnheader",{name:"Listed tuition"}).isVisible());
  assert.match(await table.innerText(), /Fee period may vary/);
  await section.getByRole("button",{name:"Clear shortlist"}).click();
  await section.getByRole("button",{name:"Cards",exact:true}).click();
  await search.fill("Fixture Unconfirmed Associate");
  assert.equal(await cards.count(),5);
  for(const card of await cards.all()){
    const text=await card.innerText();
    assert.match(text,/Standalone international admission and fees not confirmed/);
    assert.doesNotMatch(text,/16,000|24,000|6\.5|2 years/);
  }
  await search.fill("Fixture Missing Tuition");
  assert.equal(await cards.count(),1);
  assert.match(await cards.first().innerText(),/Listed tuition\s*[—]/);
  await search.clear();
  await section.getByLabel("Maximum listed fee (AUD)").selectOption("20000");
  assert.equal(await cards.count(),1);
  assert.match(await cards.first().innerText(),/Fixture Catalogue Course/);
  await section.getByRole("button",{name:"Clear filters"}).click();
  await fit();
  await page.setViewportSize({width:1280,height:900}); await fit();
  assert.equal(await scoped(),before,"Client comparisons or filters caused no new subject query");
  assert.deepEqual(errors,[]);
  assert.deepEqual(external,[]);
  const nojs = await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});
  const nojsPage = await nojs.newPage();
  await nojs.route("**/*", route => route.request().url().startsWith(base + "/") ? route.continue() : route.abort());
  await nojsPage.goto(base + subject);
  const remaining = nojsPage.locator("#compare-programs .subject-nojs-directory");
  assert.ok(await remaining.isVisible());
  assert.equal(await remaining.locator("li > a").count(),54);
  assert.equal(await nojsPage.locator("#compare-programs > ul > li h3 a").count(),12);
  assert.equal(await nojsPage.locator("#compare-programs").getByRole("searchbox").count(),0);
  await nojs.close();
  console.log("Both layouts: raw listed range, noncomparable-fee caution, 5 exact excluded records, missing fee, upper-range/AUD filter, catalogue link, shortlist, responsive/no extra data or runtime errors passed.");
} finally { await browser.close(); }
