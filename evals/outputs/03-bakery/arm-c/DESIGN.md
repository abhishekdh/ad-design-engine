# Marsh Lane Bakehouse - Design Lock

Mode: MARKETING
Dials: variance 7 / motion 5 / density 5
Family: Swiss / systematic + (1) the grid carries the subject's own artifact, the 34-hour bake
schedule, instead of ornament; (2) palette moved off near-black and white to a committed baker's-blue
field with a wheat accent, chroma 0.13, because the identity has to live in colour on a page with no
photography.

Reading this as: a landing page for people who live within walking distance of one small bakery,
whose job is to pre-order this weekend's bread before Thursday 20:00 cutoff, in a plain, local,
early-morning language, mode MARKETING.

Dials moved off the 8/6/4 baseline: variance 7 because the order list must stay predictable to scan;
density 5 because the page carries a real menu with prices and stock, not one idea per screen.

## Palette
Rule: one cool working hue (baker's blue, the colour of enamel bread tins and striped aprons) carries
the identity; wheat is the only warm value and appears only on the blue field.

Floor met: option 1, committed hue. The blue field fills the first screen.

- `oklch(0.975 0.008 250)` light / `oklch(0.19 0.03 256)` dark - `--color-surface` - page
- `oklch(0.995 0.004 250)` light / `oklch(0.24 0.035 256)` dark - `--color-surface-raised` - order slip, FAQ open state
- `oklch(0.25 0.05 258)` light / `oklch(0.95 0.01 250)` dark - `--color-text` - all body text
- `oklch(0.46 0.04 258)` light / `oklch(0.78 0.03 250)` dark - `--color-text-muted` - weights, notes (checked 4.5:1+ both modes)
- `oklch(0.37 0.13 258)` both modes - `--color-field` - hero, pickup band, primary action fill; white or wheat text only
- `oklch(0.86 0.12 88)` both modes - `--color-wheat` - display type and loaf drawings on the field, stock counts on the field. Never on the light surface as text.
- `oklch(0.52 0.17 28)` / dark `oklch(0.72 0.14 28)` - `--color-danger` - "Sold out" and field errors only, always with words
- border: `--color-text` at 14% alpha (decorative); control borders `--color-text-muted` (3:1+)
- focus: `--color-text` on surface, `--color-wheat` on field, 2px + 2px offset

Mechanism: `light-dark()` with `color-scheme: light dark`. One mechanism.

## Type
Bricolage Grotesque (grotesque sans, variable opsz 12-96, wdth 75-100, wght 200-800). One face.
- Display: wght 800, wdth 75 (condensed), tracking -0.04em, line-height 0.92
- Body: wght 400, wdth 100, 1rem, line-height 1.55, measure 62ch
- Light counterweight: wght 300 for support copy and prices next to 800 display
- Figures: `tabular-nums` on prices, quantities, totals, counts
Scale: perfect fourth, 1.333. Steps in use: -1, 0, 1, 2, 3, 5 (hero only, fluid with rem term).
Typographic risk: the hero headline is set condensed 800 at up to 8.5rem with -0.04em tracking, against
300-weight support copy. A 300 against 800 contrast, and a size that is uncomfortable on purpose.

## Space
base 0.25rem; steps 1,2,3,4,6,8,12,16,24 (0.25 to 6rem). Section padding 4-6rem.

## Shape
One rule: 0.375rem radius on controls and the order slip; loaf drawings and the schedule line are
unradiused. Pills nowhere.

## Elevation
One shadow, tinted to the blue hue: `0 1px 0 oklch(0.25 0.05 258 / 0.08), 0 12px 32px -12px oklch(0.30 0.08 258 / 0.25)`.
Used on the order slip only.

## Motion
durations 160ms (hover, press, focus), 240ms (stepper count, total), 900ms (schedule line, once)
easing `cubic-bezier(0.23, 1, 0.32, 1)` (ease-out) for all entrances and feedback
Allowed to move:
- the bake-schedule line draws left to right on load (transform scaleX), stops appear after the line reaches them
- stepper count and order total pulse once on change (transform)
- button and link hover/press (colour, translateY 1px)
Nothing loops. Reduced motion: line is drawn, stops visible, no pulses.

## Layout
```
[ bar: Marsh Lane Bakehouse ............ Orders close Thu 20:00 | Order ]
+================================ blue field, full bleed ==============+
| ORDER BY THURSDAY.                         (big sourdough boule,     |
| BREAD ON SATURDAY.                          scored, wheat line art,  |
| support 300-weight          [Order]         breaks the field edge)   |
|                                                                       |
| Thu 20:00 ---- Fri 07:00 ---- Fri 15:00 ---- overnight ---- Sat 04:00 -- Sat 08:00 |
| orders close   we mix         we shape       cold proof     oven      shop opens   |
+=======================================================================+
| This weekend's bread (list 2fr)          | Your order slip (1fr, sticky)|
|  [loaf svg] Country sourdough £6.50 [-0+]|  pickup Sat/Sun              |
|  [loaf svg] Seeded rye tin ...           |  name, phone                 |
|  ...                                     |  total, [Hold my order]      |
+-------------------------------------------+-----------------------------+
| pickup band (blue, full bleed): SAT 08-12  SUN 08-11   address          |
| FAQ: narrow column, details/summary                                     |
| footer                                                                  |
```
Alignment: left-anchored to a 12-column grid; hero headline 7 / boule 5 running to the field edge; order 8/4 (2:1); pickup band 3/6/3.

## The one bold moment
The bake schedule drawn across the bottom of the hero field: one wheat line from "orders close" to
"shop opens", with the boule drawing sitting at its end. It is the reason pre-ordering exists, and it is
in the first screen.

## Locked
- Baker's blue field, not cream - the cream/serif/terracotta cluster is the bakery default (C3)
- One face, Bricolage Grotesque - grotesque with a hand-cut feel suits shop signage, no serif default
- Inline SVG line drawings of each loaf in one 2px stroke style - the only imagery; no stock photos
- Order form is native HTML, JS only for quantities, total, validation and a held-order confirmation
- Pay at pickup, no payment fields - a neighbourhood bakery takes cash or card at the counter
- z layers: `--z-raised: 10` (sticky bar), `--z-top: 1000` (skip link)

## Rejected
- Warm cream page, display serif, terracotta accent - the generated-bakery template, severity 5
- Chalkboard green with a script face - the other bakery cliché, and script fails at small sizes
- Stock photography of bread - says the same thing on a thousand pages
- Three equal "why pre-order" cards - the schedule line already makes the argument
- Monospace for the schedule times - the times are not compared in columns; tabular sans figures do it
