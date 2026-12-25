import assert from "node:assert/strict";
import { chromium } from "playwright";

// Run against a local Next preview using NEXT_PUBLIC_GA_MEASUREMENT_ID=G-WTATEST123.
// All Google tag and analytics requests are intercepted; never sends test traffic.
const base = process.env.TEST_BASE_URL || "http://localhost:3075";
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  let requests = 0;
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
  assert.deepEqual(commands[1], ["consent","update",{analytics_storage:"granted"}]);
  assert.ok(commands.some(x => x[0]==="config" && x[1]==="G-WTATEST123"));
  await page.getByRole("link", {name:"WAM calculator",exact:true}).click();
  await page.waitForURL("**/wam-calculator");
  await page.getByRole("textbox", {name:"Subject 1 name"}).fill("Example");
  assert.ok(await page.evaluate(() => window.dataLayer.some(x => x[0] === "event" && x[1] === "calculator_used")));
  await page.getByRole("link", {name:"Cookie preferences",exact:true}).click();
  await page.waitForURL("**/privacy#cookie-preferences");
  await page.getByRole("button", {name:"Decline analytics"}).click();
  assert.equal(await page.evaluate(() => window["ga-disable-G-WTATEST123"]), true);
  assert.equal(await page.evaluate(() => Array.from(window.dataLayer.at(-1))[2].analytics_storage), "denied");
  const prior = await page.evaluate(() => window.dataLayer.filter(x => x[0] === "event").length);
  await page.getByRole("link", {name:"WAM calculator",exact:true}).click();
  await page.waitForURL("**/wam-calculator");
  await page.getByRole("textbox", {name:"Subject 1 name"}).fill("Declined example");
  assert.equal(await page.evaluate(() => window.dataLayer.filter(x => x[0] === "event").length), prior);
  await page.getByRole("link", {name:"Cookie preferences",exact:true}).click();
  await page.waitForURL("**/privacy#cookie-preferences");
  await page.getByRole("button", {name:"Allow analytics"}).click();
  assert.equal(await page.evaluate(() => window["ga-disable-G-WTATEST123"]), false);
  assert.equal(await page.locator("#wta-ga4").count(), 1, "Repeated acceptance does not duplicate the tag");
  assert.equal(requests, 1);
  await page.getByRole("button", {name:"Decline analytics"}).click();
  await page.reload({waitUntil:"networkidle"});
  assert.equal(await page.locator("#wta-ga4").count(),0);
  assert.equal(requests,1,"Revoked preference prevents tag on reload");
  console.log("Mobile privacy page: no pre-consent tag, stored decline, explicit accept, revoke, re-accept and reload verified.");
} finally {
  await browser.close();
}
