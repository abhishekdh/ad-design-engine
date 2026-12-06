import { readFileSync } from 'node:fs';
import { parseCss } from './static.js';

// Flattens a Design Tokens Community Group file into { 'color.surface': { value, type } }.
// Aliases ("{color.base}") are resolved; groups pass their $type down.
export function flattenTokens(doc) {
  const out = {};
  const visit = (node, path, type) => {
    if (node && typeof node === 'object' && '$value' in node) { out[path.join('.')] = { value: node.$value, type: node.$type ?? type }; return; }
    for (const [k, v] of Object.entries(node ?? {})) if (!k.startsWith('$') && v && typeof v === 'object') visit(v, [...path, k], node.$type ?? type);
  };
  visit(doc, [], undefined);
  const resolveAlias = (v, depth = 0) => (typeof v === 'string' && /^\{[^}]+\}$/.test(v) && depth < 8 ? resolveAlias(out[v.slice(1, -1)]?.value, depth + 1) : v);
  for (const t of Object.values(out)) t.value = resolveAlias(t.value);
  return out;
}

const norm = v => String(typeof v === 'object' ? JSON.stringify(v) : v).toLowerCase().replace(/\s+/g, ' ').replace(/\s*([(),/])\s*/g, '$1').trim();
const LITERAL_COLOR = /#[0-9a-f]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\([^)]*\)/gi;

// Compares a token file with the stylesheets that should implement it.
// Exceptions live in $extensions["ad-design-engine"].exceptions: [{ selector, reason }].
export function checkDrift(tokenDoc, sheets) {
  const tokens = flattenTokens(tokenDoc);
  const exceptions = tokenDoc.$extensions?.['ad-design-engine']?.exceptions ?? [];
  for (const e of exceptions) if (!e.reason) throw new Error(`token exception for ${e.selector ?? '(no selector)'} needs a reason`);
  const declared = new Map();
  const literals = [];
  for (const s of sheets) {
    for (const r of parseCss(s.text).rules) {
      for (const m of r.body.matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)) if (!declared.has(m[1])) declared.set(m[1], { value: m[2].trim(), sheet: s.name });
      // Literal colors in ordinary declarations bypass the token system.
      for (const m of r.body.matchAll(/(?:^|[;{\s])([a-z-]+)\s*:\s*([^;]+)/gi)) {
        if (m[1].startsWith('--')) continue;
        const hits = m[2].match(LITERAL_COLOR);
        if (hits && !exceptions.some(e => r.selector.includes(e.selector))) literals.push({ sheet: s.name, selector: r.selector.slice(0, 60), property: m[1], value: hits[0] });
      }
    }
  }
  const findings = [];
  for (const [name, t] of Object.entries(tokens)) {
    const prop = `--${name.replace(/\./g, '-')}`;
    const css = declared.get(prop);
    if (!css) findings.push({ kind: 'missing', token: name, expected: prop });
    else if (!css.value.includes('var(') && norm(css.value) !== norm(t.value)) findings.push({ kind: 'mismatch', token: name, expected: t.value, actual: css.value, sheet: css.sheet });
  }
  for (const l of literals) findings.push({ kind: 'literal', ...l });
  return { tokens: Object.keys(tokens).length, declared: declared.size, findings, exceptions: exceptions.length };
}

export const readJson = p => JSON.parse(readFileSync(p, 'utf8'));
