#!/usr/bin/env node
// scripts/check-coverage.cjs
//
// Lockstep enforcer for the WIDE, import-based, namespaced surface.
//
// Invariants:
//   1. Components: manifest.components <-> umd-entry's
//      `export { ... } from '@react-spectrum/s2'` names are 1:1.
//   2. Icons: every manifest icon <Name> has BOTH
//        `import Icon_<Name> from '@react-spectrum/s2/icons/<Name>'`
//      AND a `<Name>: Icon_<Name>` entry in the `icons` object in umd-entry.js;
//      no extra icons either side. 1:1.
//   3. Fixture coverage (IMPORT-based, not render-based — the macro CSS harvest
//      is import-driven under treeshake:false): every manifest component is a
//      named import from '@react-spectrum/s2' in the fixture, and every manifest
//      icon is imported as Icon_<Name>.
//   4. Collision guard: no duplicate component/icon names; no component name
//      equal to a reserved top-level key (React/ReactDOM/icons).
//
// Exit code: 0 on pass, 1 on any failure.

'use strict';

const fs = require('node:fs');
const path = require('node:path');
const parser = require('@babel/parser');

const REPO_ROOT = path.resolve(__dirname, '..');
const MANIFEST = path.join(REPO_ROOT, 'src', 'supported-components.json');
const ENTRY = path.join(REPO_ROOT, 'src', 'umd-entry.js');
const FIXTURE = path.join(REPO_ROOT, 'src', 'fixture.eprlive.jsx');

const RESERVED = new Set(['React', 'ReactDOM', 'icons']);

const failures = [];
function fail(msg) {
  failures.push(msg);
}

// --- Load manifest ----------------------------------------------------------

let manifest;
try {
  manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
} catch (e) {
  console.error(`FAIL: cannot read manifest at ${MANIFEST}: ${e.message}`);
  process.exit(1);
}

const manifestNames = (manifest.components || []).map((c) => c.name);
const manifestSet = new Set(manifestNames);
const manifestIconNames = (manifest.icons || []).map((i) => i.name);
const manifestIconSet = new Set(manifestIconNames);

if (manifestNames.length === 0) {
  console.error('FAIL: manifest has no components');
  process.exit(1);
}

// --- Collision guard (independent of the generator) -------------------------

(function collisionGuard() {
  const seen = new Set();
  for (const n of manifestNames) {
    if (seen.has(n)) fail(`duplicate component name "${n}" in manifest`);
    seen.add(n);
    if (RESERVED.has(n)) {
      fail(`component name "${n}" collides with reserved top-level key (React/ReactDOM/icons)`);
    }
  }
  const seenIcon = new Set();
  for (const n of manifestIconNames) {
    if (seenIcon.has(n)) fail(`duplicate icon name "${n}" in manifest`);
    seenIcon.add(n);
  }
})();

// --- Parse umd-entry.js -----------------------------------------------------

let entrySource;
try {
  entrySource = fs.readFileSync(ENTRY, 'utf8');
} catch (e) {
  fail(`cannot read umd-entry at ${ENTRY}: ${e.message}`);
}

// Component re-exports from '@react-spectrum/s2'.
const entryNames = new Set();
if (entrySource) {
  const re = /export\s*\{([^}]+)\}\s*from\s*['"]@react-spectrum\/s2['"]/g;
  let m;
  while ((m = re.exec(entrySource)) !== null) {
    const names = m[1]
      .split(',')
      .map((s) => s.trim().split(/\s+as\s+/)[0].trim())
      .filter(Boolean);
    for (const n of names) entryNames.add(n);
  }
}

for (const n of manifestNames) {
  if (!entryNames.has(n)) fail(`umd-entry.js does not export "${n}" (present in manifest)`);
}
for (const n of entryNames) {
  if (!manifestSet.has(n)) fail(`umd-entry.js exports "${n}" which is NOT in the manifest`);
}

