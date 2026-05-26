---
name: skill-creator
description: Guide for creating effective skills. This skill should be used when users want to create a new skill (or update an existing skill) that extends Claude's capabilities with specialized knowledge, workflows, or tool integrations.
---

# Skill Creator

## Core Principles

- **Context is precious** - Only add what Claude doesn't already have. Challenge each piece: "Does this justify its token cost?"
- **Prefer examples over explanations** - Concise examples beat verbose descriptions
- **Match freedom to fragility** - High freedom for heuristic tasks, low freedom for error-prone sequences
- **Progressive disclosure** - Metadata always loaded (~100 words), SKILL.md on trigger (<5k), references on-demand

## Skill Structure

```
skill-name/
├── SKILL.md (required)
│   ├── YAML frontmatter: name, description (required)
│   └── Markdown instructions
└── Bundled Resources (optional)
    ├── scripts/      - Executable code for deterministic tasks
    ├── references/   - Documentation loaded on-demand
    └── assets/       - Output files (templates, images, fonts)
```

## SKILL.md Requirements

**Frontmatter:**
- `name`: Skill identifier
- `description`: What it does AND when to use it (triggers). This is the primary triggering mechanism.

**Body:**
- Core workflow instructions
- Reference file table (when to load what)
- Critical warnings only
- Keep under 500 lines

**Do NOT include:** README, CHANGELOG, setup guides, user-facing docs.

## Reference Table

| File | When to Read |
|------|--------------|
| references/patterns.md | Progressive disclosure examples, bundled resource details |
| references/workflows.md | Multi-step process patterns |
| references/output-patterns.md | Template and output format patterns |

## Skill Creation Process

1. **Understand** - Gather concrete usage examples; ask clarifying questions
2. **Plan** - Identify reusable resources: scripts, references, assets
3. **Initialize** - Run `scripts/init_skill.py <name> --path <dir>` for new skills
4. **Implement** - Create resources, write SKILL.md (test scripts!); consult references/ for patterns
5. **Iterate** - Use on real tasks, improve based on struggles

## Key Rules

- Information lives in SKILL.md OR references, never both
- Scripts must be tested before shipping
- Delete unused example files from initialization
- For files >10k words, include grep search patterns in SKILL.md
- Keep references one level deep from SKILL.md
- For references >100 lines, include TOC at top
