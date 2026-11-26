# Implementation Plan: Interface Redesign

## Overview

The work gives both apps one shared frame (header, two-column body, bottom scene strip), a lantern helper, new Trade checker views, two display fixes and, last, soft sounds. It extends the existing pieces in place. New files are created only for the shell, the shared stylesheet, the scene strip, the app-local Trade pieces and the sound module.

The order is: shared tokens and shell, the two Trade display fixes (reproduce first), scenery, Physics screens, Trade Check tab, Trade Simulate tab, sound, then the final hand check. Sound is the last coding group. The sound module is reached by package name as `skeleton/tones`, through a fourth `exports` entry that task 1.3 adds.

All open decisions are settled in the design (Resolved Decisions 1 to 17), including the sound import route.

## Rules for every task

- Do not commit, push, check out, reset, clean or stash.
- Do not edit protected files: the scan helpers (`scan.ts`, `app-scan.ts`), `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` file, or the Vitest config.
- Do not change an existing test, with one exception: `tests/ui-entry.test.ts` may change in task 1.3 only, with exactly two edits: add `Shell` to the runtime export list, and change the exports assertion from three mappings to four (the three existing plus `./tones`, length 4). If any other existing test would have to change, including any other test that pins the skeleton exports (the design check found none), the task names the test and the assertion, stops and reports.
- Edit `bn.json` files only with the editor tool. Never use a PowerShell regular expression on them. Each new Bengali entry is `{ text, review: "needs-review" }`. Trade Bengali addresses the reader as আপনি. Physics Bengali addresses the reader as তুমি.
- New text goes in each app's own catalogue (`physics.*` in Physics, `trade.*` in Trade). Add no `ui.` key. A string both apps need (the mute label) is written in both catalogues.
- Build no parallel copy of anything that exists. Extend the existing file. Existing `/skeleton` files change only where a task lists the file and the reason.
- `skeleton/theme.css` and the `--hh-*` variables are reused, never duplicated. `ui.css` is not edited. Every new `@keyframes` goes in `skeleton/shell.css`, with an off rule inside a reduced-motion block.
- Trade_Logic stays pure TypeScript: no React, no DOM, no browser global, no sentence-like string.
- No planning or workflow wording in any repository file, and no video or social channel named anywhere.
- Every new or changed formula gets a Vitest test with a hand-worked example in a comment.
- Run tests in PowerShell with a single-run command, never watch mode.
- Every task ends with the full test suite passing and the typecheck clean. If that cannot be reached without changing an existing test, the task stops and reports.

## Tests that must stay green (named once, referenced by the tasks below)

- Palette and tokens: the shared theme contrast test (hand-worked moon and bat figures), the Physics theme CSS test (palette contrast, one `@keyframes`, no `transition`, `max-width` 26rem, label sizes), the shared UI CSS test (the fifteen theme properties on `.hh-root`), and the Trade UI stylesheet test. No palette value changes, so none of them changes.
- Backdrop: the shared theme contrast test (four images in the `::before` rule) and the shared theme static test (one `@keyframes`, image rules). The backdrop moon stays.
- Ghost: the hint stack test, the ghost test, the ghost cases of the theme static test and the `boundGhostLevel` cases of the theme bounds test. Class names, file name and `boundGhostLevel` stay, so none of them changes.
- Candles: the candle test, the candle cases of the theme static test and the `boundBlownOut` cases of the theme bounds test. None pins a size.
- Keys and exports: the shared UI keys test (exactly 30 `ui.` keys and the needs-review list), the Trade key tests, and the UI entry test (its runtime list grows by `Shell`, and its exports assertion goes from three mappings to four with `./tones`; both edits in task 1.3 only). No other test pins the skeleton exports.
- Storage and sound: the Trade shell test (no storage use while rendering and switching language) and the Physics source scan (`AudioContext`, `Audio(`, `<audio`, storage names). The shared UI source scan also forbids the words for sound, audio and volume anywhere under `skeleton/src/ui`.
- Circuit size: the Physics label fit test (works out the 26rem circuit width).
- Physics assumptions: the content assumptions test and the visual theme test (assumption texts always visible).

## Tasks

