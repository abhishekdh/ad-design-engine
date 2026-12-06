# slop-score

A command-line check for the mechanically detectable signatures in the ad-design-engine anti-slop
detector (`skills/ad-design-engine/references/anti-slop.md`). It reads the page source, renders it in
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
runs the static checks only and prints `Rendered: no`, which makes the band provisional.

## Usage

```
slop-score <file.html | URL> [--mode marketing|product] [--json] [--shots <dir>]
```

- `--mode` filters signatures by the Modes column. Default `marketing`.
- `--json` prints `{score, band, mode, hits, notChecked, rendered, ...}`.
- `--shots <dir>` saves `first-screen-1440.png` and `full-320.png`. Look at them: they are what the
  unchecked signatures have to be scored from.

Example output:

```
Slop score: 12 / 100  (Authored)  [mechanical checks only]
Rendered: yes, 1440 and 320
Hits:
  K5   5  thead > tr > th:nth-of-type(3)  contrast 4.25:1 at 16px, needs 4.5:1
  K2   4  header.site-header > a.wordmark  target 77x21 at 1440, under 24x24
Not checked by this tool (need eyes on the screenshot): T2, T3, T5, ...
Direction faults A5, A6, A7, A10 are not checked here; any one of them overrides the band.
```

## Scoring

Severities and modes are read from `anti-slop.md` at run time, with a built-in copy as fallback.
Each signature ID counts once, however many places it appears. Bands: 0-20 Authored, 21-40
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

Rendered, in Chromium at 1440x900 and 320x700 with a light color scheme. The page is scrolled once
so reveal-on-scroll content appears, and finite animations are fast-forwarded.

| ID | Check |
| --- | --- |
| K10 | Horizontal overflow at 320 (`scrollWidth > innerWidth`), with the widest offenders |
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
| 0 | Band is Authored or Assisted |
| 1 | Usage error, or the page could not be read |
| 2 | Band is Generated or Template |

## Tests

```
npm test
```

The rendered tests skip themselves when Chromium cannot be launched.
