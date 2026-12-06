---
description: Inspect a project before design work and print its design profile (stack, tokens, fonts, breakpoints, libraries), verified vs inferred
argument-hint: [project-root] [--scope <subdir>]
---
Profile the project: $ARGUMENTS (default: the current project root).

1. Run `node "${CLAUDE_PLUGIN_ROOT}/tools/slop-score/bin/ad-profile.js" <root> [--scope <subdir>]`. It needs no install.
2. Summarize in at most 12 lines: framework, component library, styling, motion libraries, test tools, token groups and counts, fonts, main breakpoints, color format and schemes. Mark each line verified (with its source) or inferred.
3. State what the preservation order means here: what to reuse, what could be extended, and what is missing and would have to be created.
4. If the scan was truncated, say so and suggest a `--scope`.
