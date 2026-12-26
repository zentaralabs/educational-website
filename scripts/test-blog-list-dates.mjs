import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const rows = [
  ["latest", "Newest published article with a long headline about student visas and Australian education costs", "2026-10-02T00:00:00Z", "2026-12-24", ["visa-news"]],
  ["missing-check", "Visa update without an editorial check date", "2026-10-01T00:00:00Z", null, ["visa-news"]],
  ["invalid-check", "Scholarship news", "2026-09-30T00:00:00Z", "invalid", ["scholarships"]],
  ["older-checked", "Earlier story with a newer check date", "2026-09-29T00:00:00Z", "2026-12-25", ["scholarships"]],
].map(([slug, title, published_at, last_verified_at, tags]) => ({ slug, title, published_at, last_verified_at, tags, excerpt: "Fixture post excerpt", word_count: 450, author: { name: "Fixture Author" } }));

let listRequests = 0;
let searchRequests = 0;
const fixture = createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  if (url.pathname !== "/rest/v1/blog_posts") {
    res.writeHead(404).end();
    return;
  }
  assert.equal(url.searchParams.get("status"), "eq.published");
  const tag = url.searchParams.get("tags");
  const data = tag ? rows.filter(row => row.tags.some(t => tag.includes(t))) : rows;
  const select = url.searchParams.get("select");
  if (req.method === "HEAD") {
    res.writeHead(200, { "content-range": "0-" + (data.length - 1) + "/" + data.length }).end();
    return;
  }
  if (select !== "tags") {
    assert.equal(url.searchParams.get("order"), "published_at.desc");
    assert.ok(select.includes("last_verified_at"), select);
    if (select.includes("word_count")) listRequests++;
    else searchRequests++;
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
  await page.route("**/*", route => route.request().url().startsWith(baseURL + "/") ? route.continue() : route.abort());
  const response = await page.goto(baseURL + "/blog");
  assert.equal(response.status(), 200);
  assert.equal(await page.locator("link[rel=canonical]").getAttribute("href"), "https://www.wheretoapply.xyz/blog");
  const links = page.locator("main a").filter({ has: page.locator("h3") });
  assert.deepEqual(await links.evaluateAll(nodes => nodes.map(n => n.getAttribute("href"))), rows.map(row => "/blog/" + row.slug));
  const first = page.locator('main a[href="/blog/latest"]');
  assert.match(await first.innerText(), /Latest/i);
  assert.match(await first.innerText(), /Visa news/i);
  assert.match(await first.innerText(), /Fixture Author/);
  assert.match(await first.innerText(), /2 min/);
  assert.match(await first.innerText(), /Published Oct 2, 2026/);
  assert.match(await first.innerText(), /Last checked Dec 24, 2026/);
  assert.equal(await first.locator("time").nth(1).getAttribute("datetime"), "2026-12-24");
  for (const slug of ["missing-check", "invalid-check"]) {
    const card = page.locator('main a[href="/blog/' + slug + '"]');
    assert.match(await card.innerText(), /No check date recorded/);
    assert.equal(await card.locator("time").count(), 1);
    assert.doesNotMatch(await card.innerText(), /Invalid Date|Last checked/);
  }
  assert.match(await page.locator('main a[href="/blog/older-checked"]').innerText(), /Last checked Dec 25, 2026/);
  for (const card of await links.all()) assert.ok(await card.evaluate(el => el.scrollWidth <= el.clientWidth + 2));
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const card of await links.all()) assert.ok(await card.evaluate(el => el.scrollWidth <= el.clientWidth + 2));

  // Search renders the same authentic dates; filters do not re-feature articles.
  await page.getByRole("searchbox", { name: "Search the blog" }).fill("Earlier story");
  const result = page.locator('main a[href="/blog/older-checked"]');
  await result.waitFor();
  assert.match(await result.innerText(), /Published Sep 29, 2026/);
  assert.match(await result.innerText(), /Last checked Dec 25, 2026/);
  await page.getByRole("searchbox", { name: "Search the blog" }).fill("");
  await page.getByRole("main").getByRole("link", { name: "Scholarships", exact: true }).click();
  await page.waitForURL("**/blog?tag=scholarships");
  const filtered = page.locator("main a").filter({ has: page.locator("h3") });
  assert.deepEqual(await filtered.evaluateAll(nodes => nodes.map(n => n.getAttribute("href"))), ["/blog/invalid-check", "/blog/older-checked"]);
  assert.doesNotMatch(await filtered.nth(0).innerText(), /Latest/i);
  assert.equal(await page.locator("link[rel=canonical]").getAttribute("href"), "https://www.wheretoapply.xyz/blog");
  assert.match(await page.locator('meta[name=robots]').getAttribute("content"), /noindex/);
  assert.ok(listRequests >= 1 && searchRequests >= 1);
  console.log("Actual blog index: publication and recorded-check dates, missing/invalid dates, chronological order, author/reading time/tag, search/filter, canonical, mobile and desktop fit passed.");
} finally {
  if (browser) await browser.close();
  next.kill("SIGTERM");
  fixture.close();
}
