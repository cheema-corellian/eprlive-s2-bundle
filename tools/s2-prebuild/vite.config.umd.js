// vite.config.umd.js — emits assets/s2-bundle.umd.js (IIFE / window.S2.*).
//
// Plan refs:
//   - MODE3_IMPLEMENTATION_PLAN.md §3.2.2 (UMD/IIFE build config)
//   - Block A Q3 (React 19 runtime; no overrides/resolutions needed)
//   - Peer-review Finding 2 / A8 (react/jsx-runtime shim)
//   - Peer-review Finding 3 (macros.vite() before react())

import { fileURLToPath } from 'node:url';
import { existsSync, rmSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import macros from 'unplugin-parcel-macros';
import react from '@vitejs/plugin-react';

const shimPath = fileURLToPath(new URL('./src/shim/jsx-runtime.js', import.meta.url));

// Vite library mode names emitted CSS after the package (`eprlive-s2-prebuild.css`).
// We don't want that file — the canonical CSS comes from build:css. Delete it
// after the UMD build closes so only s2-bundle.umd.js remains from this build.
function removeDefaultLibCss() {
  return {
    name: 'eprlive-remove-default-lib-css',
    apply: 'build',
    closeBundle() {
      const root = fileURLToPath(new URL('.', import.meta.url));
      const stray = path.join(root, '..', '..', 'assets', 'eprlive-s2-prebuild.css');
      if (existsSync(stray)) {
        rmSync(stray);
        // eslint-disable-next-line no-console
        console.log(`remove-default-lib-css: removed ${stray}`);
      }
    },
  };
}

export default defineConfig({
  // Bug fix (Block B.1): the IIFE bundle threw "ReferenceError: process is not
  // defined" at load in the browser. Vite library/IIFE mode does NOT auto-replace
  // `process.env.NODE_ENV` the way app builds do, so the bundled React 19 /
  // ReactDOM hit a bare `process` at runtime and the IIFE threw before assigning
  // window.S2 (consumers saw "Script error" + window.S2 === undefined). React 19
  // has no UMD build, so it is bundled inside this IIFE. Statically replacing
  // process.env.NODE_ENV fixes the init path.
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },

  plugins: [
    // Order matters (peer-review Finding 3): macros run first so they can
    // hoist the parcel-macros transforms on S2's dist files; the React
    // plugin then transforms our own JSX sources (classic runtime).
    macros.vite(),
    react({ jsxRuntime: 'classic' }),
    removeDefaultLibCss(),
  ],

  resolve: {
    alias: {
      // Peer-review Finding 2 / A8:
      // S2's published dist files (e.g. @react-spectrum/s2/dist/private/Button.mjs)
      // import `react/jsx-runtime` directly. @vitejs/plugin-react's classic
      // runtime only affects our own sources, not node_modules. Aliasing
      // react/jsx-runtime to our shim guarantees the runtime calls into
      // bundled React via `import { createElement } from 'react'` rather
      // than dragging a second copy of the runtime in.
      'react/jsx-runtime': shimPath,
      'react/jsx-dev-runtime': shimPath,
    },
  },

  build: {
    outDir: '../../assets',
    emptyOutDir: false,
    cssCodeSplit: false,
    sourcemap: false,
    lib: {
      entry: 'src/umd-entry.js',
      formats: ['iife'],
      name: 'S2',
      fileName: () => 's2-bundle.umd.js',
    },
    rollupOptions: {
      // React 19 has no UMD build; bundle React inside the S2 IIFE so
      // consumers load a single self-contained <script>. React, ReactDOM,
      // and react-dom/client are NOT external — they get bundled and are
      // re-exposed via window.S2.React / window.S2.ReactDOM (see umd-entry.js).
      external: [],
      output: {
        // Bug fix (Block B.1) belt-and-suspenders: in addition to the `define`
        // above, inject a tiny `process` shim so ANY residual `process.*`
        // access in bundled deps (e.g. process.emit) resolves to a sane default
        // instead of throwing ReferenceError at load, before window.S2 is set.
        //
        // We use `intro` (NOT `banner`): `intro` is emitted INSIDE the IIFE
        // wrapper, so it runs before any bundled module code yet leaves the
        // outer `var S2 = (function(){...})()` assignment on its own line. A
        // `banner` would prepend `var process=...;` ahead of `var S2 =`, and the
        // minifier folds the two into `var process=...,S2=`, which breaks
        // assert-bundle.sh's `var S2 =` grep. `intro` sidesteps that entirely.
        intro:
          'var process=typeof process<"u"&&process||{};' +
          'process.env=process.env||{};' +
          'process.env.NODE_ENV=process.env.NODE_ENV||"production";' +
          'process.emit=process.emit||function(){return false;};',
      },
    },
  },
});
