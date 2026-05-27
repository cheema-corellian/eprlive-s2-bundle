# Mode 3 spike — how to run

These two HTML files are the Phase 0 spike: they verify the assumptions that
gate any meaningful engineering work on Mode 3. Refer to
`MODE3_IMPLEMENTATION_PLAN.md` (in the repo root) for the full spec. The
relevant sections are §3, §7, and the Block B.0 / Block B.1 / Block C
human-action descriptions.

## Phase 0.0 — round-trip ingestion (`roundtrip-test.html`)

Verifies Claude Design preserves user-provided HTML (inline scripts, external
scripts, external stylesheets) through both the live preview and the export.

### Run locally first

```bash
cd tools/s2-prebuild
python3 -m http.server 8000 --directory spike
# open http://localhost:8000/roundtrip-test.html
```

Both markers (`inline-marker`, `external-marker`) and the styled paragraph
should appear. The error log should be empty.

### Then run in Claude Design

See Block B.0 in the plan. The user opens Claude Design, ingests this HTML
file, reports back whether all three markers survive.

## Phase 0.1 — representative S2 IIFE spike (`spike-test.html`)

Verifies the actual S2 UMD bundle loads and works under Claude Design's
runtime — `window.S2` exists, Spectrum styling applies, and the trickiest
interaction patterns (menu trigger, picker, dialog) all work.

This file ships with **three URL placeholders** and a known React 19 UMD
gap — see the comment block at the top of `spike-test.html`. Resolve those
before running the spike:

1. `cd tools/s2-prebuild && npm install && npm run build`. Confirm the three
   artifacts (`assets/s2-bundle.umd.js`, `assets/s2-bundle.css`,
   `assets/s2-page.css`) exist and the assertion script passes.
2. Push the worktree branch to GitHub. Capture the commit SHA.
3. Substitute the three placeholders in `spike-test.html` with their
   `https://cdn.jsdelivr.net/gh/<org>/<repo>@<sha>/assets/...` URLs.
4. **Resolve the React 19 UMD gap** (see the comment at the top of
   `spike-test.html`). React 19 stable releases dropped the UMD builds.
   Either: vendor a self-built UMD next to the S2 trio, switch to a
   community-maintained R19 UMD, or pin back to React 18.3.1 (revisits
   Block A Q3).
5. Verify all three (or four) URLs return `HTTP/2 200` via `curl -I`.
6. Surface Block B.1 to the user (they open Claude Design, paste this HTML,
   copy back the diagnostic JSON panel).

### Acceptance for Block B.1

The diagnostic JSON shows ALL of:

- `s2GlobalType === "object"`
- `s2GlobalKeys` is a superset of the manifest names.
- `buttonComputedBg` is a real Spectrum accent color, not `rgba(0, 0, 0, 0)`
  or the default `rgb(240, 240, 240)`.
- `menuTriggerOpens === true`, `pickerOpens === true`, `dialogOpens === true`.
- `consoleErrors.length === 0` (or only known-benign warnings).
- `reactVersionOk === true` (i.e. `React.version.startsWith("19.")`).
- `reactVersionAtHead === "undefined"` (Claude Design does not auto-inject React).

Refer to plan §3.2.6 for the full acceptance criteria.
