# Evals

A claim like "the skill makes output less generic" is only worth something if it is measured. This
folder holds the briefs and the protocol.

## Protocol

1. For each brief in `briefs/`, generate two builds with the same agent and model:
   - `outputs/<brief>/baseline/`: the brief as written, no skill installed.
   - `outputs/<brief>/skill/`: the same brief with ad-design-engine installed. Approve the phase 1
     plan as presented, without edits, so the result reflects the skill and not the reviewer.
2. Each build is a static `index.html` (plus its CSS) so the scorer can open it.
3. Score both with the CLI: `node score-all.mjs`. It writes `results-mechanical.md` and never touches `results.md`.
4. A person looks at the 1440x900 screenshots of both, without knowing which is which, and writes one
   sentence for each. Those sentences go in `results.md` next to the numbers. The mechanical score
   alone does not decide the outcome; the skill's own rule is that a low score can still be a
   wireframe.

## What counts as a result

- The mechanical score, per build, and the signature IDs that fired.
- The blind one-sentence description of each first screen.
- Whether the skill's own phase 4 report agreed with the CLI and with the person.

Record failures as carefully as wins. A brief where the skill scored worse than the baseline is the
most useful row in the table.

## Recorded so far

See `results.md`. Builds are added only when they were actually generated; nothing in that file is
estimated.

## Pilot layout (1.3.0)

- `briefs/index.json`: mode and split (`dev` or `held-out`) per brief.
- `outputs/<brief>/arm-<x>/`: the build, its `DESIGN.md` when the arm wrote one, and `evidence/`
  (screenshots and `slop-score.json` from `score-all.mjs`).
- `judging/`: the prompt every arm received (`arm-prompt.md`), the blind key from pair labels to arm
  letters, both judges' answers, token and time use per build, and the scripts that built the judging
  packets and counted the votes.
- Results and caveats: `docs/BENCHMARK-RESULTS.md`.
