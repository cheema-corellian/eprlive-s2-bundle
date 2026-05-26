---
name: goal-command
description: >-
  Use the Claude Code `/goal` command to set a completion condition so Claude
  keeps working autonomously across turns until the condition is met. Use when
  the user wants unattended multi-turn work toward a verifiable end state, says
  "keep working until", "run until tests pass", "work through the backlog", or
  asks how to set, check, clear, or write a good `/goal` condition. Also use to
  decide between `/goal`, `/loop`, and Stop hooks. Requires Claude Code
  v2.1.139+.
---

# /goal command

`/goal` sets a completion condition and Claude keeps working turn after turn
without you prompting each step. After every turn a small fast model (Haiku by
default) checks whether the condition holds; if not, Claude starts another turn.
The goal clears automatically once met. One goal active per session.

## Usage

| Action | Command |
|--------|---------|
| Set / replace a goal | `/goal <condition>` |
| Check status | `/goal` (no argument) |
| Clear early | `/goal clear` (aliases: `stop`, `off`, `reset`, `none`, `cancel`) |

- Setting a goal **starts a turn immediately** — the condition is the directive,
  no separate prompt needed.
- `/clear` (new conversation) also removes an active goal.
- A `◎ /goal active` indicator shows elapsed time, turns, and tokens while running.
- Status (no-arg) shows the condition, runtime, turns evaluated, token spend, and
  the evaluator's most recent reason.

## Writing an effective condition

The evaluator judges the condition against **what Claude has surfaced in the
conversation** — it does not run commands or read files itself. Write conditions
Claude's own output can demonstrate (e.g. run the tests so the result lands in
the transcript).

A durable condition has:
- **One measurable end state** — a test result, build exit code, file count, empty queue
- **A stated check** — how Claude proves it: `npm test exits 0`, `git status is clean`
- **Constraints that matter** — what must not change: `no other test file is modified`

Bound runtime by adding a turn/time clause: `... or stop after 20 turns`.
Max 4,000 characters.

```text
✅ /goal all tests in test/auth pass (npm test exits 0) and lint is clean, with no test file modified, or stop after 20 turns
❌ /goal make the auth code better        # not measurable, not verifiable from output
❌ /goal the database is fast              # evaluator cannot verify; no stated check
```

Good fits: API migrations until every call site compiles + tests pass;
implementing a design doc until acceptance criteria hold; splitting a large file
until each module is under a size budget; clearing a labeled issue backlog.

## Non-interactive

```bash
claude -p "/goal CHANGELOG.md has an entry for every PR merged this week"
```

Runs the loop to completion in one invocation. Ctrl+C to stop early.

## Resume

A goal still active when a session ends is restored on `--resume` / `--continue`
(condition carries over; turn count, timer, token baseline reset). An achieved or
cleared goal is **not** restored.

## Choosing the right autonomous workflow

| Approach | Next turn starts when | Stops when |
|----------|----------------------|-----------|
| `/goal` | Previous turn finishes | A model confirms the condition is met |
| `/loop` | A time interval elapses | You stop it, or Claude decides work is done |
| Stop hook | Previous turn finishes | Your script or prompt decides |

`/goal` is a session-scoped prompt-based Stop hook. It is complementary to auto
mode: auto mode removes per-tool prompts within a turn; `/goal` removes per-turn
prompts across turns. Pair them so each goal turn runs fully unattended.

## Requirements & limits

- Claude Code **v2.1.139+** (`claude --version` to check).
- Workspace trust dialog must be accepted (the evaluator is part of hooks).
- Unavailable when `disableAllHooks` is set at any level, or `allowManagedHooksOnly`
  is set in managed settings — the command explains why instead of failing silently.
- Evaluator tokens bill on the small fast model; negligible vs. main-turn spend.

Official docs: https://code.claude.com/docs/en/goal
