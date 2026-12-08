import { readFileSync, writeFileSync } from "node:fs";
import { modules } from "../../apps/web/src/modules.ts";
export const moduleTable = () => [
  "| Module | Status | What exists | What is missing |",
  "|---|---|---|---|",
  ...modules.map(m => `| ${m.label} | ${m.status} | ${m.exists} | ${m.missing} |`),
].join("\n");
if (process.argv.includes("--write")) writeFileSync("docs/IMPLEMENTATION.md", `# Implemented behaviour\n\nThe registry describes local implementation, not production certification. Database RLS and private file authorization remain authoritative.\n\n<!-- modules:start -->\n${moduleTable()}\n<!-- modules:end -->\n\nCurrent evidence and external acceptance gates: [STATE.md](STATE.md). Both blueprint files remain source authority.\n`);
if (process.argv.includes("--check") && !readFileSync("docs/IMPLEMENTATION.md","utf8").includes(moduleTable())) throw Error("Module documentation is out of date");
