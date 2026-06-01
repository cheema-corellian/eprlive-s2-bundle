#!/usr/bin/env node
// scripts/generate-entry.cjs
//
// Reads src/supported-components.json and writes BOTH:
//   - src/umd-entry.js       (the IIFE entry — defines the window.S2 surface)
//   - src/fixture.eprlive.jsx (the CSS-harvest entry for unplugin-parcel-macros)
//
// WIDE surface model:
//   - Components are named exports from '@react-spectrum/s2' and land top-level
//     on window.S2.<Name> (Vite lib.name:'S2' + IIFE).
//   - Icons are DEFAULT exports from '@react-spectrum/s2/icons/<Name>'. Each is
//     imported under an aliased local binding `Icon_<Name>` (to avoid clashing
//     with same-named component bindings in this module scope) and collected
//     into an `icons` object that is exported, so they land under
//     window.S2.icons.<Name>.
//
// Never hand-edit umd-entry.js or fixture.eprlive.jsx — edit the manifest
// (or generate-manifest.cjs) and run `npm run build`.

'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const MANIFEST = path.join(ROOT, 'src', 'supported-components.json');
const ENTRY = path.join(ROOT, 'src', 'umd-entry.js');
const FIXTURE = path.join(ROOT, 'src', 'fixture.eprlive.jsx');

// Reserved top-level keys on window.S2 that components must not shadow.
const RESERVED = new Set(['React', 'ReactDOM', 'icons']);

// A valid JS identifier (so we can decide whether an object key needs quoting).
function isValidIdent(s) {
  return /^[A-Za-z_$][\w$]*$/.test(s);
}

// `Icon_<Name>` local binding. For icon names that start with a digit (e.g.
// "3D"), `Icon_3D` is still a valid identifier, so the prefix scheme is safe.
function iconBinding(name) {
  return `Icon_${name}`;
}

function objectKey(name) {
  return isValidIdent(name) ? name : JSON.stringify(name);
}

function collisionGuard(names, iconNames) {
  // (a) duplicate component names
  const seen = new Set();
  for (const n of names) {
    if (seen.has(n)) {
      console.error(`generate-entry: duplicate component name "${n}" in manifest`);
      process.exit(1);
    }
    seen.add(n);
  }
  // (b) duplicate icon names
  const seenIcon = new Set();
  for (const n of iconNames) {
    if (seenIcon.has(n)) {
      console.error(`generate-entry: duplicate icon name "${n}" in manifest`);
      process.exit(1);
    }
    seenIcon.add(n);
  }
  // (c) component names that would shadow reserved top-level keys
  for (const n of names) {
    if (RESERVED.has(n)) {
      console.error(
        `generate-entry: component name "${n}" collides with a reserved top-level ` +
        `key (${[...RESERVED].join(', ')}) — would shadow the runtime/namespace export`,
      );
      process.exit(1);
    }
  }
}

function writeEntry(names, iconNames) {
  const lines = [];
  lines.push('// AUTO-GENERATED from src/supported-components.json by scripts/generate-entry.cjs.');
  lines.push('// Do not edit by hand.');
  lines.push('//');
  lines.push("// Vite's `build.lib.name: 'S2'` + IIFE format assigns every named export");
  lines.push('// below to window.S2.*:');
  lines.push('//   - components  -> window.S2.<Name>');
  lines.push('//   - icons object -> window.S2.icons.<Name>');
  lines.push('//   - React/ReactDOM -> window.S2.React / window.S2.ReactDOM');
  lines.push('//');
  lines.push('// React 19 has no official UMD build, so React and ReactDOM are bundled');
  lines.push('// into this entry and re-exported on window.S2.');
  lines.push('//');
  lines.push('// Icons are DEFAULT exports from @react-spectrum/s2/icons/<Name>, imported');
  lines.push('// under aliased local bindings (Icon_<Name>) to avoid clashing with the');
  lines.push('// same-named component bindings, then collected into the `icons` object.');
  lines.push('//');
  lines.push('// To change the surface: edit the manifest (or generate-manifest.cjs) and');
  lines.push('// run `npm run build`.');
  lines.push('');
  lines.push("import * as React from 'react';");
  lines.push("import * as ReactDOM from 'react-dom/client';");
  lines.push('');
  // Icon imports (aliased).
  for (const i of iconNames) {
    lines.push(`import ${iconBinding(i)} from '@react-spectrum/s2/icons/${i}';`);
  }
  if (iconNames.length) lines.push('');
  // Component re-exports.
  lines.push('export {');
  for (const n of names) {
    lines.push(`  ${n},`);
  }
  lines.push("} from '@react-spectrum/s2';");
  lines.push('');
  // Icons namespace object.
  lines.push('const icons = {');
  for (const i of iconNames) {
    lines.push(`  ${objectKey(i)}: ${iconBinding(i)},`);
  }
  lines.push('};');
  lines.push('');
  lines.push('export { icons };');
  lines.push('export { React, ReactDOM };');
  lines.push('');

  fs.writeFileSync(ENTRY, lines.join('\n'), 'utf8');
}

