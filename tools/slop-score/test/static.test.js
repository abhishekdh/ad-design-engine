import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadTarget, staticChecks, colorHue, isSyntheticGradient } from '../lib/static.js';
import { loadCatalog, parseCatalog, score, band } from '../lib/catalog.js';

const fixture = n => fileURLToPath(new URL(`fixtures/${n}`, import.meta.url));
const ids = async n => new Set(staticChecks(await loadTarget(fixture(n))).map(h => h.id));
const EXPECTED = ['T1', 'T4', 'T6', 'C1', 'C9', 'Y5', 'Y7', 'L13', 'M2', 'M10', 'M11', 'M14', 'K1', 'K8', 'K9'];

test('sloppy fixture trips every static check', async () => {
  const found = await ids('sloppy.html');
  for (const id of EXPECTED) assert.ok(found.has(id), `expected ${id}`);
});

test('clean fixture trips no static check', async () => {
  assert.deepEqual([...await ids('clean.html')], []);
});

test('static hits carry file:line locations', async () => {
  const hits = staticChecks(await loadTarget(fixture('sloppy.html')));
  assert.match(hits.find(h => h.id === 'T1').location, /^sloppy\.html:16\b/);
  assert.match(hits.find(h => h.id === 'M11').location, /^sloppy\.css:6$/);
  assert.match(hits.find(h => h.id === 'T4').note, /seamless.*robust.*leverage/);
});

test('hue conversion and gradient classification', () => {
  assert.ok(Math.abs(colorHue('#ec4899').h - 330) < 2);
  assert.ok(Math.abs(colorHue('oklch(0.6 0.25 300)').h - 268) < 10);
  assert.equal(colorHue('#777'), null);
  assert.ok(isSyntheticGradient('linear-gradient(135deg, hsl(265 80% 60%), rgb(236, 72, 153))'));
  assert.ok(!isSyntheticGradient('linear-gradient(#fafaf7, #eee8dc)'));
});

test('catalog parses severities and scores each ID once, filtered by mode', () => {
  const map = parseCatalog('| T1 | dash | **5** | both |\n| A11 | empty | 3 | MARKETING |');
  assert.deepEqual(map.get('T1'), { sev: 5, modes: 'both' });
  const cat = loadCatalog();
  assert.ok(cat.map.size >= 80);
  const hits = [{ id: 'T1' }, { id: 'T1' }, { id: 'A11' }];
  assert.equal(score(hits, cat, 'marketing', true).score, 8);
  assert.equal(score(hits, cat, 'product', true).score, 5);
  assert.ok(!score([], cat, 'marketing', true).notChecked.includes('K5'));
  assert.ok(score([], cat, 'marketing', false).notChecked.includes('K5'));
  assert.deepEqual([20, 21, 41, 66].map(band), ['Authored', 'Assisted', 'Generated', 'Template']);
});