- [x] 1. Shared tokens and shell
  - [x] 1.1 Add the correct colour, wrong colour and heading font variables
    - Change `skeleton/theme.css` only: on the `.hh-root` rule add `--hh-color-correct: #7ee0b5`, `--hh-color-wrong: #ff6b5b` and `--hh-font-family-heading` (Space Grotesk, then a Bengali-capable family, then a generic family). Reason: no existing variable carries these roles. The body font variable keeps Inter with its fallbacks and Bengali keeps its system fallback.
    - Leave `ui.css`, `physics.css` and `trade-checker.css` unchanged. No palette value changes.
    - Tests that must stay green: the shared UI CSS test, the Physics theme CSS test, the shared theme contrast test and static test.
    - Close: full suite green, typecheck clean.
    - _Requirements: 4.1-4.3, 4.5-4.7, 4.10, 40.7_

  - [x] 1.2 Add the contrast test for the correct and wrong colours
    - New file `tests/theme-new-colours.test.ts`. Compute the ratio of `#7ee0b5` and of `#ff6b5b` against the panel colour from the six-digit values with the WCAG 2.x formula, and assert at least 4.5 to 1. Include one hand-worked example in a comment. Edit no existing contrast test.
    - Depends on 1.1.
    - Close: full suite green, typecheck clean.
    - _Requirements: 5.5, 5.8, 5.9_

  - [x] 1.3 Build the Shell, grow the runtime export list and add the `./tones` export
    - New files: `skeleton/src/ui/shell.tsx` (Header, Body with Stage then Card, Scene_Strip slot, `house` prop, slots `title`, `nav`, `toggles`, `stage`, `card`) and `skeleton/shell.css` (layout only at this point). Keep `AppRoot` as the single root with `lang`. Reuse `LanguageToggle` and the `hh-pumpkin` class unchanged. The two-column look comes from wrapping, with no `order` and no `-reverse`. The Body is wider than 48rem inside `.hh-root`. The Header draws no moon. Leave the `toggles` slot open for a Mute_Button. Every control at least 44px. No app text and none of the banned substrings in the file, comments included.
    - Existing files that change:
      - `skeleton/src/ui/index.ts`: add the runtime export `Shell`. Reason: apps reach it through `skeleton/react`.
      - `skeleton/package.json`: add a fourth `exports` entry, `"./tones": "./tones/index.ts"`, pointing at the index file of the sound folder (`skeleton/tones`). Reason: apps import the sound module by package name, which TypeScript and Vitest both resolve with no alias, no `tsconfig` edit and no Vitest config edit.
      - `tests/ui-entry.test.ts`: the two allowed edits, and no others. Edit 1: add `Shell` to the `expected` runtime list (12 names). Edit 2: change the exports assertion from three mappings to four (the three existing plus `./tones`), including its length check (4). If any other test pins the skeleton exports, stop and report the test and the assertion (the design check found none).
    - So that the export resolves, this task also creates the sound folder's index file `skeleton/tones/index.ts` as a minimal module that exports nothing yet and holds no sound code. The sound tasks in group 7 fill it. This agrees with the design, which places the folder outside `skeleton/src` with an `index.ts` and adds the entry in this task; the design does not say when the index file first exists, and this is the least that makes the entry valid. No scan reads the folder, so no scan test changes.
    - New test for the Shell: slot order, Stage before Card, labelled regions, one `h1`, no `order`, no `-reverse`.
    - The alias and the import line for `skeleton/shell.css` are added in the app mount tasks (4.4 and 5.4).
    - Tests that must stay green: the shared UI keys test (no `ui.` key added), the shared UI source scan, and the source scans of `skeleton/src` (they do not read `skeleton/tones`).
    - Close: full suite green, typecheck clean.
    - _Requirements: 3.3, 3.8-3.10, 8.1-8.7, 9.1-9.5, 9.7, 40.2, 41.1_

  - [x] 1.4 Add the font packages and import them from the app entry files
    - Add `@fontsource` packages for Space Grotesk and Inter to the root `package.json` (the app `package.json` files are pinned to exactly `react`, `react-dom` and `skeleton`, so they stay unchanged). Import the font CSS from `apps/physics/src/main.tsx` and `apps/trade-checker/ui/main.tsx`, never from `theme.css`. No font from a network host. Bengali keeps the system fallback.
    - If an app source scan or a package-wiring test blocks the import, stop and report the test and the assertion.
    - Close: full suite green, typecheck clean.
    - _Requirements: 1.6, 4.3, 4.4, 40.1_

  - [ ]* 1.5 Check tap size and the wrapping layout in CSS text
    - New test reads `skeleton/shell.css`. Each control class has a minimum size of 44px, spacing of at least 8px, and no `order` or `-reverse`.
    - Depends on 1.3.
    - Close: full suite green, typecheck clean.
    - _Requirements: 6.1-6.4, 10.3_

  - [x] 1.6 Checkpoint - Ensure all tests pass, ask the user if questions arise.

