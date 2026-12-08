import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { docs, auditDocs } from "../scripts/audit/docs-audit.mjs";
import { moduleTable } from "../scripts/audit/module-docs.mjs";
import { tokenTable } from "../scripts/audit/token-docs.mjs";
test("maintained documents refer to existing paths and scripts", () => {
  assert.deepEqual(auditDocs().filter(h => ["missing-path","missing-script"].includes(h.kind)), []);
});
test("one design document and one bounded dated evidence ledger", () => {
  assert.deepEqual(docs().filter(p=>/DESIGN_SYSTEM\.md$/i.test(p)), ["DESIGN_SYSTEM.md"]);
  const state=readFileSync("docs/STATE.md","utf8");
  assert.ok(state.trimEnd().split("\n").length<=60);
  assert.match(state,/\d{4}-\d{2}-\d{2}/); assert.match(state,/UNVERIFIED/);
});
test("retired directions and measured results stay in their designated records", () => {
  assert.deepEqual(auditDocs().filter(h => h.kind === "retired-direction" && !h.file.startsWith("docs/decisions/")), []);
  assert.deepEqual(auditDocs().filter(h => h.kind === "measured-count" && h.file !== "docs/STATE.md"), []);
});
test("module truth table matches navigation registry", () => {
  assert.ok(readFileSync("docs/IMPLEMENTATION.md","utf8").includes(moduleTable()));
});
test("design token table matches the shared token authority", () => {
  assert.ok(readFileSync("DESIGN_SYSTEM.md", "utf8").includes(tokenTable()));
});
