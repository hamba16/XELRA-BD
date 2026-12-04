import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const main = readFileSync(new URL("../apps/web/src/main.tsx", import.meta.url), "utf8");
const styles = readFileSync(new URL("../apps/web/src/style.css", import.meta.url), "utf8");
const themeSheets = [
  "tokens.css",
  "glass.css",
  "workspace-theme.css",
  "xelra-glass.css",
].map((file) => readFileSync(new URL(`../apps/web/src/design/${file}`, import.meta.url), "utf8"));

test("global CSS enters through the layered app stylesheet", () => {
  const localImports = [...main.matchAll(/^\s*import\s+["']([^"']+\.css)["'];/gm)]
    .map(([, path]) => path)
    .filter((path) => path.startsWith("./") || path.startsWith("../"));
  assert.deepEqual(localImports, ["./style.css"]);

  const tokenImport = '@import "../../../packages/lab/src/ui/tokens.css" layer(tokens);';
  assert.equal(styles.split(tokenImport).length - 1, 1);
  const themeImports = [...styles.matchAll(/^@import "([^"]+\.css)" layer\(theme\);$/gm)]
    .map(([, path]) => path);
  assert.deepEqual(themeImports, [
    "./design/tokens.css",
    "./design/glass.css",
    "./design/matte.css",
    "./design/workspace-theme.css",
    "./design/xelra-glass.css",
  ]);

  const rootTokenNames = themeSheets.flatMap((sheet) =>
    [...sheet.matchAll(/:root(?:\[[^\]]+\])?\s*\{([^}]*)\}/g)]
      .flatMap(([, body]) => [...body.matchAll(/(--[A-Za-z0-9_-]+)\s*:/g)].map(([, name]) => name)),
  );
  assert.deepEqual(rootTokenNames, ["--rail-width"]);
});
