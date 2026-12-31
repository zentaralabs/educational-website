import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { load as parseHtml } from "cheerio";
import ts from "typescript";
import vm from "node:vm";
import { dirname, resolve } from "node:path";

const require = createRequire(import.meta.url);
const cache = new Map();
const mocks = {
  "next/link": { default: ({ children, href, ...props }) => createElement("a", { href, ...props }, children) },
  "next/navigation": { notFound: () => { throw new Error("not found"); } },
};
const compile = file => {
  file = resolve(file);
  if (cache.has(file)) return cache.get(file);
  const exports = {};
  cache.set(file, exports);
  vm.runInNewContext(ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, {
    exports, console, URL, process: { env: { NEXT_PUBLIC_SITE_URL: "https://www.wheretoapply.xyz" } },
    require: specifier => {
      if (Object.hasOwn(mocks, specifier)) return mocks[specifier];
      if (specifier.startsWith("@/")) {
        const base = "src/" + specifier.slice(2);
        const target = [base + ".ts", base + ".tsx", base + "/index.ts"].find(existsSync);
        assert.ok(target, "Missing source " + specifier);
        return compile(target);
      }
      if (specifier.startsWith(".")) {
        const base = resolve(dirname(file), specifier);
        const target = [base + ".ts", base + ".tsx", base + "/index.ts"].find(existsSync);
        assert.ok(target, "Missing relative source " + specifier);
        return compile(target);
      }
      return require(specifier);
    },
  }, { filename: file });
  return exports;
};

const {
  studentVisaBaseChargeForPassport: charge,
  STUDENT_VISA_CHARGES_SOURCE,
  STUDENT_VISA_CHARGES_REVIEWED,
  STUDENT_VISA_PRICING_URL,
} = compile("src/lib/student-visa-charges.ts");
const { ORIGIN_COUNTRIES } = compile("src/lib/origin-countries.ts");
const { formatLocalRange } = compile("src/lib/fx.ts");
const { studyCostIllustration, NEPAL_COST_EXAMPLE, NEPAL_FX, nepalExampleLakh, NEPAL_GRANT_RATE_REPORT } = compile("src/lib/country-study-costs.ts");
assert.equal(NEPAL_COST_EXAMPLE.subtotalAud, 64210);
assert.equal(NEPAL_FX.rate, 97.20);
assert.equal(nepalExampleLakh(), "62.4");
assert.equal(studyCostIllustration({passportCode:"VN",tuitionAud:30000,livingAud:29710,travelAud:2000}).subtotalAud,63760);
assert.throws(()=>studyCostIllustration({passportCode:"NP",tuitionAud:NaN,livingAud:29710,travelAud:2000}));
const { default: HubPage, generateMetadata } = compile("src/app/(site)/international/[country]/page.tsx");

const asean = ["BN", "KH", "ID", "LA", "MY", "MM", "PH", "SG", "TH", "VN"];
const pacific = ["FM", "FJ", "KI", "NR", "PW", "PG", "MH", "WS", "SB", "TL", "TO", "TV", "VU"];
for (const code of asean) assert.equal(charge(code), 2050);
for (const code of pacific) {
  assert.equal(charge(code), 745);
  assert.equal(charge(code, true), 745);
}
for (const code of ["CN", "NP", "IN", "JP", "HK", "TW", "US", "NZ", "GB"]) {
  assert.equal(charge(code), 2500);
  assert.equal(charge(code, true), 2050);
}
assert.equal(charge(" mm "), 2050);
assert.equal(STUDENT_VISA_CHARGES_REVIEWED, "2026-12-25");
assert.equal(formatLocalRange(40000, 80000, "MMK"), null);
assert.notEqual(formatLocalRange(40000, 80000, "NPR"), null);
const concessionSlugs = Object.entries(ORIGIN_COUNTRIES).filter(([, c]) => charge(c.code) === 2050).map(([slug]) => slug).sort();
assert.deepEqual(concessionSlugs, ["cambodia", "indonesia", "malaysia", "myanmar", "philippines", "thailand", "vietnam"]);

