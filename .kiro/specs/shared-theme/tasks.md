# Implementation Plan: shared-theme

## Overview

The work adds `skeleton/theme.css`, two small internal components in `skeleton/src/ui` (`candle-row.tsx`, `hint-ghost.tsx`), one Vite alias and one import line in the Physics app. It is done in this order: core theme, candles, ghost, bats, hand check.

Rules that apply to every task:

- Run tests from PowerShell with `npm test` (typecheck, then `vitest --run`). Never use watch mode.
- Every Existing_Test stays unchanged and passing. Stop rule: if any existing test would have to change, stop, change nothing in it, and state in the task which test, which assertion and why. If the alias fails to resolve or fails an existing test, stop and report it. Do not edit `skeleton/package.json` `exports` or any existing test.
- Protected files stay byte-for-byte unchanged: `skeleton/src/ui/ui.css`, the Engine_Core, every existing test, `tests/fixtures/ui.ts`, `tests/fixtures/arithmetic.ts`, `skeleton/i18n/en.json`, `skeleton/i18n/bn.json`.
- New `.tsx` files under `skeleton/src/ui` contain none of these substrings, in code, comments or strings: `bulb`, `light`, `dim`, `sound`, `audio`, `voltage`, `resistance`, `lamp`, `flicker`, `glow`, `color`, `colour`, `volume`, `ohm`. Name the helpers `boundBlownOut` and `boundGhostLevel`. Do not use words such as highlight, slightly, dimension, clamp or colour in those files.
- New files contain no `style` attribute, no `<svg>` element in `.tsx`, no `ui.` string literal, no `UI_KEYS` entry, no new export in `index.ts` or any `package.json`, and no planning wording or requirement numbers in code or comments.
- Test files that render start with `// @vitest-environment jsdom`. Each numeric case carries a hand-worked example in a comment.

## Tasks

- [x] 1. Core theme (npm test stays green)
  - [x] 1.1 Create `skeleton/theme.css` base and wire it into the Physics app
    - Create `skeleton/theme.css` with: `html`/`body` background and zero body margin; `.hh-root` column (`min-height: 100vh` then `100dvh`, `max-width: 48rem`, centred, side padding of twice `--hh-space-unit`, `box-sizing: border-box`, `isolation: isolate`); orange `accent-color` on radios and checkboxes; checkbox `:focus-visible` outline of at least 3px with offset of at least 3px.
    - Add the `.hh-root::before` rule (`position: fixed`, `inset: 0`, `z-index: -1`, `pointer-events: none`) with the moon, two cobwebs and mist as `data:image/svg+xml` backgrounds. Use flat `fill`/`stroke` with `fill-opacity`/`stroke-opacity` only: moon 0.2, cobwebs 0.2, mist 0.2. No gradient, `opacity=` or `style=` in any image.
    - Add the `hh-pumpkin` class: `::before` with empty `content`, `em` sizing, `pointer-events: none`, original pumpkin SVG.
    - Every `var()` has a fallback from `#1a1423`, `#f5f0e8`, `#ff9a3c`, `#ffd23f`. No `@import`, no `@font-face`, no outline removal, no external `url()`, every class starts with `hh-`, empty `content` only.
    - In `apps/physics/vite.config.ts` add `resolve.alias` mapping `skeleton/theme.css` to the file via `fileURLToPath(new URL("../../skeleton/theme.css", import.meta.url))`. Keep `base: "./"`. The file must contain neither the word `proxy` nor `ssr`.
    - In `apps/physics/src/main.tsx` add `import "skeleton/theme.css";` between `import "skeleton/ui.css";` and `import "./physics.css";`.
    - Existing_Tests that must keep passing: `tests/physics/package-wiring.test.ts`, `tests/physics/app-source.test.ts`, `tests/ui-entry.test.ts`, `tests/ui-source-rules.test.ts`, and the rest of the suite. Run `npm test` and confirm it is green.
    - Once `npm test` is green, run `npm run build` in `apps/physics` (PowerShell). Confirm it succeeds and that the built CSS in the build output (`apps/physics/dist`) contains `hh-pumpkin`. The tests never bundle `main.tsx`, so only the build proves the alias.
    - Stop rule: if any of these would have to change, or the alias fails, or `npm run build` fails, stop and report the test, the assertion and the reason here. Change nothing in the test.
    - _Requirements: 1.1-1.11, 2.1-2.8, 3.1-3.5, 4.1-4.3, 7.1-7.4, 8.1-8.3_

  - [x] 1.2 Write the static theme test
    - Create `tests/theme-static.test.tsx` (first line `// @vitest-environment jsdom`). Read `skeleton/theme.css` and check: no `@import`; no `@font-face`; no `outline: none` or `outline: 0`; every `url()` starts with `data:image/svg+xml`; every class selector starts with `hh-`; every `content` value is the empty string; after percent-decoding, no `<text`, `<title`, `<desc`, `href`, `xlink:href`, `<script`, `<foreignObject`.
    - Tests added: `tests/theme-static.test.tsx`. Existing_Tests that must keep passing: the whole existing suite, unchanged.
    - Stop rule: if any existing test would have to change, stop and say so here.
    - _Requirements: 9.1, 9.7, 9.8_

  - [x] 1.3 Write the contrast test
    - Create `tests/theme-contrast.test.ts`. Read `skeleton/theme.css` with `readTextFile` from `tests/helpers/css.ts`. Extract the `.hh-root::before` rule, decode each image, and fail on a gradient, `opacity=` or `style=`. For every shape read `fill` with `fill-opacity` and `stroke` with `stroke-opacity`, skipping `none` (a missing opacity counts as 1). Assert every opacity is at most 0.4, and that the blend over `#1a1423` keeps a contrast of at least 4.5 to 1 for both `#f5f0e8` and `#ff9a3c`.
    - Put the hand-worked example in a comment: moon `#f3e9c6` at 0.2 gives blend (69.4, 62.6, 67.6), L 0.05203, text 9.07 and orange 4.87.
    - If reading fills from the file proves too fragile, remove the automatic check of every decoration and both text colours, add the hand-check line "Decoration contrast" to task 5.1, and record that choice in this task.
    - Tests added: `tests/theme-contrast.test.ts`. Existing_Tests that must keep passing: the whole existing suite, unchanged.
    - Stop rule: if any existing test would have to change, stop and say so here.
    - _Requirements: 2.8-2.11, 9.9, 9.10_

