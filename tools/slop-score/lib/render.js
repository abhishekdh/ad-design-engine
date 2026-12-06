import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isUrl } from './static.js';

async function launch() {
  let chromium;
  for (const mod of ['playwright', 'playwright-core']) {
    try { ({ chromium } = await import(mod)); break; } catch {}
  }
  if (!chromium) return { reason: 'playwright is not installed' };
  let err;
  for (const opts of [{}, { channel: 'chrome' }]) {
    try { return { browser: await chromium.launch(opts) }; } catch (e) { err = e; }
  }
  return { reason: `chromium could not launch (${String(err.message).split('\n')[0]})` };
}

export async function canRender() {
  const { browser } = await launch();
  await browser?.close();
  return !!browser;
}

// Load, scroll through once so reveal-on-scroll content appears, then fast-forward finite animations.
async function open(browser, url, width, height) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: 'light' });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'load', timeout: 30000 });
  await page.evaluate(async () => {
    await document.fonts?.ready;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) { scrollTo(0, y); await wait(50); }
    scrollTo(0, 0);
    await wait(300);
    for (const a of document.getAnimations()) { try { if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish(); } catch {} }
    await wait(100);
  });
  return page;
}

// Runs in the page. Returns contrast failures, small targets, and horizontal overflow.
function audit() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = c => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const blend = (t, b) => [0, 1, 2].map(i => t[i] * t[3] + b[i] * (1 - t[3])).concat(1);
  const lum = c => { const [r, g, b] = c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const path = el => {
    const parts = [];
    for (let e = el; e && e !== document.body && parts.length < 3; e = e.parentElement) {
      const same = e.parentElement ? [...e.parentElement.children].filter(s => s.localName === e.localName) : [e];
      const nth = same.length > 1 && !e.classList.length ? `:nth-of-type(${same.indexOf(e) + 1})` : '';
      parts.unshift(e.id ? `${e.localName}#${e.id}` : e.localName + [...e.classList].slice(0, 2).map(c => `.${c}`).join('') + nth);
      if (e.id) break;
    }
    return parts.join(' > ');
  };
  const visible = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const bgOf = el => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.backgroundImage !== 'none') return null;
      const c = rgba(cs.backgroundColor);
      if (c[3] > 0) { layers.push(c); if (c[3] >= 0.99) break; }
    }
    return layers.reverse().reduce((base, l) => blend(l, base), [255, 255, 255, 1]);
  };
  const media = new Set(['img', 'video', 'canvas', 'picture', 'svg', 'iframe']);
  const overMedia = el => {
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    const stack = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return stack.slice(stack.indexOf(el) + 1).some(e => !e.contains(el) && (media.has(e.localName) || getComputedStyle(e).backgroundImage !== 'none'));
  };

  const contrast = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (/^(script|style|noscript|template|svg|title)$/.test(el.localName)) continue;
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || !visible(el)) continue;
    const cs = getComputedStyle(el);
    let op = 1;
    for (let e = el; e; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
    const fg = rgba(cs.color);
    fg[3] *= op;
    if (fg[3] < 0.05) continue;
    const bg = bgOf(el);
    if (!bg) continue;
    const size = parseFloat(cs.fontSize), weight = parseInt(cs.fontWeight, 10);
    const need = size >= 24 || (size >= 18.66 && weight >= 700) ? 3 : 4.5;
    const cr = ratio(blend(fg, bg), bg);
    if (cr < need) contrast.push({ el, sel: path(el), ratio: Math.round(cr * 100) / 100, need, size: Math.round(size) });
  }
  contrast.sort((a, b) => a.ratio - b.ratio);
  const seen = new Set(), worst = [];
  for (const c of contrast) {
    if (worst.length >= 5 || seen.has(c.sel)) continue;
    seen.add(c.sel);
    if (!overMedia(c.el)) worst.push({ sel: c.sel, ratio: c.ratio, need: c.need, size: c.size });
  }
  scrollTo(0, 0);

  const targets = [];
  for (const el of document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, [role=button]')) {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || (r.width >= 24 && r.height >= 24) || !visible(el)) continue;
    const cs = getComputedStyle(el);
    // Inline links inside a sentence are exempt under WCAG 2.5.8.
    if (cs.display === 'inline' && (el.parentElement?.textContent.trim().length ?? 0) > el.textContent.trim().length + 20) continue;
    if ([...(el.labels ?? [])].some(l => { const b = l.getBoundingClientRect(); return b.width >= 24 && b.height >= 24; })) continue;
    targets.push({ sel: path(el), w: Math.round(r.width), h: Math.round(r.height) });
  }

  const iw = innerWidth, sw = document.documentElement.scrollWidth;
  const wide = sw > iw ? [...document.body.querySelectorAll('*')]
    .filter(e => e.getBoundingClientRect().right > iw + 1 && (e.parentElement?.getBoundingClientRect().right ?? 0) <= iw + 1 && visible(e))
    .slice(0, 3).map(path) : [];
  return { contrast: worst, contrastTotal: contrast.length, targets: targets.slice(0, 5), targetTotal: targets.length, overflow: { sw, iw, wide } };
}

