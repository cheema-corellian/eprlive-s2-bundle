# BRO V2 — Path-B Migration Review

> Reviewer: senior frontend engineer (React Spectrum 2).
> Scope: `BRO_V2_ENVIRONMENT_REPORT.md` (the engineer's report) and the
> codebase under `/home/cheema2/bro/`.
> Empirical checks below were re-verified against `esm.sh`,
> `cdn.jsdelivr.net`, and the Adobe S2 docs at the time of review.

A note before §1: the entry file `Bulk Rate Optimizer.html` is now
present and was reviewed directly. Every claim the report makes in §5
about the importmap, the Babel pin, and the mount-script poll has been
verified against the file. Citations to specific line numbers in the
sections below are to that file.

---

## 1. Factual accuracy of the report

**Verdict: largely correct. One overstatement, one outright wrong sub-claim,
and one missing nuance.**

### §3 — `style()` macro as the single root cause

**Verified correct.** I refetched `https://esm.sh/@react-spectrum/s2@1.3.0/page.css`
and confirmed it contains only `:where(:root, :host)`-scoped CSS custom
properties plus the `data-color-scheme` / `data-background` overrides —
no atomic class selectors. I also enumerated the package layout on
jsDelivr:

- `@react-spectrum/s2@1.3.0/page.css` (680 B) — root vars only
- `@react-spectrum/s2@1.3.0/style/dist/` — JS-only (`.mjs`/`.cjs`),
  no precompiled CSS
- `Button?css` on esm.sh returns the JS module, not a stylesheet (esm.sh's
  `?css` flag falls back to module output when there is no CSS to extract)

The Adobe official **Getting Started** guide
(`raw.githubusercontent.com/adobe/react-spectrum/main/packages/dev/s2-docs/pages/s2/getting-started.mdx`)
states explicitly that consumers must install `unplugin-parcel-macros`
(or a framework-equivalent) as a *dev dependency* and that "atomic CSS
has so much overlap between components, loading all CSS up front results
in smaller bundles" — i.e. the atomic CSS is *consumer-side build output*
by design, not something Adobe is ever going to ship as a static file.
So the answer to the prompt's question "is there a CDN distribution of
S2 that *does* ship the atomic CSS rules" is **no**, and there is good
reason to expect that to remain true. The report's §3 conclusion stands.

One nuance the report glosses: the report says esm.sh "strips the macro" —
this is misleading. esm.sh isn't doing anything special; the *npm tarball*
ships the macro untransformed, because the macro is supposed to run at
the *consumer's* build. esm.sh just serves what's on disk. Phrasing it
as "esm.sh stripped it" reads like an esm.sh bug; it isn't.

### §4 — Collection builder needs build-time analysis

**Verdict: half-right.** The report says the macros + bundler "statically
analyze the JSX collection at compile time and emit metadata." That's
overstated. The collection builder is a *runtime* algorithm in
`react-aria` — it works by rendering the children once into a fake
parent that captures them as a tree, then rebuilding the flat collection
on every re-render. It is *not* macro-driven.

The actual error is thrown by react-aria's `CollectionBuilder` when a
child collection component renders outside the collection's React
context — i.e. the "cannot be rendered outside a collection" message
comes from `createLeafComponent`'s context check, not from missing
build-time metadata. This is a *runtime context-boundary problem*,
not a missing-bundler-metadata problem.

**Hypothesis** (not verified — call this a 30-minute spike, not a
recommended fix): the failure under esm.sh may be that two copies of
`react-aria-components` get loaded through different `?deps=` query
variants on different S2 subpaths, so the `CollectionBuilder` context
the parent created lives in one copy's module scope and the child
leaf's context lookup lives in another. Worth investigating by
inspecting `esm.sh`'s materialized module graph and pinning every S2
subpath's `?deps=` to a consistent `react-aria-components` version
before fully writing off `TableView`. The engineer's pragmatic outcome
— "use plain `<table>`" — is still the right call for the BRO Step 2
grid given the time budget.

The report's claim that `Picker` "happens to work because its collection
is simpler" is also slightly off. `Picker` works because react-aria's
collection builder *does* support the dynamic-children path at runtime;
the static-analysis claim about `TableView` is what's wrong, not the
behavior of `Picker`.

### §5 — Babel-standalone module ordering

**Verified.** The 7.26.4 pin is at `Bulk Rate Optimizer.html:54` and
the same comment-citing-the-bug appears at `kit_demo/index.html:49–51`.
The mount script's poll at `Bulk Rate Optimizer.html:86–111` carries
an explicit comment acknowledging exactly the out-of-order risk the
report describes: *"text/babel + data-type=module scripts can execute
out of document order under Babel-standalone."* The engineer's
documentation matches the artifact.

The "not strictly in document order" diagnosis is also right. Inline
`<script type="text/babel" data-type="module">` tags are transpiled
**asynchronously** by Babel-standalone (it `await`s the source fetch
and the parse before injecting the resulting `<script type="module">`
into the DOM); the injected module scripts then enter their own load
graph and `await` `import` resolution. The order in which two module
scripts finish executing is not the order in which their original
`<script>` tags appeared in the document. This is a real Babel-standalone
quirk.

**Two corrections to my own first draft of this section, after a peer
review caught the error:**

- I originally recommended replacing `window.X` globals with native ES
  `import` statements between `.jsx` files. **That doesn't work in this
  runtime.** Babel-standalone only transpiles content inside
  `<script type="text/babel">` tags. When a Babel-transformed module
  does `import {X} from "./bro/Y.jsx"`, the *browser*'s module loader
  fetches `./bro/Y.jsx` raw and parses it as JS — the JSX inside is a
  syntax error. The only way native imports between BRO files would
  work is if every `.jsx` were precompiled to plain `.js` once and
  committed (a one-time author-side prebuild similar to Q2). So the
  `window.X` glue isn't a stylistic miss; it's a forced workaround
  given the constraint that Babel-standalone owns transpilation.
- That said, the lazy-lookup workaround the engineer applied (the
  Proxy / function-forwarder at the top of consumer files) encodes a
  hidden runtime invariant ("`window.X` exists by render time") with
  no failure indicator. If a future edit moves a render earlier in the
  load sequence, the page silently breaks. Mitigations that *do* work
  in this runtime:
  - Add a 5-second timeout to the dependency-poll in the entry HTML
    that logs which globals are still missing, so the failure mode is
    a visible diagnostic rather than a blank screen.
  - Or commit to a one-time prebuild of all `.jsx` → `.js` (small
    Vite project, same fixture as Q2 below) and switch the entry HTML
    to load plain `<script type="module">` files with native `import`.
    That eliminates the `window` glue, the poll, the Babel-standalone
    transpile cost, and Q2's CSS-prebuild fixture would compose with
    it.
- `data-plugins` and `?bundle` would not help here; the bug is timing,
  not parser configuration. Skip both.

### §6 — `onPress` doesn't expose DOM event semantics

**Mostly right, but the engineer is wrong about there being no
documented react-aria escape hatch.** The `PressEvent` does expose
`continuePropagation()` (which signals: do *not* let `usePress` swallow
the underlying React synthetic event). That's not the same as a
`stopPropagation` you can call on the event — but it's the documented
react-aria mechanism for taking back control of bubbling. For the
specific case in `bro/variant-2-stacked.jsx`, the engineer's wrapper-
`<span onClick={(e) => e.stopPropagation()}>` is fine; it's terse and
local. But the report's framing ("react-aria's press event passes a
PressEvent, not a DOM event, so there's no `stopPropagation`") leaves
the reader thinking there is no react-aria affordance at all. There is
— it's `continuePropagation()` — and it would be worth a one-line
comment at the wrapper site pointing future maintainers at it so they
don't reinvent the workaround.

---

## 2. The six open questions

### Q1 — Is the §3 cost acceptable?

**Push back on the framing.** This is the question that decides whether
Path B was worth doing at all. The answer the engineer is implicitly
asking the reviewer to validate is *yes, behavior > visuals, ship it*.
I half-agree:

- **The wins are real but partial.** Real S2 `Button`/`ActionButton`
  gives you correct focus management, correct ARIA, correct touch-press
  semantics, and correct `isDisabled` handling. Those are not nothing.
  They are also things a competent hand-rolled `Btn` could ship with
  ~20 lines of `useFocusRing`/`usePress` from `react-aria-components`
  directly. The cost of running the *real* S2 component is mostly the
  cost of importing `@react-aria/utils`'s focus management for free
  rather than reimplementing it.
- **The losses are non-trivial.** A `Btn` that looks like a 2002 OS
  button next to a hand-rolled `Stepper` styled with our tokens is
  *worse* than a 100% hand-rolled set that all looks like our tokens.
  Visual inconsistency at the chrome layer trains the user's eye to
  ignore that surface, which is the opposite of what we want from a
  design system.

So my actual recommendation: **make the S2 components look right via a
prebuilt-CSS approach (Q2) — that's the missing leg of the stool.** If
you can't, fall back to hand-rolled, because the current state is
visual-debt-shaped: the user *sees* the inconsistency every time they
open the page.

### Q2 — Ship the macro output as a static asset?

**Yes, do this. It's the only path that actually closes the loop.**

Concrete plan:

1. In a sibling repo (or even a temp `cd /tmp/s2-prebuild`), run:
   ```
   npm create vite@latest s2-prebuild -- --template react
   cd s2-prebuild
   npm install @react-spectrum/s2 unplugin-parcel-macros
   ```
2. Create a fixture source file that *actually renders* every S2
   component BRO uses, in every variant + size + state combination it
   uses them in: `<Button variant="accent">…</Button>`,
   `<Button variant="secondary" fillStyle="outline">…</Button>`,
   `<ActionButton>…</ActionButton>`, every `Badge variant=`, `Provider`,
   `Picker`, `InlineAlert`, etc. **Imports alone are not safe** —
   `@react-spectrum/s2`'s `package.json` declares
   `sideEffects: ["*.css"]`, which means Vite/Rollup may tree-shake
   imported-but-unused component modules and never run the macro on
   them. Render the components (in a single never-mounted JSX
   expression, or actually mount them in a fixture page) so the
   bundler keeps them.
3. Configure `vite.config.js` per the Adobe S2 styling doc
   (https://react-spectrum.adobe.com/s2/styling.html): install the
   macro plugin (`@parcel/macros` via `unplugin-parcel-macros` or its
   Vite-specific equivalent), wire it ahead of `@vitejs/plugin-react`,
   and follow Adobe's documented Rollup output configuration for
   single-bundle CSS. `cssCodeSplit: false` is a *simplification* worth
   trying but is not the documented path; treat the Adobe doc as the
   source of truth.
4. `npm run build`. The resulting `dist/assets/*.css` is the atomic
   stylesheet. It will be ~50–200KB depending on coverage.
5. **Verify the emitted CSS contains atomic rules** for every
   component class BRO uses — grep for a few expected selectors
   (`._Le13`-style hashes from a known `Button accent` class string,
   etc.). If a component you imported but didn't render is missing,
   add a render of it to the fixture and rebuild.
6. Copy `dist/assets/*.css` into `/home/cheema2/bro/bro/s2-prebuilt.css`,
   commit it, and `<link>` it from `Bulk Rate Optimizer.html` *after*
   `page.css` (so the atomic rules override correctly).
7. Document the regeneration step in the report — this is a static
   asset, but it's a *generated* one. If the package version changes
   or BRO adds a new S2 component, the fixture must include it and the
   CSS must be re-emitted.

This is the **single highest-value change** the engineer could make
post-handoff. It would convert ~30 unstyled S2 buttons into properly
themed buttons in one stroke, without violating the "no Node at runtime"
constraint (this is a one-time author-side prebuild).

### Q3 — Move to a single-file architecture?

**Re-frame.** I originally said "no, use ES imports between files
instead" — but per Finding 1 from my own peer-review, native `import`
chains between `.jsx` files don't work in a Babel-standalone runtime
(the browser fetches the .jsx file raw and chokes on JSX syntax). So
the real choice is narrower:

1. **Stay multi-file with `window.X` globals** (status quo). Add a
   poll-timeout diagnostic and accept the fragility.
2. **Collapse to one inline `<script type="text/babel" data-type="module">`**
   (the kit-demo pattern). Eliminates the ordering hazard entirely.
   The 700-line inline script is uglier and harder to diff, but
   it's a real option if the `window` glue keeps biting.
3. **One-time prebuild all `.jsx` → plain `.js`.** Run a Vite build
   once on the BRO files themselves (separate from the Q2 CSS
   prebuild), commit the output `.js` files, and ship them as plain
   `<script type="module">` with native `import` chains. Eliminates
   Babel-standalone entirely.

I'd default to (3) once Q2 is in flight, since the Vite project to
generate the CSS bundle is half the cost of also emitting compiled
modules. (1) is the path of least resistance for the next sprint;
(2) is a forcing-function option if a third engineer hits the same
ordering bug.

The original Q3 lift-is-small claim assumed ES imports would just
work; they don't. Withdraw that and substitute the trichotomy above.

### Q4 — Is `Picker` enough for the variant `<select>`?

**Yes, but only if you do Q2 first.** Picker functionally works on CDN
(the report cites the kit's experience and that matches my knowledge of
the collection-builder behavior for Pickers). Without Q2, it'll render
as an unstyled `<button>` plus a popover with no surface treatment —
strictly worse than the native `<select>` which at least inherits the
user's OS chrome. So: native `<select>` until prebuilt CSS lands, then
switch to `Picker`.

Caveat: `Picker`'s S2 popover positioning **does** rely on some CSS in
the atomic bundle (its `min-width: var(--s2-picker-popover-min-width)`
etc.). Without Q2 the popover will be unsized and may render at 0×0 in
some screens. Verify visually after the swap.

### Q5 — Swap `Avatar`?

**No, follow the kit's lead.** The kit's avatar is a `<div>FK</div>` for
the exact reason the engineer cited: S2's `<Avatar>` is built around
`src` (image URL), not text initials. The S2 docs are explicit on this:
`Avatar` has a required `src` prop. There's no `name`/`initials` slot.
Forcing it would mean either (a) writing an off-screen `<canvas>` to
rasterize the initials to a data URL, or (b) wrapping a styled `<div>`
in `<Avatar src={transparent1pxGif} />` and overlaying initials — both
silly. Keep the styled `<div>`.

### Q6 — Long-term position on `TableView`?

**Re-frame the question.** This isn't "do we move off the in-browser
runtime?" — it's "is the BRO Step 2 grid ever going to be a
TableView?" The Step 2 grid is doing six different things across six
variants (pinned inspector, variance canvas, pivot matrix, etc.) — none
of those are `TableView`-shaped UIs. They're closer to spreadsheets,
canvases, and bespoke layouts. Even on a full Vite build,
`TableView` would be a poor fit for most of them.

So my recommendation: don't tie "would we ever need TableView?" to
"would we ever need a real build?". The Vite-build decision should be
driven by whether the *prebuilt CSS* (Q2) is keeping pace with the S2
component surface BRO is using, *not* by the `TableView` question
specifically. If you do eventually need real virtualized tables in
production BRO, that's the moment to revisit — and at that point you'd
be moving off the prototype runtime anyway because production needs
SSR, code-splitting, etc.

---

## 3. Architectural alternatives the engineer didn't consider

### `@adobe/react-spectrum` (S1) instead of S2

**Verified: S1 actually ships per-component CSS via CDN.** I checked
`https://cdn.jsdelivr.net/npm/@react-spectrum/button@3.16.13/dist/` —
it contains `button.040d375e.css` (87.49 KB), real Spectrum button
styling, not vars. `https://esm.sh/@react-spectrum/button@3.16.13?css`
returns that CSS directly with class rules like `.ntVziG_spectrum-Button`.
`@react-spectrum/provider@3.10.0/dist/` ships `typography.a20446f2.css`
(4.24 KB) and `vars.8344a1cc.css` (3.6 KB) similarly.

So **S1 is the version that actually works in a no-build runtime today**,
because its build is per-package CSS-as-side-effect, not a
consumer-side macro.

The user's review-request prompt says "Don't suggest moving off S2."
I'll honor that here, but flag it as the elephant: **the migration
target was structurally a worse fit for the constraint than the
previous-gen alternative.** If the Path-B brief was written before
anyone verified that S2's macro pipeline is consumer-build-only, that
brief contained a hidden mistake. Worth raising with whoever wrote
HANDOFF.md.

### Hosted "S2 styles bundle"

Not to my knowledge. The Adobe team's stated position (per the getting-
started doc) is that atomic CSS is consumer-build output by design.
Community-built ones are unlikely because (a) they'd be tightly version-
coupled to one S2 release and (b) the only way to produce one *is* the
Q2 prebuild step, so there's no community advantage. **Conclusion: no
hosted bundle exists; if you want one, you have to make it. See Q2.**

### Server-side `npx @react-spectrum/s2-cli build-css`

There is **no `@react-spectrum/s2-cli`** package on npm — I checked. The
prompt asks about it speculatively. The closest real thing is what Q2
describes: a Vite build with the macro plugin, then copy the CSS out.
That's the actionable version of the same idea. Recommend doing exactly
that.

### Multi-file `.jsx` with `window`-globals vs single-file inline

Already addressed in Q3. Short version: the `window` glue is *forced*
by Babel-standalone's not-transpiling-imports rule, not a stylistic
miss. To remove it you have to either collapse to a single inline
script (kit-demo pattern) or pre-compile the `.jsx` files to plain
`.js` so native module imports work. There's no in-runtime way to get
clean ES imports across separately-loaded `.jsx` files.

---

## 4. What I'd do differently

In priority order. File-specific where possible.

1. **Prebuild the S2 atomic CSS, commit it, link it.** See Q2 for the
   step-by-step. Single highest-value follow-up. Outputs: a new
   `bro/s2-prebuilt.css` file referenced from the entry HTML.
2. **Harden the `window`-globals pattern OR commit to a one-time
   prebuild — but don't try to mix native ES imports with the
   Babel-standalone setup** (see Q3 / Finding 1 of the peer review).
   Two paths:
   - *Cheap (this sprint):* the poll at `Bulk Rate Optimizer.html:86–111`
     calls `requestAnimationFrame(tryMount)` indefinitely if any
     dependency is missing — no timeout, no diagnostic, just a blank
     screen forever. Add a counter that bails after ~300 frames (~5 s
     at 60 fps) and `console.warn`s a `{name: !!window[name]}` map of
     which globals are still falsy, so the failure mode is a console
     diagnostic instead of silent hang. ~10 lines of code.
   - *Right (next sprint):* run the same Vite build that produces
     Q2's CSS to also emit compiled `.js` modules for every BRO
     `.jsx` file. Ship those with native `<script type="module">`
     and native `import`, drop Babel-standalone entirely, drop the
     `window` glue and the poll.
3. **Fix the `NavMenu` keyboard model.** `bro/components.jsx:259–272` —
   the popover items have `tabIndex={0}` (good) but no `ArrowUp`/
   `ArrowDown`/`Home`/`End`/`Escape` handlers, and no focus
   management when the popover opens (focus stays on the trigger;
   the user must Tab through the page to reach items). The WAI-ARIA
   Authoring Practices for menus require all of these. S2's
   `MenuTrigger` gives you this for free; the hand-rolled one ships
   without it. *This is the single biggest accessibility regression
   in the migration.* Note: `:focus-visible` styling on the trigger
   and items IS already present at `bro/styles.css:53` and `:88` —
   visible focus is fine, it's the keyboard-nav behavior that's
   missing.
4. **Consider adding `aria-controls` on the `NavMenu` trigger** at
   `bro/components.jsx:247–256`. Today: `aria-haspopup="menu"` and
   `aria-expanded` are set. WAI-ARIA APG lists `aria-controls` as
   *recommended* but not strictly required for menubuttons — JAWS in
   particular uses it for "go to menu" navigation. S2's real
   `MenuTrigger` sets it. Low-risk addition.
5. **Document the `onPress` ↔ `continuePropagation()` escape hatch**
   at the wrapper-span site in `bro/variant-2-stacked.jsx`. A one-line
   comment will save the next person 20 minutes of grepping. (Verify
   the exact method name in `react-aria@3.48.x` before committing the
   comment; my confidence on the API name is medium, not high.)

---

## 5. Risks the engineer minimized or missed

**Verdict: the report is honest about the visible risks (S2 looks ugly,
TableView is out, etc.) and quietly underweights the invisible ones —
specifically accessibility regressions on the hand-rolled components
that *replaced* real S2 components.**

### A. Accessibility regressions on the hand-rolled `NavMenu`

The report says `NavMenu` already has full ARIA (`role="menu"`/
`menuitem"`/`aria-haspopup`/`aria-expanded`/`aria-current="page"`).
Looking at `bro/components.jsx:234–276`:

- ✅ `role="menu"` and `role="menuitem"` are present.
- ✅ `aria-haspopup`/`aria-expanded`/`aria-current` are present.
- ❌ **No keyboard navigation inside the menu.** Arrow keys do nothing;
  Escape doesn't close. (See item 3 in §4 above.)
- ❌ **No focus management when the popover opens.** When the user
  clicks the trigger, focus stays on the trigger; the popover items
  are reachable only by Tab — which means the user tabs through every
  intervening element on the page. S2's `MenuTrigger` traps focus
  inside the popover; the hand-rolled one doesn't.
- ➖ **No `aria-controls` link** between trigger and popover —
  recommended by APG, not strictly required.
- ✅ `:focus-visible` styling IS present on both trigger
  (`bro/styles.css:53`) and items (`:88`). My first-draft critique
  claimed it was missing; that was wrong. The visible focus indicator
  is fine; it's the keyboard-nav semantics that aren't.

Calling this "full ARIA" is still an overclaim. **`NavMenu` is the
most accessibility-fragile component in the migration** *because of
the missing keyboard model*, and the report frames it as
"already correct."

### B. High-contrast mode

Real S2 `Button` ships with `@media (forced-colors: active)` rules.
Hand-rolled `Btn` (when used as a fallback) and the hand-rolled
`Checkbox` / `NavMenu` will not. In Windows High Contrast mode,
modern browsers replace `color`/`background-color`/`border-color` on
any element with system colors at paint time — so the
`<span role="checkbox">` in `bro/components.jsx:124–133` won't be
*invisible* (correcting my first-draft claim, which overstated this),
but its appearance is determined by browser defaults for an inline
span, not by any rule designed for a checkbox. The risk is that the
"checked" state — currently signaled by a colored fill and a check
mark — may collapse to a forced-color background with no visible
indication of state, or worse, identical visuals in checked and
unchecked states. This is testable in 5 minutes by toggling
`forced-colors: active` in Chrome DevTools' Rendering tab. **Test
this and add an explicit `@media (forced-colors: active)` rule with
system colors** (e.g. `border: 1px solid CanvasText; background:
Highlight when .checked`) — or replace the `<span>` with a native
`<input type="checkbox">`, which the browser handles correctly in
forced-colors automatically. This is a WCAG 2.1 AA risk worth
de-risking now rather than discovering during a customer
accessibility audit.

### C. The "real S2 with broken CSS" hybrid is genuinely worse than
either pole

The report frames it as a wash — "we got correct ARIA, lost styling."
In practice, an unstyled S2 button next to a styled hand-rolled
`Stepper` is *visually disorienting*: the user can't tell what's
clickable and what isn't, because their training (Spectrum visual
language) doesn't apply. Either commit to making the S2 components
look right (Q2 prebuild) or revert to hand-rolled. The middle state is
the bad one. The report's "yes the prototype works" framing skips
this.

