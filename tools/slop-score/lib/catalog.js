import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The registry is the single source of truth. anti-slop.md is checked against it by tools/check-repo.mjs.
export const REGISTRY_PATH = fileURLToPath(new URL('../../../skills/ad-design-engine/assets/rules.json', import.meta.url));

export function loadCatalog(path = REGISTRY_PATH) {
  const reg = JSON.parse(readFileSync(path, 'utf8'));
  const map = new Map(reg.rules.map(r => [r.id, { ...r, sev: r.severity }]));
  return { map, bands: reg.bands, version: reg.version, source: path };
}

const ids = (catalog, pred) => [...catalog.map.values()].filter(pred).map(r => r.id);
export const checkedBy = (catalog, kind) => ids(catalog, r => r.check === kind);
export const directionFaults = catalog => ids(catalog, r => r.class === 'direction-fault');

export const applies = (entry, mode) => !!entry && (entry.modes === 'both' || entry.modes === mode.toUpperCase());

export function band(total, bands = [{ max: 20, name: 'Authored' }, { max: 40, name: 'Assisted' }, { max: 65, name: 'Generated' }, { max: null, name: 'Template' }]) {
  return bands.find(b => b.max === null || total <= b.max).name;
}

// Outcome of a run, kept separate from the band so CI can tell a bad page from an unverified one.
export const OUTCOME = { pass: 0, error: 1, quality: 2, incomplete: 3 };

// Gates are independent of the score: a clean score never compensates for a failed gate.
export const BLOCKING_GATES = ['a11y', 'keyboard', 'runtime'];

export function score(rawHits, catalog, mode, rendered, gates = {}) {
  const { map } = catalog;
  const hits = rawHits.filter(h => applies(map.get(h.id), mode)).map(h => {
    const r = map.get(h.id);
    return { ...h, severity: r.sev, class: r.class, count: h.count ?? 1 };
  });
  const live = hits.filter(h => !h.suppressed && !h.baseline);
  const total = [...new Set(hits.filter(h => !h.suppressed).map(h => h.id))].reduce((s, id) => s + map.get(id).sev, 0);
  const newTotal = [...new Set(live.map(h => h.id))].reduce((s, id) => s + map.get(id).sev, 0);
  const covered = new Set([...checkedBy(catalog, 'static'), ...(rendered ? checkedBy(catalog, 'rendered') : [])]);
  const applicable = [...map.keys()].filter(id => applies(map.get(id), mode));
  const notTested = applicable.filter(id => !covered.has(id));
  const notApplicable = [...map.keys()].filter(id => !applies(map.get(id), mode));
  const b = band(total, catalog.bands);
  const regressed = hits.some(h => h.baseline) ? band(newTotal, catalog.bands) : b;
  const blocker = live.some(h => h.class === 'defect' && h.severity === 5);
  const failedGates = BLOCKING_GATES.filter(g => gates[g]?.status === 'fail');
  const missingGates = rendered ? BLOCKING_GATES.filter(g => !gates[g] || gates[g].status === 'not-run') : BLOCKING_GATES;
  const outcome = ['Generated', 'Template'].includes(regressed) || blocker || failedGates.length ? 'quality'
    : !rendered || missingGates.length ? 'incomplete' : 'pass';
  return { score: total, band: b, mode, outcome, blocker, failedGates, missingGates, hits, notTested, notApplicable };
}
