# Theming surface — Vite SPA setup

**Read this BEFORE writing the `<Provider>` for any new full-page S2 app in
this repo.** The official `react-spectrum-s2` `SKILL.md` "Provider scope"
section says *"Mount a single Provider at the application root (inside body)"*
and *"Don't wrap `<html>`/`<head>`/`<body>` with Provider"* — taken alone that
points you at the **embedded** Provider pattern, which for a full-page client
SPA leaves `<html>` un-themed and produces an entire class of dark-mode bugs
(black-on-dark text, white viewport bleed, cold-load white flash, mis-themed
browser autofill). The fix — `import '@react-spectrum/s2/page.css'` — is
documented but **buried** at `references/guides/getting-started.md` line ~700
inside the Vite framework-setup tab.

## The three S2 Provider patterns (pick once, at scaffold time)

| App shape | Pattern | What it themes |
|---|---|---|
| **Full-page client SPA** (this repo's default) | `import '@react-spectrum/s2/page.css';` + `<Provider>` for fonts/locale/router | `:root` (background + `color-scheme`) — themed before JS loads |
| **SSR** | `<Provider elementType="html" locale={…}>` as the root | `<html>` itself |
| **Embedded in a non-S2 page** | `<Provider background="base">` as a normal element | The Provider div only |

Rankle's original mistake was using pattern #3 for a pattern #1 app — see the
case study at `agent-sessions/rankle-handoff-2/diagnosis.md`.

## Full-page client SPA recipe (copy this)

1. **Import `page.css` in the entry module** — unlayered by design; wins for
   the `:root` properties it sets regardless of import order:
   ```ts
   // src/main.tsx
   import '@react-spectrum/s2/page.css';
   import './index.css';
   ```

2. **Drive `<html data-color-scheme>` from the theme-preference hook**, in a
   **layout effect** so runtime toggles don't leave `<html>` one frame behind
   the React tree. `'system'` leaves the attribute *unset* so `page.css` falls
   back to `prefers-color-scheme`:
   ```ts
   useLayoutEffect(() => {
     const root = document.documentElement;
     if (pref === 'system') delete root.dataset.colorScheme;
     else root.dataset.colorScheme = pref;   // 'light' | 'dark'
   }, [pref]);
   ```

3. **Pre-hydration boot script in `index.html` `<head>`** — applies the saved
   preference before first paint, kills the white flash:
   ```html
   <script>
     (function () {
       try {
         var p = localStorage.getItem('your-color-scheme-key');
         if (p === 'light' || p === 'dark') document.documentElement.dataset.colorScheme = p;
       } catch (e) {}
     })();
   </script>
   ```

4. **`<Provider>` for fonts/locale/router/`colorScheme` — drop `background`.**
   With `page.css` driving `:root`, `background="base"` on the Provider is
   redundant. Keep the `colorScheme` prop though — it populates S2's JS
   `ColorSchemeContext` (consumed by color-scheme-specific `<Image>`, overlay
   helpers); without it, those fall back to `prefers-color-scheme` and ignore
   an explicit user override. S2 component *CSS* tokens already follow `:root`
   via inherited `--lightningcss-*` vars `page.css` sets.
   ```tsx
   <Provider colorScheme={pref === 'system' ? undefined : pref} router={routerProp}>
     {children}
   </Provider>
   ```

   This is *not* the upstream "don't hard-code `colorScheme="light"`/`"dark"`" anti-pattern (which is about pinning a screenshot to one scheme regardless of the user) — it mirrors an *explicit persisted user preference*; `system` deliberately passes `undefined`.

5. **Do NOT add a `position: fixed; inset: 0` viewport `<div>` with
   `backgroundColor: 'base'`, and do NOT wrap the app in a `color: 'neutral'`
   anchor `<div>`.** Both are band-aids for the missing `page.css`. `page.css`
   paints `:root` (covering overscroll and pre-hydration); `color-scheme: dark`
   on `:root` makes inherited text legible without an anchor.

## Page-level text

The `react-spectrum-s2` SKILL.md "Typography" section is correct and complete
— use native HTML + `font` token for standalone headings/body; reserve
`<Heading>`/`<Text>`/`<Content>` for S2 composition slots (`InlineAlert`,
`IllustratedMessage`, `ContextualHelp`, `Dialog`, `Card`, `MenuItem`, `Badge`,
etc.) where they self-theme. Re-emphasised here because the rule pre-dated the
resync but Rankle ignored it and required a ~30-file corrective refactor.

## Browser autofill — S2 ships nothing for it

S2 `TextField` has no `:-webkit-autofill` handling. Chrome's UA autofill uses
`background-color: light-dark(rgb(232,240,254), rgba(70,90,126,0.4))
!important` resolved against the input's used `color-scheme`. Once `page.css`
puts `color-scheme: dark` on `:root` this resolves to the readable dark
branch, but for brand fidelity and defense (e.g. against 1Password's injected
fill scripts) pin the colours explicitly. In `frontend/src/index.css` under
`@layer custom`:

```css
input:-webkit-autofill,
input:-webkit-autofill:hover,
input:-webkit-autofill:focus {
  -webkit-text-fill-color: light-dark(#292929, #dbdbdb);
  -webkit-box-shadow: 0 0 0 1000px light-dark(#fff, #111) inset;
  caret-color: light-dark(#292929, #dbdbdb);
}
```

`#fff`/`#111` and `#292929`/`#dbdbdb` are S2's field-bg and field-text
light/dark pairs (`node_modules/@react-spectrum/s2/dist/Field.css`).
LightningCSS will lower `light-dark()` to the same
`var(--lightningcss-light,…) var(--lightningcss-dark,…)` form S2 itself uses
— resolves via the `:root` `color-scheme` `page.css` sets.

## Smell test

- …hand-adding a `color` token to fix dark-on-dark text → the foundation is
  wrong (no `page.css`, or page-level standalone `<Heading>`). Fix the
  foundation; do not patch the symptom.
- …hand-adding a `background` to fix viewport bleed → no `page.css`. Import it.
- …white flash on cold load in dark mode → boot script missing.
- …a `<Heading>` inside `<InlineAlert>` "needs" a `color` override → it
  doesn't; the alert slot themes it. Wrong wrap.

## Macro escape-hatch name — verify your installed version

The official `style-macro.md` documents the escape hatch as `css`, but in `@react-spectrum/s2@1.2.0` (this repo's pinned version) **neither `css` nor `raw` is publicly exported** from `@react-spectrum/s2/style` — `raw` exists only as an internal macro used by S2 itself. Confirmed against `frontend/node_modules/@react-spectrum/s2/style/index.ts:18`, the built `style/dist/module.mjs:51`, and the public types `style/dist/types.d.ts:872-915`. For repo-sanctioned escape hatches such as `:-webkit-autofill`, use `frontend/src/index.css` under `@layer custom`. If a future upgrade exposes the macro publicly, grep `style/index.ts` and `style/dist/module.mjs` to confirm the export name before importing.

## References

- Adobe S2 Getting Started, "Full page applications":
  `references/guides/getting-started.md` ~line 700 (buried in the Vite tab) —
  the upstream source for the `page.css` recipe.
- `react-spectrum-s2` SKILL.md "Typography" and "Provider scope" sections —
  read both; the overlay above bridges the gap between them for the Vite SPA
  case.
- Rankle case study: `agent-sessions/rankle-handoff-2/diagnosis.md`.
