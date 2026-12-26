import assert from "node:assert/strict";
import { chromium } from "playwright";

// Run against a local Next preview using NEXT_PUBLIC_GA_MEASUREMENT_ID=G-FIXTURE and NEXT_PUBLIC_GA_PRIVACY_READY=true.
// All Google tag and analytics requests are intercepted; never sends test traffic.
const base = process.env.TEST_BASE_URL;
assert.ok(base && /^http:\/\/127\.0\.0\.1:\d+$/.test(base), "loopback-only");
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  let requests = 0;
  await page.route("**/*", async route => {
    if (route.request().url().startsWith(base + "/")) return route.continue();
    return route.abort();
  });
  await page.route(/https:\/\/[^/]*(googletagmanager\.com|google-analytics\.com)\//, async route => {
    requests++;
    await route.fulfill({ status: 200, contentType: "application/javascript", body: "/* isolated test tag */" });
  });
  await page.goto(base + "/privacy", { waitUntil: "networkidle" });
  assert.equal(requests, 0, "No measurement before choice");
  assert.equal(await page.locator("#wta-ga4").count(), 0);
  await page.getByRole("button", {name:"Decline",exact:true}).click();
  await page.getByText("Current choice: Analytics declined").waitFor();
  assert.equal(requests, 0, "Declining loads no tag");
  await page.reload({waitUntil:"networkidle"});
  assert.equal(requests, 0, "Stored decline survives reload");
  await page.getByRole("button", {name:"Allow analytics"}).click();
  await page.locator("#wta-ga4").waitFor({state:"attached"});
  await page.waitForFunction(() => !!window.gtag);
  await page.waitForLoadState("networkidle");
  assert.equal(requests, 1);
  const commands = await page.evaluate(() => window.dataLayer.map(x => Array.from(x)));
  assert.equal(commands[0][0], "consent");
  assert.equal(commands[0][2].analytics_storage, "denied");
  assert.equal(commands[0][2].ad_personalization, "denied");
  assert.equal(commands[1][2].analytics_storage, "granted");
  assert.equal(commands[1][2].ad_storage, "denied");
  assert.ok(commands.some(x => x[0]==="config" && x[1]==="G-FIXTURE"));
  await page.getByRole("link", {name:"WAM calculator",exact:true}).click();
  await page.waitForURL("**/wam-calculator");
  await page.getByRole("textbox", {name:"Subject 1 name"}).fill("Example");
  const calculatorEvent = await page.evaluate(() => Array.from(window.dataLayer.find(x => x[0] === "event" && x[1] === "calculator_used")));
  assert.deepEqual(calculatorEvent[2], {calculator:"wam", page_location:"https://www.wheretoapply.xyz/wam-calculator", page_title:"/wam-calculator", page_referrer:"", ignore_referrer:true, send_to:"G-FIXTURE"});
  assert.ok(!JSON.stringify(calculatorEvent).includes("Example"));
  await page.getByRole("link", {name:"Cookie preferences",exact:true}).click();
  await page.waitForURL("**/privacy#cookie-preferences");
  await page.getByRole("button", {name:"Decline analytics"}).click();
  assert.equal(await page.evaluate(() => window["ga-disable-G-FIXTURE"]), true);
  assert.ok(await page.evaluate(() => window.dataLayer.some(x => x[0] === "consent" && x[1] === "update" && x[2].analytics_storage === "denied")));
  const prior = await page.evaluate(() => window.dataLayer.filter(x => x[0] === "event").length);
  await page.getByRole("link", {name:"WAM calculator",exact:true}).click();
  await page.waitForURL("**/wam-calculator");
  await page.getByRole("textbox", {name:"Subject 1 name"}).fill("Declined example");
  assert.equal(await page.evaluate(() => window.dataLayer.filter(x => x[0] === "event").length), prior);
  await page.getByRole("link", {name:"Cookie preferences",exact:true}).click();
  await page.waitForURL("**/privacy#cookie-preferences");
  await page.getByRole("button", {name:"Allow analytics"}).click();
  assert.equal(await page.evaluate(() => window["ga-disable-G-FIXTURE"]), true, "Fragment pages remain suppressed after consent");
  await page.getByRole("link", {name:"WAM calculator",exact:true}).click();
  await page.waitForURL("**/wam-calculator");
  await page.waitForFunction(() => window["ga-disable-G-FIXTURE"] === false);
  assert.equal(await page.locator("#wta-ga4").count(), 1, "Repeated acceptance does not duplicate the tag");
  assert.equal(requests, 1);
  await page.getByRole("link", {name:"Cookie preferences",exact:true}).click();
  await page.waitForURL("**/privacy#cookie-preferences");
  await page.getByRole("button", {name:"Decline analytics"}).click();
  await page.reload({waitUntil:"networkidle"});
  assert.equal(await page.locator("#wta-ga4").count(),0);
  assert.equal(requests,1,"Revoked preference prevents tag on reload");
  console.log("Mobile privacy page: no pre-consent tag, stored decline, explicit accept, revoke, re-accept and reload verified.");
} finally {
  await browser.close();
}
