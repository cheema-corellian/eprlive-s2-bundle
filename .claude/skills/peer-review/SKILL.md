---
name: peer-review
description: Ask the *other* AI agent (codex if you are claude, claude if you are codex) to independently critique the primary agent's recent work. Produces a validated findings report backed by a comprehensive markdown brief. **Only use this skill when the user explicitly names it** — e.g. "peer-review", "/peer-review", "run peer-review on this change", "have the other agent peer-review this". Do NOT trigger on casual mentions of "review", "second opinion", "get feedback", "double-check", or when the user asks for an ordinary PR review — those belong to `review-pr`, `code-review`, `ultrareview`, or `resolve-pr-feedback`. If you are uncertain whether the user asked for this skill by name, skip it.
---

# peer-review

Runs a cross-agent review: the agent you are NOT (the "reviewer") reads a
comprehensive brief that you (the "primary") produce, then returns critique.
You — the primary — validate each finding against the real codebase before
acting on any of it.

## When to run

Only when the user names this skill. If you got here because the user just
said "review this" or "what do you think?", stop and use `review-pr` or
answer inline — do not invoke peer-review implicitly.

## Mental model

- You are the **primary agent**. You have full conversation context and
  uncommitted working-tree state.
- The **reviewer** is a separate CLI process with no memory of this session.
  It only sees what you put in the brief.
- Treat the reviewer as a smart but uninformed colleague. A thin brief gets
  a thin review.
- The reviewer will sometimes hallucinate or give advice that conflicts with
  local conventions. Every finding must be validated before you act on it.

## Workflow

### 0. Data-handling preflight (do this before composing the brief)

The brief will be sent to a second vendor's CLI. Treat it like any other
outbound code share:

- Scan the diff for secrets, credentials, API keys, private hostnames,
  customer PII. If anything sensitive appears in the hunks, either exclude
  those hunks from the brief or stop and ask the user how to proceed.
- Prefer narrowing scope over shipping the whole working tree. If only 3
  files matter, send only those 3 files.
- Mention any cross-boundary concern in section 2 of the brief ("Scope of
  this review") so the user sees what you considered.

The runner launches the reviewer in an ephemeral session
(`--ephemeral` for codex, `--no-session-persistence` for claude) so the
brief is not persisted in that CLI's on-disk history. Artifacts live under
`agent-sessions/` which is gitignored.

### 1. Decide the review scope

Ask the user (briefly) if it isn't obvious: the current working-tree diff,
a specific commit range, or a specific subset of files? Confirm before
building a large brief.

### 2. Pick a workspace directory

Prefer the existing task session:

```
agent-sessions/<task>/review/<YYYY-MM-DD-HHMM>/
├── brief.md         # what you send to the reviewer
└── review.md        # what the reviewer sends back
```

If there's no active task session, create one at
`agent-sessions/<YY-MM-DD>-peer-review/review/<timestamp>/`. Never write
review artifacts to `/tmp/` for this monorepo — we want them auditable.

### 3. Compose the brief

Copy `templates/brief.md` as a starting skeleton and fill it in. Minimum
sections the brief MUST contain (the reviewer uses these, and nothing else,
to judge your work):

1. **Task summary** — what was the goal, why.
2. **Scope of this review** — what to focus on, what to ignore.
3. **Repository context** — project conventions, version pins, invariants
   that are not obvious from the diff. Quote the relevant CLAUDE.md / skill
   excerpts rather than linking to them.
4. **Files changed** — inline the unified diff (or per-file hunks for
   non-git changes). Do not make the reviewer guess.
5. **What you're unsure about** — your self-identified risks. This is the
   single highest-value section; the reviewer will usually confirm or refute
   these.
6. **What to validate** — concrete criteria (correctness, regressions,
   security, performance, tests, consistency).
7. **Required output format** — the reviewer returns findings with severity,
   category, `file:line`, claim, evidence, suggested fix, and confidence.
   The template spells this out; keep it verbatim.

Good briefs are detailed but focused. Aim for the brief to be
self-contained: a reader with no context should still understand what's
being reviewed and why. For diffs over ~5000 lines, narrow the scope or
split into multiple briefs rather than shipping a wall of text.

### 4. Run the reviewer

**Pass `--from` explicitly.** You already know which agent you are; telling
the script removes the one ambiguous code path (env-detection breaking
when both CLIs have install markers set).

```bash
# On Linux / macOS:
python3 .claude/skills/peer-review/scripts/run_review.py \
  --from   claude \
  --brief  agent-sessions/<task>/review/<timestamp>/brief.md \
  --output agent-sessions/<task>/review/<timestamp>/review.md

# On Windows (use the py launcher):
py -3 .claude\skills\peer-review\scripts\run_review.py ^
  --from   claude ^
  --brief  agent-sessions\<task>\review\<timestamp>\brief.md ^
  --output agent-sessions\<task>\review\<timestamp>\review.md
```

Use `--from codex` if you are codex. The script picks the opposite as
reviewer. Force the reviewer with `--reviewer claude|codex` for a
self-review fallback (note the weakened cross-check in your report).

What the script does for you:
- Runs the reviewer in the monorepo root (so relative paths in the brief
  resolve correctly). Override with `--cwd <path>` if needed.
- Runs an **ephemeral** reviewer session
  (`--ephemeral` for codex, `--no-session-persistence` for claude) so the
  brief doesn't end up in that CLI's on-disk session history.
- Sets `PEER_REVIEW_ACTIVE=1` in the child environment so the reviewer
  cannot recursively invoke this skill on itself.
- Does not pass `--model` — each reviewer uses whatever model the user
  last selected in that CLI.
- For claude, passes `--disable-slash-commands` so the reviewer cannot
  chain into other skills mid-review.

#### Handling "reviewer CLI not installed"

If the reviewer CLI isn't on `PATH`, the script exits with code 3 and
prints the three options. **Ask the user which to do:**

1. Install the reviewer CLI (they handle this in their shell).
2. Re-run with `--reviewer=<same>` to fall back to same-agent self-review.
   Note in your report that this weakens the cross-check.
3. Abort the skill and continue without a peer review.

Do not silently fall back.

### 5. Validate every finding

Read `references/validation.md` before processing the review. Short version:

- For each finding, open the cited `file:line` and confirm the code
  actually says what the reviewer claims. Reviewers hallucinate locations
  and paraphrase code incorrectly.
- Check the claim against the repo's real invariants (type system, caller
  chain, tests, schema). "This can be null" is only true if something
  actually permits null.
