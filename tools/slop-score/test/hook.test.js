import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const hook = fileURLToPath(new URL('../../../hooks/scan-edit.mjs', import.meta.url));
const fixture = n => fileURLToPath(new URL(`fixtures/${n}`, import.meta.url));
const run = (file, env = {}) => spawnSync('node', [hook], {
  input: JSON.stringify({ tool_input: { file_path: file } }),
  env: { ...process.env, TMPDIR: mkdtempSync(join(tmpdir(), 'hook-')), ...env }, encoding: 'utf8',
});

test('hook is silent in projects without DESIGN.md unless switched on', () => {
  const r = run(fixture('Hero.tsx'), { AD_DESIGN_HOOK: '0' });
  assert.equal(r.status, 0);
  assert.equal(r.stdout, '');
});

test('hook reports findings as context and only blocks in strict mode', () => {
  const r = run(fixture('Hero.tsx'), { AD_DESIGN_HOOK: '1' });
  assert.equal(r.status, 0);
  assert.match(JSON.parse(r.stdout).hookSpecificOutput.additionalContext, /K1 \(severity 5\)/);
  const strict = run(fixture('Hero.tsx'), { AD_DESIGN_HOOK: '1', AD_DESIGN_STRICT: '1' });
  assert.equal(strict.status, 2);
  assert.equal(run(fixture('Clean.tsx'), { AD_DESIGN_HOOK: '1', AD_DESIGN_STRICT: '1' }).status, 0);
});
