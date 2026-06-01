# EPRLive Design System (Mode 3) — system description for Claude Design

## What this is

The EPRLive design system is **Adobe Spectrum 2** (`@react-spectrum/s2`) delivered as a single **prebuilt UMD bundle** with **React 19 bundled inside it**. You add one `<script>` and two `<link>`s to an HTML page and every supported component becomes available on `window.S2.*`. There is **no build step, no bundler, no transpiler, no importmap, and no separate React CDN script.**

The exact `<script>`/`<link>` tags (jsDelivr URLs, pinned to an immutable SHA/tag) live in the starter template (`template/claude-design-starter.html`). Always start from that template and **do not modify or remove its `<script>`/`<link>` tags.**

## Available components

Only the components and icons below exist on `window.S2`. The surface is **closed** — nothing else is reachable (see "Out of scope").

| `window.S2` export | Kind | Variants / sizes / states |
|---|---|---|
| `Provider` | App wrapper (required root) | `colorScheme`: `light` \| `dark` |
| `Button` | Action | `variant`: `accent` \| `secondary` \| `negative`; `size`: default \| `S` |
| `ActionButton` | Action | `size`: default \| `S` |
| `Badge` | Status label | `variant`: `neutral` \| `informative` \| `positive` \| `notice` \| `negative` \| `accent` |
| `Checkbox` | Form control | states: unchecked / checked (`isSelected`) / indeterminate (`isIndeterminate`) |
| `Picker` + `PickerItem` | Select dropdown | `Picker` takes a `label`; children are `PickerItem`s |
| `MenuTrigger` + `Menu` + `MenuItem` | Popover menu | `MenuTrigger` wraps a trigger (e.g. a `Button`) and a `Menu` of `MenuItem`s |
| `DialogTrigger` + `Dialog` | Modal dialog | `DialogTrigger` wraps a trigger and a `Dialog` |

Icons (use as components): `window.S2.HelpCircle`, `window.S2.Bell`.

Also exposed: `window.S2.React` and `window.S2.ReactDOM` (React 19, bundled in). Use these — do **not** load React from a CDN.

## How to use them — critical rules

1. **Everything is on `window.S2.*`** — `window.S2.Button`, `window.S2.Provider`, `window.S2.HelpCircle`, `window.S2.React`, `window.S2.ReactDOM`, etc.
2. **Author with `window.S2.React.createElement`. NO JSX. NO Babel. NO `type="text/babel"`. NO `type="text/jsx"`. NO transpile step of any kind.** Claude Design's default authoring mode is Babel-standalone + JSX — **that must NOT be used here.** The bundle runs as a plain `<script>`; JSX would never compile and Babel would conflict with the bundled React. Write `React.createElement(...)` (or alias it, e.g. `const h = window.S2.React.createElement`).
3. **Render with `window.S2.ReactDOM.createRoot`** into your mount node (`#root`).
4. **Wrap the whole app in `window.S2.Provider`** with an explicit `colorScheme`. Spectrum components only render correctly inside a `Provider`.
5. **Load exactly ONE bundle `<script>`** (React is inside it) plus the two CSS `<link>`s, all from the starter template. Do **not** add a React CDN `<script>` and do **not** add Babel.

## Color scheme

The starter template includes a small **pre-hydration script** in `<head>` that reads `localStorage` key **`eprlive-color-scheme`** (default `light`) and sets `document.documentElement`'s `data-color-scheme` attribute before React mounts (avoids a flash). Pass the matching value to `Provider`'s `colorScheme`.

To switch themes: set the key and reload, e.g. `localStorage.setItem('eprlive-color-scheme', 'dark'); location.reload();`.

## Out of scope (forbidden)

- **Any component NOT in the table above** — e.g. `TableView`, `Avatar` (with text initials), `TextField`, `Tabs`, `ComboBox`, etc. They are **not** on `window.S2` and cannot be imported, required, or reached into the bundle. Do not invent or reference them.
- **JSX, Babel, `type="text/babel"`/`type="text/jsx"`, importmaps, or any extra React/bundler `<script>`.**
- **Props/variants not listed above.** Stick to well-known Spectrum props (`variant`, `size`, `isSelected`, `isIndeterminate`, `label`, `colorScheme`). When you need a control that isn't here, do not fake it — the surface is fixed.

To add a component beyond this set, the design system's source fixture must be extended and the bundle rebuilt by a maintainer; consumers cannot do this from the page.

## Usage example (no JSX)

```html
<div id="root"></div>
<!-- The bundle <script> + CSS <link>s come from claude-design-starter.html -->
<script>
  var S2 = window.S2;
  var h = S2.React.createElement;

  function App() {
    return h(S2.Provider, { colorScheme: 'light' },
      h('div', { style: { padding: 24, display: 'flex', gap: 12, alignItems: 'center' } },
        h(S2.Button, { variant: 'accent' }, 'Save'),
        h(S2.Badge, { variant: 'positive' }, 'Active'),
        h(S2.HelpCircle, null)
      )
    );
  }

  S2.ReactDOM.createRoot(document.getElementById('root')).render(h(App));
</script>
```

This pattern — `Provider` wrapping content built with `window.S2.React.createElement`, mounted via `window.S2.ReactDOM.createRoot` — is the only supported way to build EPRLive screens in Claude Design.
