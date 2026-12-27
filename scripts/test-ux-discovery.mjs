import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { load } from "cheerio";
import { chromium } from "playwright";

const base = process.env.UX_TEST_URL;
const fixture = process.env.UX_FIXTURE_URL;
assert.match(base ?? "", /^http:\/\/127\.0\.0\.1:\d+$/);
assert.match(fixture ?? "", /^http:\/\/127\.0\.0\.1:\d+$/);
const subject = "/study/information-technology";
const screenshots = process.env.UX_SCREENSHOTS;
const gzipBytes = value => gzipSync(value).length;

async function measure(path) {
  const response = await fetch(base + path);
  assert.equal(response.status, 200, path);
  const html = await response.text();
  const $ = load(html);
  const canonical = new URL(path, "https://www.wheretoapply.xyz").href;
  assert.equal(new URL($('link[rel=canonical]').attr("href")).href, canonical);
  const scripts = [...new Set($("script[src]").map((_, el) => $(el).attr("src")).get())];
  let jsRaw = 0;
  let jsGzip = 0;
  for (const src of scripts) {
    assert.ok(src.startsWith("/_next/static/"), src);
    const asset = await fetch(base + src);
    assert.ok(asset.ok, src);
    const bytes = Buffer.from(await asset.arrayBuffer());
    jsRaw += bytes.length;
    jsGzip += gzipBytes(bytes);
  }
  if (path === "/") {
    const navLinks = $("nav[aria-label='Main navigation'] a").map((_, node) => $(node).attr("href")).get();
    for (const link of ["/universities", "/study", "/scholarships", "/deadlines", "/compare", "/visas", "/occupations", "/cost-calculator", "/guides", "/blog", "/quiz", "/search"]) {
      assert.ok(navLinks.includes(link), "crawl-visible nav href " + link);
    }
    assert.equal($('img[src="/photos/student-library-384.webp"]').attr("loading"), "lazy");
    assert.equal($('img[src="/photos/student-library-384.webp"]').attr("width"), "950");
    assert.equal($('img[src="/photos/student-library-384.webp"]').attr("height"), "535");
    assert.equal($('footer a[href="/photo-credits"]').length, 1);
  } else {
    assert.notEqual($("meta[name=robots]").attr("content"), "noindex, follow");
    const links = $("#compare-programs > ul > li h3 a, #compare-programs .subject-nojs-directory li > a").map((_, node) => $(node).attr("href")).get();
    assert.equal(links.length, 66);
    assert.ok(links.some(link => link.endsWith("#programs")));
    assert.ok(links.some(link => link.includes("/programs/fixture-course-")));
  }
  console.log(JSON.stringify({ route: path, htmlRaw: Buffer.byteLength(html), htmlGzip: gzipBytes(html), scripts: scripts.length, jsRaw, jsGzip }));
}

