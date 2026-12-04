import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const [beforeP, afterP, region, min = '2'] = process.argv.slice(2);
const a = PNG.sync.read(readFileSync(beforeP)), b = PNG.sync.read(readFileSync(afterP));
if (a.width !== b.width || a.height !== b.height) { console.error(`size mismatch ${a.width}x${a.height} vs ${b.width}x${b.height}`); process.exit(2); }
const [x, y, w, h] = region ? region.split(',').map(Number) : [0, 0, a.width, a.height];
const crop = img => { const o = new PNG({ width: w, height: h }); PNG.bitblt(img, o, x, y, w, h, 0, 0); return o; };
const A = crop(a), B = crop(b), D = new PNG({ width: w, height: h });
const diff = pixelmatch(A.data, B.data, D.data, w, h, { threshold: 0.1 });
const pct = 100 * diff / (w * h);
writeFileSync(afterP.replace(/\.png$/, '.diff.png'), PNG.sync.write(D));
console.log(`changed pixels: ${pct.toFixed(2)}% (need >= ${min}%)`);
process.exit(pct >= Number(min) ? 0 : 1);
