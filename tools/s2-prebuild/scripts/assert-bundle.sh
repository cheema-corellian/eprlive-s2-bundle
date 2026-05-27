#!/usr/bin/env bash
# tools/s2-prebuild/scripts/assert-bundle.sh
#
# Plan ref: MODE3_IMPLEMENTATION_PLAN.md §3.2.5.
#
# Runs as the post-build step of `npm run build:umd`. Fails the build (exit
# non-zero) on any invariant violation.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ASSETS="$SCRIPT_DIR/../../../assets"
UMD="$ASSETS/s2-bundle.umd.js"
CSS="$ASSETS/s2-bundle.css"
PAGECSS="$ASSETS/s2-page.css"

fail() { echo "FAIL: $*" >&2; exit 1; }

# Assertion 1: exactly ONE JS file emitted.
count=$(find "$ASSETS" -maxdepth 1 -name '*.umd.js' | wc -l)
[ "$count" = "1" ] || fail "expected exactly 1 UMD JS file, found $count"

# Assertion 2: the bundle assigns to the S2 global. Rollup's IIFE output
# with lib.name='S2' produces `var S2 = (function (exports) {...})({});`
# (no React parameter now that React is bundled, not external).
# We assert on the global-shape, NOT the file's first character (which
# can validly be `var` or `!` or `(` depending on Rollup version).
grep -qE '(^|[[:space:]])var[[:space:]]+S2[[:space:]]*=' "$UMD" \
  || grep -qE 'window\.S2[[:space:]]*=' "$UMD" \
  || fail "bundle does not assign to S2 global (no 'var S2 =' or 'window.S2 =' found)"

# Assertion 3: no `react/jsx-runtime` reference (Finding 2 / A8 — shim
# must have intercepted it). Even though React is bundled, the shim still
# owns the jsx runtime so we get exactly one runtime, not two.
if grep -qE "(require|from)[[:space:]]*\([\"']react/jsx-runtime[\"']" "$UMD"; then
  fail "bundle still references react/jsx-runtime — shim alias misconfigured"
fi
if grep -qE "from[[:space:]]+[\"']react/jsx-runtime[\"']" "$UMD"; then
  fail "bundle still imports react/jsx-runtime — shim alias misconfigured"
fi

# Assertion 4: no bare imports of React anywhere — React is bundled, not
# external. React 19 has no UMD build, so there must be no remaining
# `require('react')` / `from 'react'` / `from 'react-dom'` /
# `from 'react-dom/client'` in the emitted IIFE.
if grep -qE "(require|from)[[:space:]]*[(\"' ][\"']react(-dom(/client)?)?[\"']" "$UMD"; then
  fail "bundle still has bare imports of react/react-dom — should be bundled, not external"
fi

# Assertion 5: bundle size in plausible range. Lower bound depends on phase:
# Phase 0.1 subset spike with React 19 bundled is ~0.6–2 MB; full fixture
# (Phase 1) is ~1.6–3 MB. React 19 adds ~150 KB raw / ~50 KB gzipped.
size=$(stat -c%s "$UMD" 2>/dev/null || stat -f%z "$UMD")
echo "Bundle size: $size bytes ($((size / 1024)) KB)"
[ "$size" -gt 200000 ] && [ "$size" -lt 5000000 ] \
  || fail "bundle size $size bytes outside 200 KB – 5 MB range"

# Assertion 6: s2-bundle.css exists and contains atomic classes.
# S2 1.3.x emits classes like .OEzkoQe13, ._Ia13, .__D40ub4c13 — all share
# the '13' macro-version suffix — wrapped in the cascade-layer signature
# `@layer _.a{`. We accept either signal as positive proof; both missing
# means the macros didn't run.
[ -f "$CSS" ] || fail "$CSS missing"
grep -qE '@layer[[:space:]]+_\.a[[:space:]]*\{' "$CSS" \
  || grep -qE '\._{0,2}[A-Za-z][A-Za-z0-9-]*13[ {:.,;]' "$CSS" \
  || fail "s2-bundle.css missing atomic classes"

# Assertion 7: s2-page.css exists.
[ -f "$PAGECSS" ] || fail "$PAGECSS missing"

# Assertion 8: tag count from the manifest matches what the fixture renders.
node "$SCRIPT_DIR/check-coverage.cjs" \
  || fail "supportedComponents.json vs fixture coverage check"

echo "All assertions passed."
