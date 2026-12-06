# Roadmap

Each phase ships only if its acceptance criterion is met on the benchmark or in tests. A capability
that does not show a benefit is reverted or redesigned, and the result is recorded here.

## Done in 1.3.0

- Rule registry, four outcomes, blockers, gates (a11y, keyboard, runtime), suppressions, baselines,
  SARIF, GitHub annotations, component-source checks, project profile, token drift, advisory hook,
  commands, critic agent, excellence score, execution modes, concept competition, context profiles,
  motion specification.
- Benchmark pilot: three held-out briefs, three arms, one run each. Results in
  `docs/BENCHMARK-RESULTS.md`.

## Next

| Phase | Work | Acceptance |
| --- | --- | --- |
| 2 | Run the pilot again with two runs per arm and a second independent judge | Judges agree on the preferred arm in at least two of three briefs |
| 2 | Level 1 reasoning cases: brief to mode, profile, abstention, preservation | 100 cases with expected outputs; profile selection precision measured |
| 2 | Behavior evals: does the agent stop at Gate 1 when not delegated, and does the description trigger on design prompts and not on others | Trigger precision and recall reported |
| 3 | Lock conformance: colors, fonts and radii outside `DESIGN.md` or the token file | False-positive rate under 5 percent on the example builds |
| 3 | Firefox and WebKit behind `--engines` | Same fixtures pass on all three engines |
| 4 | Fixture applications: at least five real projects (SaaS, dashboard, legacy, design-system driven, e-commerce) | Preservation measured: no unrequested token, font or library replaced |
| 4 | Visual regression against a stored baseline screenshot | Stable on reruns of unchanged pages |
| 5 | Design studio (local preview, element to source mapping, token adjustment, diff and rollback) | Only after phases 2 to 4 show the core improves outcomes |
| 6 | 50 held-out briefs, human judges, more comparison arms | Results published whatever they show |

## Not planned

- A large searchable design database: precision and abstention beat volume, and the benchmark has not
  shown a retrieval gap.
- Telemetry or a hosted service.
- Native iOS and Android verification until native tooling is in place; a browser viewport is not a
  native app.
