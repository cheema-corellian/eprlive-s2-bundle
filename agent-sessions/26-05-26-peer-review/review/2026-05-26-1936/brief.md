# Peer review brief

## 1. Task summary

A previous engineer ("the original engineer") completed a "Path B" migration
on a no-build browser-only prototype called BRO V2 (Bulk Rate Optimizer):
they converted hand-rolled shell components to real
`@react-spectrum/s2` (S2) components delivered via `esm.sh`, while keeping
some surfaces hand-rolled because of S2's hard runtime requirements.

They documented this in `/home/cheema2/bro/BRO_V2_ENVIRONMENT_REPORT.md`
("the report") and explicitly asked for a senior frontend reviewer to
critique it. The review-request prompt is at
`/home/cheema2/bro/REVIEW_REQUEST_PROMPT.md`.

**I (Claude, the "primary" agent for this peer-review) acted as that senior
reviewer.** My output is `/home/cheema2/bro/BRO_V2_REVIEW.md` — that file
is what you (the reviewing agent) are peer-reviewing right now. You are
**not** reviewing the original migration; you are reviewing *my critique of
the original engineer's report*.

## 2. Scope of this review

Focus on:

- **Factual claims I make about S2, esm.sh, parcel-macros, react-aria, and
  S1.** Verify them. Several can be checked via `WebFetch` against the
  public CDNs (`esm.sh`, `cdn.jsdelivr.net`). I did this for the most
  load-bearing ones but I may have hallucinated specifics, especially
  around `react-aria` internals and the `continuePropagation()` API.
- **The technical recommendations I make in §4 ("What I'd do differently")
  and the prebuild plan in Q2.** Are they sound? Will they actually work?
  Are there obvious failure modes I waved away?
- **Whether my pushback on the original engineer's claims is fair.** Did
  I overreach? Did I miss anything the engineer got right that I treated
  as wrong?
- **Whether I missed risks the engineer actually understated, beyond the
  ones I called out in §5.**

Do NOT spend time on:

- Whether the migration *should have happened* (the user's prompt
  explicitly forbids "don't move off S2" arguments).
- Markdown formatting, prose tone, or section ordering.
- The original engineer's code itself, except where I cite specific
  `file:line` recommendations that may be wrong.

## 3. Repository context the reviewer needs

- **Runtime constraints (hard):** browser-only, no Node, no bundler, no
  build step. JSX is transpiled in-browser by `@babel/standalone@7.26.4`.
  Modules resolved via `<script type="importmap">` pointing at
  `esm.sh`. React is a single ESM copy pinned via importmap.
- **S2 package on npm/CDN:**
  - `@react-spectrum/s2@1.3.0` is the version in use.
  - The package ships exactly one CSS file: `page.css` (~680 B), which
    contains only `:where(:root, :host)` CSS variables — no atomic
    class rules.
  - The atomic-class-name → CSS-rule mapping is performed at the
    *consumer's* build by `unplugin-parcel-macros` (or Parcel's
    built-in equivalent). The Adobe S2 getting-started doc states
    this explicitly. There is **no** prebuilt atomic-CSS bundle
    published anywhere.
  - The `style/dist/` subpath contains only JavaScript
    (`style-macro.mjs`, `properties.mjs`, etc.), no CSS.
- **Collection components (`TableView`, `Menu`, etc.):** rely on
  `react-aria`'s collection builder. They throw "cannot be rendered
  outside a collection" at runtime in this prototype. The original
  engineer attributes this to macros + bundler doing build-time
  analysis. *I push back on this attribution in §1 of my review;
  please double-check whether my correction is correct.*
- **S1 vs S2:**
  - `@adobe/react-spectrum` (S1) ships per-component .css files via CDN.
    I verified `@react-spectrum/button@3.16.13/dist/` has
    `button.040d375e.css` (87 KB) and that `esm.sh/@react-spectrum/button@3.16.13?css`
    returns it directly with real class rules.
  - The user's prompt explicitly forbids "suggest moving off S2" but
    does want me to address it as an architectural alternative; I do
    so in §3 of my review.
- **Files of interest (all under `/home/cheema2/bro/`):**
  - `BRO_V2_ENVIRONMENT_REPORT.md` — what the engineer wrote
  - `REVIEW_REQUEST_PROMPT.md` — what the user asked me to do
  - `BRO_V2_REVIEW.md` — **my output, the document you are peer-reviewing**
  - `bro/components.jsx` — defines `Btn`, `Badge`, `NavMenu`,
    `Checkbox`, `TopNav`, `Stepper`. I cite specific lines in this
    file in §4 and §5 of my review.
  - `bro/HANDOFF.md` — the brief the original engineer worked from.
  - `kit_demo/index.html` — independent CDN demo used as a reference.
  - The `Bulk Rate Optimizer.html` entry file referenced in the
    report is **NOT present** in this workspace. I flagged this at
    the top of my review. Verify that I'm not missing it somewhere.