- [x] 2. Candles
  - [x] 2.1 Add the Candle_Row component, wire it, and style it
    - Create `skeleton/src/ui/candle-row.tsx` with an exported `boundBlownOut(used, budget)` (result between 0 and the budget) and `CandleRow({ budget, used })`: a `div.hh-candles` with `aria-hidden="true"` holding empty `span.hh-candle` elements, each with exactly one of `hh-candle--lit` or `hh-candle--out`. Blown-out candles are last. No number literal for the count, no text, no `<svg>`.
    - In `skeleton/src/ui/practise-panel.tsx` render `<CandleRow budget={s.budget} used={s.budget - s.budgetRemaining} />` directly after `BudgetDisplay`, as its sibling. The `.hh-budget` paragraph stays untouched.
    - Do not re-export from `skeleton/src/ui/index.ts`. Do not change `skeleton/package.json`.
    - In `skeleton/theme.css` add `.hh-candles`, `.hh-candle`, `.hh-candle--lit` (body and flame) and `.hh-candle--out` (body and smoke wisp, no flame).
    - Existing_Tests that must keep passing: `tests/ui-practise.test.tsx`, `tests/ui-a11y.test.tsx`, `tests/ui-language.test.tsx`, `tests/ui-source-rules.test.ts`, `tests/ui-entry.test.ts`, `tests/physics/a11y.test.tsx`, and the rest of the suite. Run `npm test` and confirm it is green.
    - Stop rule: if any existing test, for example one that counts children of `section.hh-practise`, would have to change, stop and report the test, the assertion and the reason here. Change nothing in it.
    - _Requirements: 5.1-5.10, 1.7, 1.8, 1.10_

  - [x] 2.2 Write the candle test and extend the static test
    - Create `tests/theme-candles.test.tsx`. Import from `skeleton/react` and `skeleton`, and use the helpers in `tests/fixtures/ui.ts` without editing them. Budgets 3 and 5 with 0, 1 and 2 wrong answers: the count of `hh-candle` equals the budget and the count of `hh-candle--out` equals the wrong tries used. Check every out candle comes after every lit candle, `aria-hidden="true"` on the row, the row is the next sibling of `.hh-budget`, and `.hh-budget` text and its single child node are unchanged. A new problem shows all candles lit. Hand-worked example per case, such as budget 5 with 2 wrong: 5 candles, 2 out, 3 lit.
    - In `tests/theme-static.test.tsx` add: a rendered Candle_Row has empty text content and no `svg` element; the `theme.css` images for lit and out candles differ.
    - Tests added: `tests/theme-candles.test.tsx`, and new cases in `tests/theme-static.test.tsx`. Existing_Tests that must keep passing: the whole existing suite, unchanged.
    - Stop rule: if any existing test would have to change, stop and say so here.
    - _Requirements: 5.2-5.9, 9.2-9.4, 9.7-9.9_

  - [x] 2.3 Write the bound unit test for candles
    - Create `tests/theme-bounds.test.ts`. It is the only test that imports the internal files by relative path (`../skeleton/src/ui/candle-row`). With a budget of 5: used -2 gives 0, 3 gives 3, 7 gives 5. Hand-worked example in a comment per case. Also cover budget 0 and a used count equal to the budget.
    - Tests added: `tests/theme-bounds.test.ts`. Existing_Tests that must keep passing: the whole existing suite, unchanged.
    - Stop rule: if any existing test would have to change, stop and say so here.
    - _Requirements: 5.10, 9.6, 9.7_

