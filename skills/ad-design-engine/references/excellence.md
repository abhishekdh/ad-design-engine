# Design excellence score

**Read at:** phase 4, after the anti-slop pass. Also by the independent critic.

The anti-slop score measures the absence of known defaults. This file measures the presence of
quality. They are separate numbers and neither compensates for the other: a page with slop score 2 and
excellence 41 is not finished, and a page with excellence 85 and a failed accessibility gate does not
ship.

Score every criterion from the rendered screenshots and the interaction evidence, never from the
source. Each criterion is scored 1 to 5 against the anchors below; the weighted sum is scaled to 100.

## Criteria

| Criterion | Weight | 1 | 3 | 5 |
| --- | ---: | --- | --- | --- |
| Visual identity and originality | 20 | Could be any product in the category; swap the logo and nothing breaks | One element belongs to this subject; the rest is competent and generic | A stranger could name the subject from the first screen with the copy blurred |
| Composition and hierarchy | 15 | Everything has equal weight, or the eye has nowhere to land | One clear entry point, secondary levels muddy | Entry point, path and resting points are obvious at a glance at both widths |
| Typography | 10 | Default stack, one weight, sizes picked by feel | A real scale and pairing, a few collisions or orphans | Type carries the identity; measure, rhythm and numerals are tuned for the content |
| Color and material | 10 | Gray on white, or a palette that works for any brand | A committed hue used consistently, surfaces flat | Color and material come from the subject and do work: state, grouping, depth |
| UX and task completion | 15 | The phase 0 job cannot be done, or needs searching | The job can be done; one step is unclear or slow | The job is the most obvious thing on the page and every state is designed |
| Interaction and motion | 10 | No feedback, or motion that decorates | Feedback on the main actions, timing generic | Motion explains cause and effect, respects reduced motion, and is verified in frames |
| Responsive craft | 10 | 320 is the desktop squeezed; overflow or tiny targets | Works at every width, but the small layout is an afterthought | The small layout is designed: order, density and touch reach are reconsidered |
| Content and microcopy | 10 | Placeholder, filler or claims without proof | Specific, a few generic lines | Every line is specific to this subject; labels, errors and empty states are written |

`excellence = sum(score x weight) / 5`, so the range is 20 to 100.

## Bands

| Excellence | Band | Action |
| --- | --- | --- |
| 80-100 | Distinctive | Ship, if every gate passes |
| 65-79 | Solid | Fix the lowest criterion, re-score |
| 50-64 | Competent | Return to phase 1 for the weakest two criteria |
| below 50 | Weak | The direction failed; restart at phase 1 |

These thresholds are provisional. They are recalibrated from the benchmark in
`evals/` once enough blind judgments exist, and the calibration is recorded there.

## Release gates

Independent of both scores. Any failed gate blocks the release.

| Gate | Passes when | Evidence |
| --- | --- | --- |
| Accessibility | No critical or serious axe-core violations, every `a11y.md` checklist line passes | `slop-score` gate `a11y`, the checklist |
| Keyboard | Every control is reached by Tab with a visible focus indicator, focus never lands off screen | `slop-score` gate `keyboard` |
| Runtime | No uncaught exception and no failed request | `slop-score` gate `runtime` |
| Job | A person can complete the phase 0 primary job | The job check in phase 4 |
| Build | The project builds and its own tests pass | The project's commands |

Automated accessibility checks cover a subset of WCAG. A passing axe run is not conformance; the
checklist and a person or agent looking at the page cover the rest.

## Reporting

```
Excellence: 74 / 100 (Solid)
  identity 4, composition 4, type 3, color 4, UX 4, motion 3, responsive 3, content 4
  lowest: type 3, responsive 3
Gates: a11y pass, keyboard pass, runtime pass, job pass, build not applicable
```

Every criterion scored below 4 names the element on the screenshot that held it back.
