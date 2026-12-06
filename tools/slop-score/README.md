# slop-score

A command-line check for the mechanically detectable signatures in the ad-design-engine anti-slop
detector. Rules come from `skills/ad-design-engine/assets/rules.json`, the canonical registry that
`anti-slop.md` documents. It reads the page source, renders it in
Chromium, and prints a score, a band, and every hit with a location.

It is a floor, not the score. Most signatures in the detector are judgments about direction, type,
layout, and copy that only a person or an agent looking at the screenshot can make. The report lists
every signature it did not check, and the number it prints counts only what it could measure.

## Install

Node 20 or later.

```
cd tools/slop-score
npm install
npx playwright install chromium   # only if no Chromium is installed yet
```

If Chromium cannot be launched, the tool falls back to an installed Chrome. If neither works, it
runs the static checks only, prints `Rendered: no`, and exits 3: a static-only run is never a pass.

## Usage

```
slop-score <file.html | URL | Component.tsx> [options]
  --mode marketing|product   which signatures apply (default marketing)
  --widths 1440,768,320      viewports to render (default 1440,320)
  --dark on|off|auto         dark-scheme contrast pass (default auto: only if the page offers dark)
  --static                   skip the browser; the run is reported incomplete
  --no-a11y                  skip axe-core (the run is then incomplete)
  --motion                   save four frames of every time-based animation to --shots
  --shots <dir>              save screenshots as evidence
  --config <file>            suppressions (default: nearest .slopscore.json)
  --baseline <report.json>   only findings not in an earlier --json report decide the outcome
  --json | --sarif <file> | --github   output formats
```

A component file (`.jsx`, `.tsx`, `.vue`, `.svelte`, `.astro`) gets the source checks only, with
utility classes read from `class`, `className`, `cn()`, `clsx()` and `cva()`. It cannot be rendered on
its own, so the outcome is incomplete: render the page that uses it.

`ad-profile [root] [--scope dir]` prints a project profile (stack, tokens, fonts, breakpoints,
libraries, pages, locales), every entry marked `verified` with its source or `inferred`.
`ad-tokens <design.tokens.json> <page>` reports tokens missing from the CSS, values that differ, and
literal colors that bypass the tokens; exceptions with reasons go in
`$extensions["ad-design-engine"].exceptions`.

## Gates

Beside the score, every rendered run executes three gates. A failed gate is a quality failure at any
score; a gate that did not run makes the run incomplete.

| Gate | What it does |
| --- | --- |
| `a11y` | axe-core rules for WCAG 2.0, 2.1 and 2.2 A and AA. Fails on critical or serious violations. Automated rules only: it is not WCAG conformance |
| `keyboard` | Presses Tab through the page; fails when a focus stop has no visible outline or box-shadow, reports stops that land off screen |
| `runtime` | Fails on uncaught exceptions and failed or 4xx/5xx requests; console errors are reported |

Evidence in every rendered report: cumulative layout shift, the animation inventory (duration,
easing, iterations, scroll-driven or not, layout properties animated), animations that keep looping
under `prefers-reduced-motion: reduce` (reported as `M2`), and with `--motion` four frames per run.

## Suppressions and baselines

`.slopscore.json`, found next to the target or in a parent directory:

```json
{ "suppress": [{ "id": "A11", "location": "first screen", "reason": "the empty field frames the product photo; argued in DESIGN.md" }] }
```

A suppression without a reason of at least ten characters is a configuration error. Suppressed hits
stay in the report, marked, and do not count. A suppression that matches nothing is reported so it can
be removed. `--baseline old.json` marks hits already present in an earlier report; only new ones
decide the outcome.

Example output:

```
Slop score: 12 / 100  (Authored)  [mechanical checks only]
Rendered: yes, 1440 and 320
Hits:
  K5   5  thead > tr > th:nth-of-type(3)  contrast 4.25:1 at 16px, needs 4.5:1
  K2   4  header.site-header > a.wordmark  target 77x21 at 1440, under 24x24
Not tested by this tool (need eyes on the screenshot): T2, T3, T5, ...
Direction faults A5, A6, A7, A10 are not checked here; any one of them overrides the band.
Outcome: quality failure (severity-5 defect blocks at any score)
```

## Scoring

Severities, modes, and classes come from `rules.json`. `node tools/check-repo.mjs` fails when
`anti-slop.md` disagrees with it, so the documentation and the CLI cannot drift. Each signature ID
counts once toward the score, however many places it appears; the hit reports how many.

