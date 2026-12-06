---
description: Check a build against its design.tokens.json and report drift (missing, mismatched or bypassed tokens)
argument-hint: <design.tokens.json> <page.html | URL>
---
Check token drift for: $ARGUMENTS

1. Run `node "${CLAUDE_PLUGIN_ROOT}/tools/slop-score/bin/ad-tokens.js" <tokens> <page>`. Exit 0 no drift, 2 drift, 1 error.
2. Group the findings: tokens missing from the CSS, values that differ, literal colors that bypass the tokens.
3. For each group, say whether the token file or the CSS should change, based on `DESIGN.md`. Approved exceptions belong in `$extensions["ad-design-engine"].exceptions` with a reason; never suppress a finding without one.
