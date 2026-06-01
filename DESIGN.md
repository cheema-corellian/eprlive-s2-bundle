# EPRLive Design System (Mode 3) — system description for Claude Design

## What this is

The EPRLive design system is **Adobe Spectrum 2** (`@react-spectrum/s2`) delivered as a single **prebuilt UMD bundle** with **React 19 bundled inside it**. You add one `<script>` and two `<link>`s to an HTML page and the **full Spectrum 2 surface** becomes available on `window.S2.*`. There is **no build step, no bundler, no transpiler, no importmap, and no separate React CDN script.**

The exact `<script>`/`<link>` tags (jsDelivr URLs, pinned to an immutable SHA/tag) live in the starter template (`template/claude-design-starter.html`). Always start from that template and **do not modify or remove its `<script>`/`<link>` tags.**

## Available components and icons

The bundle exposes essentially **every top-level Spectrum 2 component** (129 of them, built against `@react-spectrum/s2` 1.4.0) plus **every Spectrum 2 icon** (410 of them):

- **Components** sit at the top level: `window.S2.<ComponentName>` — e.g. `window.S2.Button`, `window.S2.Switch`, `window.S2.TableView`, `window.S2.Tabs`, `window.S2.Provider`, `window.S2.Picker`, `window.S2.Dialog`.
- **Icons** sit under a namespace: `window.S2.icons.<IconName>` — e.g. `window.S2.icons.Bell`, `window.S2.icons.Calendar`, `window.S2.icons.HelpCircle`. Icons are **never** at the top level.

> **Why icons are namespaced:** 9 icon names collide with component names (`Calendar`, `Collection`, `Image`, `Keyboard`, `Link`, `Skeleton`, `Switch`, `Tag`, `Text`). Putting icons under `window.S2.icons.*` keeps **both** every component **and** every icon reachable without one shadowing the other.

Also exposed at the top level: `window.S2.React` (React 19.2.6) and `window.S2.ReactDOM` (`react-dom/client`). Use these — do **not** load React from a CDN.

### Discover the surface at runtime

Don't memorize a component or icon list — enumerate it from the live bundle:

```js
// Every component, plus React, ReactDOM, and the `icons` namespace object:
Object.keys(window.S2);
// => ['Provider', 'Button', 'ActionButton', 'Badge', 'Switch', 'Tabs',
//     'TableView', /* … */, 'React', 'ReactDOM', 'icons']

// Every icon name:
Object.keys(window.S2.icons);
// => ['Add', 'Bell', 'Calendar', 'HelpCircle', /* … 410 names … */]
```

This is the recommended way to confirm a component or icon name exists before you reference it.

## How to use them — critical rules

1. **Components are on `window.S2.*`; icons are on `window.S2.icons.*`** — `window.S2.Button`, `window.S2.Provider`, `window.S2.icons.HelpCircle`, `window.S2.React`, `window.S2.ReactDOM`, etc.
2. **Author with `window.S2.React.createElement`. NO JSX. NO Babel. NO `type="text/babel"`. NO `type="text/jsx"`. NO transpile step of any kind.** Claude Design's default authoring mode is Babel-standalone + JSX — **that must NOT be used here.** The bundle runs as a plain `<script>`; JSX would never compile and Babel would conflict with the bundled React. Write `React.createElement(...)` (or alias it, e.g. `const h = window.S2.React.createElement`).
3. **Render with `window.S2.ReactDOM.createRoot`** into your mount node (`#root`).
4. **Wrap the whole app in `window.S2.Provider`** with an explicit `colorScheme`. Spectrum components only render correctly inside a `Provider`.
5. **Load exactly ONE bundle `<script>`** (React is inside it) plus the two CSS `<link>`s, all from the starter template. Do **not** add a React CDN `<script>` and do **not** add Babel.

## Accessibility — non-negotiable per-component requirements

Spectrum components enforce a11y at runtime. The common hard requirements:

- **Form fields need a `label`** (e.g. `Picker`, `TextField`, `ComboBox`).
- **`Tabs` requires an `aria-label`** (or `aria-labelledby`).
- **Icon-only buttons need an `aria-label`** describing the action.
- **Collection items need a stable `id`** (e.g. `PickerItem`, `MenuItem`, `TabList`/`Tab` items).

When in doubt, supply an accessible name. Spectrum will warn (or throw) if a required one is missing.

## Color scheme

The starter template includes a small **pre-hydration script** in `<head>` that reads `localStorage` key **`eprlive-color-scheme`** (default `light`) and sets `document.documentElement`'s `data-color-scheme` attribute before React mounts (avoids a flash). Pass the matching value to `Provider`'s `colorScheme`.

To switch themes: set the key and reload, e.g. `localStorage.setItem('eprlive-color-scheme', 'dark'); location.reload();`.

## Sizing note

The bundle is a **design-time-only** tool, so its parse cost is an accepted tradeoff for full coverage: `s2-bundle.umd.js` ≈ 1.84 MB raw / 369 KB Brotli (jsDelivr serves Brotli), and `s2-bundle.css` ≈ 92 KB raw / 15 KB Brotli.

## Out of scope (forbidden)

- **JSX, Babel, `type="text/babel"`/`type="text/jsx"`, importmaps, or any extra React/bundler `<script>`.**
- **Reaching for React or any S2 module from a CDN / esm.sh / importmap.** Everything you need is already on `window.S2`.

The surface is wide — almost any real top-level S2 component and any S2 icon is already present. If `Object.keys(window.S2)` (or `Object.keys(window.S2.icons)`) doesn't list a name, it isn't in the bundle; don't invent or fake it.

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
        h(S2.icons.HelpCircle, { 'aria-label': 'Help' })
      )
    );
  }

  S2.ReactDOM.createRoot(document.getElementById('root')).render(h(App));
</script>
```

This pattern — `Provider` wrapping content built with `window.S2.React.createElement`, mounted via `window.S2.ReactDOM.createRoot`, components from `window.S2.*` and icons from `window.S2.icons.*` — is the only supported way to build EPRLive screens in Claude Design.
