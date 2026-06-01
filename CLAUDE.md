# CLAUDE.md — EPRLive design system (Mode 3)

Maintainer notes for developers working **in this repo**. (Consumers driving
Claude Design want `DESIGN.md` and `docs/mode3-prompts.md` instead.)

## What Mode 3 is

The EPRLive design system distributes `@react-spectrum/s2` to **Claude Design**
and other raw-HTML / no-build sandboxes where importmaps are unreliable.

**One-sentence deliverable:** a trio of artifacts — `s2-bundle.umd.js` (React 19
+ ReactDOM + the **full S2 surface**, IIFE), `s2-bundle.css` (atomic component
CSS), and `s2-page.css` (page theming surface) — that, dropped into any HTML
page via `<script>`/`<link>`, expose every top-level S2 component on
`window.S2.*` and every S2 icon on `window.S2.icons.*` (plus `window.S2.React` /
`window.S2.ReactDOM`), fully styled, with zero esm.sh fetches, zero importmaps,
and zero Babel.

The surface is wide: **129 components** at `window.S2.<Name>` and **410 icons**
at `window.S2.icons.<Name>` (built against `@react-spectrum/s2` 1.4.0). Icons are namespaced because 9 icon names collide
with component names (`Calendar`, `Collection`, `Image`, `Keyboard`, `Link`,
`Skeleton`, `Switch`, `Tag`, `Text`); namespacing keeps both reachable without
shadowing. This is a design-time-only tool, so the larger parse cost
(`s2-bundle.umd.js` ≈ 1.84 MB raw / 369 KB Brotli; `s2-bundle.css` ≈ 92 KB raw /
15 KB Brotli, jsDelivr serves Brotli) is an accepted tradeoff for full coverage.

React 19 has no official UMD build, so it is **bundled inside**
`s2-bundle.umd.js` and re-exported on `window.S2`. Consumers load **one**
`<script>`. The build project lives in `tools/s2-prebuild/`; the three artifacts
are committed to `assets/`.

## The lockstep invariant (CRITICAL)

`tools/s2-prebuild/src/supported-components.json` is the **single source of
truth** for the surface — but it is now **generated, not hand-curated**. The
lockstep machinery enumerates the whole S2 surface automatically. Everything
downstream of the manifest is auto-generated; **never hand-edit any of these
files** (they all carry an `AUTO-GENERATED … Do not edit by hand` header and
will be clobbered):

1. **Generate the manifest** — `scripts/generate-manifest.cjs` (**NEW**)
   auto-derives `supported-components.json`. It parses S2's
   `dist/exports/index.mjs` named exports for components (filtering out
   `*Context`, `use*` hooks, and utility fns like `createIcon` / `pressScale` /
   `mergeStyles` / `parseColor` / `getColorChannels` / `ToastQueue`) and
   enumerates every default-exporting `*.mjs` in `@react-spectrum/s2/icons/` for
   icons. To add/remove surface, you almost never edit by hand — you bump the S2
   dep and re-run the generator.
2. **Regenerate the entry + fixture** — `scripts/generate-entry.cjs` rewrites
   **both**:
   - `src/umd-entry.js` — top-level component named re-exports from
     `@react-spectrum/s2`, an `icons` namespace object built from aliased
     `Icon_<Name>` default imports (`@react-spectrum/s2/icons/<Name>`), and
     `React` / `ReactDOM` appended.
   - `src/fixture.eprlive.jsx` — the CSS-harvest entry (see below).
3. **CSS harvest is import-based, not render-based.** Key finding:
   `unplugin-parcel-macros` emits a component's full atomic CSS (all
   variants/sizes/states/dark-mode — the `style()` macro is static) as long as
   the component's module survives the build graph. With tree-shaking ON an
   imported-but-unrendered component is shaken out and its CSS dropped, so
   `vite.config.css.js` sets `build.rollupOptions.treeshake: false`. The
   generated fixture then merely **imports** every component/icon (referenced via
   an `export const __harvest = [...]`) — **rendering each one is NO LONGER
   required.** (A small fixed representative set is still rendered under
   light + dark `Provider`s as a sanity anchor.)

> **Correction to prior guidance:** earlier notes said the fixture "MUST render
> every manifest component" and that "an import alone is not enough — Vite
> tree-shakes unrendered exports." Both are now **false** given
> `treeshake: false`. The harvest works on imports alone.

`scripts/check-coverage.cjs` **enforces** import-based coverage and is wired into
the build (assertion 8 of `scripts/assert-bundle.sh`, which `npm run build:umd`
runs). It fails the build if:

- manifest ⟷ `umd-entry.js` components are not in 1:1 sync (no extras either
  side), or
- a manifest icon isn't both default-imported as `Icon_<Name>` **and** present
  as `<Name>: Icon_<Name>` in the `icons` object, or
- the fixture doesn't **import** every manifest component/icon (import-based, not
  render-based), or
- the **collision guard** trips — no component may be named `React`, `ReactDOM`,
  or `icons`, and there may be no duplicate names.

## Build + verify workflow

```bash
# from tools/s2-prebuild
pnpm build      # generate-manifest → generate-entry → build:css → build:umd (+ assert-bundle.sh)
ls -la ../../assets   # s2-bundle.umd.js, s2-bundle.css, s2-page.css
```

Build order: `generate-manifest.cjs` (derive the manifest) →
`generate-entry.cjs` (regenerate `umd-entry.js` + `fixture.eprlive.jsx`) →
`build:css` (parcel-macros harvest with `treeshake: false`) → `build:umd`
(+ `assert-bundle.sh`, including the import-based coverage + collision check).

(Do not `pnpm install` / bump deps casually — a prior install silently bumped
Vite to v8 and `@vitejs/plugin-react` to v6. The build works on the pinned
versions in `package.json`; get sign-off before churning deps.)

**A green build is NOT sufficient.** `assert-bundle.sh` is all static checks
(grep + size + coverage); none of them *executes* the IIFE. The UMD bundle
**must be smoke-tested in a real browser** before it's considered good.

> **Why (the gotcha that a build-exits-0 check missed):** in Vite library/IIFE
> mode, `process.env.NODE_ENV` is **not** auto-replaced the way it is in app
> builds. The bundled React 19 hit a bare `process` at load and threw
> `ReferenceError: process is not defined` *before* assigning `window.S2` — so
> consumers got "Script error" + `window.S2 === undefined`. The build still
> exited 0 because nothing ran the bundle. Fixed in `vite.config.umd.js` with a
> `define: { 'process.env.NODE_ENV': '"production"' }` plus a
> `rollupOptions.output.intro` `process` shim (`banner` couldn't be used — the
> minifier folds it into the `var S2 =` token and breaks the assert grep). This
> class of failure is documented in the `spectrum-s2-vite-overlay` skill's
> `references/build-gotchas.md`.

Smoke test = load `tools/s2-prebuild/spike/spike-test.html` (filled with real
URLs) in an actual browser and confirm `window.S2` is an object with all
expected keys (`Object.keys(window.S2)` lists the components + `React` /
`ReactDOM` / `icons`; `Object.keys(window.S2.icons)` lists the icons),
`React.version` is `19.x`, a Button is Spectrum-styled, an icon resolves off
`window.S2.icons.*`, and Menu/Picker/Dialog overlays open with **zero console
errors**.

## Publish flow

Mode 3 ships via jsDelivr's GitHub pass-through (no npm publish):

1. **Push the branch** to GitHub (repo: `cheema-corellian/eprlive-s2-bundle`).
2. **jsDelivr serves any public-repo commit** at
   `https://cdn.jsdelivr.net/gh/cheema-corellian/eprlive-s2-bundle@<sha>/assets/<file>`
   (e.g. `.../assets/s2-bundle.umd.js`). No tag/release required — a commit SHA
   works. Verify with `curl -I` (expect `200`; the CDN edge may take ~30s to
   warm). The served bundle should be byte-identical to the local build.
3. **Pin the SHA in `template/claude-design-starter.html`** — update the three
   `cdn.jsdelivr.net/gh/...@<sha>/assets/...` URLs (one `s2-page.css`, one
   `s2-bundle.css`, one `s2-bundle.umd.js`) to the freshly-pushed SHA.

**Always pin an immutable `@<sha>` (or tag) — never `@main`.** jsDelivr caches
hard; a moving ref yields stale or inconsistent artifacts. `unpkg.com/<repo>@<sha>/...`
is the documented fallback CDN.

## Pointers

- `DESIGN.md` — consumer-facing component reference + `window.S2.*` API surface.
- `docs/mode3-prompts.md` — canned Claude Design prompts (bootstrap, component-add,
  theme, export-and-verify).
- `tools/s2-prebuild/src/supported-components.json` — the manifest (source of truth).
- `MODE3_IMPLEMENTATION_PLAN.md` — full plan, assumptions, and the Block B.0/B.1
  Claude Design ingestion findings.