### D. The `window.X` lookup pattern is more fragile than the report
says

The report calls it "non-obvious"; it's actually a load-bearing
runtime invariant with no failure indicator. If a future edit moves
a `<Btn>` render into an `useLayoutEffect` that fires before the poll
clears, the page silently breaks. If someone adds a new file (say,
`variant-7-…jsx`) and forgets to update the dependency-poll list in
the mount script, the page hangs on a blank screen forever. There's
no error, no log, no "expected X by now" diagnostic — `requestAnimationFrame`
just keeps firing.

Mitigation: do the Q3/§4-item-2 refactor to native ES exports. The
fragility goes away.

### E. The dual-React risk is still present even in the all-ESM world

The report waved this off because UMD React was removed. But esm.sh
has its own gotcha: if S2 subpaths are resolved via *slightly
different* `?deps=` query parameters, esm.sh may materialize them
with two copies of `react-aria-components`, which have their own
React-context refs — and any cross-component context lookup (the
collection-builder failure I described in §1 §4, also `Provider`-to-
descendant context, etc.) silently breaks.

**Looking at `Bulk Rate Optimizer.html:33–50`, this isn't a present
risk in BRO today.** Every S2 component subpath uses
`?deps=react@18.3.1,react-dom@18.3.1` consistently; the two icon
subpaths use `?deps=react@18.3.1` only (icons don't need react-dom,
so this is fine). The pattern matches `kit_demo/index.html`.

