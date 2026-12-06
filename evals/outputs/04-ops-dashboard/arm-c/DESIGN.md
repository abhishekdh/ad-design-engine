# DC-04 Floor Board - Design Lock

Mode: PRODUCT
Dials: variance 3 / motion 2 / density 8
Family: Utilitarian / neutral + (1) the palette borrows from warehouse floor marking: safety-yellow
tape as the one committed hue, (2) the display numerals use an expanded grotesque width, like stencil
signage on racking, instead of the family's single quiet weight.

Chosen on purpose: a supervisor looks at this all shift, often from a few metres away. Utilitarian is
the argued position; the floor-tape yellow and the expanded numerals are where it is paid for.

## Palette
Rule: cool concrete neutrals at hue 250, one safety yellow that only ever means "pay attention here or now".
Commitment floor: option 1, a committed hue. The yellow rail across the top and the cutoff tape in the
shift chart are both in the first screen.

- oklch(0.955 0.005 250) - surface (concrete) - page background
- oklch(0.99 0.003 250) - surface-raised - table body, chart plot
- oklch(0.22 0.018 250) - text - all primary text, chart bars
- oklch(0.44 0.016 250) - text-muted - labels, secondary cells (measured about 7:1 on surface)
- oklch(0.80 0.010 250) - border - row dividers, control edges (3:1 version for inputs: oklch(0.60 0.012 250))
- oklch(0.87 0.17 95) - tape (safety yellow) - status rail, cutoff markers, "now" line, focus ring halo. Text on it is always `text`.
- status: late oklch(0.50 0.19 28), at risk oklch(0.55 0.13 70), on track oklch(0.48 0.11 155).
  Applied to the value and a shape glyph, never to a row background. Every status also carries a word.

## Type
- Archivo (variable, wdth 62-125, wght 100-900) - UI, labels, headings, KPI numerals.
  KPI numerals: wdth 125, wght 800, 4.3rem. Labels: wght 500. Body: wght 400.
- IBM Plex Mono 400/500 - order IDs, SKUs, timestamps, numeric table cells. Its job: aligning the
  table columns supervisors scan vertically (age, lines, ship-by). Nowhere else.
- Scale: minor third, 1.2. Steps in use: 0.8125, 0.875 (body), 1, 1.2, 1.44, 4.3 (KPI, deliberate jump).
- Typographic risk: the KPI numbers are expanded 800 weight at roughly 69px against 13-14px data.
  It is a large contrast on purpose: these three numbers are read from across the floor.
- Tabular figures on every number.

## Space
base 0.25rem; steps 0.25, 0.5, 0.75, 1, 1.5, 2rem. Row height 2rem. Section gap 1.5rem.

## Shape
radius 2px on controls and chips only. Panels are square, separated by fill and rules. Floor tape is
square-cornered because tape is.

## Elevation
None on panels. One shadow for the sticky table header only: 0 1px 0 oklch(0.80 0.010 250).

## Motion
durations 120ms; easing ease-out; allowed to move: hover/focus color on controls and rows. Nothing else.
No entrance animation, no loops. (Motion 2: an ops screen must be still.)

## Z-index
--z-raised 10 (sticky table header), --z-overlay 100 (unused), --z-top 1000 (skip link).

## Locked
- Three KPIs, not four - the brief names three; a fourth tile would be filler.
- KPIs sit on one ruled strip, not in cards - big numbers need no box.
- Pick rate is shown per hour across the shift with target and carrier cutoffs - "per hour" is the question.
- Table sorted oldest-first by default; Age, Lines, Ship-by sortable with aria-sort.
- Table filters: All / Late / At risk / by zone. No-results and empty are distinct states.
- States reachable via ?state=loading|error|empty for review.

## Rejected
- Dark navy console with blue accent and four bordered KPI cards with sparklines - the default ops dashboard.
- Near-black plus acid green - C4, and unreadable under warehouse sodium lighting.
- Inter alone - Y1; replaced by Archivo, whose width axis gives the signage numerals.
- Donut chart for late shipments by carrier - a ranked bar list reads faster and sorts.
- Under-target pick-rate bars use the at-risk amber, not the late red - red means only "past ship-by".
- At risk means ship-by falls before the end of this shift (22:30).
- The bold moment: the shift chart, with carrier cutoffs drawn as yellow-and-ink hazard tape across the hours.
