#!/usr/bin/env node
import { writeFileSync } from 'node:fs';
import { loadTarget, staticChecks } from '../lib/static.js';
import { renderChecks } from '../lib/render.js';
import { loadCatalog, score, applies, directionFaults, OUTCOME } from '../lib/catalog.js';
import { sourceChecks, SOURCE_EXT } from '../lib/source.js';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { loadConfig, applySuppressions, applyBaseline, toSarif, toAnnotations } from '../lib/report.js';

const USAGE = `Usage: slop-score <file.html | URL> [options]
  --mode marketing|product   which signatures apply (default marketing)
  --widths 1440,768,320      viewports to render (default 1440,320)
  --dark on|off|auto         dark-scheme pass (default auto: only if the page offers one)
  --static                   skip the browser; the run is reported incomplete
  --no-a11y                  skip axe-core (the run is then incomplete)
  --motion                   save four frames of every time-based animation to --shots
  --shots <dir>              save screenshots as evidence
  --config <file>            config with suppressions (default: nearest .slopscore.json)
  --baseline <report.json>   only findings not in this earlier --json report decide the outcome
  --json | --sarif <file> | --github   output formats
Exit: 0 pass, 1 execution failure, 2 quality failure, 3 incomplete verification.`;

function parseArgs(argv) {
  const o = { mode: 'marketing', widths: [1440, 320], dark: 'auto', a11y: true, render: true, motion: false, json: false, github: false };
  const val = (i, name) => { const v = argv[i + 1]; if (!v || v.startsWith('--')) throw new Error(`${name} needs a value`); return v; };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') o.json = true;
    else if (a === '--github') o.github = true;
    else if (a === '--static') o.render = false;
    else if (a === '--no-a11y') o.a11y = false;
    else if (a === '--motion') o.motion = true;
    else if (a === '--mode') o.mode = val(i++, a);
    else if (a === '--shots') o.shots = val(i++, a);
    else if (a === '--config') o.config = val(i++, a);
    else if (a === '--baseline') o.baseline = val(i++, a);
    else if (a === '--sarif') o.sarif = val(i++, a);
    else if (a === '--dark') { const v = val(i++, a); o.dark = v === 'on' ? true : v === 'off' ? false : 'auto'; }
    else if (a === '--widths') o.widths = val(i++, a).split(',').map(Number);
    else if (a === '-h' || a === '--help') o.help = true;
    else if (a.startsWith('--')) throw new Error(`unknown option ${a}`);
    else o.target = a;
  }
  if (o.help) return o;
  if (!o.target) throw new Error('missing <file.html | URL>');
  if (!['marketing', 'product'].includes(o.mode)) throw new Error('--mode must be marketing or product');
  if (o.widths.some(w => !Number.isInteger(w) || w < 240 || w > 3840)) throw new Error('--widths takes integers between 240 and 3840');
  if (o.motion && !o.shots) throw new Error('--motion needs --shots <dir>');
  return o;
}

const gateLine = (name, g) => !g ? `  ${name}: not run`
  : `  ${name}: ${g.status}${g.engine ? ` (${g.engine})` : ''}${g.reason ? ` (${g.reason})` : ''}${g.reached != null ? `, ${g.reached}/${g.focusable} reached by Tab` : ''}`
    + g.findings.slice(0, 5).map(f => `\n    ${f.id}${f.impact ? ` [${f.impact}]` : ''}  ${f.location}  ${f.note}`).join('');

