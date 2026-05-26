# Skill Design Patterns

## Progressive Disclosure Patterns

Keep SKILL.md body to essentials and under 500 lines. Split content into separate files when approaching this limit. Reference split-out files from SKILL.md with clear descriptions of when to use them.

**Key principle:** When a skill supports multiple variations, frameworks, or options, keep only the core workflow and selection guidance in SKILL.md. Move variant-specific details (patterns, examples, configuration) into separate reference files.

### Pattern 1: High-level guide with references

```markdown
# PDF Processing

## Quick start

Extract text with pdfplumber:
[code example]

## Advanced features

- **Form filling**: See [FORMS.md](FORMS.md) for complete guide
- **API reference**: See [REFERENCE.md](REFERENCE.md) for all methods
- **Examples**: See [EXAMPLES.md](EXAMPLES.md) for common patterns
```

Claude loads FORMS.md, REFERENCE.md, or EXAMPLES.md only when needed.

### Pattern 2: Domain-specific organization

For skills with multiple domains, organize content by domain to avoid loading irrelevant context:

```
bigquery-skill/
├── SKILL.md (overview and navigation)
└── reference/
    ├── finance.md (revenue, billing metrics)
    ├── sales.md (opportunities, pipeline)
    ├── product.md (API usage, features)
    └── marketing.md (campaigns, attribution)
```

When a user asks about sales metrics, Claude only reads sales.md.

Similarly, for skills supporting multiple frameworks or variants:

```
cloud-deploy/
├── SKILL.md (workflow + provider selection)
└── references/
    ├── aws.md (AWS deployment patterns)
    ├── gcp.md (GCP deployment patterns)
    └── azure.md (Azure deployment patterns)
```

When the user chooses AWS, Claude only reads aws.md.

### Pattern 3: Conditional details

Show basic content, link to advanced content:

```markdown
# DOCX Processing

## Creating documents

Use docx-js for new documents. See [DOCX-JS.md](DOCX-JS.md).

## Editing documents

For simple edits, modify the XML directly.

**For tracked changes**: See [REDLINING.md](REDLINING.md)
**For OOXML details**: See [OOXML.md](OOXML.md)
```

Claude reads REDLINING.md or OOXML.md only when the user needs those features.

---

## Bundled Resources in Detail

### Scripts (`scripts/`)

Executable code (Python/Bash/etc.) for tasks requiring deterministic reliability or repeatedly rewritten.

- **When to include**: Same code rewritten repeatedly OR deterministic reliability needed
- **Example**: `scripts/rotate_pdf.py` for PDF rotation tasks
- **Benefits**: Token efficient, deterministic, may execute without loading into context
- **Note**: Scripts may still need reading for patching or environment adjustments

### References (`references/`)

Documentation loaded as-needed into context.

- **When to include**: Documentation Claude should reference while working
- **Examples**: `references/finance.md` for schemas, `references/api_docs.md` for API specs
- **Use cases**: Database schemas, API docs, domain knowledge, policies, detailed guides
- **Benefits**: Keeps SKILL.md lean, loaded only when needed
- **Best practice**: For files >10k words, include grep patterns in SKILL.md
- **Avoid duplication**: Information in EITHER SKILL.md OR references, not both

### Assets (`assets/`)

Files not loaded into context, used within output Claude produces.

- **When to include**: Files used in final output
- **Examples**: `assets/logo.png`, `assets/slides.pptx`, `assets/frontend-template/`
- **Use cases**: Templates, images, icons, boilerplate, fonts, sample documents
- **Benefits**: Separates output resources from documentation

---

## Skill Creation Examples

### Example: PDF Editor Skill

Query: "Help me rotate this PDF"

Analysis:
1. Rotating a PDF requires re-writing the same code each time
2. A `scripts/rotate_pdf.py` script would be helpful

### Example: Frontend Webapp Builder

Query: "Build me a todo app" or "Build me a dashboard"

Analysis:
1. Frontend webapp requires same boilerplate HTML/React each time
2. An `assets/hello-world/` template containing boilerplate would be helpful

### Example: BigQuery Skill

Query: "How many users have logged in today?"

Analysis:
1. Querying BigQuery requires re-discovering table schemas each time
2. A `references/schema.md` file documenting schemas would be helpful

---

## Guidelines

- **Avoid deeply nested references** - Keep references one level deep from SKILL.md
- **Structure longer reference files** - For files >100 lines, include TOC at top
- **Use imperative form** - Write instructions as commands, not descriptions
