---
description: Render a page and run the mechanical anti-slop checks and release gates (axe-core, keyboard, runtime)
argument-hint: <file.html | URL> [--mode marketing|product] [--widths 1440,390,320] [--motion]
---
Run the ad-design-engine scorer on: $ARGUMENTS

1. Locate the CLI at `${CLAUDE_PLUGIN_ROOT}/tools/slop-score/bin/slop-score.js`. If `node_modules` is missing there, run `npm install` in that directory once and say so.
2. Run it with `--shots .ad-design/shots` plus the arguments given. Default `--mode` is marketing; use product for app screens, dashboards, forms and settings.
3. Report the outcome by exit code: 0 pass, 2 quality failure, 3 incomplete (name what did not run), 1 execution failure. Never call exit 3 a pass.
4. Open `first-screen-*.png` and describe it in one sentence the way a stranger would. The CLI does not check the direction faults; say that they still need review.
5. List the hits and failed gates, most severe first, each with its location and a specific fix. Do not edit files unless asked.
