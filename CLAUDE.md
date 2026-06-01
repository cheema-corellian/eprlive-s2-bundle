# CLAUDE.md — EPRLive design system (Mode 3)

Maintainer notes for developers working **in this repo**. (Consumers driving
Claude Design want `DESIGN.md` and `docs/mode3-prompts.md` instead.)

## What Mode 3 is

The EPRLive design system distributes `@react-spectrum/s2` to **Claude Design**
and other raw-HTML / no-build sandboxes where importmaps are unreliable.

**One-sentence deliverable:** a trio of artifacts — `s2-bundle.umd.js` (React 19
+ ReactDOM + the S2 subset, IIFE), `s2-bundle.css` (atomic component CSS), and
`s2-page.css` (page theming surface) — that, dropped into any HTML page via
`<script>`/`<link>`, expose every supported S2 component on `window.S2.*` (plus
`window.S2.React` / `window.S2.ReactDOM`), fully styled, with zero esm.sh
fetches, zero importmaps, and zero Babel.

React 19 has no official UMD build, so it is **bundled inside**
`s2-bundle.umd.js` and re-exported on `window.S2`. Consumers load **one**
`<script>`. The build project lives in `tools/s2-prebuild/`; the three artifacts
are committed to `assets/`.

## The lockstep invariant (CRITICAL)

`tools/s2-prebuild/src/supported-components.json` is the **single source of
truth** for the surface. Three things must change together for any
component/icon add or removal:

1. **Edit the manifest** — `supported-components.json` (`components[]` and/or
   `icons[]`).
2. **Regenerate the entry** — run `scripts/generate-entry.cjs` (it runs
   automatically as the first step of `npm run build`). It rewrites
   `src/umd-entry.js` from the manifest: components become named re-exports from
   `@react-spectrum/s2`, icons become default imports from
   `@react-spectrum/s2/icons/<Name>` re-exported by name, and React/ReactDOM are
   appended. **Never hand-edit `umd-entry.js`** — it carries an
   `AUTO-GENERATED … Do not edit by hand` header and will be clobbered.
3. **Update the fixture** — `src/fixture.eprlive.jsx` must *render* every
   manifest component and icon at least once (and ideally each declared
   variant/size/state), because the parcel-macros CSS only emits atomic classes
   for components actually rendered. An import alone is not enough — Vite
   tree-shakes unrendered exports.

`scripts/check-coverage.cjs` **enforces** this and is wired into the build (it's
assertion 8 of `scripts/assert-bundle.sh`, which `npm run build:umd` runs). It
fails the build if:

- manifest ⟷ `umd-entry.js` named exports are not in 1:1 sync (no extras either
  side), or
- a manifest icon isn't default-imported (with matching local name) in
  `umd-entry.js`, or
- the fixture doesn't render a manifest component/icon (parsed via
  `@babel/parser` — catches JSX inside render-prop bodies, ignores lowercase
  HTML tags).

It additionally **warns** (soft) when a declared `variant`/`size`/`state` value
isn't found as an attribute literal in the fixture — that signals CSS for that
value may not be emitted. Warnings don't fail the build, but treat them as TODOs.

## Build + verify workflow

```bash
# from tools/s2-prebuild
pnpm build      # generate-entry.cjs → build:css → build:umd (+ assert-bundle.sh)
ls -la ../../assets   # s2-bundle.umd.js, s2-bundle.css, s2-page.css
```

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
expected keys, `React.version` is `19.x`, a Button is Spectrum-styled, and
Menu/Picker/Dialog overlays open with **zero console errors**.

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
