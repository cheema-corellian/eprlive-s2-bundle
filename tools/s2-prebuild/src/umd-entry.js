// AUTO-GENERATED from src/supported-components.json by scripts/generate-entry.cjs.
// Do not edit by hand.
//
// Plan ref: MODE3_IMPLEMENTATION_PLAN.md §3.2.3, §4.2.
//
// Vite's `build.lib.name: 'S2'` assigns every named export below to
// window.S2.* under IIFE format.
//
// React 19 has no official UMD build, so React and ReactDOM are bundled
// into this entry alongside S2 and re-exported on window.S2 so consumers
// reach them through the same namespace (window.S2.React,
// window.S2.ReactDOM). See MODE3_IMPLEMENTATION_PLAN.md Block A Q3 follow-up.
//
// To add a component: edit supported-components.json, then run
//   `npm run build` (which invokes scripts/generate-entry.cjs).

import * as React from 'react';
import * as ReactDOM from 'react-dom/client';

export {
  Provider,
  Button,
  MenuTrigger,
  Menu,
  MenuItem,
  Picker,
  PickerItem,
  DialogTrigger,
  Dialog,
} from '@react-spectrum/s2';

export { React, ReactDOM };
