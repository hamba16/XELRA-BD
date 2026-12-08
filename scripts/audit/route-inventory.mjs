import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { modules } from "../../apps/web/src/modules.ts";
const source=readFileSync("apps/web/src/main.tsx","utf8");
const families=Object.fromEntries(modules.filter(m=>m.status!=="planned").map(m=>[m.id,m.family[0].toUpperCase()+m.family.slice(1)]));
const routes=[...new Set([...source.matchAll(/page === "([\w-]+)"/g)].map(m=>m[1]))].map(id=>({id,path:`/${id}`,family:families[id]||"Overview",embeddedFamilies:id==="documents"?["Reader"]:id==="requests"?["Detail","Workflow"]:[]}));
const components=[...source.matchAll(/(?:lazy\(\(\) => import\("\.\/([^"/]+)"\)|import \{ ([^}]+) \} from "\.\/([^"/]+)")/g)].map(m=>m[1]||m[3]);
mkdirSync(".validation",{recursive:true}); writeFileSync(".validation/route-inventory.json",JSON.stringify({routes,components},null,2));
console.log(routes.map(r=>`${r.path}: ${r.family}`).join("\n"));
