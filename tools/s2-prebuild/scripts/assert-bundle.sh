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
# with lib.name='S2' produces `var S2 = (function (exports, React) {...})({}, React);`.
# We assert on the global-shape, NOT the file's first character (which
# can validly be `var` or `!` or `(` depending on Rollup version).
grep -qE '(^|[[:space:]])var[[:space:]]+S2[[:space:]]*=' "$UMD" \
  || grep -qE 'window\.S2[[:space:]]*=' "$UMD" \
  || fail "bundle does not assign to S2 global (no 'var S2 =' or 'window.S2 =' found)"

# Assertion 3: no `react/jsx-runtime` reference (Finding 2 / A8 — shim
# must have intercepted it).
if grep -qE "(require|from)[[:space:]]*\([\"']react/jsx-runtime[\"']" "$UMD"; then
  fail "bundle still references react/jsx-runtime — shim alias misconfigured"
fi
if grep -qE "from[[:space:]]+[\"']react/jsx-runtime[\"']" "$UMD"; then
  fail "bundle still imports react/jsx-runtime — shim alias misconfigured"
fi

# Assertion 4: only declared externals appear as bare require/import targets.
# Allowed: react, react-dom, react-dom/client. Forbidden: anything else.
declared='react|react-dom|react-dom/client'
bad=$(grep -oE "require\([\"'][^\"']+[\"']\)" "$UMD" \
       | sed -E "s/require\([\"']([^\"']+)[\"']\)/\1/" \
       | grep -vE "^($declared)$" || true)
if [ -n "$bad" ]; then
  fail "unexpected bare requires: $bad"
fi

# Assertion 5: bundle size in plausible range. Lower bound depends on phase:
# Phase 0.1 subset spike is ~0.5–2 MB; full fixture (Phase 1) is ~1.5–3 MB.
size=$(stat -c%s "$UMD" 2>/dev/null || stat -f%z "$UMD")
echo "Bundle size: $size bytes ($((size / 1024)) KB)"
[ "$size" -gt 200000 ] && [ "$size" -lt 5000000 ] \
  || fail "bundle size $size bytes outside 200 KB – 5 MB range"

# Assertion 6: s2-bundle.css exists and contains atomic classes.
[ -f "$CSS" ] || fail "$CSS missing"
grep -qE '(spectrum-Button|_[A-Za-z0-9]{4,}_)' "$CSS" \
  || fail "s2-bundle.css missing atomic classes"

# Assertion 7: s2-page.css exists.
[ -f "$PAGECSS" ] || fail "$PAGECSS missing"

# Assertion 8: tag count from the manifest matches what the fixture renders.
node "$SCRIPT_DIR/check-coverage.cjs" \
  || fail "supportedComponents.json vs fixture coverage check"

echo "All assertions passed."