await measure("/");
await measure(subject);
const browser = await chromium.launch({ headless: true });
let runtimeErrors = [];
let requests = [];
let external = [];
async function localContext(viewport, deviceScaleFactor = 1) {
  const context = await browser.newContext({ viewport, deviceScaleFactor });
  await context.route("**/*", route => {
    const url = route.request().url();
    if (url.startsWith(base + "/")) return route.continue();
    external.push(url);
    return route.abort();
  });
  const page = await context.newPage();
  page.on("pageerror", error => runtimeErrors.push(error.message));
  page.on("request", request => requests.push(request.url()));
  return { context, page };
}
async function loadHome(page) {
  await page.goto(base, { waitUntil: "networkidle" });
  const decline = page.getByRole("button", { name: "Decline", exact: true });
  if (await decline.isVisible()) {
    await decline.click();
    await decline.waitFor({state:"hidden"});
  }
  assert.equal(await page.locator("h1").count(), 1);
}
async function fit(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2));
}
async function loadPhoto(page, device) {
  const photo = page.locator('img[src="/photos/student-library-384.webp"]');
  await photo.scrollIntoViewIfNeeded();
  await photo.evaluate(image => image.decode());
  const currentSrc = await photo.evaluate(image => image.currentSrc);
  assert.ok(currentSrc.startsWith(base + "/photos/student-library-"));
  const asset = await fetch(currentSrc);
  assert.ok(asset.ok);
  const bytes = (await asset.arrayBuffer()).byteLength;
  assert.ok(bytes <= 32346);
  assert.match(await photo.getAttribute("alt"), /smiling student.*books.*laptop/i);
  assert.equal(await photo.getAttribute("loading"), "lazy");
  assert.equal(await page.locator('footer a[href="/photo-credits"]').count(), 1);
  const result = await fetch(base + "/photo-credits");
  assert.equal(result.status, 200);
  const credits = load(await result.text());
  assert.match(credits("#student-library").text(), /Yan Krukau/);
  assert.match(credits("#student-library").text(), /illustrative/i);
  assert.equal(credits('#student-library a[href="https://www.pexels.com/license/"]').length, 1);
  console.log(JSON.stringify({ device, image: new URL(currentSrc).pathname, bytes }));
}
try {
  // Desktop and 1024px breakpoint: keyboard/open/close and bounds.
  let {context, page} = await localContext({ width: 1440, height: 900 });
  await loadHome(page);
  for (const width of [1440, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    await fit(page);
    const nav = page.getByRole("navigation", { name: "Main navigation" });
    const study = nav.getByRole("button", { name: "Study", exact: true });
    await study.click();
    const panelID = await study.getAttribute("aria-controls");
    const panel = page.locator("[id=" + JSON.stringify(panelID) + "]");
    await panel.getByText("Find your course", { exact: true }).waitFor({ state: "visible" });
    const studyLink = panel.getByRole("link", { name: /Courses by subject/ });
    assert.equal(await studyLink.getAttribute("href"), "/study");
    const box = await panel.boundingBox();
    assert.ok(box.x >= -1 && box.x + box.width <= width + 1, "desktop panel bounds " + width);
    if (screenshots && width === 1440) await panel.screenshot({path: screenshots + "/desktop-grouped-navigation.png"});
    await page.keyboard.press("Escape");
    assert.equal(await study.getAttribute("aria-expanded"), "false");
    assert.ok(await study.evaluate(el => document.activeElement === el));
    await study.click();
    await page.locator("h1").click();
    assert.equal(await study.getAttribute("aria-expanded"), "false");
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await loadPhoto(page, "desktop");
  if (screenshots) await page.locator('img[src="/photos/student-library-384.webp"]').locator("..").screenshot({path: screenshots + "/homepage-student-photo.png"});
  await context.close();

  // Mobile disclosure menu, exclusive groups and focus restoration.
  ({context, page} = await localContext({ width: 390, height: 844 }, 2));
  await loadHome(page);
  await fit(page);
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  const mobile = nav.getByRole("button", { name: "Open navigation menu" });
  await mobile.click();
  const studySummary = nav.locator("summary").filter({hasText: /^Study$/});
  const workSummary = nav.locator("summary").filter({hasText: /^Work & visas$/});
  await studySummary.click();
  await studySummary.locator("..").getByText("Find your course", { exact: true }).waitFor({ state: "visible" });
  await workSummary.click();
  assert.equal(await studySummary.locator("..").getAttribute("open"), null);
  await workSummary.locator("..").getByText("Explore visas", { exact: true }).waitFor({ state: "visible" });
  if (screenshots) await nav.locator("details[open]").screenshot({path: screenshots + "/mobile-grouped-navigation.png"});
  await page.keyboard.press("Escape");
  assert.equal(await mobile.getAttribute("aria-expanded"), "false");
  assert.ok(await mobile.evaluate(el => document.activeElement === el));
  await loadPhoto(page, "mobile DPR2");
  await fit(page);

  // Course discovery initial cards, filter integrity, selection persistence,
  // four-course cap, bounded pagination and catalogue-only link.
  await page.goto(base + subject, { waitUntil: "networkidle" });
  const section = page.locator("#compare-programs");
  const cards = section.locator(":scope > ul > li");
  assert.equal(await cards.count(), 12);
  await section.getByRole("searchbox",{name:"Search courses"}).fill("Fixture Range Course");
  assert.ok(await cards.filter({hasText:"Fixture Range Course"}).isVisible());
  await section.getByRole("searchbox",{name:"Search courses"}).fill("Fixture Catalogue Course");
  assert.ok(await cards.filter({hasText:"Fixture Catalogue Course"}).getByRole("link", { name: /University catalogue/ }).isVisible());
  await section.getByRole("button",{name:"Clear filters"}).click();
  await section.getByRole("button", { name: /Show 12 more programs/ }).click();
  assert.equal(await cards.count(), 24);
  const beforeInteraction = (await (await fetch(fixture + "/metrics")).json()).filter(r=>r.subject==="eq.information-technology").length;
  const buttons = section.getByRole("button", {name:/Add to comparison:/});
  for(let i=0;i<4;i++) await buttons.first().click();
  assert.ok(await section.getByText("4 of 4 selected").isVisible());
  assert.equal(await section.getByRole("button", {name:/Add to comparison:/}).first().isDisabled(), true);
  await section.getByRole("button", {name:"Compare selected"}).click();
  const comparison = section.getByRole("table", {name:"Selected courses compared side by side"});
  assert.ok(await comparison.isVisible());
  await fit(page);
  const search = section.getByRole("searchbox", {name:"Search courses"});
  await search.fill("Fixture Unconfirmed Associate");
  assert.ok([1, 5].includes(await cards.count()), "one-guard or five-guard fixture");
  for (const card of await cards.all()) {
    assert.match(await card.innerText(), /Standalone international admission and fees not confirmed/);
    assert.doesNotMatch(await card.innerText(), /16,000|24,000|6\.5|2 years/);
  }
  assert.ok(await section.getByText("4 of 4 selected").isVisible());
  await section.getByRole("button", {name:"Table",exact:true}).click();
  assert.ok(await section.getByRole("table",{name:/Comparison of/}).isVisible().catch(()=>false) || await section.locator(":scope > div[aria-label='Scrollable course comparison'] table").isVisible());
  assert.ok(await section.getByText("4 of 4 selected").isVisible());
  await section.getByRole("button", {name:"Clear shortlist"}).click();
  assert.ok(await section.getByText("0 of 4 selected").isVisible());
  await section.getByRole("button", {name:"Cards",exact:true}).click();
  await search.clear();
  await section.getByLabel("Maximum listed fee (AUD)").selectOption("20000");
  assert.equal(await cards.count(), 1);
  assert.match(await cards.first().innerText(), /Fixture Catalogue Course/);
  await section.getByRole("button",{name:"Clear filters"}).click();
  await section.getByLabel("Degree level").selectOption("Postgraduate");
  assert.ok((await cards.count()) <= 12);
  await section.getByRole("button",{name:"Clear filters"}).click();
  await fit(page);
  if (screenshots) await cards.first().screenshot({path: screenshots + "/mobile-course-card.png"});
  await page.setViewportSize({width:1280,height:900});
  await fit(page);
  await page.setViewportSize({width:390,height:844});
  assert.equal((await (await fetch(fixture + "/metrics")).json()).filter(r=>r.subject==="eq.information-technology").length,beforeInteraction,"filters and comparison don't query fixture");
  assert.equal(requests.some(url=>new URL(url).pathname.startsWith("/universities/fixture-")),false,"no speculative course/university route prefetch");

  // Existing site-search entry point remains usable from the homepage.
  await page.goto(base,{waitUntil:"networkidle"});
  const siteSearch=page.getByRole("textbox",{name:"Search universities, courses, visas, scholarships and guides"});
  await siteSearch.fill("information technology");
  await siteSearch.press("Enter");
  await page.waitForURL(/\/search\?q=information%20technology/);
  assert.ok(await page.getByRole("link",{name:/Information Technology/}).first().isVisible());
  await fit(page);
  await context.close();
  assert.deepEqual(runtimeErrors,[]);
  assert.deepEqual(external,[]);
  console.log("Local fixture homepage, grouped nav, responsive image, subject cards/table/shortlist, filters, crawl links, canonicals, search and no external/subject-interaction backend requests verified.");
} finally {
  await browser.close();
}
