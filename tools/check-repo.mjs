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
const registry = JSON.parse(read("skills/ad-design-engine/assets/rules.json"));

const version = skillMd.match(/^metadata:\s*\n(?:\s+.*\n)*?\s+version:\s*"?([\d.]+)"?/m)?.[1];
if (!version) fail("SKILL.md has no version in its frontmatter");
const versions = {
  "plugin.json": plugin.version,
  "marketplace.json metadata": market.metadata?.version,
  "marketplace.json plugin": market.plugins?.[0]?.version,
  "README badge": readme.match(/badge\/version-([\d.]+)-/)?.[1],
  "CHANGELOG top entry": changelog.match(/^##\s+([\d.]+)/m)?.[1],
  "rules.json": registry.version,
};
for (const [where, v] of Object.entries(versions)) {
  if (v !== version) fail(`version mismatch: SKILL.md says ${version}, ${where} says ${v}`);
}

// anti-slop.md is documentation; rules.json is canonical. Every table row must match the registry exactly.
const row = /^\|\s*([A-Z]\d+)\s*\|.*\|\s*\**\s*([1-5])\s*\**\s*\|\s*(MARKETING|PRODUCT|both)\s*\|\s*$/gm;
const docRows = [...antiSlop.matchAll(row)].map((m) => ({ id: m[1], severity: +m[2], modes: m[3] }));
const ids = docRows.map((r) => r.id);
const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
if (dupes.length) fail(`duplicate signature IDs in anti-slop.md: ${[...new Set(dupes)].join(", ")}`);
const reg = new Map(registry.rules.map((r) => [r.id, r]));
for (const d of docRows) {
  const r = reg.get(d.id);
  if (!r) fail(`anti-slop.md has ${d.id}, rules.json does not`);
  else if (r.severity !== d.severity || r.modes !== d.modes) fail(`${d.id}: anti-slop.md says ${d.severity}/${d.modes}, rules.json says ${r.severity}/${r.modes}`);
}
for (const id of reg.keys()) if (!ids.includes(id)) fail(`rules.json has ${id}, anti-slop.md does not`);
const docFaults = (antiSlop.match(/^((?:`A\d+`,?\s*(?:and\s+)?)+)are not detail defects/m)?.[1].match(/A\d+/g) ?? []).sort().join();
const regFaults = registry.rules.filter((r) => r.class === "direction-fault").map((r) => r.id).sort().join();
if (docFaults !== regFaults) fail(`direction faults: anti-slop.md lists ${docFaults}, rules.json marks ${regFaults}`);
for (const r of registry.rules) {
  if (!["defect", "heuristic", "direction-fault"].includes(r.class)) fail(`rules.json ${r.id}: class "${r.class}" is not defect, heuristic or direction-fault`);
  if (!["static", "rendered", "visual"].includes(r.check)) fail(`rules.json ${r.id}: check "${r.check}" is not static, rendered or visual`);
}

// Context profiles must carry every field the knowledge schema requires.
const schema = JSON.parse(read("skills/ad-design-engine/assets/knowledge.schema.json"));
const profiles = JSON.parse(read("skills/ad-design-engine/assets/profiles.json"));
if (profiles.version !== version) fail(`profiles.json version ${profiles.version}, SKILL.md ${version}`);
const seen = new Set();
for (const rec of profiles.records) {
  for (const f of schema.required) if (!(f in rec)) fail(`profiles.json ${rec.id ?? "(no id)"}: missing ${f}`);
  if (seen.has(rec.id)) fail(`profiles.json: duplicate id ${rec.id}`);
  seen.add(rec.id);
  if (!schema.properties.confidence.enum.includes(rec.confidence)) fail(`profiles.json ${rec.id}: bad confidence ${rec.confidence}`);
  for (const id of Object.keys(rec.recommend?.signatureNotes ?? {})) if (!reg.has(id)) fail(`profiles.json ${rec.id}: signatureNotes names unknown ${id}`);
  for (const c of rec.conflicts ?? []) if (!profiles.records.some((x) => x.id === c)) fail(`profiles.json ${rec.id}: conflict ${c} does not exist`);
}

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
console.log(`ok: version ${version}, ${count} signatures, ${faults} direction faults, ${profiles.records.length} profiles, links resolve`);
