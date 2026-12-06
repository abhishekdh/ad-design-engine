# Benchmark protocol

The question the benchmark answers: given the same brief, model and tools, does an agent using
ad-design-engine produce better interfaces than the same agent without it, or with another design
skill? The engine's own scorer is one input, never the judge.

## Arms

Arms are anonymized in published results and to the judges. Comparison skills are described by kind,
not by name, so that results compare approaches rather than projects; the mapping is kept by the
maintainer.

| Arm | Configuration |
| --- | --- |
| A | No design skill. The agent is told not to read any design guidance |
| B | Another published design skill, pinned to a commit, read as the agent's only design guidance |
| C | ad-design-engine, pinned to the snapshot under test |

More arms (other skills, the previous engine version) are added the same way: pinned commit, the
skill's own entry file as the only design guidance.

## Controls

- Same model for every arm, recorded per run. Same tools: file write, shell, Playwright. No network
  except Google Fonts.
- Same budget ceiling for every arm (about 40 tool calls). Token use and wall time are recorded per
  run, from the agent runtime, not estimated.
- Every arm runs autonomously; where a skill asks for approval, the prompt states that design
  decisions were delegated.
- Every arm may render its own page. Only arm C has the scorer because it is part of that skill; this
  is recorded as a difference in tooling.
- Output is static HTML and CSS so every arm is judged on the same kind of artifact.

## Briefs and splits

`evals/briefs/index.json` lists each brief with its mode and split. `dev` briefs were used while the
rules were written. `held-out` briefs were not, and results on them are the ones reported. A held-out
brief that is used to change the skill moves to `dev` and is replaced.

## Measures

1. **Blind pairwise preference.** A judge who did not build any arm sees, per brief, the first-screen
   1440 screenshot and the full 320 screenshot of two arms at a time, labeled X and Y in random order,
   plus the brief. It answers which better serves the brief and why, using the criteria in
   `skills/ad-design-engine/references/excellence.md`. Every pair is judged; ties are allowed.
2. **Excellence score** per arm from the same blind judge, 20 to 100.
3. **Mechanical results** from `evals/score-all.mjs`: slop score, outcome, and the a11y, keyboard and
   runtime gates. Reported, not used to rank.
4. **Cost:** tokens, tool calls and wall time per run.
5. **Failures:** a run that produced no page, or a page that does not load, is counted and reported,
   never dropped.

Rubric and thresholds are frozen before judging. The provisional excellence bands in `excellence.md`
are recalibrated only from dev-split judgments.

## Reproduce

```
# 1. build each arm with the prompt template in evals/README.md into evals/outputs/<brief>/<arm>/
# 2. score mechanically
node evals/score-all.mjs
# 3. blind judging: give the judge the screenshots from evals/outputs/<brief>/<arm>/evidence/
#    under shuffled labels, then record its answers in docs/BENCHMARK-RESULTS.md
```

## Limits that apply to every result

- A model judge shares biases with the model that built the pages; human judges are the stronger test
  and are recorded separately when available.
- Small samples: the pilot has three briefs and one run per arm. Differences are reported with the
  sample size and are not called significant.
- Static pages only; component work in real projects is a separate level (fixture applications) and
  is pending.
