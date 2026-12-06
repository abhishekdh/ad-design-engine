---
description: Check that the ad-design-engine install works: skill files, CLI, browser, axe-core, hook
---
Check the ad-design-engine installation and report each line as ok or a problem with the fix:

1. `${CLAUDE_PLUGIN_ROOT}/skills/ad-design-engine/SKILL.md` exists and its references load.
2. `node --version` is 20 or later.
3. In `${CLAUDE_PLUGIN_ROOT}/tools/slop-score`: `node_modules` present (else `npm install`), then `node bin/slop-score.js test/fixtures/clean.html --mode product` exits 0. Exit 3 means the browser or axe-core did not run: suggest `npx playwright install chromium`.
4. The advisory hook: whether the current project has a `DESIGN.md` (the hook only runs then, or with `AD_DESIGN_HOOK=1`), and whether `AD_DESIGN_STRICT=1` is set.
Change nothing; only report.
