import assert from "node:assert/strict";
import { chromium } from "playwright";
import ts from "typescript";
import { readFileSync } from "node:fs";
const compiled = ts.transpileModule(readFileSync(new URL("../src/lib/analytics-privacy.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { safeAnalyticsPage, safeAnalyticsEvent } = await import("data:text/javascript;base64," + Buffer.from(compiled).toString("base64"));
assert.deepEqual(safeAnalyticsEvent("calculator_used", {calculator:"cost", email:"test@example.invalid"}), {calculator:"cost"});
assert.deepEqual(safeAnalyticsEvent("apply_click", {location:"program_page", university:"arbitrary", program:"unknown"}), {location:"program_page"});
assert.equal(safeAnalyticsEvent("quiz_completed", {matches:1}), null);
assert.equal(safeAnalyticsEvent("email_signup", {source:"test@example.invalid"}), null);
assert.equal(safeAnalyticsEvent("constructor", {}), null);
assert.equal(safeAnalyticsPage(new URL("https://www.wheretoapply.xyz/search?q=test@example.invalid")), null);
assert.equal(safeAnalyticsPage(new URL("https://www.wheretoapply.xyz/universities/opaque-name/programs/opaque-program")).page_location, "https://www.wheretoapply.xyz/universities/:university/programs/:program");
console.log("PASS pure allowlist/event payload tests");
const site = process.env.ANALYTICS_TEST_URL;
assert.ok(site && /^http:\/\/127\.0\.0\.1:\d+$/.test(site), "loopback-only");
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
let scriptRequests = 0;
const external = [];
await context.route("**/*", async (route) => {
  const url = route.request().url();
  if (url.startsWith(site + "/")) return route.continue();
  if (url.startsWith("https://www.googletagmanager.com/gtag/js?id=G-FIXTURE")) {
    scriptRequests++;
    return route.fulfill({ contentType: "application/javascript", body: "window.fakeTagLoaded=true;" });
  }
  external.push(url);
  return route.abort();
});
const page = await context.newPage();
const commands = () => page.evaluate(() => (window.dataLayer || []).map(x => Array.from(x)));
const views = async () => (await commands()).filter(x => x[0] === "event" && x[1] === "page_view");
const disabled = () => page.evaluate(() => window["ga-disable-G-FIXTURE"]);
const waitViews = async n => {
  await page.waitForFunction(n => (window.dataLayer || []).filter(x => x[0] === "event" && x[1] === "page_view").length === n, n);
};
try {
  await page.goto(site + "/");
  await page.getByRole("button", {name: "Accept", exact: true}).waitFor();
  assert.equal(scriptRequests, 0, "no request before consent");
  await page.getByRole("button", {name: "Decline", exact: true}).click();
  assert.equal(scriptRequests, 0, "decline never loads tag");
  await page.goto(site + "/privacy");
  await page.getByRole("button", {name: "Allow analytics"}).click();
  if (process.env.ANALYTICS_EXPECT_GATE_OFF === "1") {
    await page.waitForTimeout(250);
    assert.equal(scriptRequests, 0);
    assert.deepEqual(await commands(), []);
    console.log("PASS default-disabled gate");
  } else {
    await waitViews(1);
    await page.waitForFunction(() => window.fakeTagLoaded === true);
    assert.equal(scriptRequests, 1);
    const initial = await commands();
    const config = initial.find(x => x[0] === "config");
    assert.equal(config[2].send_page_view, false);
    assert.equal(config[2].page_location, "https://www.wheretoapply.xyz/privacy");
    assert.equal(config[2].page_referrer, "");
    assert.equal(config[2].ignore_referrer, true);
    await page.getByRole("button", {name: "Allow analytics"}).click();
    assert.equal((await views()).length, 1, "repeated consent does not duplicate");
    // Next's documented native history integration updates router hooks.
    await page.evaluate(() => history.pushState(null, "", "/study"));
    await waitViews(2);
    await page.evaluate(() => history.pushState(null, "", "/study/arbitrary-person-name"));
    await waitViews(3);
    assert.equal((await views()).at(-1)[2].page_location, "https://www.wheretoapply.xyz/study/:subject");
    for (const path of [
      "/search?q=synthetic-person%40example.invalid",
      "/quiz/results?budget=123456&ielts=4.5",
      "/login?token=fixture-secrettoken",
      "/reset-password#access_token=fixture-secrettoken",
      "/admin/settings",
      "/contact",
      "/study?email=synthetic-person%40example.invalid",
      "/study#fixture-secrettoken",
    ]) {
      await page.evaluate(path => history.pushState(null, "", path), path);
      await page.waitForFunction(() => window["ga-disable-G-FIXTURE"] === true);
      assert.equal((await views()).length, 3, path);
    }
    const serialized = JSON.stringify(await commands());
    for (const secret of ["synthetic-person", "fixture-secrettoken", "123456", "arbitrary-person-name", "ielts=4.5"]) assert.ok(!serialized.includes(secret));
    await page.evaluate(() => history.pushState(null, "", "/privacy"));
    await waitViews(4);
    assert.equal(await disabled(), false);
    await page.getByRole("button", {name: "Decline analytics"}).click();
    assert.equal(await disabled(), true);
    assert.equal((await commands()).at(-1)[2].analytics_storage, "denied");
    await page.evaluate(() => history.pushState(null, "", "/about"));
    assert.equal((await views()).length, 4);
    // A full load of a query-bearing public page or private login stays inert
    // even with an already accepted stored preference.
    await page.evaluate(() => localStorage.setItem("cookie-consent", "accepted"));
    for (const path of ["/about?email=synthetic-person%40example.invalid", "/login?token=fixture-secrettoken", "/search?q=synthetic-person%40example.invalid"]) {
      await page.goto(site + path, {waitUntil: "domcontentloaded"});
      await page.waitForFunction(() => window["ga-disable-G-FIXTURE"] === true);
      assert.deepEqual(await commands(), []);
      assert.equal(scriptRequests, 1);
    }
    assert.equal(external.length, 0, "unexpected external request");
    console.log("PASS consent, default config, sanitized page view, taxonomy, private/query/fragment suppression, duplicate guard, revoke, direct loads");
  }
} finally { await browser.close(); }
