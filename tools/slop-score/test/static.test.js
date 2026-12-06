import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadTarget, staticChecks, colorHue, isSyntheticGradient } from '../lib/static.js';
import { loadCatalog, score, band, checkedBy, directionFaults } from '../lib/catalog.js';

const fixture = n => fileURLToPath(new URL(`fixtures/${n}`, import.meta.url));
const ids = async n => new Set(staticChecks(await loadTarget(fixture(n))).map(h => h.id));
const cat = loadCatalog();
const EXPECTED = checkedBy(cat, 'static');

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

test('intentional choices are not flagged (false-positive regressions)', async () => {
  assert.deepEqual([...await ids('intentional.html')], []);
});

test('every emitted static ID is registered as a static check', async () => {
  const found = await ids('sloppy.html');
  for (const id of found) assert.equal(cat.map.get(id)?.check, 'static', `${id} emitted but registry says ${cat.map.get(id)?.check}`);
});

test('registry scores each ID once, filtered by mode', () => {
  assert.equal(cat.map.size, 84);
  assert.deepEqual(directionFaults(cat).sort(), ['A10', 'A5', 'A6', 'A7']);
  const hits = [{ id: 'T1' }, { id: 'T1' }, { id: 'A11' }];
  assert.equal(score(hits, cat, 'marketing', true).score, 8);
  assert.equal(score(hits, cat, 'product', true).score, 5);
  assert.ok(score([], cat, 'product', true).notApplicable.includes('A11'));
  assert.ok(!score([], cat, 'marketing', true).notTested.includes('K5'));
  assert.ok(score([], cat, 'marketing', false).notTested.includes('K5'));
  assert.deepEqual([20, 21, 41, 66].map(n => band(n, cat.bands)), ['Authored', 'Assisted', 'Generated', 'Template']);
});

const ok = { a11y: { status: 'pass' }, keyboard: { status: 'pass' }, runtime: { status: 'pass' } };
test('outcome separates pass, quality failure and incomplete verification', () => {
  assert.equal(score([], cat, 'marketing', true, ok).outcome, 'pass');
  assert.equal(score([], cat, 'marketing', true).outcome, 'incomplete', 'rendered but gates never ran');
  assert.equal(score([], cat, 'marketing', true, { ...ok, a11y: { status: 'not-run' } }).outcome, 'incomplete');
  assert.equal(score([], cat, 'marketing', true, { ...ok, runtime: { status: 'fail' } }).outcome, 'quality', 'a clean score does not offset a failed gate');
  assert.equal(score([], cat, 'marketing', false).outcome, 'incomplete');
  const k5 = score([{ id: 'K5' }], cat, 'marketing', true, ok);
  assert.equal(k5.band, 'Authored');
  assert.equal(k5.blocker, true, 'a severity-5 defect blocks at any total');
  assert.equal(k5.outcome, 'quality');
  assert.equal(score([{ id: 'T4' }], cat, 'marketing', true, ok).outcome, 'pass', 'heuristics do not block on their own');
  assert.equal(score([{ id: 'K5', suppressed: 'documented exception for the test' }], cat, 'marketing', true, ok).outcome, 'pass', 'a suppressed defect does not block');
  assert.equal(score([{ id: 'K5', baseline: true }], cat, 'marketing', true, ok).outcome, 'pass', 'a baseline defect does not fail a regression run');
});

test('suppressions need a reason and unused ones are reported', async () => {
  const { applySuppressions, toSarif, toAnnotations } = await import('../lib/report.js');
  const { hits, unused } = applySuppressions([{ id: 'A11', location: 'first screen 1440x900' }], [
    { id: 'A11', location: 'first screen', reason: 'hero is a deliberate empty field around the product shot' },
    { id: 'T1', reason: 'kept to prove unused suppressions are listed' },
  ]);
  assert.ok(hits[0].suppressed);
  assert.deepEqual(unused.map(u => u.id), ['T1']);
  const r = score([{ id: 'T1', location: 'a.html:4', note: 'dash' }], cat, 'marketing', true, ok);
  const sarif = toSarif(r, cat, 'a.html');
  assert.equal(sarif.version, '2.1.0');
  assert.equal(sarif.runs[0].results[0].locations[0].physicalLocation.region.startLine, 4);
  assert.match(toAnnotations(r, 'a.html'), /^::error file=a\.html,line=4,title=T1::/);
});

test('token drift: missing, mismatched and literal values are found; aliases resolve', async () => {
  const { checkDrift, flattenTokens } = await import('../lib/tokens.js');
  const doc = JSON.parse((await import('node:fs')).readFileSync(fixture('tokens.json'), 'utf8'));
  assert.equal(flattenTokens(doc)['color.text'].value, '#1a1a1a');
  const r = checkDrift(doc, [{ name: 'a.css', text: ':root{--color-ink:#1a1a1a;--color-paper:#fff}\n.card{color:#333}\n::selection{background:#ff0}' }]);
  assert.deepEqual(r.findings.map(f => f.kind).sort(), ['literal', 'mismatch', 'missing']);
  assert.equal(r.findings.find(f => f.kind === 'missing').token, 'color.text');
});

test('project profile separates verified facts from inferences', async () => {
  const { profileProject } = await import('../lib/profile.js');
  const p = profileProject(fileURLToPath(new URL('..', import.meta.url)), { scope: 'test' });
  assert.equal(p.stack.tests.confidence, 'verified');
  assert.equal(p.design.colorFormat.confidence, 'inferred');
  assert.ok(p.design.fonts.value.some(f => f.family === 'Inter'));
});

test('component source: utility-class and text checks', async () => {
  const { sourceChecks } = await import('../lib/source.js');
  const { readFileSync } = await import('node:fs');
  const dirty = new Set(sourceChecks(readFileSync(fixture('Hero.tsx'), 'utf8'), 'Hero.tsx').map(h => h.id));
  for (const id of ['M11', 'L13', 'K1', 'C1', 'C9', 'M14', 'T1', 'T4', 'K9']) assert.ok(dirty.has(id), `expected ${id}`);
  assert.deepEqual(sourceChecks(readFileSync(fixture('Clean.tsx'), 'utf8'), 'Clean.tsx'), []);
});
