import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import postcss from "postcss";
import { inventory } from "../scripts/audit/css-inventory.mjs";
const css = inventory();
test("Crossing CSS stays within measured ownership and size budgets", () => {
  assert.ok(css.totals.appBytes <= 150_000, String(css.totals.appBytes));
  assert.deepEqual(css.duplicateVariables, []);
  assert.deepEqual(css.duplicateSelectors, []);
  // The restored look adds the sign-in statement sizes (XELRA, "Live the Future.") and the greeting: eleven sizes in all.
  assert.ok(css.totals.fonts.length <= 11, css.totals.fonts.join(", "));
  assert.ok(css.totals.radii.length <= 6, css.totals.radii.join(", "));
});
test("glass, colour literals and important declarations have narrow owners", () => {
  const errors = [];
  for (const sheet of css.sheets.filter(s => s.file.startsWith("apps/"))) {
    postcss.parse(readFileSync(sheet.file,"utf8")).walkDecls(d => {
      const at = `${sheet.file}:${d.source.start.line}`;
      if (d.important && !sheet.file.endsWith("/accessibility.css")) errors.push(`${at} important`);
      if (/backdrop-filter$/.test(d.prop) && (!sheet.file.endsWith("/chrome.css") || !d.parent.selectors?.every(s => s.startsWith(".glass-")))) errors.push(`${at} glass`);
      if (/#[0-9a-f]{3,8}\b/i.test(d.value)) errors.push(`${at} palette`);
      if (d.prop === "border-radius" && !/^var\(--r-(?:0|1|2|3|4|5|pill|sig)\)$/.test(d.value)) errors.push(`${at} radius`);
    });
  }
  assert.deepEqual(errors, []);
});
