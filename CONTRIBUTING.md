# Contributing

Thanks for helping. The most valuable contributions are evidence: a build the skill produced, what
was wrong with it, and the rule that would have caught it.

## Report a missed default

Open an issue with the "Missed default" template. Include:

1. The brief you gave the agent.
2. Screenshots at 1440x900 and 320 wide.
3. The score the skill reported, and what a person sees instead.
4. The signature you would add: what it detects, severity 1 to 5, and which modes.

A low score on a page that still looks generic is exactly the report this project wants. It means
the detector is missing a row.

## Report a false positive

Use the "False positive" template. Name the signature ID and explain why the flagged pattern is a
deliberate, argued choice in that context. Mode matters: a three-card KPI row is fine in a dashboard
and a tell on a landing page.

## Change a reference file

- Keep each file's "Read at" line accurate.
- Prefer a measured rule ("press scale 0.95 to 0.98") over an adjective ("subtle press").
- Every code example must pass the skill's own detector.
- Update `CHANGELOG.md` under the next version.

## Before a pull request

```bash
node tools/check-repo.mjs
cd tools/slop-score && npm install && npm test
```
