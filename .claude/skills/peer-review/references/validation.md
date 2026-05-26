# Validating reviewer findings

The reviewing agent has no conversation history, may have stale model knowledge,
and will sometimes confabulate. Every finding must be independently validated
against the actual repository before the primary agent acts on it.

## Validation checklist — apply to each finding

1. **Does the cited location exist?**
   Read the referenced `file:line`. If the file or line doesn't exist (or the
   code there doesn't match the reviewer's quote), mark the finding `rejected
   — hallucinated location` and move on.

2. **Does the quoted code actually say what the reviewer claims?**
   Read the surrounding 20-30 lines. Reviewers sometimes paraphrase code into
   something subtly different from what is there.

3. **Does the claim hold under the repository's real invariants?**
   A finding like "this can be null" is only valid if the type system / callers
   actually permit null at that point. Check the caller chain; check nearby
   tests; check the DB schema if the claim is about data.

4. **Is the suggested fix compatible with the rest of the codebase?**
   A "better" pattern the reviewer suggests may conflict with this repo's
   established conventions (see `CLAUDE.md`, nearby files). Prefer the local
   convention unless the reviewer identified a real bug.

5. **Would a test catch this?**
   If the finding is load-bearing, write or run a test that demonstrates the
   bug before applying the fix. A confirmed reproducer is worth more than a
   plausible-sounding review comment.

## Categorising each finding

After validation, put each finding into one of:

- **confirmed** — reproduced locally; fix is appropriate. Apply it.
- **confirmed-but-out-of-scope** — real issue, but not part of this task.
  Surface to the user; do not fix inline.
- **rejected-hallucination** — cited code or claim doesn't match reality.
  Note in the report and skip.
- **rejected-stylistic** — correct in isolation but conflicts with local
  conventions. Skip with a short rationale.
- **needs-more-info** — plausible but not verifiable from the brief or repo
  state. Surface to the user; ask how to proceed.

## Things the reviewer tends to get wrong

- **Outdated framework advice** — e.g. recommending lifecycle methods removed
  in newer React, or EF Core patterns that changed between versions. Verify
  against the version pinned in `package.json` / `.csproj`.
- **Security cargo-cult** — "add input validation here" for internal-only code
  paths that don't take untrusted input. Check where the data comes from.
- **Phantom line numbers** — line numbers may drift from the diff. Always
  re-derive from the current file.
- **Invented API shapes** — reviewers sometimes suggest calling functions that
  don't exist with those exact signatures. `grep` before applying.

## Reporting back to the user

After validating, produce a short summary with:

- Count of findings by category (confirmed / rejected / needs-info).
- For each **confirmed** item: what you applied and a diff hunk.
- For each **rejected** item: one-line reason.
- For each **needs-info** item: the question for the user.

Never silently drop a finding. The user should see every judgment.