- [x] 2. Bug A and Bug B (reproduce first)
  - [x] 2.1 Bug A: write the failing test
    - New test: buy 500, stop 499.99, check the "stop too tight" verdict shows and no text like "33,715 R" or "23,907%" shows. If the test already passes, mark Bug A "already fixed", change no code, and skip 2.2 and 2.3.
    - Close: full suite green apart from this one reproducing test, which is reported as failing on purpose; typecheck clean.
    - _Requirements: 33.1, 33.2, 33.6_

  - [x] 2.2 Bug A: decide "too tight" in Trade_Logic
    - New pure function in `apps/trade-checker/src/` taking the round-trip cost and the price risk, returning a flag. True when cost is at least 1R or 1R is zero or below. No sentence-like string. Boundary tests with hand-worked comments: cost exactly 1R, a little above, a little below, and 1R at zero.
    - Skip if 2.1 passed.
    - Close: full suite green, typecheck clean.
    - _Requirements: 33.3, 33.4, 33.7, 33.8, 33.10_

  - [x] 2.3 Bug A: show the verdict and hide every R figure in the UI
    - Change `apps/trade-checker/ui/outputs-panel.tsx` (and the other panels that show an R figure or a percent of 1R), `apps/trade-checker/i18n/en.json` and `bn.json`. The verdict text is a new `trade.*` key. Reason: the UI chooses what to hide, the logic only supplies the flag.
    - Skip if 2.1 passed.
    - Depends on 2.2 and 2.5 (same panel files).
    - Close: full suite green, typecheck clean.
    - _Requirements: 33.3-33.5, 33.9_

  - [x] 2.4 Bug B: write the failing test
    - New test: learning mode with a hidden answer; the placeholder text is not preceded by a currency symbol, checked for every money output (outputs, charges table, break-even, edge). If it passes, mark Bug B "already fixed", change no code, and skip 2.5.
    - Close: full suite green apart from this one reproducing test, reported as failing on purpose; typecheck clean.
    - _Requirements: 34.1, 34.2, 34.5_

  - [x] 2.5 Bug B: skip the currency symbol when the answer is hidden
    - Trade_UI only. Files: `outputs-panel.tsx`, `charges-table.tsx`, `break-even-panel.tsx`, `edge-panel.tsx`; each writes the currency symbol before the number regardless of the hidden state. No Trade_Logic file changes. The symbol still shows for visible numbers. The tiles, ladder and checks of group 5 reuse this guard.
    - Skip if 2.4 passed.
    - Close: full suite green, typecheck clean.
    - _Requirements: 34.3, 34.4, 34.6_

  - [x] 2.6 Checkpoint - Ensure all tests pass, ask the user if questions arise.

- [x] 3. Shared scenery
  - [x] 3.1 Add the scene strip with static scenery
    - Change `skeleton/src/ui/shell.tsx` (the Scene_Strip element) and `skeleton/shell.css` (the images). About 290px tall, full width, bottom edge. Dead trees, tilted gravestones, iron fence, glowing pumpkins as flat-colour SVG data images on empty elements. Pumpkins reuse the existing `hh-pumpkin` drawing at a larger size. The existing mist stays as the static fog base. Hidden from assistive technology, no text, pointer events off, behind the Body. Reserve space so the last content is never covered. The backdrop moon stays untouched.
    - Depends on 1.3.
    - Close: full suite green, typecheck clean.
    - _Requirements: 13.1, 13.2, 13.4-13.7, 14.1, 14.3, 14.4_

  - [x] 3.2 Add the haunted house for the Physics app only
    - Part of the Scene_Strip, shown only when the `house` prop is set. Add no second strip. Lit windows, flat colour, empty element, hidden from assistive technology. Files: `shell.tsx`, `shell.css`.
    - Depends on 3.1.
    - Close: full suite green, typecheck clean.
    - _Requirements: 13.3, 13.4_

  - [x] 3.3 Add the drifting fog layer and turn it off for reduced motion
    - New `@keyframes` in `skeleton/shell.css` only (`theme.css`, `ui.css` and `physics.css` must not gain one). Extends the existing static mist, no second mist drawing. The animation is off inside a reduced-motion block. The movement is slow.
    - Depends on 3.2.
    - Close: full suite green, typecheck clean.
    - _Requirements: 7.2, 7.4, 7.5, 7.7, 13.5_

  - [x] 3.4 Move the existing bats above the content
    - Change `skeleton/theme.css`: the `::after` layer gets a positive stacking value so the bats draw above content, with pointer events off, three bats, 60-second drift and fill opacity at most 0.4 kept. Cobwebs, moon and mist stay behind. Reason: the bats rule is the only place the bats live.
    - Tests that must stay green: theme static test and theme contrast test do not read stacking. If either fails, stop and report the assertion.
    - Close: full suite green, typecheck clean.
    - _Requirements: 15.1-15.5, 40.5_

  - [ ]* 3.5 Check scenery rules in CSS text
    - New test over `skeleton/shell.css`: every scenery class sets `pointer-events: none` and a lower stacking value than the Body, and every `@keyframes` name is switched off inside a reduced-motion block.
    - Depends on 3.3 and 4.6.
    - Close: full suite green, typecheck clean.
    - _Requirements: 7.8, 14.6_

