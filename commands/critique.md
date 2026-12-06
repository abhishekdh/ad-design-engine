---
description: Independent visual critique of a built page by the design-critic agent, which did not build it
argument-hint: <page.html | URL> [path/to/DESIGN.md] [brief text]
---
Get an independent critique of: $ARGUMENTS

1. Render the page with the scorer (`/ad-design-engine:score` steps 1 to 2) so that screenshots and a `--json` report exist in `.ad-design/shots`.
2. Start the `ad-design-engine:design-critic` agent. Give it only: the brief (ask the user for it in one question if it is not known), the path to `DESIGN.md` if one exists, the screenshot paths, and the JSON report path. Do not tell it how the page was built or what you think of it.
3. Relay its output as it is. Do not apply fixes unless the user asks; if they do, fix, re-render, and ask the critic once more to check only its previous findings. Never run more than two critique rounds.
