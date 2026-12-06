#!/usr/bin/env node
import { loadTarget } from '../lib/static.js';
import { checkDrift, readJson } from '../lib/tokens.js';

const [tokensFile, page, ...rest] = process.argv.slice(2);
if (!tokensFile || !page || tokensFile === '--help') {
  console.log('Usage: ad-tokens <design.tokens.json> <page.html | URL> [--json]\nCompares DTCG tokens with the page stylesheets. Exit 0 no drift, 2 drift, 1 error.');
  process.exit(tokensFile === '--help' ? 0 : 1);
}
try {
  const doc = await loadTarget(page);
  const r = checkDrift(readJson(tokensFile), doc.sheets);
  if (rest.includes('--json')) console.log(JSON.stringify(r, null, 2));
  else {
    console.log(`${r.tokens} tokens, ${r.declared} custom properties, ${r.exceptions} documented exception(s)`);
    for (const f of r.findings.slice(0, 40)) console.log(f.kind === 'missing' ? `  missing   ${f.token}: no ${f.expected} in the CSS`
      : f.kind === 'mismatch' ? `  mismatch  ${f.token}: token ${JSON.stringify(f.expected)}, CSS ${f.actual} (${f.sheet})`
      : `  literal   ${f.sheet} ${f.selector} { ${f.property}: ${f.value} } bypasses the tokens`);
    if (r.findings.length > 40) console.log(`  (+${r.findings.length - 40} more)`);
    console.log(r.findings.length ? `Drift: ${r.findings.length} finding(s)` : 'No drift');
  }
  process.exitCode = r.findings.length ? 2 : 0;
} catch (e) { console.error(`ad-tokens: ${e.message}`); process.exitCode = 1; }
