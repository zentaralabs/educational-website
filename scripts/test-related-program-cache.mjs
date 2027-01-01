import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
import { createClient } from "@supabase/supabase-js";

const compile = (source) => ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
}).outputText;
const dataUrl = (text) => "data:text/javascript;base64," + Buffer.from(text).toString("base64");
const read = (path) => fs.readFileSync(new URL(path, import.meta.url), "utf8");
const relatedUrl = dataUrl(compile(read("../src/features/universities/related-programs.ts")));
const registrationUrl = dataUrl(compile(read("../src/lib/course-registration.ts")));
const aibUrl = dataUrl(compile(read("../src/lib/aib-online.ts")));
const requests = [];
const tags = [];
let rows = [
  { id: "a", slug: "course-a", name: "Bachelor of Nursing" },
  { id: "b", slug: "course-b", name: "Bachelor of Nursing" },
  { id: "c", slug: "course-c", name: "Bachelor of Nursing" },
  { id: "d", slug: "course-d", name: "Bachelor of Nursing Studies" },
  { id: "e", slug: "course-e", name: "Bachelor of Nursing Studies" },
  { id: "f", slug: "course-f", name: "Bachelor of Nursing - Variant" },
].map((r) => ({ ...r, degree_level: { name: "Undergraduate" }, university: { name: r.id, slug: r.id } }));

// Real Supabase query builder, synthetic responses; no network/production DB.
globalThis.__relatedTestClient = (cacheTags) => {
  tags.push(cacheTags);
  return createClient("https://example.invalid", "fake-anon-key", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: async (input) => {
      const url = new URL(input);
      requests.push(url);
      return new Response(JSON.stringify(rows.slice(0, url.searchParams.has("limit") ? Number(url.searchParams.get("limit")) : rows.length)), {
        status: 200, headers: { "Content-Type": "application/json" },
      });
    } },
  });
};
try {
  const querySource = read("../src/lib/queries/public-programs.ts")
    .replace('import { createPublicClient } from "@/lib/supabase/public";', "const createPublicClient = globalThis.__relatedTestClient;")
    .replace('"@/features/universities/related-programs"', JSON.stringify(relatedUrl))
    .replace('"@/lib/course-registration"', JSON.stringify(registrationUrl))
    .replace('"@/lib/aib-online"', JSON.stringify(aibUrl));
  const { getRelatedProgramsBySubject: related, getPublishedProgramsForUniversity: universityPrograms } = await import(dataUrl(compile(querySource)));
  const a = await related("nursing", "a", 1, "Bachelor of Nursing", 2);
  const b = await related("nursing", "b", 1, "Bachelor of Nursing", 2);
  assert.deepEqual(a.map((r) => r.slug), ["course-b", "course-c"]);
  assert.deepEqual(b.map((r) => r.slug), ["course-a", "course-c"]);
  assert.equal(requests[0].href, requests[1].href, "Equivalent courses share the same request/cache key");
  assert.equal(requests[0].searchParams.get("id"), null);
  assert.equal(requests[0].searchParams.get("limit"), "5");
  assert.equal(requests[0].searchParams.get("order"), "name.asc,id.asc");
  assert.equal(requests[0].searchParams.get("status"), "eq.published");
  assert.equal(requests[0].searchParams.get("has_own_page"), "eq.true");
  assert.equal(requests[0].searchParams.get("degree_level_id"), "eq.1");
  assert.deepEqual(tags[0], ["related-programs:nursing", "programs:list", "universities:list"]);
  assert.ok(a.every((r) => !Object.hasOwn(r, "id")));
  const archived = await related("nursing", "not-published", 1, "Bachelor of Nursing", 2);
  assert.deepEqual(archived.map((r) => r.slug), ["course-a", "course-b"]);
  assert.deepEqual(await related("nursing", "a", null, "Bachelor of Nursing"), []);
  assert.equal(requests.length, 3);

  // Simulate the old SQL-exclusion result on ordered boundary fixtures.
  // Keep the title filter *after* the previous candidate budget: otherwise
  // the extra row could incorrectly change an archived or late-source result.
  const compareTitle = (await import(relatedUrl)).isComparableCourseTitle;
  rows = [
    { id: "a", slug: "a", name: "Bachelor of Nursing" },
    { id: "b", slug: "b", name: "Bachelor of Nursing Science" },
    { id: "c", slug: "c", name: "Bachelor of Nursing Studies" },
    { id: "d", slug: "d", name: "Bachelor of Nursing Studies" },
    { id: "e", slug: "e", name: "Bachelor of Nursing [Regional]" },
    { id: "f", slug: "f", name: "Bachelor of Nursing [Regional]" },
  ];
  // For same-name ties, ordered rows are intentionally in ascending id.
  for (const id of ["a", "b", "d", "e", "f", "not-published"]) {
    const oldExpected = rows.filter(r => r.id !== id).slice(0, 4)
      .filter(r => compareTitle("Bachelor of Nursing", r.name)).slice(0, 2).map(r => r.slug);
    const actual = await related("nursing", id, 1, "Bachelor of Nursing", 2);
    assert.deepEqual(actual.map(r => r.slug), oldExpected, `Preserve candidate selection for ${id}`);
  }
  rows = [
    { id: "22d4c0ec-3d11-4783-bfd1-26dc30b79279", slug: "unconfirmed", name: "Bachelor of Nursing" },
    { id: "other", slug: "ordinary", name: "Bachelor of Nursing" },
  ];
  assert.deepEqual((await related("nursing", "not-published", 1, "Bachelor of Nursing", 2)).map(r => r.slug), ["ordinary"]);
  rows = rows.map(r => ({ ...r, has_own_page: true, tuition_international: 39000, ielts_overall: 6.5, application_url: "https://example.invalid/apply", description: "fixture" }));
  const list = await universityPrograms("fixture-university");
  assert.equal(list.length, 2);
  assert.equal(list[0].has_own_page, true);
  assert.equal(list[0].tuition_international, null);
  assert.equal(list[0].ielts_overall, null);
  assert.equal(Object.hasOwn(list[0], "application_url"), false);
  assert.equal(Object.hasOwn(list[1], "application_url"), false);
  assert.equal(list[1].tuition_international, 39000);
  assert.equal(list[1].ielts_overall, 6.5);
  console.log("Related-course cache URL reuse, visibility filters, self-exclusion, candidate budget and exact availability guard passed.");
} finally {
  delete globalThis.__relatedTestClient;
}