Classes:

- `defect`: a fact about the page that is true or false regardless of taste (contrast, focus, zoom,
  overflow). A severity-5 defect blocks the run at any score.
- `heuristic`: a default seen in generated output. It adds to the score and never blocks on its own,
  because an intentional, argued choice can look the same.
- `direction-fault`: the wrong thing was built. Only a person or an agent with the screenshot can
  judge these; the CLI lists them as not tested every run.

Applicable rules the run could not test are listed as not tested. Rules for the other mode are not
applicable and are reported separately. Bands: 0-20 Authored, 21-40
Assisted, 41-65 Generated, 66+ Template. The direction faults A5, A6, A7, and A10 override the band
in the detector; this tool cannot see them, so a low score here never clears a page on its own.

## What it checks

Static, from the HTML and every inline, attribute, local, or same-origin stylesheet (third-party CSS
such as font services is not fetched). Static hits report `file:line`.

| ID | Check |
| --- | --- |
| T1 | Em dash, or en dash between spaces, in visible text (code, pre, script, style, and the title are ignored) |
| T4 | Power words in visible text: seamless, robust, cutting-edge, elevate, unlock, transform, revolutionize, leverage, empower, effortless |
| T6 | Emoji at the start of a heading or list item, or as `::before` / `::marker` content |
| C1 | `linear-gradient` whose first and last stops are violet-to-pink or blue-to-violet (hex, rgb, hsl, oklch, custom properties resolved) |
| C9 | `background-clip: text` with a gradient background |
| Y5 | `font-size` `clamp()` whose middle term uses vw or cqi with no rem or em |
| Y7 | `<br>` inside h1 or h2 |
| L13 | `100vh` with no dvh, svh, or lvh in the same rule |
| M2 | Keyframes or animations with no `prefers-reduced-motion` query anywhere |
| M10 | Keyframes whose `from` or `0%` state is `scale(0)` |
| M11 | `transition: all` |
| M14 | `:hover` rules that move, scale, or rotate outside a `(hover: hover)` query |
| K1 | `outline: none` or `outline: 0` on `:focus` with no `:focus-visible` rule that draws an indicator |
| K8 | More than three distinct non-zero `z-index` values |
| K9 | `<img>` without both `width` and `height` |

Rendered, in Chromium at each `--widths` value (900 high, or 700 below 768) with a light color
scheme, plus a dark pass when the page offers one. The page is scrolled once
so reveal-on-scroll content appears, and finite animations are fast-forwarded.

| ID | Check |
| --- | --- |
| K10 | Horizontal overflow at any rendered width (`scrollWidth > innerWidth`), with the widest offenders |
| K5 | WCAG contrast of every visible text element against its nearest opaque background, 4.5:1 for body text and 3:1 for large text; text over images or background images is skipped; up to 5 worst |
| K2 | Links, buttons, inputs, selects, textareas, and `[role=button]` smaller than 24x24 at either width; inline links inside a sentence are exempt; up to 5 |
| A11 | MARKETING only. Half or more of the first 1440x900 screen within a small RGB distance of its dominant color |

## What it cannot check

Everything else in the detector, which is most of it: whether the headline says anything, the
palette and type pairing, layout patterns, motion quality, whether the page has a bold moment, and
all four direction faults. These need eyes on the screenshot. The report names them every run.

The mechanical checks are heuristics too. A11 cannot tell an illustration holding the space from
empty space, the contrast check cannot see text placed over a sibling image it does not overlap at
its center, and a CSS rule split across selectors can hide a C9 or K1 pattern. Treat every hit as a
claim to confirm, and every unchecked ID as still open.

## Exit codes

| Code | Meaning |
| --- | --- |
| 0 | Pass: rendered, band Authored or Assisted, no blocking defect. Mechanical checks only |
| 1 | Execution failure: usage error, or the page could not be read |
| 2 | Quality failure: band Generated or Template, or a severity-5 defect |
| 3 | Incomplete: the browser did not run, so the rendered checks were not executed |

## Tests

```
npm test
```

The rendered tests skip themselves locally when Chromium cannot be launched. When `CI` is set they
run regardless and fail without a browser, so CI cannot pass with the rendered checks skipped.
`test/fixtures/intentional.html` holds deliberate choices the static checks must not flag; add a
case there for every false positive that gets fixed.
