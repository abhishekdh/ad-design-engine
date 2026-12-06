# Benchmark results

Pilot, run 2026-12-07 under `docs/BENCHMARK-PROTOCOL.md`. Small sample: read every number with
that in mind. Raw material is in `evals/outputs/` (pages, `DESIGN.md` where written, screenshots,
`slop-score` JSON) and `evals/judging/` (arm prompt, blind key, both judges' answers, token and time
use, the scripts that built the packets and counted the votes).

## Setup

| | |
| --- | --- |
| Briefs | `03-bakery` (marketing), `04-ops-dashboard` (product), `05-settings` (product); all held-out |
| Runs | one per arm per brief, nine builds, no failed runs |
| Model | the same model for every builder and judge |
| Arm A | no design skill |
| Arm B | another published design skill (a single guidance file), pinned commit |
| Arm C | ad-design-engine, snapshot of the working tree before the 1.3 reference changes, with the scorer available |
| Judges | two blind judges, neither built anything: J1 scored with `excellence.md`; J2 used no rubric, only "which would you rather ship". Each saw the 1440 first screen and the full 320 page of two arms per pair, labeled X and Y in shuffled order |

## Blind pairwise preference

Each arm appears in 6 pairs.

| Judge | Arm A wins | Arm B wins | Arm C wins | Ties |
| --- | ---: | ---: | ---: | ---: |
| J1 (rubric) | 1 of 6 | 2 of 6 | **6 of 6** | 0 |
| J2 (no rubric) | 3 of 6 | 2 of 6 | **4 of 6** | 0 |

By brief:

| Brief | J1 order | J2 order |
| --- | --- | --- |
| 03-bakery | C > B > A | A > B > C, i.e. **C lost both its pairs** |
| 04-ops-dashboard | C > B > A | C > B > A |
| 05-settings | C > A > B | C > A > B |

The judges agree on both product briefs and disagree on the marketing brief.

## Excellence (J1)

| Brief | A | B | C |
| --- | ---: | ---: | ---: |
| 03-bakery | 82 | 85 | 86 |
| 04-ops-dashboard | 60 | 76 | 86 |
| 05-settings | 66 | 57 | 79 |
| Mean | 69 | 73 | 84 |

Motion was scored 3 for every page because stills cannot show it.

## Mechanical results and gates

From `evals/score-all.mjs` at 1440, 390 and 320, with axe-core, keyboard and runtime gates.

| Brief | Arm | Slop | Outcome | Gates failed | Hits |
| --- | --- | ---: | --- | --- | --- |
| 03-bakery | A | 7 | pass | none | K2 A11 |
| 03-bakery | B | 10 | pass | none | K10 K2 A11 |
| 03-bakery | C | 0 | pass | none | none |
| 04-ops-dashboard | A | 3 | pass | none | K10 (at 390 and 320) |
| 04-ops-dashboard | B | 9 | quality | a11y | K5 K2 |
| 04-ops-dashboard | C | 0 | pass | none | none |
| 05-settings | A | 11 | quality | a11y | L13 K5 K2 |
| 05-settings | B | 6 | pass | none | L13 K2 |
| 05-settings | C | 0 | pass | none | none |

Arm C had the scorer during its build and fixed what it reported, so its zeros show that the loop
works, not that the scorer is an independent measure. The judges are the independent measure.

## Cost

Means per build, from the agent runtime.

| Arm | Tokens | Tool calls | Wall time |
| --- | ---: | ---: | ---: |
| A | 204k | 5.3 | 110 s |
| B | 212k | 11.0 | 163 s |
| C | 259k | 21.3 | 462 s |

Arm C costs about 27 percent more tokens than A and four times the wall time. Most of the time goes
into rendering, reading screenshots and fixing.

## What this pilot shows, and what it does not

- On the two product briefs both judges preferred arm C over both other arms. The judges' reasons
  point at things the procedure asks for: a phone layout that is actually designed (A's dashboard
  renders 1012 px wide at 320), complete destructive-action flows, exceptions ranked above totals.
- On the marketing brief the judges split. J2 preferred the warm, serif, cream bakery pages and read
  C's condensed headline and blue and yellow palette as less like a bakery. The skill pushed C away
  from the familiar bakery look on purpose (signature C3), and a neutral judge found the result less
  appropriate. This is the most useful finding of the pilot: avoiding a default can cost brand
  relevance. It is recorded, not fixed here; any change to how C3 reads in food or craft contexts
  will be made on dev briefs, and `03-bakery` moves to the dev split if it is used for that.
- J1 used the skill's own rubric. Its 6 of 6 is weaker evidence than J2's 4 of 6.
- Three briefs and one run per arm cannot support a claim of superiority. The pilot supports
  continuing to the larger run in `docs/ROADMAP.md`.

## Critic smoke test

The `design-critic` agent was run once on the bakery build of arm C with only the brief, `DESIGN.md`,
the screenshots, the motion frames and the JSON report (`evals/judging/critic-smoke-03-bakery-arm-c.md`).
It returned excellence 76 (Solid) and eight located findings. Two matter for the tooling:

- From the motion frames alone it found that the schedule line finishes drawing before five of its six
  stops appear, so the line no longer delivers each stop. No still screenshot shows that.
- Its first finding, headline tracking so tight that word spaces close, is a concrete version of what
  judge J2 disliked about the same page.

The critic's findings were not applied: the benchmark outputs stay as they were judged.

## Pending

- Second run per arm, and a second no-rubric judge.
- More arms: other published skills, and the previous engine version against 1.3.
- Human judges.
- Level 1 reasoning cases and level 2 fixture applications.
