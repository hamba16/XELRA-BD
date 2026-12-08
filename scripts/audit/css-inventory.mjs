import { readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import postcss from "postcss";

export function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name).replaceAll("\\", "/")]);
}
export function inventory() {
  const sources = [...walk("apps/web/src"), ...walk("packages/lab/src")].filter(p => /\.tsx?$/.test(p)).map(p => readFileSync(p, "utf8")).join("\n");
  const paths = [...walk("apps/web/src").filter(p => p.endsWith(".css")), "packages/lab/src/ui/tokens.css"];
  const sheets = paths.map(file => {
    const css = readFileSync(file, "utf8"), ast = postcss.parse(css, { from: file });
    const variables = [], selectors = [], radii = new Set(), fonts = new Set(), classes = new Set();
    let important = 0, backdrop = 0, hex = 0;
    ast.walkRules(r => { selectors.push(...r.selectors); for (const m of r.selector.matchAll(/\.([a-zA-Z_][\w-]*)/g)) classes.add(m[1]); });
    ast.walkDecls(d => {
      if (d.prop.startsWith("--")) variables.push({ name: d.prop, value: d.value, selector: d.parent.selector, file });
      if (d.important) important++;
      if (/backdrop-filter$/.test(d.prop)) backdrop++;
      hex += [...d.value.matchAll(/#[0-9a-f]{3,8}\b/gi)].length;
      if (d.prop === "border-radius") radii.add(d.value);
      if (d.prop === "font-size") fonts.add(d.value);
    });
    return { file, bytes: Buffer.byteLength(css), variables, selectors: [...new Set(selectors)], hex, important, backdrop, radii: [...radii], fonts: [...fonts], unreferencedClassHints: [...classes].filter(c => !sources.includes(c)) };
  });
  const duplicates = (entries) => {
    const map = new Map();
    for (const [key, file] of entries) { if (!map.has(key)) map.set(key, new Set()); map.get(key).add(file); }
    return [...map].filter(([, files]) => files.size > 1).map(([name, files]) => ({ name, files: [...files] }));
  };
  const app = sheets.filter(s => s.file.startsWith("apps/"));
  return { sheets, duplicateVariables: duplicates(sheets.flatMap(s => s.variables.map(v => [v.name, s.file]))), duplicateSelectors: duplicates(sheets.flatMap(s => s.selectors.map(v => [v, s.file]))), totals: {
    appBytes: app.reduce((n,s) => n+s.bytes,0), appSheets: app.length,
    hexOutsideTokens: app.filter(s => !/tokens\.css$/.test(s.file)).reduce((n,s) => n+s.hex,0),
    important: sheets.reduce((n,s) => n+s.important,0), backdrop: sheets.reduce((n,s) => n+s.backdrop,0),
    radii: [...new Set(sheets.flatMap(s => s.radii))], fonts: [...new Set(sheets.flatMap(s => s.fonts))],
  } };
}
if (process.argv[1]?.replaceAll("\\", "/").endsWith("css-inventory.mjs")) {
  const result = inventory(); mkdirSync(".validation", { recursive: true });
  writeFileSync(".validation/css-inventory.json", JSON.stringify(result,null,2));
  console.log(JSON.stringify({ ...result.totals, radii: result.totals.radii.length, fonts: result.totals.fonts.length, duplicateVariables: result.duplicateVariables.length, duplicateSelectors: result.duplicateSelectors.length },null,2));
}
