# Changelog

## 1.2.0

### The detector now scores what is visible

- New pass/fail check in phase 4: describe the first 1440x900 screenshot in one sentence, the way a
  stranger would. "A headline and a form on a plain background" is a direction fault and returns the
  work to phase 1.
- The detector is scored with the screenshots open. The `A` block can only be scored from the image.
- New signatures:
  - `A10` (severity 4, direction fault): the bold moment is not visible in the first screen.
  - `A11` (severity 3): half or more of the first screen is empty, with no argued reason.
  - `A12` (severity 4): every section is a heading over text or a list.
- The color commitment floor has to be met in the first screen. A committed hue that appears only at
  the bottom of the page no longer counts.
- A typographic-statement hero has to fill the screen. The phase 1 plan sketches the first screen and
  marks where the bold moment sits.

### Motion

- Easing set rebuilt by job: a strong ease-out for entrances and press, an in-out curve for on-screen
  moves, plain `ease` for color, linear for anything scroll-scrubbed. Exit timing per mode.
- Durations for press and inline feedback; feedback starts within 200ms; duration scales with distance.
- New sections:
  - press, hover, and focus
  - form feedback: error fade, decaying single shake, no overshoot on errors
  - choreography: roles, one entrance per container, shrinking staggers, overlapping hand-offs
  - line-then-nodes sequencing, and scrubbed versus triggered motion
  - entrance rules
- Reduced motion handled in three tiers (remove, soften, keep) instead of one switch.
- New signatures `M10` to `M17`:
  - entrance from `scale(0)`
  - `transition: all`
  - stagger in equal steps
  - one element both scrubbed and triggered
  - hover motion with no hover gate
  - a node that appears before its line
  - ease-in on an entrance
  - an error shake that repeats or ignores reduced motion
- Fixed the reference's own examples that used `transition: all`.

### Platform, type, color, layout

- Scroll timelines are gated with `@supports`, and the unsupported state is the finished state.
  Named view timelines time a multi-part sequence against one parent.
- New forms section:
  - `:user-invalid`
  - a styled file-picker button
  - keeping the browser's validation bubble from covering custom errors
- New progressive-enhancement section:
  - customizable `<select>`
  - `text-box` trimming for display type
  - `corner-shape`
  - scroll-state container queries
  - view transition types
  - `<dialog closedby>`
  - `reading-flow`
- Specificity trap: a media-query override placed above its base rule silently loses.
- Width set with `font-stretch`, and a metric-matched fallback face with `size-adjust` to stop the
  reflow when a web font arrives.
- Two color pitfalls:
  - `contrast-color()` is not a contrast check;
  - a lightened dark-mode brand fails under white text, so split brand and action tokens.
- Palette export in the 2025.10 design-token interchange format, with OKLCH components and the
  "where it may appear" rule carried in `$description`.
- Texture goes in the background. A fixed blend-mode overlay repaints on every scroll frame. The top
  z-index layer is now `--z-top`.
- The three things that break at 320px, and how to measure overflow instead of eyeballing it.
- Copy rules:
  - every sentence has a subject that acts
  - no one-line closers or staged openers
  - each claim names its proof
  - missing facts stay visible placeholders

### Counts

84 signatures, four direction faults (`A5`, `A6`, `A7`, `A10`), five unscored phase 4 checks.

## 1.1.0

Austerity detection, dial verification, and a render gate.

## 1.0.0

First release.