- [x] 4. Physics screens
  - [x] 4.1 Fill the Physics header: app name, lesson subtitle, four-step progress strip
    - New Physics-side component in `apps/physics/src/` using the existing `ui.phase.*.title` texts. Finished steps show a check mark and the name. The current step differs by shape or weight. Read the engine phase only. Subtitle text comes from new `physics.*` keys (topic, lesson number, lesson title), because `LessonConfig` has no title field. Files changed: `apps/physics/i18n/en.json` and `bn.json`.
    - "Problem X of Y" is derived in app code: X is the index of `state.problemId` in `lesson.problems` plus 1, Y is `lesson.problems.length`. The counter is hidden when `problemId` is null. Test: a case with `problemId` null and a case with the second of three problems, working in a comment.
    - Depends on 1.3.
    - Close: full suite green, typecheck clean.
    - _Requirements: 16.1-16.6, 18.1, 32.1-32.5, 32.7, 32.10_

  - [x] 4.2 Build the Stage: dark-room caption, status line, enlarged circuit
    - New Physics-side stage wrapper in `apps/physics/src/stage/` that composes the existing circuit, labels, battery voltage label and note unchanged. Adds the caption and the status line that names dark, flickering or lit with the cause. New text goes in `physics.*` keys (files: both Physics catalogues). The lights-out mapping and the circuit accessible name stay. Circuit `max-width` of 26rem stays.
    - Stop and report if the larger stage needs another `max-width`: the Physics label fit test works out the 26rem figure, and the Physics theme CSS test reads it.
    - Depends on 4.1.
    - Close: full suite green, typecheck clean.
    - _Requirements: 17.1, 17.2, 17.5-17.9, 21.1, 21.2, 21.4_

  - [x] 4.3 Card details: hint box heading and the answer-timing line
    - Physics app code shows the "Hint N of 3" heading with the helper name, and the line under the hint, from new `physics.*` keys (files: both Physics catalogues). N comes from the engine hint level. The `PractisePanel` DOM order and the existing hint stack stay. Any visual reorder comes from `physics.css` alone. The typed answer still reaches the engine unchanged.
    - If the heading or the line cannot be shown without a new `ui.` key or a change to `skeleton/src/ui/practise-parts.tsx` or `practise-panel.tsx`, stop and report which file and why.
    - Tests that must stay green: the Practise panel and screen tests, the hint stack test.
    - Depends on 4.2 and 4.5.
    - Close: full suite green, typecheck clean.
    - _Requirements: 18.2-18.9_

  - [x] 4.4 Mount the Shell in the Physics app
    - Change `apps/physics/src/app.tsx` so the header, stage, card and scene strip (with `house`) slot into the Shell. Change `apps/physics/vite.config.ts` (alias for `skeleton/shell.css`, same route as `skeleton/theme.css`), `apps/physics/src/main.tsx` (import `skeleton/shell.css` after `skeleton/theme.css` and before `physics.css`) and `apps/physics/src/physics.css` (column rules, no `transition`, no second `@keyframes`). Reason: today the screens render as a flat stack. Engine wiring is untouched. The deep link and language switch keep working. The assumptions stay always visible, with no Details_Button.
    - Depends on 3.2, 4.1, 4.2, 4.3 and 4.9.
    - Close: full suite green, typecheck clean.
    - _Requirements: 8.1, 8.3, 10.1, 17.1, 21.1-21.4_

  - [x] 4.5 Replace the ghost artwork with the lantern helper
    - Artwork only. Change the three `.hh-ghost--1` to `.hh-ghost--3` background images in `skeleton/theme.css` (reason: the ghost images live only there). A lantern with a green flame and two small eyes, flat colour, no gradient, no text, `fill-opacity` rising 0.33, 0.66 and 1 so the three levels differ by shape or brightness and not colour alone. Keep the class names `hh-ghost` and `hh-ghost--1` to `hh-ghost--3`, the file `skeleton/src/ui/hint-ghost.tsx` and `boundGhostLevel` unchanged. Leave no second helper.
    - Tests that must stay green, none edited: hint stack test, ghost test, the ghost cases of the theme static test, the `boundGhostLevel` cases of the theme bounds test. Candle tests are not touched.
    - Close: full suite green, typecheck clean.
    - _Requirements: 19.1-19.5, 19.7, 40.3_

  - [x] 4.6 Lantern flame flicker and reduced motion
    - New `@keyframes` in `skeleton/shell.css`. Off inside a reduced-motion block with a steady look. At most 3 flashes per second and ends within 3 seconds.
    - Depends on 3.3 and 4.5.
    - Close: full suite green, typecheck clean.
    - _Requirements: 7.3, 7.6, 19.6_

  - [x] 4.7 Larger candles
    - Change `skeleton/theme.css`: the `.hh-candle` width and height only, each candle larger than the one before. Reason: this is the only place the size lives. Run the candle test, the candle cases of the theme static test and the `boundBlownOut` bounds cases to confirm they stay green. Stop if any fails.
    - Depends on 4.5.
    - Close: full suite green, typecheck clean.
    - _Requirements: 18.2, 40.4_

  - [x] 4.8 Bulb look: glass globe and screw base
    - Change `apps/physics/src/physics.css`: edit the existing `hh-bulb__glass` and `hh-bulb__base` rules only. No new class, no second `@keyframes`, no `transition`. Labels stay between 16px and 24px.
    - Close: full suite green, typecheck clean.
    - _Requirements: 17.3, 17.8_

  - [x] 4.9 Spider over the circuit
    - New small Physics-side decoration in `apps/physics/src/stage/` with its rule in `apps/physics/src/physics.css`: a flat-colour data image on an empty element, hidden from assistive technology, no text. Any `<svg>` in the Physics app keeps `role="img"` and a name, so use the data image.
    - Depends on 4.2 and 4.8.
    - Close: full suite green, typecheck clean.
    - _Requirements: 17.4_

  - [x] 4.10 Remove the empty boxes on the Practise screen
    - First step: write a test that renders the panel before any answer and shows which boxes are empty (the feedback region and the result region, which have a border, padding and background in `ui.css` and are always present as live regions).
    - Fix in `skeleton/shell.css` with an empty-element rule so both live regions stay in the document and show no border, background or padding while empty. `ui.css` is not edited. The Trade checker learning mode shares the same panel; check it too.
    - Tests that must stay green: the Practise screen tests, the language test and the accessibility test.
    - Depends on 4.6.
    - Close: full suite green, typecheck clean.
    - _Requirements: 20.1-20.5_

  - [x] 4.11 Checkpoint - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Trade checker tabs and Check tab
  - [x] 5.1 Add pure helpers for the stop and target hints
    - New Trade_Logic functions in `apps/trade-checker/src/`: percent of the buy price that the stop is below, and the reward in R above the buy price. No sentence-like string. Hand-worked test, for example buy 500 and stop 490 gives 2%.
    - Close: full suite green, typecheck clean.
    - _Requirements: 23.3_

  - [x] 5.2 Add the tab group
    - New app-local `apps/trade-checker/ui/tabs.tsx`, not exported from `skeleton/react`. Three tabs: Check, Learn, Simulate streaks. Native buttons in a labelled tablist of tab buttons (Changed in 5.4: valid ARIA for buttons that switch views), `aria-selected` on the active tab, active tab marked by shape or weight as well as colour. New `trade.*` keys (files: both Trade catalogues).
    - Close: full suite green, typecheck clean.
    - _Requirements: 3.10, 22.1, 22.2, 32.1-32.6_

  - [x] 5.3 Market toggle and instrument chips mapped to the three engine profiles
    - New app-local `apps/trade-checker/ui/market-toggle.tsx`. US $ selects `us-stock-etf`. India ₹ shows a Stock chip and an ETF chip that select `india-stock-delivery` and `india-etf-delivery`. Add no profile to the engine. Test the mapping for all three ids. New `trade.*` keys.
    - Depends on 5.2.
    - Close: full suite green, typecheck clean.
    - _Requirements: 22.5, 22.6, 23.1_

  - [x] 5.4 Mount the Shell and tabs in the Trade app
    - Change `apps/trade-checker/ui/trade-app.tsx` and `trade-checker.css` (replace the single stack with the header, tabs and body; no `order`, no `-reverse`), `apps/trade-checker/vite.config.ts` (alias for `skeleton/shell.css`) and `apps/trade-checker/ui/main.tsx` (import `skeleton/shell.css` after `skeleton/theme.css` and before the app stylesheet). Reuse every existing panel. Keep input values when the tab changes. Check is the default tab. All tabs stay selectable during a lesson. The panels outside the lesson stay disabled and their numbers stay hidden, as today. The learning mode keeps the disabled inputs, sliders and simulator controls.
    - Before editing, run the suite and list any Trade UI test that looks for a panel that tabs would unmount (the Trade shell test and the learning-mode tests are the candidates). Stop for the user's answer on each.
    - Tests that must stay green: the Trade shell test (no storage use) and the other `ui-*` Trade tests.
    - Depends on 1.3, 1.4, 5.2 and 5.3.
    - Close: full suite green, typecheck clean.
    - _Requirements: 22.3, 22.4, 22.7-22.9, 8.1_

  - [x] 5.5 Check stage: collapsed warning limits and assumptions
    - New app-local `apps/trade-checker/ui/details-button.tsx` built on the existing `Button`. Two Details_Buttons, "Warning limits (N)" and "Assumptions (M)", closed on load, `aria-expanded` and `aria-controls`, counts taken from the data. Existing number boxes, sliders and validation unchanged; the stop and target hints use 5.1. Files changed: `trade-app.tsx`, both Trade catalogues.
    - Depends on 5.1 and 5.4.
    - Close: full suite green, typecheck clean.
    - _Requirements: 11.1-11.7, 12.1-12.5, 23.2-23.7_

  - [x] 5.6 Verdict line and tombstones
    - Extend `apps/trade-checker/ui/warnings-panel.tsx` in place. A verdict line with the fired count and the passed count, then one tombstone per fired warning, each with the trigger number, the limit and the existing explanation. The main warning is the first fired warning in `WARNING_IDS` order, and it is shown first. No advice wording. Test the order with two fired warnings. New `trade.*` keys.
    - Depends on 5.4 and 5.5.
    - Close: full suite green, typecheck clean.
    - _Requirements: 24.1-24.7_

  - [x] 5.7 Four tiles
    - New `apps/trade-checker/ui/tiles.tsx`: Shares to buy with position value, Risk (1R) with "before costs", Round-trip cost, Break-even price with its distance over buy. The Round-trip cost tile shows the cost if sold at the stop (`atStop.roundTripTotal`), labelled at the stop, and its "% of 1R" is `atStop.roundTripTotal / priceRisk x 100`, rounded only for display. Test the percent with a hand-worked example in a comment (for example cost 20 and 1R 400 gives 5%). Every other number comes from the existing result. Money uses the hidden-answer guard of 2.5. The percent of 1R is hidden under the Bug A rule of 2.3. New `trade.*` keys.
    - Depends on 2.3, 2.5 and 5.6.
    - Close: full suite green, typecheck clean.
    - _Requirements: 25.1-25.5, 33.5_

  - [x] 5.8 Price ladder
    - New `apps/trade-checker/ui/price-ladder.tsx`. Target, break-even, buy and stop in price order with profit or loss after costs. Reads existing fields only. Same hidden-answer guard as 2.5.
    - Depends on 5.7.
    - Close: full suite green, typecheck clean.
    - _Requirements: 26.1_

  - [x] 5.9 Checks list
    - New `apps/trade-checker/ui/checks-list.tsx`: five rows named Position size (`size-of-account`), Loss at stop (`risk-of-account`), Reward after costs (`reward-multiple`), Costs vs 1R (`cost-of-risk`) and Costs vs target profit (`cost-of-target-profit`), each "value / limit" with a pass or fail mark in text. The Reward row value is the engine reward multiple after costs (`position.rMultiple`) and its limit is the user's own threshold. Uses the existing warning results unchanged. R figures follow the Bug A rule of 2.3.
    - Depends on 5.8.
    - Close: full suite green, typecheck clean.
    - _Requirements: 26.2-26.4, 33.5_

  - [x] 5.10 Charges button and footer
    - "Show every charge" button, closed on load, opens the existing charges tables. Footer with the charge sources and the date checked from the rate data, "Delivery (CNC)" and "Zerodha" as plain text (not chips), "Not investment advice", and the existing scope, 1R and assumptions statements still on screen. New `trade.*` keys.
    - Depends on 5.9.
    - Close: full suite green, typecheck clean.
    - _Requirements: 23.1, 26.5, 26.6, 27.1-27.3_

  - [x] 5.11 Mount the tiles, price ladder and checks list
    - Change `apps/trade-checker/ui/trade-app.tsx` (and `trade-checker.css` only for the layout of the ladder next to the checks list; no `order`, no `-reverse`). The Check card reads in DOM order: (1) verdict line and tombstones, (2) the four tiles of 5.7, (3) the price ladder of 5.8 next to the checks list of 5.9, (4) the existing results list, charges (with the 5.10 button), break-even, edge, learn, notes, assumptions. Only the order and the number of sections change; no number, formula, warning, rule or text changes.
    - The tiles get `stopTooTight` from the existing isStopTooTight result, the same value that hides the reward-multiple check in the verdict. They get the same `fmt` and `currencySymbol` as the results list, so learning mode hides the tile figures the same way. Do not hard-code either. Add one test: a stop too tight shows no percent tile and no '% of 1R' anywhere on the Check card.
    - Test edits allowed, each with its reason: `tests/trade-checker/ui-example-a11y.test.tsx`, the DOM-order assertion "lays the nine sections out in DOM order": the warnings section now comes before the outputs, and the tiles, ladder and checks list are new sections, so the list of selectors and its count change. Any other test that pins the card order: stop first, name the test and the assertion, and wait for the user's answer. No other assertion changes.
    - Before editing, run the suite and list every test that pins the card order or the section count.
    - Depends on 5.7, 5.8, 5.9 and 5.10.
    - Close: full suite green, typecheck clean.
    - _Requirements: 24.1, 25.1, 26.1, 26.2, 22.4_

