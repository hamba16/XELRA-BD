import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { PNG } from 'pngjs';
import { brandColours, sharedMarks } from '../scripts/brand-assets.mjs';

test('shared XELRA marks give both divisions equal strands using the source brand tokens', () => {
  for (const [name, surface] of sharedMarks) {
    const svg = readFileSync(`apps/web/public/brand/xelra/${name}`, 'utf8');
    const colours = brandColours(surface);
    const lines = [...svg.matchAll(/<line\b[^>]+>/g)].map(match => match[0]);
    const engineering = lines.filter(line => line.includes('data-division="engineering"'));
    const assets = lines.filter(line => line.includes('data-division="asset-management"'));
    assert.ok(engineering.length >= 2, name);
    assert.equal(engineering.length, assets.length, name);
    assert.ok(engineering.every(line => line.includes(`stroke="${colours.eng}"`)), name);
    assert.ok(assets.every(line => line.includes(`stroke="${colours.amg}"`)), name);
    // Black mask strokes must remain black to preserve the crossing geometry.
    for (const mask of svg.matchAll(/<mask\b[^>]*>(.*?)<\/mask>/g)) {
      assert.doesNotMatch(mask[1], /data-division=/, name);
    }
  }
});

test('published icon and social-card raster exports contain both red and blue', () => {
  for (const name of ['favicon-16.png', 'favicon-32.png', 'favicon-48.png', 'apple-touch-icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'og-card.png']) {
    const { data } = PNG.sync.read(readFileSync(`apps/web/public/brand/xelra/${name}`));
    let red = 0, blue = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      if (data[i] > data[i + 2] * 1.3 && data[i] > data[i + 1] * 1.3) red++;
      if (data[i + 2] > data[i] * 1.3 && data[i + 2] > data[i + 1] * 1.15) blue++;
    }
    assert.ok(red > 4 && blue > 4, `${name}: red=${red}, blue=${blue}`);
  }
});
