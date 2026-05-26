# BRO V2 — Path B Handoff: convert to real React Spectrum 2 via esm.sh CDN

## Why this doc exists

You're picking up an in-progress migration. **Path A** (token alignment + shell layout per `bro/BRO_V2_MIGRATION.md`) is **complete**. The user has now chosen **Path B**: convert the prototype from "hand-rolled S2-token-consuming components" to "real `@react-spectrum/s2` components delivered via esm.sh", matching the reference CDN demo the design system itself ships.

Read this doc end-to-end before touching any file. It captures every trap the previous agent stepped on or anticipated.

---

## 1. Project at a glance

- **Project name:** BRO V2 (Bulk Rate Optimizer)
- **Domain:** EPRLive — collective-bargaining benefit-remittance SaaS. BRO is the bulk-edit workflow for rate lines across many agreements at once.
- **Surface:** Single web page that walks a chapter admin through 3 steps — Scope → Edit Rates → Review & Save → Success.
- **Architecture today (in-browser Babel, no bundler):**
  - Entry: `Bulk Rate Optimizer.html` (project root)
  - All code is in `bro/` as plain `.js` / `.jsx` files loaded as separate `<script>` tags.
  - **React 18.3.1 UMD** (`react.development.js` + `react-dom.development.js`) gives non-module Babel scripts access to `window.React`.
  - **Babel standalone 7.29.0** auto-transpiles every `<script type="text/babel" src="…">` at runtime, in source order.
  - No TypeScript. No bundler. No package.json. No `@react-spectrum/s2` installed.
  - Components communicate via `window.X` globals (e.g. `window.BroApp`, `window.BRO_DATA`, `window.Icon`, `window.Btn`). The mount script polls `requestAnimationFrame` until every expected global exists, then renders.
- **Variant system:** Step 2 ("Edit Rates") has **6 alternative UIs** — pinned inspector, stacked benefits, variance canvas, pivot matrix, query bar, copilot — each in its own `variant-N-*.jsx` file, each exporting `window.VariantXxx`. The user switches between them with a tweakable `variant` key. Treat these as **custom S2 components** per the official skill — they're not 1:1 mappings to any S2 primitive.

## 2. What's already done (Path A)

| Area | Status | Where |
|---|---|---|
| Tokens migrated to EPRLive Spectrum DS (raw Spectrum 2 scales + semantic roles) | ✅ | `bro/tokens.css` |
| Legacy `--epr-*` token aliases mapped to new tokens (so existing inline styles keep working) | ✅ | `bro/tokens.css` §9 |
| Top-bar-only shell (64px, 32px logo, no left rail, no global search) | ✅ | `bro/components.jsx` `TopNav`; `bro/styles.css` `.bro-topnav*` |
| Three grouped nav dropdowns (Reporting / Funding / Account) — hand-rolled with menu semantics | ✅ | `bro/components.jsx` `NavMenu`, `TopNav` |
| Pre-hydration `data-color-scheme` script reading `eprlive-color-scheme` from `localStorage` | ✅ | `Bulk Rate Optimizer.html` `<head>` |
| `aria-label` on every icon-only button + the variant `<select>` | ✅ | shell, modal close, pattern inspector close, etc. |
| Larger logo asset (`bro/epr_logo_sm.svg`) copied from new design system | ✅ | `bro/epr_logo_sm.svg` |

**The user is happy with the look** post-Path A. Path B is about replacing hand-rolled HTML primitives with the actual `@react-spectrum/s2` components, not about visual redesign. **Do not redesign.**

## 3. Path B goal in one sentence

