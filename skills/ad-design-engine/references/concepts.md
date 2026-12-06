# Execution modes and competing concepts

**Read at:** phase 0 to pick the execution mode, phase 1 when the mode is COMPETITION.

## Execution modes

The mode sets how much process a task gets. Pick the lightest one that fits, say it in the echo line,
and let the user override it.

| Mode | Use when | Phases | Independent review | Budget |
| --- | --- | --- | --- | --- |
| FAST | one component or a narrow fix in a project with `DESIGN.md` (this is TOUCH-UP) | 3, 4 scoped | no | a few files, one render |
| PROFESSIONAL | a page or screen; the default | 0 to 4 | critic once if available | one direction, up to two fix rounds |
| STUDIO | brand-led or motion-led work where craft is the brief | 0 to 4, motion spec required | critic up to twice | one direction, motion frames as evidence |
| COMPETITION | greenfield work where the direction is genuinely open, or the user asks for options | 0, 1 with concepts, then 2 to 4 | judge for concepts, critic for the build | three concepts as boards, one build |

Budgets are ceilings. Two fix rounds after the first build is the maximum in every mode; if the work
still fails, report what fails and stop rather than looping.

## Concepts that actually differ

In COMPETITION, phase 1 produces three concept boards instead of one plan. Concepts must differ in at
least four of these, not in color alone:

- information architecture: what comes first, what is grouped, what is cut
- composition: grid, density, where the eye lands
- typography: classification and role, not just a different face
- visual material: photography, drawing, diagram, data, texture, type alone
- interaction model: scroll story, direct manipulation, guided steps, dense tool
- narrative: the claim the page makes and the order it proves it in
- motion language: none, feedback only, sequenced explanation

Before presenting, run the difference test: describe each concept in one sentence without naming a
color. If two sentences are interchangeable, replace one of the concepts.

A board is cheap. Each one holds: the one-sentence description, an ASCII wireframe of the first
screen, the palette with roles, type roles, the bold moment, what it gives up compared to the others,
and its risk. No code before a concept is chosen.

## Judging concepts

If an independent judge is available (the `design-critic` agent, or another person), it receives the
brief, the phase 0 reading and the boards, not your preference. It scores each board for brief fit,
originality, the primary job, accessibility risk, feasibility in the target stack and performance
cost, and names the strongest one.

The human decides. They can pick one, reject all, or combine named parts of two; a combination is
written as a new board and goes through the difference test against the originals. The rejected
boards go into `DESIGN.md` `## Rejected` with the reason.
