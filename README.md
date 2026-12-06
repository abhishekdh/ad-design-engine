<div align="center">

# ad-design-engine

### A design skill for AI coding agents. Interfaces that read as **authored**, not generated.

A single skill that gives an AI coding agent a design process, not a pile of design opinions.
Direction before code. A gate before the build. A score before it ships.

<br>

![version](https://img.shields.io/badge/version-1.3.0-000000?style=for-the-badge)
![license](https://img.shields.io/badge/license-MIT-000000?style=for-the-badge)
![modes](https://img.shields.io/badge/modes-marketing_·_product-000000?style=for-the-badge)
![baseline](https://img.shields.io/badge/CSS-2026_baseline-000000?style=for-the-badge)
![a11y](https://img.shields.io/badge/WCAG-2.2_AA-000000?style=for-the-badge)
![signatures](https://img.shields.io/badge/signatures-84-000000?style=for-the-badge)
![faults](https://img.shields.io/badge/direction_faults-4-000000?style=for-the-badge)

**Install in Claude Code:**

```
/plugin marketplace add abhishekdh/ad-design-engine
/plugin install ad-design-engine@ad-design-engine
```

Codex, Cursor, Copilot and other agents: see [docs/INSTALL.md](docs/INSTALL.md).

</div>

### Same brief, before and after the detector learned to look

| Scored 5, "ship it" by the old version | Rebuilt under 1.2 |
| --- | --- |
| A headline and a form on a near-white page. Every choice defensible, the whole a wireframe. | The subject's own material as the page: a street section where the fiber runs into the building, drawn on load and again, step by step, on scroll. |

The left page is why version 1.2 exists. The skill now describes its own first screen the way a
stranger would, and a wireframe fails that test no matter how low it scores.

### What makes it different

Most design skills are catalogues: palettes, font pairs, component lists. This one is a **gate**.
It refuses to write code before a direction is approved, locks that direction in a `DESIGN.md`, and
will not call a build finished until it has rendered it, scored it, and described what a visitor
actually sees. Use it alone or on top of a catalogue skill: the catalogue suggests, this decides
whether the result ships.

**ad-design-engine** is a self-contained skill for AI coding agents that turns UI work into a
process with checkpoints: classify the mode, commit to a design direction, then build against a
locked spec and score the result. It covers OKLCH-first design tokens, the current CSS platform
baseline (container queries, `@scope`, anchor positioning, scroll-driven animation, view
transitions), WCAG 2.2 AA as hard numbers rather than intentions, and a scored detector for the
eighty-odd signatures that make generated design recognizable. Two modes, expressive marketing
pages and dense product UI, because a landing page and a data table are not the same problem.

<br>

```
                      ╔══════════════════════════════════════════════╗
                      ║   the problem this exists to solve            ║
                      ╚══════════════════════════════════════════════╝

    a design rule that is never checked          →   a design rule that does not exist
    "good taste" as 700 lines of prose           →   nothing fires, nothing changes
    a beautiful landing page + an unusable table →   half the work, twice the confidence
```

Generated UI is rarely *bad*. It is **recognizable** - a set of defaults that co-occur so often they
have become a machine signature. The violet-to-pink gradient. Three equal cards. Uniform
fade-and-slide-up on every section. The em dash in every sentence. `outline: none` on focus.

This skill exists to make that signature detectable, scoreable, and expensive to ship.

---

## The pipeline

Five phases. Three gates. The gates are the entire point - a rule nobody stops at is decoration.

```
   ┌─────────────┐
   │  0  BRIEF   │   classify. echo the reading back in one line. at most one question.
   └──────┬──────┘
          │
   ┌──────▼──────┐
   │  1  DIRECT  │   set three dials. choose palette, type, layout, one bold moment.
   └──────┬──────┘   self-score. revise. present.
          │
   ══════════════════════════════════ GATE 1 ══════ ⛔ HARD STOP ═════════════════
          │                                   no code until the direction is approved
   ┌──────▼──────┐
   │  2  LOCK    │   write DESIGN.md. every value that will be reused, once.
   └──────┬──────┘
          │
   ══════════════════════════════════ GATE 2 ══════ self-check ═══════════════════
          │                                   is anything still undecided?
   ┌──────▼──────┐
   │  3  BUILD   │   tokens first. states complete. nothing invented off-plan.
   └──────┬──────┘
          │
   ┌──────▼──────┐
   │ 4 PRE-FLIGHT│   score the build. run the a11y checklist. report both.
   └──────┬──────┘
          │
   ══════════════════════════════════ GATE 3 ══════ self-check ═══════════════════
                                              does the build match what was promised?
```

**Gate 1 is a stop.** Not a checkpoint, not a summary, not a "here's the direction, now let me
build it". Direction is cheap to change and builds are not, which is the whole economic argument for
having a gate at all.

There is exactly one documented way past it without approval: **TOUCH-UP mode**, for single-component
edits, which reads the existing `DESIGN.md` as its lock, enters at phase 3, and still exits through
phase 4.

---

## Two modes, because one set of rules cannot serve both

|  | **MARKETING** | **PRODUCT** |
| --- | --- | --- |
| What it is | landing, campaign, portfolio, docs home | dashboard, table, form, settings, editor |
| The job | be remembered | be forgettable while in use |
| `DESIGN_VARIANCE` | **8** | **4** |
| `MOTION_INTENSITY` | **6** | **3** |
| `VISUAL_DENSITY` | **4** | **6** |
| Bold moment | required, exactly one | not applicable |
| Three equal cards | severity 4 hit | legitimate |
| Perpetual motion | max one element | banned |
| Personality lives in | the whole page | empty states and microcopy |

Most published design guidance is written for marketing pages and quietly assumes it. Applied to a
dashboard it produces something expressive and unusable. Applied in reverse, it produces a landing
page nobody remembers. The mode router picks first; ambiguity resolves to PRODUCT.

---

## The detector

Every phase ends in a number, not an adjective. 84 signatures, each with a severity of 1-5 and a
mode it applies in.

```
Slop score: 48 / 100  →  Generated                   Slop score: 11 / 100  →  Authored

  C1  5  violet→pink gradient, 135deg, hero            C7  2  brand chroma 0.22 on the hero
  T1  5  em dashes in 6 of 9 headings                  L9  2  padding: 13px on .card-header
  Y5  5  font-size: 5vw  (fails 200% zoom)             M9  2  ease-in-out on panel entrance
  K1  5  outline: none, no replacement                 K7  2  two icon stroke widths
  M2  5  no reduced-motion branch at intensity 6       T4  4  "seamless" in the sub-headline
  L1  4  three equal cards as the main pattern
  M1  4  fade-and-slide-up on every section          Memorable in 10s: the ledger strip in the hero.
  L3  4  4 consecutive image/text alternations       Removed: trust strip, 1 secondary CTA,
  T5  5  headline works for any competitor                    eyebrows in 3 of 7 sections.
```

Bands: **0-20** Authored · **21-40** Assisted · **41-65** Generated · **66+** Template.

A score is a claim you have to defend. Every hit names a location, because a hit without a location
cannot be fixed or verified as fixed.

### A low score is not a finished design

The detector measures the absence of known defaults, and absence is necessary rather than sufficient.
A blank page scores zero. So four of the signatures are **direction faults** that return the work to
phase 1 no matter how low the total is: a page that is about its own construction, a deliverable still
carrying placeholders, a build whose realized dials drifted 2 or more from the ones it declared, and a
bold moment that is not visible in the first screen.

Phase 4 also runs five unscored pass/fail checks before the scored pass: measure the realized dials
against the declared ones, confirm a visitor can still do the job named in phase 0, name three elements
a direct competitor's page could not contain, delete the meta and see what is left, and describe the
first 1440x900 screenshot in one sentence the way a stranger would. Scoring happens with the
screenshots open, not the source. Each one has failed
a build that scored in single digits.

A whole section of the detector exists for the opposite of slop. Strip out every listed default and
what is left is grayscale type on white with hairline rules, monospace labels, and no material
anywhere, which scores near zero and is now its own recognizable house style. Restraint counts as a
decision when the brief asks for it and something else on the page carries the weight.

---

## Install

Claude Code, as a plugin:

```
/plugin marketplace add abhishekdh/ad-design-engine
/plugin install ad-design-engine@ad-design-engine
```

Any agent, from a clone:

```bash
git clone https://github.com/abhishekdh/ad-design-engine.git
ln -s "$PWD/ad-design-engine/skills/ad-design-engine" ~/.claude/skills/ad-design-engine
```

Swap `~/.claude/skills` for `~/.codex/skills`, `~/.cursor/skills`, `~/.copilot/skills` or
`~/.agents/skills`. The skill is plain Markdown; full notes in [docs/INSTALL.md](docs/INSTALL.md).

## Use

It triggers on its own for design work. Or name it:

```
build a landing page for a freight-audit tool
redesign this settings screen
this dashboard looks templated - audit it
```

Expect a one-line reading of the brief, then a direction, then a **stop**.

---

## The scorer, outside the agent

The mechanical half of the detector runs as a CLI against any HTML file or URL:

```bash
cd tools/slop-score && npm install
npx slop-score path/to/index.html --shots ./shots
```

```
Slop score: 12 / 100  (Authored)  [mechanical checks only]
Rendered: yes, 1440 and 320; dark scheme checked
Hits:
  K5   5  thead > tr > th:nth-of-type(3)  contrast 4.25:1 at 16px, needs 4.5:1
  K2   4  header.site-header > a.wordmark  target 87x21 at 1440, under 24x24
  A11  3  first screen 1440x900  92% of pixels match the background
Gates (independent of the score):
  a11y: fail (axe-core 4.14.1)
    color-contrast [serious]  th[scope="col"]:nth-child(3)  Elements must meet minimum color contrast ratio thresholds
  keyboard: pass, 16/16 reached by Tab
  runtime: pass
Outcome: quality failure; a severity-5 defect blocks at any score; failed gates: a11y
```

It checks the signatures a machine can check, in HTML, CSS and component source (JSX, TSX, Vue,
Svelte, Astro, utility classes): dashes, focus removal, fluid type without `rem`, `transition: all`,
`scale(0)` entrances, contrast in light and dark, target sizes, overflow at every width, an empty
first screen. Beside the score it runs three release gates: axe-core accessibility rules, a keyboard
walk that checks every focus stop is visible, and a runtime gate for exceptions and failed requests.
With `--motion` it saves frames of every animation, because a screenshot cannot show motion. It
lists every signature it cannot check, because those need eyes on the screenshot. Exit codes keep
the outcomes apart for CI: 0 pass, 1 execution failure, 2 quality failure (including any severity-5
defect at any score), 3 incomplete because the browser did not run. It writes text, JSON, SARIF
for code scanning, or GitHub annotations; takes suppressions only with a written reason and reports
the ones that no longer match; and with `--baseline` fails only on new findings. Details in
[tools/slop-score/README.md](tools/slop-score/README.md).

Two smaller tools sit beside it. `ad-profile` inspects a project before any design work and reports
its stack, tokens, fonts, breakpoints and libraries, each marked as read from a file or inferred.
`ad-tokens` compares a `design.tokens.json` (design-token interchange format) with the CSS and
reports missing, mismatched and bypassed tokens.

Note what the example shows: 12 is "Authored", and that page was a wireframe. The number is a floor.
The skill's first-screen check is what caught it.

---

## Evidence

A first blind pilot: three held-out briefs, three arms (no design skill, another published design
skill, this one), the same model, two judges who did not build anything and saw only screenshots
under shuffled labels. Full method in [BENCHMARK-PROTOCOL](docs/BENCHMARK-PROTOCOL.md), every number
and its caveats in [BENCHMARK-RESULTS](docs/BENCHMARK-RESULTS.md), raw pages and judgments in
[evals/](evals/README.md).

| | No skill | Other skill | ad-design-engine |
| --- | ---: | ---: | ---: |
| Pairs won, judge without rubric | 3 of 6 | 2 of 6 | 4 of 6 |
| Pairs won, judge with `excellence.md` | 1 of 6 | 2 of 6 | 6 of 6 |
| Release gates failed | 1 of 3 builds | 1 of 3 builds | 0 of 3 |
| Mean tokens per build | 204k | 212k | 259k |
| Mean wall time | 110 s | 163 s | 462 s |

Both judges preferred this skill on the two product briefs. On the marketing brief the judge without
a rubric preferred the other two: the skill steered away from the familiar warm bakery look, and the
judge read the result as less like a bakery. That trade-off is the next thing to work on. Nine builds
are a pilot, not proof.

---

## In Claude Code

Natural language is the main interface; the skill triggers on design work. The plugin adds
namespaced commands for the parts that run tools:

| Command | Does |
| --- | --- |
| `/ad-design-engine:verify <page>` | Full phase 4: render, gates, slop score, excellence score, five checks |
| `/ad-design-engine:score <page>` | The CLI only |
| `/ad-design-engine:critique <page>` | Independent review by the `design-critic` agent, which sees only the evidence |
| `/ad-design-engine:concepts <brief>` | Three genuinely different concept boards, then a stop |
| `/ad-design-engine:profile [dir]` | Project inspection before design work |
| `/ad-design-engine:tokens <tokens> <page>` | Token drift |
| `/ad-design-engine:doctor` | Install check |

An advisory hook runs the static checks after each edit to a UI file, in projects that have a
`DESIGN.md`. It reports each finding once and never blocks unless `AD_DESIGN_STRICT=1`.

---

## What is inside

`skills/ad-design-engine/SKILL.md` (~430 lines) carries the procedure. Everything else loads only when the phase needs it -
progressive disclosure, so a simple task costs a fraction of the full corpus.

| File | Phase | What it decides |
| --- | --- | --- |
| `skills/ad-design-engine/references/color.md` | 1, 2 | OKLCH authoring · three token layers · state derivation via `color-mix` · `light-dark()` · **banned palette clusters, by hex** |
| `skills/ad-design-engine/references/type.md` | 1, 2 | 9 classifications, not named faces · structural pairing · ratio scales via `pow()` · **the fluid-type accessibility trap** |
| `skills/ad-design-engine/references/layout.md` | 1, 3 | spacing as meaning · container queries · `subgrid` · hero hard limits · section variety budget |
| `skills/ad-design-engine/references/motion.md` | 1, 3 | motion must be motivated · durations · scroll-driven animation · view transitions · `@starting-style` |
| `skills/ad-design-engine/references/platform.md` | 3 | `@layer` · `@scope` · `:has()` · popover · **anchor positioning** · CSS-first framework theming · perf floor |
| `skills/ad-design-engine/references/a11y.md` | 1, 4 | WCAG 2.2 AA numbers · 24×24 targets · focus at 2px/3:1 · 200% resize · the 17-line pass/fail checklist |
| `skills/ad-design-engine/references/anti-slop.md` | 1, 4 | 84 scored signatures · four bands · four direction faults · the four questions |
| `skills/ad-design-engine/references/product-mode.md` | 1, 3 | density→pixels table · tables · forms · required state set · state-management ladder |
| `skills/ad-design-engine/references/marketing-mode.md` | 1, 3 | 7 hero paradigms · variety budget · imagery priority · copy discipline |
| `skills/ad-design-engine/references/context.md` | 0 | project inspection · reuse, extend, compose, create · context profiles with abstention · design memory |
| `skills/ad-design-engine/references/concepts.md` | 0, 1 | execution modes FAST, PROFESSIONAL, STUDIO, COMPETITION · concept boards that differ in structure · judging |
| `skills/ad-design-engine/references/excellence.md` | 4 | eight weighted quality criteria scored from screenshots · release gates |
| `skills/ad-design-engine/assets/rules.json` | 4 | the canonical signature registry the CLI and docs are checked against |
| `skills/ad-design-engine/assets/profiles.json` | 0 | 14 context profiles: marketing, SaaS, dashboards, data, editorial, commerce, mobile, luxury, dev tools, hybrid, decks, diagrams, charts, design-system docs |
| `skills/ad-design-engine/references/aesthetics.md` | 1 | 8 aesthetic families defined by **mechanics**, so a look can be rebuilt rather than copied |

---

## A few of the rules

Not the interesting-sounding ones. The ones that fire.

> **Fluid type must contain a `rem`.** `font-size: 5vw` and `clamp(2rem, 5vw, 4rem)` both fail the
> 200%-resize criterion, because the viewport does not change when someone zooms text. The middle term
> of `clamp()` needs a `rem` or `em` component or zoom has nothing to act on. This is the most common
> accessibility bug in otherwise careful modern CSS.

> **Zero em dashes in user-visible copy.** Severity 5. The single most reliable text-level tell in
> current generated writing.

> **Numbered markers (01 / 02 / 03) only on actual sequences.** Three parallel features are not a
> sequence, and numbering them tells the reader something false.

> **If a divider line seems necessary, the spacing is usually wrong.** A divider is a symptom of
> insufficient spacing contrast.

> **`padding: 13px` means no system is in force.** Someone nudged a value until it looked right
> instead of fixing why it looked wrong.

> **Motion claimed is motion shown.** A described interaction that was not built is the most expensive
> kind of gap, because a visitor finds it instead of a review.

> **Tint shadows toward the background hue.** A shadow is occluded light, so a neutral gray shadow on
> a warm surface reads as dirt.

---

## What it does not do

Stated plainly, because a tool that overstates its scope gets trusted in the wrong places.

- **The CLI checks a subset.** About a quarter of the signatures are mechanical and live in
  `tools/slop-score`. The rest, including all four direction faults, need an agent or a person looking
  at the rendered page. The CLI says which ones it skipped every time it runs.
- **Automated accessibility is not conformance.** axe-core covers a subset of WCAG; the checklist in
  `a11y.md` and a person looking at the page cover the rest.
- **Chromium only.** Firefox and WebKit, visual regression and native mobile verification are not
  built yet. A phone-width viewport is not a native app.
- **No design-file integration.** No importing from or exporting to design tools.
- **No token generator.** `DESIGN.md` is Markdown for humans and agents; the optional
  `design.tokens.json` is written by the agent and checked by `ad-tokens`, not generated for you.
- **No framework adapters.** The platform guidance is standard CSS plus one framework-generation note.
  It does not generate components for a specific stack.
- **It sees through screenshots only.** Phase 4 renders the build at 1440 and 320 and scores from the
  images, but judgement still comes from an agent reading a screenshot. It narrows the space of bad
  output; it does not replace a person looking at the result.

---

## Why it is built this way

Three defects in existing design guidance drove the architecture:

1. **The generation gap.** Taste guidance ages badly. Rules written against a two-year-old CSS
   baseline recommend workarounds for problems the platform has since solved natively.
2. **The enforcement gap.** Long prose documents that declare every rule "contextual" produce nothing.
   Every rule here is a number, a binary, or a severity.
3. **The coverage split.** Guidance written for expressive marketing work either refuses product UI or
   ruins it. Hence two modes with different dial baselines and a mode-aware detector.

---

<div align="center">

**MIT** · see [`LICENSE`](LICENSE) · [CHANGELOG](CHANGELOG.md) · [CONTRIBUTING](CONTRIBUTING.md)

*A design is finished when taking anything else away would break it.*

</div>