async function main() {
  let o, cfg;
  try { o = parseArgs(process.argv.slice(2)); if (o.help) { console.log(USAGE); return 0; } cfg = loadConfig(o.target, o.config); }
  catch (e) { console.error(`slop-score: ${e.message}\n${USAGE}`); return OUTCOME.error; }

  const catalog = loadCatalog();
  // A component file cannot be rendered on its own: source checks only, reported incomplete.
  const component = SOURCE_EXT.test(o.target);
  const doc = component ? { sheets: [] } : await loadTarget(o.target);
  if (component) o.render = false;
  const r = o.render
    ? await renderChecks(o.target, { shots: o.shots, mode: o.mode, widths: o.widths, dark: o.dark, a11y: o.a11y, motion: o.motion })
    : { rendered: { yes: false, reason: component ? 'component source; render the page that uses it' : '--static' }, hits: [], gates: {} };
  let hits = [...(component ? sourceChecks(readFileSync(o.target, 'utf8'), basename(o.target)) : staticChecks(doc)), ...r.hits];
  const sup = applySuppressions(hits, cfg.suppress);
  hits = o.baseline ? applyBaseline(sup.hits, o.baseline) : sup.hits;
  const result = score(hits, catalog, o.mode, r.rendered.yes, r.gates);
  const faults = directionFaults(catalog).filter(id => applies(catalog.map.get(id), o.mode));
  const unread = doc.sheets.filter(s => s.error).map(s => `${s.name} (${s.error})`);
  const report = { ...result, gates: r.gates, evidence: r.evidence, rendered: r.rendered, directionFaultsNotChecked: faults, registry: catalog.version, config: cfg.file, unusedSuppressions: sup.unused, unreadStylesheets: unread };

  if (o.sarif) writeFileSync(o.sarif, JSON.stringify(toSarif(report, catalog, o.target), null, 2));
  if (o.github) console.log(toAnnotations(report, o.target));
  if (o.json) console.log(JSON.stringify(report, null, 2));
  else if (!o.github) {
    const tag = h => (h.suppressed ? `  [suppressed: ${h.suppressed}]` : h.baseline ? '  [baseline]' : '') + (h.count > 1 ? `  [${h.count}x]` : '');
    const lines = [
      `Slop score: ${result.score} / 100  (${result.band})  [mechanical checks only]`,
      r.rendered.yes ? `Rendered: yes, ${o.widths.join(' and ')}; dark scheme ${r.evidence.dark}` : `Rendered: no (${r.rendered.reason}); band is provisional`,
      result.hits.length ? 'Hits:' : 'Hits: none',
      ...result.hits.map(h => `  ${h.id.padEnd(4)} ${h.severity}  ${h.location}  ${h.note}${tag(h)}`),
      'Gates (independent of the score):',
      ...['a11y', 'keyboard', 'runtime'].map(g => gateLine(g, r.gates[g])),
      ...(r.evidence ? [`Evidence: CLS ${r.evidence.cls}; ${r.evidence.animations.length} animation(s); reduced motion: ${r.evidence.reducedMotion}${r.evidence.layoutAnimations ? `; layout properties animated: ${r.evidence.layoutAnimations.join('; ')}` : ''}${r.evidence.motionFrames ? `; ${r.evidence.motionFrames.length} motion frames saved` : ''}`] : []),
      `Not tested by this tool (need eyes on the screenshot): ${result.notTested.join(', ')}`,
      `Direction faults ${faults.join(', ')} are not checked here; any one of them overrides the band.`,
      ...sup.unused.map(s => `Warning: suppression for ${s.id}${s.location ? ` at "${s.location}"` : ''} matched nothing; remove it`),
      ...unread.map(u => `Warning: could not read stylesheet ${u}`),
      `Outcome: ${{
        pass: 'pass (mechanical checks and gates only; design quality still needs review)',
        quality: `quality failure${result.blocker ? '; a severity-5 defect blocks at any score' : ''}${result.failedGates.length ? `; failed gates: ${result.failedGates.join(', ')}` : ''}`,
        incomplete: `incomplete; not executed: ${r.rendered.yes ? result.missingGates.join(', ') : 'rendered checks and all gates'}`,
      }[result.outcome]}`,
    ];
    console.log(lines.join('\n'));
  }
  return OUTCOME[result.outcome];
}

main().then(code => { process.exitCode = code; }, e => { console.error(`slop-score: ${e.message}`); process.exitCode = OUTCOME.error; });
