import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const skill = join(root, "skills/ad-design-engine");
const read = (p) => readFileSync(join(root, p), "utf8");
const errors = [];
const fail = (msg) => errors.push(msg);

const skillMd = read("skills/ad-design-engine/SKILL.md");
const readme = read("README.md");
const changelog = read("CHANGELOG.md");
const antiSlop = read("skills/ad-design-engine/references/anti-slop.md");
const plugin = JSON.parse(read(".claude-plugin/plugin.json"));
const market = JSON.parse(read(".claude-plugin/marketplace.json"));

const version = skillMd.match(/^version:\s*(\S+)/m)?.[1];
if (!version) fail("SKILL.md has no version in its frontmatter");
const versions = {
  "plugin.json": plugin.version,
  "marketplace.json metadata": market.metadata?.version,
  "marketplace.json plugin": market.plugins?.[0]?.version,
  "README badge": readme.match(/badge\/version-([\d.]+)-/)?.[1],
  "CHANGELOG top entry": changelog.match(/^##\s+([\d.]+)/m)?.[1],
};
for (const [where, v] of Object.entries(versions)) {
  if (v !== version) fail(`version mismatch: SKILL.md says ${version}, ${where} says ${v}`);
}

const ids = [...antiSlop.matchAll(/^\|\s*([A-Z]\d+)\s*\|/gm)].map((m) => m[1]);
const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
if (dupes.length) fail(`duplicate signature IDs in anti-slop.md: ${[...new Set(dupes)].join(", ")}`);
const count = new Set(ids).size;
for (const m of readme.matchAll(/(\d+)\s+(?:scored\s+)?signatures/g)) {
  if (Number(m[1]) !== count) fail(`README says ${m[1]} signatures, anti-slop.md has ${count}`);
}

const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const faultLine = antiSlop.match(/^((?:`A\d+`,?\s*(?:and\s+)?)+)are not detail defects/m)?.[1] ?? "";
const faults = (faultLine.match(/`A\d+`/g) ?? []).length;
const claimed = readme.match(/(\w+) direction faults/)?.[1];
if (claimed && words.indexOf(claimed) !== faults) {
  fail(`README says "${claimed} direction faults", anti-slop.md lists ${faults}`);
}

for (const m of skillMd.matchAll(/`references\/([\w-]+\.md)`/g)) {
  if (!existsSync(join(skill, "references", m[1]))) fail(`SKILL.md links missing file references/${m[1]}`);
}
for (const m of readme.matchAll(/\]\((?!https?:|#)([^)\s]+)\)/g)) {
  const target = m[1].split("#")[0];
  if (target && !existsSync(join(root, target))) fail(`README links missing file ${target}`);
}

if (errors.length) {
  console.error(errors.map((e) => `x ${e}`).join("\n"));
  process.exit(1);
}
console.log(`ok: version ${version}, ${count} signatures, ${faults} direction faults, links resolve`);