// Rects of drawn visuals in the first screen: their pixels hold the space even when they match the background.
function visuals() {
  const out = [];
  for (const e of document.querySelectorAll('svg, img, video, canvas, picture, iframe, [style*="background-image"]')) {
    if (e.closest('svg') && e.tagName.toLowerCase() !== 'svg') continue;
    const r = e.getBoundingClientRect();
    if (r.width < 64 || r.height < 64 || r.bottom <= 0 || r.top >= innerHeight) continue;
    out.push([r.left, r.top, r.right, r.bottom]);
  }
  for (const e of document.querySelectorAll('body *')) {
    const bg = getComputedStyle(e).backgroundImage;
    if (!bg.includes('url(')) continue;
    const r = e.getBoundingClientRect();
    if (r.width >= 64 && r.height >= 64 && r.bottom > 0 && r.top < innerHeight) out.push([r.left, r.top, r.right, r.bottom]);
  }
  return out;
}

// Runs in a blank page: fraction of the screenshot that matches its dominant color, outside drawn visuals.
async function emptiness([b64, rects]) {
  const img = new Image();
  img.src = `data:image/png;base64,${b64}`;
  await img.decode();
  const w = Math.round(img.width / 4), h = Math.round(img.height / 4);
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const cx = cv.getContext('2d');
  cx.imageSmoothingEnabled = false;
  cx.drawImage(img, 0, 0, w, h);
  const d = cx.getImageData(0, 0, w, h).data;
  const buckets = new Map();
  for (let i = 0; i < d.length; i += 4) {
    const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4;
    const b = buckets.get(k) ?? buckets.set(k, [0, 0, 0, 0]).get(k);
    b[0] += d[i]; b[1] += d[i + 1]; b[2] += d[i + 2]; b[3]++;
  }
  const top = [...buckets.values()].sort((a, b) => b[3] - a[3])[0];
  const c = top.slice(0, 3).map(v => v / top[3]);
  const inside = (x, y) => rects.some(([l, t, r, b]) => x * 4 >= l && x * 4 < r && y * 4 >= t && y * 4 < b);
  let near = 0;
  for (let i = 0; i < d.length; i += 4) {
    const p = i / 4, x = p % w, y = Math.floor(p / w);
    if (inside(x, y)) continue;
    if (Math.hypot(d[i] - c[0], d[i + 1] - c[1], d[i + 2] - c[2]) < 12) near++;
  }
  return { fraction: near / (d.length / 4), color: `rgb(${c.map(Math.round).join(', ')})` };
}

export async function renderChecks(target, { shots, mode = 'marketing' } = {}) {
  const { browser, reason } = await launch();
  if (!browser) return { rendered: { yes: false, reason }, hits: [] };
  const hits = [];
  try {
    const url = isUrl(target) ? target : pathToFileURL(resolve(target)).href;
    const wide = await open(browser, url, 1440, 900);
    const shot1440 = await wide.screenshot();
    const a = await wide.evaluate(audit);
    const rects = await wide.evaluate(visuals);
    const narrow = await open(browser, url, 320, 700);
    const b = await narrow.evaluate(audit);
    if (shots) {
      await mkdir(shots, { recursive: true });
      await narrow.screenshot({ fullPage: true, path: join(shots, 'full-320.png') });
      await writeFile(join(shots, 'first-screen-1440.png'), shot1440);
    }

    if (b.overflow.sw > b.overflow.iw) {
      hits.push({ id: 'K10', location: 'viewport 320', note: `page scrolls sideways: scrollWidth ${b.overflow.sw} > ${b.overflow.iw}${b.overflow.wide.length ? `; widest: ${b.overflow.wide.join(', ')}` : ''}` });
    }
    for (const c of a.contrast) hits.push({ id: 'K5', location: c.sel, note: `contrast ${c.ratio}:1 at ${c.size}px, needs ${c.need}:1 (${a.contrastTotal} failing elements at 1440)` });
    const small = new Map();
    for (const [vw, r] of [[1440, a], [320, b]]) for (const t of r.targets) if (!small.has(t.sel)) small.set(t.sel, `${t.w}x${t.h} at ${vw}`);
    for (const [sel, note] of [...small].slice(0, 5)) hits.push({ id: 'K2', location: sel, note: `target ${note}, under 24x24` });

    if (mode === 'marketing') {
      const blank = await browser.newPage();
      const e = await blank.evaluate(emptiness, [shot1440.toString('base64'), rects]);
      if (e.fraction >= 0.5) hits.push({ id: 'A11', location: 'first screen 1440x900', note: `${Math.round(e.fraction * 100)}% of pixels match the background ${e.color}; outside drawn visuals` });
    }
    return { rendered: { yes: true, viewports: [1440, 320], shots: shots ? resolve(shots) : null }, hits };
  } catch (e) {
    return { rendered: { yes: false, reason: `render failed (${String(e.message).split('\n')[0]})` }, hits: [] };
  } finally {
    await browser.close();
  }
}
