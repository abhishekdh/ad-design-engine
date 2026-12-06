# Working in this repository

This repo is a design skill for AI coding agents. The skill itself is `skills/ad-design-engine/`;
everything else supports it.

## Layout

- `skills/ad-design-engine/SKILL.md`: the procedure, phases 0 to 4 and their gates.
- `skills/ad-design-engine/references/`: domain files, each read only at the phase it names.
- `tools/slop-score/`: CLI that runs the mechanically checkable part of the detector.
- `evals/`: briefs and the protocol for measuring the skill against a baseline.

## Rules for changes

- A new signature in `references/anti-slop.md` needs an ID, a severity from 1 to 5, the modes it
  applies to, and a real build where it was present. Signatures describe defaults seen in output, not
  personal taste.
- Keep counts in step: when the number of signatures or direction faults changes, update
  `README.md` and `CHANGELOG.md` in the same change. `node tools/check-repo.mjs` fails otherwise.
- No em dashes in any user-visible copy the skill tells agents to write. The reference files may
  quote them as examples.
- Code examples in references must follow the reference's own rules (no `transition: all`, no
  `scale(0)` entrances, rem term in every fluid `clamp()`).
- Run `node tools/check-repo.mjs` and `npm test` in `tools/slop-score` before opening a pull request.
