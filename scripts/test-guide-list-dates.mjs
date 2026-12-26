import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const rows = [
  ["recent-a", "A long guide title about writing a university application and personal statement", "how-to", "2026-09-07T00:00:00Z", "2026-12-24"],
  ["recent-b", "Country overview", "country-guide", "2026-09-06T00:00:00Z", null],
  ["recent-c", "Third guide", "how-to", "2026-09-05T00:00:00Z", "invalid"],
  ["recent-d", "Language preparation", "test-prep", "2026-09-04T00:00:00Z", "2026-10-01T00:00:00Z"],
  ["older-but-checked", "Older guide checked more recently", "how-to", "2026-09-03T00:00:00Z", "2026-12-25"],
].map(([slug, title, category, created_at, last_verified_at]) => ({ slug, title, category, created_at, last_verified_at, excerpt: null, country: null }));

let guideRequests = 0;
const fixture = createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  if (url.pathname !== "/rest/v1/guides") {
    res.writeHead(404).end();
    return;
  }
  assert.equal(url.searchParams.get("order"), "created_at.desc");
  assert.equal(url.searchParams.get("status"), "eq.published");
  assert.equal(url.searchParams.get("category"), "neq.comparison");
  assert.ok(url.searchParams.get("select").includes("last_verified_at"));
  guideRequests++;
  res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(rows));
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
      const response = await fetch(baseURL + "/guides", { signal: AbortSignal.timeout(2500) });
      if (response.ok) { ready = true; break; }
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  assert.ok(ready, log);
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.route("**/*", route => route.request().url().startsWith(baseURL + "/") ? route.continue() : route.abort());
  const response = await page.goto(baseURL + "/guides");
  assert.equal(response.status(), 200);
  assert.equal(await page.locator("link[rel=canonical]").getAttribute("href"), "https://www.wheretoapply.xyz/guides");
  const recent = page.getByRole("heading", { name: "Recently added" }).locator("..");
  assert.deepEqual(await recent.locator("li a").evaluateAll(nodes => nodes.map(n => n.getAttribute("href"))), rows.slice(0, 4).map(row => "/guides/" + row.slug));
  const first = recent.locator("li").nth(0);
  assert.match(await first.innerText(), /Added Sep 7, 2026/);
  assert.match(await first.innerText(), /Last checked Dec 24, 2026/);
  assert.equal(await first.locator("time").nth(1).getAttribute("datetime"), "2026-12-24");
  for (const index of [1, 2]) {
    const row = recent.locator("li").nth(index);
    assert.match(await row.innerText(), /No check date recorded/);
    assert.equal(await row.locator("time").count(), 1);
    assert.doesNotMatch(await row.innerText(), /Invalid Date|Last checked/);
  }
  assert.match(await recent.locator("li").nth(3).innerText(), /Last checked Oct 1, 2026/);
  assert.ok(await recent.evaluate(el => el.scrollWidth <= el.clientWidth + 2));
  await page.setViewportSize({ width: 1280, height: 900 });
  assert.ok(await recent.evaluate(el => el.scrollWidth <= el.clientWidth + 2));
  // Existing guide filter and search still work; the added strip remains chronological.
  await page.getByRole("tab", { name: /Test prep/i }).click();
  assert.ok(await page.locator("main .post-card").filter({ hasText: "Language preparation" }).isVisible());
  await page.getByRole("searchbox", { name: "Search guides" }).fill("Older guide");
  assert.ok(await page.locator("main .post-card").filter({ hasText: "Older guide checked more recently" }).isVisible());
  assert.equal(await page.locator("main .post-card").count(), 1);
  assert.ok(guideRequests >= 1);
  console.log("Actual guide-list route: dates, missing check dates, original ordering, canonical, filters/search, mobile and desktop fit passed.");
} finally {
  if (browser) await browser.close();
  next.kill("SIGTERM");
  fixture.close();
}