Convert the entry to ESM + importmap + module-mode Babel (mirroring the EPRLive design system's own CDN demo at `/projects/9d0248a5-0266-42e7-b5ef-21edca0635c3/ui_kits/web_app/index.html`), wrap the app in real `<Provider>`, and replace shell-level chrome primitives (`Btn`, `Badge`, the shell `TopNav`, the modal, the form inputs in dialog forms) with real S2 components — while keeping the 6 variant editors as **custom components built on S2 tokens**, which is exactly what the skill's *Creating Custom Components* guide describes.

## 4. Authoritative references — read these BEFORE editing

| Reference | Why it matters | Path |
|---|---|---|
| **Migration playbook** (already followed for Path A; informs Path B) | Spells out the shell pattern (top-bar-only, three `MenuTrigger`s, etc.) and the conformance checklist | `bro/BRO_V2_MIGRATION.md` |
| **EPRLive CDN demo (THE reference implementation for Path B)** | Real, working esm.sh + importmap + S2 page.css + Babel-7.26.4 prototype. Copy its `<head>`, importmap, and `Provider` mount pattern verbatim where possible. Note its **caveat comments** — they document which S2 components don't work via CDN. | `/projects/9d0248a5-0266-42e7-b5ef-21edca0635c3/ui_kits/web_app/index.html` |
| Companion CSS for the CDN demo | The kit's own page-level CSS — useful for layout patterns | `/projects/9d0248a5-0266-42e7-b5ef-21edca0635c3/ui_kits/web_app/kit.css` |
| Full Vite kit (production S2; **not** what we're using, but useful for component patterns) | Shows the canonical AppShell with real `MenuTrigger`/`Menu`/`Avatar`. Read for *structure*, not for imports. | `/projects/9d0248a5-0266-42e7-b5ef-21edca0635c3/ui_kits/web_app_s2/src/AppShell.tsx` |
| Design system README + colors_and_type.css | Conventions, token names, casing rules | `/projects/9d0248a5-0266-42e7-b5ef-21edca0635c3/README.md`, `…/colors_and_type.css` |
| Official S2 skill — read these guides before writing S2 code | Tokens, slot rules, collection rules, button-with-text+icon, icons catalog | `uploads/skills/react-spectrum-s2/SKILL.md` + `references/guides/*` |
| Vite-overlay skill — has gotchas applicable even in CDN mode | Border zeroing, dual-React warning, page-text uses native + `font` token | `uploads/skills/spectrum-s2-vite-overlay/SKILL.md` |

**Do not import `@react-spectrum/s2` from any path other than esm.sh.** There's no node_modules. There's no bundler. Only the importmap exists.

## 5. The hard architectural constraints

These are non-negotiable; ignoring any one will produce a broken page.

1. **Babel must be pinned to 7.26.4.** The CDN demo's comment is explicit: *"Babel standalone 7.26.4 — newer versions hit a `targets['esmodules']` boolean-type bug with `data-type="module"`."* Today's HTML uses 7.29.0; **change it to 7.26.4**, and remove the integrity hash (the pinned hash won't match).
2. **Single React, not two.** The current setup loads React via UMD (puts it on `window.React`). The CDN demo loads React via esm.sh ESM. **Do not load both** — non-module scripts that reference `React.useState` use `window.React`; module scripts that `import React from "react"` use esm.sh's React. If both exist, hooks declared in one React render via the other's reconciler and **break silently**. Pick ESM-only.
3. **Every `.jsx` file becomes a module.** Each `.jsx` script tag gets `data-type="module"`, and the file gains `import React from "react";` at the top. JSX in `data-presets="react"` (classic preset) compiles to `React.createElement(...)`, so React must be in scope. **You do not need to convert window-globals to ES imports** — `window.Icon`, `window.Btn`, `window.BroApp` all still work from inside module scripts because they're properties of the global object. Modules just need their own React.
4. **esm.sh has known component caveats — read the CDN demo's comments.** Specifically:
   - **`TableView`** throws *"cannot be rendered outside a collection"* without parcel-macros. We don't use `TableView` anywhere — we use plain `<table>` — so no action needed, but don't add one.
   - **`StatusLight`** ships CSS that doesn't load via esm.sh. The CDN demo replaces it with a tiny custom `StatusDot`. Use the same pattern if you need status pills (we currently use `Badge` for status, which is fine).
   - **`Menu`/`MenuTrigger`** rely on the same collection builder as `TableView`. **Likely also broken via CDN.** This is a real risk for the top-bar nav. **Recommended:** keep the current hand-rolled `NavMenu` component (it already has correct `role="menu"` / `role="menuitem"` / `aria-haspopup` / `aria-expanded` / `aria-current="page"` semantics) and **don't try to swap it for real `Menu`/`MenuTrigger`**. If you do try, render it once in your iframe and confirm it appears before committing — the user has been told this is risky.
   - **`Picker`** worked in the kit. Safe to use.
   - **`InlineAlert`**, **`Switch`**, **`SearchField`**, **`TextField`**, **`Form`** all worked in the kit. Safe.
5. **Non-module scripts run synchronously in source order; module scripts are deferred.** If you keep mixed modes, the non-module scripts finish FIRST. In an all-module world (recommended), all scripts run after document parse, in source order — and the mount poll handles ordering.

## 6. Concrete step-by-step plan

Execute roughly in this order. Stop and verify visually after each numbered step — the cascade of changes is wide enough that a silent break in step 2 can hide as "weird styling" in step 6.

### Step 1 — Rewrite the entry HTML

`Bulk Rate Optimizer.html` should look structurally like the CDN demo. Key changes:

- Drop the UMD React/ReactDOM `<script>` tags.
- Replace Babel 7.29.0 (with integrity hash) with **Babel 7.26.4 standalone, no integrity** — `<script src="https://unpkg.com/@babel/standalone@7.26.4/babel.min.js"></script>`. (Integrity hash is paranoia anyway; it's a CDN script.)
- Add `<link rel="stylesheet" href="https://esm.sh/@react-spectrum/s2@1.3.0/page.css" />`. This drives `:root`-level Spectrum theming; **leave the existing `bro/styles.css` link in place** — our custom CSS goes on top of `page.css`.
- Add an `<script type="importmap">` block. Copy the kit's verbatim and **add** entries for any extra S2 subpaths you'll use (`Badge`, `Provider`, `Button`, `ActionButton`, etc.). See §7 below for the full importmap.
- Convert every existing `<script type="text/babel" src="bro/...jsx">` to `<script type="text/babel" data-type="module" data-presets="react" src="bro/...jsx">`.
- Replace the final inline mount script. It also becomes `data-type="module" data-presets="react"`, imports `React`, `createRoot`, and `Provider`, polls for globals, and renders `<Provider><BroApp /></Provider>`:
  ```jsx
  import React from "react";
  import {createRoot} from "react-dom/client";
  import {Provider} from "@react-spectrum/s2/Provider";

  function tryMount() {
    if (window.BroApp && window.VariantPinnedInspector && window.VariantStackedBenefits
        && window.VariantVarianceCanvas && window.VariantPivotMatrix
        && window.VariantQueryBar && window.VariantCopilotStream) {
      const root = createRoot(document.getElementById("root"));
      root.render(
        <Provider colorScheme="light" locale="en-US">
          <window.BroApp />
        </Provider>
      );
    } else {
      requestAnimationFrame(tryMount);
    }
  }
  tryMount();
  ```
  Note: `<window.BroApp />` works (JSX accepts member expressions). Alternatively, do `const BroApp = window.BroApp;` first.
- **Leave `bro/data.js` as a plain `<script src="bro/data.js"></script>`** (it has no JSX; no need to make it a module).
- **Verify** at this point: the page should load, show the existing UI, and the console should have NO React warnings about "two copies of React". If you see hook errors or "Invalid hook call", you've left UMD React in or there's a stale `<script>` for it.

### Step 2 — Add `import React from "react";` to every `.jsx` file

Files to touch (top of each):
- `bro/components.jsx`
- `bro/app.jsx`
- `bro/scope-step.jsx`
- `bro/review-step.jsx`
- `bro/tweaks-panel.jsx`
- `bro/variant-1-pinned-inspector.jsx`
- `bro/variant-2-stacked.jsx`
- `bro/variant-3-variance-canvas.jsx`
- `bro/variant-4-pivot-matrix.jsx`
- `bro/variant-5-query-bar.jsx`
- `bro/variant-6-copilot.jsx`

After Step 2 the page should render identically to before. **If it doesn't, stop and debug.** The most common cause is the importmap not resolving `react` (typo in the URL) — open the console, look for `Failed to resolve module specifier "react"`.

### Step 3 — Replace `Btn` (custom button) with real S2 `Button` / `ActionButton`

`bro/components.jsx` exports `Btn` (a custom `<button>` with `bro-btn` classes). It's used in ~30 places. Two-stage replacement:

- **Inside `components.jsx`**: rewrite the `Btn` function so it returns a real S2 `Button` (or `ActionButton` when `icon` is true). Map props:
  - `variant="accent"` → `<Button variant="accent">`
  - `variant="secondary"` → `<Button variant="secondary" fillStyle="outline">`
  - `variant="quiet"` → `<ActionButton>` (no Button "quiet" variant in S2)
  - `variant="positive"` → `<Button variant="accent">` styled with a `Provider`-scoped semantic override, or accept that "positive" buttons render as accent. The user's existing positive button is the green Save button in `review-step.jsx` line ~134 — talk to the user about whether to keep it green or fall in line with S2 (which doesn't have a "positive" button variant; positive is for InlineAlerts/StatusLights).
  - `variant="negative"` → `<Button variant="negative">`
  - `size="sm"` → `size="S"` (S2 sizing is `S`/`M`/`L`/`XL`; default M; per skill, **don't pass `M` explicitly** — it's the default)
  - `icon` (icon-only) → use `<ActionButton aria-label={...}>` and require `ariaLabel` to be present (already plumbed through)
- **Children**: the skill is strict: `Button`/`ActionButton` with **both** an icon and a text label require the label wrapped in `<Text>`. Import `Text` from the **same subpath** as the button:
  ```jsx
  import {ActionButton, Text} from "@react-spectrum/s2/ActionButton";
  // …
  <ActionButton><Download /><Text>Download</Text></ActionButton>
  ```
  Most `Btn` call sites mix icon + string children directly. You'll need to walk each call site and wrap the string in `<Text>`. **All call sites are inventoried below in §9.**

### Step 4 — Replace `Badge` (custom) with real S2 `Badge`

Trivial: `import {Badge} from "@react-spectrum/s2/Badge";`. Map our `tone` to S2's `variant`:

| Our `tone` | S2 `variant` |
|---|---|
| `neutral` | `neutral` |
| `informative` | `informative` |
| `positive` | `positive` |
| `notice` | `notice` |
| `negative` | `negative` |
| `solid` prop true | `variant="accent"` (closest equivalent) |

Same children rule as buttons: if you're putting an icon + text inside, wrap text in `<Text>` from `@react-spectrum/s2/Badge`.

### Step 5 — Replace icons with real S2 icons

Today, `components.jsx` defines a hand-rolled `Icon` object with 16 entries. Inventory + S2 replacements:

| Hand-rolled | S2 icon (subpath under `@react-spectrum/s2/icons/`) |
|---|---|
| `Icon.Check` | `Checkmark` |
| `Icon.ChevronDown` | `ChevronDown` |
| `Icon.ChevronRight` | `ChevronRight` |
| `Icon.ArrowRight` | `ArrowRight` |
| `Icon.ArrowLeft` | `ArrowLeft` |
| `Icon.Calendar` | `Calendar` |
| `Icon.Search` | `Search` |
| `Icon.Filter` | `Filter` |
| `Icon.Sparkle` | `Sparkle` (S2 has it — verify in the icons catalog) |
| `Icon.Warning` | `AlertTriangle` |
| `Icon.Lock` | `Lock` |
| `Icon.X` | `Close` |
| `Icon.Download` | `Download` |
| `Icon.Plus` | `Add` |
| `Icon.Wand` | no exact S2 match; closest is `Magic`. **Verify in the icons catalog** (`uploads/skills/react-spectrum-s2/references/components/icons.md`); if no match, keep the hand-rolled one and document why. |
| `Icon.Grid` | `Apps` or `Grid` — verify in catalog |

Add each S2 icon to the importmap. **Don't grep node_modules** for icon names; consult the catalog markdown file.

### Step 6 — Replace the modal (`MonthPickerModal`) with `DialogTrigger` + `Dialog`

In `bro/app.jsx`, `MonthPickerModal` is a hand-rolled overlay. Convert to:
```jsx
import {DialogTrigger} from "@react-spectrum/s2/DialogTrigger"; // verify path
import {Dialog, Heading, Content, ButtonGroup} from "@react-spectrum/s2/Dialog";
```
Use the **render-prop** pattern from the skill — `{({close}) => ...}` — not state-driven `isOpen`. The current `setShowMonthPicker(true)` pattern needs to become a trigger on the button that opens the dialog.

**If this is too disruptive**, leave the modal hand-rolled — it's an internal pop-up, not part of the migration's explicit checklist.

### Step 7 — Form inputs in the variant editors

The variant editors use `<input className="bro-input">` for rate values. Replacing them with real S2 `<TextField>` or `<NumberField>` is a *lot* of touchpoints (every cell in the pivot matrix, every pattern-form field, etc.) and changes layout because S2 fields ship with a built-in label slot.

**Recommendation:** leave variant-editor inputs as custom `<input>` elements styled by `.bro-input`. Document them as part of the "custom S2 component" surface. If you decide to swap them, do it as a follow-up PR — not as part of this conversion.

### Step 8 — The shell `TopNav`

Two compatible end-states; **pick one and tell the user**:

- **Option 8a (conservative — recommended).** Keep the hand-rolled `NavMenu` dropdown (it already has correct ARIA). Replace only the right-cluster icon buttons with real S2 `ActionButton`s + S2 `HelpCircle`/`Bell` icons + real `Avatar`. This avoids the `Menu`/`MenuTrigger` CDN risk noted in §5.4.
- **Option 8b (aggressive).** Try real `MenuTrigger`/`Menu`/`MenuItem` for the three nav groups. **Render-test before committing.** If they don't appear, fall back to 8a.

In either case: replace the avatar `<div>AB</div>` with real S2 `<Avatar>`.

## 7. Importmap to start from

Copy the kit's importmap from `/projects/9d0248a5-…/ui_kits/web_app/index.html` (lines ~16–45) and add anything you need that isn't already there. As a sensible Path-B starting set:

```json
{
  "imports": {
    "react":             "https://esm.sh/react@18.3.1",
    "react/jsx-runtime": "https://esm.sh/react@18.3.1/jsx-runtime",
    "react-dom":         "https://esm.sh/react-dom@18.3.1?deps=react@18.3.1",
    "react-dom/client":  "https://esm.sh/react-dom@18.3.1/client?deps=react@18.3.1",

    "@react-spectrum/s2/Provider":     "https://esm.sh/@react-spectrum/s2@1.3.0/Provider?deps=react@18.3.1,react-dom@18.3.1",
    "@react-spectrum/s2/Button":       "https://esm.sh/@react-spectrum/s2@1.3.0/Button?deps=react@18.3.1,react-dom@18.3.1",
    "@react-spectrum/s2/ActionButton": "https://esm.sh/@react-spectrum/s2@1.3.0/ActionButton?deps=react@18.3.1,react-dom@18.3.1",
    "@react-spectrum/s2/Badge":        "https://esm.sh/@react-spectrum/s2@1.3.0/Badge?deps=react@18.3.1,react-dom@18.3.1",
    "@react-spectrum/s2/Avatar":       "https://esm.sh/@react-spectrum/s2@1.3.0/Avatar?deps=react@18.3.1,react-dom@18.3.1",
    "@react-spectrum/s2/Dialog":       "https://esm.sh/@react-spectrum/s2@1.3.0/Dialog?deps=react@18.3.1,react-dom@18.3.1",
    "@react-spectrum/s2/DialogTrigger":"https://esm.sh/@react-spectrum/s2@1.3.0/DialogTrigger?deps=react@18.3.1,react-dom@18.3.1",
    "@react-spectrum/s2/InlineAlert":  "https://esm.sh/@react-spectrum/s2@1.3.0/InlineAlert?deps=react@18.3.1,react-dom@18.3.1",
    "@react-spectrum/s2/Checkbox":     "https://esm.sh/@react-spectrum/s2@1.3.0/Checkbox?deps=react@18.3.1,react-dom@18.3.1",
    "@react-spectrum/s2/Picker":       "https://esm.sh/@react-spectrum/s2@1.3.0/Picker?deps=react@18.3.1,react-dom@18.3.1",

    "@react-spectrum/s2/icons/Add":        "https://esm.sh/@react-spectrum/s2@1.3.0/icons/Add?deps=react@18.3.1",
    "@react-spectrum/s2/icons/AlertTriangle":"https://esm.sh/@react-spectrum/s2@1.3.0/icons/AlertTriangle?deps=react@18.3.1",
    "@react-spectrum/s2/icons/ArrowLeft":  "https://esm.sh/@react-spectrum/s2@1.3.0/icons/ArrowLeft?deps=react@18.3.1",
    "@react-spectrum/s2/icons/ArrowRight": "https://esm.sh/@react-spectrum/s2@1.3.0/icons/ArrowRight?deps=react@18.3.1",
    "@react-spectrum/s2/icons/Bell":       "https://esm.sh/@react-spectrum/s2@1.3.0/icons/Bell?deps=react@18.3.1",
    "@react-spectrum/s2/icons/Calendar":   "https://esm.sh/@react-spectrum/s2@1.3.0/icons/Calendar?deps=react@18.3.1",
    "@react-spectrum/s2/icons/Checkmark":  "https://esm.sh/@react-spectrum/s2@1.3.0/icons/Checkmark?deps=react@18.3.1",
    "@react-spectrum/s2/icons/ChevronDown":"https://esm.sh/@react-spectrum/s2@1.3.0/icons/ChevronDown?deps=react@18.3.1",
    "@react-spectrum/s2/icons/ChevronRight":"https://esm.sh/@react-spectrum/s2@1.3.0/icons/ChevronRight?deps=react@18.3.1",
    "@react-spectrum/s2/icons/Close":      "https://esm.sh/@react-spectrum/s2@1.3.0/icons/Close?deps=react@18.3.1",
    "@react-spectrum/s2/icons/Download":   "https://esm.sh/@react-spectrum/s2@1.3.0/icons/Download?deps=react@18.3.1",
    "@react-spectrum/s2/icons/Filter":     "https://esm.sh/@react-spectrum/s2@1.3.0/icons/Filter?deps=react@18.3.1",
    "@react-spectrum/s2/icons/HelpCircle": "https://esm.sh/@react-spectrum/s2@1.3.0/icons/HelpCircle?deps=react@18.3.1",
    "@react-spectrum/s2/icons/Lock":       "https://esm.sh/@react-spectrum/s2@1.3.0/icons/Lock?deps=react@18.3.1",
    "@react-spectrum/s2/icons/Search":     "https://esm.sh/@react-spectrum/s2@1.3.0/icons/Search?deps=react@18.3.1",
    "@react-spectrum/s2/icons/Sparkle":    "https://esm.sh/@react-spectrum/s2@1.3.0/icons/Sparkle?deps=react@18.3.1"
  }
}
```

Pin to S2 `1.3.0` (matches the kit; `1.3.1` is also fine — kit notes both as acceptable). **Don't mix versions across imports.**

## 8. Token / styling rules to preserve through the conversion

The skill's rules on `style()` macro **don't apply** here — we don't have parcel-macros. Our equivalent is `bro/tokens.css` + `bro/styles.css` with the `--epr-*` aliases. Rules that DO apply in this prototype:

- Stick to the spacing scale already in tokens (`--epr-space-4`, `8`, `12`, `16`, `20`, `24`, `32`, …). No new arbitrary pixel values.
- Inside inline JSX `style={{...}}`, prefer `var(--epr-*)` token references over raw hex. The previous agent kept all of these working through the aliases — don't regress to hex.
- Don't use `UNSAFE_className` or `UNSAFE_style` on S2 components. If you need to position or color an S2 component, wrap it in a styled `<div>`.
- Buttons with text+icon **always** wrap the text in `<Text>` imported from the button's own subpath. This is the most common conversion bug.
- Don't restate default S2 prop values (`variant="primary"`, `size="M"`, `density="regular"` are noise).

## 9. Call-site inventory (work surface)

### `Btn` call sites (replace with `Button`/`ActionButton`)

Approximate count: 30. Spread across:
- `bro/app.jsx`: ~6 (Cancel / Back to scope / Review N changes / modal Close / modal pick-month / variant select tail buttons)
- `bro/scope-step.jsx`: ~2 (Continue to rates)
- `bro/review-step.jsx`: ~5 (Export CSV / Cancel / Back to rates / Save / New run / Back to agreements)
- `bro/variant-1-pinned-inspector.jsx`: ~1 (Apply to N rows)
- `bro/variant-2-stacked.jsx`: ~3 (Bulk apply, Close, Apply)
- `bro/variant-3-variance-canvas.jsx`: ~2 (Close, Apply to N rows)
- `bro/variant-4-pivot-matrix.jsx`: ~3 (Close, Apply to pattern, All in cell)
- `bro/variant-5-query-bar.jsx`: ~1 (Apply to N)
- `bro/variant-6-copilot.jsx`: ~1 (Submit ArrowRight) + several insight-card action buttons inside the rail

### `Badge` call sites

Scattered across all 6 variant files + components.jsx (where `Badge` is defined). Search `<Badge` across `bro/`.

### `Icon.*` call sites

Inventoried during the audit; references concentrated in `components.jsx` (definitions), every variant file (use), `scope-step.jsx`, `review-step.jsx`. About 30 distinct call sites. Re-grep when starting: `Icon\.[A-Z]\w+`.

### Hand-rolled `Checkbox`

Defined in `components.jsx`. Used in `scope-step.jsx` (row selection). Conversion to real S2 `Checkbox` is straightforward but watch the `indeterminate` API mapping (`isIndeterminate` in S2).

## 10. Suggested verification checkpoints

After each numbered step in §6:
1. Open `Bulk Rate Optimizer.html` in the preview.
2. Open the console. The error you most fear is **`Invalid hook call. Hooks can only be called inside…`** — that means dual React. Second-most: **`Failed to resolve module specifier "@react-spectrum/s2/X"`** — fix the importmap.
3. Click through Step 1 → Step 2 → switch all 6 variants → Step 3 → save. Anything that worked in Path A should still work after Path B.
4. Take a screenshot after the shell is converted (Step 8) and compare against the pre-conversion state — the user explicitly said *"do not redesign"*.

## 11. Known small risks worth heading off

- **Variant select dropdown** (the dev affordance at the top of Step 2): currently a native `<select className="bro-input">`. Replacing with real `Picker` works on CDN, but the existing CSS that gives it width 200 + `bro-input` styling will fight the S2 default chrome. Two options: (a) keep native `<select>`, document it as a developer affordance not part of the product UI; (b) swap to `Picker` and let it style itself. The user has signed off on either; **default to (a)** for less churn.
- **Tweaks panel** (`bro/tweaks-panel.jsx`): uses `backdrop-filter: blur(...)` — flagged in the audit but it's *dev-mode chrome*, not product UI. Leave it alone.
- **The 6 variant editors** must not be redesigned. Their behavior, visual rhythm, and interactions are signed off. Convert their `Btn`/`Badge`/`Icon` references only.
- **The Provider is the only theming surface** once `page.css` is loaded. **Do not** also set `colorScheme="light"` deep in a child component; the pre-hydration script + Provider already cover this.
- **The `Btn` variant `quiet` doesn't exist in S2.** Map it to `ActionButton` (which is the S2 equivalent of v3's quiet button) — but `ActionButton` has its own visual treatment. If a "quiet" looks wrong in context, fall back to `<Button variant="secondary" fillStyle="outline">`.

## 12. Deliverables to surface back to the user

- Updated `Bulk Rate Optimizer.html` (entry) using esm.sh + importmap + Babel 7.26.4 + Provider.
- Updated `bro/components.jsx` with real-S2 `Btn`/`Badge`/`TopNav` (right cluster).
- Updated each variant file with the imports + S2 component usage.
- A short note in your final message naming: which S2 components ended up working via CDN, which ones (if any) needed the kit-style hand-rolled fallback, and any new visual differences the user should review.

Good luck. The previous agent left tokens, shell layout, accessibility, and casing in a compliant state — Path B is purely about swapping primitives, not redesigning.
