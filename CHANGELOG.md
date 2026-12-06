# Changelog

## 1.3.0

Released 2026-12-07.

### One rule registry

- `skills/ad-design-engine/assets/rules.json` is now the canonical list of signatures: ID, severity,
  modes, class (`defect`, `heuristic`, `direction-fault`) and how it is checked (`static`,
  `rendered`, `visual`). The CLI reads only this file; its built-in copy and the Markdown table parser
  are gone.
- `tools/check-repo.mjs` fails when any row in `anti-slop.md` disagrees with the registry on
  severity, modes, or direction-fault status.

### CLI outcomes

- Exit codes now separate four outcomes: 0 pass, 1 execution failure, 2 quality failure, 3 incomplete.
  A run where the browser did not start exits 3 instead of 0, so a static-only run never passes.
- A severity-5 defect (for example failed contrast) is a quality failure at any total.
- Hits report how many places they occur. JSON adds `outcome`, `blocker`, `notTested`, and
  `notApplicable`; `notChecked` is renamed `notTested`.
- Remote targets: fetches time out after 15 seconds, the page cannot load `file:` URLs, and the
  scroll pass is capped so infinite-scroll pages cannot hold a run open.
- New false-positive fixture with deliberate choices the static checks must not flag.
- In CI the rendered tests fail instead of skipping when no browser is available.

### Release gates and browser evidence

- Three gates run beside the score and block independently of it: `a11y` (axe-core, optional
  dependency), `keyboard` (Tab walk with focus-visibility check) and `runtime` (exceptions, failed
  requests, console errors). A gate that did not run makes the result incomplete.
- `--widths` for any set of viewports, a dark-scheme contrast pass when the page offers dark, a
  reduced-motion pass that reports animations still looping, cumulative layout shift, an animation
  inventory, and `--motion` frame capture.
- Suppressions in `.slopscore.json` require a reason; unused ones are reported. `--baseline` fails only
  on new findings. Output as `--json`, `--sarif` (2.1.0) or `--github` annotations.
- Component source: JSX, TSX, Vue, Svelte and Astro files, including utility classes, get the static
  checks.
- `ad-profile` inspects a project (stack, tokens, fonts, breakpoints, libraries) and marks each fact
  verified or inferred. `ad-tokens` checks a `design.tokens.json` against the CSS.

### Skill

- Execution modes FAST, PROFESSIONAL, STUDIO and COMPETITION with budgets; two fix rounds at most.
- Phase 0 inspects the project and follows a fixed preservation order: reuse, extend, compose, create.
- 14 context profiles in `assets/profiles.json` (schema in `assets/knowledge.schema.json`), each with
  applicability, exclusions, confidence and verification; the agent abstains when none fits.
- COMPETITION mode: three concept boards that must differ in structure, a difference test, judging.
- `references/excellence.md`: a positive design score from eight weighted criteria, kept separate
  from the slop score, plus release gates.
- `agents/design-critic.md`: an independent critic that receives only the evidence.
- `references/motion.md`: choosing the motion technology, a motion specification, and how motion is
  verified from frames rather than stills.
- Optional `design.tokens.json` beside `DESIGN.md`, scoped locks for monorepos, project-scoped design
  memory.
- Autonomous runs record Gate 1 as delegated instead of waiting, only when the user delegated.

### Claude Code plugin

- Commands `/ad-design-engine:verify`, `:score`, `:critique`, `:concepts`, `:profile`, `:tokens`,
  `:doctor`.
- An advisory PostToolUse hook runs the static checks after edits to UI files in projects with a
  `DESIGN.md`, reports each finding once, and blocks only with `AD_DESIGN_STRICT=1`.

### Documentation and evidence

- `docs/ARCHITECTURE.md`, `docs/CAPABILITY-MATRIX.md`, `docs/BENCHMARK-PROTOCOL.md`,
  `docs/BENCHMARK-RESULTS.md`, `docs/ROADMAP.md`, `docs/MIGRATION.md`, `THIRD-PARTY-NOTICES.md`.
- Benchmark pilot: three held-out briefs, three anonymized arms, raw outputs in `evals/outputs/`.

### Fixes

- `SKILL.md` frontmatter follows the Agent Skills specification: `version` moved under `metadata`.
- Phase 4 asked for a 1280 screenshot while the first-screen check, the report and the CLI use
  1440x900. Now 1440x900 everywhere.
- `evals/score-all.mjs` wrote over `results.md`, which holds hand-written judgments. It now writes
  `results-mechanical.md`.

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
