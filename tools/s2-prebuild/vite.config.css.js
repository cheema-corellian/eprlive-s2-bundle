// vite.config.css.js — emits assets/s2-bundle.css (atomic-classes CSS harvested
// by unplugin-parcel-macros from src/fixture.eprlive.jsx) and copies
// node_modules/@react-spectrum/s2/page.css → assets/s2-page.css.
//
// Plan refs:
//   - MODE3_IMPLEMENTATION_PLAN.md §3.2 (CSS-only build is a separate config)
//   - §7.3 (s2-bundle.css naming — Mode 3 owns this filename)

import { fileURLToPath } from 'node:url';
import { existsSync, copyFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import macros from 'unplugin-parcel-macros';
import react from '@vitejs/plugin-react';

const shimPath = fileURLToPath(new URL('./src/shim/jsx-runtime.js', import.meta.url));

// Tiny inline plugin: after the build, copy @react-spectrum/s2/page.css → assets/s2-page.css.
function copyPageCss() {
  return {
    name: 'eprlive-copy-page-css',
    apply: 'build',
    closeBundle() {
      const root = fileURLToPath(new URL('.', import.meta.url));
      const src = path.join(root, 'node_modules', '@react-spectrum', 's2', 'page.css');
      const destDir = path.join(root, '..', '..', 'assets');
      const dest = path.join(destDir, 's2-page.css');
      if (!existsSync(src)) {
        this.error(
          `copy-page-css: source not found at ${src}. ` +
          `Did @react-spectrum/s2 install correctly?`,
        );
      }
      mkdirSync(destDir, { recursive: true });
      copyFileSync(src, dest);
      // eslint-disable-next-line no-console
      console.log(`copy-page-css: ${src} → ${dest}`);
    },
  };
}

// Vite library mode forces a JS emit alongside the CSS. The CSS-only build
// uses lib: { entry: fixture, formats: ['es'] } purely to drive macro CSS
// extraction — the resulting s2-bundle-css-stub.mjs is dead weight. Strip
// it after the build closes.
function removeCssStubJs() {
  return {
    name: 'eprlive-remove-css-stub-js',
    apply: 'build',
    closeBundle() {
      const root = fileURLToPath(new URL('.', import.meta.url));
      const stray = path.join(root, '..', '..', 'assets', 's2-bundle-css-stub.mjs');
      if (existsSync(stray)) {
        rmSync(stray);
        // eslint-disable-next-line no-console
        console.log(`remove-css-stub-js: removed ${stray}`);
      }
    },
  };
}

export default defineConfig({
  plugins: [
    macros.vite(),
    react({ jsxRuntime: 'classic' }),
    copyPageCss(),
    removeCssStubJs(),
  ],

  resolve: {
    alias: {
      'react/jsx-runtime': shimPath,
      'react/jsx-dev-runtime': shimPath,
    },
  },

  build: {
    outDir: '../../assets',
    emptyOutDir: false,
    cssCodeSplit: false,
    sourcemap: false,
    // Library mode with `formats: ['es']` so Vite is happy emitting a single
    // CSS file alongside a stub JS. We only care about the CSS output.
    lib: {
      entry: 'src/fixture.eprlive.jsx',
      formats: ['es'],
      fileName: () => 's2-bundle-css-stub.mjs',
      cssFileName: 's2-bundle',
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react-dom/client'],
      // treeshake:false is THE enabler for the wide, import-based CSS harvest.
      // unplugin-parcel-macros only emits a component's atomic CSS if that
      // component's module survives in the build graph. The S2 style() macro is
      // static — importing a component emits ALL its variant/size/state/dark-mode
      // atomic classes at build time, so the fixture only needs to IMPORT every
      // component/icon (it does, plus references them via __harvest). But with
      // tree-shaking ON, an imported-but-unrendered component gets shaken out and
      // its CSS is dropped. Disabling tree-shaking retains every imported module
      // so the macro harvests the full surface. (Proven: a single unrendered
      // ColorWheel import added +42KB of CSS once treeshake was off.)
      treeshake: false,
      output: {
        assetFileNames: (assetInfo) => {
          if (assetInfo.name && assetInfo.name.endsWith('.css')) {
            return 's2-bundle.css';
          }
          return assetInfo.name;
        },
      },
    },
  },
});
