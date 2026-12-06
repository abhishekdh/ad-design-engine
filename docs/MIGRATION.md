# Migrating to 1.3.0

## Skill

- Nothing in the procedure was removed. Phase 0 gains the execution mode, project inspection and an
  optional context profile; phase 4 gains the release gates, the excellence score and the critic.
- The default stays interactive: Gate 1 is a stop unless the user delegates design decisions, in
  which case it is recorded as `Gate 1: delegated`.
- `SKILL.md` frontmatter moved `version` under `metadata`, as the Agent Skills specification requires.
  Tools that read `version:` at the top level should read `metadata.version`.

## slop-score CLI

| Before | Now |
| --- | --- |
| Exit 0 for Authored or Assisted, even when the browser did not start | Exit 0 only when rendered and every gate ran and passed; exit 3 when something did not run |
| Exit 2 for Generated or Template | Exit 2 also for a severity-5 defect at any score, or a failed gate |
| JSON `notChecked` | `notTested`, plus `notApplicable` for the other mode |
| Severities read from `anti-slop.md` | Read from `skills/ad-design-engine/assets/rules.json` |
| `evals/score-all.mjs` wrote `evals/results.md` | It writes `evals/results-mechanical.md` and raw JSON per arm |

CI pipelines that treated exit 0 as success keep working. Pipelines that ran without a browser now
get exit 3; install Chromium (`npx playwright install --with-deps chromium`) or pass `--static` and
accept an incomplete result explicitly.

To accept existing findings while adopting the tool, save a report with `--json > baseline.json` and
run later checks with `--baseline baseline.json`: only new findings decide the outcome. To accept a
finding permanently, add it to `.slopscore.json` with a reason:

```json
{ "suppress": [{ "id": "A11", "location": "first screen", "reason": "the empty field frames the product photo; argued in DESIGN.md" }] }
```

## Plugin

New commands are namespaced: `/ad-design-engine:score`, `:verify`, `:critique`, `:concepts`,
`:profile`, `:tokens`, `:doctor`. The PostToolUse hook is advisory and runs only in projects with a
`DESIGN.md`; set `AD_DESIGN_HOOK=0` to silence it or `AD_DESIGN_STRICT=1` to make it block.
