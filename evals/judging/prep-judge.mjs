// Builds blind judging packets: per brief, every pair of arms with shuffled X/Y labels.
import { readdirSync, mkdirSync, copyFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const out = './evals/outputs';
const J = './evals/judging/judge';
let seed = 20261207; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
const key = {};
for (const brief of ['03-bakery', '04-ops-dashboard', '05-settings']) {
  const arms = readdirSync(join(out, brief)).filter(a => a.startsWith('arm-')).sort();
  const pairs = [];
  for (let i = 0; i < arms.length; i++) for (let j = i + 1; j < arms.length; j++) pairs.push([arms[i], arms[j]]);
  pairs.sort(() => rnd() - 0.5);
  pairs.forEach((p, n) => {
    const [x, y] = rnd() < 0.5 ? p : [p[1], p[0]];
    const dir = join(J, brief, `pair-${n + 1}`);
    mkdirSync(dir, { recursive: true });
    for (const [label, arm] of [['X', x], ['Y', y]]) {
      for (const [src, dst] of [['first-screen-1440.png', `${label}-1440.png`], ['full-320.png', `${label}-320-full.png`]]) {
        const f = join(out, brief, arm, 'evidence', src);
        if (existsSync(f)) copyFileSync(f, join(dir, dst));
      }
    }
    key[`${brief}/pair-${n + 1}`] = { X: x, Y: y };
  });
}
writeFileSync('./evals/judging/judge-key.json', JSON.stringify(key, null, 2));
console.log(JSON.stringify(Object.keys(key)));
