import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
const skip = new Set(["node_modules", ".git", "out", "test-results", ".validation", ".tools", ".terraform", "source", "xelra-sim-kit"]);
export function docs(dir = ".") { return readdirSync(dir,{withFileTypes:true}).flatMap(e => skip.has(e.name) ? [] : e.isDirectory() ? docs(join(dir,e.name)) : e.name.endsWith(".md") ? [join(dir,e.name).replaceAll("\\","/")] : []); }
export function auditDocs() {
  const scripts = JSON.parse(readFileSync("package.json", "utf8")).scripts;
  const lab = JSON.parse(readFileSync("packages/lab/package.json", "utf8")).scripts;
  return docs().flatMap(file => {
    if (["XELRA_BLUEPRINT.md","files/XELRA_Blueprint.md"].includes(file)) return [];
    const localPackage = join(dirname(file), "package.json");
    const localScripts = existsSync(localPackage) ? JSON.parse(readFileSync(localPackage, "utf8")).scripts : scripts;
    return readFileSync(file,"utf8").split("\n").flatMap((line,i) => {
      const hits = [];
      for (const [,path] of line.matchAll(/`((?:apps|packages|docs|infrastructure|supabase|workers|tests|scripts|files)\/[\w./@-]+\.\w+)`/g)) if (!existsSync(path)) hits.push({kind:"missing-path",value:path});
      for (const [,s] of line.matchAll(/npm run ([\w:-]+)/g)) if (!(line.includes("-w packages/lab") ? lab : localScripts)[s]) hits.push({kind:"missing-script",value:s});
      if (/\b\d+\s+(Node|Python|lab|Chromium)\b.*\b(pass|passed)\b/i.test(line)) hits.push({kind:"measured-count"});
      if (/(upscale\/v\d|ui-upscale|redesign\/clear-structure|preview\/development-profiles|working ledger|liquid corporate rebase)/i.test(line)) hits.push({kind:"retired-direction"});
      return hits.map(h => ({file,line:i+1,...h}));
    });
  });
}
if (process.argv[1]?.replaceAll("\\","/").endsWith("docs-audit.mjs")) {
  const hits=auditDocs(); mkdirSync(".validation",{recursive:true}); writeFileSync(".validation/docs-audit.json",JSON.stringify(hits,null,2));
  console.log(JSON.stringify(Object.fromEntries([...new Set(hits.map(h=>h.kind))].map(k=>[k,hits.filter(h=>h.kind===k).length])),null,2));
}
