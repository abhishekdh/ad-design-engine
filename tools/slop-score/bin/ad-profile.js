#!/usr/bin/env node
import { profileProject } from '../lib/profile.js';

const args = process.argv.slice(2);
if (args.includes('-h') || args.includes('--help')) {
  console.log('Usage: ad-profile [project-root] [--scope <subdir>]\nPrints a JSON project profile: verified facts with sources, inferred guesses marked as such.');
  process.exit(0);
}
const i = args.indexOf('--scope');
const scope = i >= 0 ? args[i + 1] : undefined;
const root = args.find((a, j) => !a.startsWith('--') && (i < 0 || j !== i + 1)) ?? '.';
try { console.log(JSON.stringify(profileProject(root, { scope }), null, 2)); }
catch (e) { console.error(`ad-profile: ${e.message}`); process.exitCode = 1; }
