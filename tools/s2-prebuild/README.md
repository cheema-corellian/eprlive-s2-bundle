# `tools/s2-prebuild/` — EPRLive S2 UMD prebuild project (Mode 3)

This subproject prebuilds `@react-spectrum/s2@1.3.0` into the trio of artifacts
that Mode 3 ships to Claude Design's no-build sandbox:

- `assets/s2-bundle.umd.js` — IIFE bundle exposing `window.S2.*`.
- `assets/s2-bundle.css` — atomic-classes CSS harvested by
  `unplugin-parcel-macros` from `src/fixture.eprlive.jsx`.
- `assets/s2-page.css` — copied verbatim from
  `node_modules/@react-spectrum/s2/page.css`.

See `MODE3_IMPLEMENTATION_PLAN.md` in the repo root for the full spec.

## Pinned versions

| Dep | Pin | Why |
|---|---|---|
| `@react-spectrum/s2` | `1.3.0` | Plan §1 (the one fixed S2 version Mode 3 supports). |
| `react`, `react-dom` | `^19` | Block A Q3 — S2 1.3.0 declares `react@^19.0.0-rc.1` peer deps natively. |
| `vite` | `^5` | Plan §3.0. |
| `@vitejs/plugin-react` | `^4` | Plan §3.0. |
| `unplugin-parcel-macros` | `^0.2.0` | Plan §3.0 — required for S2's macro-driven CSS emission. |
| `@babel/parser` | `^7.29.7` | Plan §4.2 — coverage check parses the JSX fixture. |

## Layout

```
tools/s2-prebuild/
├── package.json                # deps + scripts
├── vite.config.umd.js          # build:umd — emits ../../assets/s2-bundle.umd.js
├── vite.config.css.js          # build:css — emits ../../assets/s2-bundle.css + copies s2-page.css
├── src/
│   ├── supported-components.json   # MANIFEST — single source of truth
│   ├── umd-entry.js                # generated from manifest by generate-entry.cjs
│   ├── fixture.eprlive.jsx         # renders every manifest component so macros emit CSS
│   └── shim/jsx-runtime.js         # ~30-line jsx runtime; uses externalised React global
├── scripts/
│   ├── generate-entry.cjs          # manifest → umd-entry.js
│   ├── check-coverage.cjs          # asserts manifest ⊆ entry-exports AND manifest ⊆ fixture-renders
│   └── assert-bundle.sh            # 8 post-build invariants (size, externals, shim, etc.)
└── spike/
    ├── roundtrip-test.html         # Phase 0.0 — Block B.0
    ├── spike-test.html             # Phase 0.1 — Block B.1
    └── README.md                   # how to run the spikes
```

## When to regenerate

You regenerate the trio of artifacts under `assets/` when ANY of these change:

- `src/supported-components.json` — the manifest (added/removed component).
- `src/fixture.eprlive.jsx` — the rendered set (added/removed variant or
  state). Note: the manifest is supposed to drive the fixture, not the other
  way around. Edit the manifest first.
- `@react-spectrum/s2` version (currently pinned at `1.3.0`).
- `react` / `react-dom` major version (currently `^19`).
- Build config in `vite.config.*.js`.

Regenerate:

```bash
cd tools/s2-prebuild
npm install
npm run build        # generate-entry.cjs + build:css + build:umd + assert-bundle.sh
ls -la ../../assets  # three files
```

The post-build `assert-bundle.sh` runs eight invariants and exits non-zero on
any violation. It also invokes `check-coverage.cjs` which enforces
manifest <-> entry <-> fixture lockstep.

## Dual-edit rule

`src/umd-entry.js` is GENERATED from `supported-components.json`. Edit the
manifest, never the entry file. The fixture is hand-edited but
`check-coverage.cjs` enforces that every manifest component is rendered.

## Phase 0 vs. Phase 1

The current manifest is the Phase 0.1 subset (9 components) — enough to
verify peer-review A5 (collection-builder components survive IIFE). Phase 1
expands the manifest to the full EPRLive surface (`ActionButton`, `Badge`,
`Checkbox`, EPRLive icons) per plan §4.1.

## Not in this directory

Generated assets live under `../../assets/` (the repo root's `assets/`). They
are committed (so jsDelivr can serve them) but NOT under
`tools/s2-prebuild/`. See plan §5 for the distribution mechanism.
