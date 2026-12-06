import { readFile } from 'node:fs/promises';
import { resolve, basename } from 'node:path';
import { pathToFileURL } from 'node:url';

export const isUrl = t => /^https?:\/\//i.test(t);
const lineAt = (text, idx) => text.slice(0, idx).split('\n').length;
const blank = m => m.replace(/[^\n]/g, ' ');
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))?.slice(1).find(v => v != null);

async function read(u) {
  if (u.protocol === 'file:') return readFile(u, 'utf8');
  const res = await fetch(u, { signal: AbortSignal.timeout(15000), redirect: 'follow' });
  if (!res.ok) throw new Error(`${u.href}: HTTP ${res.status}`);
  return res.text();
}

// Loads the page and every inline, attribute, local, or same-origin stylesheet. Third-party CSS is skipped.
export async function loadTarget(target) {
  const base = isUrl(target) ? new URL(target) : pathToFileURL(resolve(target));
  const name = u => (u.protocol === 'file:' ? basename(u.pathname) : u.pathname.replace(/^\//, '') || u.host);
  const html = await read(base);
  const sheets = [];
  for (const m of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
    const start = m.index + m[0].indexOf('>') + 1;
    sheets.push({ name: name(base), text: m[1], line: lineAt(html, start) });
  }
  for (const m of html.matchAll(/\sstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    sheets.push({ name: name(base), text: `[style]{${m[1] ?? m[2]}}`, line: lineAt(html, m.index) });
  }
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
    const href = attr(tag, 'href');
    if (!/\bstylesheet\b/i.test(attr(tag, 'rel') ?? '') || !href) continue;
    const u = new URL(href, base);
    const local = base.protocol === 'file:' ? u.protocol === 'file:' : u.origin === base.origin;
    if (!local) continue;
    try { sheets.push({ name: name(u), text: await read(u), line: 1 }); }
    catch (e) { sheets.push({ name: name(u), text: '', line: 1, error: e.message }); }
  }
  return { name: name(base), html, sheets };
}

// Minimal CSS walker: flat rules with their at-rule context, plus keyframes blocks.
export function parseCss(src) {
  const text = src.replace(/\/\*[\s\S]*?\*\//g, blank);
  const rules = [], keyframes = [];
  let i = 0;
  const skipBlock = () => { for (let d = 1; d && i < text.length; i++) d += text[i] === '{' ? 1 : text[i] === '}' ? -1 : 0; };
  const walk = ctx => {
    let start = i;
    while (i < text.length) {
      const ch = text[i];
      if (ch === '}') { i++; return; }
      if (ch === ';') { start = ++i; continue; }
      if (ch !== '{') { i++; continue; }
      const prelude = text.slice(start, i).trim();
      const body = ++i;
      if (/^@(media|supports|container|layer|scope|document)\b/i.test(prelude)) walk([...ctx, prelude]);
      else {
        skipBlock();
        const item = { selector: prelude, body: text.slice(body, i - 1), media: ctx.join(' '), pos: body };
        (/^@(-\w+-)?keyframes\b/i.test(prelude) ? keyframes : rules).push(item);
      }
      start = i;
    }
  };
  walk([]);
  return { rules, keyframes };
}

const decls = body => [...body.matchAll(/(?:^|[;{\s])(--?[\w-]+|[a-z-]+)\s*:\s*([^;{}]+)/gi)]
  .map(m => ({ prop: m[1].toLowerCase(), value: m[2].trim(), off: m.index + m[0].indexOf(m[1]) }));

// Visible copy with every non-text character blanked, so match offsets map back to HTML lines.
export function visibleText(html) {
  return html
    .replace(/<(script|style|code|pre|template|noscript|title)\b[\s\S]*?<\/\1\s*>/gi, blank)
    .replace(/<!--[\s\S]*?-->/g, blank)
    .replace(/<[^>]*>/g, blank)
    .replace(/&(mdash|#8212|#x2014);/gi, m => '—'.padEnd(m.length))
    .replace(/&(ndash|#8211|#x2013);/gi, m => '–'.padEnd(m.length))
    .replace(/&(nbsp|#160|#xa0);/gi, m => ' '.padEnd(m.length));
}

// Rough color to {h, s} in HSL space; null for grays or unparseable values.
const NAMED = { violet: '#ee82ee', purple: '#800080', magenta: '#ff00ff', fuchsia: '#ff00ff', pink: '#ffc0cb', hotpink: '#ff69b4',
  deeppink: '#ff1493', blue: '#0000ff', indigo: '#4b0082', royalblue: '#4169e1', blueviolet: '#8a2be2', mediumpurple: '#9370db' };
const gamma = c => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const num = (v, scale = 1) => (v.endsWith('%') ? parseFloat(v) / 100 * scale : parseFloat(v));
function hsFromRgb(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (d < 0.08) return null;
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: d / (1 - Math.abs(max + min - 1)) };
}
export function colorHue(c) {
  c = NAMED[c.toLowerCase()] ?? c;
  let m;
  if ((m = c.match(/^#([0-9a-f]{3,8})$/i))) {
    let h = m[1];
    if (h.length <= 4) h = [...h].map(x => x + x).join('');
    return hsFromRgb(...[0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
  }
  if (!(m = c.match(/^(rgba?|hsla?|oklch)\(([^)]*)\)$/i))) return null;
  const p = m[2].split(/[\s,/]+/).filter(Boolean);
  const fn = m[1].toLowerCase();
  if (fn.startsWith('rgb')) return hsFromRgb(...p.slice(0, 3).map(v => num(v, 255) / 255));
  if (fn.startsWith('hsl')) { const s = parseFloat(p[1]) / 100; return s < 0.08 ? null : { h: parseFloat(p[0]), s }; }
  const L = num(p[0]), C = num(p[1], 0.4), H = parseFloat(p[2]) * Math.PI / 180;
  if (C < 0.04) return null;
  const a = C * Math.cos(H), b = C * Math.sin(H);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, mm = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s];
  return hsFromRgb(...rgb.map(v => gamma(Math.min(1, Math.max(0, v)))));
}
const family = hs => (!hs || hs.s < 0.3 ? null : hs.h >= 195 && hs.h < 255 ? 'blue' : hs.h >= 255 && hs.h < 300 ? 'violet' : hs.h >= 300 && hs.h <= 345 ? 'pink' : null);
const COLOR_RE = /#[0-9a-f]{3,8}\b|(?:rgba?|hsla?|oklch)\([^)]*\)|\b(?:violet|purple|magenta|fuchsia|pink|hotpink|deeppink|blue|indigo|royalblue|blueviolet|mediumpurple)\b/gi;
export function isSyntheticGradient(value) {
  for (const m of value.matchAll(/linear-gradient\(/gi)) {
    let d = 1, j = m.index + m[0].length;
    for (; j < value.length && d; j++) d += value[j] === '(' ? 1 : value[j] === ')' ? -1 : 0;
    const stops = value.slice(m.index + m[0].length, j - 1).match(COLOR_RE) ?? [];
    if (stops.length < 2) continue;
    const pair = [family(colorHue(stops[0])), family(colorHue(stops.at(-1)))].sort().join('-');
    if (pair === 'pink-violet' || pair === 'blue-violet') return true;
  }
  return false;
}

const splitTop = s => { const out = []; let d = 0, cur = ''; for (const ch of s) { if (ch === ',' && !d) { out.push(cur); cur = ''; continue; } d += ch === '(' ? 1 : ch === ')' ? -1 : 0; cur += ch; } return [...out, cur]; };
const POWER = /\b(seamless(?:ly)?|robust|cutting-edge|elevat(?:e|es|ed|ing)|unlock(?:s|ed|ing)?|transform(?:s|ed|ing|ative)?|revolutioni[sz](?:e|es|ed|ing)|leverag(?:e|es|ed|ing)|empower(?:s|ed|ing)?|effortless(?:ly)?)\b/gi;
const EMOJI = /(?![©®™])\p{Extended_Pictographic}/u;
const SCALE0 = /scale(?:3d)?\(\s*0(?:\.0*)?\s*(?:,\s*0(?:\.0*)?\s*)*\)|\bscale\s*:\s*0(?:\.0*)?\s*(?:;|$)/i;

export function staticChecks(doc) {
  const hits = [];
  const add = (id, locs, note) => locs.length && hits.push({ id, count: locs.length, location: locs.slice(0, 3).join(', ') + (locs.length > 3 ? ` (+${locs.length - 3})` : ''), note });
  const at = idx => `${doc.name}:${lineAt(doc.html, idx)}`;
  const { html } = doc;

  // Copy and markup
  const vis = visibleText(html);
  const dashes = [...vis.matchAll(/—|\s–\s/g)];
  add('T1', dashes.map(m => at(m.index)), `${dashes.length} em/en dash separator(s) in visible text`);
  const words = [...vis.matchAll(POWER)];
  add('T4', words.map(m => at(m.index)), `power words: ${[...new Set(words.map(m => m[0].toLowerCase()))].join(', ')}`);
  const emoji = [...html.matchAll(/<(h[1-6]|li)\b[^>]*>\s*(?:<(?!\/)[^>]*>\s*)*(\S)/giu)].filter(m => EMOJI.test(m[2]));
  const brs = [...html.matchAll(/<h([12])\b[^>]*>([\s\S]*?)<\/h\1\s*>/gi)].filter(m => /<br\b/i.test(m[2]));
  add('Y7', brs.map(m => at(m.index + m[0].search(/<br\b/i))), `${brs.length} h1/h2 broken with <br>`);
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].filter(m => !attr(m[0], 'width') || !attr(m[0], 'height'));
  add('K9', imgs.map(m => at(m.index)), `${imgs.length} <img> without width and height`);

  // Stylesheets
  const parsed = doc.sheets.map(s => ({ sheet: s, ...parseCss(s.text) }));
  const vars = {};
  for (const { rules } of parsed) for (const r of rules) for (const d of decls(r.body)) if (d.prop.startsWith('--') && (!r.media || !(d.prop in vars))) vars[d.prop] = d.value;
  const resolveVars = v => { for (let n = 0; n < 6 && v.includes('var('); n++) v = v.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g, (m, k, fb) => vars[k] ?? fb ?? m); return v; };
  const cssAt = (s, idx) => `${s.name}:${s.line - 1 + lineAt(s.text, idx)}`;
  const all = parsed.flatMap(({ sheet, rules }) => rules.map(r => ({ ...r, sheet, decls: decls(r.body).map(d => ({ ...d, value: resolveVars(d.value), loc: cssAt(sheet, r.pos + d.off) })) })));
  const locsOf = (pred) => all.flatMap(r => r.decls.filter(d => pred(d, r)).map(d => d.loc));

  for (const r of all) if (/::?(before|marker)\b/.test(r.selector) && r.decls.some(d => d.prop === 'content' && EMOJI.test(d.value))) emoji.push({ loc: cssAt(r.sheet, r.pos) });
  add('T6', emoji.map(m => m.loc ?? at(m.index)), `${emoji.length} heading/list item starting with an emoji`);

  const c9 = all.filter(r => /background-clip\s*:\s*text/i.test(r.body) && r.decls.some(d => /^background/.test(d.prop) && /gradient\(/i.test(d.value)));
  add('C9', c9.map(r => cssAt(r.sheet, r.pos)), `gradient text on ${c9.map(r => r.selector).slice(0, 2).join(', ')}`);
  add('C1', locsOf(d => /linear-gradient\(/i.test(d.value) && isSyntheticGradient(d.value)), 'violet-pink or blue-violet linear-gradient');
  add('Y5', locsOf(d => {
    if (!/^font(-size)?$/.test(d.prop)) return false;
    return [...d.value.matchAll(/clamp\(((?:[^()]|\([^()]*\))*)\)/gi)].some(m => { const mid = splitTop(m[1])[1] ?? ''; return /\d(vw|vi|cqi|cqw|vmin|vmax)\b/i.test(mid) && !/(\d|\.)r?em\b/i.test(mid); });
  }), 'fluid font-size with no rem/em term in the clamp() middle');
  add('L13', locsOf((d, r) => /\b100vh\b/.test(d.value) && !/\d+(d|s|l)vh\b/.test(r.body)), '100vh on a full-height element; use 100dvh');
  add('M11', locsOf(d => /^transition(-property)?$/.test(d.prop) && /(^|,)\s*all\b/i.test(d.value)), 'transition: all');
  add('M14', locsOf((d, r) => /:hover\b/.test(r.selector) && /^(transform|translate|scale|rotate)$/.test(d.prop) && d.value !== 'none' && !/hover\s*:\s*hover/i.test(r.media)), 'hover motion outside a (hover: hover) query');

  const zs = new Map();
  for (const r of all) for (const d of r.decls) if (d.prop === 'z-index' && /^-?\d+$/.test(d.value) && +d.value !== 0 && !zs.has(d.value)) zs.set(d.value, d.loc);
  if (zs.size > 3) add('K8', [...zs.values()], `${zs.size} distinct z-index values: ${[...zs.keys()].sort((a, b) => a - b).join(', ')}`);

  const kills = all.filter(r => /:focus(?![-\w])/.test(r.selector) && !/:not\(\s*:focus-visible\s*\)/.test(r.selector) && r.decls.some(d => d.prop === 'outline' && /^(none|0)\b/.test(d.value)));
  const replaced = all.some(r => /:focus-visible/.test(r.selector) && !/:not\(\s*:focus-visible/.test(r.selector) && r.decls.some(d => (/^outline(-(color|style|width))?$/.test(d.prop) && !/^(none|0)\b/.test(d.value)) || /^(box-shadow|border)/.test(d.prop)));
  if (!replaced) add('K1', kills.map(r => cssAt(r.sheet, r.pos)), 'outline removed on :focus with no :focus-visible replacement');

  const frames = parsed.flatMap(({ sheet, keyframes }) => keyframes.flatMap(k => [...k.body.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(f => /(^|,)\s*(from|0%)\s*(,|$)/i.test(f[1].trim()) && SCALE0.test(f[2])).map(f => cssAt(sheet, k.pos + f.index))));
  add('M10', frames, 'entrance keyframes start from scale(0)');

  const motion = [...parsed.flatMap(({ sheet, keyframes }) => keyframes.map(k => cssAt(sheet, k.pos))), ...locsOf(d => /^animation(-name)?$/.test(d.prop) && !/^none\b/.test(d.value))];
  const prm = /prefers-reduced-motion/i.test(html + doc.sheets.map(s => s.text).join(''));
  if (!prm) add('M2', motion, 'animation present with no prefers-reduced-motion query');
  return hits;
}
