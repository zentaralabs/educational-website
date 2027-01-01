import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import { createClient } from "@supabase/supabase-js";

const require = createRequire(import.meta.url);
const read = (file) => fs.readFileSync(new URL("../" + file, import.meta.url), "utf8");
function compile(file, imports = {}, globals = {}) {
  const source = ts.transpileModule(read(file), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const box = { exports: {} };
  new Function("require", "module", "exports", ...Object.keys(globals), source)(
    name => Object.hasOwn(imports, name) ? imports[name] : require(name), box, box.exports, ...Object.values(globals),
  );
  return box.exports;
}
const requests = [];
const fakeFetch = async (input, init) => {
  const url = new URL(input);
  requests.push({ url, next: init.next });
  const row = { id: "course-1", slug: "fixture-course", name: "Bachelor of Science", has_own_page: true, university: { slug: "fixture-uni", name: "Fixture Uni", status: "published" }, degree_level: { name: "Undergraduate" }, tuition_international: 42000 };
  if (url.searchParams.get("content_indexable") === "eq.true") {
    const aib = { slug: "australian-institute-of-business", status: "published" };
    const sitemapRows = [
      row,
      { ...row, slug: "aib-stale-undergraduate", university: aib },
      { ...row, slug: "aib-online-mba", university: aib, degree_level: { name: "Graduate" } },
    ];
    return new Response(JSON.stringify(sitemapRows), { headers: { "Content-Type": "application/json" } });
  }
  return new Response(JSON.stringify(url.pathname.endsWith("/program_occupations") ? [] : [row]), { headers: { "Content-Type": "application/json" } });
};
const client = compile("src/lib/supabase/public.ts", {
  "@supabase/supabase-js": { createClient },
}, {
  process: { env: { NEXT_PUBLIC_SUPABASE_URL: "https://example.invalid", NEXT_PUBLIC_SUPABASE_ANON_KEY: "fixture-anon-key" } },
  fetch: fakeFetch,
});
const queries = compile("src/lib/queries/public-programs.ts", {
  "@/lib/supabase/public": client,
  "@/lib/course-registration": compile("src/lib/course-registration.ts"),
  "@/lib/aib-online": compile("src/lib/aib-online.ts"),
  "@/features/universities/related-programs": compile("src/features/universities/related-programs.ts"),
});
const ttl = queries.PROGRAM_DETAIL_REVALIDATE_SECONDS;
assert.equal(ttl, 86400);
const page = read("src/app/(site)/universities/[slug]/programs/[programSlug]/page.tsx");
assert.match(page, new RegExp("export const revalidate = " + ttl + ";"));
assert.match(page, /generateStaticParams\(\) \{\s*return \[\];/);
await queries.getPublishedProgramBySlug("fixture-uni", "fixture-course");
await queries.getArchivedProgramBySlug("fixture-uni", "fixture-course");
await queries.getProgramOccupations("course-1");
await queries.getRelatedProgramsBySubject("science", "other-id", 1, "Bachelor of Science");
await queries.resolveProgramSlugById("course-1");
assert.equal(requests.length, 5);
for (const req of requests) assert.equal(req.next.revalidate, ttl);
for (const req of requests.slice(0, 2)) {
  assert.deepEqual(req.next.tags, ["programs:list", "program:fixture-course", "university:fixture-uni", "universities:list"]);
  assert.equal(req.url.searchParams.get("university.slug"), "eq.fixture-uni");
}
assert.deepEqual(requests[2].next.tags, ["program-occupations:course-1"]);
assert.deepEqual(requests[3].next.tags, ["related-programs:science", "programs:list", "universities:list"]);
assert.deepEqual(requests[4].next.tags, ["programs:list"]);
await queries.getPublishedProgramsForUniversity("fixture-uni");
assert.equal(requests[5].next.revalidate, 3600);
assert.deepEqual(requests[5].next.tags, ["programs:list"]);
await client.createPublicClient(["unrelated:fixture"]).from("universities").select("slug");
assert.equal(requests[6].next.revalidate, 3600);
assert.deepEqual(requests[6].next.tags, ["unrelated:fixture"]);

const sitemapRows = await queries.listPublishedProgramsForSitemap();
assert.deepEqual(sitemapRows.map(row => row.slug), ["fixture-course", "aib-online-mba"]);
assert.match(requests[7].url.searchParams.get("select"), /degree_level:degree_levels\(name\)/);
const invalidations = [];
const admin = compile("src/app/admin/universities/[id]/actions.ts", {
  "next/cache": { revalidateTag: (tag) => invalidations.push(tag), revalidatePath: (path) => invalidations.push(path) },
});
await admin.revalidateProgram("fixture-course", "fixture-uni");
assert.ok(invalidations.includes("program:fixture-course"));
assert.ok(invalidations.includes("programs:list"));
assert.ok(invalidations.includes("/universities/fixture-uni/programs/fixture-course"));
await admin.revalidateUniversity("fixture-uni");
assert.ok(invalidations.includes("university:fixture-uni"));
assert.ok(invalidations.includes("universities:list"));
console.log("PASS course-detail 24h TTL for all REST reads, unchanged list/default 1h, scoped keys and existing publish invalidations. No production data or traffic.");