## 4. Files changed

I did not modify any code in this exercise. The only new file is the
review itself. Path:

- `/home/cheema2/bro/BRO_V2_REVIEW.md` — read this in full. It is the
  artifact under review.

Adjacent artifacts (for your validation):

- `/home/cheema2/bro/BRO_V2_ENVIRONMENT_REPORT.md` (what I reviewed)
- `/home/cheema2/bro/REVIEW_REQUEST_PROMPT.md` (the instructions)
- `/home/cheema2/bro/bro/components.jsx` (where my §4/§5 line citations point)
- `/home/cheema2/bro/bro/HANDOFF.md` (background)
- `/home/cheema2/bro/kit_demo/index.html` (reference CDN demo)

There is no git diff because the workspace is not a git repo.

## 5. What the primary agent is unsure about

These are the specific claims I'd most like you to challenge:

1. **§1 §4 critique — collection builder.** I claim the collection
   builder is a *runtime* algorithm (not macro-driven), and that the
   real error path is reference-equality mismatch between
   `react-aria-components` symbols loaded through different esm.sh
   subpaths. Is this correct? Could the original engineer's framing —
   "macros + bundler statically analyze the collection" — actually be
   the right description for some collection components?
2. **§1 §6 critique — `continuePropagation()`.** I claim `PressEvent`
   exposes `continuePropagation()` as the documented react-aria
   escape hatch. Please verify this method actually exists in
   `react-aria@3.48.0` (or near) and that I've described its semantics
   correctly. I'm less than 90% sure of the exact name and behavior.
3. **Q2 prebuild plan.** I outline a Vite + `unplugin-parcel-macros`
   prebuild step that emits the S2 atomic CSS, which the user then
   commits and `<link>`s. Is `build.cssCodeSplit: false` actually the
   right knob? Does the macro emit CSS for components that are
   *imported but not rendered*, or does it need to see them in JSX?
   If the latter, the "just import them" trick won't work.
4. **§3 — S1 still on CDN.** I claim S1's per-component CSS bundles
   exist on `esm.sh`/`jsdelivr` and load with real class rules. I
   verified this for `@react-spectrum/button@3.16.13`. Is it
   reasonable to extrapolate to "S1 works on CDN as a general path"?
   What S1 components would *not* work this way?
5. **§4 item 5 — `NavMenu` keyboard model.** I claim the hand-rolled
   `NavMenu` at `bro/components.jsx:234–276` is missing arrow-key
   navigation, focus trapping, Escape-to-close, etc. Please verify by
   reading the file directly — I'm right about what's *not* there, but
   I want to make sure I haven't missed a handler defined elsewhere
   (e.g. in `styles.css` via `:focus-visible`, or in a parent component).
6. **§5 B — high-contrast mode and the `<span role="checkbox">`.** I
   claim Windows High Contrast mode does not respect colors on styled
   spans, making the custom `Checkbox` invisible. Is this still true
   under modern `forced-colors: active` semantics? My knowledge here
   may be out of date.
7. **§5 E — dual-React risk under all-ESM.** I claim esm.sh can
   materialize two copies of `react-aria-components` if `?deps=` is
   inconsistent across S2 subpath imports. Verify by inspecting the
   actual esm.sh module graph for a typical importmap entry.

## 6. What to validate

- **Correctness of factual claims.** For each empirical assertion in my
  review, decide: confirmed, refuted, or unverifiable from public
  sources. Prioritize the seven items in §5 above.
- **Consistency with the prompt's constraints.** The user gave four
  explicit constraints (don't suggest Node-build-only fixes, don't
  suggest moving off S2, quote package versions / URLs, use the
  specified Markdown format). Did I violate any?
- **Completeness.** Did I miss any of the prompt's five sections or
  any of the six open questions in §8 of the original report?
- **Hallucination risk.** Any specific package name, file path, line
  number, API name, or CDN URL I cite that you suspect is wrong —
  call it out.
- **Risks I missed in §5.** The whole point of §5 ("risks the
  engineer minimized") was that motivated reasoning blinds the
  primary author. The same applies to me. What did I miss about my
  own recommendations?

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
2. If a claim depends on code you cannot see in the brief, open and read
   the file before stating the claim — or mark the finding as
   **low confidence**.
3. Prefer fewer, higher-signal findings over an exhaustive checklist.
4. Call out things the primary got *right* only when they are non-obvious.
5. WebFetch is fair game for verifying CDN claims (`esm.sh`,
   `cdn.jsdelivr.net`, etc.). Use it if you want to spot-check my
   empirical assertions.
