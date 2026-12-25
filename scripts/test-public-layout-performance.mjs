import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { load as parseHtml } from "cheerio";
import ts from "typescript";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const states = [];
const analyticsEvents = [];
const calls = [];
let imports = 0;
let stateIndex = 0;
let outcome = null;
let failImport = false;
const stateInitial = ["  Test@EXAMPLE.invalid  ", false, false, null];
const fakeClient = {
  from(table) {
    calls.push(["from", table]);
    return {
      insert(row) {
        calls.push(["insert", row.email, row.source]);
        return {
          async setHeader(name, value) {
            calls.push(["header", name, value]);
            return { error: outcome };
          },
        };
      },
    };
  },
};
const mocks = {
  react: {
    useState(initial) {
      const index = stateIndex++;
      return [stateInitial[index] ?? initial, value => { states.push([index, value]); }];
    },
  },
  "next/link": { default: ({ children, href, ...props }) => { delete props.prefetch; return createElement("a", { href, ...props }, children); } },
  "@/lib/analytics": { trackEvent: (...args) => analyticsEvents.push(args) },
  "@/lib/supabase/client": () => {
    imports++;
    if (failImport) throw new Error("offline SDK");
    return { createClient: () => fakeClient };
  },
};
function compile(path) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(readFileSync(path, "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, {
    exports,
    require: (specifier) => {
      if (specifier === "@/lib/queries/email-subscribers") return compile("src/lib/queries/email-subscribers.ts");
      if (specifier === "@/lib/supabase/client") return mocks[specifier]();
      if (specifier.startsWith("@/")) {
        if (Object.hasOwn(mocks, specifier)) return mocks[specifier];
        throw new Error(`Unexpected shared dependency ${specifier}`);
      }
      return Object.hasOwn(mocks, specifier) ? mocks[specifier] : require(specifier);
    },
  }, { filename: path });
  return exports;
}

const { EmailSignupForm } = compile("src/components/site/EmailSignupForm.tsx");
assert.equal(imports, 0, "No SDK load when component module is imported");
async function submit(error, importFailure = false) {
  stateIndex = 0;
  states.length = 0;
  analyticsEvents.length = 0;
  calls.length = 0;
  outcome = error;
  failImport = importFailure;
  const before = imports;
  const form = EmailSignupForm({ source: "side-rail" });
  assert.equal(imports, before, "Rendering should not import the SDK");
  let prevented = false;
  await form.props.onSubmit({ preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(imports, before + 1);
  assert.deepEqual(states[0], [1, true]);
  assert.deepEqual(states.at(-1), [1, false]);
  if (importFailure) assert.equal(calls.length, 0);
  else assert.deepEqual(calls, [
    ["from", "email_subscribers"],
    ["insert", "test@example.invalid", "side-rail"],
    ["header", "Prefer", "return=minimal"],
  ]);
  if (!importFailure && (!error || error.code === "23505")) {
    assert.ok(states.some(([index, value]) => index === 2 && value === true));
    assert.equal(analyticsEvents.length, 1);
    assert.equal(analyticsEvents[0][0], "email_signup");
  } else {
    assert.equal(analyticsEvents.length, 0);
    assert.ok(states.some(([index, value]) => index === 3 && /Could not save/.test(value)));
    assert.ok(!states.some(([index, value]) => index === 2 && value === true));
  }
}
await submit(null);
await submit({ code: "23505" }); // duplicate remains a silent success
await submit({ code: "42P01" }); // actual database failure remains an error
await submit(null, true); // offline/lazy-load failure gives the same retry UI

// Footer must render without a DB client at all. Other unexpected aliases fail
// the loader. Keep site content and links consistent with the AU-only scope.
const { SiteFooter } = compile("src/components/site/SiteFooter.tsx");
const $ = parseHtml(renderToStaticMarkup(SiteFooter()));
assert.match($("footer").text(), /Independent information on study, skilled career pathways and visas in Australia/);
assert.equal($('footer a[href="/deadlines"]').filter((_, el) => $(el).text() === "Australia").length, 1);
for (const path of ["/universities", "/international", "/deadlines", "/cost-calculator", "/visas", "/privacy", "/privacy#cookie-preferences", "/editorial-policy", "/contact"]) {
  assert.ok($(`footer a[href="${path}"]`).length);
}
console.log("Signup SDK loads only on submit; successful, duplicate, failure and offline paths preserved; Australia footer is DB-independent and retains navigation.");

// The observed homepage waterfall contained 27 background RSC prefetches.
// Keep hrefs and Link navigation intact; opt out only for the homepage and
// shared navigation/chrome selected here, not other page components.
const audited = [
  "src/app/(site)/page.tsx",
  "src/components/site/SiteHeader.tsx",
  "src/components/site/HeaderNav.tsx",
  "src/components/site/SiteFooter.tsx",
  "src/components/site/CookieConsentBanner.tsx",
];
for (const path of audited) {
  const source = readFileSync(path, "utf8");
  const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let links = 0;
  function check(node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const name = node.tagName.getText(tree);
      if (name === "Link" || (path.includes("/page.tsx") && name === "PostCard")) {
        links++;
        const props = node.attributes.properties.filter(ts.isJsxAttribute);
        assert.ok(props.some(a => a.name.getText(tree) === "href"), path + " retains href");
        assert.equal(props.find(a => a.name.getText(tree) === "prefetch")?.initializer?.getText(tree), "{false}", path + " opts out of automatic prefetch");
      }
    }
    ts.forEachChild(node, check);
  }
  check(tree);
  assert.ok(links > 0, path + " contains navigation");
}
const postCardSource = readFileSync("src/components/site/PostCard.tsx", "utf8");
assert.match(postCardSource, /prefetch\?: boolean/);
assert.match(postCardSource, /prefetch=\{prefetch\}/);
console.log("Homepage and selected shared navigation keep hrefs but disable automatic RSC prefetch; other PostCard callers keep their default behavior.");
