# Findings

## Summary
Ship-with-fixes. The review gets the big S2 macro diagnosis right, and the `PressEvent.continuePropagation()` point is confirmed, but two recommendations are not safe as written: the ES-module refactor does not work with browser-side Babel JSX imports, and the Q2 CSS prebuild can be tree-shaken into incomplete output. I would not treat `BRO_V2_REVIEW.md` as authoritative until those are corrected.

## Findings
### 1. Native ES imports will not transpile local JSX
- **Severity**: major
- **Category**: correctness
- **Location**: BRO_V2_REVIEW.md:109
- **Claim**: The recommendation to replace `window.X` globals with local ES imports like `import {BroApp} from "./bro/app.jsx"` is not valid in this no-build runtime.
- **Evidence**: Babel standalone documents that it compiles `<script type="text/babel">` script tags, with `data-type="module"` only enabling native module script output: https://babeljs.io/docs/babel-standalone.html. A browser import of `./bro/app.jsx` would fetch raw JSX, not a Babel-managed script tag.
- **Suggested fix**: Reframe this as requiring committed precompiled `.js` modules or a custom client-side import transformer. Otherwise keep the script-tag/global pattern and add timeout diagnostics to the poller.
- **Confidence**: high

### 2. Q2 prebuild may not include imported-only components
- **Severity**: major
- **Category**: correctness
- **Location**: BRO_V2_REVIEW.md:186
- **Claim**: “Just import them, you don't have to render them” is unsafe because Rollup/Vite can tree-shake unused S2 component imports before macro CSS is retained.
- **Evidence**: `@react-spectrum/s2@1.3.0` declares `"sideEffects": ["*.css"]` in `package.json`, so JS modules are eligible for tree-shaking. S2 component CSS comes from module-level `style(...)` macro constants, e.g. `Button.tsx`. Adobe’s styling docs say to extract and bundle S2/macro CSS and, for Vite, use Rollup output configuration: https://reactspectrum.blob.core.windows.net/reactspectrum/302c8526eec47697607e513a68d37fe6b693e266/s2-docs/s2/styling.html.
- **Suggested fix**: Make the prebuild fixture actually render or otherwise strongly reference every component/subcomponent state needed, then verify the emitted CSS contains representative atomic rules. Mention `cssCodeSplit: false` as a possible simplification, not the Adobe-documented Vite path.
- **Confidence**: high

### 3. Collection-builder root cause is over-specified
- **Severity**: major
- **Category**: correctness
- **Location**: BRO_V2_REVIEW.md:64
- **Claim**: The review correctly rejects “compile-time collection metadata,” but the asserted `UNSTABLE_collectionComponent` / `Item` reference-equality failure is not supported by the current public React Aria source.
- **Evidence**: React Aria’s collection docs show static and dynamic collections are runtime APIs. `CollectionBuilder.tsx` throws “cannot be rendered outside a collection” from `createLeafComponent` when the collection shallow-render context is absent, which points more directly to context/module-boundary mismatch than the named symbols in the review.
- **Suggested fix**: Keep the runtime-builder correction, but mark the esm.sh duplicate-module explanation as a hypothesis unless reproduced. Remove the specific internal symbol names or replace them with the observed `CollectionBuilder` / context failure mode.
- **Confidence**: medium

### 4. Some local accessibility findings contradict existing CSS
- **Severity**: minor
- **Category**: correctness
- **Location**: BRO_V2_REVIEW.md:340
- **Claim**: The review says `NavMenu` has no focus-visible styling and the indeterminate checkbox renders empty, but both are already handled in `bro/styles.css`.
- **Evidence**: `bro/styles.css:53` adds `.bro-navmenu-trigger:focus-visible`; `bro/styles.css:88` styles `.bro-navmenu-item:focus-visible`; `bro/styles.css:239` and `:240` draw the indeterminate checkbox bar. The real `NavMenu` keyboard gaps at `bro/components.jsx:247` and `:260` still stand.
- **Suggested fix**: Delete the false focus-ring and indeterminate-checkbox recommendations. Keep the Arrow/Escape/focus-management critique, and optionally note that `aria-controls` is useful but optional per WAI-ARIA APG.
- **Confidence**: high

### 5. High-contrast checkbox claim is too absolute
- **Severity**: minor
- **Category**: correctness
- **Location**: BRO_V2_REVIEW.md:411
- **Claim**: “Styled spans do not respect forced-colors” and “the custom Checkbox is invisible” overstate modern forced-colors behavior.
- **Evidence**: MDN documents that in forced-colors mode properties like `color`, `background-color`, and `border-color` are forced to system colors at paint time, not ignored: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/forced-colors.
- **Suggested fix**: Rephrase as an unverified forced-colors risk. Recommend testing and adding explicit `@media (forced-colors: active)` rules with system colors, or replacing the span with a native checkbox.
- **Confidence**: high

## Questions for the primary agent
Did you actually run the Vite macro prebuild and inspect the emitted CSS for imported-but-unrendered S2 components?

Do you have a concrete TableView reproduction showing duplicate `react-aria-components` copies, or was that inferred from esm.sh URL behavior?