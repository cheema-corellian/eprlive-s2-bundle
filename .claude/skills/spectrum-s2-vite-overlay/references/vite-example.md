# Official S2 Vite Example Project

Annotated reference files from Adobe's official React Spectrum S2 Vite example at `react-spectrum/examples/s2-vite-project/`.

## vite.config.ts

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import macros from 'unplugin-parcel-macros';

export default defineConfig({
  plugins: [
    macros.vite(),  // Must be before react()
    react()
  ],
  build: {
    target: ['es2022'],
    cssMinify: 'lightningcss',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/macro-(.*)\.css$/.test(id) || /@react-spectrum\/s2\/.*\.css$/.test(id)) {
            return 's2-styles';
          }
        }
      }
    }
  }
});
```

Note: The official example does not include `optimize-locales-plugin`. Add it for production projects that support specific locales.

## package.json (dependencies)

```json
{
  "dependencies": {
    "@react-spectrum/s2": "latest",
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.2.1",
    "lightningcss": "^1.27.0",
    "typescript": "^5.2.2",
    "unplugin-parcel-macros": "latest",
    "vite": "^5.2.0"
  }
}
```

## tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "allowJs": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

Key points:
- `moduleResolution: "bundler"` is required for macro imports
- `allowJs: true` allows `.jsx` component files
- No non-wildcard `paths` aliases

## src/main.tsx

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
```

Note: The example wraps `Provider` inside `App.tsx` rather than in `main.tsx`. Either approach works.

## src/App.tsx (structure)

```tsx
import React, { useState } from "react";
import "@react-spectrum/s2/page.css";
import { Provider, /* components */ } from "@react-spectrum/s2";
import { style } from "@react-spectrum/s2/style" with { type: "macro" };

// Lazy load infrequently-used components
const Lazy = React.lazy(() => import('./Lazy'));

function App() {
  let [isLazyLoaded, setLazyLoaded] = useState(false);
  return (
    <Provider elementType="main">
      {/* Always-loaded components (buttons, tables, menus, etc.) */}

      {/* On-demand lazy loading */}
      {!isLazyLoaded && (
        <ActionButton onPress={() => setLazyLoaded(true)}>Load more</ActionButton>
      )}
      {isLazyLoaded && (
        <React.Suspense fallback={<>Loading</>}>
          <Lazy />
        </React.Suspense>
      )}
    </Provider>
  );
}
```

Key patterns:
- `Provider elementType="main"` renders semantic HTML
- `page.css` imported at the top
- `React.lazy` for code-splitting less-used components (color pickers, date pickers, dialogs)
- `React.Suspense` with fallback for loading state
