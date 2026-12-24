import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);
const row = {
  id: "6f57074a-7cad-4c66-b652-b643ff023b8c",
  university_id: "4213c0d1-4614-4cc4-b66d-321cf5119b92",
  slug: "bachelor-of-science", status: "published",
  seo_noindex: false, has_own_page: true, content_indexable: true,
  tuition_international: 63600, description: "Updated source-based guidance",
  updated_at: "2026-12-24T10:00:00Z", last_verified_at: "2026-12-24",
};
const previous = { ...row, tuition_international: 54000, last_verified_at: "2026-08-21" };
const event = { type: "UPDATE", schema: "public", table: "programs", record: row, old_record: previous };
const canonical = {id: row.id, slug: row.slug, university_id: row.university_id,
  updated_at: "2026-12-24T10:00:00+00:00", university: {slug: "university-of-sydney"}};
let found = canonical;
let reads = 0;
let lookupFilters = {};
const client = {
  from(table) { assert.equal(table, "programs"); return this; },
  select(fields) { assert.match(fields, /university:universities!inner/); return this; },
  eq(k,v) { lookupFilters[k] = v; return this; },
  async maybeSingle() { reads++; return {data: found, error: null}; },
};
function compile(relative, imports = {}) {
  const output = ts.transpileModule(fs.readFileSync(new URL("../" + relative, import.meta.url), "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const box = {exports: {}};
  new Function("require","module","exports",output)(
    (name) => imports[name] ?? require(name), box, box.exports);
  return box.exports;
}
const impl = compile("src/lib/program-indexnow.ts", {
  "@supabase/supabase-js": {createClient: () => client},
});
const { programIndexNowPaths, isMeaningfulProgramChange } = impl;
const path = "/universities/university-of-sydney/programs/bachelor-of-science";
assert.deepEqual(await programIndexNowPaths(event), [path]);
assert.equal(reads, 1);
assert.deepEqual(lookupFilters, {
  id:row.id,status:"published",seo_noindex:false,content_indexable:true,has_own_page:true,
  "university.status":"published","university.country.is_launched":true,
});
assert.equal(isMeaningfulProgramChange({...event, old_record:{...row,updated_at:"2026-12-23",last_verified_at:"2026-12-23"}}),false);
for (const [key,value] of [["status","draft"],["seo_noindex",true],["has_own_page",false],["content_indexable",false],["slug","../somewhere"],["id","invalid"]]) {
  assert.deepEqual(await programIndexNowPaths({...event,record:{...row,[key]:value}}), []);
}
assert.deepEqual(await programIndexNowPaths({...event,old_record:null}),[]);
assert.deepEqual(await programIndexNowPaths({...event,type:"DELETE"}),[]);
assert.deepEqual(await programIndexNowPaths({...event,schema:"private"}),[]);
assert.equal(reads,1,"no additional reads for ineligible events");
assert.deepEqual(await programIndexNowPaths({...event,type:"INSERT",old_record:null}),[path]);
for (const invalid of [null,{...canonical,slug:"new-slug"},{...canonical,updated_at:"2026-12-25T00:00:00Z"},{...canonical,university:{slug:"../bad"}}]) {
  assert.deepEqual(await programIndexNowPaths(event,async()=>invalid),[]);
}
assert.deepEqual(await programIndexNowPaths(event,async()=>{throw Error("DB temporarily unavailable")}),[]);

// Execute the route handler using isolated mocks. No live requests or cache changes.
const tags=[], sent=[];
const route = compile("src/app/api/revalidate/route.ts", {
  "next/cache": {revalidateTag: (tag)=>tags.push(tag)},
  "next/server": {NextResponse:{json:(body,opts)=>({body,status:opts?.status??200})}},
  "@/lib/indexnow": {pingIndexNow: async (paths)=>{sent.push(paths);return true;}},
  "@/lib/program-indexnow": impl,
});
process.env.REVALIDATE_WEBHOOK_SECRET = "test-only-secret";
const req=(body,secret="test-only-secret")=>({headers:new Headers({"x-revalidate-secret":secret}),json:async()=>body});
assert.equal((await route.POST(req(event,"bad"))).status,401);
assert.equal(sent.length,0);
const result=await route.POST(req(event));
assert.equal(result.status,200);
assert.deepEqual(result.body.indexNow,{paths:[path],pinged:true});
assert.deepEqual(tags,["programs:list","program:bachelor-of-science"]);
assert.deepEqual(sent,[[path]]);
assert.deepEqual((await route.POST(req({...event,old_record:row}))).body.indexNow,{paths:[],pinged:false});
assert.equal(sent.length,1);
assert.deepEqual((await route.POST(req({...event,table:"guides",record:{slug:"guide"}}))).body.indexNow,{paths:["/guides","/guides/guide"],pinged:true});
console.log("Course IndexNow: canonical eligibility, meaningful edits, stale events, auth and existing guide routing passed.");
