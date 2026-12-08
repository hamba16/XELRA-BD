// scripts/audit/secret-scan.mjs  (v3, contextual proof corrections authorised 2026-12-08)
// Usage: node scripts/audit/secret-scan.mjs [--remote XELRA] [--tree]
// A hit is benign ONLY when a named proof rule applies. No proof => it stays "real". Values are never printed.
import { spawn, execFileSync } from "node:child_process";
import { createHash, createHmac, createPrivateKey, createPublicKey } from "node:crypto";
import { createInterface } from "node:readline";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > -1 ? process.argv[i + 1] : d; };
const scanTree = process.argv.includes("--tree");
const remote = arg("--remote", "XELRA");
const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] }).trim();
const unpublished = new Set(git("rev-list", "--all", "--not", `${remote}/main`).split(/\r?\n/).filter(Boolean));
if (scanTree) unpublished.add("WORKTREE");
const tips = [...new Set(git("for-each-ref", "--format=%(objectname)").split(/\r?\n/).filter(Boolean))];

const DEMO_JWT_SECRET = "super-secret-jwt-token-with-at-least-32-characters-long"; // Supabase local stack default, publicly documented
const DEFAULT_PW = new Set(["postgres", "password", "test", "supabase", "dev", "local"]);
const LOCALHOST = /^(localhost|127\.0\.0\.1|\[?::1\]?|host\.docker\.internal|db|postgres|supabase_db_[\w-]+)$/i;
const TESTISH = /(^|\/)(tests?|__tests__|fixtures?|e2e|\.github\/workflows|supabase\/seed|scripts\/audit)(\/|$)|\.(test|spec)\.[cm]?[jt]sx?$|docker-compose[^/]*\.ya?ml$|\.env\.example$|\.example$/i;
const SYNTH = /(fake|dummy|test|synthetic|local|demo|sample|example|ephemeral|dev-?only|ci[-_])/i;
const PLACEHOLDER = /^(?:<[^>]+>|\$\{[^}]+\}|your[-_]|changeme(?:$|[-_])|redacted(?:$|[-_])|x{4,}$|\*{3,}$|\.\.\.$)/i;
const EXPR = /^(\$\{\{?|\bsecrets\.|\benv\.|process\.env|import\.meta\.env|Deno\.env|\$env:|%[A-Z_]+%|^\$[A-Z_]+|^\{\{)/;
const IDENT = /^[A-Za-z_$][A-Za-z_$.]*(\(\))?$/; // identifiers or property paths, no digits

const fp = (v) => createHash("sha256").update(v).digest("hex").slice(0, 8);
const b64json = (s) => { try { return JSON.parse(Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")); } catch { return null; } };
const entropy = (s) => { const f = {}; for (const c of s) f[c] = (f[c] || 0) + 1; return -Object.values(f).reduce((a, n) => a + (n / s.length) * Math.log2(n / s.length), 0); };
const shape = (v) => `${v.length} chars, entropy ${entropy(v).toFixed(1)}, ${IDENT.test(v) ? "identifier-like" : /^[0-9a-f]+$/i.test(v) ? "hex" : /^[A-Za-z0-9+/=_-]+$/.test(v) ? "base64-like" : "mixed"}`;

const crossCache = new Map();
function crossUse(fragment) { // files OUTSIDE test/CI paths, at any ref tip, that contain the fragment
  if (crossCache.has(fragment)) return crossCache.get(fragment);
  let out = [];
  try { out = execFileSync("git", ["grep", "-l", "-F", "-e", fragment, ...tips], { encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "ignore"] }).split(/\r?\n/).filter(Boolean); } catch (error) { if (error.status !== 1) throw new Error("Cross-reference Git lookup failed; proof unavailable"); out = []; }
  const res = [...new Set(out.map((l) => l.slice(l.indexOf(":") + 1)))].filter((f) => !TESTISH.test(f));
  if (scanTree) {
    try { res.push(...execFileSync("git", ["grep", "--untracked", "--exclude-standard", "-l", "-F", "-e", fragment], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split(/\r?\n/).filter(f => f && !TESTISH.test(f))); }
    catch (error) { if (error.status !== 1) throw Error("Tree cross-reference lookup failed; proof unavailable"); }
  }
  crossCache.set(fragment, res); return res;
}

const counts = { benign: 0, review: 0, real_unpublished: 0, real_published: 0 };
const byRule = {}, samples = {}, hits = [], benignHits = [], testKeys = new Map();
const benign = (ctx, rule, sh) => { counts.benign++; benignHits.push({ file: ctx.file, commit: ctx.commit, rule, shape: sh }); byRule[rule] = (byRule[rule] || 0) + 1; const s = (samples[rule] ||= []); if (s.length < 3) s.push({ file: ctx.file, commit: ctx.commit.slice(0, 7), shape: sh }); };
const real = (ctx, pattern, value, note, extra = {}) => { const published = !unpublished.has(ctx.commit); counts[published ? "real_published" : "real_unpublished"]++; hits.push({ class: "real", pattern, file: ctx.file, commit: ctx.commit.slice(0, 7), published, length: value.length, fingerprint: fp(value), note, shape: shape(value), ...extra }); };
const review = (ctx, pattern, value, note, extra = {}) => { counts.review++; hits.push({ class: "review", pattern, file: ctx.file, commit: ctx.commit.slice(0, 7), published: !unpublished.has(ctx.commit), length: value.length, fingerprint: fp(value), note, ...extra }); };

function proveValue(v, f, quoted = false, urlPassword = false) {
  if ((!quoted || /^(?:\$\{|\$env:|%[A-Z_]+%)/.test(v)) && EXPR.test(v)) return "R3-expression-not-literal";
  if (!quoted && !urlPassword && /\.(?:[cm]?[jt]sx?|tf)$/.test(f) && IDENT.test(v)) return "R3-identifier-not-literal";
  if (PLACEHOLDER.test(v)) return "R0-placeholder";
  if (TESTISH.test(f) && SYNTH.test(v) && v.length < 64 && crossUse(v).length === 0) return "R7-synthetic-test-or-ci-value";
  return null;
}

function judgeJwt(ctx, tok) {
  const [h, p, s] = tok.split(".");
  const payload = b64json(p) || {};
  if (createHmac("sha256", DEMO_JWT_SECRET).update(`${h}.${p}`).digest("base64url") === s) return benign(ctx, "R1-supabase-local-demo-jwt", "HS256 signature verifies with the published local demo secret");
  if (payload.role === "anon") return benign(ctx, "R1b-anon-jwt-public-by-design", "role=anon");
  let host = null; try { host = new URL(payload.iss).host; } catch {}
  const claims = { claimNames: Object.keys(payload), iss: host };
  if (payload.role === "service_role") return real(ctx, "jwt", tok, "service_role JWT not signed with the public demo secret", claims);
  return real(ctx, "jwt", tok, "JWT with real-looking issuer or outside test paths; unproven", claims);
}

function judgePem(ctx, label, body) {
  const b = body.replace(/\\n|\\r|[^A-Za-z0-9+/=]/g, "");
  if (b.length < 80) return benign(ctx, "R4-pem-header-only-mention", `header with ${b.length} base64 chars (no key body)`);
  try {
    const priv = createPrivateKey(`-----BEGIN ${label}-----\n${b.match(/.{1,64}/g).join("\n")}\n-----END ${label}-----`);
    const jwk = createPublicKey(priv).export({ format: "jwk" });
    const frag = String(jwk.n || jwk.x || "").slice(0, 40);
    if (!frag) return real(ctx, "private-key", b, "parsed key but no public fragment to cross-check");
    const uses = crossUse(frag);
    const fpub = fp(frag);
    if (TESTISH.test(ctx.file) && uses.length === 0) { testKeys.set(fpub, ctx.file); return benign(ctx, "R5-test-keypair-public-half-unused-outside-tests", `parsed ${priv.asymmetricKeyType} key; public fingerprint ${fpub}`); }
    return real(ctx, "private-key", b, TESTISH.test(ctx.file) ? "public half also appears outside test paths" : "complete private key outside test paths", { publicFingerprint: fpub, alsoUsedIn: uses.slice(0, 5) });
  } catch { return real(ctx, "private-key", b, "long key-like body that does not parse; unproven"); }
}

const rules = [
  { name: "jwt", re: /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, run: (ctx, m) => judgeJwt(ctx, m[0]) },
  { name: "aws-key", re: /AKIA[0-9A-Z]{16}/g, run: (ctx, m) => real(ctx, "aws-key", m[0], "AWS access key id shape") },
  { name: "stripe-live", re: /sk_live_[0-9a-zA-Z]{16,}/g, run: (ctx, m) => real(ctx, "stripe-live", m[0], "live key shape") },
  { name: "db-url", re: /postgres(?:ql)?:\/\/([^:\s\/@]+):([^@\s]{6,})@([^\s:\/?#]+)/g,
    run: (ctx, m) => { const [, , pw, host] = m;
      if (TESTISH.test(ctx.file) && /(?:^|\.)example\.invalid$/i.test(host) && DEFAULT_PW.has(pw.toLowerCase())) return benign(ctx, "R7-reserved-invalid-test-db-url", "reserved example.invalid host and public default password in test code");
      if (LOCALHOST.test(host) && DEFAULT_PW.has(pw.toLowerCase())) return benign(ctx, "R2-local-default-db-credential", `host ${host}, well-known default password`);
      const rule = proveValue(pw, ctx.file, true, true); if (rule && LOCALHOST.test(host)) return benign(ctx, rule, shape(pw));
      if (rule && rule.startsWith("R3")) return benign(ctx, rule, shape(pw)); if (rule === "R0-placeholder") return benign(ctx, rule, shape(pw));
      return real(ctx, "db-url-password", pw, `non-local host (${/supabase|pooler|aws|azure|gcp/i.test(host) ? "hosted" : "other"}) or unproven value`); } },
  { name: "secret-assignment", re: /(SERVICE_ROLE_KEY|CLIENT_SECRET|SECRET_ACCESS_KEY|API_TOKEN|R2_SECRET[A-Z_]*|PRIVATE_KEY|AUTH_TOKEN|DATABASE_PASSWORD)\s*[:=]\s*(["'`]?)([^\s"'`#,;)]{16,})/gi,
    run: (ctx, m) => { const rule = proveValue(m[3], ctx.file, Boolean(m[2])); return rule ? benign(ctx, rule, shape(m[3])) : real(ctx, "secret-assignment", m[3], `unproven literal assigned to ${m[1]}`); } },
];

let ctx = { commit: "", file: "" }, pem = null;
const endPem = () => { if (pem) { judgePem(pem.ctx, pem.label, pem.body); pem = null; } };
const child = spawn("git", ["log", "--all", "--no-color", "-p", "-U0", "--format=@@@%H"], { stdio: ["ignore", "pipe", "inherit"] });
const rl = createInterface({ input: child.stdout, crlfDelay: Infinity });
rl.on("line", (line) => {
  if (line.startsWith("@@@")) { endPem(); ctx = { commit: line.slice(3), file: "" }; return; }
  if (line.startsWith("+++ ")) { endPem(); ctx = { commit: ctx.commit, file: line.slice(6) }; return; }
  if (line.startsWith("@@ ") || line.startsWith("diff ") || line.startsWith("--- ")) { endPem(); return; }
  if (!line.startsWith("+")) { endPem(); return; }
  inspectLine(line.slice(1));
});
function inspectLine(text) {
  if (pem) {
    const end = text.search(/-----END [A-Z ]*PRIVATE KEY-----/);
    if (end > -1) { pem.body += text.slice(0, end); endPem(); }
    else if (/^[A-Za-z0-9+/=\s\\n"',]*$/.test(text) && pem.lines++ < 120) pem.body += text; else endPem();
  }
  const pm = /-----BEGIN ([A-Z ]*PRIVATE KEY)-----/.exec(text);
  if (pm) { const rest = text.slice(pm.index + pm[0].length); const end = rest.search(/-----END [A-Z ]*PRIVATE KEY-----/);
    if (end > -1) judgePem({ ...ctx }, pm[1], rest.slice(0, end)); else pem = { ctx: { ...ctx }, label: pm[1], body: rest, lines: 0 }; }
  for (const r of rules) { r.re.lastIndex = 0; let m; while ((m = r.re.exec(text))) r.run({ ...ctx }, m); }
}
child.on("error", () => { console.error("History Git process failed; scan incomplete"); process.exitCode = 3; });
child.on("close", (code) => {
  if (code !== 0) { console.error("History Git process failed; scan incomplete"); process.exitCode = 3; return; }
  endPem();
  if (scanTree) {
    for (const file of new Set(git("ls-files", "--cached", "--others", "--exclude-standard", "-z").split("\0").filter(Boolean))) {
      if (!existsSync(file)) continue; // tracked deletions have no current bytes
      const bytes = readFileSync(file);
      if (bytes.includes(0)) continue; // binary assets; history still scans their text patches
      ctx = { commit: "WORKTREE", file };
      for (const line of bytes.toString("utf8").split(/\r?\n/)) inspectLine(line);
      endPem();
    }
  }
  mkdirSync(".validation", { recursive: true });
  writeFileSync(".validation/secret-scan.json", JSON.stringify({ remote, scanTree, counts, byRule, testKeyFingerprints: [...testKeys.entries()], hits }, null, 2));
  writeFileSync(".validation/secret-triage-samples.json", JSON.stringify(samples, null, 2));
  writeFileSync(".validation/secret-benign-occurrences.json", JSON.stringify(benignHits, null, 2));
  console.log(JSON.stringify({ counts, byRule }));
  process.exit(counts.real_unpublished > 0 ? 2 : 0);
});
