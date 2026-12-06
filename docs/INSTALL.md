# Install

The skill is plain Markdown: `skills/ad-design-engine/SKILL.md` plus the files in its `references/`
folder. Every agent below reads the same files; only the folder it looks in differs.

## Claude Code, as a plugin

```
/plugin marketplace add abhishekdh/ad-design-engine
/plugin install ad-design-engine@ad-design-engine
```

Update later with `/plugin marketplace update ad-design-engine`.

## Any agent, from a clone

```bash
git clone https://github.com/abhishekdh/ad-design-engine.git
cd ad-design-engine
```

Then link the skill folder into the place your agent reads skills from:

| Agent | Global skills folder |
| --- | --- |
| Claude Code | `~/.claude/skills/` |
| Codex CLI | `~/.codex/skills/` |
| Cursor | `~/.cursor/skills/` |
| GitHub Copilot | `~/.copilot/skills/` |
| Agents that read the shared folder | `~/.agents/skills/` |

```bash
ln -s "$PWD/skills/ad-design-engine" ~/.claude/skills/ad-design-engine
```

Swap the target folder for your agent. A symlink keeps the skill current with `git pull`; copy the
folder instead if your agent does not follow symlinks.

For a single project, link into the project's own skills folder (for Claude Code,
`.claude/skills/`) instead of the global one.

## Agents without skill support

Point the agent at the procedure directly, for example in `AGENTS.md` or a rules file:

```
For any UI work, follow skills/ad-design-engine/SKILL.md phase by phase.
Read only the reference files that the current phase names.
```

## The scorer

The mechanical part of the detector runs as a CLI, with no agent involved:

```bash
cd tools/slop-score && npm install          # Playwright, plus axe-core as an optional dependency
npx playwright install chromium             # only if no Chromium or Chrome is installed
npx slop-score path/to/index.html --shots ./shots
npx ad-profile path/to/project              # inspect a project before design work, no install needed
```

Exit codes: 0 pass, 1 execution failure, 2 quality failure, 3 incomplete. See
`tools/slop-score/README.md` for what it checks and what it leaves to a human.

In Claude Code, `/ad-design-engine:doctor` checks all of this for you.

## Check the install

Ask the agent: "Build a landing page for a bakery." A working install answers with a one-line
reading of the brief and at most one question, then a phase 1 plan, and writes no code before you
approve it.
