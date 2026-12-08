import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
const source=readFileSync("apps/web/src/main.tsx","utf8");
const families={inbox:"Overview",engineering:"Overview",assets:"Overview",requests:"Collection",projects:"Collection",documents:"Reader",people:"Collection",finance:"Overview",capture:"Workflow",settings:"Workflow",help:"Collection",admin:"Overview",__style:"Overview"};
const routes=[...new Set([...source.matchAll(/page === "([\w-]+)"/g)].map(m=>m[1]))].map(id=>({id,path:`/${id}`,family:families[id]||"Overview"}));
const components=[...source.matchAll(/(?:lazy\(\(\) => import\("\.\/([^"/]+)"\)|import \{ ([^}]+) \} from "\.\/([^"/]+)")/g)].map(m=>m[1]||m[3]);
mkdirSync(".validation",{recursive:true}); writeFileSync(".validation/route-inventory.json",JSON.stringify({routes,components},null,2));
console.log(routes.map(r=>`${r.path}: ${r.family}`).join("\n"));
