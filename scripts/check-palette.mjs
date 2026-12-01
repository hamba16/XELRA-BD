import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, sep } from "node:path";

const root = "apps/web/src";
const allowedDir = join(root, "design") + sep;
const strict = process.argv.includes("--strict");
const literal = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\boklch\(|\boklab\(/;
const offenders = [];

function walk(directory) {
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) {
      walk(path);
      continue;
    }
    if (!/\.(css|tsx?|svg)$/.test(name) ||
      path.startsWith(allowedDir) ||
      (`${path}${sep}`).startsWith(allowedDir)) continue;
    readFileSync(path, "utf8").split("\n").forEach((line, index) => {
      if (literal.test(line) && !line.includes("xelra-allow-color")) {
        offenders.push(`${path}:${index + 1}: ${line.trim().slice(0, 100)}`);
      }
    });
  }
}

walk(root);
if (offenders.length) {
  console.log(`${offenders.length} colour literal(s) outside ${allowedDir}`);
  offenders.slice(0, 200).forEach((offender) => console.log(`  ${offender}`));
  if (strict) process.exit(1);
} else {
  console.log("Palette check passed.");
}