The risk to flag for future maintainers: when adding new S2 entries
to the importmap (e.g. swapping the native `<select>` for `Picker`
per Q4), keep `?deps=` byte-identical with the existing entries.
A typo here is the kind of thing that produces a page that "mostly
works" with one component subtly broken.

### F. Babel-7.26.4 + esm.sh re-transpiling on every load

Worth mentioning: this prototype transpiles ~13 `.jsx` files in the
browser on every refresh. The TTI cost is non-trivial (~1–2s on a
mid-range machine). For demo / stakeholder review that's fine; for any
sustained UX testing it's a real friction. Q2's prebuild approach does
not help here — only a real bundler does. Acceptable for a prototype,
but flag it before someone runs usability tests on this build.

### G. The importmap is narrower than HANDOFF §7 anticipated

`Bulk Rate Optimizer.html:33–50` only declares import-map entries for
the S2 components actually in use today: `Provider`, `Button`,
`ActionButton`, `Badge`, and two icons (`HelpCircle`, `Bell`). HANDOFF
§7 listed a fuller starting set (`Picker`, `Dialog`, `DialogTrigger`,
`InlineAlert`, `Checkbox`, etc.) — those entries are absent because
those components weren't ultimately adopted in the migration.

Implication: any of the still-open follow-ups that adds a new S2
component (Q4's `Picker` swap, Q5's `Avatar` consideration, the
`MonthPickerModal` → `DialogTrigger` swap noted in HANDOFF §6) needs
**two** coordinated edits — the import statement in the consuming
`.jsx`, and a new entry in the importmap. Forgetting the importmap
edit produces a runtime `Failed to resolve module specifier` error
that's specific enough to be obvious; not a fragility risk, but worth
documenting in a comment at the top of the importmap block so the
next contributor knows the pattern.

