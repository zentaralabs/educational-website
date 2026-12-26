import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const contributors = ["Dot", "Sage", "Atlas", "Nova", "Pixel", "Quinn", "Echo"];
const rows = [
  {
    slug: "historical-post",
    title: "A historical fixture article",
    meta_title: null,
    content: "Our original article body.\n\n## What changed?\n\nFixture answer.",
    excerpt: "Fixture post excerpt",
    tags: ["visa-news"],
    published_at: "2026-10-02T00:00:00Z",
    last_verified_at: "2026-12-24",
    word_count: 450,
    author: { name: "Roman Lama", bio: null, credentials: null },
    reviewed_by: null,
    source_urls: ["https://immi.homeaffairs.gov.au/"],
  },
  {
    slug: "reviewed-fixture",
    title: "A fixture with a recorded reviewer",
    meta_title: null,
    content: "A second article body.",
    excerpt: "Fixture excerpt",
    tags: ["visa-news"],
    published_at: "2026-09-01T00:00:00Z",
    last_verified_at: null,
    word_count: 200,
    author: { name: "Fixture original author", bio: null, credentials: null },
    reviewed_by: { name: "Fixture recorded reviewer" },
    source_urls: [],
  },
];
const fixtureRequests = [];
const fixture = createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  fixtureRequests.push({ path: url.pathname, method: req.method, query: url.searchParams.toString() });
  if (url.pathname !== "/rest/v1/blog_posts") {
    res.writeHead(404).end();
    return;
  }
  const slugFilter = url.searchParams.get("slug");
  const data = slugFilter ? rows.filter(row => slugFilter === "eq." + row.slug) : rows;
  if (req.method === "HEAD") {
    res.writeHead(200, { "content-range": "0-" + (data.length - 1) + "/" + data.length }).end();
    return;
  }
  res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(data));
});
await new Promise(resolve => fixture.listen(0, "127.0.0.1", resolve));
const fixtureURL = "http://127.0.0.1:" + fixture.address().port;
const frontend = createServer();
await new Promise(resolve => frontend.listen(0, "127.0.0.1", resolve));
const port = frontend.address().port;
await new Promise(resolve => frontend.close(resolve));
const baseURL = "http://127.0.0.1:" + port;
const next = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "dev", "--webpack", "--port", String(port), "--hostname", "127.0.0.1"], {
  env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1", NEXT_PUBLIC_SUPABASE_URL: fixtureURL, NEXT_PUBLIC_SUPABASE_ANON_KEY: "fixture-anon", NEXT_PUBLIC_SITE_URL: "https://www.wheretoapply.xyz" },
  stdio: ["ignore", "pipe", "pipe"],
});
let log = "";
next.stdout.on("data", data => { log += data; });
next.stderr.on("data", data => { log += data; });
let browser;
try {
  let ready = false;
  for (let i = 0; i < 45; i++) {
    try {
      const response = await fetch(baseURL + "/blog", { signal: AbortSignal.timeout(2500) });
      if (response.ok) { ready = true; break; }
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  assert.ok(ready, log);
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const browserErrors = [];
  page.on("pageerror", error => browserErrors.push(error.message));
  await page.route("**/*", route => route.request().url().startsWith(baseURL + "/") ? route.continue() : route.abort());
  async function goto(path) {
    const response = await page.goto(baseURL + path, { waitUntil: "domcontentloaded" });
    assert.equal(response.status(), 200, log);
    assert.equal(await page.locator("link[rel=canonical]").getAttribute("href"), "https://www.wheretoapply.xyz" + path);
  }
  async function checkFit(locator) {
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      assert.ok(await locator.evaluate(node => node.scrollWidth <= node.clientWidth + 2), "width " + width);
    }
    await page.setViewportSize({ width: 390, height: 844 });
  }
  const note = page.getByRole("complementary", { name: "AI-assisted editorial team" });
  async function checkNote() {
    assert.equal(await note.count(), 1);
    assert.ok(await note.isVisible());
    const text = await note.innerText();
    for (const name of contributors) assert.match(text, new RegExp("\\b" + name + "\\b"));
    assert.match(text, /AI assistants:/);
    assert.match(text, /not article-specific authors or reviewers/);
    assert.equal(await note.locator("a").getAttribute("href"), "/editorial-policy#editorial-team");
    assert.equal(await note.locator("img").count(), 0);
    await checkFit(note);
  }
  await goto("/blog");
  const decline = page.getByRole("button", { name: "Decline", exact: true });
  await page.waitForLoadState("networkidle");
  await decline.waitFor({ state: "visible", timeout: 10000 });
  await decline.click();
  await decline.waitFor({ state: "hidden", timeout: 5000 });
  await checkNote();
  assert.ok(await page.locator('a[href="/blog/historical-post"]').filter({ hasText: "Roman Lama" }).isVisible());
  assert.match(await page.locator('a[href="/blog/historical-post"]').innerText(), /Published by WhereToApply Editorial Team/);
  assert.match(await page.locator('a[href="/blog/historical-post"]').innerText(), /Original byline: Roman Lama/);
  assert.match(await page.locator('a[href="/blog/historical-post"]').innerText(), /Published Oct 2, 2026/);
  assert.match(await page.locator('a[href="/blog/historical-post"]').innerText(), /Last checked Dec 24, 2026/);
  const screenshots = process.env.EDITORIAL_TEAM_SCREENSHOTS;
  if (screenshots) {
    await note.screenshot({ path: screenshots + "/blog-team-mobile.png" });
    await page.locator('a[href="/blog/historical-post"]').screenshot({ path: screenshots + "/blog-credit-mobile.png" });
  }

  await page.getByRole("searchbox", { name: "Search the blog" }).fill("historical");
  assert.ok(await page.locator('a[href="/blog/historical-post"]').filter({ hasText: "Published by WhereToApply Editorial Team" }).isVisible());
  assert.match(await page.locator('a[href="/blog/historical-post"]').innerText(), /Last checked Dec 24, 2026/);
  await page.getByRole("searchbox", { name: "Search the blog" }).clear();

  await goto("/blog/historical-post");
  await checkNote();
  assert.equal(await page.getByText(/Reviewed by /).count(), 0);
  assert.ok(await page.locator("header").getByText("Original byline: Roman Lama", { exact: true }).isVisible());
  assert.ok(await page.locator("header").getByText("WhereToApply Editorial Team", { exact: true }).isVisible());
  assert.ok(await page.getByText("Our original article body.").isVisible());
  assert.ok(await page.locator('time[datetime="2026-10-02T00:00:00Z"]').isVisible());
  assert.ok(await page.locator('time[datetime="2026-12-24"]').isVisible());
  const schema = async () => {
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
    const article = blocks.map(JSON.parse).find(item => item["@type"] === "BlogPosting");
    assert.ok(article);
    assert.equal(article.author["@type"], "Person");
    assert.equal(article.datePublished, rows[0].published_at);
    assert.equal(article.dateModified, rows[0].last_verified_at);
    assert.equal(article.author.name, "Roman Lama");
    assert.ok(!Object.hasOwn(article, "reviewedBy"));
    assert.ok(!Object.hasOwn(article, "contributor"));
    return article;
  };
  assert.equal((await schema()).url, "https://www.wheretoapply.xyz/blog/historical-post");
  if (screenshots) {
    await note.screenshot({ path: screenshots + "/article-team-mobile.png" });
    await page.locator("header").filter({ has: note }).screenshot({ path: screenshots + "/article-header-mobile.png" });
  }

  await goto("/blog/reviewed-fixture");
  await checkNote();
  assert.ok(await page.getByText("Reviewed by Fixture recorded reviewer", { exact: true }).isVisible());
  assert.ok(await page.locator("header").getByText("Original byline: Fixture original author", { exact: true }).isVisible());
  const recordedSchema = (await page.locator('script[type="application/ld+json"]').allTextContents()).map(JSON.parse).find(item => item["@type"] === "BlogPosting");
  assert.equal(recordedSchema.author.name, "Fixture original author");
  assert.equal(recordedSchema.dateModified, rows[1].published_at);
  assert.ok(!Object.hasOwn(recordedSchema, "contributor"));

  await note.locator("a").click();
  await page.waitForURL(baseURL + "/editorial-policy#editorial-team");
  assert.equal(await page.locator("link[rel=canonical]").getAttribute("href"), "https://www.wheretoapply.xyz/editorial-policy");
  const heading = page.locator("#editorial-team");
  assert.ok(await heading.isVisible());
  assert.match(await heading.innerText(), /AI-assisted editorial team/);
  const roster = page.locator("#editorial-team + p + ul");
  assert.equal(await roster.locator("li").count(), contributors.length);
  for (const name of contributors) assert.ok(await roster.getByText(name + " (AI):", { exact: true }).isVisible());
  assert.match(await page.locator("#editorial-team + p").innerText(), /not separate human staff or professional advisers/);
  assert.match(await page.locator("#editorial-team + p + ul + p").innerText(), /institutional publisher credit, not a replacement for an original article byline/);
  assert.match(await page.locator("#editorial-team + p + ul + p + p").innerText(), /not a record of who authored, reviewed or verified a particular article/);
  await checkFit(roster);
  if (screenshots) await roster.screenshot({ path: screenshots + "/editorial-roles-mobile.png" });
  assert.deepEqual(browserErrors, [], "no runtime JavaScript errors in affected routes");
  assert.ok(fixtureRequests.length > 0);
  assert.ok(fixtureRequests.every(r => r.path === "/rest/v1/blog_posts"), "only existing blog endpoint queries");
  console.log("Real blog list, two article routes and policy: explicit AI role disclosure, original author/reviewer and date/schema preservation, link anchor, mobile/desktop fit, and no new data endpoint passed.");
} catch (error) {
  console.error(log);
  throw error;
} finally {
  await browser?.close();
  next.kill();
  await new Promise(resolve => fixture.close(resolve));
}
