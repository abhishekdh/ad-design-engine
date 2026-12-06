import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { isUrl } from './static.js';
import { CLS_INIT, motionInventory, focusableCount, focusInfo } from './probes.js';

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

function axeSource() {
  try { return createRequire(import.meta.url)('axe-core').source; } catch { return null; }
}

// Load, scroll through once so reveal-on-scroll content appears, then fast-forward finite animations.
// Runtime failures (console errors, uncaught exceptions, failed or 4xx/5xx requests) are collected on the way.
async function open(browser, url, width, height, { colorScheme = 'light', reducedMotion = 'no-preference', settle = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme, reducedMotion });
  const page = await ctx.newPage();
  const runtime = [];
  page.on('console', m => { if (m.type() === 'error') runtime.push({ kind: 'console', text: m.text().slice(0, 200) }); });
  page.on('pageerror', e => runtime.push({ kind: 'exception', text: String(e.message).slice(0, 200) }));
  page.on('requestfailed', r => !(r.url().startsWith('file:') && !url.startsWith('file:')) && runtime.push({ kind: 'request', text: `${r.url().slice(0, 160)} (${r.failure()?.errorText ?? 'failed'})` }));
  page.on('response', r => { if (r.status() >= 400) runtime.push({ kind: 'request', text: `${r.url().slice(0, 160)} (HTTP ${r.status()})` }); });
  // A remote page must not read local files through the browser.
  if (!url.startsWith('file:')) await page.route(u => u.protocol === 'file:', route => route.abort());
  await page.addInitScript(CLS_INIT);
  await page.goto(url, { waitUntil: 'load', timeout: 30000 });
  if (settle) await page.evaluate(async () => {
    await document.fonts?.ready;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    // Capped so an infinite-scroll page cannot hold the run open.
    for (let y = 0, n = 0; y < document.documentElement.scrollHeight && n < 60; y += innerHeight * 0.8, n++) { scrollTo(0, y); await wait(50); }
    scrollTo(0, 0);
    await wait(300);
    for (const a of document.getAnimations()) { try { if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish(); } catch {} }
    await wait(100);
  });
  page.runtime = runtime;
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

// Does the page offer a dark scheme at all? Only then is a dark pass meaningful.
const offersDark = page => page.evaluate(() => {
  const meta = document.querySelector('meta[name="color-scheme"]')?.content ?? '';
  if (/dark/.test(meta) || /dark/.test(getComputedStyle(document.documentElement).colorScheme)) return true;
  for (const sheet of document.styleSheets) {
    try { for (const r of sheet.cssRules) if (/prefers-color-scheme:\s*dark/.test(r.conditionText ?? r.media?.mediaText ?? '')) return true; } catch {}
  }
  return false;
});

async function keyboardGate(page, max = 60) {
  const total = await page.evaluate(focusableCount);
  const seen = new Map();
  let noRing = [], offScreen = [];
  for (let i = 0; i < Math.min(max, total + 2); i++) {
    await page.keyboard.press('Tab');
    let f = await page.evaluate(focusInfo);
    if (!f) continue;
    // Smooth scrolling takes a moment to bring the element into view.
    if (!f.onScreen) { await page.waitForTimeout(700); f = await page.evaluate(focusInfo); }
    if (seen.has(f.key)) break;
    seen.set(f.key, f);
    if (!f.ring) noRing.push(f.sel);
    if (!f.onScreen) offScreen.push(f.sel);
  }
  const findings = [
    ...noRing.slice(0, 5).map(sel => ({ id: 'focus-not-visible', location: sel, note: 'focused by Tab with no outline or box-shadow drawn' })),
    ...offScreen.slice(0, 3).map(sel => ({ id: 'focus-off-screen', location: sel, note: 'focus moved to an element outside the viewport and the page did not scroll to it' })),
  ];
  return { status: noRing.length ? 'fail' : 'pass', reached: seen.size, focusable: total, findings };
}

async function axeGate(page) {
  const src = axeSource();
  if (!src) return { status: 'not-run', reason: 'axe-core is not installed (npm install in tools/slop-score)', findings: [] };
  await page.addScriptTag({ content: src });
  const res = await page.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'] }));
  const findings = res.violations.map(v => ({ id: v.id, impact: v.impact, count: v.nodes.length, location: v.nodes.slice(0, 3).map(n => n.target.join(' ')).join(', '), note: v.help, help: v.helpUrl }));
  const blocking = findings.filter(f => f.impact === 'critical' || f.impact === 'serious');
  return { status: blocking.length ? 'fail' : 'pass', engine: `axe-core ${res.testEngine.version}`, coverage: 'automated rules only; manual WCAG review still required', findings };
}

// Freeze every time-based animation at fixed points and screenshot the first screen, so motion is judged from frames.
async function motionFrames(page, shots) {
  const points = [0, 0.33, 0.66, 1];
  const files = [];
  for (const p of points) {
    await page.evaluate(f => { for (const a of document.getAnimations()) { const d = a.effect?.getComputedTiming().duration; if (typeof d === 'number' && a.timeline?.constructor.name === 'DocumentTimeline') { a.pause(); a.currentTime = d * f; } } }, p);
    const file = join(shots, `motion-${String(Math.round(p * 100)).padStart(3, '0')}.png`);
    await page.screenshot({ path: file });
    files.push(file);
  }
  return files;
}

