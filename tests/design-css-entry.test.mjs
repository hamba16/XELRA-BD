import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import postcss from 'postcss';
const sheets=['base','chrome','surfaces','pages','accessibility'];
test('Crossing System enters through exactly six layered imports',()=>{
 const ast=postcss.parse(readFileSync('apps/web/src/style.css','utf8'));
 const nodes=ast.nodes.filter(n=>n.type!=='comment');
 assert.equal(nodes.length,7);
 assert.equal(nodes[0].name,'layer');
 assert.equal(nodes[0].params,'tokens, base, chrome, surfaces, pages, accessibility');
 assert.deepEqual(nodes.slice(1).map(n=>[n.name,n.params]),[
  ['import','"../../../packages/lab/src/ui/tokens.css" layer(tokens)'],
  ...sheets.map(s=>['import',`"./design/${s}.css" layer(${s})`]),
 ]);
 assert.deepEqual(readdirSync('apps/web/src/design').filter(n=>n.endsWith('.css')).sort(),sheets.map(s=>s+'.css').sort());
 const main=readFileSync('apps/web/src/main.tsx','utf8');
 assert.deepEqual([...main.matchAll(/^import\s+["']([^"']+\.css)["'];/gm)].map(m=>m[1]),['./style.css']);
});
