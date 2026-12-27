import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { load as parseHtml } from "cheerio";
import ts from "typescript";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const mocks = {
  "next/link": { default: ({ children, href, prefetch, ...props }) => { void prefetch; return createElement("a", { href, ...props }, children); } },
  "next/navigation": { notFound: () => { throw Error("not found"); } },
};
const cache = new Map();
function compile(file) {
  file = resolve(file);
  if (cache.has(file)) return cache.get(file);
  const exports = {};
  cache.set(file,exports);
  vm.runInNewContext(ts.transpileModule(readFileSync(file,"utf8"), {compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText, {
    exports, URL, Response, process:{env:{NEXT_PUBLIC_SITE_URL:"https://www.wheretoapply.xyz"}}, console,
    require: spec => {
      if (Object.hasOwn(mocks,spec)) return mocks[spec];
      if (spec.startsWith("@/") || spec.startsWith(".")) {
        const base=spec.startsWith("@/") ? resolve("src",spec.slice(2)) : resolve(dirname(file),spec);
        for (const path of [base+".ts",base+".tsx",base+"/index.ts",base+"/index.tsx"]) if (existsSync(path)) return compile(path);
        throw Error(`Cannot resolve ${spec} from ${file}`);
      }
      return require(spec);
    },
  },{filename:file});
  return exports;
}
const { ORIGIN_COUNTRIES, ORIGIN_COUNTRY_SLUGS } = compile("src/lib/origin-countries.ts");
const { readingRow } = compile("src/features/international/country-guide-reading.ts");
const { CountryApplication, CountryGuideParagraphs } = compile("src/features/international/CountryApplication.tsx");
const {default: Page, generateMetadata} = compile("src/app/(site)/international/[country]/page.tsx");
const normalize = v => v.replace(/\s+/g," ").trim();
const sourceText = ($, scope) => $(scope).find("p,li").filter((_, el)=>$(el).find("p,li").length===0).map((_,el)=>$(el).text()).get().join(" ");
assert.equal(ORIGIN_COUNTRY_SLUGS.length,23);
let paragraphs=0, split=0;
for (const slug of ORIGIN_COUNTRY_SLUGS) {
  const country=ORIGIN_COUNTRIES[slug];
  for(const section of ["applying","credentials","visaNote","pathways"]) {
    for(const [i, paragraph] of (country[section]??[]).entries()) {
      const row=readingRow(slug,section,i,paragraph);
      assert.equal(row.pieces.join(" "),paragraph,`${slug}/${section}/${i}`);
      if(section==="applying") assert.ok(row.label,`${slug}/${i} label`);
      paragraphs++; if(row.pieces.length>1) split++;
    }
  }
  const app = parseHtml(renderToStaticMarkup(createElement(CountryApplication,{country})));
  const text = normalize(sourceText(app,"body"));
  for (const para of country.applying) assert.ok(text.includes(normalize(para)), `${slug} application paragraph missing: ${para.slice(0,70)}`);
  for(const section of ["credentials","visaNote","pathways"]) {
    const sub = parseHtml(renderToStaticMarkup(createElement(CountryGuideParagraphs,{country,section})));
    assert.equal(normalize(sourceText(sub,"body")),normalize((country[section]??[]).join(" ")),`${slug} ${section} visible content`);
  }
  const params=Promise.resolve({country:slug});
  const metadata=await generateMetadata({params});
  assert.equal(new URL(metadata.alternates.canonical,"https://www.wheretoapply.xyz").href,`https://www.wheretoapply.xyz/international/${slug}`);
  const $=parseHtml(renderToStaticMarkup(await Page({params})));
  assert.equal($("h1").length,1);
  assert.ok($("h1").text().includes(country.name));
  for(const anchor of $("nav[aria-label='On this page'] a").map((_,e)=>$(e).attr("href")).get()) assert.equal($(anchor).length,1,`${slug} ${anchor}`);
  const faq=$("script[type='application/ld+json']").map((_,el)=>JSON.parse($(el).html())).get().find(x=>x["@type"]==="FAQPage");
  assert.equal(JSON.stringify(faq.mainEntity.map(item=>({q:item.name,a:item.acceptedAnswer.text}))),JSON.stringify(country.faq),`${slug} FAQ`);
  const hrefs=$("a[href]").map((_,e)=>$(e).attr("href")).get();
  for(const source of country.sources) assert.ok(hrefs.includes(source),`${slug} missing source ${source}`);
  if(slug==="bangladesh") { assert.equal($("#agent-safety li").length,5); assert.equal($("#applying ol>li").length,3); }
  if(slug==="nepal") {
    assert.ok($("#applying h3").text().includes("NOC documents and bank remittance"));
    assert.equal($("#applying ul>li").length,3);
  }
  console.log(`${slug}: applying + other prose, links, canonical, FAQ and TOC passed`);
}
assert.equal(readingRow("nepal","applying",1,"New editorial wording").label,null);
assert.equal(readingRow("nepal","applying",1,"New editorial wording").pieces[0],"New editorial wording");
console.log(`Checked ${paragraphs} source paragraphs, ${split} editorial break sets, 23 routes.`);