function writeFixture(names, iconNames) {
  const lines = [];
  lines.push('// AUTO-GENERATED from src/supported-components.json by scripts/generate-entry.cjs.');
  lines.push('// Do not edit by hand.');
  lines.push('//');
  lines.push('// CSS-harvest entry for unplugin-parcel-macros. It is NOT served at runtime.');
  lines.push('// The S2 style() macro is static: it emits ALL variant/size/state/dark-mode');
  lines.push('// atomic CSS for a component as long as the component module survives the');
  lines.push('// build graph. vite.config.css.js sets `treeshake:false`, so merely');
  lines.push('// IMPORTING every component/icon (and referencing it via __harvest below to');
  lines.push('// be safe) is sufficient to harvest the full CSS — rendering specific');
  lines.push('// variants is NOT required.');
  lines.push('//');
  lines.push('// A small fixed representative set is still rendered (hidden) under light and');
  lines.push('// dark Providers as a live render-path sanity anchor.');
  lines.push('');
  lines.push('import {');
  for (const n of names) {
    lines.push(`  ${n},`);
  }
  lines.push("} from '@react-spectrum/s2';");
  lines.push('');
  for (const i of iconNames) {
    lines.push(`import ${iconBinding(i)} from '@react-spectrum/s2/icons/${i}';`);
  }
  lines.push('');
  // Force retention of every import under treeshake:false.
  lines.push('// Reference every import so nothing is dropped from the build graph.');
  lines.push('export const __harvest = [');
  for (const n of names) {
    lines.push(`  ${n},`);
  }
  for (const i of iconNames) {
    lines.push(`  ${iconBinding(i)},`);
  }
  lines.push('];');
  lines.push('');
  // Hardcoded representative render set (all names are in the wide set).
  lines.push('function MenuExample() {');
  lines.push('  return (');
  lines.push('    <MenuTrigger>');
  lines.push('      <Button>Open menu</Button>');
  lines.push('      <Menu>');
  lines.push('        <MenuItem id="m1">Item 1</MenuItem>');
  lines.push('        <MenuItem id="m2">Item 2</MenuItem>');
  lines.push('        <MenuItem id="m3">Item 3</MenuItem>');
  lines.push('      </Menu>');
  lines.push('    </MenuTrigger>');
  lines.push('  );');
  lines.push('}');
  lines.push('');
  lines.push('function PickerExample() {');
  lines.push('  return (');
  lines.push('    <Picker label="Choose an option">');
  lines.push('      <PickerItem id="p1">Option 1</PickerItem>');
  lines.push('      <PickerItem id="p2">Option 2 with a longer label to exercise overflow</PickerItem>');
  lines.push('      <PickerItem id="p3">Option 3</PickerItem>');
  lines.push('    </Picker>');
  lines.push('  );');
  lines.push('}');
  lines.push('');
  lines.push('function DialogExample() {');
  lines.push('  return (');
  lines.push('    <DialogTrigger>');
  lines.push('      <Button>Open dialog</Button>');
  lines.push('      <Dialog>');
  lines.push('        {({ close }) => (');
  lines.push('          <div>');
  lines.push('            <p>Hello dialog</p>');
  lines.push('            <Button onPress={close}>Close</Button>');
  lines.push('          </div>');
  lines.push('        )}');
  lines.push('      </Dialog>');
  lines.push('    </DialogTrigger>');
  lines.push('  );');
  lines.push('}');
  lines.push('');
  lines.push('function RepresentativeSurface({ colorScheme }) {');
  lines.push('  return (');
  lines.push('    <Provider colorScheme={colorScheme}>');
  lines.push('      <Button variant="accent">Accent</Button>');
  lines.push('      <Button variant="secondary">Secondary</Button>');
  lines.push('      <Button variant="negative">Negative</Button>');
  lines.push('      <ActionButton>');
  lines.push('        <Icon_Bell />');
  lines.push('        <Text>Notify</Text>');
  lines.push('      </ActionButton>');
  lines.push('      <Badge variant="accent">Accent</Badge>');
  lines.push('      <Checkbox>Unchecked</Checkbox>');
  lines.push('      <Checkbox isSelected>Checked</Checkbox>');
  lines.push('      <Checkbox isIndeterminate>Indeterminate</Checkbox>');
  lines.push('      <MenuExample />');
  lines.push('      <PickerExample />');
  lines.push('      <DialogExample />');
  lines.push('    </Provider>');
  lines.push('  );');
  lines.push('}');
  lines.push('');
  lines.push('export default function Fixture() {');
  lines.push('  return (');
  lines.push("    <div style={{ display: 'none' }} aria-hidden=\"true\">");
  lines.push('      <RepresentativeSurface colorScheme="light" />');
  lines.push('      <RepresentativeSurface colorScheme="dark" />');
  lines.push('    </div>');
  lines.push('  );');
  lines.push('}');
  lines.push('');

  fs.writeFileSync(FIXTURE, lines.join('\n'), 'utf8');
}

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

  collisionGuard(names, iconNames);

  writeEntry(names, iconNames);
  writeFixture(names, iconNames);

  console.log(
    `generate-entry: wrote ${names.length} component exports + ${iconNames.length} icons ` +
    `to ${ENTRY} and ${FIXTURE}`,
  );
}

main();