// Icon imports: `import Icon_<Name> from '@react-spectrum/s2/icons/<Name>'`.
const entryIconImports = new Set();
if (entrySource) {
  const ire = /import\s+([A-Za-z_$][\w$]*)\s+from\s+['"]@react-spectrum\/s2\/icons\/([^'"]+)['"]/g;
  let im;
  while ((im = ire.exec(entrySource)) !== null) {
    const binding = im[1];
    const file = im[2];
    if (binding !== `Icon_${file}`) {
      fail(`umd-entry.js imports icon as "${binding}" from '.../icons/${file}' — expected binding "Icon_${file}"`);
    }
    entryIconImports.add(file);
  }
}

// Icon namespace object entries: `<Name>: Icon_<Name>` (key may be quoted).
const entryIconObjEntries = new Set();
if (entrySource) {
  const ore = /(?:["']([^"']+)["']|([A-Za-z_$][\w$]*))\s*:\s*Icon_([\w$]+)/g;
  let om;
  while ((om = ore.exec(entrySource)) !== null) {
    const key = om[1] != null ? om[1] : om[2];
    const valueName = om[3];
    if (key !== valueName) {
      fail(`umd-entry.js icons object maps "${key}" -> Icon_${valueName} (key must match icon name)`);
    }
    entryIconObjEntries.add(key);
  }
}

for (const n of manifestIconNames) {
  if (!entryIconImports.has(n)) {
    fail(`umd-entry.js does not import icon "${n}" (present in manifest icons)`);
  }
  if (!entryIconObjEntries.has(n)) {
    fail(`umd-entry.js icons object missing entry for "${n}"`);
  }
}
for (const n of entryIconImports) {
  if (!manifestIconSet.has(n)) {
    fail(`umd-entry.js imports icon "${n}" which is NOT in the manifest icons`);
  }
}

// --- Parse fixture imports --------------------------------------------------

let fixtureSource;
try {
  fixtureSource = fs.readFileSync(FIXTURE, 'utf8');
} catch (e) {
  fail(`cannot read fixture at ${FIXTURE}: ${e.message}`);
}

const fixtureComponentImports = new Set();
const fixtureIconImports = new Set();

if (fixtureSource) {
  let ast = null;
  try {
    ast = parser.parse(fixtureSource, { sourceType: 'module', plugins: ['jsx'] });
  } catch (e) {
    fail(`cannot parse fixture as JSX: ${e.message}`);
  }
  if (ast) {
    for (const node of ast.program.body) {
      if (node.type !== 'ImportDeclaration') continue;
      const src = node.source.value;
      if (src === '@react-spectrum/s2') {
        for (const spec of node.specifiers) {
          if (spec.type === 'ImportSpecifier') {
            // local binding name (matches component name in our generated fixture)
            fixtureComponentImports.add(spec.local.name);
          }
        }
      } else if (src.startsWith('@react-spectrum/s2/icons/')) {
        const file = src.slice('@react-spectrum/s2/icons/'.length);
        // default import binding must be Icon_<file>
        const def = node.specifiers.find((s) => s.type === 'ImportDefaultSpecifier');
        if (def && def.local.name === `Icon_${file}`) {
          fixtureIconImports.add(file);
        }
      }
    }
  }
}

for (const n of manifestNames) {
  if (!fixtureComponentImports.has(n)) {
    fail(`fixture.eprlive.jsx does not import "${n}" from '@react-spectrum/s2' (present in manifest)`);
  }
}
for (const n of manifestIconNames) {
  if (!fixtureIconImports.has(n)) {
    fail(`fixture.eprlive.jsx does not import icon "${n}" as Icon_${n} (present in manifest icons)`);
  }
}

// --- Report -----------------------------------------------------------------

if (failures.length) {
  console.error('Coverage check FAILED:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log(
  `Coverage check passed. ` +
  `${manifestNames.length} manifest components, ` +
  `${manifestIconNames.length} manifest icons, ` +
  `${entryNames.size} entry component exports, ` +
  `${entryIconImports.size} entry icon imports, ` +
  `${fixtureComponentImports.size} fixture component imports, ` +
  `${fixtureIconImports.size} fixture icon imports.`,
);
