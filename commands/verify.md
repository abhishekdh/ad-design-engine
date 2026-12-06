---
description: Full phase 4 pre-flight on a build: render, gates, slop score, excellence score, five checks
argument-hint: <page.html | URL> [--mode marketing|product]
---
Run the ad-design-engine phase 4 pre-flight on: $ARGUMENTS

1. Run the scorer as in `/ad-design-engine:score`, with `--widths 1440,768,390,320` and `--motion` if the page animates.
2. If a `design.tokens.json` exists next to the nearest `DESIGN.md`, run the token drift check.
3. Do the five checks from the skill's phase 4 against the screenshots, and score `references/excellence.md`.
4. Report in the skill's phase 4 format, including Gates and Excellence. A run with exit 3 is reported as incomplete, never as done.
