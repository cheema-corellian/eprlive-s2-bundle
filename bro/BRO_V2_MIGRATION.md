# Updating BRO V2 to the refreshed EPRLive Spectrum design system

This note is for the **BRO V2** project (or any other project in this design tool that imports the EPRLive design system). It explains what changed in the system and what you should change inside BRO V2 so screens stay aligned with the canonical web-app kit.

A full change log lives in `ui_kits/web_app_s2/SPECTRUM_2_CONFORMANCE_CHANGES.md`. This file is the **applied summary** — what it means for downstream projects.

---

## Step 1 — Pull in the refreshed system

In the BRO V2 project's composer, attach (or re-attach) this design system project so its skill prompt and `ui_kits/web_app_s2/` source tree are visible. The asset paths inside the design system did not change:

| What you reference | Path |
|---|---|
| Skill prompt | `SKILL.md` |
| Brand + voice rules | `README.md` |
| Color tokens / type / spacing | `colors_and_type.css` |
| Canonical web-app kit | `ui_kits/web_app_s2/` |
| Live in-browser demo | `ui_kits/web_app/` |
| Marketing kit | `ui_kits/marketing/` |

Then in your BRO V2 chat, say something like:

> "Re-read the EPRLive design system; the web-app kit was refreshed. Use the new top-bar-only shell, hash routing, and bare-table dashboard pattern from `ui_kits/web_app_s2/`."

---

## Step 2 — Update the app shell (biggest change)

The shell has been **flattened to a single content column with a 64px top bar**. There is no left navigation rail anymore.

| Before (BRO V2 may still match this) | After |
|---|---|
| 240px left `SideNav` + 56px top bar + main column | 64px top bar + main column |
| Global `SearchField` in the top bar | Removed — no global search in chrome |
| Small logo (22px tall) | Larger logo (32px tall) inside a 184px brand slot |
| Nav rendered as a list of in-page buttons | Nav rendered as **three grouped `MenuTrigger` menus** (Reporting / Funding / Account) in the top bar, each containing the relevant `MenuItem`s with `aria-current="page"` on the selected one |

**Concrete edits inside BRO V2:**

1. Open BRO V2's equivalent of `src/AppShell.tsx` (or whichever file holds the chrome). Delete the `SideNav` component and the `SearchField` from the top bar.
2. Replace each old nav button group with the `MenuTrigger` pattern below. Import sources are subpaths only.
   ```tsx
   import { ActionButton } from "@react-spectrum/s2/ActionButton";
   import { Menu, MenuItem, MenuTrigger, Text } from "@react-spectrum/s2/Menu";

   <MenuTrigger>
     <ActionButton>Reporting</ActionButton>
     <Menu
       aria-label="Reporting navigation"
       selectionMode="single"
       selectedKeys={isInReporting ? new Set([navKey]) : new Set()}
       onAction={(key) => onNav(String(key))}
     >
       <MenuItem id="dashboard" textValue="Dashboard">
         <HomeIcon /><Text slot="label">Dashboard</Text>
       </MenuItem>
       {/* …more items… */}
     </Menu>
   </MenuTrigger>
   ```
3. Change the shell's grid to a single column and two rows. The S2 `style` macro does **not** support `gridArea` shorthands or named grid lines — switch any of those to long-hand:
   ```ts
   const shellStyles = style({
     position: "fixed",
     insetX: 0,
     insetY: 0,
     display: "grid",
     gridTemplateColumns: "1fr",
     gridTemplateRows: "64px 1fr",
   });

   const topbarStyles = style({
     gridColumnStart: "1",
     gridColumnEnd: "-1",
     gridRowStart: "1",
     gridRowEnd: "2",
     /* …rest of styles… */
   });
   ```
4. Keep the right-side cluster: Help and Notifications as `ActionButton`s, plus the `Avatar`. Both `ActionButton`s **must** carry an `aria-label`.

---

## Step 3 — Color scheme initialization

The new shell expects the color scheme to be set on `<html>` **before React mounts**, then re-synced by React after.

1. In BRO V2's `index.html`, drop the hard-coded `data-color-scheme="light"` and add a pre-hydration script that reads `eprlive-color-scheme` from `localStorage` and defaults to `"light"`:
   ```html
   <html lang="en" data-background="base">
     <head>
       <script>
         (function () {
           try {
             var cs = localStorage.getItem("eprlive-color-scheme");
             document.documentElement.dataset.colorScheme =
               (cs === "light" || cs === "dark") ? cs : "light";
           } catch (e) {}
         })();
       </script>
   ```
