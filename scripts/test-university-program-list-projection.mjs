import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { createClient } from "@supabase/supabase-js";

const requests = [];
const tags = [];
const ordinary = {
  id: "ordinary", slug: "ordinary", name: "Bachelor of Science",
  duration_years: 3, tuition_international: 25000, tuition_international_max: 29000,
  currency: "AUD", ielts_overall: 6.5, source_url: "https://example.invalid/ordinary",
  cricos_code: "123456A", has_own_page: true, description: "Course description.",
  degree_level: { name: "Bachelor" }, subject: { slug: "science", name: "Science" },
  admission_requirements: "Never deliver to list", english_requirements: "Never deliver to list",
  tuition_domestic: 123, last_verified_at: "2026-12-26",
};
const merged = { ...ordinary, id: "merged", slug: "merged", has_own_page: false };
const unavailable = { ...ordinary, id: "22d4c0ec-3d11-4783-bfd1-26dc30b79279" };
const fixture = [ordinary, merged, unavailable];
globalThis.__testListClient = (cacheTags) => {
  tags.push(cacheTags);
  return createClient("https://example.invalid", "fake-anon-key", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: async (input) => {
      const url = new URL(input);
      requests.push(url);
      const select = url.searchParams.get("select");
      const fields = select.replace(/\([^)]*\)/g, "").split(",").map(s => s.split(":")[0]);
      const rows = fixture.map(row => Object.fromEntries(fields.map(k => [k, row[k]])));
      return new Response(JSON.stringify(rows), { status: 200, headers: { "content-type": "application/json" } });
    } },
  });
};
function moduleUrl(text) {
  const output = ts.transpileModule(text, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  return "data:text/javascript;base64," + Buffer.from(output).toString("base64");
}
try {
  const related = moduleUrl(readFileSync(new URL("../src/features/universities/related-programs.ts", import.meta.url), "utf8"));
  const registration = moduleUrl(readFileSync(new URL("../src/lib/course-registration.ts", import.meta.url), "utf8"));
  const aib = moduleUrl(readFileSync(new URL("../src/lib/aib-online.ts", import.meta.url), "utf8"));
  const source = readFileSync(new URL("../src/lib/queries/public-programs.ts", import.meta.url), "utf8")
    .replace('import { createPublicClient } from "@/lib/supabase/public";', "const createPublicClient = globalThis.__testListClient;")
    .replace('"@/features/universities/related-programs"', JSON.stringify(related))
    .replace('"@/lib/course-registration"', JSON.stringify(registration))
    .replace('"@/lib/aib-online"', JSON.stringify(aib));
  const { getPublishedProgramsForUniversity, toPublicProgramListRow } = await import(moduleUrl(source));
  const rows = await getPublishedProgramsForUniversity("fixture");
  assert.equal(requests.length, 1);
  assert.deepEqual(tags, [["programs:list"]]);
  const q = requests[0].searchParams;
  assert.equal(q.get("university_id"), "eq.fixture");
  assert.equal(q.get("status"), "eq.published");
  assert.equal(q.get("order"), "name.asc");
  assert.equal(q.get("select").replace(/\s/g, ""),
    "id,slug,name,duration_years,tuition_international,tuition_international_max,currency,ielts_overall,source_url,cricos_code,has_own_page,description,degree_level:degree_levels(name),subject:subjects(slug,name)");
  assert.equal(rows.length, 3);
  assert.equal(rows[0].ielts_overall, 6.5); // still available for server deadline summary
  assert.equal(rows[0].tuition_international, 25000);
  assert.equal(rows[0].tuition_international_max, 29000);
  assert.equal(rows[0].blurb, null);
  assert.equal(rows[1].blurb, "Course description.");
  assert.equal(rows[2].tuition_international, null);
  assert.equal(rows[2].tuition_international_max, null);
  assert.equal(rows[2].duration_years, null);
  assert.equal(rows[2].ielts_overall, null);
  assert.equal(rows[2].source_url, null);
  const client = rows.map(toPublicProgramListRow);
  assert.deepEqual(client.map(r => r.id), fixture.map(r => r.id));
  assert.deepEqual(Object.keys(client[0]).sort(), [
    "id", "slug", "name", "duration_years", "tuition_international", "tuition_international_max",
    "currency", "source_url", "cricos_code", "has_own_page", "blurb", "degree_level", "subject"
  ].sort());
  for (const row of client) {
    for (const key of ["ielts_overall", "description", "admission_requirements", "english_requirements", "tuition_domestic", "last_verified_at"]) {
      assert.equal(Object.hasOwn(row, key), false);
    }
  }
  assert.equal(client[0].cricos_code, "123456A");
  assert.equal(client[1].has_own_page, false);
  assert.equal(client[1].source_url, ordinary.source_url);
  console.log("University list projection, server-only IELTS summary, client DTO, tuition and availability safeguards passed.");
} finally {
  delete globalThis.__testListClient;
}
