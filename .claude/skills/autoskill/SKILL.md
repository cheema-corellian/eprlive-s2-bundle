---
name: autoskill
description: Analyze coding sessions to detect corrections and preferences, then propose targeted improvements to Skills used in the session. Use this skill when the user asks to "learn from this session", "update skills", or "remember this pattern". Extracts durable preferences and codifies them into the appropriate skill files.
license: Complete terms in LICENSE.txt
---

This skill analyzes coding sessions to extract durable preferences from corrections and approvals, then proposes targeted updates to Skills that were active during the session. It acts as a learning mechanism across sessions, ensuring Claude improves based on feedback.

The user triggers autoskill after a session where Skills were used. The skill detects signals, filters for quality, maps them to the relevant Skill files, and proposes minimal, reversible edits for review.

## When to activate

Trigger on explicit requests:
- "autoskill", "learn from this session", "update skills from these corrections"
- "remember this pattern", "make sure you do X next time"

Do NOT activate for one-off corrections or when the user declines skill modifications.

## Workflow Integration

Autoskill is most effective at the end of Phase 2, after `summary.md` is complete.

**Recommended trigger points:**
- After completing DEVELOPMENT_WORKFLOW.md Phase 2 Step 7 (Work Summary)
- When the user says "we're done with this task"
- Explicitly via "autoskill" or "learn from this session"

**Session directory detection:**

To find the current task's session directory in `agent-sessions/`:

1. **User specifies:** If the user provides a path (e.g., "autoskill for 123-user-auth"), use it
2. **Git branch correlation:** Extract from current branch name:
   - Branch `cheema-123-auth-fix` → look for `123-auth-fix/` or `123-*/`
   - Branch `cheema-refactor-api` → look for `*-refactor-api/`
3. **Most recent:** If only one directory modified in last 24 hours, use it
4. **Ask if ambiguous:** "Which session should I analyze? [list candidates]"

Directory naming follows `DEVELOPMENT_WORKFLOW.md`:
- `<issue-id>-<taskTitle>/` (e.g., `123-user-auth/`)
- `<YY-MM-DD>-<taskTitle>/` (e.g., `26-01-16-refactor-api/`)

**When session directory is found:**
- Scan `summary.md` for additional signals (see Signal Detection)
- Include task name in commit messages

See: `DEVELOPMENT_WORKFLOW.md` Phase 2 Step 8

## Signal detection

Scan the session for:

**Corrections** (highest value)
- "No, use X instead of Y"
- "We always do it this way"
- "Don't do X in this codebase"

**Repeated patterns** (high value)
- Same feedback given 2+ times
- Consistent naming/structure choices across multiple files

**Approvals** (supporting evidence)
- "Yes, that's right"
- "Perfect, keep doing it this way"

**summary.md Lessons Learned** (pre-identified signals)
If `agent-sessions/<task>/summary.md` exists, scan the "Lessons Learned" section.
These are already-identified learnings ready for codification—treat as HIGH value signals.

**Ignore:**
- Context-specific one-offs ("use X here" without "always")
- Ambiguous feedback
- Contradictory signals (ask for clarification instead)

## Signal quality filter

Before proposing any change, ask:
1. Was this correction repeated, or stated as a general rule?
2. Would this apply to future sessions, or just this task?
3. Is it specific enough to be actionable?
4. Is this **new information** I wouldn't already know?

Only propose changes that pass all four.

### What counts as "new information"

**Worth capturing:**
- Project-specific conventions ("we use `cn()` not `clsx()` here")
- Custom component/utility locations ("buttons are in `@/components/ui`")
- Team preferences that differ from defaults ("we prefer explicit returns")
- Domain-specific terminology or patterns
- Non-obvious architectural decisions ("auth logic lives in middleware, not components")
- Integrations and API quirks specific to this stack

**NOT worth capturing (I already know this):**
- General best practices (DRY, separation of concerns)
- Language/framework conventions (React hooks rules, TypeScript basics)
- Common library usage (standard Tailwind classes, typical Next.js patterns)
- Universal security practices (input validation, SQL injection prevention)
- Standard accessibility guidelines

If I'd give the same advice to any project, it doesn't belong in a skill.

## Mapping signals to Skills

Match each signal to the Skill that was active and relevant during the session:

- If the signal relates to a Skill that was used, update that Skill
- If 3+ related signals don't fit any active Skill, propose creating a new Skill using `/skill-creator`
- Ignore signals that don't map to any Skill used in the session

**For new skills:** Don't create skills inline. Use `/skill-creator` which handles:
- Proper directory structure
- SKILL.md template with frontmatter
- references/ subdirectory setup

## Proposing changes

For each proposed edit, provide:

```
File: path/to/SKILL.md
Section: [existing section or "new section: X"]
Confidence: HIGH | MEDIUM

Signal: "[exact user quote or paraphrase]"

Current text (if modifying):
> existing content

Proposed text:
> updated content

Rationale: [one sentence]
```

Group proposals by file. Present HIGH confidence changes first.

### Where to Add Content

Match the content type to the right location:

| Content Type | Location | Example |
|--------------|----------|---------|
| Quick rules (<5 lines) | SKILL.md body | "Always use `cn()` not `clsx()`" |
| Patterns with examples | references/<topic>.md | Code snippets, multi-step patterns |
| Checklists | references/<topic>.md | Pre-flight checks, review criteria |
| Edge cases | references/<topic>.md | Error handling, special cases |

**Size guideline:** If adding >10 lines to SKILL.md, create a reference file instead.

When proposing a reference file addition:
```
File: path/to/skill/references/new-topic.md
Action: CREATE
Confidence: HIGH | MEDIUM

Content:
> [proposed content]

SKILL.md update needed:
> Add to reference table: "| references/new-topic.md | [when to read] |"
```

## Review flow

Always present changes for review before applying. Format:

```
## autoskill summary

Detected [N] durable preferences from this session.

### HIGH confidence (recommended to apply)
- [change 1]
- [change 2]

### MEDIUM confidence (review carefully)
- [change 3]

Apply high confidence changes? [y/n/selective]
```

Wait for explicit approval before editing any file.

## Applying changes

When approved:
1. Edit the target file with minimal, focused changes
2. If git is available, commit with message format:
   - With task context: `chore(autoskill): [description] (from <task>)`
   - Without context: `chore(autoskill): [description]`
   - Example: `chore(autoskill): add cn() preference to react-frontend (from 123-button-fix)`
3. Log the run (see Run Logging below)
4. Report what was changed

## Run Logging

After each autoskill run, append an entry to `agent-sessions/<task>/autoskill-log.md`.

**Log entry format:**
```markdown
## Run: YYYY-MM-DD HH:MM

**Trigger:** [how autoskill was invoked - e.g., "user request", "hook", "workflow step 8"]
**Session directory:** agent-sessions/<task>/
**Signals detected:** [count]
**Proposals:** [count] HIGH, [count] MEDIUM
**Applied:** [count] changes
**Skipped:** [count] (user declined or filtered)

**Changes made:**
- [file]: [brief description]

---
```

**If file exists:** Append new entry (do not overwrite)
**If file doesn't exist:** Create with first entry

This log helps monitor autoskill usage patterns across sessions.

## Constraints

- Never delete existing rules without explicit instruction
- Prefer additive changes over rewrites
- One concept per change (easy to revert)
- Preserve existing file structure and tone
- When uncertain, downgrade to MEDIUM confidence and ask