- [ ] 6. Trade checker Simulate tab
  - [x] 6.1 Simulate tab frame and existing inputs
    - Change `apps/trade-checker/ui/simulator-panel.tsx` and both Trade catalogues. Further files, each with its reason: `apps/trade-checker/ui/trade-app.tsx` (mounts the Stage block in the Stage slot and passes the tab to the Edge section); `apps/trade-checker/ui/edge-panel.tsx` (the win-rate box is rendered there except on the Simulate tab, so only one box exists); `apps/trade-checker/ui/trade-checker.css` (Stage block layout, no `order`, no `-reverse`); new `apps/trade-checker/ui/win-rate-field.tsx` (the one shared win-rate box), `sim-stage.tsx` (the Stage block) and `money-decimals.ts` (the money decimals constant, which exists in `src` only as a private constant and `src` is not changed). A note that win and loss sizes come from the Check tab. Trades per run, Check length, win rate, "Run again". Win size and Loss size shown in money (`netTargetProfit`, `netStopLoss`), with no R conversion on this tab. Runs shown as plain text, 2000 (`RUN_COUNT`), with no input. Validation, seed rule and compute-once rule unchanged. Controls disabled in learning mode. No change under `apps/trade-checker/src/`.
    - Tests that must stay green: the simulator UI test and the simulator form-state test. One test edit is allowed, in `tests/trade-checker/ui-simulator.test.tsx`, test "shows both errors when both inputs are invalid, then the result when they are fixed": the two errors and the later null check are now looked for in the Stage block (`.trade-sim-stage`) instead of `.trade-sim-section`, because the two inputs moved to the Stage. The expected count stays 2. No other assertion changes.
    - Depends on 5.10.
    - Close: full suite green, typecheck clean.
    - _Requirements: 28.1-28.6_

  - [x] 6.2 Verdict line and one tombstone per loss
    - Extend `simulator-panel.tsx`. The verdict states the expected streak (`summarise(list).median`) and the trades per run, then one tombstone per loss in that streak, built on the existing Tombstone. At most 20 tombstones are drawn; above 20 a "+N more" text line shows the rest, and the verdict always states the full number. A streak of 0 draws none. While the streak number is hidden in learning mode, no tombstone and no "more" text. The tombstones are `aria-hidden`. Figures come from the engine. No "half the runs" line. New `trade.*` keys.
    - Depends on 6.1.
    - Close: full suite green, typecheck clean.
    - _Requirements: 29.1, 29.2, 29.5, 29.6_

  - [x] 6.3 Histogram of the longest losing streak per run
    - New `apps/trade-checker/ui/streak-histogram.tsx`, built from the existing streak array (`readonly number[]` from `simulateStreaks`). Inline SVG with `role="img"`, an accessible name, a text summary of the same data, values by position and label. No animation under reduced motion. Test with a fixed list. Title "Longest losing streak per run" from a `trade.*` key.
    - Depends on 6.2.
    - Close: full suite green, typecheck clean.
    - _Requirements: 30.1-30.6_

  - [x] 6.4 Streak tiles, the "1 in 20" line and the histogram in the card
    - In `simulator-panel.tsx` (new `tiles.tsx` reuse allowed): four tiles: Typical streak (`median`), Bad-luck streak (95th percentile, `high`), Loss over a bad-luck streak (`streakLoss(high, netStopLoss)`) and the same as a percent of the account (`streakLossPercent(loss, account)`), each with its explanatory line. The line "At least 1 run in 20 had a losing streak of N or more." with N = `summarise(list).high` (exact, because `high` is the nearest-rank 95th percentile, so at least 5% of runs reach it). Mount the histogram of 6.3 in the Simulate card, from the same list and formatter, with no second simulation. No account-band chart, no deepest-drop tile, no engine change. Test each tile and the line from a fixed list, with the working in a comment.
    - Depends on 6.3.
    - Close: full suite green, typecheck clean.
    - _Requirements: 29.3-29.7_

  - [ ] 6.5 Simulate footer
    - The statement that every trade is assumed independent and the win rate never changes, the caution that real losses can cluster so real streaks can be longer, and "Not investment advice". No forecast claim, no advice wording. New `trade.*` keys.
    - Depends on 6.4.
    - Close: full suite green, typecheck clean.
    - _Requirements: 31.1-31.3_

  - [ ] 6.6 Checkpoint - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Sound and mute
  - Group 7 (sound) is optional.
  - Every task in this group imports the sound module as `skeleton/tones`, through the fourth `exports` entry added in task 1.3. No alias, `tsconfig` edit or Vitest config edit is used or needed.
  - Rules for the group: the muted state is in memory only, starts unmuted, and uses no storage. Sounds play only after a user action. The Mute_Button and every sound call live in app code, and `skeleton/src/ui` holds no sound code. The warning sound plays once when a warning goes from not fired to fired, after a user input event only, and never on page load.

  - [ ]* 7.1 Sound module
    - Fill the folder `skeleton/tones/` that task 1.3 created with its minimal `index.ts` (outside `skeleton/src`, with no banned substring in its path). Add the sound files and export the API from `index.ts`. Web Audio only, no audio file. `createSoundModule()`, `playWrong()` (under 0.6 seconds, soft candle-snuff), `playCorrect()` (soft chime), `playSolved()` (short brighter flourish), `playWarning()` (low bell), `setMuted(muted)`, `isMuted()`. A fixed gain ceiling with no volume parameter. Creates or resumes the audio context only inside a user event. Silent with no error when Web Audio is missing. Tests use a fake audio context for each duration limit and the ceiling.
    - Add a test that `skeleton/tones` resolves by package name from a test file. Confirm that no existing scan reads the folder and that no `tsconfig` or Vitest config edit is needed.
    - Depends on 1.3.
    - Close: full suite green, typecheck clean.
    - _Requirements: 3.8, 35.1-35.4, 35.6-35.12_

  - [ ]* 7.2 Mute button
    - A small component in each app (`apps/physics/src/` and `apps/trade-checker/ui/`), built on `Button`: text label plus icon, `aria-pressed`, 44px target, placed in the Shell `toggles` slot at the end of the row. Memory only, no storage. The mute label is a `physics.*` key and a `trade.*` key (both catalogues, both languages). Test at risk: the Trade shell test (no storage use).
    - Depends on 7.1.
    - Close: full suite green, typecheck clean.
    - _Requirements: 9.3, 9.6, 36.1-36.6, 36.9, 32.10_

  - [ ]* 7.3 Wire sound into the Physics app
    - Wrong answer, correct step and solved problem, each called from the submit handler. Nothing on load. Test at risk: the Physics source scan.
    - Depends on 7.2.
    - Close: full suite green, typecheck clean.
    - _Requirements: 35.2-35.4, 35.7, 35.8_

  - [ ]* 7.4 Wire sound into the Trade app
    - Learning mode wrong, correct and solved sounds. The warning bell plays once on not fired to fired, compared inside the input event path, never on page load and never on a render with no new input.
    - Depends on 7.2.
    - Close: full suite green, typecheck clean.
    - _Requirements: 35.2-35.5, 35.7, 35.8_

