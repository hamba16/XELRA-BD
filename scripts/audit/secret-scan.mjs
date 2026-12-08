// scripts/audit/secret-scan.mjs
// Usage: node scripts/audit/secret-scan.mjs [--remote XELRA] [--explain <fingerprint>]
import { spawn, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createInterface } from "node:readline";
import { mkdirSync, writeFileSync } from "node:fs";

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > -1 ? process.argv[i + 1] : d; };
const remote = arg("--remote", "XELRA");
const explain = arg("--explain", null);
const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 28 }).trim();

const unpublished = new Set(git("rev-list", "--all", "--not", `${remote}/main`).split(/\r?\n/).filter(Boolean));
const PLACEHOLDER = /^(<.*>|\$\{.*\}|process\.env|import\.meta|deno\.env)|your[-_]|example|changeme|redacted|x{4,}|\*{3,}|placeholder|dummy|fake|synthetic|\.\.\./i;
const fp = (v) => createHash("sha256").update(v).digest("hex").slice(0, 8);
const b64 = (s) => { try { return JSON.parse(Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")); } catch { return null; } };

const rules = [
  { name: "jwt", re: /eyJ[A-Za-z0-9_-]{10,}\.(eyJ[A-Za-z0-9_-]{10,})\.[A-Za-z0-9_-]{10,}/g,
    classify: (m) => { const p = b64(m[1]); const role = p && p.role;
      if (role === "anon") return { cls: "benign", note: "anon JWT (public by design)", claims: p };
      if (role === "service_role") return { cls: "real", note: "service_role JWT", claims: p };
      return { cls: "review", note: "jwt with other or no role claim", claims: p }; } },
  { name: "private-key", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g, classify: () => ({ cls: "real" }) },
  { name: "aws-key", re: /AKIA[0-9A-Z]{16}/g, classify: () => ({ cls: "real" }) },
  { name: "stripe-live", re: /sk_live_[0-9a-zA-Z]{16,}/g, classify: () => ({ cls: "real" }) },
  { name: "db-url-password", re: /postgres(?:ql)?:\/\/[^:\s\/@]+:([^@\s]{6,})@/g,
    classify: (m) => ({ cls: PLACEHOLDER.test(m[1]) ? "benign" : "real", val: m[1] }) },
  { name: "secret-assignment",
    re: /(SERVICE_ROLE_KEY|CLIENT_SECRET|SECRET_ACCESS_KEY|API_TOKEN|R2_SECRET[A-Z_]*|PRIVATE_KEY|AUTH_TOKEN|DATABASE_PASSWORD)\s*[:=]\s*["']?([^\s"'#,;)]{16,})/gi,
    classify: (m) => ({ cls: PLACEHOLDER.test(m[2]) ? "benign" : "real", val: m[2] }) },
];

const counts = { benign: 0, review: 0, real_unpublished: 0, real_published: 0 };
const hits = [];
let commit = "", file = "";
const child = spawn("git", ["log", "--all", "--no-color", "-p", "-U0", "--format=@@@%H"], { stdio: ["ignore", "pipe", "inherit"] });
const rl = createInterface({ input: child.stdout, crlfDelay: Infinity });
rl.on("line", (line) => {
  if (line.startsWith("@@@")) { commit = line.slice(3); return; }
  if (line.startsWith("+++ ")) { file = line.slice(6); return; }
  if (!line.startsWith("+") || line.startsWith("+++")) return;
  const text = line.slice(1);
  if (text.length > 4000) return;
  for (const r of rules) {
    r.re.lastIndex = 0;
    let m;
    while ((m = r.re.exec(text))) {
      const c = r.classify(m);
      const value = c.val ?? m[0];
      if (c.cls === "benign") { counts.benign++; continue; }
      const published = !unpublished.has(commit);
      const rec = { class: c.cls, pattern: r.name, file, commit: commit.slice(0, 7), published, length: value.length, fingerprint: fp(value), note: c.note, claimNames: c.claims ? Object.keys(c.claims) : undefined, iss: c.claims && typeof c.claims.iss === "string" ? (() => { try { return new URL(c.claims.iss).host; } catch { return "n/a"; } })() : undefined };
      if (c.cls === "review") counts.review++; else counts[published ? "real_published" : "real_unpublished"]++;
      hits.push(rec);
    }
  }
});
rl.on("close", () => {
  if (explain) { console.log(JSON.stringify(hits.filter((h) => h.fingerprint === explain), null, 2)); return; }
  mkdirSync(".validation", { recursive: true });
  writeFileSync(".validation/secret-scan.json", JSON.stringify({ remote, counts, hits }, null, 2));
  console.log(JSON.stringify(counts));
  process.exit(counts.real_unpublished > 0 ? 2 : 0);
});
