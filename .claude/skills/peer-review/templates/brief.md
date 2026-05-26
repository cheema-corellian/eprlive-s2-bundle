# Peer review brief

<!--
Fill in every section that applies. Delete sections that don't. A thin brief
yields a thin review. The reviewing agent has NO access to this conversation;
give it everything it needs to judge the work on its own.
-->

## 1. Task summary

<!-- One paragraph: what was the primary agent asked to build/fix, and why. -->

## 2. Scope of this review

<!--
Be explicit about what you DO and DO NOT want the reviewer to spend time on.
Examples:
  - "Review correctness and security. Do not nitpick formatting; biome/eslint handle that."
  - "Focus on the migration in X/Y; ignore unrelated files in the diff."
-->

## 3. Repository context the reviewer needs

<!--
Paste (or inline-reference) the parts of CLAUDE.md / SKILL files / READMEs that
constrain this work. The reviewer has no conversation memory, so assume
nothing. Include:
  - Framework + language versions in play
  - Project conventions relevant to the change (tests, naming, lint)
  - Any non-obvious invariants (e.g. "this table is mirrored to ClickHouse")
-->

## 4. Files changed

<!--
Include a git diff or a per-file summary. For each modified file:
  - path
  - 1-line description of what changed
  - why that change was made
Prefer a unified diff the reviewer can read end-to-end.
-->

```diff
<!-- paste `git diff <base>...HEAD` or per-file hunks here -->
```

## 5. What the primary agent is unsure about

<!--
Self-identified risks, open questions, assumptions the primary agent made.
The reviewer's highest-value output is usually confirming or refuting these.
-->

- ...

## 6. What to validate

<!-- Concrete list. Be specific. The reviewer answers these one by one. -->

- Correctness: does the change actually fix / implement the stated goal?
- Regressions: any callers / tests likely broken by this change?
- Security: input validation, authz, secret handling, SSRF, injection risks.
- Performance: N+1s, unbounded loops, hot-path regressions.
- Tests: coverage of the new behaviour and failure modes.
- Consistency: does this match nearby patterns in the codebase?

## 7. Required output format

Return your review as markdown with this structure — nothing else:

```markdown
# Findings

## Summary
<2-4 sentence bottom line: ship, ship-with-fixes, or block>

## Findings
### 1. <short title>
- **Severity**: blocker | major | minor | nit
- **Category**: correctness | security | performance | tests | style | docs
- **Location**: <file>:<line> (or "N/A" if architectural)
- **Claim**: <what you observed>
- **Evidence**: <exact quote or reference that supports the claim>
- **Suggested fix**: <concrete change, or "investigate further" if unsure>
- **Confidence**: high | medium | low

### 2. <next>
...

## Questions for the primary agent
<anything you couldn't determine from the brief alone>
```

Rules for the reviewer:
1. Do not make changes to the repository. Read-only review only.
2. If a claim depends on code you cannot see in the brief, open and read the
   file before stating the claim — or mark the finding as **low confidence**.
3. Prefer fewer, higher-signal findings over an exhaustive checklist.
4. Call out things the primary got *right* only when they are non-obvious.