---

## Summary recommendation

The report is well-written, honest about the macro problem, and
correct about the root cause. The migration as shipped is *defensible*
but in a weird middle state where the S2 wins are partial (real ARIA,
no real styling) and the hand-rolled components quietly lost some
keyboard accessibility (not focus styling — that's intact) that they
would have gained from S2. The path forward is:

1. Prebuild the S2 atomic CSS and commit it. *Closes the styling gap.*
   Requires actually rendering each component in the fixture, not just
   importing it (see Q2 step 2).
2. Add a poll-timeout diagnostic for the `window` glue *now*; plan a
   one-time prebuild of `.jsx` → `.js` *next* so Babel-standalone and
   the `window` poll both go away. (Native ES imports between the
   current `.jsx` files don't work — Babel-standalone can't transpile
   imported files. See §1 §5 of this review.)
3. Fix the `NavMenu` keyboard model and focus management. *Fixes the
   real accessibility regression the migration introduced.*
4. Test the custom `Checkbox` in forced-colors mode and add an
   explicit `@media (forced-colors: active)` rule, or swap to a native
   `<input type="checkbox">`.

In that order. Item 1 is a half-day with verification. Item 2's cheap
half (timeout) is 15 minutes; the prebuild half is half a day. Item 3
is half a day if you do it properly (probably easier to lift
react-aria's `useMenu`/`useMenuItem` directly than to handroll the
whole WAI-ARIA pattern). Item 4 is 15 minutes of testing plus a small
CSS rule.

---

## Revision note

This document was peer-reviewed by a second agent after the first
draft. Five findings were applied as corrections:

- **§1 §4** — softened over-specified internal-symbol names in the
  collection-builder explanation; reframed the esm.sh duplicate-module
  hypothesis as a spike, not a recommendation.
- **§1 §5 / Q3 / §4 item 2** — withdrew the "use native ES imports
  between `.jsx` files" recommendation. Babel-standalone only
  transpiles content inside `<script type="text/babel">` tags;
  imported files are fetched raw by the browser and break on JSX.
  Replaced with a trichotomy: keep `window` glue + diagnostics,
  collapse to single-file, or prebuild `.jsx` → `.js`.
- **§3 Q2** — added the explicit warning that `sideEffects: ["*.css"]`
  permits tree-shaking of imported-but-unrendered S2 modules; updated
  the fixture step to actually render the components, plus a CSS-
  verification step.
- **§4 items 3, 6 / §5 A** — removed false claims that `NavMenu` had
  no `:focus-visible` styling and that the indeterminate `Checkbox`
  rendered empty. Both are already handled in `bro/styles.css:53`,
  `:88`, `:239`, `:240`.
- **§5 B** — softened the "checkbox is invisible in high-contrast
  mode" claim, which overstated modern forced-colors behavior.
  Replaced with a testable risk and a concrete mitigation.

A subsequent pass was made after the entry HTML
(`Bulk Rate Optimizer.html`) was added to the workspace:

- **Preamble** — removed the "file missing" caveat; the file is now
  reviewable directly.
- **§1 §5** — replaced inferential citations of the kit demo with
  direct citations to `Bulk Rate Optimizer.html:54` (Babel pin) and
  `:86–111` (mount-script poll). The poll's own inline comment
  confirms the report's out-of-order claim verbatim.
- **§4 item 2** — pointed the timeout-diagnostic recommendation at
  the exact lines (`Bulk Rate Optimizer.html:86–111`) and made the
  fix more concrete (~10 lines, count frames, `console.warn` a map
  of missing globals).
- **§5 E** — refuted the present-codebase version of the
  inconsistent-`?deps=` risk: the importmap at
  `Bulk Rate Optimizer.html:33–50` is consistent. Retained the risk
  as guidance for future maintainers adding new entries.
- **§5 G (new)** — flagged that the importmap is narrower than the
  HANDOFF §7 starting set; future S2 component adoption requires
  coordinated importmap + component-file edits.
