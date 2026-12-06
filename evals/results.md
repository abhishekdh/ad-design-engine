# Results

Only builds that were actually generated are recorded here. Nothing is estimated.

## Same brief, two skill versions

Brief `01-fiber-availability`. Both builds by the same agent; v1 with skill 1.1, v2 with skill 1.2.
This compares skill versions, not skill against no skill; the baseline runs from `README.md` have not
been recorded yet.

| Build | CLI score | CLI hits | Skill's phase 4 verdict | Blind first-screen sentence |
| --- | ---: | --- | --- | --- |
| v1, skill 1.1 | 12 | K5, K2, A11 | 5, Authored, ship | A headline and an address form on a near-white page |
| v1, rescored with skill 1.2 | 12 | K5, K2, A11 | 15, direction fault A10, back to phase 1 | same |
| v2, skill 1.2 | 0 | none | direction faults none | A street section with the fiber running into a building cutaway |

What this shows: the mechanical score alone (12) would have let v1 through, and so did skill 1.1's
own judgment. The 1.2 first-screen check is what caught it. A low number is necessary, not
sufficient.

## Baseline runs

The first blind pilot (three held-out briefs, three arms, two judges) is reported in
`docs/BENCHMARK-RESULTS.md`; mechanical scores are in `results-mechanical.md`.
