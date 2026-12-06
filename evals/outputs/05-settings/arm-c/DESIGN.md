# Ridgeline Settings - Design Lock

Mode: PRODUCT
Dials: variance 3 / motion 2 / density 5
Family: Utilitarian / neutral + (1) the nav rail is a committed deep bottle-green field instead of a neutral sidebar, (2) notifications are a channel matrix table rather than a list of toggles.

Ridgeline is a project-management tool used by a civil-engineering firm (workspace "Northwind Civil").
The settings screen is used a few times a year by someone who did not come to look at it. Utilitarian
was chosen on purpose: legible and fast to scan beats personality. Personality is spent in two places:
the green rail, and the danger zone's consequence ledger.

## Palette
Commitment floor: option 1, a committed hue. The rail is oklch(0.31 0.10 162) across the full height of the first screen.

- oklch(0.31 0.10 162) - --color-rail - nav rail background only
- oklch(0.93 0.03 162) - --color-rail-text - text on the rail; muted variant at 0.78 L
- oklch(0.46 0.11 162) - --color-action - primary button fill, links, focus ring, checked toggles
- oklch(0.985 0.004 162) - --color-surface - page
- oklch(0.955 0.008 162) - --color-surface-raised - table headers, ledger, code blocks
- oklch(0.22 0.015 162) - --color-text - body
- oklch(0.46 0.015 162) - --color-text-muted - help text, descriptions (checked 4.5:1+ on surface)
- oklch(0.86 0.012 162) - --color-border - hairlines; control edges use oklch(0.62 0.015 162) for 3:1
- oklch(0.50 0.19 28) - --color-danger - danger zone rule, destructive button, error text
- oklch(0.97 0.02 28) - --color-danger-wash - danger zone background only
- oklch(0.52 0.12 150) - --color-success - "Enabled" status mark, always with text
Not consumer-facing, light mode only. No dark mode mechanism.

## Type
Schibsted Grotesk (grotesque sans) - all UI, 400 / 600 / 800.
JetBrains Mono - data only: IP addresses, device IDs, the workspace slug, recovery codes, counts in the ledger.
Scale: minor third 1.2 from 0.9375rem body. Steps in use: 0.8125, 0.9375, 1.125, 1.35, 1.62rem.
Typographic risk: section titles at weight 800 with -0.035em tracking against 400 body text.

## Space
base 0.25rem, steps 0.25 / 0.5 / 0.75 / 1 / 1.25 / 2 / 3rem. Section gap 2rem top and bottom (density 5-6).
Row height 2.75rem in tables. Card padding 1.25rem.

## Shape
radius 6px on controls and panels, 999px on toggles and the avatar only.

## Elevation
One shadow, for the sticky save bar: 0 -1px 0 border + 0 -8px 24px oklch(0.22 0.03 162 / 0.08).

## Motion
durations 120ms, easing ease-out. Allowed to move: background-color and border-color on hover, toggle knob transform. Nothing enters, nothing loops. Reduced-motion branch sets all to 0ms.

## Z-index
--z-raised 10 (sticky save bar), --z-overlay 100 (unused), --z-top 1000 (skip link).

## Locked
- 2:1 split per section: description column 1fr, controls 2fr - the label explains, the right side acts.
- Notifications as an event x channel matrix with real checkboxes - 8 events x 3 channels scan as a grid, toggles would be 24 rows.
- Delete workspace shows a consequence ledger with real counts before asking for the slug - you confirm what you lose, not a sentence.
- Delete button stays enabled; a mismatched slug shows a specific error and focuses the field.
- Sticky save bar appears only when the profile form is dirty.
- No em dashes in UI copy.

## Rejected
- One bordered card per section - every settings page in the category, and it buries the danger zone in the same box shape.
- Toggle-switch list for notifications - 24 rows to say a grid's worth.
- Blue accent - category default; the green comes from the firm's survey-drawing vernacular, not a preset.
- Dark mode - internal, light-office tool; one mode done properly.
- Modal for delete confirmation - inline ledger keeps the consequences on screen while you type.
