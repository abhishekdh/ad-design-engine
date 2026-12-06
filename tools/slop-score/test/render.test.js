import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { canRender, renderChecks } from '../lib/render.js';

const fixture = n => fileURLToPath(new URL(`fixtures/${n}`, import.meta.url));
// In CI a missing browser is a failure, not a skip: rendered checks are required there.
const skip = !process.env.CI && !(await canRender()) && 'chromium unavailable';

test('rendered checks flag contrast and small targets on the sloppy fixture', { skip, timeout: 60000 }, async () => {
  const { rendered, hits } = await renderChecks(fixture('sloppy.html'));
  assert.equal(rendered.yes, true);
  const ids = new Set(hits.map(h => h.id));
  assert.ok(ids.has('K5'), 'expected K5');
  assert.ok(ids.has('K2'), 'expected K2');
});

test('gates report axe, keyboard and runtime results separately from the score', { skip, timeout: 90000 }, async () => {
  const { gates } = await renderChecks(fixture('sloppy.html'));
  assert.equal(gates.a11y.status, 'fail');
  assert.ok(gates.a11y.findings.some(f => f.id === 'color-contrast'));
  assert.equal(gates.keyboard.status, 'fail', 'button with outline: none on :focus has no visible ring');
  assert.equal(gates.runtime.status, 'pass');
});

test('rendered checks pass the clean fixture', { skip, timeout: 60000 }, async () => {
  const { hits, gates } = await renderChecks(fixture('clean.html'), { mode: 'product' });
  assert.deepEqual(hits, []);
  for (const g of ['a11y', 'keyboard', 'runtime']) assert.equal(gates[g].status, 'pass', `${g}: ${JSON.stringify(gates[g].findings)}`);
});