export async function renderChecks(target, { shots, mode = 'marketing', widths = [1440, 320], dark = 'auto', a11y = true, keyboard = true, motion = false } = {}) {
  const { browser, reason } = await launch();
  if (!browser) return { rendered: { yes: false, reason }, hits: [], gates: {} };
  const hits = [], gates = {}, evidence = {};
  try {
    const url = isUrl(target) ? target : pathToFileURL(resolve(target)).href;
    const wideW = Math.max(...widths), narrowW = Math.min(...widths);
    if (shots) await mkdir(shots, { recursive: true });

    // Primary pass at the widest viewport, light scheme.
    const wide = await open(browser, url, wideW, 900);
    const shotWide = await wide.screenshot();
    if (shots) await writeFile(join(shots, `first-screen-${wideW}.png`), shotWide);
    const a = await wide.evaluate(audit);
    const rects = await wide.evaluate(visuals);
    const runtime = [...wide.runtime];
    evidence.cls = Math.round((await wide.evaluate(() => window.__cls ?? 0)) * 1000) / 1000;
    evidence.animations = await wide.evaluate(motionInventory);
    if (a11y) gates.a11y = await axeGate(wide);
    if (keyboard) gates.keyboard = await keyboardGate(wide);

    const perWidth = [[wideW, a]];
    for (const w of widths.filter(x => x !== wideW)) {
      const pg = await open(browser, url, w, w < 768 ? 700 : 900);
      perWidth.push([w, await pg.evaluate(audit)]);
      runtime.push(...pg.runtime);
      if (shots && w === narrowW) await pg.screenshot({ fullPage: true, path: join(shots, `full-${w}.png`) });
    }

    // Dark scheme, only when the page offers one.
    const wantDark = dark === true || (dark === 'auto' && await offersDark(wide));
    if (wantDark) {
      const dk = await open(browser, url, wideW, 900, { colorScheme: 'dark' });
      const d = await dk.evaluate(audit);
      if (shots) await dk.screenshot({ path: join(shots, `first-screen-${wideW}-dark.png`) });
      for (const c of d.contrast) hits.push({ id: 'K5', location: `${c.sel} (dark)`, note: `contrast ${c.ratio}:1 at ${c.size}px in the dark scheme, needs ${c.need}:1` });
      evidence.dark = 'checked';
    } else evidence.dark = 'not offered';

    // Reduced motion: anything still looping is a finding, because the user asked for it to stop.
    const rm = await open(browser, url, wideW, 900, { reducedMotion: 'reduce', settle: false });
    await rm.waitForTimeout(400);
    const looping = (await rm.evaluate(motionInventory)).filter(m => m.iterations === 'infinite');
    evidence.reducedMotion = looping.length ? `${looping.length} looping animation(s) keep running` : 'no looping animation under reduce';
    if (looping.length) hits.push({ id: 'M2', location: looping.slice(0, 3).map(m => m.target).join(', '), note: `${looping.length} infinite animation(s) still run with prefers-reduced-motion: reduce`, count: looping.length });
    if (motion && shots) evidence.motionFrames = await motionFrames(await open(browser, url, wideW, 900, { settle: false }), shots);

    const errors = runtime.filter((r, i, all) => all.findIndex(x => x.text === r.text) === i);
    gates.runtime = { status: errors.some(e => e.kind === 'exception') || errors.some(e => e.kind === 'request') ? 'fail' : 'pass', findings: errors.slice(0, 10).map(e => ({ id: `runtime-${e.kind}`, location: e.kind, note: e.text })) };

    for (const [w, r] of perWidth) if (r.overflow.sw > r.overflow.iw) {
      hits.push({ id: 'K10', location: `viewport ${w}`, note: `page scrolls sideways: scrollWidth ${r.overflow.sw} > ${r.overflow.iw}${r.overflow.wide.length ? `; widest: ${r.overflow.wide.join(', ')}` : ''}` });
    }
    for (const c of a.contrast) hits.push({ id: 'K5', location: c.sel, note: `contrast ${c.ratio}:1 at ${c.size}px, needs ${c.need}:1 (${a.contrastTotal} failing elements at ${wideW})` });
    const small = new Map();
    for (const [vw, r] of perWidth) for (const t of r.targets) if (!small.has(t.sel)) small.set(t.sel, `${t.w}x${t.h} at ${vw}`);
    for (const [sel, note] of [...small].slice(0, 5)) hits.push({ id: 'K2', location: sel, note: `target ${note}, under 24x24` });
    const heavy = evidence.animations.filter(m => m.layoutProps.length);
    if (heavy.length) evidence.layoutAnimations = heavy.slice(0, 5).map(m => `${m.target}: ${m.layoutProps.join(', ')}`);

    if (mode === 'marketing') {
      const blank = await browser.newPage();
      const e = await blank.evaluate(emptiness, [shotWide.toString('base64'), rects]);
      if (e.fraction >= 0.5) hits.push({ id: 'A11', location: `first screen ${wideW}x900`, note: `${Math.round(e.fraction * 100)}% of pixels match the background ${e.color}; outside drawn visuals` });
    }
    return { rendered: { yes: true, viewports: widths, shots: shots ? resolve(shots) : null }, hits, gates, evidence };
  } catch (e) {
    return { rendered: { yes: false, reason: `render failed (${String(e.message).split('\n')[0]})` }, hits: [], gates };
  } finally {
    await browser.close();
  }
}
