---
name: spectrum-s2-vite-overlay
description: Project-specific React Spectrum S2 conventions, gotchas, and scaffold-time setup for a Vite + React Router + S2 client SPA. Use AFTER consulting the official react-spectrum-s2 skill, when working on a Vite + S2 stack and hitting build errors (parcel resolver, tsc -b, lightningcss, cascade layers), layout issues (full-viewport, position fixed inset 0), v3-to-S2 migration steps, theming-surface setup (page.css, <html data-color-scheme>, pre-hydration boot script, autofill), or when looking up CSS-to-S2 token conversions specific to this repo.
---

# Spectrum S2 — Vite Overlay

This overlay captures project-specific knowledge for this repo's Vite SPA
stack that is **not** in Adobe's official `react-spectrum-s2` skill. Always
consult that skill first; come here second for toolchain quirks, the v3 → S2
migration playbook, theming-surface setup, and lookup tables tuned to this
repo.

## Scope

This skill covers:

- Vite + `unplugin-parcel-macros` build errors seen in this repo (non-wildcard
  TS `paths`, `lightningcss`, plugin order)
- `tsc -b` vs `--noEmit` behavior, driven by this repo's `pnpm build` script
- Cascade layer setup for this repo's `index.css` (`@layer custom, _`)
- Global `font-family` fix for native elements rendered outside S2 components
- React Router viewport layout (the repo uses `position: 'fixed', inset: 0`)
- Dialog / TableView / navigation patterns the repo relies on
- v3 → S2 migration playbook (codemod-first, then manual order of operations)
- CSS-to-S2 token quick lookup tuned to this project's patterns
- Lazy loading, `useAsyncList`, `SkeletonCollection`, and similar patterns
  lifted from Adobe's Vite example
- Theming surface for full-page Vite SPAs (page.css, `<html data-color-scheme>`, pre-hydration boot script, `:-webkit-autofill` rule) — see `references/theming-setup.md`.

This skill does **not** re-document component APIs, general styling, or forms —
read `react-spectrum-s2` for those.

## Top-level rules (repeat quickly before acting)

- **Import the macro with the attribute:** `import {style} from '@react-spectrum/s2/style' with {type: 'macro'};`
- **No CSS files for component styling.** Use the `style()` macro.
- **`styles` prop accepts only layout/spacing properties.** For colors, padding,
  cursor, pointerEvents: wrap in a `<div>` with `className={style({...})}`.
- **`style()` arguments must be compile-time constants.** Use separate static
  variants for runtime conditionals.
- **`borderStyle: 'solid'` defaults to 3px on every side.** Zero the sides you
  do not want (e.g., single top border: set `borderBottomWidth`,
  `borderStartWidth`, `borderEndWidth` to 0).
- **No per-side `borderTopStyle`, `borderBottomStyle`, etc.** Use `borderStyle:
  'solid'` plus explicit width zeroing.
- **Use `@react-spectrum/s2/icons/*`.** Never `lucide-react` or `heroicons`.
- **Spacing tokens:** `0,2,4,8,12,16,20,24,28,32,36,40,44,48,56,64,80,96` or
  the `'[Npx]'` arbitrary escape hatch.
- **`isQuiet` is removed in S2.** Delete the prop if encountered.
- **Full-viewport layout:** `position: 'fixed', inset: 0` (matches App.tsx) —
  not `100vh/100vw`.
- **Full-page Vite SPAs theme `<html>` via `page.css`.** `import '@react-spectrum/s2/page.css'` in the entry module and drive `data-color-scheme` on `<html>` — *not* `<Provider background="base">` as a content-tall div. Do **not** paint the fixed-viewport layout div with `backgroundColor: 'base'` or wrap the app in a `color: 'neutral'` anchor as a theming substitute — `page.css` already paints `:root` (covering overscroll and pre-hydration). The official `react-spectrum-s2` "Provider scope" section steers you to the embedded pattern by default — see `references/theming-setup.md` for why that's wrong here and what to do instead.
- **Page-level text uses native HTML + `font` token.** `<Heading>`/`<Text>`/`<Content>` are slot components; outside an S2 composition slot, use `<h1>`/`<p>` + `style({font: 'heading-xl'})`. (Already in `react-spectrum-s2`'s Typography section; re-listed here because the original Rankle build missed it and required a ~30-file corrective refactor.)

## Reference Table

| File | When to read |
|------|--------------|
| `references/build-gotchas.md` | Vite / macro / lightningcss / tsc -b / cascade layer / native-element font-family |
| `references/component-patterns.md` | Dialog render-prop, TableView migration, React Router viewport, `UNSAFE_className` typing, no S2 TopNav |
| `references/migration-workflow.md` | Procedural v3 → S2 migration order with prop rename tables |
| `references/example-patterns.md` | Lazy loading, CardView + useAsyncList, SkeletonCollection, CollectionCardPreview |
| `references/css-token-mappings.md` | CSS-to-S2 token lookup and StatusLight status-to-variant helper |
| `references/vite-example.md` | Annotated files from Adobe's official S2 Vite example |
| `references/theming-setup.md` | Theming surface (page.css + data-color-scheme + boot script), :-webkit-autofill rule, page-level Heading/Text anti-pattern, macro escape-hatch naming caveat |

## Subagent Skill Context

When dispatching subagents for S2 work, instruct them to read this overlay
**and** the `react-spectrum-s2` skill rather than paraphrasing rules in the
prompt. Paraphrased instructions miss edge cases and token constraints that
cause systematic errors across all agents.