- [ ] 8. Final hand check of the running apps (for the user)
  - This is for the user, not a coding agent, and it stays last. The user runs both apps and checks, at 360px, 768px and a laptop width, in English and Bengali: no scenery covers text or a control, bats do not block clicks, circuit labels stay readable, the lantern shows three levels, tabs and the language toggle keep keyboard focus, reduced motion stops the bats, fog and flames, and no empty box shows on the Practise screen. Also check that the mute button works.
  - _Requirements: 14.7_

## Notes

- Tasks marked with `*` are optional: the static checks and the sound tasks of group 7.
- A task that names an existing test never edits it. The only exception is `tests/ui-entry.test.ts` in task 1.3, with its two edits (add `Shell`; exports assertion from three mappings to four with `./tones`).
- Task 1.3 adds the `./tones` export and a minimal `skeleton/tones/index.ts`. Group 7 fills the folder.
- Bug A and Bug B come right after group 1. The tile, ladder and checks outputs reuse the hidden-answer guard from 2.5 and the Bug A rule from 2.3.
- Fix locations: Bug A logic in Trade_Logic as a pure flag; Bug A hiding and verdict text in Trade_UI; Bug B entirely in Trade_UI.
- Task 5.11 sets the Check card order (verdict and tombstones, tiles, ladder next to checks list, then the existing sections). It may edit the DOM-order assertion in `tests/trade-checker/ui-example-a11y.test.tsx`, which is a second exception to the rule above, for order and section count only.
- Task 6.1 moves the two simulator inputs, Run again and the win-rate box into the Simulate Stage. It may edit `tests/trade-checker/ui-simulator.test.tsx`, test "shows both errors when both inputs are invalid, then the result when they are fixed", for where the two errors are looked for (the Stage block instead of the simulator section), which is a third exception to the rule above. It also changes `trade-app.tsx`, `edge-panel.tsx` and `trade-checker.css`, and adds `win-rate-field.tsx`, `sim-stage.tsx` and `money-decimals.ts`. The win-rate box exists once at a time: in the Edge section on the Check and Learn tabs, in the Stage on the Simulate tab.
- The tabs, tiles, ladder, checks list, histogram and Details_Buttons are app-local in the Trade app and are not exported from `skeleton/react`.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3", "1.4"] },
    { "id": 2, "tasks": ["1.5"] },
    { "id": 3, "tasks": ["1.6"] },
    { "id": 4, "tasks": ["2.1", "2.4"] },
    { "id": 5, "tasks": ["2.2", "2.5"] },
    { "id": 6, "tasks": ["2.3"] },
    { "id": 7, "tasks": ["2.6"] },
    { "id": 8, "tasks": ["3.1", "3.4", "4.1"] },
    { "id": 9, "tasks": ["3.2", "4.2", "4.5"] },
    { "id": 10, "tasks": ["3.3", "4.3", "4.7", "4.8"] },
    { "id": 11, "tasks": ["4.6", "4.9"] },
    { "id": 12, "tasks": ["3.5", "4.4", "4.10"] },
    { "id": 13, "tasks": ["4.11"] },
    { "id": 14, "tasks": ["5.1", "5.2"] },
    { "id": 15, "tasks": ["5.3"] },
    { "id": 16, "tasks": ["5.4"] },
    { "id": 17, "tasks": ["5.5"] },
    { "id": 18, "tasks": ["5.6"] },
    { "id": 19, "tasks": ["5.7"] },
    { "id": 20, "tasks": ["5.8"] },
    { "id": 21, "tasks": ["5.9"] },
    { "id": 22, "tasks": ["5.10"] },
    { "id": 23, "tasks": ["5.11"] },
    { "id": 24, "tasks": ["6.1"] },
    { "id": 25, "tasks": ["6.2"] },
    { "id": 26, "tasks": ["6.3"] },
    { "id": 27, "tasks": ["6.4"] },
    { "id": 28, "tasks": ["6.5"] },
    { "id": 29, "tasks": ["6.6"] },
    { "id": 30, "tasks": ["7.1"] },
    { "id": 31, "tasks": ["7.2"] },
    { "id": 32, "tasks": ["7.3", "7.4"] },
    { "id": 33, "tasks": ["8"] }
  ]
}
```
