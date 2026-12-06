# Capability matrix

What changed between 1.2.0 and 1.3.0, and what is executable versus guidance. "Guidance" means the
skill tells the agent what to do; "executable" means a tool does it and a test covers it.

| Capability | 1.2.0 | 1.3.0 | Kind | Test |
| --- | --- | --- | --- | --- |
| Five-phase procedure, three gates | yes | yes, plus execution modes | guidance | |
| MARKETING, PRODUCT, TOUCH-UP | yes | yes (TOUCH-UP is the FAST mode) | guidance | |
| Rule registry as single source | no (three copies) | `assets/rules.json` | data + check | `check-repo`, `static.test.js` |
| Defect / heuristic / direction-fault classes | no | yes | data | `static.test.js` |
| Severity-5 defects block at any score | no | yes | executable | `static.test.js` |
| Outcomes: pass / quality / error / incomplete | no (0 or 2) | exit 0 / 2 / 1 / 3 | executable | `static.test.js` |
| Static checks on HTML and CSS | 15 IDs | 15 IDs, occurrence counts | executable | `static.test.js` |
| Static checks on JSX, TSX, Vue, Svelte, Astro and utility classes | no | 10 IDs | executable | `static.test.js` |
| False-positive regression fixture | no | `intentional.html`, `Clean.tsx` | executable | `static.test.js` |
| Rendered widths | 1440, 320 | configurable | executable | `render.test.js` |
| Dark-scheme contrast pass | no | when the page offers dark | executable | manual run on examples |
| axe-core accessibility gate | no | optional dependency | executable | `render.test.js` |
| Keyboard Tab walk with focus visibility | no | yes | executable | `render.test.js` |
| Runtime gate (exceptions, failed requests, console errors) | no | yes | executable | `render.test.js` |
| Layout shift (CLS) | no | reported as evidence | executable | |
| Reduced-motion pass | no | looping animations under reduce become M2 | executable | |
| Animation inventory and motion frames | no | `--motion` | executable | manual run on examples |
| Suppressions with mandatory reasons, unused detection | no | `.slopscore.json` | executable | `static.test.js` |
| Baseline-aware regression runs | no | `--baseline` | executable | `static.test.js` |
| SARIF 2.1.0 and GitHub annotations | no | `--sarif`, `--github` | executable | `static.test.js` |
| CI fails when rendered tests cannot run | no | yes (`CI` set) | executable | CI |
| Project profile, verified vs inferred | no | `ad-profile` | executable | `static.test.js` |
| Preservation order (reuse, extend, compose, create) | partial | `context.md` | guidance | |
| Context profiles with applicability and abstention | no | 14 records, schema | data + check | `check-repo` |
| Competing concepts with difference test | no | COMPETITION mode | guidance | |
| Independent critic | no | `design-critic` agent, two rounds max | agent | |
| Positive excellence score | no | `excellence.md`, 8 weighted criteria | guidance | |
| Release gates independent of scores | no | yes | executable + guidance | `static.test.js` |
| DTCG tokens and drift check | export example only | `ad-tokens` with exceptions | executable | `static.test.js` |
| Motion technology choice and motion spec | no | `motion.md` | guidance | |
| Design memory per project | no | `.ad-design/memory.json` convention | guidance | |
| Namespaced plugin commands | no | 7 commands | agent | `claude plugin validate` |
| Advisory edit hook, strict opt-in | no | `hooks/` | executable | `hook.test.js` |
| Firefox and WebKit | no | no | | planned |
| Visual regression (pixel diff) | no | no | | planned |
| Browser-based design studio | no | no | | investigated, not built |
| Native mobile verification | no | no | | out of scope until native tooling exists |