2. In your `App.tsx`, initialize a `colorScheme` state from `localStorage`, sync it onto `document.documentElement.dataset.colorScheme` with `useLayoutEffect`, and pass the same value to `<Provider colorScheme={…}>`. This keeps the React context and the document-level attribute in lockstep.
3. If BRO V2 already has a light/dark toggle UI, make sure its setter writes **both** `localStorage["eprlive-color-scheme"]` and the React state.

---

## Step 4 — Hash-based routing (state-based screens)

If BRO V2 doesn't yet use a real router, mirror the new pattern: derive the screen from `window.location.hash`, listen for `hashchange`, and `history.pushState(null, "", "#<key>")` inside `onNav`. Direct deep-links like `#periods` or `#settings` then work.

If BRO V2 already uses `react-router-dom`, you can skip this step — just make sure you pass `router={{ navigate, useHref }}` into the S2 `<Provider>` so navigation inside menus and `Link`s goes through the right router.

---

## Step 5 — Tables: remove decorative card wrappers; align numerics

This applies to **every screen in BRO V2 that renders a Spectrum `TableView`**.

1. **Do not wrap a `TableView` inside another bordered/rounded "section card" `<div>`** just to give it a header bar. The result reads visually as a table-inside-a-table and the rounded outer corners clash with the table's own inner header corners.
   - Replace the card with a flat `<div>` that holds a small section header (h3 + optional "View all" button), then drop the `TableView` directly below it.
2. **Numeric columns get `align="end"` on both `Column` and `Cell`.** Then, because S2's internal label box for header text doesn't match the cell value box exactly, wrap the header label in a small shim:
   ```tsx
   const numericColumnHeaderStyles = style({ marginEnd: 8 });

   <Column id="amount" align="end">
     <span className={numericColumnHeaderStyles}>Amount</span>
   </Column>
   <Cell align="end">{money(p.amount)}</Cell>
   ```
   Apply this to every numeric column header (Hours, Amount, Employers, NEBF, NEAP, H&W, etc.). The cells themselves don't need the shim — they're already rendered as plain values.

---

## Step 6 — Accessibility pass on icon-only buttons

Every `Button` or `ActionButton` whose visible content is a single icon **must** have an `aria-label`. The new web-app kit added labels to:

| Surface | Button | Label |
|---|---|---|
| Dashboard | Download | "Download dashboard report" |
| Dashboard | Add | "Add reporting period" |
| Periods | Download | "Download reporting periods" |
| Periods | Add | "Add reporting period" |
| Periods | Filter | "Filter reporting periods" |
| Period detail | Back chevron | "Back to reporting periods" |
| Period detail | Download | "Download {period} reports" |
| Period detail | Release | "Release selected reports" |
| Settings | Help glyph | "Contact support" |
| Top bar | Help | "Help" |
| Top bar | Notifications | "Notifications" |

In BRO V2, grep for `<Button` and `<ActionButton` whose children are only an icon component and add a label. Also drop any redundant `variant="primary"` defaults that crept in — `primary` is the default.

---

## Step 7 — Package versions (only if you bump BRO V2's deps)

The canonical kit was rolled forward to React 19 / Vite 8 / TypeScript 6 / `@vitejs/plugin-react` 6 / `lightningcss` 1.32. If BRO V2 is still on the older stack, you have two safe choices:

- **Stay on 18 / 5 / 5.** The S2 1.3.1 API surface used by both kits compiles identically — none of the source-code changes above depend on React 19.
- **Bump together.** Run `ncu -u` then `pnpm install`. Confirm `pnpm typecheck` and `pnpm build` both pass before pushing. The only post-bump issue we hit was unrelated to the system and self-resolved.

---

## Quick checklist for the BRO V2 PR

- [ ] Sidebar deleted; nav lives in three top-bar `MenuTrigger` menus
- [ ] Global `SearchField` removed from the top bar
- [ ] Logo rendered at 32px height inside the brand slot
- [ ] Shell uses long-hand grid properties, not `gridArea` shorthands
- [ ] `index.html` has the pre-hydration color-scheme script (no hard-coded `data-color-scheme`)
- [ ] `App.tsx` initializes color scheme from `localStorage`, syncs it to `<html>`, and passes it to `<Provider>`
- [ ] Direct hash URLs (`#dashboard`, `#periods`, `#settings`) resolve to the right screen
- [ ] No `TableView` is wrapped inside a decorative bordered card
- [ ] Numeric columns: `align="end"` on `Column` + `Cell`, header label wrapped in a `marginEnd: 8` `<span>`
- [ ] Every icon-only button has a real `aria-label`
- [ ] No `UNSAFE_className` or `UNSAFE_style` introduced; no third-party icons or component libraries
- [ ] `pnpm typecheck` and `pnpm build` both clean

If any of these are ambiguous in your codebase, point me at the file in BRO V2 and I can make the edit directly.
