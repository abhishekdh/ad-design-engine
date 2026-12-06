// Static checks for component source (JSX, TSX, Vue, Svelte, Astro) and utility classes.
// No parser dependency: class lists and text are found with patterns, so treat hits as claims to confirm.

const POWER = /\b(seamless(?:ly)?|robust|cutting-edge|elevat(?:e|es|ed|ing)|unlock(?:s|ed|ing)?|revolutioni[sz](?:e|es|ed|ing)|leverag(?:e|es|ed|ing)|empower(?:s|ed|ing)?|effortless(?:ly)?)\b/gi;
const lineAt = (text, idx) => text.slice(0, idx).split('\n').length;

// Every class string: class="..", className="..", className={`..`}, cn("..", ".."), clsx(..), cva(..).
function classLists(src) {
  const out = [];
  for (const m of src.matchAll(/\b(?:class|className)\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*`([^`]*)`\s*\})/g)) out.push({ text: m[1] ?? m[2] ?? m[3], idx: m.index });
  for (const m of src.matchAll(/\b(?:cn|clsx|cva|twMerge|classNames)\(([^)]*)\)/g)) out.push({ text: m[1].replace(/["'`]/g, ' '), idx: m.index });
  return out;
}

// Text between tags, outside braces and code. Rough, but enough for dashes and power words.
function jsxText(src) {
  return [...src.matchAll(/>([^<>{}]+)</g)].map(m => ({ text: m[1], idx: m.index + 1 })).filter(t => t.text.trim());
}

export const SOURCE_EXT = /\.(jsx|tsx|vue|svelte|astro)$/i;

export function sourceChecks(src, name) {
  const hits = [];
  const add = (id, idxs, note) => idxs.length && hits.push({ id, count: idxs.length, location: idxs.slice(0, 3).map(i => `${name}:${lineAt(src, i)}`).join(', ') + (idxs.length > 3 ? ` (+${idxs.length - 3})` : ''), note });
  const lists = classLists(src);
  const has = (re, l) => re.test(` ${l.text} `);

  add('M11', lists.filter(l => has(/\stransition-all\s/, l)).map(l => l.idx), 'transition-all');
  add('L13', lists.filter(l => has(/\s(min-)?h-screen\s/, l) && !has(/\s(min-)?h-(dvh|svh|lvh)\s/, l)).map(l => l.idx), 'h-screen; use h-dvh or h-svh');
  add('K1', lists.filter(l => has(/\s(focus:)?outline-none\s/, l) && !has(/\sfocus-visible:(ring|outline|shadow|border)/, l) && !has(/\sfocus:(ring|shadow|border)/, l)).map(l => l.idx), 'outline-none with no focus-visible ring');
  add('C1', lists.filter(l => has(/\sbg-(gradient|linear)-to-/, l) && has(/\sfrom-(violet|purple|indigo|fuchsia|blue)-\d/, l) && has(/\s(to|via)-(pink|fuchsia|purple|violet|rose)-\d/, l)).map(l => l.idx), 'violet-to-pink or blue-to-violet gradient utilities');
  add('C9', lists.filter(l => has(/\sbg-clip-text\s/, l) && has(/\sbg-(gradient|linear)-to-/, l)).map(l => l.idx), 'gradient text via bg-clip-text');
  add('M10', lists.filter(l => has(/\sscale-0\s/, l) && has(/\s(transition|animate-)/, l)).map(l => l.idx), 'entrance from scale-0');
  add('M14', lists.filter(l => has(/\shover:(-?translate|scale|rotate)-/, l)).map(l => l.idx), 'hover motion utilities; gate them behind a (hover: hover) variant if touch matters');

  const text = jsxText(src);
  add('T1', text.flatMap(t => [...t.text.matchAll(/—|\s–\s/g)].map(m => t.idx + m.index)), 'em/en dash separator in component text');
  const words = text.flatMap(t => [...t.text.matchAll(POWER)].map(m => ({ i: t.idx + m.index, w: m[0].toLowerCase() })));
  add('T4', words.map(w => w.i), `power words: ${[...new Set(words.map(w => w.w))].join(', ')}`);
  const imgs = [...src.matchAll(/<img\b[^>]*>/gi)].filter(m => !/\bwidth\s*=/.test(m[0]) || !/\bheight\s*=/.test(m[0]));
  add('K9', imgs.map(m => m.index), '<img> without width and height');
  return hits;
}
