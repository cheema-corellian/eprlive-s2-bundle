# Build Gotchas

Common build-time issues when using React Spectrum S2 with Vite and `unplugin-parcel-macros`.

## Parcel Resolver vs TS Path Aliases

**Symptom:** Build fails with `Could not resolve module "@react-spectrum/s2/style"` even though `tsc` and Node resolution work.

**Root cause:** A non-wildcard TS path alias such as:

```json
"paths": {
  "@types": ["src/types/index.ts"]
}
```

Parcel's resolver (used by `unplugin-parcel-macros`) fails when such an alias exists.

**Fix:** Remove the non-wildcard alias and use the existing wildcard alias instead. Replace imports like `@types` with `@/types` (assuming `@/*` is already mapped to `src/*`).

**Debug check:**

```bash
node -e "const {NodePackageManager}=require('@parcel/package-manager');const {NodeFS}=require('@parcel/fs');const path=require('path');const pm=new NodePackageManager(new NodeFS(), process.cwd());pm.resolve('@react-spectrum/s2/style', path.resolve('src/App.tsx')).then(console.log).catch(console.error);"
```

If that fails, check `tsconfig.json` for non-wildcard `paths` aliases.

## LightningCSS Dependency

If `vite.config.ts` sets `cssMinify: "lightningcss"`, you must add:

```bash
pnpm add -D lightningcss
```

Otherwise Vite fails at build time with `Cannot find package 'lightningcss'`.

## Known-Good Plugin Order

Known working order for Vite plugins:

```ts
plugins: [
  macros.vite(),
  optimizeLocales.vite(...),
  react(),
]
```

This matches the official example and avoids macro processing issues. `macros.vite()` **must** come before `react()`.

## Always Use `tsc -b` for Verification

`tsc --noEmit` and `tsc -b` can produce different results. Always use `tsc -b` (or the project's `pnpm build` script) for final verification.

**Why they differ:**
- `tsc -b` uses project references from `tsconfig.json` and compiles each referenced project independently
- `noUnusedLocals: true` and `noUnusedParameters: true` in `tsconfig.app.json` are strictly enforced in `-b` mode
- `-b` mode may catch unused imports/variables that `--noEmit` misses

**Practical impact during S2 migration:** You frequently swap out components and leave unused imports behind. `tsc --noEmit` may not catch them, but `tsc -b` will treat them as hard errors.

## CSS Cascade Layer Setup

S2 uses CSS Cascade Layers (the `_` layer). Any global CSS not in a layer will override S2 styles because unlayered CSS has higher specificity than layered CSS.

**Required setup in your root CSS file (e.g., `index.css`):**

```css
/* Place custom layer before S2's _ layer so S2 styles take precedence */
@layer custom, _;

@layer custom {
  /* All your global resets, custom styles, etc. go here */
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  body {
    font-family: 'Inter', sans-serif;
  }
}
```

**Key rules:**
- The `@layer` declaration must be at the top of the file (before any other rules)
- All custom global styles must be wrapped in `@layer custom { ... }`
- Styles outside any layer will override S2 component styles

## Native Elements Need Explicit Font-Family

**Symptom:** Native HTML elements (`<div>`, `<span>`, `<textarea>`, etc.) render in Times New Roman or browser default serif font, even though S2 components display correctly.

**Root cause:** The S2 `Provider` component applies fonts only to S2 components. It does NOT set a global `font-family` on `<body>` or the DOM root.

**Fix:** Set a global font-family in your root CSS file, inside the custom cascade layer:

```css
@layer custom {
  html, body, #root {
    font-family: 'Adobe Clean', 'Source Sans Pro', -apple-system, BlinkMacSystemFont,
      'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
}
```

Alternatively, apply `font: 'body'` via the style macro on every top-level native wrapper, but the global CSS approach is more practical.

## `flex` Shorthand Behavior

- On the `styles` prop of S2 components: `flex` shorthand is **NOT supported**. Use `flexGrow`, `flexShrink`, `flexBasis` individually.
- In the `style()` macro for native elements: `flex: 1` may compile but prefer explicit `flexGrow: 1` for clarity and consistency.
- In the `styles` prop allowed list: only `flexGrow`, `flexShrink`, `flexBasis` are listed — never `flex`.

## Build Dependencies and Package Names

Correct npm package names and imports for S2 build setup:

```bash
# Runtime dependency
pnpm add @react-spectrum/s2

# Dev dependencies (build-time only)
pnpm add -D unplugin-parcel-macros @react-aria/optimize-locales-plugin
```

**Common mistake:** The optimize-locales plugin is under `@react-aria`, NOT `@react-spectrum`:
- Correct: `@react-aria/optimize-locales-plugin`
- Wrong: `@react-spectrum/optimize-locales-plugin` (404 error)

**Dependency classification:**

| Package | Type |
|---------|------|
| `@react-spectrum/s2` | `dependencies` |
| `unplugin-parcel-macros` | `devDependencies` |
| `@react-aria/optimize-locales-plugin` | `devDependencies` |
| `lightningcss` (if used) | `devDependencies` |
