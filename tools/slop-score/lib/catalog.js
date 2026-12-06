import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const CANDIDATES = ['skills/ad-design-engine/references/anti-slop.md', 'references/anti-slop.md'];

// id:severity:modes (b = both, m = MARKETING, p = PRODUCT). Used when anti-slop.md cannot be read.
const BUILTIN = `T1:5:b T2:4:b T3:3:b T4:4:b T5:5:m T6:3:b T7:4:b T8:2:b T9:2:m T10:5:b
C1:5:b C2:4:b C3:5:b C4:3:b C5:2:b C6:3:b C7:2:b C8:3:b C9:4:b C10:3:b C11:2:b
Y1:3:b Y2:4:b Y3:4:b Y4:3:m Y5:5:b Y6:2:b Y7:3:b Y8:3:p Y9:2:b
L1:4:m L2:4:m L3:4:m L4:3:b L5:3:b L6:3:b L7:4:b L8:3:m L9:2:b L10:2:m L11:3:b L12:2:m L13:2:b
M1:4:b M2:5:b M3:3:b M4:3:m M5:3:p M6:4:b M7:3:p M8:5:b M9:2:b M10:3:b M11:2:b M12:2:b M13:3:b
M14:2:b M15:3:b M16:2:b M17:3:b
K1:5:b K2:4:b K3:4:p K4:4:p K5:5:b K6:5:b K7:2:b K8:2:b K9:3:b K10:3:b K11:4:p K12:2:b
A1:4:m A2:4:b A3:3:m A4:2:b A5:5:m A6:4:b A7:5:b A8:3:m A9:3:b A10:4:m A11:3:m A12:4:m`;
const MODES = { b: 'both', m: 'MARKETING', p: 'PRODUCT' };

export const STATIC_IDS = ['T1', 'T4', 'T6', 'C1', 'C9', 'Y5', 'Y7', 'L13', 'M2', 'M10', 'M11', 'M14', 'K1', 'K8', 'K9'];
export const RENDERED_IDS = ['K2', 'K5', 'K10', 'A11'];
export const DIRECTION_FAULTS = ['A5', 'A6', 'A7', 'A10'];

export function parseCatalog(md) {
  const map = new Map();
  const row = /^\|\s*([A-Z]\d{1,2})\s*\|.*\|\s*\**\s*([1-5])\s*\**\s*\|\s*(MARKETING|PRODUCT|both)\s*\|\s*$/i;
  for (const line of md.split('\n')) {
    const m = line.match(row);
    if (m) map.set(m[1], { sev: +m[2], modes: m[3].toLowerCase() === 'both' ? 'both' : m[3].toUpperCase() });
  }
  return map;
}

export function loadCatalog(path) {
  const map = new Map(BUILTIN.split(/\s+/).map(e => { const [id, s, m] = e.split(':'); return [id, { sev: +s, modes: MODES[m] }]; }));
  const file = path ?? CANDIDATES.map(c => join(ROOT, c)).find(existsSync);
  let source = 'built-in';
  if (file) {
    const parsed = parseCatalog(readFileSync(file, 'utf8'));
    if (parsed.size >= 20) { for (const [k, v] of parsed) map.set(k, v); source = file; }
  }
  return { map, source };
}

export const applies = (entry, mode) => entry && (entry.modes === 'both' || entry.modes === mode.toUpperCase());

export function band(score) {
  return score <= 20 ? 'Authored' : score <= 40 ? 'Assisted' : score <= 65 ? 'Generated' : 'Template';
}

export function score(rawHits, { map }, mode, rendered) {
  const hits = rawHits.filter(h => applies(map.get(h.id), mode)).map(h => ({ ...h, severity: map.get(h.id).sev }));
  const total = [...new Set(hits.map(h => h.id))].reduce((s, id) => s + map.get(id).sev, 0);
  const covered = new Set([...STATIC_IDS, ...(rendered ? RENDERED_IDS : [])]);
  const notChecked = [...map.keys()].filter(id => applies(map.get(id), mode) && !covered.has(id));
  return { score: total, band: band(total), mode, hits, notChecked };
}
