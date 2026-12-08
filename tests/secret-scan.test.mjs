import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const scanner = fileURLToPath(new URL("../scripts/audit/secret-scan.mjs", import.meta.url));
test("history proof accepts references and local defaults, rejects quoted literals and hosted passwords", () => {
  const cwd = mkdtempSync(join(tmpdir(), "xelra-scan-"));
  const git = (...args) => execFileSync("git", args, { cwd, stdio: "pipe" }).toString().trim();
  try {
    git("init", "-b", "main");
    git("config", "user.name", "Scanner Test");
    git("config", "user.email", "scanner@example.invalid");
    writeFileSync(join(cwd, "README.md"), "Synthetic disposable scanner fixture.\n");
    git("add", "."); git("commit", "-m", "base");
    git("update-ref", "refs/remotes/XELRA/main", "HEAD");
    mkdirSync(join(cwd, "tests"));
    const name = ["CLIENT", "SECRET"].join("_");
    const opaque = ["Opaque", "Alphabetic", "Credential"].join("");
    writeFileSync(join(cwd, "config.mjs"), [
      `${name} = env.EXTERNAL_CLIENT_SECRET;`,
      `${name} = "${opaque}";`,
      `${name} = "process.env.EXTERNAL_CLIENT_SECRET";`,
      `const remote = "${"postgres"}://user:postgres@host.scanner-test.invalid/db";`,
      `const local = "postgres://user:postgres@127.0.0.1/db";`,
    ].join("\n"));
    writeFileSync(join(cwd, "tests", "fixture.mjs"), `${name} = "synthetic-ci-scanner-fixture-27";\n`);
    git("add", "."); git("commit", "-m", "fixtures");
    const run = () => spawnSync(process.execPath, [scanner, "--remote", "XELRA"], { cwd, encoding: "utf8" });
    let result = run();
    assert.equal(result.status, 2, result.stderr);
    const report = JSON.parse(readFileSync(join(cwd, ".validation", "secret-scan.json"), "utf8"));
    assert.equal(report.counts.real_unpublished, 3);
    assert.equal(report.byRule["R2-local-default-db-credential"], 1);
    assert.equal(report.byRule["R3-expression-not-literal"], 1);
    assert.equal(report.byRule["R7-synthetic-test-or-ci-value"], 1);
    assert.equal(JSON.stringify(report).includes(opaque), false);
    assert.equal(result.stdout.includes(opaque), false);
    git("update-ref", "refs/remotes/XELRA/main", "HEAD");
    result = run();
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(readFileSync(join(cwd, ".validation", "secret-scan.json"))).counts.real_published, 3);
    writeFileSync(join(cwd, "uncommitted.mjs"), `${name} = "${opaque}";\n`);
    result = spawnSync(process.execPath, [scanner, "--remote", "XELRA", "--tree"], { cwd, encoding: "utf8" });
    assert.equal(result.status, 2, result.stderr);
    const tree = JSON.parse(readFileSync(join(cwd, ".validation", "secret-scan.json")));
    assert.equal(tree.counts.real_unpublished, 4);
    assert.ok(tree.hits.some(hit => hit.file === "uncommitted.mjs" && !hit.published));
    assert.equal(result.stdout.includes(opaque), false);
    const invalid = spawnSync(process.execPath, [scanner, "--remote", "missing"], { cwd, encoding: "utf8" });
    assert.notEqual(invalid.status, 0, "missing Git evidence must not pass");
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});