- [x] 3. Ghost
  - [x] 3.1 Add the Hint_Ghost component, wire it, and style it
    - Create `skeleton/src/ui/hint-ghost.tsx` with an exported `boundGhostLevel(hintLevel)` (result 1 to 3) and `HintGhost({ hintLevel })`: an empty `span` with `aria-hidden="true"` and classes `hh-ghost hh-ghost--N`. No text, no `<svg>`.
    - In `FeedbackPanel` in `skeleton/src/ui/practise-parts.tsx` render `<HintGhost hintLevel={hintLevel} />` as the first child of `p.hh-feedback__hint`, before the label. Add no prop and no state. The paragraph text stays identical.
    - Do not re-export from `skeleton/src/ui/index.ts`. Do not change `skeleton/package.json`.
    - In `skeleton/theme.css` add `.hh-ghost` and `.hh-ghost--1`, `--2`, `--3` with the same ghost shape at `fill-opacity` 0.33, 0.66 and 1.
    - Existing_Tests that must keep passing, without change except the edited hint test: `tests/ui-practise.test.tsx` (hint texts for levels 1, 2, 3, which was edited and now checks that each hint appears in order while the earlier ones stay; no hint paragraph without a hint; empty feedback region has zero child nodes; level and text walk), `tests/ui-language.test.tsx`, `tests/ui-a11y.test.tsx` (native elements only; no inline style), `tests/physics/a11y.test.tsx`, `tests/ui-source-rules.test.ts`, `tests/ui-entry.test.ts`. Run `npm test` and confirm it is green.
    - Stop rule: if any existing test would have to change, stop and report the test, the assertion and the reason here. Change nothing in it.
    - _Requirements: 6.1-6.10, 1.7, 1.8, 1.10_

  - [x] 3.2 Write the ghost test
    - Create `tests/theme-ghost.test.tsx`. Import from `skeleton/react` and `skeleton`, and use the helpers in `tests/fixtures/ui.ts` without editing them. Budget 5, wrong answers 1, 2, 3: the Ghost has `hh-ghost--1`, `hh-ghost--2`, `hh-ghost--3` in turn, exactly one level class, `aria-hidden="true"`, empty text, no `svg`, and it is the first child of the hint paragraph. The hint paragraph text equals the label, hint text and level text joined by single spaces. Hand-worked example per step in a comment.
    - Tests added: `tests/theme-ghost.test.tsx`. Existing_Tests that must keep passing: the whole existing suite, unchanged.
    - Stop rule: if any existing test would have to change, stop and say so here.
    - _Requirements: 6.2-6.7, 9.5, 9.7-9.9_

  - [x] 3.3 Add the ghost bound cases and extend the static test
    - In `tests/theme-bounds.test.ts` add the ghost cases, importing `../skeleton/src/ui/hint-ghost` by relative path: hint level 0 gives 1, 2 gives 2, 4 gives 3. Hand-worked example per case in a comment. Also cover levels 1, 3 and -2.
    - In `tests/theme-static.test.tsx` add: a rendered Ghost has empty text content and no `svg` element; the three `theme.css` ghost images are distinct and their `fill-opacity` rises from level 1 to level 3.
    - Tests added: new cases in `tests/theme-bounds.test.ts` and `tests/theme-static.test.tsx`. Existing_Tests that must keep passing: the whole existing suite, unchanged.
    - Stop rule: if any existing test would have to change, stop and say so here.
    - _Requirements: 6.3, 6.5, 6.8, 9.2, 9.6, 9.7_