- Check against local conventions (`CLAUDE.md`, nearby files). A
  "better pattern" the reviewer suggests may conflict with the codebase.
- If the finding is load-bearing, write or run a test that reproduces the
  bug before applying a fix.

### 6. Categorize and decide per finding

Per-finding, use your judgment:

- **confirmed** — apply the fix (inside the scope of this task).
- **confirmed but out-of-scope** — surface to the user; don't fix inline.
- **rejected — hallucination** — the cited code doesn't exist / doesn't
  match. Note and skip.
- **rejected — stylistic conflict** — correct in isolation but clashes with
  local convention. Skip with a short rationale.
- **needs more info** — plausible but unverifiable without user input.
  Surface and ask.

Do not blanket-apply or blanket-reject. The whole point of validation is
that *some* findings from the reviewer will be wrong and *some* will be
the best feedback you've gotten all session.

### 7. Report to the user

After you're done processing the review, give the user a short summary:

```
peer-review complete — reviewer: <claude|codex>
  confirmed (applied): N
  confirmed but out-of-scope: N
  rejected — hallucination: N
  rejected — stylistic: N
  needs more info: N
artifacts:
  brief:  agent-sessions/<task>/review/<timestamp>/brief.md
  review: agent-sessions/<task>/review/<timestamp>/review.md
```

Then list the out-of-scope and needs-more-info items, because those are
the ones the user has to act on. Applied fixes show up in the diff so you
don't need to repeat them unless they changed scope.

## Anti-patterns

- Don't paste the reviewer's findings back to the user verbatim. Your
  value-add is validation; unfiltered review output is not.
- Don't apply more than one finding at a time if they touch related code;
  re-read the file between fixes so you're acting on current state.
- Don't invoke this skill from inside a recursive review loop (the skill
  will spawn a reviewer that might itself spawn skills). Keep it flat.

## Files in this skill

- `scripts/run_review.py` — detection + CLI invocation (Python 3.8+, stdlib
  only, works on Linux / macOS / Windows).
- `templates/brief.md` — starting skeleton for the comprehensive brief.
- `references/validation.md` — how to validate each finding before acting.
