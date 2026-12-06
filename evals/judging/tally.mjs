import { readFileSync } from 'node:fs';
const key = JSON.parse(readFileSync('./evals/judging/judge-key.json', 'utf8'));
const out = {};
for (const judge of ['rubric', 'plain']) {
  const j = JSON.parse(readFileSync(`./evals/judging/judge-${judge}.json`, 'utf8'));
  const wins = { 'arm-a': 0, 'arm-b': 0, 'arm-c': 0 }, games = { 'arm-a': 0, 'arm-b': 0, 'arm-c': 0 }, ties = [];
  const exc = {}, rows = [];
  for (const p of j.pairs) {
    const k = key[p.pair]; if (!k) continue;
    const brief = p.pair.split('/')[0];
    games[k.X]++; games[k.Y]++;
    if (p.winner === 'tie') ties.push(p.pair); else wins[k[p.winner]]++;
    rows.push({ brief, pair: `${k.X} vs ${k.Y}`, winner: p.winner === 'tie' ? 'tie' : k[p.winner], conf: p.confidence, reason: p.reason });
    for (const s of ['X', 'Y']) if (p[s]?.excellence != null) (exc[`${brief}|${k[s]}`] ??= []).push(p[s].excellence);
  }
  out[judge] = { wins, games, ties, rows, excellence: Object.fromEntries(Object.entries(exc).map(([k, v]) => [k, Math.round(v.reduce((a, b) => a + b) / v.length)])) };
}
console.log(JSON.stringify(out, null, 1));
