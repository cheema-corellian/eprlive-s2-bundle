// src/shim/jsx-runtime.js
//
// Plan ref: MODE3_IMPLEMENTATION_PLAN.md §3.2.2 (peer-review Finding 2 / A8).
//
// S2's published dist files (e.g. @react-spectrum/s2/dist/private/Button.mjs)
// `import { jsx, jsxs, Fragment } from 'react/jsx-runtime'`. The Vite config
// aliases `react/jsx-runtime` and `react/jsx-dev-runtime` to this file so the
// jsx runtime resolves to a tiny shim we control — one that uses the
// externalised React global (`window.React`) at runtime rather than dragging
// React internals into the bundle.
//
// `react` itself is in rollupOptions.external, so `createElement` and
// `Fragment` imports below resolve to `window.React.createElement` /
// `window.React.Fragment` at runtime via the IIFE wrapper's `React` param.

import { createElement, Fragment } from 'react';

export function jsx(type, props, key) {
  if (props == null) {
    return key == null
      ? createElement(type)
      : createElement(type, { key });
  }
  const { children, ...rest } = props;
  const propsWithKey = key == null ? rest : { ...rest, key };
  return createElement(type, propsWithKey, children);
}

export const jsxs = jsx;
export const jsxDEV = jsx;

export { Fragment };