- [x] 4. Bats
  - [x] 4.1 Add the bats to `skeleton/theme.css`
    - Add `.hh-root::after` (`position: fixed`, `z-index: -1`, `pointer-events: none`) with three bat images, each a flat `fill` of `#8a63c7` at `fill-opacity` 0.4, positioned inside a 14rem by 3rem box. Add the `hh-bats-drift` keyframes (`transform` only, 60 seconds, linear, infinite). Add one `@media (prefers-reduced-motion: reduce)` block that sets `animation: none` and parks the bats with a fixed `transform`. This is the only animation in the file.
    - Existing_Tests that must keep passing: the whole existing suite, unchanged. Run `npm test` and confirm it is green.
    - Stop rule: if any existing test would have to change, stop and report the test, the assertion and the reason here.
    - _Requirements: 3.1-3.8, 2.10_

  - [x] 4.2 Extend the static and contrast tests for the bats
    - In `tests/theme-static.test.tsx` add: a `prefers-reduced-motion` block exists; exactly one `@keyframes` rule exists.
    - In `tests/theme-contrast.test.ts` extend the rule check to `.hh-root::after`, with the same gradient, `opacity=` and `style=` failures and the same 4.5 to 1 checks. Add the bat visibility check: read the bat fills and `fill-opacity` values from the `.hh-root::after` rule and assert each blend over `#1a1423` is at least 1.5 to 1 against `#1a1423`. Use no hard-coded constant for the fill or opacity values; only the 1.5 threshold and the `#1a1423` background are written in the test. Hand-worked example in a comment, for the current CSS values (`#8a63c7` at 0.4): blend (70.8, 51.6, 100.6), L 0.04684, text 9.56, orange 5.13, against the page (0.04684 + 0.05) / (0.008413 + 0.05) = 1.66. If the automatic check was replaced in task 1.3, apply the same replacement here.
    - Tests added: new cases in `tests/theme-static.test.tsx` and `tests/theme-contrast.test.ts`. Existing_Tests that must keep passing: the whole existing suite, unchanged. Run `npm test` and confirm it is green.
    - Stop rule: if any existing test would have to change, stop and say so here.
    - _Requirements: 2.8-2.12, 3.6-3.8, 9.1, 9.10_

- [x] 5. Hand check in the running preview
  - [x] 5.1 Developer hand check (carried out by the developer, not by an automated test)
    - Start the preview yourself in PowerShell, in `apps/physics`: run `npm run build`, then `npm run preview`. Check each line below on its own:
    - No white area shows at any window size.
    - The content column is centred with side padding.
    - Radio buttons and checkboxes are orange.
    - Focus rings are visible by keyboard.
    - The moon, cobwebs, mist and bats show and never cover text or controls.
    - The bats are still when the operating system asks for reduced motion.
    - Text stays readable on the dark background.
    - The candle count equals the Budget, and a blown-out candle has a smoke wisp and no flame.
    - The ghost is faint for hint 1, clearer for hint 2 and fully clear for hint 3.
    - The `hh-pumpkin` class shows a pumpkin before a title. This spec applies the class nowhere, so add the class `hh-pumpkin` to the title heading in the browser dev tools and look.
    - At about 400px window width, note whether the moon, cobwebs and mist are visible at all, and write down what you see.
    - English and Bengali show the same decorations.
    - "Decoration contrast" (both text colours, every decoration), only if the automatic contrast check was replaced.
    - _Requirements: 11.1, 11.2, 2.11_

## Notes

- Every test task is required. No test task is optional.
- Each task keeps `npm test` green before the next task starts.
- The hand check is the last task.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3"] },
    { "id": 2, "tasks": ["2.1"] },
    { "id": 3, "tasks": ["2.2", "2.3"] },
    { "id": 4, "tasks": ["3.1"] },
    { "id": 5, "tasks": ["3.2", "3.3"] },
    { "id": 6, "tasks": ["4.1"] },
    { "id": 7, "tasks": ["4.2"] },
    { "id": 8, "tasks": ["5.1"] }
  ]
}
```
