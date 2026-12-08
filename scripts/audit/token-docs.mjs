import { readFileSync, writeFileSync } from "node:fs";
import postcss from "postcss";
export function tokenTable() {
  const css = postcss.parse(readFileSync("packages/lab/src/ui/tokens.css", "utf8"));
  const names = /^(--brand-(red|indigo|ink|cream)|--r-[123]|--r-pill|--r-sig|--fs-\d|--t-(fast|base|slow)|--rail-width|--rail-collapsed)$/;
  const rows = [];
  css.walkRules(":root", rule => rule.walkDecls(decl => {
    if (names.test(decl.prop)) rows.push(`| ${decl.prop} | ${decl.value} |`);
  }));
  return ["| Token | Base value |", "|---|---|", ...rows].join("\n");
}
if (process.argv.includes("--write")) {
  const file = "DESIGN_SYSTEM.md";
  const doc = readFileSync(file, "utf8").replace(/\n<!-- tokens:start -->[\s\S]*<!-- tokens:end -->\n?/, "");
  writeFileSync(file, `${doc.trimEnd()}\n\n<!-- tokens:start -->\n${tokenTable()}\n<!-- tokens:end -->\n`);
}
