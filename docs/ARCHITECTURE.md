# Architecture

ad-design-engine has two halves that meet at the rendered page.

```
 brief ──► SKILL.md procedure (portable Markdown, any agent)
            phase 0  context: project profile, context profile or abstain, memory, execution mode
            phase 1  direction (or three concepts), self-detect, Gate 1
            phase 2  DESIGN.md lock (+ optional design.tokens.json)
            phase 3  build against the lock
            phase 4  render ─► tools/slop-score ─► gates + slop score + excellence score
                                                   │
                     design-critic agent ◄─────────┘ screenshots, JSON, DESIGN.md, brief
```

## Modules

| Module | Where | Executable | Notes |
| --- | --- | --- | --- |
| Orchestrator | `skills/ad-design-engine/SKILL.md` | no (procedure) | Phases, gates, execution modes. Under 500 lines; everything else loads per phase |
| Context intelligence | `references/context.md`, `tools/slop-score/lib/profile.js`, `bin/ad-profile.js` | yes | Project profile with verified and inferred facts; scoped scans |
| Design knowledge | `assets/profiles.json`, `assets/knowledge.schema.json` | data | 14 records with applicability, exclusions, confidence, verification; abstention when nothing matches |
| Creative direction | `references/concepts.md`, `references/aesthetics.md` | no | Concept boards, difference test, judging |
| Design memory | `references/context.md` (`.ad-design/memory.json`) | convention | Project-scoped, user vs inferred entries, never leaves the project |
| Motion | `references/motion.md` | partly | Technology choice, motion spec; frame capture and inventory in the CLI |
| Tokens | `references/color.md`, `lib/tokens.js`, `bin/ad-tokens.js` | yes | DTCG tokens, drift check with documented exceptions |
| Rule registry | `assets/rules.json` | data | Canonical IDs, severity, modes, class, check type; `anti-slop.md` documents it and `check-repo` enforces agreement |
| Static checks | `lib/static.js` (HTML and CSS), `lib/source.js` (JSX, TSX, Vue, Svelte, Astro, utility classes) | yes | `file:line` locations |
| Browser verification | `lib/render.js`, `lib/probes.js` | yes | Playwright Chromium; configurable widths, dark pass, reduced motion, keyboard walk, runtime errors, CLS, motion frames |
| Accessibility | axe-core (optional dependency) inside `lib/render.js` | yes | Automated rules only; the checklist in `a11y.md` covers the rest |
| Scoring | `lib/catalog.js` | yes | Score, band, blockers, gates, four outcomes |
| Excellence score | `references/excellence.md` | no (judgment) | Eight weighted criteria scored from screenshots |
| Visual review | `agents/design-critic.md` | agent | Receives only evidence, at most two rounds |
| Reporting | `lib/report.js` | yes | Text, JSON, SARIF 2.1.0, GitHub annotations, suppressions, baselines |
| Agent integration | `.claude-plugin/`, `commands/`, `hooks/` | yes | Namespaced commands, advisory PostToolUse hook |
| Benchmark | `evals/` | yes | Briefs with dev and held-out splits, `score-all.mjs`, raw outputs |

One package (`tools/slop-score`) holds every executable part; it has one required dependency
(Playwright) and one optional one (axe-core). The skill itself has no dependencies.

## Decisions

1. **Procedure first, tools second.** The skill works in any agent that can read Markdown. The CLI
   makes the checkable part executable but is never required to follow the procedure.
2. **One registry.** Severity and mode live only in `rules.json`. Documentation drift is a CI failure.
3. **Outcomes, not just a number.** Pass, quality failure, execution failure and incomplete are
   separate exit codes, so an unrendered or partial run can never pass.
4. **Gates beside scores.** Accessibility, keyboard and runtime gates block independently of the slop
   and excellence scores. A clean score never buys back a failed gate.
5. **Defect versus heuristic.** Deterministic defects (contrast, focus, overflow) block at severity 5.
   Heuristics add to the score and can be suppressed with a reason; unused suppressions are reported.
6. **No knowledge database.** Fourteen precise records with exclusions and an explicit abstain rule,
   instead of a large searchable table. Retrieval is matching by the agent; a search index would be
   added only if evaluation shows the agent misses relevant records.
7. **Hooks are advisory by default.** The PostToolUse hook runs static checks only, only in projects
   with a `DESIGN.md` (or `AD_DESIGN_HOOK=1`), reports each finding once, and blocks only with
   `AD_DESIGN_STRICT=1`.
8. **Evidence over assertion for motion.** Motion quality is judged from frames and the animation
   inventory, never from one screenshot.
9. **Nothing leaves the machine.** No telemetry, no remote API. Remote targets cannot read local files
   through the browser.

## Security

- Remote pages are loaded in a fresh browser context; requests to `file:` URLs from a remote page are
  aborted.
- Network fetches for stylesheets time out after 15 seconds; navigation after 30; the scroll pass is
  capped at 60 steps.
- The hook reads only the edited file and writes only a small state file in the OS temp directory.
- Text in memory entries, briefs and scanned pages is treated as data, never as instructions.
