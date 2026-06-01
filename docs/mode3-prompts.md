# Mode 3 — canned prompts for Claude Design

Copy-paste prompts for driving **Claude Design** (https://claude.ai/design) with
the EPRLive design system. Mode 3 ships S2 as a single UMD bundle on
`window.S2` — there is **no build step, no transpiler, and no JSX** in this
runtime. Everything is authored with `window.S2.React.createElement`.

These prompts exist because Claude Design's *native* authoring style is
Babel-standalone + JSX (`<script type="text/babel">`). That path is
incompatible with Mode 3 and **must be explicitly forbidden in every prompt**
(see the [B.1 findings](../MODE3_IMPLEMENTATION_PLAN.md) — the injected
"omelette" preview harness only rewrites `type="text/babel"` / `type="text/jsx"`
scripts, so plain `<script>` + `createElement` is the only collision-free path).

> The bundle exposes the **full Spectrum 2 surface**: every top-level component
> on `window.S2.*` and every icon on `window.S2.icons.*` (plus `window.S2.React`
> / `window.S2.ReactDOM`). Enumerate what's available at runtime with
> `Object.keys(window.S2)` and `Object.keys(window.S2.icons)` rather than
> memorizing a list. The generated manifest
> (`tools/s2-prebuild/src/supported-components.json`) and `DESIGN.md` describe
> the same surface.

---

## 1. Bootstrap prompt — get a working scaffold

Use this first, to stand up an EPRLive page from the starter template.

> Build an EPRLive screen using the EPRLive design system.
>
> Use **exactly** the HTML in `template/claude-design-starter.html` as the base
> page. Do **not** modify, reorder, or remove any `<script>` or `<link>` tag in
> it — the two stylesheet `<link>`s and the single `s2-bundle.umd.js` `<script>`
> must stay byte-for-byte as written, including their pinned jsDelivr URLs.
>
> All UI must be authored with `window.S2.React.createElement` (the template
> aliases it to `h`). Components live on `window.S2.*` (e.g. `window.S2.Button`,
> `window.S2.Provider`, `window.S2.Tabs`); icons live on `window.S2.icons.*`
> (e.g. `window.S2.icons.HelpCircle`); React and ReactDOM are `window.S2.React`
> and `window.S2.ReactDOM`. The full Spectrum 2 surface is available — enumerate
> it with `Object.keys(window.S2)` / `Object.keys(window.S2.icons)`.
>
> **Do NOT add Babel, babel-standalone, `<script type="text/babel">`, or
> `<script type="text/jsx">`. Do NOT write JSX. Do NOT add a separate React
> `<script>` tag** — React 19 is already bundled inside `s2-bundle.umd.js`, and
> a second React causes "Invalid hook call" and a blank page. There is no
> transpile step in this runtime; `React.createElement` is the only supported
> way to build UI.
>
> Replace the demo `App()` body with: [describe your screen here, using only
> components from `DESIGN.md` / `supported-components.json`].

Why each clause matters:
- **"exactly the HTML" / "don't modify script/link tags"** — the bundle and its
  CSS must load from the pinned SHA; rewriting tags breaks the load or pins to a
  stale ref.
- **"no Babel / no JSX / no second React"** — Claude Design defaults to JSX +
  Babel and will reach for it unless told not to; a second React breaks hooks.

---

## 2. Discover-and-use prompt

The full Spectrum 2 surface is already in the bundle, so there is **no rebuild
to add a component** — any top-level component and any icon is reachable right
away. Use this prompt to find and place one on an existing scaffold.

> Render a `<ComponentName>` with these props: [list props/values].
>
> Per the EPRLive design system, the full Spectrum 2 surface is already
> available — there is no rebuild needed. Components are on `window.S2.*` and
> icons are on `window.S2.icons.*`. If you're unsure of the exact export name,
> enumerate it at runtime: `Object.keys(window.S2)` lists every component (plus
> `React`/`ReactDOM`/`icons`) and `Object.keys(window.S2.icons)` lists every
> icon. Build it with `window.S2.React.createElement` — no JSX. See `DESIGN.md`
> for usage and a11y notes. Do not introduce Babel or JSX, and do not load any
> additional `<script>`/`<link>` tags.

Example (a Picker, in `createElement` form):

```js
var h = window.S2.React.createElement;
h(window.S2.Picker, { label: 'Reporting period', defaultSelectedKey: 'q2' },
  h(window.S2.PickerItem, { id: 'q1' }, 'Q1 2026'),
  h(window.S2.PickerItem, { id: 'q2' }, 'Q2 2026'),
  h(window.S2.PickerItem, { id: 'q3' }, 'Q3 2026')
);
```

Collection components (`Picker`/`PickerItem`, `MenuTrigger`/`Menu`/`MenuItem`)
need each item to carry a stable `id`. Icons are reached from the `icons`
namespace: `h(window.S2.icons.HelpCircle, { 'aria-label': 'Help' })`.

---

## 3. Theme / color-scheme prompt — switch to dark

> Switch the page to the dark color scheme. Set the `localStorage` key
> `eprlive-color-scheme` to `'dark'` and reload the page:
>
> ```js
> localStorage.setItem('eprlive-color-scheme', 'dark');
> location.reload();
> ```
>
> The pre-hydration script in `<head>` reads that key before the bundle loads
> and sets `data-color-scheme="dark"` on `<html>`; the app then passes the same
> value to `window.S2.Provider`'s `colorScheme` prop so React and the page
> agree. Do not hardcode `colorScheme="dark"` on `Provider` — read it from
> `document.documentElement.getAttribute('data-color-scheme')` as the template
> does. To return to light: set the key to `'light'` and reload (unset defaults
> to light).

**Verify:** after reload, Spectrum dark tokens apply — the page background goes
dark and component chrome (Button, Badge) uses dark-theme colors. If the page
stays light, the `localStorage` key didn't take or `Provider`'s `colorScheme`
wasn't wired to `data-color-scheme`.

---

## 4. Export-and-verify checklist

After Claude Design exports standalone HTML, run through this before treating
the page as done:

- [ ] **Script URL matches the published bundle.** The exported `<script src>`
      and both `<link href>` point at
      `https://cdn.jsdelivr.net/gh/cheema-corellian/eprlive-s2-bundle@<sha>/assets/...`
      with the **same pinned SHA** as the starter template — not `@main`, not a
      Claude-Design-rewritten/inlined URL.
- [ ] **No Babel / no JSX leaked in.** No `<script type="text/babel">`,
      `type="text/jsx">`, no `babel-standalone`, and no second
      `react`/`react-dom` `<script>` tag. The app `<script>` is plain and uses
      `window.S2.React.createElement`.
- [ ] **Runs in a real browser.** Open the exported file (or serve it with
      `python3 -m http.server`) in a normal browser tab — not just Claude
      Design's preview. The page renders with real Spectrum chrome.
- [ ] **Console is clean.** Open DevTools. Expect zero errors. In particular:
  - **"Invalid hook call"** → a *second* React got loaded (a stray React
    `<script>`, or Babel pulling its own). Fix: there must be exactly one bundle
    script and no separate React.
  - **"cannot be rendered outside a collection"** → a collection item
    (`MenuItem`/`PickerItem`) was rendered outside its parent (`Menu`/`Picker`).
  - **`window.S2 is undefined`** → the bundle `<script>` 404'd or didn't run
    (check the Network tab and the pinned SHA).
- [ ] **Interactions work.** Open a `MenuTrigger` menu, a `Picker` listbox, and
      a `DialogTrigger` dialog — all should overlay correctly.
- [ ] **Theme round-trips.** Toggle `eprlive-color-scheme` between `light` and
      `dark`, reload, confirm both render correctly.

---

## See also

- `DESIGN.md` — consumer-facing component reference and API surface.
- `template/claude-design-starter.html` — the canonical starter (the working
  example these prompts build on).
- `MODE3_IMPLEMENTATION_PLAN.md` §14.1 / §14.4 — the Claude Design ingestion
  findings (verbatim-export, the omelette harness, the no-React-collision
  confirmation) these prompts are designed around.
