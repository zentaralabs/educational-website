import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync(new URL("./seed_deadlines.mjs", import.meta.url), "utf8")
  .replace(/^import .*;\n/gm, "");
const run = new Function("pg", "fs", "process", "console", `return (async () => { ${source} })();`);

async function exercise(present, fail = false) {
  const statements = [];
  const errors = [];
  let exitCode = 0;
  class Client {
    async connect() {}
    async end() {}
    async query(sql) {
      statements.push(sql.trim());
      if (sql.includes("select exists")) return { rows: [{ present }] };
      if (sql.includes("insert into deadline_types")) {
        if (fail) throw new Error("simulated insert failure");
        return { rows: [{ id: 1 }] };
      }
      return { rows: [] };
    }
  }
  await run({ Client }, { readFileSync: () => "DATABASE_URL=fixture" },
    { exit: (code) => { exitCode = code; } },
    { log() {}, error: (...args) => errors.push(args.join(" ")) });
  assert.ok(statements.includes("begin"));
  assert.ok(statements.some(sql => sql.startsWith("lock table deadlines")));
  assert.ok(!statements.some(sql => /delete from deadlines/i.test(sql)));
  if (present || fail) {
    assert.equal(exitCode, 1);
    assert.ok(statements.includes("rollback"));
    assert.ok(!statements.includes("commit"));
  } else {
    assert.equal(exitCode, 0);
    assert.ok(statements.includes("commit"));
  }
  if (present) {
    assert.match(errors.join(" "), /refuses a populated table/);
    assert.ok(!statements.some(sql => sql.includes("insert into")));
  }
}

await exercise(true);
await exercise(false);
await exercise(false, true);
console.log("Deadline bootstrap protects populated tables and rolls back failed inserts.");
