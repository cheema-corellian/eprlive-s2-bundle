# Review request: BRO V2 React Spectrum 2 migration in a no-build runtime

## Your role

You are a senior frontend engineer with deep expertise in React Spectrum 2
(S2), Adobe's design system. You're being asked to review another engineer's
analysis of a migration they completed, identify anything they got wrong or
missed, and propose alternative or additional approaches.

You should be opinionated. The engineer has explicitly asked for a second
set of eyes — not validation.

## The situation

A prototype called "BRO V2" (Bulk Rate Optimizer) needed to be migrated
from hand-rolled components to real React Spectrum 2 components. The
prototype runs in a constrained browser-only runtime — no Node, no
bundler, no build step. The previous engineer completed what they
could and wrote a comprehensive report documenting:

- The differences between this runtime and a standard S2 production build
- Why certain S2 components (notably `TableView`, `Menu`, and visually
  everything) don't work as expected
- What they migrated, what they kept hand-rolled, and the workarounds
  they applied
- Six open questions they explicitly want a reviewer's input on

## What's attached

1. **`BRO_V2_ENVIRONMENT_REPORT.md`** — the report you're reviewing. Start here.
2. **`Bulk Rate Optimizer.html`** — the entry point. Shows the importmap,
   Provider mount, and the dependency-poll mount script.
3. **`bro/components.jsx`** — the S2 wrapper layer (`Btn`, `Badge`, `TopNav`)
   and the hand-rolled `Icon`/`NavMenu`/`Stepper`. Contains the lazy-lookup
   workaround for the module-ordering problem.
4. **`bro/HANDOFF.md`** — the original migration brief the engineer worked
   from. Useful for judging whether they interpreted the constraints correctly.
5. **`kit_demo/index.html`** — the EPRLive design system's *own* CDN demo.
   Independent confirmation of the runtime constraints.
6. **`bro/BRO_V2_MIGRATION.md`** — the Path-A migration playbook that was
   completed before Path-B. Full migration arc.
7. **`bro/tokens.css`** and **`bro/styles.css`** — the CSS doing the actual
   visual work today.

## What we want from you

Produce a written review. Be specific. Cite file:line where useful.
Address at minimum:

### 1. Factual accuracy of the report

- Is §3's claim correct that S2's `style()` macro is the single root cause
  of the styling gap? Is there a CDN distribution of S2 that *does* ship
  the atomic CSS rules — maybe under a different package name (e.g.
  `@adobe/react-spectrum`, `@react-spectrum/s2-style`, a `.css` subpath
  we missed)?
- Is §4 correct about the collection builder requiring build-time analysis?
  Or is there a runtime workaround (e.g. flattening children manually
  before passing to `<TableView>`) we missed?
- Is §5's diagnosis of Babel-standalone module ordering correct, or is
  there a more idiomatic fix (e.g. `data-plugins`, a different transpiler,
  `<script type="module">` with esm.sh's `?bundle` parameter)?
- Is §6 accurate that S2's `onPress` doesn't expose DOM event semantics?
  Is there a documented way to get `stopPropagation` from react-aria?

### 2. The six open questions

The report ends with six explicit reviewer-input questions in §8.
Address each one with a recommendation. Be willing to push back on the
framing if you think the question is wrong.

### 3. Architectural alternatives the engineer didn't consider

Specifically:
- Could the project use `@adobe/react-spectrum` (S1) instead of S2 to
  sidestep the macro problem entirely? What's the visual/feature
  delta we'd accept?
- Is there a hosted "S2 styles bundle" (Adobe-published or community-built)
  that could be `<link>`-loaded as a stylesheet to make the existing S2
  components render correctly without us building anything?
- Would a server-side render approach work — even one as primitive as
  running `npx @react-spectrum/s2-cli build-css` on the user's machine
  once and committing the output?
- Is the multi-file `.jsx` structure with `window`-based cross-file
  references defensible, or should this collapse to a single inline
  `<script type="text/babel" data-type="module">` like the kit demo does?

### 4. What you'd do differently

Not "what would have been ideal in a different universe" — what you
would change in this codebase, today, given the same hard runtime
constraints (no Node, no bundler, browser-only). Concrete file-level
recommendations preferred.

### 5. Risks the engineer minimized or missed

The report is written by someone who just spent hours making this work.
They have motivated reasoning to declare it "good enough." Where are
they understating risk? Things to consider: accessibility regressions
from the unstyled S2 components (focus rings? high-contrast mode?),
keyboard-nav semantics in the hand-rolled `NavMenu`, the fragility of
the `window.X` lookup pattern, the visual inconsistency between real
S2 and hand-rolled neighbors in the same screen.

## Constraints on your review

- **Don't suggest fixes that require a Node.js build step on the user's
  machine** as the *only* option. The user explicitly does not have one.
  You can suggest a one-time prebuild step IF you also describe how the
  output gets back into the project (commit the CSS as a static asset, etc).
- **Don't suggest moving off S2.** The Path-B migration was a deliberate
  choice; if you think it was wrong, say so explicitly in §3, but don't
  weave it through every other answer.
- **Quote specific package versions, CDN URLs, and S2 component names**
  when you make claims. The engineer verified everything with `fetch()`
  calls from the live browser — verify yours too if you can.

## Format

Plain Markdown. Headings matching the sections above (1–5). Lead each
section with a one-sentence verdict ("Largely correct, but missed X" /
"Wrong — the actual issue is Y" / "Agree, with one caveat"). Detail follows.
