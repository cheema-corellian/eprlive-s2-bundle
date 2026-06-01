#!/usr/bin/env node
// scripts/generate-entry.cjs
//
// Plan ref: MODE3_IMPLEMENTATION_PLAN.md §4.2.
//
// Reads src/supported-components.json and writes src/umd-entry.js. Phase 0.1
// can run with the hand-written entry — this script is included for Phase 1+
// readiness so the manifest stays the only place that hand-editing happens.

'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const MANIFEST = path.join(ROOT, 'src', 'supported-components.json');
const ENTRY = path.join(ROOT, 'src', 'umd-entry.js');

function main() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  const components = manifest.components || [];
  const icons = manifest.icons || [];
  if (components.length === 0) {
    console.error('generate-entry: manifest has no components — refusing to write empty entry');
    process.exit(1);
  }

  const names = components.map((c) => c.name);
  const iconNames = icons.map((i) => i.name);
  const lines = [];
  lines.push('// AUTO-GENERATED from src/supported-components.json by scripts/generate-entry.cjs.');
  lines.push('// Do not edit by hand.');
  lines.push('//');
  lines.push('// Plan ref: MODE3_IMPLEMENTATION_PLAN.md §3.2.3, §4.2.');
  lines.push('//');
  lines.push('// Vite\'s `build.lib.name: \'S2\'` assigns every named export below to');
  lines.push('// window.S2.* under IIFE format.');
  lines.push('//');
  lines.push('// React 19 has no official UMD build, so React and ReactDOM are bundled');
  lines.push('// into this entry alongside S2 and re-exported on window.S2 so consumers');
  lines.push('// reach them through the same namespace (window.S2.React,');
  lines.push('// window.S2.ReactDOM). See MODE3_IMPLEMENTATION_PLAN.md Block A Q3 follow-up.');
  lines.push('//');
  lines.push('// Icons are DEFAULT exports from @react-spectrum/s2/icons/<Name>; each is');
  lines.push('// imported here and re-exported under its icon name so it lands on');
  lines.push('// window.S2.<IconName> alongside the components.');
  lines.push('//');
  lines.push('// To add a component or icon: edit supported-components.json, then run');
  lines.push('//   `npm run build` (which invokes scripts/generate-entry.cjs).');
  lines.push('');
  lines.push("import * as React from 'react';");
  lines.push("import * as ReactDOM from 'react-dom/client';");
  lines.push('');
  for (const i of iconNames) {
    lines.push(`import ${i} from '@react-spectrum/s2/icons/${i}';`);
  }
  if (iconNames.length) lines.push('');
  lines.push('export {');
  for (const n of names) {
    lines.push(`  ${n},`);
  }
  lines.push("} from '@react-spectrum/s2';");
  lines.push('');
  lines.push('export { React, ReactDOM };');
  if (iconNames.length) {
    lines.push('');
    lines.push('export {');
    for (const i of iconNames) {
      lines.push(`  ${i},`);
    }
    lines.push('};');
  }
  lines.push('');

  const out = lines.join('\n');
  fs.writeFileSync(ENTRY, out, 'utf8');
  console.log(`generate-entry: wrote ${names.length} component exports + ${iconNames.length} icon exports to ${ENTRY}`);
}

main();
