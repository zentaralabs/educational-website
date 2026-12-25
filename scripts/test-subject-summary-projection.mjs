import assert from "node:assert/strict";
import fs from "node:fs";
import ts from "typescript";
import { createClient } from "@supabase/supabase-js";

const requests = [];
const tags = [];
const fixture = Array.from({ length: 1001 }, (_, i) => ({
  id: i === 0 ? "22d4c0ec-3d11-4783-bfd1-26dc30b79279" : String(i),
  slug: "course-" + i,
  name: "Bachelor",
  tuition_international: i === 0 ? 1 : i === 999 ? 1000 : 10000,
  tuition_international_max: 12500,
  currency: "AUD",
  duration_years: 1,
  ielts_overall: 6.5,
  has_own_page: true,
  degree_level: { name: "Undergraduate" },
  subject: { id: 1, slug: "nursing", name: "Nursing" },
  university: { slug: i % 2 === 0 ? "uni-a" : "uni-b", name: "University", city: "City", status: "published", country: { is_launched: true } },
}));
globalThis.__subjectTestClient = (cacheTags) => {
  tags.push(cacheTags);
  return createClient("https://example.invalid", "fake-anon-key", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: async (input) => {
      const url = new URL(input);
      requests.push(url);
      const offset = Number(url.searchParams.get("offset") || 0);
      const limit = Number(url.searchParams.get("limit"));
      const rows = fixture.slice(offset, offset + limit);
      const detail = url.searchParams.get("select").includes("tuition_international_max");
      return new Response(JSON.stringify(detail ? rows : rows.map(r => ({
        id: r.id,
        tuition_international: r.tuition_international,
        subject: { slug: r.subject.slug, name: r.subject.name },
        university: { slug: r.university.slug },
      }))), { status: 200, headers: { "Content-Type": "application/json" } });
    } },
  });
};
try {
  const registration = fs.readFileSync(new URL("../src/lib/course-registration.ts", import.meta.url), "utf8");
  const registrationUrl = "data:text/javascript;base64," + Buffer.from(ts.transpileModule(registration, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText).toString("base64");
  const source = fs.readFileSync(new URL("../src/lib/queries/public-subjects.ts", import.meta.url), "utf8")
    .replace('import { createPublicClient } from "@/lib/supabase/public";', "const createPublicClient = globalThis.__subjectTestClient;")
    .replace('"@/lib/course-registration"', JSON.stringify(registrationUrl));
  const output = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const { listPublishedSubjects, getSubjectBySlug } = await import("data:text/javascript;base64," + Buffer.from(output).toString("base64"));
  assert.deepEqual(await listPublishedSubjects(), [{ slug: "nursing", name: "Nursing", programCount: 1001, universityCount: 2, minTuition: 1000 }]);
  assert.equal(requests.length, 2);
  const summary = requests[0].searchParams;
  assert.ok(!summary.get("select").includes("tuition_international_max"));
  assert.equal(summary.get("status"), "eq.published");
  assert.equal(summary.get("university.status"), "eq.published");
  assert.equal(summary.get("university.country.is_launched"), "eq.true");
  assert.equal(summary.get("degree_level.name"), "neq.Foundation/Pathway");
  assert.deepEqual(summary.getAll("name"), ["not.ilike.diploma%", "not.ilike.certificate%", "not.ilike.advanced diploma%"]);
  assert.equal(summary.get("order"), "id.asc");
  assert.deepEqual(tags[0], ["programs:list", "universities:list"]);
  const detail = await getSubjectBySlug("nursing");
  assert.deepEqual(tags[1], ["subject:nursing", "programs:list", "universities:list"]);
  assert.equal(detail.programs.length, 1001);
  assert.equal(detail.minTuition, 1000);
  assert.equal(detail.maxTuition, 12500);
  const unknown = detail.programs.find(p => p.id === fixture[0].id);
  assert.equal(unknown.tuition, null);
  assert.equal(unknown.tuitionMax, null);
  assert.equal(unknown.ielts, null);
  assert.equal(unknown.durationYears, null);
  assert.equal(detail.programs.find(p => p.id === "1").tuition, 10000);
  const detailQuery = requests[2].searchParams;
  assert.ok(detailQuery.get("select").includes("tuition_international_max"));
  for (const key of ["status", "university.status", "university.country.is_launched", "degree_level.name", "name", "order"]) {
    assert.deepEqual(detailQuery.getAll(key), summary.getAll(key));
  }
  assert.equal(detailQuery.get("subject.slug"), "eq.nursing");
  console.log("Subject summary projection preserves filters, pagination, counts/fees; detailed program payload unchanged.");
} finally {
  delete globalThis.__subjectTestClient;
}
