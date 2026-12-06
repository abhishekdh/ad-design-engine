#!/usr/bin/env node
import { loadTarget, staticChecks } from '../lib/static.js';
import { renderChecks } from '../lib/render.js';
import { loadCatalog, score, applies, DIRECTION_FAULTS } from '../lib/catalog.js';

const USAGE = 'Usage: slop-score <file.html | URL> [--mode marketing|product] [--json] [--shots <dir>]';

function parseArgs(argv) {
  const opts = { mode: 'marketing', json: false, shots: null, target: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') opts.json = true;
    else if (a === '--mode') opts.mode = argv[++i];
    else if (a === '--shots') opts.shots = argv[++i];
    else if (a === '-h' || a === '--help') opts.help = true;
    else if (a.startsWith('--')) throw new Error(`unknown option ${a}`);
    else opts.target = a;
  }
  if (!opts.help && !opts.target) throw new Error('missing <file.html | URL>');
  if (!['marketing', 'product'].includes(opts.mode)) throw new Error('--mode must be marketing or product');
  if (opts.shots === undefined) throw new Error('--shots needs a directory');
  return opts;
}

async function main() {
  let opts;
  try { opts = parseArgs(process.argv.slice(2)); } catch (e) { console.error(`slop-score: ${e.message}\n${USAGE}`); return 1; }
  if (opts.help) { console.log(USAGE); return 0; }

  const doc = await loadTarget(opts.target);
  const catalog = loadCatalog();
  const { rendered, hits: renderHits } = await renderChecks(opts.target, { shots: opts.shots, mode: opts.mode });
  const result = score([...staticChecks(doc), ...renderHits], catalog, opts.mode, rendered.yes);
  const faults = DIRECTION_FAULTS.filter(id => applies(catalog.map.get(id), opts.mode));
  const unread = doc.sheets.filter(s => s.error).map(s => `${s.name} (${s.error})`);

  if (opts.json) {
    console.log(JSON.stringify({ ...result, rendered, directionFaultsNotChecked: faults, catalog: catalog.source, unreadStylesheets: unread }, null, 2));
  } else {
    const lines = [
      `Slop score: ${result.score} / 100  (${result.band})  [mechanical checks only]`,
      rendered.yes ? 'Rendered: yes, 1440 and 320' : `Rendered: no (${rendered.reason}); band is provisional`,
      result.hits.length ? 'Hits:' : 'Hits: none',
      ...result.hits.map(h => `  ${h.id.padEnd(4)} ${h.severity}  ${h.location}  ${h.note}`),
      `Not checked by this tool (need eyes on the screenshot): ${result.notChecked.join(', ')}`,
      `Direction faults ${faults.join(', ')} are not checked here; any one of them overrides the band.`,
      ...unread.map(u => `Warning: could not read stylesheet ${u}`),
    ];
    console.log(lines.join('\n'));
  }
  return result.band === 'Generated' || result.band === 'Template' ? 2 : 0;
}

main().then(code => { process.exitCode = code; }, e => { console.error(`slop-score: ${e.message}`); process.exitCode = 1; });
