import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve, relative } from 'node:path';
import { isUrl } from './static.js';

// Config: .slopscore.json next to the target or in any parent directory, or --config.
export function loadConfig(target, explicit) {
  let file = explicit ? resolve(explicit) : null;
  if (!file && !isUrl(target)) {
    for (let d = dirname(resolve(target)); ; d = dirname(d)) {
      if (existsSync(join(d, '.slopscore.json'))) { file = join(d, '.slopscore.json'); break; }
      if (dirname(d) === d) break;
    }
  }
  if (!file) return { file: null, suppress: [] };
  const cfg = JSON.parse(readFileSync(file, 'utf8'));
  const suppress = cfg.suppress ?? [];
  for (const [i, s] of suppress.entries()) {
    if (!s.id) throw new Error(`${file}: suppress[${i}] needs an "id"`);
    if (!s.reason || s.reason.trim().length < 10) throw new Error(`${file}: suppress[${i}] (${s.id}) needs a "reason" of at least 10 characters`);
  }
  return { ...cfg, file, suppress };
}

// Marks suppressed hits, and returns the suppressions that matched nothing so they can be removed.
export function applySuppressions(hits, suppress) {
  const used = new Set();
  const out = hits.map(h => {
    const i = suppress.findIndex(s => s.id === h.id && (!s.location || h.location.includes(s.location)));
    if (i < 0) return h;
    used.add(i);
    return { ...h, suppressed: suppress[i].reason };
  });
  return { hits: out, unused: suppress.filter((_, i) => !used.has(i)) };
}

// Marks hits already present in a previous --json report, so only new findings decide the outcome.
export function applyBaseline(hits, file) {
  const prev = JSON.parse(readFileSync(file, 'utf8'));
  const known = new Set((prev.hits ?? []).map(h => `${h.id}@${h.location}`));
  return hits.map(h => (known.has(`${h.id}@${h.location}`) ? { ...h, baseline: true } : h));
}

const level = h => (h.severity >= 4 || h.class === 'defect' ? 'error' : h.severity >= 3 ? 'warning' : 'note');
const fileLoc = (h, target) => {
  const m = h.location.match(/^([^\s,:()]+\.(?:html?|css)):(\d+)/);
  if (m) return { uri: m[1], line: +m[2] };
  return isUrl(target) ? { uri: target } : { uri: relative(process.cwd(), resolve(target)) || target };
};

export function toSarif(result, catalog, target) {
  const ids = [...new Set(result.hits.map(h => h.id))];
  return {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [{
      tool: { driver: { name: 'slop-score', version: catalog.version, informationUri: 'https://github.com/abhishekdh/ad-design-engine',
        rules: ids.map(id => ({ id, shortDescription: { text: catalog.map.get(id)?.title ?? id }, properties: { severity: catalog.map.get(id)?.sev, class: catalog.map.get(id)?.class } })) } },
      results: result.hits.filter(h => !h.suppressed).map(h => {
        const loc = fileLoc(h, target);
        return {
          ruleId: h.id, level: level(h),
          message: { text: `${h.note} (${h.location})` },
          locations: [{ physicalLocation: { artifactLocation: { uri: loc.uri }, ...(loc.line ? { region: { startLine: loc.line } } : {}) } }],
          ...(h.baseline ? { baselineState: 'unchanged' } : {}),
        };
      }),
    }],
  };
}

// GitHub Actions workflow commands, one per finding.
export function toAnnotations(result, target) {
  const esc = s => String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
  const lines = result.hits.filter(h => !h.suppressed && !h.baseline).map(h => {
    const loc = fileLoc(h, target);
    const kind = level(h) === 'note' ? 'notice' : level(h);
    return `::${kind} file=${loc.uri}${loc.line ? `,line=${loc.line}` : ''},title=${h.id}::${esc(`${h.note} (${h.location})`)}`;
  });
  for (const [name, g] of Object.entries(result.gates ?? {})) {
    if (g.status === 'fail') for (const f of g.findings) lines.push(`::error title=${name}: ${f.id}::${esc(`${f.note} (${f.location})`)}`);
  }
  return lines.join('\n');
}