for (const [country, c] of Object.entries(ORIGIN_COUNTRIES)) {
  const $ = parseHtml(renderToStaticMarkup(await HubPage({ params: Promise.resolve({ country }) })));
  const text = $("main").text().replace(/\s+/g, " ");
  const amount = charge(c.code).toLocaleString("en-AU");
  const fact = $("dt").filter((_, elem) => $(elem).text() === "Student visa (500) base charge").siblings("dd").text();
  assert.equal(fact, "A$" + amount, country);
  assert.ok($(`a[href="${STUDENT_VISA_CHARGES_SOURCE}"]`).length >= 1);
  assert.ok($(`a[href="${STUDENT_VISA_PRICING_URL}"]`).length >= 1);
  assert.match(text, /Visa pricing checked 25 December 2026/);
  assert.doesNotMatch(text, /same for every nationality|fixed by the Australian Government and identical|Most bachelor’s and master’s graduates qualify/);
  const blocks = $("script[type='application/ld+json']").map((_, e) => JSON.parse($(e).text())).get();
  const faq = blocks.find(item => item["@type"] === "FAQPage");
  assert.ok(faq, country);
  assert.equal(faq.mainEntity.length, c.faq.length, country);
  for (const [i, f] of c.faq.entries()) {
    assert.equal(faq.mainEntity[i].acceptedAnswer.text, f.a, country);
    assert.ok($("p").toArray().some(el => $(el).text() === f.a), country);
  }
  if (concessionSlugs.includes(country)) {
    const answer = c.faq.find(x => x.q.includes("How much does it cost"));
    assert.match(answer.a, /AUD 2,050/);
    assert.doesNotMatch(answer.a, /AUD 2,500/);
    assert.doesNotMatch(text, /A\$2,500/);
  }
  if (country === "nepal") {
    for (const value of ["A$64,210", "NPR 62.4 lakh", "67.1%", "90.5%", "79.3%", "October to December 2025", "Compare your score privately"]) assert.ok(text.includes(value), value);
    assert.doesNotMatch(text, /Home Affairs does not publish a Nepal-specific|A\$40,000 to A\$80,000|AUD 40,000 to 70,000|generally accepted for master/);
    assert.ok($(`a[href="${NEPAL_GRANT_RATE_REPORT}"]`).length);
    assert.equal($("#academic-entry-evidence-heading").length,1);
    assert.equal($("#academic-rule option").length,4);
  } else {
    assert.equal($("#academic-entry-evidence-heading").length,0);
  }
  if (!["myanmar", "nigeria", "malaysia", "bhutan"].includes(country)) assert.equal(c.lastVerified, "2026-09-13", country);
  if (["malaysia", "bhutan"].includes(country)) {
    assert.equal(c.lastVerified, "2026-12-31");
    assert.doesNotMatch(text, /Evidence Level [13]|most students move|A\$40,000 to A\$80,000|AUD 40,000 to 75,000/);
    for (const item of ["Calculate for your course", "Check university quote", "Document Checklist Tool", "Fields to explore"]) assert.ok(text.includes(item), item);
    assert.ok($('a[href="https://immi.homeaffairs.gov.au/visas/web-evidentiary-tool"]').length);
    if (country === "malaysia") {
      for (const item of ["11 points", "16 points", "20 points", "12 points", "CGPA 2.60", "CGPA 3.25", "AUD 67,050", "course availability"]) assert.ok(text.includes(item), item);
      assert.ok($('a[href="https://www.monash.edu.my/study/transfer/intake/course-availability-and-eligibility"]').length);
    } else {
      for (const item of ["65% across", "83% for rank 80", "AUD 67,500", "authorised dealer bank", "early 2027"]) assert.ok(text.includes(item), item);
      assert.doesNotMatch(text, /transfers out of Bhutan.*need Royal Monetary Authority approval/i);
      assert.ok($('a[href*="Foreign%20Exchange%20Rules"]').length);
    }
  }
  if (country === "nigeria") {
    assert.equal(c.lastVerified, "2026-12-30");
    assert.doesNotMatch(text, /almost always financial evidence|refusal rate above the global average|any Australian university|A\$40,000 to A\$80,000|AUD 40,000 to 75,000|NGN 38\.4 million/i);
    for (const item of ["Calculate for your course", "Check university quote", "GCE A-Level equivalent", "2028 opens in February 2027", "at least two years", "Document Checklist Tool", "C6 or better"] ) assert.ok(text.includes(item), item);
    assert.equal(c.sources.includes("https://www.cdu.edu.au/international/how-apply/entry-requirements"), true);
    const meta = await generateMetadata({ params: Promise.resolve({ country }) });
    assert.equal(new URL(meta.alternates.canonical,"https://www.wheretoapply.xyz").href,"https://www.wheretoapply.xyz/international/nigeria");
  }
  if (country === "myanmar") {
    assert.equal(c.lastVerified, "2026-12-25");
    assert.doesNotMatch(text, /MMK 60 million|MMK 1,500|A\$40,000 to A\$80,000|AUD 40,000 to 75,000|visa scrutiny is high|any Australian university/);
    for (const item of ["28 April 2027", "1 February 2027", "5:30am Myanmar time", "10:30am Myanmar time", "at least two years", "AUD 66,710", "85% overall", "minimum grade of 80", "authorised bank"]) {
      assert.ok(text.includes(item), item);
    }
    const meta = await generateMetadata({ params: Promise.resolve({ country }) });
    assert.equal(new URL(meta.alternates.canonical, "https://www.wheretoapply.xyz").href, "https://www.wheretoapply.xyz/international/myanmar");
    assert.ok($('a[href="https://www.australiaawardsmyanmar.org/get-ready-to-apply/"]').length >= 1);
  }
}

// Timezone conversion corroborates the programme's stated Australian dates.
const myanmarTime = iso => new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Yangon", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
}).format(new Date(iso));
assert.equal(myanmarTime("2027-02-01T10:00:00+11:00"), "05:30");
assert.equal(myanmarTime("2027-04-28T14:00:00+10:00"), "10:30");

const redirectRules = await compile("next.config.ts").default.redirects();
assert.ok(redirectRules.some(r => r.source === "/universities/university-of-canberra/programs/bachelor-of-medical-radiation-science-medical-imaging" && r.destination === "/universities/university-of-canberra/programs/bachelor-of-medical-imaging" && r.permanent));
assert.ok(redirectRules.some(r => r.source.includes("university-of-the-sunshine-coast") && r.permanent));
console.log("All 23 origin routes render the correct verified base charge, seven concession FAQs match schema, publication dates preserved, Myanmar conversion/qualification/scholarship/funds safeguards passed.");
