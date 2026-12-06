import { readdirSync, existsSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url));
const cli = join(here, "../tools/slop-score/bin/slop-score.js");
const outputs = join(here, "outputs");
const rows = [];

if (existsSync(outputs)) {
  for (const brief of readdirSync(outputs).sort()) {
    for (const variant of ["baseline", "skill"]) {
      const page = join(outputs, brief, variant, "index.html");
      if (!existsSync(page)) continue;
      const shots = join(outputs, brief, variant, "shots");
      mkdirSync(shots, { recursive: true });
      let out;
      try {
        out = execFileSync("node", [cli, page, "--json", "--shots", shots], { encoding: "utf8" });
      } catch (e) {
        out = e.stdout;
      }
      const r = JSON.parse(out);
      rows.push(`| ${brief} | ${variant} | ${r.score} | ${r.band} | ${r.hits.map((h) => h.id).join(" ") || "none"} |`);
    }
  }
}

const table = [
  "| Brief | Build | Score | Band | Signatures |",
  "| --- | --- | ---: | --- | --- |",
  ...rows,
].join("\n");
writeFileSync(join(here, "results.md"), `# Results\n\nMechanical scores from \`score-all.mjs\`. Blind first-screen descriptions are added by hand below the table.\n\n${table}\n`);
console.log(table);
