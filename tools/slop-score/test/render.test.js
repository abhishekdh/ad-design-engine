import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { canRender, renderChecks } from '../lib/render.js';

const fixture = n => fileURLToPath(new URL(`fixtures/${n}`, import.meta.url));
const skip = !(await canRender()) && 'chromium unavailable';

test('rendered checks flag contrast and small targets on the sloppy fixture', { skip, timeout: 60000 }, async () => {
  const { rendered, hits } = await renderChecks(fixture('sloppy.html'));
  assert.equal(rendered.yes, true);
  const ids = new Set(hits.map(h => h.id));
  assert.ok(ids.has('K5'), 'expected K5');
  assert.ok(ids.has('K2'), 'expected K2');
});

test('rendered checks pass the clean fixture', { skip, timeout: 60000 }, async () => {
  const { hits } = await renderChecks(fixture('clean.html'), { mode: 'product' });
  assert.deepEqual(hits, []);
});
