import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import postcss from 'postcss';
import { chromium } from 'playwright';

const root = resolve('apps/web/public/brand/xelra');
export const sharedMarks = [
  ['symbol-dark.svg', 'dark'], ['symbol-light.svg', 'light'], ['symbol-tile-dark.svg', 'dark'],
  ['wordmark-dark.svg', 'dark'], ['wordmark-light.svg', 'light'],
  ['XELRA-by-Dreniak-dark.svg', 'dark'], ['XELRA-by-Dreniak-light.svg', 'light'],
  ['XELRA-stacked-dark.svg', 'dark'], ['XELRA-stacked-light.svg', 'light'],
  ['favicon.svg', 'dark'], ['icon-maskable.svg', 'dark'], ['og-card.svg', 'dark'],
];
export function brandColours(surface) {
  const tokens = new Map();
  postcss.parse(readFileSync('packages/lab/src/ui/tokens.css', 'utf8')).walkRules(':root', rule => {
    rule.walkDecls(declaration => tokens.set(declaration.prop, declaration.value));
  });
  function value(name) {
    const raw = tokens.get(name);
    if (!raw) throw Error(`Unknown brand token ${name}`);
    return raw.startsWith('var(') ? value(raw.slice(4, -1)) : raw.toUpperCase();
  }
  return surface === 'dark'
    ? { eng: value('--brand-mark-eng'), amg: value('--brand-mark-amg') }
    : { eng: value('--brand-red'), amg: value('--brand-indigo') };
}

// Preserve the existing vector geometry, type outlines, masks and monochrome variants.
// Raster files are exports of the SVG sources, not separately recoloured images.
if (process.argv.includes('--write')) {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ deviceScaleFactor: 1 });
    for (const [name, surface] of sharedMarks) {
      const svg = readFileSync(resolve(root, name), 'utf8');
      const colours = brandColours(surface);
      const updated = await page.evaluate(({ svg, colours, name }) => {
        const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
        if (doc.querySelector('parsererror')) throw Error(`Invalid SVG: ${name}`);
        const strands = [...doc.querySelectorAll('g[mask]')];
        if (!strands.length) throw Error(`Missing crossing geometry: ${name}`);
        for (const strand of strands) {
          for (const line of strand.querySelectorAll('line')) {
            line.setAttribute('stroke', colours.amg);
            line.setAttribute('data-division', 'asset-management');
          }
          for (const line of strand.parentElement.children) {
            if (line.localName !== 'line') continue;
            line.setAttribute('stroke', colours.eng);
            line.setAttribute('data-division', 'engineering');
          }
        }
        if (name === 'og-card.svg') {
          const band = doc.querySelector('rect[height="8"]');
          if (!band) throw Error('Missing social-card brand band');
          band.setAttribute('width', '600');
          band.setAttribute('fill', colours.eng);
          const blue = doc.getElementById('asset-management-band') || band.cloneNode();
          blue.setAttribute('id', 'asset-management-band');
          blue.setAttribute('x', '600');
          blue.setAttribute('fill', colours.amg);
          if (!blue.parentNode) band.after(blue);
        }
        return new XMLSerializer().serializeToString(doc);
      }, { svg, colours, name });
      writeFileSync(resolve(root, name), `${updated}\n`);
    }
    const exports = [
      ['favicon.svg', 'favicon-16.png', 16, 16], ['favicon.svg', 'favicon-32.png', 32, 32],
      ['favicon.svg', 'favicon-48.png', 48, 48], ['symbol-tile-dark.svg', 'apple-touch-icon-180.png', 180, 180],
      ['symbol-tile-dark.svg', 'icon-192.png', 192, 192], ['symbol-tile-dark.svg', 'icon-512.png', 512, 512],
      ['icon-maskable.svg', 'icon-maskable-512.png', 512, 512], ['og-card.svg', 'og-card.png', 1200, 630],
      ['wordmark-light.svg', 'wordmark-light@2x.png', 899, 199],
      ['XELRA-by-Dreniak-light.svg', 'XELRA-by-Dreniak-light@2x.png', 837, 198],
    ];
    for (const [source, destination, width, height] of exports) {
      const data = readFileSync(resolve(root, source)).toString('base64');
      await page.setViewportSize({ width, height });
      await page.setContent(`<style>html,body{margin:0;background:transparent}img{display:block;width:100%;height:100%}</style><img width="${width}" height="${height}" src="data:image/svg+xml;base64,${data}" />`);
      await page.locator('img').evaluate(img => img.decode());
      await page.screenshot({ path: resolve(root, destination), omitBackground: true });
    }
    // ICO container with the same PNG exports used by the browser links.
    const sizes = [16, 32, 48], frames = sizes.map(size => readFileSync(resolve(root, `favicon-${size}.png`)));
    const directory = Buffer.alloc(6 + 16 * sizes.length);
    directory.writeUInt16LE(1, 2); directory.writeUInt16LE(sizes.length, 4);
    let offset = directory.length;
    sizes.forEach((size, index) => {
      const entry = 6 + index * 16;
      directory[entry] = size; directory[entry + 1] = size;
      directory.writeUInt16LE(1, entry + 4); directory.writeUInt16LE(32, entry + 6);
      directory.writeUInt32LE(frames[index].length, entry + 8); directory.writeUInt32LE(offset, entry + 12);
      offset += frames[index].length;
    });
    writeFileSync(resolve(root, 'favicon.ico'), Buffer.concat([directory, ...frames]));
    console.log('Updated shared red/blue SVG marks and their PNG/ICO exports.');
  } finally { await browser.close(); }
}
