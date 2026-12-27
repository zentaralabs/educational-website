import assert from "node:assert/strict";
import { createServer } from "node:http";
import { load } from "cheerio";
import { chromium } from "playwright";

// Synthetic catalogue reflects only the observed category counts, not real
// guide content. Run --serve-fixture on 127.0.0.1:34349, then an isolated Next
// dev on 127.0.0.1:3249 with the fixture Supabase URL and a dummy anon key.
const catalogue = [["how-to", 7], ["country-guide", 33], ["test-prep", 1]].flatMap(([category, count]) =>
  Array.from({length:count}, (_, i) => ({
    slug: `fixture-${category}-${i + 1}`,
    title: `Fixture ${category} guide ${i + 1}`,
    category,
    excerpt: `Synthetic example excerpt, not study or visa guidance.${category === "how-to" && i === 6 ? " Keywordonly." : ""}`,
    created_at: "2026-09-07",
    last_verified_at: i === 1 ? null : i === 2 ? "invalid" : "2026-12-24",
    country: category === "country-guide" ? {name:"Fixture origin", code:"ZZ", is_launched:true} : null,
  }))
);

if (process.argv.includes("--serve-fixture")) {
  createServer((request,response) => {
    if (request.method !== "GET" && request.method !== "HEAD") return response.writeHead(405).end();
    const pathname = new URL(request.url, "http://127.0.0.1").pathname;
    response.writeHead(200, {"content-type":"application/json"});
    response.end(request.method === "HEAD" ? undefined : JSON.stringify(pathname === "/rest/v1/guides" ? catalogue : []));
  }).listen(34349, "127.0.0.1");
} else {
  const base = process.env.GUIDES_TEST_URL ?? "http://127.0.0.1:3249";
  assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
  const response = await fetch(base + "/guides", {redirect:"manual"});
  assert.equal(response.status,200);
  const $ = load(await response.text());
  const paths = catalogue.map(g=>"/guides/"+g.slug);
  assert.equal($('link[rel=canonical]').attr("href"), "https://www.wheretoapply.xyz/guides");
  assert.deepEqual($("a.post-card").map((_,a)=>$(a).attr("href")).get(), paths);
  const recent = $("h2").filter((_,h)=>$(h).text()==="Recently added").parent();
  assert.deepEqual(recent.find("li a").map((_,a)=>$(a).attr("href")).get(), paths.slice(0,4));
  assert.match(recent.find("li").first().text(), /Added Sep 7, 2026.*Last checked Dec 24, 2026/);
  for (const i of [1,2]) assert.match(recent.find("li").eq(i).text(), /No check date recorded/);
  const itemList = $('script[type="application/ld+json"]').map((_,node)=>JSON.parse($(node).text())).get().find(x=>x["@type"]==="ItemList");
  assert.equal(itemList.itemListElement.length,41);
  for (const guide of catalogue) {
    const card = $("a.post-card").filter((_,a)=>$(a).attr("href")==="/guides/"+guide.slug);
    assert.ok(card.text().includes(guide.title));
    assert.ok(card.text().includes(guide.excerpt));
    if (guide.country) assert.ok(card.text().includes(guide.country.name));
  }
  console.log("SSR exact 41 guide links/title/excerpt/eyebrow, recent dates, missing dates, order, canonical/schema PASS");

  const browser = await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? {executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}: {})});
  try {
    for (const javaScriptEnabled of [false,true]) {
      const context=await browser.newContext({javaScriptEnabled,viewport:{width:390,height:844}});
      await context.route("**/*",route=>route.request().url().startsWith(base+"/")?route.continue():route.abort());
      const p=await context.newPage();
      await p.goto(base+"/guides",{waitUntil:"networkidle"});
      const b=p.locator("#guide-browser");
      const cards=b.locator("a.post-card");
      assert.equal(await cards.count(),41);
      assert.equal(await b.locator("a.post-card:visible").count(),13);
      await b.getByLabel("View 27 more guides in Country guide").click();
      assert.equal(await b.locator("a.post-card:visible").count(),40);
      await b.getByLabel("View 1 more guide in How-to").click();
      assert.equal(await b.locator("a.post-card:visible").count(),41);
      const search=b.getByRole("searchbox",{name:"Search guides"});
      if (javaScriptEnabled) {
        const country=b.getByRole("tab",{name:/Country guide/});
        await country.click();
        assert.equal(await cards.count(),33);
        assert.equal(await b.locator("a.post-card:visible").count(),12);
        await country.press("ArrowRight");
        assert.equal(await b.getByRole("tab",{name:/Test prep/}).getAttribute("aria-selected"),"true");
        assert.equal(await cards.count(),1);
        await search.fill("fixture");
        assert.equal(await cards.count(),41);
        assert.equal(await b.locator("a.post-card:visible").count(),12);
        await b.getByLabel("View 29 more guides in search results").click();
        assert.equal(await b.locator("a.post-card:visible").count(),41);
        await search.fill("country-guide guide 33");
        assert.equal(await cards.count(),1);
        assert.match(await cards.innerText(), /Fixture country-guide guide 33/);
        await search.fill("keywordonly");
        assert.equal(await cards.count(),1);
        assert.match(await cards.innerText(), /Keywordonly/);
        await search.fill("no matching catalogue title");
        assert.equal(await cards.count(),0);
        await b.getByText(/No guides match/).waitFor();
        await search.fill("");
        assert.equal(await cards.count(),1); // previously selected test prep survives search
        await b.getByRole("tab",{name:/^All/}).click();
        assert.equal(await b.locator("a.post-card:visible").count(),13);
      } else {
        assert.ok(await search.isDisabled());
      }
      assert.ok(await b.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
      await p.setViewportSize({width:1280,height:900});
      assert.ok(await b.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
      console.log(javaScriptEnabled?"Hydrated category, keyboard nav, all-category search, excerpt search and reset PASS":"No-JS native reveal all 41 PASS");
      await context.close();
    }
  } finally {await browser.close()}
}
