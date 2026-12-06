// PostToolUse hook: after an edit to a UI file, run the static checks on that file and tell the agent
// about findings it has not been told about yet. Never launches a browser. Exit 2 (blocking) only when
// AD_DESIGN_STRICT=1 and a severity 4-5 finding is new.
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, basename, extname } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { loadTarget, staticChecks } from '../tools/slop-score/lib/static.js';
import { sourceChecks, SOURCE_EXT } from '../tools/slop-score/lib/source.js';
import { loadCatalog } from '../tools/slop-score/lib/catalog.js';

const quiet = () => process.exit(0);
let input;
try { input = JSON.parse(readFileSync(0, 'utf8')); } catch { quiet(); }
const file = input?.tool_input?.file_path;
if (!file || !existsSync(file) || !/\.(html?|css|jsx|tsx|vue|svelte|astro)$/i.test(file)) quiet();

// Opt-in by project: a DESIGN.md somewhere above the file, or the env switch.
const enabled = () => {
  if (process.env.AD_DESIGN_HOOK === '1') return true;
  if (process.env.AD_DESIGN_HOOK === '0') return false;
  for (let d = dirname(file); ; d = dirname(d)) {
    if (existsSync(join(d, 'DESIGN.md'))) return true;
    if (dirname(d) === d || existsSync(join(d, '.git'))) return existsSync(join(d, 'DESIGN.md'));
  }
};
if (!enabled()) quiet();

let hits = [];
try {
  if (SOURCE_EXT.test(file)) hits = sourceChecks(readFileSync(file, 'utf8'), basename(file));
  else if (extname(file).toLowerCase() === '.css') hits = staticChecks({ name: basename(file), html: '', sheets: [{ name: basename(file), text: readFileSync(file, 'utf8'), line: 1 }] }).filter(h => h.id !== 'M2');
  else hits = staticChecks(await loadTarget(file));
} catch { quiet(); }

const { map } = loadCatalog();
hits = hits.map(h => ({ ...h, sev: map.get(h.id)?.sev ?? 0, title: map.get(h.id)?.title ?? '' }));

// Only report what changed since the last report for this file, so the same warning is not repeated.
const dir = join(tmpdir(), 'ad-design-hook');
mkdirSync(dir, { recursive: true });
const memo = join(dir, createHash('sha1').update(file).digest('hex') + '.json');
const before = existsSync(memo) ? new Set(JSON.parse(readFileSync(memo, 'utf8'))) : new Set();
const key = h => `${h.id}|${h.note}`;
writeFileSync(memo, JSON.stringify(hits.map(key)));
const fresh = hits.filter(h => !before.has(key(h)));
if (!fresh.length) quiet();

const lines = fresh.sort((a, b) => b.sev - a.sev).slice(0, 6).map(h => `- ${h.id} (severity ${h.sev}) ${h.location}: ${h.note}. Rule: ${h.title}`);
const msg = `ad-design-engine static check on ${basename(file)}:\n${lines.join('\n')}\nFix these or record a reason in .slopscore.json. Rendered checks (contrast, targets, overflow, axe) still need slop-score in phase 4.`;
if (process.env.AD_DESIGN_STRICT === '1' && fresh.some(h => h.sev >= 4)) { process.stderr.write(msg + '\n'); process.exit(2); }
process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: msg } }));
