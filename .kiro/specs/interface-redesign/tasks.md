# Implementation Plan: Interface Redesign

## Overview

The work gives both apps one shared frame (header, two-column body, bottom scene strip), a lantern helper, new Trade checker views, two display fixes and, last, soft sounds. It extends the existing pieces in place. New files are created only for the shell, the shared stylesheet, the scene strip, the app-local Trade pieces and the sound module.

The order is: shared tokens and shell, the two Trade display fixes (reproduce first), scenery, Physics screens, Trade Check tab, Trade Simulate tab, sound, then the final hand check. Sound is the last coding group. The sound module is reached by package name as `skeleton/tones`, through a fourth `exports` entry that task 1.3 adds. Changed in group 9: group 9 (polish) runs after group 6 and before group 7, so the execution order is groups 1 to 4, then 5, 6, 9, 7, 8, and the optional checks 1.5 and 3.5 run after group 9. Inside group 9 the order is: the shared shell tasks (9.1 to 9.7), then the bats tasks (9.28 and 9.29), then every Physics task (9.8 to 9.14, 9.12, 9.30, 9.31) and the Physics checkpoint 9.15, then every Trade task (9.17 first, then 9.16, 9.18 to 9.26, 9.32, 9.33). Changed in group 9: then the Check tab layout tasks 9.43 to 9.48, then the three Trade follow-up tasks 9.49 to 9.51 (values never split, each footer source named once, the lone last tombstone), then task 9.52 (assumptions list height), then task 9.53 (narrow-screen tab bar corner and footer alignment), then task 9.54 (Trade tab bar on one line, tabs that look like buttons), then task 9.55 (footer line without right push, shorter Bengali Simulate tab label), then task 9.56 (Trade tab bar width), then the final group 9 checkpoint 9.34.

All decisions are settled in the design (Resolved Decisions 1 to 17) and in the group 9 decisions of the requirements. Changed in group 9: the settled group 9 decisions are: the bats fly around the whole screen above the Content, each on its own path with its own duration from 15 to 30 seconds (Requirements 15, 47 and 48), at an opacity of at most 0.4, and text may fall below 4.5 to 1 only while a moving bat passes over it, with the palette and every static contrast rule unchanged; the earlier hints sit outside the hint box, below it; the long Trade statements sit in the Footer_Region; the ideal-battery statement stays on screen and every other Physics assumption text sits behind one Assumptions_Button; the circuit fills the Stage with width-dependent label sizes; only `SelectField` is removed and the market keys stay; the three duplicate Simulate sentences go; the ladder and checks headings are the existing `h3` promoted to `h2`; and the Bengali wording of task 9.33. Each is written as a normal task below.

Changed in group 10: group 10 (task 10, visual match to the mockups) runs after group 9 and before the optional checks 1.5 and 3.5, group 7 and group 8, so the execution order is groups 1 to 4, then 5, 6, 9, 10, then 1.5 and 3.5, then 7, 8. Group 10 goes in this order: shared look (10.1 to 10.12), shared scenery (10.13 to 10.19), Physics Practise (10.20 to 10.31), Trade Check (10.32 to 10.41), Trade Simulate (10.42 to 10.47), and last the closed price-level tasks and the final checkpoint (10.48 to 10.50). All ten open questions are answered (design section "Group 10: decisions"), so no task is blocked. A task that an answer closes is marked done with "Closed with no change".

Changed in group 11: group 11 (task 11, Trade checker Check tab matched to `design-ref/trade-check.html` and `design-ref/trade-check.png`, Requirements 132 to 145) runs after group 10 (after its last task, 10.63) and before the optional checks 1.5 and 3.5 and groups 7 and 8, so the execution order is groups 1 to 4, then 5, 6, 9, 10, 11, then 1.5 and 3.5, then 7, 8. Group 11 goes in this order: header tabs (11.1), input panel (11.2 to 11.4), shared stone art (11.5), Verdict_Card (11.6), tiles and page rhythm (11.7), price chart helper and component (11.8, 11.9), checks panel beside the chart (11.10), warning stones (11.11), Simulate small stones (11.12), footer and moved content (11.13), Bengali, 400px, keyboard and tap-size checks (11.14), the difference-table test (11.15, deferred) and the final checkpoint (11.16). Group 11 overrides the group 10 decision that skipped the price level chart (tasks 10.48 and 10.49 stay closed; 11.8 and 11.9 build the chart).

Changed in group 13: group 13 (task 13, Simulate account figures, Requirements 147 to 161) runs after group 12 (after 12.2) and before task 8, so the execution order ends: groups 1 to 4, then 5, 6, 9, 10, 11, then 1.5 and 3.5, then 7, 12, then 13, then 8. It goes in this order: the calculation and its tests (13.1), the Drop_Tiles, Risk_Row, zero-account sentence and learning-mode hiding (13.2), the faster account band (13.5), the Account_Chart, placement and Bad_Luck_Label (13.3), and the checkpoint (13.4). Group 13 overrides the earlier "no deepest-drop tile, no account chart" rules of groups 6, 9 and 10 and the "no file under `apps/trade-checker/src`" rules of groups 9 to 11; each is annotated where it stands.

Changed in group 14: group 14 (task 14, Physics display fixes, Requirements 162 to 165) runs after group 13 (after 13.4) and before task 8, one task, 14.1, so the execution order ends: groups 1 to 4, then 5, 6, 9, 10, 11, then 1.5 and 3.5, then 7, 12, then 13, then 14, then 8. Task 8 stays last.

Changed in group 15: group 15 (task 15, Physics Practise look fixes, Requirements 166 to 175) runs after group 14 (after 14.1) and before task 8, two tasks, 15.1 then 15.2, so the execution order ends: groups 1 to 4, then 5, 6, 9, 10, 11, then 1.5 and 3.5, then 7, 12, then 13, then 14, then 15 (15.1, then 15.2), then 8. Task 8 stays last.

## Rules for every task

- Do not commit, push, check out, reset, clean or stash.
- Do not edit protected files: the scan helpers (`scan.ts`, `app-scan.ts`), `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` file, or the Vitest config.
- Do not change an existing test, with one exception: `tests/ui-entry.test.ts` may change in task 1.3 only, with exactly two edits: add `Shell` to the runtime export list, and change the exports assertion from three mappings to four (the three existing plus `./tones`, length 4). If any other existing test would have to change, including any other test that pins the skeleton exports (the design check found none), the task names the test and the assertion, stops and reports. Changed in group 9: group 9 tasks may also change the appearance-only tests that Requirement 69 names, each with its test, assertion and reason in the task text; logic tests, key-coverage tests, accessible-name tests and Protected_Files still never change. Changed in group 13: tasks 13.1 to 13.4 may change only the existing tests that each of them names (the assertions about the two removed Simulate tiles, fixtures that gain the new input values, and the layout, markup and CSS assertions that group 13 makes wrong, per Requirement 160), and no others. Any conflict outside that list stops the task and is reported.
- Edit `bn.json` files only with the editor tool. Never use a PowerShell regular expression on them. Each new Bengali entry is `{ text, review: "needs-review" }`. Trade Bengali addresses the reader as আপনি. Physics Bengali addresses the reader as তুমি.
- New text goes in each app's own catalogue (`physics.*` in Physics, `trade.*` in Trade). Add no `ui.` key. A string both apps need (the mute label) is written in both catalogues.
- Build no parallel copy of anything that exists. Extend the existing file. Existing `/skeleton` files change only where a task lists the file and the reason.
- `skeleton/theme.css` and the `--hh-*` variables are reused, never duplicated. `ui.css` is not edited. Every new `@keyframes` goes in `skeleton/shell.css`, with an off rule inside a reduced-motion block. Changed in group 9: the bats are separate Shell elements and the `@keyframes` of each bat (one for each bat) also live in `skeleton/shell.css`; task 9.28 removes the bat rule, its image list, its drift `@keyframes` and its reduced-motion entry from `theme.css`, which then holds no `@keyframes` and keeps no bat image, no bat keyframes and no bat reduced-motion entry.
- Trade_Logic stays pure TypeScript: no React, no DOM, no browser global, no sentence-like string.
- No planning or workflow wording in any repository file, and no video or social channel named anywhere.
- Every new or changed formula gets a Vitest test with a hand-worked example in a comment.
- Run tests in PowerShell with a single-run command, never watch mode.
- Every task ends with the full test suite passing and the typecheck clean. If that cannot be reached without changing an existing test, the task stops and reports.

## Tests that must stay green (named once, referenced by the tasks below)

- Palette and tokens: the shared theme contrast test (hand-worked moon and bat figures), the Physics theme CSS test (palette contrast, one `@keyframes`, no `transition`, `max-width` 26rem, label sizes), the shared UI CSS test (the fifteen theme properties on `.hh-root`), and the Trade UI stylesheet test. No palette value changes, so none of them changes on that account. Changed in group 9: the `max-width` 26rem and label-size assertions of the Physics theme CSS test change in task 9.12 as appearance-only assertions and still prove circuit labels of 16px to 24px at every width from 360px to 1400px; the palette assertions stay green. Changed in group 9: the palette and static contrast rules are unchanged; the only exception is text under a moving bat, which may fall below 4.5 to 1 while the bat passes over it.
- Backdrop: the shared theme contrast test (four images in the `::before` rule) and the shared theme static test (one `@keyframes`, image rules). Changed in group 9: the backdrop moon leaves `theme.css` (task 9.2), so in `tests/theme-contrast.test.ts` the image count of the `::before` rule and the moon figures change as appearance-only assertions (the moon moved to the Header). The bat layer (its `.hh-root::after` rule, image list, drift `@keyframes` and reduced-motion entry) leaves `theme.css` in task 9.28, so these appearance-only tests change, each because the bats are now Shell elements with their rules in `skeleton/shell.css`: in `tests/theme-static.test.tsx`, the case "has exactly one @keyframes rule" (the count in `theme.css` becomes zero) and, only if no reduced-motion block remains in `theme.css`, the case "has a prefers-reduced-motion block"; in `tests/theme-contrast.test.ts`, the suite "bat images contrast" (it looks up `.hh-root::after`, which leaves, so it reads the bat rules in `shell.css`). The cobweb and mist figures stay green. The bats keep flat fills and the 0.4 opacity limit, and only the moon and Scene_Strip images may use glows and fuller colour (tasks 9.2 and 9.4). Changed in group 9: text may fall below 4.5 to 1 only while a moving bat passes over it; the palette and every static contrast rule are unchanged, and group 9 adds no text-under-a-bat contrast test.
- Ghost: the hint stack test, the ghost test, the ghost cases of the theme static test and the `boundGhostLevel` cases of the theme bounds test. Class names, file name and `boundGhostLevel` stay, so none of them changes. Changed in group 9: the earlier hints sit outside the hint box, below it, by CSS `order` only (task 9.30), so the hint-stack DOM order and these tests stay green.
- Candles: the candle test, the candle cases of the theme static test and the `boundBlownOut` cases of the theme bounds test. None pins a size.
- Keys and exports: the shared UI keys test (exactly 30 `ui.` keys and the needs-review list), the Trade key tests, and the UI entry test (its runtime list grows by `Shell`, and its exports assertion goes from three mappings to four with `./tones`; both edits in task 1.3 only). No other test pins the skeleton exports.
- Storage and sound: the Trade shell test (no storage use while rendering and switching language) and the Physics source scan (`AudioContext`, `Audio(`, `<audio`, storage names). The shared UI source scan also forbids the words for sound, audio and volume anywhere under `skeleton/src/ui`.
- Circuit size: the Physics label fit test (works out the 26rem circuit width). Changed in group 9: the 26rem circuit width is replaced by a circuit that fills the Stage (task 9.12); the label fit test and the 26rem and label-size assertions of the theme CSS test change as appearance-only tests and still prove 16px to 24px labels at every width from 360px to 1400px.
- Physics assumptions: the content assumptions test and the visual theme test. Changed in group 9: task 9.31 keeps the ideal-battery statement on screen and, on Practise only, puts the other assumption texts behind one Assumptions_Button; Predict and Observe keep both notes visible. `tests/physics/content-assumptions.test.tsx` and `tests/physics/visual-theme.test.tsx` never change.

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
    - New files: `skeleton/src/ui/shell.tsx` (Header, Body with Stage then Card, Scene_Strip slot, `house` prop, slots `title`, `nav`, `toggles`, `stage`, `card`) and `skeleton/shell.css` (layout only at this point). Keep `AppRoot` as the single root with `lang`. Reuse `LanguageToggle` and the `hh-pumpkin` class unchanged. The two-column look comes from wrapping, with no `order` and no `-reverse`. The Body is wider than 48rem inside `.hh-root`. The Header draws no moon. Changed in group 9: the Header draws the one moon in its own cell (task 9.2), and the Shell renders the Bats_Layer, one decorative element for each bat (task 9.28). Leave the `toggles` slot open for a Mute_Button. Every control at least 44px. No app text and none of the banned substrings in the file, comments included.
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

  - [x]* 1.5 Check tap size and the wrapping layout in CSS text
    - New test reads `skeleton/shell.css`. Each control class has a minimum size of 44px, spacing of at least 8px, and no `order` or `-reverse`. Changed in group 9: runs after group 9 so it checks the final CSS.
    - Changed in group 10: this task also depends on 10.50, so it runs after group 10 and checks the final CSS.
    - Depends on 1.3, 9.56 (the last group 9 task that changes CSS) and 9.34. Changed in group 9: this was 9.32 before tasks 9.43 to 9.48 were added, and 9.48 before tasks 9.49 to 9.51 were added. Changed in group 9: this was 9.51 before task 9.53 was added. Changed in group 9: this was 9.53 before task 9.55 was added. Changed in group 9: this was 9.55 before task 9.56 was added.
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
    - Change `skeleton/src/ui/shell.tsx` (the Scene_Strip element) and `skeleton/shell.css` (the images). About 290px tall, full width, bottom edge. Dead trees, tilted gravestones, iron fence, glowing pumpkins as flat-colour SVG data images on empty elements. Changed in group 9: the flat-colour limit is relaxed for the Scene_Strip images, which may use soft glows and fuller colour (tasks 9.3 and 9.4); the strip is also pinned to the bottom edge with no fixed padding. The bats are not part of the strip: each bat is its own Shell element above the Content (task 9.28). Pumpkins reuse the existing `hh-pumpkin` drawing at a larger size. The existing mist stays as the static fog base. Hidden from assistive technology, no text, pointer events off, behind the Body. Reserve space so the last content is never covered. The backdrop moon stays untouched. Changed in group 9: the backdrop moon moves out of `theme.css` into the Header (task 9.2).
    - Depends on 1.3.
    - Close: full suite green, typecheck clean.
    - _Requirements: 13.1, 13.2, 13.4-13.7, 14.1, 14.3, 14.4_

  - [x] 3.2 Add the haunted house for the Physics app only
    - Part of the Scene_Strip, shown only when the `house` prop is set. Add no second strip. Lit windows, flat colour, empty element, hidden from assistive technology. Files: `shell.tsx`, `shell.css`.
    - Depends on 3.1.
    - Close: full suite green, typecheck clean.
    - _Requirements: 13.3, 13.4_

  - [x] 3.3 Add the drifting fog layer and turn it off for reduced motion
    - New `@keyframes` in `skeleton/shell.css` only (`theme.css`, `ui.css` and `physics.css` must not gain one). Changed in group 9: task 9.2 edits the fog-drift keyframes in place to match the three-image backdrop; the `@keyframes` of each bat are written in `skeleton/shell.css` in task 9.29; and `theme.css` holds no `@keyframes` after task 9.28 removes the bat drift. Extends the existing static mist, no second mist drawing. The animation is off inside a reduced-motion block. The movement is slow.
    - Depends on 3.2.
    - Close: full suite green, typecheck clean.
    - _Requirements: 7.2, 7.4, 7.5, 7.7, 13.5_

  - [x] 3.4 Move the existing bats above the content
    - Change `skeleton/theme.css`: the `::after` layer gets a positive stacking value so the bats draw above content, with pointer events off, three bats, 60-second drift and fill opacity at most 0.4 kept. Cobwebs, moon and mist stay behind. Reason: the bats rule is the only place the bats live. Changed in group 9: this one-layer version is superseded. Task 9.28 removes the layer from `theme.css` and renders each bat as its own Shell element above the Content, and task 9.29 gives each bat its own looping path over the whole viewport and its own duration between 15 and 30 seconds, replacing the single 60-second drift. The bats keep flat fills and an opacity of at most 0.4. Changed in group 9: text may fall below 4.5 to 1 only while a moving bat passes over it; no palette value or static contrast rule changes.
    - Changed in group 17: the bats no longer draw above the content; task 17.4 puts the bats container behind the Header, the Body and the footer (Requirement 180).
    - Tests that must stay green: theme static test and theme contrast test do not read stacking. If either fails, stop and report the assertion.
    - Close: full suite green, typecheck clean.
    - _Requirements: 15.1-15.5, 40.5_

  - [x]* 3.5 Check scenery rules in CSS text
    - New test over `skeleton/shell.css`: every scenery class sets `pointer-events: none` and a lower stacking value than the Body, and every `@keyframes` name (the fog drift, the lantern flicker and each bat) is switched off inside a reduced-motion block. Changed in group 9: the bats are the one exception to the lower stacking value, because they sit above the Body while they move and below it under reduced motion (Requirement 48); this test checks the Scene_Strip classes for the lower value and the bat classes for pointer events off and the reduced-motion off rule. Changed in group 9: the stacking order of the bats sits on the fixed bats container only (above the Body normally, below the Body inside the reduced-motion block), and no single bat rule sets a `z-index`; task 9.29 holds the container checks.
    - Changed in group 10: this task also depends on 10.50, so it runs after group 10 and checks the final CSS.
    - Depends on 3.3, 4.6, 9.56 (the last group 9 task that changes CSS) and 9.34. Changed in group 9: this was 9.32 before tasks 9.43 to 9.48 were added, and 9.48 before tasks 9.49 to 9.51 were added. Changed in group 9: this was 9.51 before task 9.53 was added. Changed in group 9: this was 9.53 before task 9.55 was added. Changed in group 9: this was 9.55 before task 9.56 was added. Changed in group 9: runs after group 9 so it checks the final CSS.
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
    - New Physics-side stage wrapper in `apps/physics/src/stage/` that composes the existing circuit, labels, battery voltage label and note unchanged. Adds the caption and the status line that names dark, flickering or lit with the cause. New text goes in `physics.*` keys (files: both Physics catalogues). The lights-out mapping and the circuit accessible name stay. Circuit `max-width` of 26rem stays. Changed in group 9: the 26rem circuit width is replaced by a circuit that fills the Stage in task 9.12.
    - Stop and report if the larger stage needs another `max-width`: the Physics label fit test works out the 26rem figure, and the Physics theme CSS test reads it. Changed in group 9: task 9.12 makes this change as an approved appearance-only edit of those two tests.
    - Depends on 4.1.
    - Close: full suite green, typecheck clean.
    - _Requirements: 17.1, 17.2, 17.5-17.9, 21.1, 21.2, 21.4_

  - [x] 4.3 Card details: hint box heading and the answer-timing line
    - Physics app code shows the "Hint N of 3" heading with the helper name, and the line under the hint, from new `physics.*` keys (files: both Physics catalogues). N comes from the engine hint level. The `PractisePanel` DOM order and the existing hint stack stay. Changed in group 9: task 9.14 moves the heading into the hint box through one optional, default-off prop, and task 9.30 places the earlier hints outside the hint box, below it, by CSS `order` only. Any visual reorder comes from `physics.css` alone. The typed answer still reaches the engine unchanged.
    - If the heading or the line cannot be shown without a new `ui.` key or a change to `skeleton/src/ui/practise-parts.tsx` or `practise-panel.tsx`, stop and report which file and why.
    - Tests that must stay green: the Practise panel and screen tests, the hint stack test.
    - Depends on 4.2 and 4.5.
    - Close: full suite green, typecheck clean.
    - _Requirements: 18.2-18.9_

  - [x] 4.4 Mount the Shell in the Physics app
    - Change `apps/physics/src/app.tsx` so the header, stage, card and scene strip (with `house`) slot into the Shell. Change `apps/physics/vite.config.ts` (alias for `skeleton/shell.css`, same route as `skeleton/theme.css`), `apps/physics/src/main.tsx` (import `skeleton/shell.css` after `skeleton/theme.css` and before `physics.css`) and `apps/physics/src/physics.css` (column rules, no `transition`, no second `@keyframes`). Reason: today the screens render as a flat stack. Engine wiring is untouched. The deep link and language switch keep working. The assumptions stay always visible, with no Details_Button. Changed in group 9: task 9.31 keeps the ideal-battery statement on screen and, on Practise only, puts every other assumption text behind one Assumptions_Button.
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
    - Changed in group 9: the card order above no longer holds for items (4). Task 9.43 moves the assumptions list into the Stage under its button, and task 9.44 moves the Results, Charges, Break-even and Edge sections into the full-width below region under both columns. The Card keeps the warnings, the tiles, the price ladder and the checks list.
    - Depends on 5.7, 5.8, 5.9 and 5.10.
    - Close: full suite green, typecheck clean.
    - _Requirements: 24.1, 25.1, 26.1, 26.2, 22.4_

- [x] 6. Trade checker Simulate tab
  - [x] 6.1 Simulate tab frame and existing inputs
    - Change `apps/trade-checker/ui/simulator-panel.tsx` and both Trade catalogues. Further files, each with its reason: `apps/trade-checker/ui/trade-app.tsx` (mounts the Stage block in the Stage slot and passes the tab to the Edge section); `apps/trade-checker/ui/edge-panel.tsx` (the win-rate box is rendered there except on the Simulate tab, so only one box exists); `apps/trade-checker/ui/trade-checker.css` (Stage block layout, no `order`, no `-reverse`); new `apps/trade-checker/ui/win-rate-field.tsx` (the one shared win-rate box), `sim-stage.tsx` (the Stage block) and `money-decimals.ts` (the money decimals constant, which exists in `src` only as a private constant and `src` is not changed). A note that win and loss sizes come from the Check tab. Trades per run, Check length, win rate, "Run again". Win size and Loss size shown in money (`netTargetProfit`, `netStopLoss`), with no R conversion on this tab. Runs shown as plain text, 2000 (`RUN_COUNT`), with no input. Validation, seed rule and compute-once rule unchanged. Controls disabled in learning mode. No change under `apps/trade-checker/src/`. Changed in group 13: the Simulate Stage gains the read-only "Risk per trade" row under Loss size (task 13.2). The Win size and Loss size rows are unchanged, and task 13.1 adds one new file under `apps/trade-checker/src/simulator/`.
    - Tests that must stay green: the simulator UI test and the simulator form-state test. One test edit is allowed, in `tests/trade-checker/ui-simulator.test.tsx`, test "shows both errors when both inputs are invalid, then the result when they are fixed": the two errors and the later null check are now looked for in the Stage block (`.trade-sim-stage`) instead of `.trade-sim-section`, because the two inputs moved to the Stage. The expected count stays 2. No other assertion changes.
    - Depends on 5.10.
    - Close: full suite green, typecheck clean.
    - Changed in group 17: the win-rate box on the Simulate tab is its own box with its own value, not the Edge box moved (tasks 17.8 and 17.9).
    - _Requirements: 28.1-28.6_

  - [x] 6.2 Verdict line and one tombstone per loss
    - Extend `simulator-panel.tsx`. The verdict states the expected streak (`summarise(list).median`) and the trades per run, then one tombstone per loss in that streak, built on the existing Tombstone. At most 20 tombstones are drawn; above 20 a "+N more" text line shows the rest, and the verdict always states the full number. A streak of 0 draws none. While the streak number is hidden in learning mode, no tombstone and no "more" text. The tombstones are `aria-hidden`. Figures come from the engine. No "half the runs" line. New `trade.*` keys.
    - Depends on 6.1.
    - Close: full suite green, typecheck clean.
    - Changed in group 17: the stones are about twice the size, upright and numbered, with a caption (task 17.31, Requirement 193).
    - _Requirements: 29.1, 29.2, 29.5, 29.6_

  - [x] 6.3 Histogram of the longest losing streak per run
    - New `apps/trade-checker/ui/streak-histogram.tsx`, built from the existing streak array (`readonly number[]` from `simulateStreaks`). Inline SVG with `role="img"`, an accessible name, a text summary of the same data, values by position and label. No animation under reduced motion. Test with a fixed list. Title "Longest losing streak per run" from a `trade.*` key.
    - Depends on 6.2.
    - Close: full suite green, typecheck clean.
    - _Requirements: 30.1-30.6_

  - [x] 6.4 Streak tiles, the "1 in 20" line and the histogram in the card
    - In `simulator-panel.tsx` (new `tiles.tsx` reuse allowed): four tiles: Typical streak (`median`), Bad-luck streak (95th percentile, `high`), Loss over a bad-luck streak (`streakLoss(high, netStopLoss)`) and the same as a percent of the account (`streakLossPercent(loss, account)`), each with its explanatory line. The line "At least 1 run in 20 had a losing streak of N or more." with N = `summarise(list).high` (exact, because `high` is the nearest-rank 95th percentile, so at least 5% of runs reach it). Mount the histogram of 6.3 in the Simulate card, from the same list and formatter, with no second simulation. No account-band chart, no deepest-drop tile, no engine change. Test each tile and the line from a fixed list, with the working in a comment. Changed in group 13: the third and fourth tiles ("Loss over a bad-luck streak" and "Same loss as a share of the account") are replaced by "Typical deepest drop" and "Bad-luck drop" (task 13.2), the account chart and the deepest-drop tiles are built (tasks 13.1 to 13.3), and the histogram shares a row with the account chart where the Card is wide (task 13.3). The first two tiles and the "1 in 20" line stay.
    - Depends on 6.3.
    - Close: full suite green, typecheck clean.
    - _Requirements: 29.3-29.7_

  - [x] 6.5 Simulate footer
    - The statement that every trade is assumed independent and the win rate never changes, the caution that real losses can cluster so real streaks can be longer, and "Not investment advice". No forecast claim, no advice wording. New `trade.*` keys.
    - Depends on 6.4.
    - Close: full suite green, typecheck clean.
    - _Requirements: 31.1-31.3_

  - [x] 6.6 Checkpoint - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Polish
  - Group 9 runs after group 6 and before group 7. The execution order is groups 1 to 4, then 5, 6, 9, 7, 8, and the optional checks 1.5 and 3.5 run after group 9. Group 9 is not optional. The group number stays 9.
  - Order inside group 9 (every decision is settled): first the shared shell tasks 9.1 to 9.6 and their checkpoint 9.7; then the bats tasks 9.28 and 9.29; then every Physics task in this order: 9.8, 9.9, 9.10, 9.11, 9.13, 9.14, 9.12, 9.30, 9.31, and the Physics checkpoint 9.15; then every Trade task: 9.17 first (it also touches `apps/physics/src/header/physics-header.tsx`, so it depends on the Physics checkpoint and runs first among the Trade tasks), then 9.16, 9.18, 9.26, 9.19, 9.20, 9.21, 9.22, 9.23, 9.24, 9.25, 9.32 and 9.33. Changed in group 9: then the Check tab layout tasks 9.43, 9.44, 9.45, 9.46, 9.47 and 9.48, in that order, after 9.33, then 9.49, 9.50 and 9.51, in that order, before the checkpoint; then 9.52 (assumptions list height), after 9.51 and before 9.34; then 9.53 (narrow-screen tab bar corner and footer alignment), after 9.52 and before 9.34; then 9.54 (Trade tab bar), after 9.53 and before 9.34; then 9.55 (footer line and Bengali Simulate tab label), after 9.54 and before 9.34; then 9.56 (Trade tab bar width), after 9.55 and before 9.34; and last the group 9 checkpoint 9.34. Tasks that edit the same file sit in different waves.
  - Evidence limit: the running apps cannot be viewed. Layout statements come from the code, the CSS and the three Reference_Images (`design-ref/physics-practise.png`, `trade-check.png`, `trade-simulate.png`, 1440 by 1080, all three viewed). Every look-dependent check is a CSS-text test plus a hand check by the user, not a screenshot. The 360px behaviour is reasoned from the CSS and is not observed.
  - Where the Trade simulate image and the written requirements differ, the requirements win. Group 9 builds no account-over-time chart, no deepest-drop tile, no Runs input and no "half the runs" line, and shows no R figure on the Simulate tab. Changed in group 13: group 13 builds the account chart and the two deepest-drop tiles (tasks 13.2 and 13.3). The Runs input, the "half the runs" line and R figures on the Simulate tab stay out. It does not copy the image subtitle wording "before you place it", because that can read as advice.
  - Rules for group 9:
    - TEST RULE: an appearance-only test may change, and the task names the test, the assertion and the reason. A logic test, a key-coverage test, an accessible-name test or a Protected_File never changes. If one of those fails, the task stops and reports the test and the assertion.
    - CONTRAST EXCEPTION: text may fall below 4.5 to 1 only while a moving bat passes over it. The palette and every static contrast rule are unchanged, and group 9 adds no text-under-a-bat contrast test.
    - No engine, formula or `apps/trade-checker/src` change, and no change under `apps/physics/src/physics`. If a new catalogue key would need a change to a file under `apps/trade-checker/src` (for example a key list), stop and report. Changed in group 13: the "no file under `apps/trade-checker/src`" rule holds for group 9 only. Group 13 adds the new file `apps/trade-checker/src/simulator/accounts.ts` and one export line in `apps/trade-checker/src/simulator/index.ts` (task 13.1, Requirement 150). The rule about a key list in `src` stays for group 13: new keys go in the two catalogues only.
    - No advice wording. No account-over-time chart, no deepest-drop tile, no Runs input. Changed in group 13: tasks 13.2 and 13.3 build the deepest-drop tiles and the account-over-time chart (Requirements 151 and 154). The ban on a Runs input stays.
    - New text goes in `physics.*` or `trade.*` keys only, no `ui.` key. Every new Bengali entry is `{ text, review: "needs-review" }`, written with the editor tool only (UTF-8, no byte-order mark, no regular-expression rewrite). Trade Bengali says আপনি and Physics Bengali says তুমি.
    - Run tests in PowerShell with a single-run command, never watch mode. Do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only. Do not save the text of the request that started this work in any repository file, and name no video or social channel.
    - Hand checks stay with the user (task 8) and are listed in each task that needs one.

  - [x] 9.1 Header on one row
    - Change `skeleton/src/ui/shell.tsx`: add the optional `subtitle` prop, which wraps the `h1` and a subtitle line in one brand cell; with no `subtitle` the header children stay H1, NAV, DIV. Change `skeleton/shell.css`: at 1440px the brand cell, nav and toggles fit one row (brand does not grow, nav takes the free space and centres, toggles keep `margin-inline-start: auto`), with the existing wrap rules below that width. No `order`, no `-reverse`. Reason: the Reference_Images show one header row. No banned substring in `shell.tsx`.
    - Tests that must stay green: the Shell test (`ui-shell.test.tsx`), `ui-shell-css.test.ts`, `shell-svg.test.tsx`, `ui-entry.test.ts`, `ui-keys.test.ts`, the shared UI source scan.
    - Appearance-only tests that may change: none.
    - Depends on 6.6.
    - Close: full suite green, typecheck clean.
    - _Requirements: 43.1, 43.6, 49.2_

  - [x] 9.2 Header moon cell
    - Change `skeleton/src/ui/shell.tsx`: add the optional `moon` prop, an empty `aria-hidden` element `hh-shell__moon` in its own cell between the brand cell and the nav. Change `skeleton/shell.css`: a grey crescent data image tilted about 20 degrees to the left, as its own flex item so it never sits under a control; cut both position lists of the fog-drift keyframes to three entries in the same edit. Change `skeleton/theme.css`: remove the first image of the `.hh-root::before` rule and trim its `background-repeat`, `background-position` and `background-size` lists to the three remaining images (cobwebs and mist stay). Change `apps/physics/src/app.tsx` and `apps/trade-checker/ui/trade-app.tsx`: pass `moon`. Reason: the Header_Moon becomes the only moon.
    - New test file for the moon grey: contrast of at least 3 to 1 against `#1a1423`, with the working in a comment.
    - Tests that must stay green: the cobweb, mist and bat figures of `theme-contrast.test.ts`, `shell-svg.test.tsx` (the new image parses as XML), the Shell test, the shared UI CSS test, the Physics theme CSS test.
    - Appearance-only tests that may change, each named in the task text before it changes: `tests/theme-contrast.test.ts`, the four-image assertion on the `::before` rule (it becomes three) and the moon figures, because the moon moved out of `theme.css`; `tests/theme-static.test.tsx`, an image-count assertion only if one exists, same reason (if none exists, leave it untouched). The bat tests change in task 9.28, not here.
    - Hand check for the user: at 360px, 768px and a laptop width, in English and Bengali, the moon covers no control.
    - Depends on 9.1.
    - Close: full suite green, typecheck clean.
    - _Requirements: 44.1-44.7, 9.2, 14.2, 69.4_

  - [x] 9.3 Full-height background and bottom-pinned Scene_Strip
    - Change `skeleton/src/ui/shell.tsx` and `skeleton/shell.css`: the Shell is a flex column with `min-height: 100vh` then `100dvh`; the Scene_Strip is its last in-flow child with `margin-top: auto`, `flex: none`, full-width breakout, height about 290px; delete the fixed `padding-bottom: 18.5rem` of `.hh-shell`; keep a block-end margin of at least 1rem on the last content; a `@media` block with a shorter image list below about 40rem so nothing is cut off at 360px. Change `skeleton/theme.css`: add `overflow-x: clip` to the `html, body` rule. Reason: no empty band under the strip and no scenery over the last content.
    - New CSS-text tests with hand-worked comments: the `html, body` rule paints the background colour; the Scene_Strip sets `pointer-events: none` and a lower `z-index` than the Body; no 18.5rem bottom padding remains on `.hh-shell`.
    - Tests that must stay green: `ui-shell.test.tsx` (the `.hh-scene` element, `aria-hidden`, the `house` modifier), `ui-shell-css.test.ts`, `shell-svg.test.tsx`, the theme static and contrast tests.
    - Appearance-only tests that may change: none.
    - Hand check for the user: short page in a tall window, and tall page in a small window, at 360px, 768px and a laptop width, no empty band, nothing cut off, no scenery over text. Whether the background outside the 48rem column fills the window is not verified in this pass.
    - Depends on 9.2.
    - Close: full suite green, typecheck clean.
    - _Requirements: 45.1-45.4, 46.1-46.4, 46.9, 46.10, 14.4, 69.8_

  - [x] 9.4 Richer scenery, including the Physics house
    - Change `skeleton/shell.css` only: dead trees on both sides, tilted gravestones with RIP drawn as shapes (no `<text>` element), iron fence, several glowing pumpkins, the drifting fog, and the haunted house with lit windows for Physics only. Soft glows and fuller colour are allowed for the Scene_Strip images. Keep the image names that `shell-svg.test.tsx` looks for. Parts stay whole or fade out softly at both edges from 360px to 1400px. If RIP cannot be drawn as readable shapes, stop and report under Requirement 2 criterion 1; do not add a `<text>` element.
    - Tests that must stay green: `shell-svg.test.tsx`, `ui-shell-css.test.ts`, the Shell test, the reduced-motion checks.
    - Appearance-only tests that may change: none.
    - Hand check for the user: no scenery covers any text or control, in English and Bengali.
    - Depends on 9.3.
    - Close: full suite green, typecheck clean.
    - _Requirements: 46.5-46.9, 47.1, 47.3, 47.6, 13.3_

  - [x] 9.5 Footer region in the Shell
    - Change `skeleton/src/ui/shell.tsx`: add the optional `footer` prop, rendered as a `div` (class `hh-shell__footer`) between the Body and the Scene_Strip, not as a `footer` element, because the apps pass their own `footer` elements. Change `skeleton/shell.css`: full-width row, start and end content on one line where the window is wide enough. `Shell` is already exported, so the runtime export list does not change. Reason: the Trade Reference_Images show one footer line under both columns.
    - New Shell test cases: the slot renders between the Body and the strip; with no `footer` no element renders.
    - Tests that must stay green: `ui-shell.test.tsx` (default props), `ui-entry.test.ts`, `ui-keys.test.ts`, `ui-shell-css.test.ts`.
    - Appearance-only tests that may change: none.
    - Depends on 9.4.
    - Close: full suite green, typecheck clean.
    - _Requirements: 57.4_

  - [x] 9.6 Narrow-window and Bengali wrapping
    - Change `skeleton/shell.css`, `apps/trade-checker/ui/trade-checker.css` and `apps/physics/src/physics.css`: header controls (`.hh-shell__header`, `.hh-shell__nav`, `.hh-shell__toggles`, `.trade-tabs`, `.trade-tab`, `.trade-market-group`, `.trade-market-button`, `.hh-physics-steps`, `.hh-physics-steps__item`) wrap, set no fixed `width` or `height`, never use `overflow: hidden`, and use `white-space: normal` with `overflow-wrap: anywhere`; the 44px minimum stays. No `order`, no `-reverse`, no `transition` in `physics.css`.
    - New CSS-text test over the three files for each class above: wrapping allowed, no fixed width, no clipping, with a hand-worked comment.
    - Tests that must stay green: `ui-tabs.test.tsx` (min-height), `ui-market-toggle.test.tsx` CSS checks, the Trade UI stylesheet test, the Physics theme CSS test (one `@keyframes`, no `transition`, 26rem), `ui-shell-css.test.ts`. Changed in group 10: task 10.11 changes the weight check of `ui-market-toggle.test.tsx` from bold to 600; the other checks stay.
    - Appearance-only tests that may change: none.
    - Hand check for the user: at 360px, in English and Bengali, no label is cut and no sideways scroll. This cannot be verified without running the app.
    - Depends on 9.5.
    - Close: full suite green, typecheck clean.
    - _Requirements: 49.1-49.4, 6.1-6.4_

  - [x] 9.35 Fix the hidden pumpkin and the invisible spider
    - Change `skeleton/shell.css`: move the five pumpkin layers off `.hh-scene` onto a new `.hh-scene::after` with `position: absolute`, `inset: 0` and `pointer-events: none`, with the matching two-pumpkin rule in the narrow media block. From 360px to 1400px every pumpkin stays whole and none overlaps a house window or the door.
    - Change `skeleton/shell.css`: `.hh-physics-spider` gets a light flat-colour body and legs with a thin flat outline on the body, so the whole spider shows on the dark circuit panel. Size, `pointer-events` and `z-index` stay, and it covers no text or circuit label.
    - Tests that must stay green: `shell-svg.test.tsx`, `ui-shell-css.test.ts`.
    - Appearance-only tests that may change: none.
    - Hand check for the user: two whole pumpkins at 360px, and the whole spider is visible.
    - Close: full suite green, typecheck clean.
    - _Requirements: 17.4, 46.5-46.9_

  - [x] 9.7 Checkpoint - Ensure all tests pass, ask the user if questions arise.
    - Depends on 9.6.

  - [x] 9.28 Bats layering
    - Settled: the bats fly around the whole screen, above the Content, and each bat is its own decorative Shell element. This task moves the bats out of `theme.css` and into the Shell, with the stacking and the static look. The paths and durations come in task 9.29.
    - Change `skeleton/src/ui/shell.tsx`: render a bats container after the Scene_Strip (a decorative `div`, `aria-hidden="true"`, no text, no interactive content) that holds four empty bat elements, each with its own class. The container is out of flow, so the bottom-pinned strip stays the last in-flow child, and it is not inside the Scene_Strip. No banned substring in the file, comments included. Change `skeleton/shell.css`: the bats container rule (`position: fixed` over the viewport, `pointer-events: none`, a positive `z-index` above the Header, the Body and the Scene_Strip) and the bat rules (a flat-fill SVG data image on each element, fill opacity at most 0.4, width at most 4rem, `pointer-events: none`). Because the fixed container makes its own stacking context, the stacking order is set on the container only and no single bat rule sets a `z-index`. In the reduced-motion block the container's `z-index` drops below the Body. Changed in group 9: this replaces the earlier per-bat stacking order, which could not put one bat below the Body. Change `skeleton/theme.css`: remove the `.hh-root::after` bat rule, its three-bat image list, its drift `@keyframes` and its entry in the reduced-motion block (remove the block itself only if nothing else in it remains). Reason: the bat layer lives in the Shell now, and no parallel copy stays in `theme.css`. After this task `theme.css` keeps no bat image, no bat keyframes and no bat reduced-motion entry.
    - Tests that must stay green: `shell-svg.test.tsx` (each bat image parses as XML), `ui-shell-css.test.ts`, `ui-shell.test.tsx` (if it pins the child count of the Shell root, stop and report under Requirement 2 criterion 1; this was not checked), the cobweb and mist figures of `theme-contrast.test.ts`, the shared UI source scan.
    - New Shell test cases: the bats container is `aria-hidden`, holds no text, has at least three bat elements and is not inside the Scene_Strip.
    - Appearance-only tests that change, each named in the task text with its assertion and reason: `tests/theme-static.test.tsx`, the case "has exactly one @keyframes rule" (the count in `theme.css` becomes zero, because the bat `@keyframes` left it); `tests/theme-static.test.tsx`, the case "has a prefers-reduced-motion block", only if no such block remains in `theme.css` (the block that stops the bats moved to `shell.css`); `tests/theme-contrast.test.ts`, the suite "bat images contrast" with its cases "finds the .hh-root::after rule and its images", "uses no gradient, opacity= or style= in any image", "reads at least one paint from every image", "keeps every opacity at most 0.4 and both text colours at 4.5 to 1 or more", "keeps every bat at least 1.5 to 1 against the page" and "gives the worked bat figures" (they look up the `.hh-root::after` rule, which left `theme.css`, so they read the bat rules in `shell.css`; the assertions and the worked figures stay while the opacity stays 0.4). These theme-contrast and theme-static assertions change only because the bat rule leaves `theme.css`, not because of a new contrast test. The moon image count and moon figures of `theme-contrast.test.ts` changed in task 9.2.
    - Depends on 9.7.
    - Close: full suite green, typecheck clean.
    - Changed in group 17: the container `z-index` above the Body is replaced by a value below it, and the reduced-motion drop is no longer needed (task 17.4, Requirement 180).
    - _Requirements: 48.1, 48.3, 48.4, 48.6, 48.10, 48.11, 15.1-15.5, 40.5, 47.4, 69.4_

  - [x] 9.29 Separately moving bats
    - Settled: each bat has its own looping path that covers the width and the height of the viewport and its own duration between 15 and 30 seconds, replacing the single 60-second drift of three bats in one box. This task is not limited to `theme.css`; it works in the Shell files.
    - Change `skeleton/shell.css`: one `@keyframes` for each bat, from just outside one side of the viewport to just outside the other through at least three waypoints at different heights in `vw` and `vh` units, looping with no end. Every keyframe step moves the bat: no pause and no two consecutive steps at equal positions. The four durations are 16, 19, 23 and 28 seconds (all different, all between 15 and 30), with different delays. Each `@keyframes` name is switched off in the `prefers-reduced-motion` block (`animation: none`, a fixed resting position), and the same block lowers the bats container's `z-index` below the Body, so the bats do not move and sit behind the Content under Reduced_Motion. No single bat rule sets a `z-index`, because the fixed container makes its own stacking context. The bats keep flat fills, an opacity of at most 0.4, a width of at most 4rem, `pointer-events: none`, `aria-hidden` and no text. `theme.css` holds no bat rule, no bat image list, no `@keyframes` and no bat reduced-motion entry after task 9.28.
    - Changed in group 9: no new contrast test for text under a bat. The two limits cannot both hold: with bat `#8a63c7` blended over the text and over `#1a1423`, orange text `#ff9a3c` keeps 4.5 to 1 only at a bat opacity of at most 0.3178, the 1.5 to 1 visibility rule needs at least 0.3319, and at 0.4 the text under a bat is 3.74 to 1. The bats stay above the Content at an opacity of at most 0.4, text may fall below 4.5 to 1 only while a moving bat passes over it, no palette value changes, and the opacity is never lowered. The existing case "keeps every bat at least 1.5 to 1 against the page" and the worked bat figures stay.
    - New CSS-text test over `shell.css`: at least three bat rules, each with its own `@keyframes`, durations all different and between 15 and 30 seconds, `pointer-events: none`, opacity at most 0.4, width at most 4rem, and keyframes that move the bat at every step (no pause, no equal consecutive positions). It also checks the bats container: a positive `z-index` above the Body; a lower `z-index` below the Body inside the reduced-motion block; no single bat rule sets a `z-index`; and every bat `@keyframes` name is switched off in a reduced-motion block (Requirement 7.8).
    - Tests that must stay green: the tests that task 9.28 changed (now passing against `shell.css`), `shell-svg.test.tsx`, `ui-shell-css.test.ts`, the Shell test.
    - Appearance-only tests that change: none beyond task 9.28. Changed in group 9: the opacity stays 0.4, so the worked bat figures stay as they are.
    - Hand check for the user: the bats cross the window without blocking a click, and under reduced motion they stand still behind the panels. The path coverage of the viewport is reasoned from the keyframes and is not observed.
    - Depends on 9.28.
    - Close: full suite green, typecheck clean.
    - Changed in group 17: the container-above-Body and reduced-motion-below-Body checks of this task change to "below the Body in both modes" (task 17.4); paths and durations stay.
    - _Requirements: 7.1, 7.7, 7.8, 15.1-15.5, 47.2, 47.4-47.6, 48.2, 48.5, 48.6, 48.9, 48.11-48.13_

  - [x] 9.36 Flapping bat wings
    - Change `skeleton/shell.css` only: each bat's wings beat up and down while it flies, and its body keeps the same size. One flap takes 0.3 to 0.6 seconds. The flight paths, durations and delays stay.
    - Keep flat fills, opacity at most 0.4, width at most 4rem, `pointer-events: none` and no single bat `z-index`. Add no second set of bats.
    - Under reduced motion the wings and the flight both stop, and every new `@keyframes` name is switched off there.
    - No bat sits still on screen before its delay ends. Check this and fix it if it does.
    - Add cases to `tests/shell-bats-css.test.ts` for the flap and its reduced-motion off rule.
    - Tests that must stay green: `shell-bats-css.test.ts`, `theme-contrast.test.ts`, `theme-static.test.tsx`, `ui-shell.test.tsx`, `ui-shell-css.test.ts`, `shell-svg.test.tsx`.
    - Appearance-only tests that may change: none.
    - Hand check for the user: wings flap, no bat waits in a corner, and under reduced motion the bats are still.
    - Depends on 9.29.
    - Close: full suite green, typecheck clean.
    - _Requirements: 48.4-48.6, 48.9, 48.11, 48.12_

  - [x] 9.8 Physics header: one app name, subtitle line, steps only
    - Change `apps/physics/src/header/physics-header.tsx`: add the optional prop `only` (value "steps" renders the progress strip alone), off by default, and export a subtitle builder that uses the existing `physics.header.*` keys; the default render stays the same, so the name is shown once only because `app.tsx` passes the prop. Change `apps/physics/src/app.tsx`: pass `subtitle`, and put only the steps in the nav slot, so the app name shows once, as the Shell `h1`. Reason: the Physics Reference_Image shows the name once with the lesson line under it, and the counter moves to the Card (task 9.9). Keep the progress-strip done mark exactly as it is (see task 9.17).
    - New test: the Physics app renders one element with the app name.
    - Tests that must stay green: `tests/physics/header.test.tsx` (default render, unchanged), the Physics language tests, `ui-shell.test.tsx`. If `header.test.tsx` fails, stop and report the test and the assertion.
    - Appearance-only tests that may change: none.
    - Depends on 9.29.
    - Close: full suite green, typecheck clean.
    - _Requirements: 43.2-43.4, 43.7, 43.8, 16.1, 16.2_

  - [x] 9.9 Problem counter in the Physics Card
    - New `apps/physics/src/stage/problem-counter.tsx`: renders "Problem X of Y" from the existing `problemCounter` of `header-model.ts` and the existing keys, and nothing while `problemId` is null. Change `apps/physics/src/app.tsx` to mount it in the Card. No `PractisePanel` change.
    - New test: `problemId` null shows nothing; the second of three problems shows "Problem 2 of 3" (working in a comment).
    - Tests that must stay green: the header model tests, `tests/physics/header.test.tsx`, the Practise panel tests.
    - Appearance-only tests that may change: none.
    - Depends on 9.8.
    - Close: full suite green, typecheck clean.
    - _Requirements: 53.1, 18.1, 43.4_

  - [x] 9.10 Physics Card layout like the Practise image
    - Change `apps/physics/src/physics.css` only: the Card reads top to bottom as the Practise image shows: "Problem X of Y · Step A of B" at the top left, the candles at the right with the "N tries left" text, the question in large type, one row with Your answer, Unit and Check answer, the misconception box, the hint box, then the timing line. The visual order comes from CSS (`.hh-practise` as `display: contents`, `order` inside `.hh-feedback`); the `PractisePanel` DOM order is unchanged. The "Practise" `h2` stays in the document and is clipped by a CSS rule. No `transition`, no new `@keyframes`. If the order cannot be reached without a `PractisePanel` change, stop and report under Requirement 53 criterion 6.
    - Tests that must stay green: the Practise panel and screen tests, the hint stack test, the empty-box test of task 4.10, `visual-theme.test.tsx`, the Physics theme CSS test.
    - Appearance-only tests that may change: none.
    - Hand check for the user: where the givens list sits, and that `display: contents` leaves the Card region usable with a screen reader.
    - Depends on 9.9.
    - Close: full suite green, typecheck clean.
    - _Requirements: 53.2-53.5, 53.7, 18.8_

  - [x] 9.37 Givens above the question in the Physics Card
    - Change `apps/physics/src/physics.css` only: by CSS `order`, the givens heading and list move from the bottom of the Card to directly under the top row and above the question, because a student needs these values to solve the step. This replaces the design line that places the givens below the timing line. The assumptions stay where they are. `PractisePanel` and its DOM order are unchanged. If CSS alone cannot order the givens apart from the assumptions, stop and report.
    - Tests that must stay green: the Practise panel and screen tests, `visual-theme.test.tsx`, the Physics theme CSS test.
    - Appearance-only tests that may change: none.
    - Hand check for the user: at 360px and a laptop width, in English and Bengali, the givens show between the top row and the question.
    - Depends on 9.10.
    - Close: full suite green, typecheck clean.
    - _Requirements: 53.3-53.5_

  - [x] 9.38 Physics Card panel, spacing and top row
    - Change `apps/physics/src/physics.css` only: `.hh-physics-practise` gets the panel look that was lost when `.hh-practise` became `display: contents` (panel background from the existing `--hh-*` variables, border, rounded corners, padding), as in the Practise image, so no Card text sits straight on the page background. Add a clear gap between the top row, the givens, the question, the answer row, the feedback, the timing line and the assumptions.
    - Top row: the problem counter, the step position and the tries text are never split inside themselves. Where the row is too narrow, whole items wrap to a new line, from 360px to 1400px, in English and Bengali.
    - Tests that must stay green: the Practise panel and screen tests, the empty-box test, `visual-theme.test.tsx`, the Physics theme CSS test.
    - Appearance-only tests that may change: none.
    - Hand check for the user: at 360px and 1440px the Card has a panel and the top row reads cleanly.
    - Depends on 9.37.
    - Close: full suite green, typecheck clean.
    - _Requirements: 53.1-53.5, 49.2_

  - [x] 9.39 Header fit and Card overflow
    - Header at 360px, change `skeleton/shell.css`: the title and the subtitle wrap and nothing is cut off, in English and Bengali.
    - Header at 1440px: the brand cell, moon, step buttons and language toggle sit on one row. The brand cell may shrink and its title may wrap to two lines.
    - Card from 360px to 1400px, change `apps/physics/src/physics.css`: no box inside the Card (hint box, feedback, worked step, assumptions) reaches past the panel's inner padding, and no text is cut off.
    - Card top row: the problem counter then the step position sit together on the left, and the candles with the tries text sit together on the right. When the row is too narrow, the second group wraps as a whole under the first. If CSS alone cannot do this, stop and report.
    - Add CSS-text cases for the title wrapping and for the Card box widths.
    - Tests that must stay green: `ui-shell.test.tsx`, `ui-shell-css.test.ts`, the Physics theme CSS test, the Practise panel tests, `visual-theme.test.tsx`.
    - Appearance-only tests that may change: none.
    - Hand check for the user: the four points above at 360px and 1440px in both languages.
    - Depends on 9.38.
    - Close: full suite green, typecheck clean.
    - _Requirements: 43.1, 43.6, 49.1-49.4, 53.1, 53.2_

  - [x] 9.11 Balanced Predict and Observe layout
    - Change `apps/physics/src/explore/predict-slot.tsx` and `observe-slot.tsx`: add the optional prop `showCircuit`, default true. New `apps/physics/src/stage/explore-circuit.tsx`: draws the same circuit in the Stage during Predict and Observe from the same app state. Change `apps/physics/src/app.tsx` and `apps/physics/src/physics.css`: the explore wrapper moves into the Card, the circuit sits in the Stage, and the practise wrapper renders only in the practise phase so no empty wrapper takes a column. No reference image exists for these screens, so the layout is extended from the Practise image.
    - Tests that must stay green: the explore slot tests (default prop), the one-screen check of `visual-theme.test.tsx`, the prediction and observation tests. If a test pins `.hh-physics-practise` in another phase, stop and report.
    - Appearance-only tests that may change: none.
    - Hand check for the user: both columns are filled and differ in height by no more than one explore control group at a laptop width.
    - Depends on 9.10.
    - Close: full suite green, typecheck clean.
    - Also change `skeleton/shell.css`: at 1440px the four step buttons stay on one line in English and Bengali. The nav does not wrap there, and the brand cell shrinks instead.
    - _Requirements: 50.1-50.4_

  - [x] 9.13 Larger lantern
    - Change `apps/physics/src/physics.css`: a size rule scoped to the current hint only (`.hh-physics-practise .hh-feedback__hint .hh-ghost`, about 3rem) so the lantern sits at the start of the hint box; the small lanterns of the earlier hints (inside `.hh-feedback__earlier`) keep their size. `theme.css` keeps its 1.25rem box, so the Trade learning mode is unchanged. Class names, `boundGhostLevel` and the three levels stay.
    - Tests that must stay green: the ghost test, the hint stack test, the theme bounds test, the ghost image test.
    - Appearance-only tests that may change: none.
    - Depends on 9.11.
    - Close: full suite green, typecheck clean.
    - _Requirements: 52.1-52.3, 19.7_

  - [x] 9.14 Hint heading and timing line inside the hint box
    - Change `skeleton/src/ui/practise-panel.tsx` and `practise-parts.tsx` (one optional prop, default off, that renders a `span` heading node inside the existing `p.hh-feedback__hint`; no banned substring in the prop name or in any comment); `apps/physics/src/stage/hint-note.tsx` (one function builds the heading text "Hint N of 3" from the existing `physics.hint.*` keys and the engine hint level, and the optional prop `part`, default both, lets the app render the timing line alone); `apps/physics/src/app.tsx`; `apps/physics/src/physics.css` (the hint paragraph is a two-column grid: lantern, then heading over hint text; the old label and level spans are not shown in Physics). Reason: the Practise image shows the heading inside the hint box. No new key unless the existing keys cannot build the heading. The place of the earlier hints is task 9.30.
    - Tests that must stay green: `tests/physics/hint-note.test.tsx` (default part), the hint stack test, the ghost test, `ui-learn-hiding.test.tsx` (Trade learning mode shows its stack as today), the Practise panel tests.
    - Appearance-only tests that may change: none.
    - Depends on 9.13.
    - Close: full suite green, typecheck clean.
    - _Requirements: 54.1-54.6, 18.6_

  - [x] 9.12 Larger circuit that fills the Stage, label band kept
    - Settled: the larger circuit is approved, and the Physics label fit test and the 26rem and label-size assertions of the Physics theme CSS test may change as appearance-only tests, as long as they still prove 16px to 24px circuit labels at every width from 360px to 1400px.
    - Change `apps/physics/src/physics.css`: `.hh-circuit` loses `max-width: 26rem` and fills the Stage; `.hh-shell__stage` becomes a size container; `@container` blocks step the label font size so labels stay 16px to 24px from 360px to 1400px (the worked set: base 18 for a drawn width of 288 to 420, middle 12.5 above 420 to 600, large 9 above 600 to 800, with the working in a comment).
    - Appearance-only tests that change, each named in the task text with its reason (the 26rem circuit cap goes): `tests/physics/label-fit.test.ts` (its layout model assumes the 26rem width; the new model uses the three width-dependent label sizes and the new column layout, checks the two ends and every width where the label size or the column layout changes, and carries the new hand-worked figures); `tests/physics/theme-css.test.ts`, the 26rem and single-label-size assertions only (they require the container-query label sizes instead). The palette, `@keyframes` and `transition` assertions of the theme CSS test stay unchanged. Both changed tests still assert circuit labels of at least 16px and at most 24px at every width from 360px to 1400px.
    - Tests that must stay green: the circuit accessible-name test, the `role="img"` check of every Physics `<svg>`, the lights-out tests.
    - Hand check for the user: no part of the circuit is clipped, and labels stay readable at 360px, 768px and a laptop width. Browsers without container queries keep the base size.
    - Depends on 9.14.
    - Close: full suite green, typecheck clean.
    - _Requirements: 51.1-51.6, 17.8, 17.9, 69.4_

  - [x] 9.30 Place of the earlier hints
    - Settled: the earlier hints sit outside the hint box, below it and above the timing line, reached by CSS `order` only, with no wrapper element, no "Show earlier hints" button and no change to `PractisePanel` for this.
    - Change `apps/physics/src/physics.css` only: in the flex column `.hh-feedback`, `order` puts the misconception first, the current hint (the hint box, with the large lantern and the heading) second and the earlier-hints block third; the timing line, rendered after the panel, follows. The large lantern rule of task 9.13 applies to the current hint only, so the earlier hints keep their small lanterns and plain text. The DOM order stays earlier hints, then the current hint. Every earlier hint stays in the document and reachable. The Trade learning mode shows its stack as today.
    - Tests that must stay green, none edited: the hint stack test, the ghost test, `ui-learn-hiding.test.tsx`, the Practise panel tests, `tests/physics/hint-note.test.tsx`, the Physics theme CSS test.
    - Appearance-only tests that may change: none.
    - Depends on 9.12 and 9.14.
    - Close: full suite green, typecheck clean.
    - _Requirements: 55.1-55.5, 18.6_

  - [x] 9.40 Bigger lantern and a hint box around the current hint only
    - Change `apps/physics/src/physics.css` only: the rule `.hh-physics-practise .hh-feedback__hint .hh-ghost` goes from 3rem to 4.5rem and keeps that exact selector. The lanterns of the earlier hints keep their size.
    - In Physics, the box border, background and padding move from the whole `.hh-feedback` region to the current hint `.hh-feedback__hint`, so the earlier hints sit outside and below that box as plain text. The misconception and any other feedback message each keep a box of their own. An empty feedback region shows no border, background or padding.
    - Add CSS-text cases for the lantern size and for where the box sits.
    - Tests that must stay green: `header-card-fit-css.test.ts`, the hint stack test, the ghost test, the empty-box test, the Practise panel tests, the Physics theme CSS test.
    - Appearance-only tests that may change: none.
    - Hand check for the user: after two wrong answers, only the newest hint is boxed, with a clearly larger lantern.
    - Depends on 9.30.
    - Close: full suite green, typecheck clean.
    - _Requirements: 52.1-52.3, 55.1-55.5_

  - [x] 9.41 Lantern artwork and hint box to match the Physics reference image
    - Look at `design-ref/physics-practise.png` first and match its hint box.
    - Change the three `.hh-ghost--1` to `.hh-ghost--3` images in `skeleton/theme.css`: a thin hanger stem on top, a muted purple cap and base, a rounded glass case with a thin outline, a soft round glow behind it, and a teardrop green flame with a paler inner core. Two small dark eyes sit side by side inside the flame. Remove the white dots and the orange handle and bars.
    - Keep flat colours, no gradient, no text, the class names, `hint-ghost.tsx`, `boundGhostLevel`, and `fill-opacity` rising 0.33, 0.66 and 1 across the three levels. The eyes stay visible at all three levels.
    - In `apps/physics/src/physics.css`, style only the current hint box: a dashed teal border, a faint teal background, a small uppercase teal heading, and upright (not italic) hint text. Keep text contrast at least 4.5 to 1.
    - Add a test that in each of the three images both eyes lie inside the flame.
    - Tests that must stay green: the ghost tests (including the ghost image test), the theme static and contrast tests, the theme bounds test, the hint stack test, `header-card-fit-css.test.ts`, `hint-box-css.test.ts`, the Physics theme CSS test.
    - Appearance-only tests that may change: none.
    - Hand check for the user: the lantern and hint box look like the reference image.
    - Depends on 9.40.
    - Close: full suite green, typecheck clean.
    - _Requirements: 19.1-19.5, 19.7, 52.1-52.3, 54.6_

  - [x] 9.31 Assumptions behind one button in the Physics app (Practise only)
    - Settled: on Predict and Observe both assumption notes (ideal battery and constant resistance) stay visible as today, with no button, because the shared phase screen renders every Phase_Content key as its own paragraph before the slot and a slot cannot fold one. The explore slots, the phase screen and every explore test do not change. On Practise, the ideal-battery statement stays visible. Every other assumption text of the current problem sits behind one Assumptions_Button, in the document and one press away. The energy problem has no ideal-battery statement, so all its assumption texts sit behind the button, and no bare "Assumptions" heading shows while the block is closed. No code stamps an id on shared markup from a layout effect.
    - New `apps/physics/src/stage/assumptions-button.tsx`, built on `Button`, closed on load, `aria-expanded` and `aria-controls`. Change `apps/physics/src/app.tsx`: the open state is `useState` in `PhysicsApp`, not stored; `PhysicsApp` makes one id with React's `useId` and passes it to the button and to the panel prop; the button is mounted at the top right of the Stage on Practise only. Both Physics catalogues: new `physics.*` key for the button label (Needs_Review_Entry in Bengali, তুমি). The hiding is the `hidden` attribute on the block, so `physics.css` adds no hiding selector (it adds only the placement of the button) and the two note selectors pinned by `tests/physics/theme-css.test.ts` are not touched. The Stage holds no assumption text (caption and status line only), so nothing there is folded.
    - Givens: the 9.37 CSS finds the givens as the second `h3.hh-subheading` and the second `ul` directly under `.hh-practise`, so with the fold on the top level keeps exactly one assumptions `h3` and one `ul` before the givens, in every problem. New test `tests/physics/assumptions-fold.test.tsx` checks, for all five problems and both states, that the givens are those second elements and come before the question, and checks the fold itself.
    - Existing shared files that change, with the reason (Requirement 2 criterion 2): `skeleton/src/ui/practise-panel.tsx` (and `skeleton/src/ui/practise-parts.tsx` only if the render needs it) gain one optional prop, default off, an object with the open state, the key of the one assumption that stays on screen and the id of the folded block. Reason: the panel renders the assumption texts, so the fold has to happen there. With the prop absent the markup is identical to today, so the Trade learning mode and `tests/physics/content-assumptions.test.tsx` are unchanged. With the prop present, the kept assumption renders in its normal place and the other assumption texts render inside one block that carries the id and the `hidden` attribute while closed (a nested list item when a text is kept; the list itself, with its heading hidden too, when none is kept). The prop name, its type names and every comment avoid the substrings that the scan of `skeleton/src/ui` bans (`bulb`, `light`, `dim`, `sound`, `audio`, `voltage`, `resistance`, `lamp`, `flicker`, `glow`, `color`, `colour`, `volume`, `ohm`).
    - Tests that must stay green: `tests/physics/content-assumptions.test.tsx` unchanged (panel prop absent), the note-selector blocks of `tests/physics/theme-css.test.ts`, the Physics source scan (no `document` use), the shared UI source scan, the Trade learning mode tests, the explore slot tests, `tests/physics/visual-theme.test.tsx` (unchanged), `tests/header-card-fit-css.test.ts`.
    - Appearance-only tests that change: none.
    - Hand check for the user: on Practise, one press of the button shows every other assumption text, at the contrast of Requirement 5. On Predict and Observe both notes show and there is no button.
    - Depends on 9.30 (same `practise-parts.tsx`, `app.tsx` and `physics.css` sequence).
    - Close: full suite green, typecheck clean.
    - _Requirements: 56.1-56.12, 11.1, 21.1-21.4, 69.4_

  - [x] 9.42 Assumptions list shows correctly open and closed
    - Seen in the browser on Practise at 360px: the folded assumption sits in a nested list under an empty bullet, and after two presses of the button the folded text was still visible.
    - Find the cause and fix it, and say what you found. Check whether any CSS rule overrides the `hidden` attribute.
    - Closed: only the ideal-battery text shows, with no empty bullet and no empty space. Open: every assumption shows with one bullet each, all at the same indent. The energy problem shows no heading and no box while closed.
    - Change only `skeleton/src/ui/practise-panel.tsx` (the prop-present path) and `apps/physics/src/physics.css`. With the prop absent the markup stays identical. Keep the 9.37 givens selectors working, and add no banned substring in shared UI.
    - Update `tests/physics/assumptions-fold.test.tsx` if the markup changes, and add a case that fails if any rule can show a hidden block.
    - Tests that must stay green: `content-assumptions.test.tsx`, the Physics theme CSS test, `ui-learn-hiding.test.tsx`, the shared UI source scan.
    - Appearance-only tests that may change: none.
    - Hand check for the user: closed shows one bullet, open shows two bullets at the same indent.
    - Depends on 9.31.
    - Close: full suite green, typecheck clean.
    - _Requirements: 56.1-56.8_

  - [x] 9.15 Checkpoint - Ensure all tests pass, ask the user if questions arise.
    - This is the Physics checkpoint: every Physics task is finished before any Trade task starts.
    - Depends on 9.31.

  - [x] 9.17 Decorative glyphs hidden from assistive technology (Trade and Physics)
    - This task touches a Physics file as well as the Trade files, so it is not split: it depends on the Physics checkpoint 9.15 and runs first among the Trade tasks.
    - Trade: change `apps/trade-checker/ui/warnings-panel.tsx` (an empty `aria-hidden` mark span for the dagger, and an empty `aria-hidden` shape span before each warning name), `details-button.tsx` (an empty `aria-hidden` arrow span), `market-toggle.tsx` (the "✓ " moves into `<span aria-hidden="true">`), and `trade-checker.css` (the glyphs are drawn by those spans; the old `.trade-tombstone::before` narrows to the Simulate stones). The visible `textContent` of the market button stays "✓ India ₹". The state mark or text stays, so no state shows by colour alone.
    - Physics: the progress strip in `apps/physics/src/header/physics-header.tsx` puts the literal check mark in a `span` with `role="img"` and an `aria-label` that holds the text of `physics.header.step-done`. Keep that markup (task 9.8 keeps it too) so that each finished step is announced once as "done", never as the glyph name, in English and in Bengali, and change the file only if the new test below fails. The text of each step name, the `aria-current="step"` mark and the key `physics.header.step-done` stay unchanged, and no new key is added. `skeleton/src/ui/icon.tsx` already draws each glyph in an `aria-hidden` span, so it is not changed, and no glyph without an `aria-hidden` wrapper or a neighbouring text is added to `skeleton/src/ui`.
    - New tests: the accessible name of the selected market button holds no check mark character; the Physics progress strip with at least one finished step holds, for each finished step, one element whose accessible name equals the text of `physics.header.step-done` in English and in Bengali, and no accessible name in the strip holds a check mark character (Requirement 60.10).
    - Tests that must stay green: `ui-market-toggle.test.tsx` and `ui-inputs.test.tsx` unchanged, `tests/physics/header.test.tsx` unchanged, `ui-verdict.test.tsx`, `ui-warnings.test.tsx`, the Details button tests, the Trade UI stylesheet test. If a stylesheet test reads an old glyph selector, name it; it may change only if it is plainly appearance-only, otherwise stop and report. Changed in group 10: task 10.11 changes the weight check of `ui-market-toggle.test.tsx` from bold to 600; the other checks stay.
    - Appearance-only tests that may change: only a stylesheet test that reads the old glyph selectors, named in the task text with its assertion and reason.
    - Depends on 9.15 and 9.8.
    - Close: full suite green, typecheck clean.
    - _Requirements: 60.1-60.12_

  - [x] 9.16 Trade subtitle
    - Change `apps/trade-checker/ui/trade-app.tsx`: pass `subtitle`, chosen by the active tab. Change `apps/trade-checker/i18n/en.json` and `bn.json`: new `trade.subtitle.check`, `trade.subtitle.learn` and `trade.subtitle.simulate`. English wording is neutral about taking a trade (for example "Check the costs and risk of one trade"). Bengali entries are Needs_Review_Entries.
    - Tests that must stay green: the Trade key tests, `ui-shell.test.tsx` of Trade (no storage), `ui-tabs.test.tsx`, the Trade UI stylesheet test.
    - Appearance-only tests that may change: none.
    - Depends on 9.15 and 9.17.
    - Close: full suite green, typecheck clean.
    - _Requirements: 43.5, 32.1-32.6, 42.5_

  - [x] 9.18 Headings for tiles, price ladder and checks
    - Change `apps/trade-checker/ui/tiles.tsx` (a new `h2` above the tiles from the one new key `trade.tiles.title`), `price-ladder.tsx` and `checks-list.tsx` (their existing `h3` titles, "Price levels" and "Checks", become `h2` in the same elements, keeping their classes and existing keys, so no heading text is duplicated), and `apps/trade-checker/i18n/en.json` and `bn.json` (the one new key; Bengali is a Needs_Review_Entry, আপনি). The four tile titles stay `h3` under the tiles `h2`.
    - New test: the heading order of the Check tab skips no level.
    - Tests that must stay green: the tiles, ladder and checks tests, the Trade key tests. If one reads the old heading level and fails, stop and report; that is an accessible-structure test.
    - Appearance-only tests that may change: none.
    - Depends on 9.16.
    - Close: full suite green, typecheck clean.
    - _Requirements: 61.1-61.4_

  - [x] 9.26 Remove the unused SelectField
    - Change `apps/trade-checker/ui/fields.tsx` only: remove `SelectField` and its helper types. Keep the keys `trade.field.market` and `trade.market.*` in both catalogues and in `apps/trade-checker/src/trade-keys.ts`, because that file lists them and `tests/trade-checker/trade-keys.test.ts` pins the `trade.market.` count at 3; no `src` file and no key test changes.
    - Tests that must stay green: `trade-keys.test.ts`, `ui-inputs.test.tsx`, the Trade key tests.
    - Appearance-only tests that may change: none.
    - Depends on 9.15.
    - Close: full suite green, typecheck clean.
    - _Requirements: 66.1-66.3, 42.1_

  - [x] 9.19 Rename the section-count test title
    - Change `tests/trade-checker/ui-example-a11y.test.tsx` only: rename the title "lays the nine sections out in DOM order, with the learn panel before the notes" to match the real section count (count the selectors in the file; the design counts fifteen). The selector list changes only if the count of sections changes.
    - Tests that must stay green: every other test.
    - Appearance-only test that changes: `tests/trade-checker/ui-example-a11y.test.tsx`, the test title, because it says nine sections and the file lists more.
    - Depends on 9.18.
    - Close: full suite green, typecheck clean.
    - _Requirements: 69.1, 69.4, 69.5_

  - [x] 9.20 US footer lists real sources only
    - Change `apps/trade-checker/ui/trade-footer.tsx`: `sourcesFor` returns only the distinct `source` names, in file order, of entries of the profile that have a non-empty `sourceUrl`; a new `notesFor` returns names with no link and no linked sibling. The US profile then shows SEC and FINRA as sources and "Generic commission-free broker model" as a note. Change `apps/trade-checker/i18n/en.json` and `bn.json`: new `trade.footer.model-note` (Bengali is a Needs_Review_Entry). The fee data files stay untouched.
    - New test for all three profiles with the working in a comment (the footer source property).
    - Tests that must stay green: `ui-charges-footer.test.tsx` (it calls `sourcesFor` itself), the rate-literals test, the fee data tests, the Trade key tests.
    - Appearance-only tests that may change: none.
    - Depends on 9.18 (same catalogues).
    - Close: full suite green, typecheck clean.
    - _Requirements: 58.1-58.5_

  - [x] 9.21 Mount the Trade footers in the Shell footer region
    - Change `apps/trade-checker/ui/trade-app.tsx`: pass `footer` with `TradeFooter` on the Check tab and `SimFooter` on the Simulate tab, each hidden with the existing `trade-tab-off` class when its tab is not showing; no footer on the Learn tab. Change `trade-footer.tsx`, `sim-footer.tsx` and `trade-checker.css`: sources and date at the start, "Not investment advice" at the end. The scope, 1R, assumptions and Simulate statements move into the same region in task 9.32.
    - Tests that must stay green: `ui-charges-footer.test.tsx`, `ui-sim-footer.test.tsx`, the Trade shell test (no storage), the Trade UI stylesheet test.
    - Appearance-only tests that may change: none.
    - Depends on 9.5, 9.16 and 9.20.
    - Close: full suite green, typecheck clean.
    - _Requirements: 57.1-57.3, 57.5_

  - [x] 9.22 Tombstone fits its text
    - Change `apps/trade-checker/ui/trade-checker.css`: `.trade-tombstone` drops `min-height: 16rem` and the 4.5rem top padding, and keeps enough top padding to clear the dagger, so a short text gives a small stone and a long text grows it. The Simulate stones keep their own size rule.
    - New CSS-text test: `.trade-tombstone` sets no `min-height` of 16rem.
    - Tests that must stay green: `ui-warnings.test.tsx`, `ui-verdict.test.tsx`, `ui-edge.test.tsx`, `ui-sim-verdict.test.tsx`, the Trade UI stylesheet test.
    - Appearance-only tests that may change: none.
    - Depends on 9.21.
    - Close: full suite green, typecheck clean.
    - _Requirements: 62.1-62.5_

  - [x] 9.23 Streak loss above the whole account
    - New `apps/trade-checker/ui/streak-loss-line.ts`: a pure helper that takes the unrounded `streakLossPercent` and the hidden flag and returns whether to show the line (only when not hidden and above 100). Change `apps/trade-checker/ui/simulator-panel.tsx`: the line under the tiles, with the same formatted percent as the fourth tile. Changed in group 13: the fourth tile is removed (task 13.2), so the line takes its percent from `streakLossPercent(streakLoss(high, netStopLoss), account)` directly and keeps its text, its `percent > 100` condition and its place under the tiles (Requirement 151.8). Change `apps/trade-checker/i18n/en.json` and `bn.json`: new `trade.sim.streak-loss-line` (Bengali is a Needs_Review_Entry, আপনি). No `apps/trade-checker/src` change.
    - New boundary test with the working in a comment: account 10000 and net stop loss 500, a streak of 20 gives loss 10000 = 100% and no line; a streak of 21 gives 10500 = 105% and the line; 100.5% shows the line; a hidden figure shows no line and no number anywhere in the document.
    - Tests that must stay green: `sim-keys.test.ts`, the Trade key tests, `ui-simulator.test.tsx`, `ui-sim-verdict.test.tsx`. If a key test needs the new key listed in a file under `apps/trade-checker/src`, stop and report.
    - Appearance-only tests that may change: none.
    - Depends on 9.22 (same catalogue and panel order).
    - Close: full suite green, typecheck clean.
    - _Requirements: 63.1-63.7_

  - [x] 9.24 Remove the three duplicate Simulate sentences
    - Confirmed decision: remove the median, 95th-percentile and loss sentences; keep the longest-streak sentence, the chance-of-check-length sentence and the runs note.
    - Change `apps/trade-checker/ui/simulator-panel.tsx`: remove the median, 95th-percentile and loss sentences from `.trade-sim-results`; keep the longest-streak sentence, the chance sentence and the runs note. The `trade.sim.result.*` keys stay in both catalogues and in `sim-keys.ts`. Changed in group 13: the loss sentence stays removed. Where this task says the loss is read from "its tile in `.trade-sim-tiles`", the loss tile and the percent tile no longer exist after task 13.2, and the tests that read them change as task 13.2 names.
    - Tests that must stay green: `sim-keys.test.ts` (placeholders), the Trade key tests, `ui-sim-footer.test.tsx`.
    - Appearance-only tests that may change, each with every number assertion kept and only the place where the number is read changed (from the three removed sentences to its tile in `.trade-sim-tiles`, or to a kept sentence): `tests/trade-checker/ui-simulator.test.tsx`, `ui-sim-stage.test.tsx` and `ui-sim-streak-figures.test.tsx`. Reason: the sentences repeat the tiles and are removed.
    - Depends on 9.23.
    - Close: full suite green, typecheck clean.
    - _Requirements: 64.1-64.5, 69.1, 69.4_

  - [x] 9.25 Histogram hides what it reveals
    - Change `apps/trade-checker/ui/streak-histogram.tsx` and add a pure helper in `apps/trade-checker/ui/` that maps the three hidden flags (median, 95th percentile, longest streak) to hidden or shown: hidden when at least one flag is set. When hidden, no bars, no counts and no text summary render.
    - New tests: three render examples, one per flag, each with the working in a comment, and one shown case.
    - Tests that must stay green: the histogram tests and the Simulate card tests for the visible case, `ui-sim-verdict.test.tsx`. Changed in group 13: the Bad_Luck_Label (task 13.3) hides together with the bars under the same three flags, so this rule still holds with no new flag.
    - Appearance-only tests that may change: none.
    - Depends on 9.24.
    - Close: full suite green, typecheck clean.
    - _Requirements: 65.1-65.3, 30.1-30.6_

  - [x] 9.32 Place of the long Trade statements
    - Settled: the scope statement, the 1R definition, the assumption statements and the Simulate independence statements sit in the Footer_Region under both columns, on the lines after the first line (sources and date at the start, "Not investment advice" at the end). They stay on screen with no button press. No new key and no catalogue edit.
    - Change `apps/trade-checker/ui/trade-app.tsx`, `notes-panel.tsx`, `trade-footer.tsx`, `sim-footer.tsx` and `trade-checker.css` (no `order`, no `-reverse`): the statements leave the Check Card and the Stage and render in the Footer_Region slot of task 9.21. The Stage "Assumptions (M)" Details_Button and its list of rate assumptions stay where they are. Changed in group 9: the button stays in the Stage, and the list of rate assumptions moves directly under it in task 9.43. No advice wording.
    - Tests that must stay green: `ui-charges-footer.test.tsx` (it reads the page text and `.trade-assumptions`), `ui-sim-footer.test.tsx`, the Trade shell test (no storage), the Trade UI stylesheet test.
    - Appearance-only tests that may change, only where a test reads a statement by its old parent element, each named in the task text with its assertion and reason: `tests/trade-checker/ui-charges-footer.test.tsx` and `tests/trade-checker/ui-sim-footer.test.tsx` (the statements moved to the Footer_Region).
    - Hand check for the user: the Card and the Stage differ in height by no more than one tile row at a laptop width.
    - Depends on 9.21 and 9.25.
    - Close: full suite green, typecheck clean.
    - _Requirements: 59.1-59.6, 27.3, 31.1_

  - [x] 9.33 Bengali wording for review (catalogue edit)
    - Change `apps/trade-checker/i18n/bn.json` with the editor tool only (UTF-8, no byte-order mark, no scripted or regular-expression write), writing each entry as `{ text, review: "needs-review" }`, addressing the reader as আপনি where it addresses the reader:
      - `trade.tabs.simulate` and `trade.app.section.simulator`: both become "টানা লোকসানের সিমুলেশন" (today "টানা লোকসানের অনুকরণ" and "টানা ক্ষতির সিমুলেটর"). Changed in group 9: task 9.55 shortens the text of `trade.tabs.simulate` to "টানা লোকসান"; `trade.app.section.simulator` keeps "টানা লোকসানের সিমুলেশন".
      - `trade.sim.footer.assumption`: replace the phrase "জমে যেতে পারে" (for "can cluster") with "কাছাকাছি সময়ে বারবার আসতে পারে". The sentence keeps the meaning that real losses can come together, so real streaks can be longer.
    - Tests that must stay green: the Trade key tests, `sim-keys.test.ts`, `tests/ui-keys.test.ts`.
    - Appearance-only tests that may change: none.
    - Depends on 9.25 (the last task that edits the Trade catalogues).
    - Close: full suite green, typecheck clean.
    - _Requirements: 67.1-67.4, 68.1-68.4, 32.4, 32.6_

  - [x] 9.43 Assumptions list opens under its button
    - Change `apps/trade-checker/ui/trade-app.tsx` only: the `DetailsBlock` that holds `AssumptionsList` moves into the `trade-details` wrapper, directly after the "Assumptions (M)" `DetailsButton`, inside the Stage. It leaves the `off(check)` div at the end of the Card. The `useId` id, the open state, `aria-controls`, the closed-on-load state, the list content, the rate statuses and the links stay unchanged. On other tabs the button and block stay hidden as today.
    - New test: the block follows its button in the Stage, `aria-controls` equals the block `id`, and the block is closed on load.
    - Tests that must stay green: `ui-details.test.tsx`, `ui-assumptions.test.tsx`, `ui-charges-footer.test.tsx`, the Trade shell storage test.
    - Appearance-only test that changes (layout-only): `tests/trade-checker/ui-example-a11y.test.tsx`, the DOM-order test (its title was already renamed by 9.19), only the `.trade-assumptions` entry of the selector list: it moves from last to just after `fieldset.trade-form`. Reason: the Stage precedes the Card in the document. No other assertion changes.
    - Hand check for the user: the list opens right under its button.
    - Depends on 9.32 and 9.33.
    - Close: full suite green, typecheck clean.
    - _Requirements: 70.1-70.7, 69.4_

  - [x] 9.44 Full-width below region for Results, Charges, Break-even and Edge
    - Before editing, run the suite and list every test that pins where these four sections sit. If a test other than `ui-example-a11y.test.tsx` pins it, stop and report its name and the assertion. If the work needs a change to the runtime export list of `skeleton/react`, stop under Requirement 2 criterion 1.
    - Change `skeleton/src/ui/shell.tsx`: add the optional `below` prop, rendered as `div.hh-shell__below` between the Body and the footer region, and omitted when the prop is absent. The prop name, its type and every comment avoid the banned substrings (`bulb`, `light`, `dim`, `sound`, `audio`, `voltage`, `resistance`, `lamp`, `flicker`, `glow`, `color`, `colour`, `volume`, `ohm`). Change `skeleton/shell.css`: full-width row, `position: relative`, `z-index: 1`, one column at 360px, no `order`, no `-reverse`. Change `apps/trade-checker/ui/trade-app.tsx`: `.trade-outputs`, `.trade-charges-section`, `.trade-break-even-section` and `.trade-edge-section` move into `below` in that order, with the same elements, classes and `aria-labelledby`, hidden with `trade-tab-off` on other tabs; the Learn panel stays before them in document order. Change `apps/trade-checker/ui/trade-checker.css`: an `auto-fit` grid for the region in Trade-only selectors.
    - New Shell test cases: the region renders between the Body and the footer region; with no `below` prop no element renders.
    - Tests that must stay green: `tests/ui-shell.test.tsx` default cases and the footer case (children HEADER, MAIN, DIV, DIV, DIV), `ui-entry.test.ts`, `ui-shell-css.test.ts`, the Trade shell storage test, `ui-charges-footer.test.tsx`, the edge and charges tests, the shared UI source scan.
    - Appearance-only test that changes (layout-only): `tests/trade-checker/ui-example-a11y.test.tsx`, the DOM-order test, the order of the selector list only: `.trade-learn-section` comes before `.trade-outputs`. Reason: the region follows the Body that holds the Learn panel. No other assertion changes.
    - Hand check for the user: the Card and the Stage differ in height by no more than one tile row at a laptop width, and 360px has no sideways scroll. This is not verifiable without running the app.
    - Depends on 9.43.
    - Close: full suite green, typecheck clean.
    - _Requirements: 71.1-71.10, 8.1, 69.4_

  - [x] 9.45 Tombstone grid
    - Change `apps/trade-checker/ui/trade-checker.css` only: `.trade-tombstones` becomes a grid; `.trade-tombstone` drops `flex: 0 0 auto` and `width: min(100%, 13rem)` for `width: auto`; `.hh-shell__card` gets `container-type: inline-size` (Trade-only scope); an `@container` block gives three columns where the Card is wide enough, two columns below that with the last odd stone spanning both columns, and one column at the narrow width; the old `@media (max-width: 30rem)` column rule folds into these blocks. No `order`, no `-reverse`. Names, marks and text stay.
    - New CSS-text test: grid display, no `flex: 0 0 auto` and no fixed 13rem width on `.trade-tombstone`, an `@container` block with three, two and one column rules, the odd-last-stone span rule, no `order`, no `-reverse`. Hand-worked comment: five stones in two columns fill two rows of two and one spanning row.
    - Tests that must stay green: `ui-warnings.test.tsx`, `ui-verdict.test.tsx`, `ui-edge.test.tsx`, `ui-css.test.ts` (reduced-motion block, no `order`, no `-reverse`).
    - Appearance-only tests that may change: none.
    - Hand check for the user: five fired warnings at a laptop width, 768px and 360px leave no single stone alone on a row except a last spanning stone.
    - Changed in group 9: the span rule of this task (the odd last stone spanning both columns) is replaced by task 9.51, which makes a lone last stone one column wide and centred. This task stays as built; its status is unchanged.
    - Depends on 9.22.
    - Close: full suite green, typecheck clean.
    - _Requirements: 72.1-72.8_

  - [x] 9.46 Price ladder aligned columns
    - Change `apps/trade-checker/ui/trade-checker.css` only: the ladder list is a grid and every rung uses the same column template (name, price, result after costs); price and result cells are right-aligned with `font-variant-numeric: tabular-nums`; buy and break-even rungs leave the result cell empty. The markup, classes and text of `price-ladder.tsx` stay unchanged. No glyph is added.
    - New CSS-text test: each rung sets the shared column template, the right alignment and tabular digits. Hand-worked comment: a rung "Target / 520.00 / +18.40" fills the name, price and result columns in that order.
    - Tests that must stay green: `ui-price-ladder.test.tsx`, the Trade UI stylesheet test.
    - Appearance-only tests that may change: none.
    - Hand check for the user: the price and result columns line up at a laptop width and at 360px.
    - Hand check FAILED: at laptop width with large prices (buy 125000, stop 12000, target 135000), the fixed-width result column overflowed and printed over the Checks list. Task reopened.
    - Fix (CSS only, `trade-checker.css`; `price-ladder.tsx` is not edited): (1) the ladder sits ABOVE the Checks list, each at the full Card width (`.trade-ladder-checks` is one column; this replaces the side-by-side placement); (2) no fixed track widths: the list uses `auto auto auto auto` tracks and each rung is `grid-template-columns: subgrid` over all of them, so columns line up and grow to fit large values; (3) values are `white-space: nowrap`, and in `@container (max-width: 40rem)` the list uses three tracks and the result is placed at `grid-column: 1 / -1; grid-row: 2`, under the price, for amounts up to 10000000.00. No `order`, no `-reverse`, no glyph.
    - Test `tests/trade-checker/ui-price-ladder-columns.test.ts` (the only test that changes) now checks the stacked placement, no fixed track widths, the subgrid alignment, the nowrap values, the narrow-width rule and no `order` or `-reverse`. Hand-worked comment: a rung "Target / 135000.00 / +…" fills the name, price and result columns in order; at 360px the result moves under the price.
    - Second hand check FAILED: the currency symbol sat far from its number, because the four `auto` tracks stretched to share the free width. Task reopened. Fix (CSS only): only the name track takes the free space, `minmax(0, 1fr)`; symbol, number and result are `max-content` (wide: `minmax(0, 1fr) max-content max-content max-content`; narrow: `minmax(0, 1fr) max-content max-content`). No track uses a fixed rem or px size, so "₹" sits directly before "135000.00". Subgrid, right alignment, tabular digits, nowrap and the narrow-width result-under-price rule stay. `ui-price-ladder-columns.test.ts` now asserts the fr name track and max-content other tracks in both templates.
    - Change (narrow layout only): inside `@container (max-width: 40rem)`, the result on its own line is left-aligned (`text-align: left; justify-self: start; margin: 0; padding: 0`) so it starts at the same left edge as the rung name. The wide layout keeps the result right-aligned; the price stays right-aligned. CSS only, no `order`, no `-reverse`, no glyph, no inline styles, no TSX edit. `ui-price-ladder-columns.test.ts` (still the only test that changes) asserts the narrow result is left-aligned and the wide result stays right-aligned. Hand-worked: at 360px "Target" starts at the left edge on line 1, and "+18.40" starts at the same left edge on line 2. Requirement 73 criteria 3 and 9 and design item 73 amended.
    - Depends on 9.45.
    - Close: full suite green, typecheck clean.
    - _Requirements: 73.1-73.10_

  - [x] 9.47 Checks list aligned columns and mark glyph
    - Change `apps/trade-checker/ui/checks-list.tsx`: add one empty `span` with class `trade-check-glyph` and `aria-hidden="true"` inside the existing mark span. Keep the `{" "}` spaces and the visible text, so row `textContent` ("Position size 30.00% / 50.00% Pass") and the exact class string `trade-check trade-check-<id>` stay. No other element gets a class that starts `trade-check-name`. Change `apps/trade-checker/ui/trade-checker.css`: three aligned columns (name, "value / limit" right-aligned with tabular digits, mark); the glyph is drawn by CSS in the empty span, a check for pass and a cross for fail, different in form. Requirement 60 criteria 1, 2 and 6 apply: the state shows by shape and text, not colour alone.
    - New tests: each row has one empty `aria-hidden` glyph span; the visible mark text stays Pass or Fail; the row `textContent` and class string are unchanged; a CSS-text check for the column template, the alignment and the two different glyph shapes.
    - Tests that must stay green, unchanged: `ui-checks-list.test.tsx`. If it fails, stop and report the assertion (an accessible-name or exact-text test). Also `ui-verdict.test.tsx` and the Trade UI stylesheet test.
    - Appearance-only tests that may change: none.
    - Hand check for the user: the pass and fail marks differ in shape at laptop width and 360px.
    - Hand check FAILED: at a narrow width each Pass/Fail mark dropped onto its own line under the name, because a narrow-width container query moved the mark to a second row. Task reopened.
    - Fix (CSS only, `trade-checker.css`): the container query and its two-track template are removed. Every row shows name, "value / limit" and mark on one line, in that order, at laptop width and at 360px. Tracks are `minmax(0, 1fr) max-content max-content`: only the name track takes the free width and may wrap its text. The subgrid alignment, no fixed track widths and the right-aligned, nowrap, tabular-nums value stay. Requirement 74 criterion 9 and design item 74 amended.
    - Colour change (CSS only): the mark text and glyph are coloured `var(--hh-color-wrong)` for Fail and `var(--hh-color-correct)` for Pass; the glyph borders and gradients use `currentColor` set from those variables. The tick and cross shapes and the words stay, so colour only adds to shape and text. No new colour value; name and "value / limit" colour unchanged. Requirement 74 criteria 10 and 11 and design item 74 amended.
    - Test `tests/trade-checker/ui-checks-list-glyph.test.tsx` (the only test that changes) now asserts no narrow-width rule moves the mark, the three tracks, the mark colour variables and no new colour literal in the checks block. Hand-worked: row "Position size / 30.00% / 50.00% / Pass" fills name, value and mark on one line.
    - Depends on 9.46.
    - Close: full suite green, typecheck clean.
    - Changed in group 17: the row `textContent` pin and the three-track template are replaced by two labelled columns and a sentence for each check (task 17.28, Requirement 192).
    - _Requirements: 74.1-74.11, 60.1, 60.2, 60.6_

  - [x] 9.48 Assumptions button width
    - First step: find and state the cause of the width difference between the "Assumptions (M)" button and the "Your trade" fieldset, checking the candidates of the design in order: `.trade-details-button { width: 100% }` against the outer width of the fieldset; the default `min-inline-size` of a fieldset; the `.hh-shell :is(button…)` tap-size rule; the border and padding of the shared `Button`. State the cause in the report.
    - Change `apps/trade-checker/ui/trade-checker.css` only: the button gets the same outer width as `.trade-form` (`box-sizing: border-box`, `max-width: 100%`), and the fieldset gets `min-inline-size: 0` if the cause needs it. No number, text or palette value changes.
    - New CSS-text case: the button and the fieldset share the box model and the outer width.
    - Tests that must stay green: `ui-details.test.tsx`, `ui-assumptions.test.tsx`, the Trade UI stylesheet test.
    - Appearance-only tests that may change: none.
    - Hand check for the user: at 360px, 768px and a laptop width the two edges line up. This is not verifiable without running the app.
    - Depends on 9.47.
    - Close: full suite green, typecheck clean.
    - _Requirements: 75.1-75.5_

  - [x] 9.49 Values never split across lines
    - First step: reproduce and confirm the cause from the code, and state it in the report before any change. The suspected cause: in `apps/trade-checker/ui/edge-panel.tsx` the Edge value `p.trade-edge-value` holds the sign (`span.trade-sign`), the currency symbol (`span.trade-currency`) and the number (`span.trade-number`) as sibling inline elements, no element holds the whole value, and `trade-checker.css` has no `white-space: nowrap` rule for them, so at 360px a line break can fall between the minus sign and the amount ("-" ends one line, "₹18.01" starts the next). Check the other panels for the same pattern (outputs, charges, break-even, tiles, price ladder, checks list, warning texts, Simulate tiles and figures) and list each place found.
    - Change: for each money, percent and R value, keep the sign, currency symbol, number and unit on one line. Use CSS in `apps/trade-checker/ui/trade-checker.css` (`white-space: nowrap` on the element that holds the whole value). Where no existing element holds the whole value (the Edge value is one), add one wrapper `span` with class `trade-value` around the sign, symbol and number in the Trade_UI file that renders it, keeping every existing class on the wrapped elements. The wrapper holds no text of its own. Insert no non-breaking space or other character. No `textContent`, accessible name, Catalogue key, value, rounding, formula or sign rule changes, and no file under `apps/trade-checker/src` changes (so `splitSign` and `createFormatter` in `display.ts` stay as they are). A sentence around a value still wraps normally.
    - New tests: (1) a CSS-text test over `trade-checker.css`: the rule for the element that holds each value kind (money, percent, R) sets `white-space: nowrap`. (2) An Edge render test with a hand-worked comment: with an average result of -18.01 in the India profile, the parts are the sign "-", the symbol "₹" and the number "18.01"; they sit in one `trade-value` element that carries the no-break rule, so the wrap point can fall only before "-₹18.01" and never inside it. Name the new test files in the report.
    - Tests that must stay green, unchanged: `tests/trade-checker/ui-edge.test.tsx`, `ui-market-toggle.test.tsx`, `ui-inputs.test.tsx`, and every test of the panels the wrapper touches (the tiles, price ladder, checks list, charges, outputs, break-even and Simulate tests). If one of them fails because of the wrapper, the task stops and reports the test and the assertion (Requirement 76.8 and Requirement 69 criterion 2); no logic, key-coverage or accessible-name test changes. Changed in group 10: task 10.11 changes the weight check of `ui-market-toggle.test.tsx` from bold to 600; the other checks stay.
    - Appearance-only tests that may change: none.
    - Hand check for the user: at 360px, in English and in Bengali, no value splits. This is not verifiable without running the app.
    - Depends on 9.48.
    - Close: full suite green, typecheck clean.
    - Changed in group 17: the no-break rule does not apply to the hidden-answer label, which wraps (tasks 17.1 and 17.2, Requirement 179).
    - _Requirements: 76.1-76.9_

  - [x] 9.50 Each charge source named once in the footer
    - FIRST STEP (before any change): find the cause of the repeated names ("Charge sources: Zerodha, NSE and Zerodha, NSE.") and report it in the task text. `sourcesFor` in `apps/trade-checker/ui/trade-footer.tsx` already keeps each `source` string once, so check in order: (1) the `source` strings in `apps/trade-checker/fees/rates` (read only): do two entries name the same organisation with different strings, for example "Zerodha, NSE" and "Zerodha"; (2) the `trade.footer.sources` text and placeholder in `apps/trade-checker/i18n/en.json` and `bn.json`, and how the list is joined; (3) whether `TradeFooter` or its `statements` slot is mounted twice in `trade-app.tsx` or repeats the line; (4) any second place that builds a sources string, for example `sim-footer.tsx`.
    - CAUSE FOUND (candidate 1): the rate data holds the `source` string "NSE and Zerodha" next to "Zerodha" and "NSE" (and "NSE (equity delivery stamp duty)" for the India ETF stamp duty), and `sourcesFor` dedupes whole strings. The user APPROVED a display-only fix (Requirement 77.0, 77.4). Do not change any fee data file, any engine logic or any file under `apps/trade-checker/src`; stop and report if that would be needed.
    - NEW RULE in `sourcesFor` (`apps/trade-checker/ui/trade-footer.tsx` only; keep its export name and signature): turn each linked `source` string into organisation names: split on " and ", drop a trailing bracketed note, trim, remove repeats, keep first-appearance order. Stop and report if the rule would lose an organisation or break one name apart. `notesFor` keeps its behaviour (it compares raw source strings). The Simulate footer reuses `sourcesFor`.
    - Change: apply that rule so each organisation of the sources line shows once, for all three profiles, in English and in Bengali. A changed Bengali entry stays a Needs_Review_Entry, written with the editor tool only (UTF-8, no byte-order mark, no regular-expression rewrite), and addresses the reader as আপনি where it addresses the reader. The US sources (SEC, FINRA), the model note, the date checked and "Not investment advice" stay as they are.
    - New test: render the footer for each India profile in English and in Bengali and check that each organisation name of the sources line appears exactly once, with a hand-worked comment: for linked sources Zerodha and NSE the line is "Charge sources: Zerodha, NSE." and the count of "Zerodha" is 1 and of "NSE" is 1.
    - Tests that must stay green, unchanged: `tests/trade-checker/ui-charges-footer.test.tsx` (it calls `sourcesFor` itself), `ui-sim-footer.test.tsx`, the footer tests of task 9.20, `tests/trade-checker/trade-keys.test.ts`, `sim-keys.test.ts` and `tests/ui-keys.test.ts`. If one of them would need to change, the task stops and reports the test and the assertion.
    - Appearance-only tests that may change: none.
    - Depends on 9.49.
    - Close: full suite green, typecheck clean.
    - _Requirements: 77.1-77.7_

  - [x] 9.51 Lone last tombstone is one column wide and centred
    - Replaces the span rule of task 9.45 (the odd last stone spanning both columns). Change `apps/trade-checker/ui/trade-checker.css` only. When the last stone is alone on its row, in the two-column layout (odd stone count) and in the three-column layout (stone count of 3n + 1), it has the same width as the other stones and is centred in the row. Keep the one-column layout, the grid, the size container, `width: auto` on `.trade-tombstone`, no `order` and no `-reverse`.
    - FIRST STEP: before editing, state whether the CSS to be used places the stone across the row. The design reaches the result with `grid-column: 1 / -1` plus a `width` of one column (`calc((100% - var(--trade-stone-gap)) / 2)` in two columns, `calc((100% - 2 * var(--trade-stone-gap)) / 3)` in three columns) and `justify-self: center`. The stone is then one column wide on screen, but its grid area is the full row, so it is a row-spanning placement and Requirement 72.3 says the stone SHALL NOT span both columns. Check whether a layout without a row-spanning placement exists with the same grid and no `order` (for example a single-track placement `grid-column: 1` with an offset, which needs a computed margin or transform). IF the design's `grid-column: 1 / -1` approach is the only workable option, THEN the task stops here and reports to the user, so the user can say whether "does not span the row" means the visible width or the grid placement. Do not choose silently.
    - Design approach, if the user accepts it or a non-spanning option is found and confirmed: a `--trade-stone-gap` custom property on `.trade-tombstones` read by the grid `gap` and by both `width` rules; two-column block: `.trade-tombstones > .trade-tombstone:last-child:nth-child(odd)` centred at one column width; three-column block: the odd rule is reset (`width: auto`, `justify-self: stretch`, `grid-column: auto`) and `.trade-tombstones > .trade-tombstone:last-child:nth-child(3n + 1)` is centred at one third width. A last stone at `3n + 2` leaves two stones on its row, so no rule applies.
    - New and changed test: only `tests/trade-checker/ui-tombstone-grid.test.ts` changes. The one assertion that changes is the case "uses container queries for two and three columns and spans the odd last stone": it asserts `:last-child:nth-child(odd) { grid-column: 1 / -1 }` in the two-column block, which this task replaces, and its comment about the spanning fifth stone. Reason: the span rule is gone (Appearance_Only_Test, Requirement 69 criterion 1, Requirement 72.9). The new assertions check the lone-stone width and `justify-self: center` in the two-column and three-column blocks, and the case keeps checking that both `@container` blocks exist. Hand-worked comment: a Card row of 600px with a 16px column gap has two columns of (600 - 16) / 2 = 292px; the lone stone is 292px wide and its left edge is (600 - 292) / 2 = 154px. In three columns the columns are (600 - 32) / 3 = 189.33px; the lone stone is 189.33px wide, its left edge is (600 - 189.33) / 2 = 205.33px, which is the left edge of the middle column (189.33 + 16 = 205.33px). Five stones in two columns: two rows of two, the fifth alone in row three, one column wide and centred. Four stones in three columns: one row of three, the fourth alone in row two, centred in the middle column. Five stones in three columns: two stones on row two, so no rule applies.
    - Other tests that stay unchanged: in `ui-tombstone-grid.test.ts` the cases "lays the list out as a grid with one column as the base", "keeps no fixed flex or 13rem width on .trade-tombstone", "makes the Card a size container" and "uses no order rule and no -reverse direction in the grid rules" (the custom property name `--trade-stone-gap` holds no `order` token); and `ui-warnings.test.tsx`, `ui-verdict.test.tsx`, `ui-edge.test.tsx`, `ui-css.test.ts`. If one of those fails, the task stops and reports the test and the assertion.
    - Hand check for the user: five fired warnings at a laptop width, 768px and 360px: a lone last stone is as wide as the others and centred, and the one-column layout is unchanged.
    - Depends on 9.50 (same CSS file as 9.49; 9.45 is the task whose span rule this replaces).
    - Close: full suite green, typecheck clean.
    - _Requirements: 72.1-72.9_

  - [x] 9.52 Assumptions list scrolls inside the two-column layout
    - First step: read `skeleton/shell.css` and state the width at which the Shell puts the Stage and the Card side by side. The design reads it as the wrapping flex row (`.hh-shell__stage` 28rem, `.hh-shell__card` 20rem, gap 1.5rem, Shell width `min(72rem, 100vw - 2rem)`), which gives a window of 51.5rem; confirm or correct that number from the file, and name it in the report. Confirm from the code that the open block adds its full height to the Stage while the Card is shorter.
    - Change `apps/trade-checker/ui/trade-checker.css` and the block element in `apps/trade-checker/ui/trade-app.tsx` only. In the CSS, inside the side-by-side media query only: `max-height: 24rem`, `overflow-y: auto`, a visible border and inset shadow (or a thin visible scrollbar) from existing `--hh-*` tokens. In the markup: a wrapper inside the existing `DetailsBlock` with `tabIndex={0}` and an accessible name from the existing `trade.details.assumptions` key. The stacked layout keeps the full list (no max-height, no overflow rule). The list stays directly under its button (task 9.43). No text, Catalogue entry, rate data or palette value changes, no `order`, no `-reverse`.
    - New tests: (1) a CSS-text test over `trade-checker.css`: `max-height: 24rem` and `overflow-y: auto` sit inside the side-by-side media query and in no rule outside it, with the hand-worked comment: 24rem = 24 x 16 = 384px; 10 entries of about 60px each = 600px tall, 384px visible, 216px scrolls. (2) A render test: the block has `tabindex` 0 and an accessible name, the button's `aria-controls` equals the block id, and the block is closed on load. Name the new test files in the report.
    - Tests that must stay green, unchanged: `ui-details.test.tsx`, `ui-assumptions.test.tsx` and the Trade UI stylesheet test. Appearance-only tests that may change (Requirement 69): none expected. If any other existing test must change, the task stops and reports the test, the assertion and the reason; it does not change that test (Requirement 78.13).
    - Hand check for the user: at 360px, 768px, a laptop width and 1440px, the open list scrolls in a box of about 24rem when the columns are side by side, the Stage and the Card end at nearly the same height, and the stacked layouts show the full list. This is not verifiable without running the app.
    - Depends on 9.48 (the last finished task on the same files; tasks 9.49 to 9.51 are not finished, and 9.52 edits different rules in `trade-checker.css`, so it does not wait for them).
    - Close: full suite green, typecheck clean.
    - _Requirements: 78.1-78.14_

  - [x] 9.53 Narrow-screen tab bar corner and Trade footer alignment
    - FIRST STEP (a): before any change, read the Trade tab bar CSS (`apps/trade-checker/ui/trade-checker.css`, and any shared CSS it uses such as `skeleton/shell.css` or `skeleton/src/ui/ui.css`) and verify the user's guess: a fully rounded corner (a large `border-radius`) grows with the bar's height and makes the "Check" tab stick out past the top-left corner when the tabs wrap to two lines. State the verified cause (or the corrected one) in the report, with the rule and the file name, before changing anything.
    - Change (a): fix it so every tab stays fully inside the bar's border at 360px in English and in Bengali. The one-line bar looks the same as now. If the rule is shared CSS, also check Physics at 360px in English and in Bengali and report the result. CSS only.
    - Change (b): below 40rem the "Not investment advice" footer text starts at the same left edge as the other footer lines. At 40rem and wider nothing changes. First find the cause in the footer CSS and name it in the report. The fix sits inside a `max-width: 40rem` media block only. CSS only. Changed in group 9: task 9.55 deletes the right-push rule and the 40rem reset, so the footer text follows the other lines at every width (Requirement 81).
    - New tests (new files only): CSS-text tests for the corner rule and the footer media rule (Changed in group 9: task 9.55 replaces the footer media rule test with its own new test, and the footer test of this task is one of the assertions it may change, listed before and after), with hand-worked comments as in the design note (a 3.5rem bar has a 1.75rem full-round radius; wrapped to 7rem it would be 3.5rem; a fixed 1.75rem stays the same). No `order`, no `-reverse`.
    - Tests that must stay green, unchanged: all existing tests, in particular the Trade UI stylesheet test, `ui-tabs.test.tsx`, `ui-css.test.ts`, `ui-tombstone-grid.test.ts` (changed only by task 9.51) and the shell CSS tests. If any other existing test must change, the task stops and reports the test, the assertion and the reason. Appearance-only tests that may change: none.
    - Hand check for the user: at 360px, 768px and a laptop width, in English and in Bengali, the tab bar on one and two lines and the footer alignment. This is not verifiable without running the app.
    - Depends on 9.52 (and 9.51, the other CSS task on the same file).
    - Close: full suite green, typecheck clean.
    - _Requirements: 79.1-79.9_

  - [x] 9.54 Trade tab bar on one line at 360px, tabs that look like buttons
    - FIRST STEP: read the Trade tab bar CSS in `apps/trade-checker/ui/trade-checker.css` (and any shared CSS it uses) and report the current padding, gap, font size and the widths that make the tabs wrap at 360px, in English and in Bengali.
    - Change (a): at 360px in English the tabs "Check", "Learn" and "Simulate streaks" sit on one line. Reduce the side padding and the gaps first, then the font size only if needed. Text stays at least 14px and each tab at least 44px tall. In Bengali, if the labels cannot fit on one line within these limits, they may wrap with every tab inside the bar (the task 9.53 rule stays), and the report says so.
    - Change (b): each unselected tab looks like a separate button, with a visible outline and a background from `--hh-*` tokens, following `.hh-physics-steps__item` in `apps/physics/src/physics.css`. The selected tab stays filled orange and clearly different. No numbers, arrows or ticks, and no label change.
    - Allowed files: `apps/trade-checker/ui/trade-checker.css` and new tests only. If any existing test must change, stop that part and report the test and assertion.
    - New tests (new files only): CSS-text tests for font size at least 14px and `min-height` at least 44px on the tabs at 360px, a border and a background from `var(--hh-...)` on the unselected tab, the selected tab rule kept, no `order` or `-reverse`, and no colour literal in the new rules.
    - Hand check for the user: at 360px, in English and in Bengali, the one-line bar (or the wrap inside the bar for Bengali) and the button look. This is not verifiable without running the app.
    - Depends on 9.53.
    - Close: full suite green, typecheck clean.
    - _Requirements: 80.1-80.7_

  - [x] 9.55 Footer line without right push, shorter Bengali Simulate tab label
    - FIRST STEP: grep every use of `trade.tabs.simulate` in `apps/`, `skeleton/` and `tests/`, and report each place. If it is used anywhere other than as the tab text, stop part (b) and report where. Also read the footer rules in `apps/trade-checker/ui/trade-checker.css` (`.trade-footer-line`, `.trade-sim-footer-line`) and name the right-push rule (`margin-inline-start: auto` on `p:last-child`) and the `max-width: 40rem` reset in the report before any change.
    - Change (a): in `apps/trade-checker/ui/trade-checker.css`, delete the right-push rule and the `max-width: 40rem` reset that undoes it, for `.trade-footer-line` and `.trade-sim-footer-line`. The existing flex gap spaces the lines, so "Not investment advice" follows the other footer lines with the same gap at every width, and starts at the left edge when it wraps. Add no new rule, no `order`, no `-reverse`.
    - Change (b): in `apps/trade-checker/i18n/bn.json`, change only the text of `trade.tabs.simulate` from "টানা লোকসানের সিমুলেশন" to "টানা লোকসান". The review flag "needs-review" stays. `trade.app.section.simulator` is unchanged. Edit with the editor tool only (UTF-8, no byte-order mark, no scripted or regular-expression write).
    - Allowed files: `apps/trade-checker/ui/trade-checker.css`, `apps/trade-checker/i18n/bn.json`, new test files, and only the existing tests that assert as follows. For (a): assertions that require the right-push rule or the 40rem footer reset, or that find a CSS block through that reset (this includes the footer media rule test added by task 9.53). For (b): assertions that spell out the old Bengali label. List each changed assertion before and after in the task report. If any other existing test must change, stop and report the test and the assertion.
    - New tests (new files only): CSS-text tests that the footer lines carry no `margin-inline-start: auto` and no `max-width: 40rem` footer reset, and a catalogue test that `trade.tabs.simulate` reads "টানা লোকসান" with the flag "needs-review" while `trade.app.section.simulator` still reads "টানা লোকসানের সিমুলেশন". Hand-worked comments: three lines with a 16px gap sit 16px apart, and the last line starts at the same left edge as the first.
    - Font sizes stay untouched. Check that the three Bengali tabs fit on one line at 360px: reason from the CSS (padding, gap, 14px text, the 44px floor of task 9.54) and measure if a measurement is possible. Report the result, and report if they still wrap.
    - Hand check for the user: at 360px, 768px and a laptop width, in English and in Bengali, the footer spacing and the Bengali tab bar on one line. This is not verifiable without running the app.
    - Depends on 9.54.
    - Close: full suite green, typecheck clean.
    - _Requirements: 81.1-81.9_

  - [x] 9.56 Trade tab bar as wide as its tabs
    - FIRST STEP: before any change, read `.hh-shell__nav` in `skeleton/shell.css` and `.trade-tabs` in `apps/trade-checker/ui/trade-checker.css`, and report the cause with the rule and the file. Expected: `.hh-shell__nav` has `flex: 1 1 auto`, so in the wrapping header the nav grows to the full free width of its row (below 90rem; at 360px in English and Bengali and at tablet width in Bengali the nav sits on a row of its own), and `.trade-tabs` is `display: flex` (block-level) with auto width and no `box-sizing`, so the bar fills the nav and leaves an empty gap after the last tab. If the code differs, report the corrected cause before changing anything.
    - Change: in `apps/trade-checker/ui/trade-checker.css` only, add `width: fit-content; max-width: 100%; box-sizing: border-box;` to the `.trade-tabs` rule. `skeleton/shell.css` is not edited. The bar's left edge below 90rem and the centred position of the nav at 90rem and wider stay. If the tabs wrap on a very narrow screen, every tab stays inside the bar (task 9.53). No label, font size or tab padding changes. Tab `min-height` stays 44px and the text floor stays 14px.
    - Allowed files: `apps/trade-checker/ui/trade-checker.css`, new test files, and one approved Appearance_Only_Test edit in `tests/ui-shell-css.test.ts` (see the existing test list). No other existing test, Catalogue entry, palette value, `order` or `-reverse` changes. If any other existing test must change, stop and report the test and the assertion.
    - Existing test list (one approved exception, Appearance_Only_Test under Requirement 69 criterion 4): `tests/ui-shell-css.test.ts`, the test "narrow-window and Bengali wrapping > .trade-tabs in ../apps/trade-checker/ui/trade-checker.css wraps, has no fixed size and no clipping" (about line 38), the loop over `width`, `height`, `max-width`, `max-height`, `overflow`, `overflow-x`, `overflow-y`. Before: `expect(value(p)).toBeUndefined()` for every property, including `width` and `max-width`. After: for `.trade-tabs` only, `width` must be exactly `fit-content` and `max-width` must be exactly `100%`; every other property in the loop, and every other selector, must still be `undefined`. No other assertion, selector or test changes. Reason: Requirement 82 gives `.trade-tabs` a content-sized width, which the old assertion forbade as a "fixed size"; `fit-content` with `max-width: 100%` is not a fixed size, and the test still forbids every other size, height and overflow property.
    - New tests (new files only, for example `tests/trade-checker/ui-tabs-width.test.ts`): CSS-text tests that `.trade-tabs` carries `width: fit-content`, `max-width: 100%` and `box-sizing: border-box`, that `skeleton/shell.css` is not edited, and that no `order` or `-reverse` appears. Hand-worked comment: three tabs 6rem + 5rem + 9rem wide, gap 0.5rem x 2, padding 0.25rem x 2, border 1px x 2: bar = 20rem + 1rem + 0.5rem + 2px, not the 40rem of the nav.
    - Editor tool only for every file. No Set-Content, no scripted or regular-expression write. No commit, push, checkout, restore, reset, clean or stash.
    - Hand check for the user: at 360px and tablet width in English and in Bengali, and at 1440px, the bar ends at its last tab and does not move. This is not verifiable without running the app.
    - Depends on 9.55.
    - Close: full suite green, typecheck clean.
    - _Requirements: 82.1-82.8_

  - [x] 9.34 Checkpoint - Ensure all tests pass, ask the user if questions arise.
    - Changed in group 9: group 9 proves no text contrast under a moving bat. Text may fall below 4.5 to 1 only while a moving bat passes over it; the palette and every static contrast rule stay green.
    - Depends on 9.51, 9.52, 9.53, 9.54, 9.55 and 9.56. Changed in group 9: this was 9.32 and 9.33 before tasks 9.43 to 9.48 were added, 9.48 before tasks 9.49 to 9.51 were added, and 9.52 before task 9.53 was added. Changed in group 9: this was 9.53 before task 9.54 was added. Changed in group 9: this was 9.54 before task 9.55 was added. Changed in group 9: this was 9.55 before task 9.56 was added.

- [x] 10. Visual match to the mockups
  - Group 10 (Requirements 83 to 121, design section "Group 10: visual match") runs after group 9 and before the optional checks 1.5 and 3.5, group 7 and group 8. It changes layout and look only: no feature, number, sentence or logic, no file under `apps/trade-checker/src`, no Physics formula module, no catalogue entry, no dependency (Requirement 83). Changed in group 13: this limit held for groups 9 to 12 only. Task 13.1 adds one new file, `apps/trade-checker/src/simulator/accounts.ts`, and one export line in `apps/trade-checker/src/simulator/index.ts` (Requirement 150), and changes no other file under `apps/trade-checker/src`.
  - Evidence limit: the running apps were not compared with the mockups. Every look criterion has a CSS-text or markup test, and the visual comparison is a hand check for the user (task 8).
  - Rules for group 10 (they add to "Rules for every task"):
    - Group 10 rule 1 (tests): logic tests, key-coverage tests, accessible-name tests and Protected_Files never change (Requirement 119.2). A task changes only the appearance-only tests that it names, each with the assertion before and after and the reason. If any other test would need to change, the task stops and reports the test, the assertion and the reason (Requirement 119.3).
    - Group 10 rule 2 (must pass unchanged): `tests/theme-static.test.tsx`, `tests/theme-candles.test.tsx`, `tests/theme-bounds.test.ts`, `tests/trade-checker/ui-css.test.ts`, `ui-streak-histogram-css.test.ts`, `ui-tiles.test.tsx`, `ui-footer-no-push-css.test.ts`, `ui-values-nowrap-css.test.ts`, every key test, every accessible-name test, the Trade shell storage test and the Physics source scan (Requirement 119.5).
    - Group 10 rule 3 (values): sizes in rem at 16px to the rem; colours only as `var(--hh-...)` outside the rule that defines the tokens; no inline `style`; no `order` or `-reverse` in Trade_UI stylesheets or `shell.css`; every new `@keyframes` in `shell.css` with a reduced-motion off rule; no gradient, no `<text>` element and no text in any image unless the task says the user decided it (Requirements 4.7, 4.8, 7.8, 83.3, 83.4).
    - Group 10 rule 4 (decisions): the ten questions are answered (design section "Group 10: decisions"). No task is blocked. A task that an answer closes is marked done with "Closed with no change" and builds nothing.
    - Group 10 rule 5 (approved layout-model tests): `tests/physics/label-fit.test.ts` (column split, Shell width and label sizes), the case "circuit labels step their size by container query and stay 16px to 24px from 360px to 1400px" of `tests/physics/theme-css.test.ts` (label sizes, thresholds and layout model only) and `tests/trade-checker/ui-assumptions-scroll-css.test.ts` (the 51.5rem breakpoint) are approved by the user and are on the Requirement 119.4 list. Tasks 10.7 and 10.22 change them as named in those tasks.
    - Group 10 rule 6 (new tests): each task adds a CSS-text or markup test for the requirement it cites, in a new file, with a hand-worked example in a comment where a fit or a ratio is checked.
    - Every group 10 task ends with the full suite passing and the typecheck clean, stated in the task text.

  - [x] 10.1 Self-hosted fonts
    - Requirement 84. Add the three missing weights (Inter 500 and 600, Space Grotesk 600) as imports of the existing `@fontsource` packages in `apps/physics/src/main.tsx` and `apps/trade-checker/ui/main.tsx`. In `skeleton/theme.css`, set the body font stack on `.hh-root` to Inter first with the existing Bengali-capable and generic fallbacks, and apply the heading face (`--hh-font-family-heading`) to the Shell `h1` in `skeleton/shell.css`. Tile figures, verdict headline, question and histogram numbers get the heading face in their own tasks.
    - New test: both entry files import Inter 400, 500, 600 and Space Grotesk 500, 600, 700, and neither entry file nor either `index.html` holds a font host address, `<link>` to a font host or `@import` of one (Requirement 84.5).
    - Tests changed: none.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 84.1-84.5, 83.1, 83.8_

  - [x] 10.2 Mockup role tokens (new tokens only)
    - Requirement 85.1 to 85.3, Requirement 88.2 to 88.4. In `skeleton/theme.css`, on the `.hh-root` rule, add the tokens that no variable carries: `--hh-color-page-glow`, `--hh-color-faint`, `--hh-color-stage`, `--hh-color-chip`, `--hh-color-field`, `--hh-color-button-text`, `--hh-color-selected-tint`, `--hh-color-selected-text`, `--hh-color-wrong-text`, `--hh-color-warm`, `--hh-color-wrong-box`, `--hh-color-wrong-box-border`, `--hh-color-wrong-box-text`, and the five radius tokens (`--hh-radius-panel` 1.25rem, `--hh-radius-tile` 1rem, `--hh-radius-box` 0.875rem, `--hh-radius-control-large` 0.75rem, `--hh-radius-control` 0.625rem). Existing palette values, `ui.css` and the app sheets do not change. The border colour tokens and the border width token are not part of this task (see 10.3).
    - New test (new file, Requirement 85.6): computes each text pair that the new colour tokens form against the panel and page colours with the WCAG 2.x formula from the six-digit values, with one hand-worked example in a comment. If a pair fails 4.5 to 1, the task stops and reports it under Requirement 2 criterion 1 (Requirement 85.4).
    - Tests changed: none. Tests that must stay green: `tests/ui-css.test.ts` (the fifteen properties on `.hh-root` in `ui.css` are untouched), `tests/physics/theme-css.test.ts`, `tests/theme-contrast.test.ts`, `tests/theme-new-colours.test.ts`.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - Repair: the Requirement 85.1 token `--hh-color-control-text: #cfc4e2` was missing from `skeleton/theme.css` and is now on the `.hh-root` rule. The hex fallbacks `var(--hh-color-control-text, #cfc4e2)` in `skeleton/shell.css` and `apps/trade-checker/ui/trade-checker.css` are now `var(--hh-color-control-text)`. New test file `tests/theme-85-1-tokens.test.ts` checks the value and the 4.5 to 1 contrast on the panel and page.
    - _Requirements: 85.1-85.4, 85.6, 88.2-88.4_

  - [x] 10.3 Border tokens and the thin border width
    - Requirements 85.1, 85.4, 88.7, 5.6. In `skeleton/theme.css`, on the `.hh-root` rule, define `--hh-border-thin: 1px`, `--hh-color-panel-border: #2f2547`, `--hh-color-stage-border: #2a2140` and `--hh-color-control-border: #706390`. `--hh-border-width` stays 2px.
    - New test (new file): the control border against the field `#120e1c`, the panel `#1c1530`, `#17112a` and the stage panel `#0b0813` is at least 3 to 1. Hand work in a comment: L(`#706390`) = 0.1438 and L(`#120e1c`) = 0.0053, so (0.1438 + 0.05) / (0.0053 + 0.05) = 3.5; the other ratios are 3.2 on the panel, 3.4 on `#17112a` and 3.7 on the stage. The test also states the ratios of the panel border (about 1.2 to 1) and the stage border (about 1.3 to 1) and says they are decoration under Requirements 5.6 and 85.4; it does not fail on them.
    - Tests changed: none (Q6 = A, and the control border is a new token). These stay unchanged by this task: `tests/physics/theme-css.test.ts` ("border width is at least 2px" and the contrast case), `tests/trade-checker/ui-tab-bar-one-line-css.test.ts` (changed later by task 10.10, one assertion) and `tests/physics/hint-box-css.test.ts`.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 85.1, 85.4, 88.7, 5.6, 119.4_

  - [x] 10.4 Mockup values for the existing palette roles (Q1 = A)
    - Requirement 85.1, 85.2, 85.5. Background becomes `#120e1c`, text `#ece6f5`, muted text `#b6a9cc` and panel `#1c1530` (primary, correct and wrong stay).
    - Change the values in the places that define the palette today, with no further copy: the fallbacks in `skeleton/src/ui/ui.css` and `skeleton/theme.css`, and the dark palette in `apps/physics/src/physics.css` and `apps/trade-checker/ui/trade-checker.css`.
    - Tests changed (Requirement 119.4), each only where it pins a palette value or a worked figure that depends on the changed colour: `tests/ui-css.test.ts`, the case "the .hh-root block defines the fifteen Theme_Properties"; `tests/physics/theme-css.test.ts`, the cases "one .hh-root block defines the fifteen shared and five extra properties", "colour properties are six-digit hex" and "contrast: text pairs at least 4.5, border, focus ring and outline at least 3"; the suite "physics.css assumption note emphasis [static]", the case "note text on the tinted background is at least 4.5" (only its pinned figure; the at-least-4.5 assertion stays, because Requirement 85 changes the text colour); `tests/theme-contrast.test.ts`, `tests/theme-new-colours.test.ts` and `tests/header-moon-contrast.test.ts`, the worked figures computed over `#1a1423` or the old text colour, which are recomputed with the hand-worked comment updated. Reason: Requirement 85 changes those values.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 85.1-85.6, 119.4_

  - [x] 10.5 Page background, flat colour
    - Requirement 86.1, 86.4, 86.5 (the glow is 10.6). Change `skeleton/theme.css`: the `html, body` rule fills the window with the page background token and uses the text token for text. The existing full-window rule stays. Add one custom property per app for the glow position later (`--hh-page-glow-at`, set in `physics.css` to 30% 20% and in `trade-checker.css` to 70% 10%) so 10.6 is one declaration.
    - New test: background token, both glow positions and that the background covers the window.
    - Tests changed: none.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 86.1, 86.4, 86.5, 45.1-45.3_

  - [x] 10.6 Page glow
    - Requirement 86.2, 86.3, overrides Requirement 4.8 for the page background only (the one gradient allowed outside Scene_Strip images). In `skeleton/theme.css`, one separate `html` rule with `background-image: radial-gradient(ellipse at var(--hh-page-glow-at), var(--hh-color-page-glow), transparent 60%)`, so deleting that one rule leaves the flat page of 10.5. The glow is never placed in `.hh-root::before`.
    - User-approved fixes, three more rules in `skeleton/theme.css` (no existing declaration edited): (1) `body { background: transparent; }` after the `html, body` rule, so the flat colour stays on `html`; (2) `html .hh-root { background: transparent; }`, which wins over the `.hh-root` rules in `ui.css`, `physics.css` and `trade-checker.css` whatever the load order; (3) `--hh-color-page-glow: #221a35` on a new `:root` rule, because `html` is outside `.hh-root` (the `.hh-root` declaration stays).
    - Stacking finding: `.hh-root` has `isolation: isolate` and `.hh-root::before` is `position: fixed` with `z-index: -1`, so it paints inside the `.hh-root` stacking context, above the `.hh-root` background and below its content. A transparent `.hh-root` background paints nothing, so the cobwebs, mist, scene and bats paint where they did and now sit over the glow.
    - New test (new file `tests/theme-page-glow.test.ts`): the glow rule, both positions, the flat colour declared separately, the three fix rules and the unchanged `.hh-root::before` stacking.
    - Tests changed: none expected. `tests/theme-contrast.test.ts` rejects `gradient` only inside the SVG images of `.hh-root::before`, which this rule is not.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 86.2, 86.3, 86.5_

  - [x] 10.7 Page width, spacing and column bases
    - Requirement 87. This task makes `tests/physics/label-fit.test.ts`, `tests/trade-checker/ui-assumptions-scroll-css.test.ts` and the case "circuit labels step their size by container query and stay 16px to 24px from 360px to 1400px" of `tests/physics/theme-css.test.ts` change. The user approved all three as appearance-only tests and they are on the Requirement 119.4 list (Q9 = A).
    - In `skeleton/shell.css` set the column to at most 86rem, block padding 1.5rem, side padding 2rem at 1440px shrinking below 40rem, a gap of 1.25rem between Header, Body and footer, and 1.5rem between Stage and Card with equal heights. The Stage and Card flex bases become custom properties (`--hh-stage-basis`, `--hh-card-basis`) that `physics.css` sets to 35rem (Stage) and 26.25rem (Card) and `trade-checker.css` sets to 23.75rem (Stage) and 38.75rem (Card). A third custom property, `--hh-card-grow`, is the Card's flex-grow: default 1 in `shell.css`, set to 2 only in `trade-checker.css`. Final values: the column cap 86rem, side padding `--hh-shell-side` 2rem (1rem at 40rem and below), top padding 1.5rem (no bottom padding, the Scene_Strip is the bottom edge), Shell gap 1.25rem, Body gap 1.5rem with `align-items: stretch`; the `.hh-shell__body` bottom margin stays 1rem (`tests/ui-shell-css.test.ts` pins it).
    - Files and tests changed (approved, Requirement 119.4): `tests/physics/label-fit.test.ts`, the layout model (Stage basis 560, Card basis 420, gap 24, Shell width min(1376, w - (w <= 640 ? 32 : 64))) and the three container-query label sizes (16, 11 and 7.5 units, queries at 30.25rem and 42.9375rem), changed to the new widths; it still proves circuit labels of 16px to 24px at every width from 360px to 1400px, with new hand-worked figures. `tests/physics/theme-css.test.ts`, only the case "circuit labels step their size by container query and stay 16px to 24px from 360px to 1400px": its label unit sizes, container-query thresholds and layout model, with the same proof. `tests/trade-checker/ui-assumptions-scroll-css.test.ts`, the `@media (min-width: 51.5rem)` figure, recomputed to 68rem (23.75 + 38.75 + 1.5 + 4) (and the same query in `trade-checker.css`). Reason: Requirement 87 changes the widths those tests derive their numbers from.
    - New test (`tests/ui-page-width-css.test.ts`): column width, gaps and flex bases (Requirement 87.7).
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 87.1-87.7, 119.3, 119.4_

  - [x] 10.8 Panels, borders and corner radius
    - Requirement 88.1 to 88.6 (not 88.7). Change `skeleton/shell.css` (Stage and Card panels: radius `--hh-radius-panel`, 1px border, padding 1.5rem and gap 1.125rem to 1.25rem), `apps/physics/src/physics.css` (Stage on the stage token with `var(--hh-color-stage-border)`, Card padding 1.75rem, inner boxes and fields on the radius tokens), `apps/trade-checker/ui/trade-checker.css` (tile, checks panel and histogram panel radius `--hh-radius-tile`). Borders read `var(--hh-border-thin) solid var(--hh-color-panel-border)` (defined by 10.3, which runs earlier). Add the Physics Stage inner shadow (140px blur, 40px spread, 85% black) on one new empty element `hh-physics-stage__shade` in `apps/physics/src/stage/stage.tsx` (`aria-hidden`, no text, `pointer-events: none`).
    - New test: each radius, border width and padding (Requirement 88.8).
    - Tests changed: none expected. If a Physics label or box test fails, stop under group 10 rule 1.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - Repair: removed the inner box (border, padding, background) of phase screens and the Practise panel inside the Card, both apps (`skeleton/shell.css`); an all-hidden Trade Stage (Learn tab) now shows no panel (`trade-checker.css`). Test: `tests/ui-panels-repair-css.test.ts`.
    - Repair: the Physics Stage shade now covers the whole Stage panel (`apps/physics/src/physics.css`): `inset: 0` against the panel (`.hh-shell__stage`, the containing block), radius `calc(var(--hh-radius-panel) - var(--hh-border-thin))`, still behind the content with `pointer-events: none`. `apps/physics/src/stage/stage.tsx` is unchanged. Test: `tests/physics/stage-shade-panel.test.ts`.
    - _Requirements: 88.1-88.6, 88.8_

  - [x] 10.9 Header
    - Requirement 89. Change `skeleton/shell.css`: pumpkin icon 2.25rem, app name in the heading face at 1.375rem and weight 700, subtitle 0.8125rem in the muted token, gap 1rem between cells, one row from 90rem, wrapping by Requirement 49 below. The Header_Moon is 5.5rem square with a crescent fill `#57516a`, tilted 20 degrees to the left, inside the existing moon image. One `h1`, the existing subtitle text and the moon cell stay.
    - New test: the sizes, the weight and the gap (Requirement 89.6).
    - Tests changed (Requirement 119.4): `tests/header-moon-contrast.test.ts`, the worked contrast figure for the moon grey, recomputed for `#57516a` over the background, because Requirement 89.3 changes the moon colour; `tests/header-moon-contrast.test.ts`, also the case "draws every paint at full opacity in a grey at least 3 to 1 against the page": the full-opacity check stays, the grey check becomes a check that the crescent fill is `#57516a`, the 3:1 floor becomes the hand-worked ratio, and the case is renamed, because the Header_Moon is decoration and carries no information, so it has no 3:1 floor; `tests/header-card-fit-css.test.ts`, the case "from 90rem (1440px) the header is one row, and the moon and toggles keep their size", only the moon size value it pins, because the moon becomes 5.5rem.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 89.1-89.6, 119.4_

  - [x] 10.10 Trade tabs
    - Requirement 90. Change `apps/trade-checker/ui/trade-checker.css` only: bar padding 0.25rem, radius 0.875rem, panel background and panel border; selected tab filled orange, button text token, weight 600, size 0.9375rem, radius 0.625rem; unselected tab stays outlined with `var(--hh-border-width) solid var(--hh-color-border)` and weight 500; from 40rem the tab padding is `0 1.375rem`, below 40rem the Requirement 80 padding stays. `width: fit-content`, `max-width: 100%` and `box-sizing: border-box` on `.trade-tabs` stay. Tab height stays at least 44px and text at least 14px. Changed in group 10: the selected tab keeps `--hh-color-on-primary` as its text colour.
    - New test: the values, with a hand-worked fit example in a comment (Requirement 90.6).
    - Tests changed (Requirement 119.4, appearance only): (1) `tests/trade-checker/ui-tab-bar-one-line-css.test.ts`, case "keeps the selected tab filled with the primary colour and bold" is renamed "... and weight 600", and `toBe("bold")` becomes `toBe("600")`. (2) `tests/trade-checker/ui-tabs.test.tsx`, active tab case: `toMatch(/font-weight\s*:\s*bold/)` becomes `toMatch(/font-weight\s*:\s*600/)`. (3) `tests/trade-checker/ui-narrow-tabs-footer-css.test.ts`, case "uses a fixed rem radius that does not depend on the bar height": expected radius `"1.75rem"` becomes `"0.875rem"` and its worked comment is redone. `ui-tabs-width.test.ts` must pass unchanged.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 90.1-90.6_

  - [x] 10.11 Language and market buttons
    - Requirement 91. Change `skeleton/shell.css` (language toggle) and `apps/trade-checker/ui/trade-checker.css` (market toggle): 44px tall, padding `0 1rem`, radius 0.625rem, gap 0.375rem; selected button has a 1px primary border, the selected tint background, the selected text token, weight 600 and size 0.875rem; unselected has a 1px control border, transparent background, the control text token and weight 500. `aria-pressed` and `aria-current` stay. Use `min-height: 44px`, not `height`, because `ui-shell-css.test.ts` forbids `height` on `.trade-market-button`.
    - New test: the values (Requirement 91.5).
    - Tests changed (Requirement 119.4, appearance only): `tests/trade-checker/ui-market-toggle.test.tsx`, line 104 (the case that checks the selection mark, bold and 44px): the match `toMatch(/font-weight\s*:\s*bold/)` on the `.trade-market-active` rule becomes `toMatch(/font-weight\s*:\s*600/)`, and the case name changes from bold to weight 600. Reason: Requirement 91.2. The `min-height` and `min-width` checks stay. `ui-inputs.test.tsx` stays unchanged.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 91.1-91.5_

  - [x] 10.12 Checkpoint - Ensure all tests pass, ask the user if questions arise.
    - Part 1 (shared look) ends here.

  - [x] 10.13 Scene base: hills, ground, sky tint and two mist layers
    - Requirement 92. Change `skeleton/shell.css`: the Scene_Strip is 18.75rem tall, bottom-pinned as now; far hill `#1a1329`, near hill `#0f0a1a`, ground band `#07050c`, a faint orange sky tint fading in from the top of the strip; two ground-mist layers (blurred pale ellipses) that drift with the existing `hh-fog-drift` keyframes at different durations and directions and stop under reduced motion. New images are SVG data images on empty elements, `aria-hidden`, no text, pointer events off, behind the Body. Soft glows are allowed (Requirement 47.1). If a second `@keyframes` is needed it goes in `shell.css` and in the reduced-motion block.
    - Files of this task: `skeleton/shell.css`, `skeleton/theme.css` and `apps/trade-checker/ui/trade-checker.css`.
    - Backdrop cleanup in `skeleton/theme.css`, rule `.hh-root::before`: remove the third image (the wave mist: viewBox 0 0 240 80, fill `#8a63c7` at 0.2) and its `repeat-x`, `left bottom` and `24rem 8rem` entries. Keep the two cobweb images and their text unchanged. Show one cobweb per app: `background-size` reads two custom properties with defaults, `--hh-cobweb-left-size` (default `9rem 9rem`) and `--hh-cobweb-right-size` (default `0 0`); `apps/trade-checker/ui/trade-checker.css` sets the left to `0 0` and the right to `9rem 9rem`. Result: Physics shows the cobweb top left, Trade shows it top right.
    - Drift cleanup in `skeleton/shell.css`: delete the rule `.hh-root::before { animation: hh-fog-drift 90s linear infinite; }` and the `.hh-root::before { animation: none; }` rule inside the reduced-motion block (the backdrop no longer moves). Rewrite the one `@keyframes hh-fog-drift` in place (it now lists three `background-position` values for the old rule) so it drives the two new mist layers. Keep exactly one `@keyframes hh-fog-drift`, switched off in the reduced-motion block for the new layers. `skeleton/theme.css` stays free of `@keyframes` and of a reduced-motion block.
    - Existing tests, by name: `tests/theme-contrast.test.ts`, case "finds the .hh-root::before rule and its images": `expect(images.length).toBe(3)` becomes `toBe(2)` and the comment "Two cobwebs and mist" becomes "Two cobwebs", because the wave mist image leaves the rule. Case "gives the worked mist blend (48.4, 35.8, 67.8)": only the title and the comment change (it names a mist that no longer exists; the blend arithmetic stays as a worked example, its figures already recomputed by 10.4). Both are on the Requirement 119.4 list. These cases pass unchanged because they loop over the remaining images: "uses no gradient, opacity= or style= in any image", "reads at least one paint from every image", "keeps every opacity at most 0.4 and both text colours at 4.5 to 1 or more". `tests/theme-static.test.tsx` passes unchanged ("has no @keyframes rule", "has no prefers-reduced-motion block", "uses only inline SVG data URLs in url()"): the change only removes an image from `theme.css`. `tests/ui-shell-css.test.ts` has no assertion on `hh-fog-drift`, the backdrop animation or the reduced-motion backdrop rule (checked), so it stays unchanged. The optional task 3.5 runs after group 10 and reads the final CSS, so it sees the rewritten keyframes and the new reduced-motion rule.
    - New test: part colours, the drift and its reduced-motion off rule (Requirement 92.7). Also: the `theme.css` backdrop rule holds exactly two images, no mist image and no `repeat-x`; the Trade sheet sets the left cobweb size to `0 0` and the right to `9rem 9rem`; `shell.css` no longer applies `hh-fog-drift` to `.hh-root::before`.
    - Tests changed (Requirement 119.4): `tests/shell-svg.test.tsx`, the case "every expected image is found", the list of expected image names gains the new far hill, near hill, ground and second mist names, because Requirements 92 to 97 change the scenery images; `tests/ui-shell-css.test.ts`, the Scene_Strip cases, only where an assertion reads a scenery class that is renamed or added; the `pointer-events`, `z-index` order, flex column, pinned strip and bottom margin cases stay.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 92.1-92.7, 13.5, 46.9, 119.4_

  - [x] 10.14 Dead trees
    - Requirement 93. Change `skeleton/shell.css`: a large left tree `#07050c`; on the Trade_App a second tree `#0f0a1a` at about 86% across; on the Physics_App a second tree at about 70% across beside the house. Flat shapes with rounded line ends, positions in percent and sizes with `min()` or `clamp()` so nothing is cut off from 360px to 1400px. The app difference uses the existing `hh-scene--house` modifier and, if needed, one optional boolean prop on `skeleton/src/ui/shell.tsx`, default off, with no banned substring from the `skeleton/src/ui` scan.
    - New test: the tree parts exist and hold no text (Requirement 93.5).
    - Tests changed (Requirement 119.4): `tests/shell-svg.test.tsx`, "every expected image is found", only the tree image names. `tests/ui-shell.test.tsx` stays unchanged: with no new prop the Shell output is identical.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 93.1-93.5, 46.8_

  - [x] 10.15 Gravestones
    - Requirement 94. Change `skeleton/shell.css`: five tilted stone shapes (arched, cross, rounded, spire, jagged) filled `#0a0712` on Physics and `#0f0a1a` on Trade with a 1.5px outline `rgba(185,165,225,.28)`, each tilted by its own angle from -8 to 6 degrees; a main group of six to seven stones from about 17% to 43% across the strip on both apps, and three smaller stones at about 74%, 76% and 93% across on Trade only. The letters RIP, if drawn, are paths and never a `<text>` element; if they cannot be read at stone size, leave them off and report (Requirement 94.4 says "MAY").
    - Changed in group 10: placement repaired to match the mockups in `design-ref/`. Both apps draw the main group at about 17% to 43%; Trade also draws three smaller stones at about 74%, 76% and 93%; below 40rem each app shows one stone.
    - New test: stone count, outline and no text (Requirement 94.5).
    - Tests changed (Requirement 119.4): `tests/shell-svg.test.tsx`, "every expected image is found", only the stone image names.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 94.1-94.5, 46.7_

  - [x] 10.16 Iron gate
    - Requirement 95. Change `skeleton/shell.css`: an iron fence about 240 units wide with two rails, 17 pointed pickets at alternating heights and two end pillars topped with a ball, in `#07050c`, from about 45% to 63% across the strip, to the right of the main stone group and not overlapping it at 1400px and 1024px, on both apps.
    - Changed in group 10: placement repaired to match the mockups in `design-ref/`. The fence is about 18% of the strip wide, at about 45% to 63% across, on both apps.
    - New test: rails, picket count and pillar balls (Requirement 95.4).
    - Tests changed (Requirement 119.4): `tests/shell-svg.test.tsx`, "every expected image is found", only the fence image name.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 95.1-95.4_

  - [x] 10.17 Glowing scene pumpkins (Q4 = A)
    - Requirement 96, overrides Requirement 13.4 and 46.5. Draw the scene pumpkin with its own mockup drawing (two outer lobes `#d9641a`, body gradient `#ffa64d` to `#d9641a`, ribs `#9c400c`, stem `#4d6b2a`, face `#ffe27a` with a soft glow, orange ground glow) as `--hh-scene-pumpkin` in `skeleton/shell.css`. This second pumpkin drawing is the one exception to Requirement 3 criterion 2; the user approved it and Requirement 3 criterion 2 now names it. The header pumpkin keeps `hh-pumpkin`.
    - Four pumpkins at about 36%, 40%, 67% and 97% on Trade, two at about 41% and 67% on Physics, each 1.5 to 2.75 times the header pumpkin. The pumpkin gradients are inside a Scene_Strip image, which Requirement 47.1 allows.
    - New test: pumpkin count for each app (Requirement 96.7).
    - Tests changed (Requirement 119.4): `tests/shell-svg.test.tsx`, "every expected image is found", only the pumpkin image name.
    - Check for `hh-pumpkin` on scene pumpkins (verified): the scene pumpkins are CSS background layers (`--hh-scene-pumpkin`) on `.hh-scene::after` in `skeleton/shell.css`, not elements. `skeleton/src/ui/shell.tsx` puts `hh-pumpkin` only on the header `h1` (two places, with and without subtitle), and the `.hh-scene` div has no pumpkin element or class, so `shell.tsx` needs no change and expects nothing of scene pumpkins. `tests/ui-shell.test.tsx`, test "there is exactly one h1 and it keeps the pumpkin class", asserts `headings[0].className` contains `hh-pumpkin`: it is about the header `h1` and stays unchanged. `tests/physics/visual-theme.test.tsx`, helper `expectPumpkinTitle`, asserts the first heading is an H1 whose classList contains `hh-pumpkin`: header only, stays unchanged. `tests/shell-svg.test.tsx` lists the image name `--hh-scene-pumpkin` among the expected images (about line 48): that is the one named change above (only the pumpkin image name, only if the name changes). No test asserts `hh-pumpkin` on scene pumpkins, so no other test changes.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 96.1-96.7_

  - [x] 10.18 Haunted house, Physics only
    - Requirement 97. Change `skeleton/shell.css`: the house at about 77% to 94% across, tilted 1.2 degrees to the left, in `#0e0918`, with a main block, roof, tall tower with spire and cross, side wing with gable, chimney, five windows `#ffb347` with a soft glow (one dimmer), one dark window, window bars in the house colour and an arched door. The Trade_App draws no house.
    - New test: the Physics image has the windows, the Trade image has none (Requirement 97.6).
    - Tests changed (Requirement 119.4): `tests/shell-svg.test.tsx`, "every expected image is found", only the house image name.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 97.1-97.6, 13.3_

  - [x] 10.19 Checkpoint - Ensure all tests pass, ask the user if questions arise.
    - Part 2 (shared scenery) ends here.
    - Repair pass (scenery and Physics Stage):
      - (a) Mist is now a faint continuous haze behind all standing objects. The mist pseudo-elements use z-index -1, and `.hh-shell` has `isolation: isolate`.
      - (b) Stones, fence and trees stand at bottom 1.25rem to 1.5rem on the ground band. The second tree trunk is no longer below the ground line.
      - (c) The near hill path ends smoothly at the right edge. There is no T curve.
      - (d) RIP paths and two engraved lines are on two arched stones in both apps: `stone-arched` and `stone-arched-b` on Physics, `stone-trade-arched` and `stone-trade-arched-b` on Trade.
      - (e) Physics Practise inner dark box: the cause was that `.hh-circuit` had its own opaque background, 2px border and radius inside the Stage. Fixed with a transparent background, transparent border-color and zero radius inside `.hh-physics-stage`. The battery and ammeter bodies use `--hh-color-stage`. The shade rule and state mapping are unchanged.
      - (f) Tests changed: `tests/scene-fence.test.ts` (bottom 0 to bottom 1.5rem, count 2) and `tests/scene-trees.test.ts` (bottom 0 to bottom 1.5rem; left 1% bottom 0 to left 1% bottom 1.5rem). Tests added in `tests/scene-base.test.ts`, `tests/scene-stones.test.ts`, `tests/scene-trees.test.ts` and `tests/physics/stage-shade-panel.test.ts`. No older test changed.

  - [x] 10.20 Physics Stage caption and Assumptions pill
    - Requirement 98. Change `apps/physics/src/physics.css`: the Stage panel follows 10.8; the caption is in the heading face at 0.9375rem in the muted token at the top left; the Assumptions_Button is a pill (radius 999px, 1px control border, background `#17112a`, control text token, weight 500, size 0.8125rem, 44px tall) at the top right. Change `apps/physics/src/stage/assumptions-button.tsx`: one empty `span` with `aria-hidden="true"` before the label, drawn by CSS (Requirement 60.1, 60.2, 60.6). The label text and Requirement 56 behaviour stay.
    - Remove the circuit's own box: in `apps/physics/src/physics.css` delete the `border` and `background` declarations from the `.hh-circuit` rule (keep `box-sizing: border-box`, `display: block`, `width: 100%`, `height: auto`), so the Stage panel is the only box. Verified: every circuit renders inside the Stage panel (`ExploreCircuit` and `Stage`), and the predict and observe slots pass `showCircuit={false}`. Existing tests: `tests/physics/label-fit.test.ts`, case ".hh-circuit is border-box, fills its Stage and has no max-width", reads `box-sizing`, `width` and `max-width` only, so it stays; `tests/physics/theme-css.test.ts` keeps the token `--hh-physics-circuit-background` (the battery and ammeter body fill still use it) and its two contrast cases against that token, so they stay unchanged. The duplicate rule `.hh-physics-stage .hh-circuit` (background, border-color, border-radius) and its comment are also removed from `physics.css`, and the now-meaningless `.hh-circuit` entry in the corner-radius group near the end of `physics.css` is removed too (the other selectors of that group stay; only `.hh-circuit` goes). The battery and ammeter body rule `.hh-physics-stage .hh-circuit__battery-body, ... __ammeter-body { fill: var(--hh-color-stage) }` stays, with its explanatory comment adjusted to still be accurate.
    - New test: the values (Requirement 98.6) and that the span is empty and `aria-hidden`. Also: the `.hh-circuit` rule declares no border and no background (this check is also covered), and the wire colour `#8d80a8` (5.5 to 1), the outline `#f5f0e8` (17.5 to 1) and the dim outline `#8a7aa3` (5.1 to 1) are each at least 3 to 1 against the stage token `#0b0813`, computed with the WCAG 2.x formula (ratio = (L1 + 0.05) / (L2 + 0.05), L from the six-digit values) with the working in a comment.
    - Tests changed (approved, Requirement 119.4): `tests/physics/stage-shade-panel.test.ts`, case "no inner box: ...", before: `.hh-physics-stage .hh-circuit` has background `transparent`, border-color `transparent`, border-radius `0`, no border-width, no border; after: `.hh-circuit` declares no border (no `border`, `border-*` declaration) and no background, and no rule whose selector targets `.hh-circuit` inside `.hh-physics-stage` declares a border or background. The case on the battery and ammeter bodies stays. `tests/physics/assumptions-fold.test.tsx` and `content-assumptions.test.tsx` must pass unchanged.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 98.1-98.6, 100.1, 56.3, 119.4_

  - [x] 10.21 Physics status chip
    - Requirement 99. Verified: the given values are the second `h3` and the second `ul` among the children of `.hh-practise` inside the Card (`.hh-shell__card`), ordered by CSS `order` inside the Card; the Stage is another container, so CSS `order` cannot move them. The givens stay in the Card and are not restyled as chips.
    - Change `apps/physics/src/physics.css` only: style the existing `.hh-physics-stage__status` as one chip under the circuit (background `#17112a`, radius 0.625rem, padding `0.5rem 0.75rem`, size 0.875rem, width fits the text), and for `[data-state="wrong"]` use the wrong box background and the wrong box text token. No text and no number is added.
    - New test: the values (Requirement 99.6), the contrast of each chip text pair (text token on `#17112a`, wrong box text `#ffb3a6` on `#2a1414`), and that the givens rules are not changed.
    - Tests changed (approved, Requirement 119.4): `tests/ui-panels-radius-css.test.ts`, the case "inner boxes use the box radius": `.hh-physics-stage__status` is removed from the box-radius list and asserted separately to have `border-radius` `var(--hh-radius-control)` (0.625rem, Requirement 99.2). The other three selectors and every other assertion stay. Reason: Requirement 99.2 sets the chip radius to 0.625rem, so the chip leaves the box-radius group. The grouped box-radius rule in `physics.css` loses `.hh-physics-stage__status`, so no rule is overridden.
    - Unchanged: `tests/physics/visual-theme.test.tsx`, the Practise panel tests and `tests/header-card-fit-css.test.ts` (givens order).
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any test change other than the one above stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 99.1-99.6, 119.4_

  - [x] 10.22 Circuit wires, battery and ammeter in the 640 by 420 view box
    - Requirement 100. The new view box and Stage width change `tests/physics/label-fit.test.ts`; the user approved it and it is on the Requirement 119.4 list (Q9 = A).
    - Change `apps/physics/src/circuit/parts.tsx`, `circuit.tsx` and `layout.ts` (drawing and positions only; no value, label text or state mapping changes): 640 by 420 view box filling the Stage, wires 3 units in `#8d80a8` in a closed rectangle with a middle branch for parallel, a battery with two long and two short plates in the text token with plus and minus marks, an ammeter circle of 24 units radius with a 3-unit ring and the letter A in the heading face, and its answer label below. The wire colour `#8d80a8` is a new token in `.hh-root` of `apps/physics/src/physics.css`, used through `var()`. The answer label is in the wrong text token only where the circuit model carries the "?" placeholder for it; the current CircuitModel does not (`ammeterText` is a number string or null, and the "?" `unknownMarker` belongs only to bulb labels), so the label keeps the normal text colour and no model or state-mapping change is made. Series and parallel layouts that exist today stay. Recompute the three container-query label sizes in `apps/physics/src/physics.css` so circuit labels stay 16px to 24px from 360px to 1400px, with the working in a comment.
    - Tests changed (approved, Requirement 119.4): `tests/physics/label-fit.test.ts`, the layout model and label sizes for the new view box and Stage width, still proving 16px to 24px at every width from 360px to 1400px, and the "label overlap" Property 16 assertions, only the numbers that depend on the 640 by 420 geometry (the hand-worked sample label box and the tall-layout height), with the overlap logic unchanged; `tests/physics/theme-css.test.ts`, the case "circuit labels step their size by container query and stay 16px to 24px from 360px to 1400px", the container-query label size assertions only. Both are marked "Changed in group 10 (user approved)" in Requirement 119.4. The circuit accessible-name test and the `role="img"` check stay unchanged.
    - The label model in `tests/physics/label-fit.test.ts` must drop the 4px border allowance (`drawn(w) = stageWidth(w) - 4`, "less the two 2px borders"), because task 10.20 removes the circuit border. It must prove 16px to 24px labels with the real drawn width (the Stage width, no border), with hand-worked figures in a comment.
    - New test: wire width, plate count and label-size band (Requirement 100.7).
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 100.1-100.7, 51.4, 119.3, 119.4_

  - [x] 10.23 Physics bulbs, flat fills
    - Requirement 101.1 to 101.5, 101.7. Change `apps/physics/src/circuit/bulb.tsx` and `apps/physics/src/physics.css`: a glass globe of 30 units with a short neck, a highlight arc, two support wires, a coiled filament `#ffb066`, a screw base `#a59a74` with two ridges and a dark tip. The glass is a flat `#2d2840` with outline `#a79bc0`, and the glow is a flat `#ffc861` circle, hidden unless lit (base `.hh-bulb__glow` opacity 0; lit radius 46 at opacity 0.2; bright radius 56 at opacity 0.4). `layout.ts` glass size may change if needed (GLASS_R 22 to 30, glowR 46, brightGlowR 56). This flat look is the decided look (Q2: no bulb gradient), with no `<defs>` block, no `url()` reference and no generated id. The mapping from answer state to dark, flickering, lit and bright and every bulb class name stay. The flicker reuses the one existing `@keyframes` of `physics.css`, flashes at most 3 times a second and stops under reduced motion. No new `@keyframes`, no `transition`, no `document` use.
    - Depends on 10.22 (the 640 by 420 sizes come from it).
    - New test: the parts and the state classes (Requirement 101.7).
    - Tests changed (user approved, task 10.23, appearance only; Requirement 119.4): `tests/physics/visual-theme.test.tsx`, assertions that pin bulb or glow sizes, shapes or colours that Requirement 101 changes, including the case "draws a larger glow circle for a bright bulb" (radii 28 and 36 become 46 and 56); `tests/physics/theme-css.test.ts`, the case "the bright glow opacity is higher than the lit glow opacity, and both are above 0" (`toBe(0.3)` becomes `toBe(0.2)`, `toBe(0.85)` becomes `toBe(0.4)`, bright greater than lit stays); `tests/physics/label-fit.test.ts`, only geometry numbers that move if the glass size in `layout.ts` changes (the overlap logic stays and must pass). State mapping, bulb class names and accessible-name assertions never change. The lights-out tests and the circuit accessible-name test stay unchanged.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - Repair: the glow is drawn behind the whole bulb (first children of the group), the glass and neck are opaque flat colours per state (`#2d2840`, `#ffd98a`, `#fff0b8`) with a dark lit filament, and two flat halos (class `hh-bulb__halo`) are added for lit and bright bulbs. Tests: `tests/physics/bulb-flat-css.test.tsx` only.
    - _Requirements: 101.1, 101.2, 101.4, 101.5, 101.7_

  - [x] 10.24 Closed with no change: bulb glass and glow gradients
    - Q2 answered no gradient for the bulb. Requirements 101.2, 101.3 and 101.6 are flat, and 10.23 builds them. Nothing is built here.

  - [x] 10.25 Physics spider
    - Requirement 102. Keep the existing spider element in `apps/physics/src/stage/stage.tsx` as it is (`<div className="hh-physics-spider" aria-hidden="true" />`). Change only the data image of its rule `.hh-physics-spider` in `skeleton/shell.css` (the rule stays there, not in `apps/physics/src/physics.css`, because `tests/physics/theme-css.test.ts` and `bulb-flat-css.test.tsx` ban `url(` and literal colours in `physics.css`). The new test reads `skeleton/shell.css`. The image holds: a 42-unit thread `rgba(236,230,245,.45)` at the top right of the circuit, eight bent legs `#6b5f85`, a body and head `#1a1428` with a `#5e5378` outline, red eyes `#ff6b5b` and an hourglass mark. `aria-hidden`, no text, no movement.
    - New test: the leg count and `aria-hidden` (Requirement 102.5).
    - Tests changed: none. `tests/shell-svg.test.tsx` still finds `.hh-physics-spider` in `skeleton/shell.css`, so no test changes; if it needed a new name, that is the "every expected image is found" assertion (Requirement 119.4).
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 102.1-102.5, 17.4_

  - [x] 10.52 Repair: spider position below the Assumptions button
    - Requirement 120. The task number is 10.52 because 10.51 is the last number used; the task runs right after 10.25 (see the dependency graph). On the Physics Practise screen the Assumptions button covers the spider's thread and the top of its head. Change only the position declarations of `.hh-physics-spider` in `skeleton/shell.css`: `top` becomes `calc(2.75rem - var(--hh-space-unit))` and `right` stays `0`. Do not change the button, the image, the `width` or `height`, or `apps/physics/src/stage/stage.tsx`.
    - New test file `tests/shell-spider-position-css.test.ts`: reads `skeleton/shell.css` and checks the `top` and `right` of `.hh-physics-spider`. Hand-worked in a comment: button bottom from the panel top = panel padding 1.5rem + button height 2.75rem = 4.25rem = 68px; Stage top from the panel top = panel padding 1.5rem + Stage margin 0.5rem = 2rem = 32px; so top = 68 - 32 = 36px = 2.25rem = calc(2.75rem - 0.5rem) from the Stage top, so the thread starts at the button's bottom edge. `right: 0` matches the button's right edge, because both sit at the same panel padding.
    - Tests changed: none.
    - Stop rule: any existing test that would need to change stops the task and is reported (`tests/shell-svg.test.tsx` and the Physics theme tests are the ones to watch).
    - Hand check for the user (not verifiable here, jsdom has no layout): at a wide window and at 400px, in English and in Bengali, the whole spider, thread included, is visible just below the Assumptions button, and it covers no caption, circuit or control. If the caption wraps under the spider at 400px, report it.
    - Close: full suite green, typecheck clean.
    - _Requirements: 120.1-120.9_

  - [x] 10.53 Repair: caption and spider at 40rem or less
    - Requirement 121. The task number is 10.53 because 10.52 is the last number used; the task runs right after 10.52 (see the dependency graph). At 400px in Bengali the Assumptions button covers the end of the Stage caption and the spider covers the top-right corner of the circuit. Change only `skeleton/shell.css`: add two rules inside one `@media (max-width: 40rem)` block (a new block is fine): `.hh-physics-stage .hh-physics-stage__caption { margin-top: 2.75rem }` (two classes, so it beats the one-class `margin: 0` in `physics.css` whatever the load order) and `.hh-physics-spider { visibility: hidden }`. Do not add a `.hh-shell` rule to this block, because `tests/ui-page-width-css.test.ts` picks the first `.hh-shell` rule in a media block.
    - No rule outside the media query changes. Do not change the button, `apps/physics/src/stage/stage.tsx` or the spider image. The spider stays `aria-hidden` and its element stays in the markup. Do not use `display`, `order` or `-reverse`.
    - New test file `tests/shell-spider-narrow-css.test.ts`: reads the `@media (max-width: 40rem)` block of `skeleton/shell.css` and checks both rules. Hand-worked in a comment: button bottom from the panel top = 24 + 44 = 68px; Stage top = 24 + 8 = 32px; caption top = 32 + 44 = 76px, and 76 >= 68, so the caption starts below the button with an 8px gap.
    - Tests changed: none.
    - Stop rule: any existing test that would need to change stops the task and is reported.
    - Hand check for the user (not verifiable here, jsdom has no layout): at 400px in Bengali and in English the caption is fully visible below the Assumptions button and no spider shows; at wide width the layout and the spider are unchanged.
    - Close: full suite green, typecheck clean.
    - _Requirements: 121.1-121.10_

  - [x] 10.26 Physics candle artwork and counter line
    - Requirement 103.1 to 103.4, 103.6, 103.7 (not 103.5). Change `skeleton/theme.css`: the lit candle image (flame `#ffc861` over body `#f1e7d0`) and the out candle image (body `#8a8299` with a `#7d7396` smoke curve), flat fills, no text. Change `apps/physics/src/physics.css`: the counter text at the left (0.8125rem, uppercase, letter spacing 0.4px, muted), and the candles with the existing tries text at the right of the same line, gap 0.625rem, aligned at the candle base, wrapping by Requirement 49. Candle count, order, blown-out rule, class names and hidden-from-assistive-technology rule stay; the candle size is not touched here: the Physics-scoped equal size is set in 10.27, and the growing `:nth-child` rules in `skeleton/theme.css` stay unchanged.
    - New test: the candle size values that remain and the line layout (Requirement 103.7).
    - Tests changed (Requirement 119.4): `tests/header-card-fit-css.test.ts`, the case "counter, step position, tries text and candles read in that order, all before the givens", only where an assertion pins a size that Requirement 103 changes. `tests/theme-candles.test.tsx`, `tests/theme-bounds.test.ts` and `tests/theme-static.test.tsx` must pass unchanged.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 103.1-103.4, 103.6, 103.7_

  - [x] 10.27 Equal candles in the Physics Practise Card only (Q3)
    - Requirement 103.5, overrides Requirement 18.2 and 40.4 for the Physics Practise Card only. Change only `apps/physics/src/physics.css`: a rule such as `.hh-physics-practise .hh-candles .hh-candle` with width 1.375rem and height 2.75rem (three classes, so it out-ranks `.hh-candle:nth-child(n + 8)` with two). The eight growing `:nth-child` rules in `skeleton/theme.css` stay unchanged, so the Trade learning mode keeps growing candles.
    - New test: the equal size in `physics.css`, the selector scope, and that the `:nth-child` size rules are still present in `theme.css`.
    - Tests changed: `tests/header-card-fit-css.test.ts`, the case "the Card has no fixed width, no clipping and no inline size on its boxes": one added exemption line for the candle width (`.hh-physics-practise .hh-candles .hh-candle`, property `width`), next to the lantern (`.hh-ghost`) exemption, because the candle is a small decoration, not a Card box (Requirement 119.4). `tests/theme-candles.test.tsx`, `tests/theme-bounds.test.ts` and `tests/theme-static.test.tsx` must pass unchanged (the `theme.css` sizes are not touched).
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 103.5_

  - [x] 10.28 Physics question and answer row
    - Requirements 104 and 105. Change `apps/physics/src/physics.css` only: the question in the heading face at 1.75rem, weight 600, line height 1.25, same element and heading level, 1.25rem below the counter line, wrapping at 360px; the answer row is one wrapping row with a 0.75rem gap aligned at the bottom; labels 0.8125rem in the muted token with 0.375rem to the control; the answer box 8.75rem wide and 48px tall with radius 0.75rem, the field background, text weight 600 and size 1.25rem and a 2px border; the unit dropdown 48px tall with a 1px control border, radius 0.75rem, weight 500 and size 1rem; the Check answer button 48px tall, padding `0 1.375rem`, radius 0.75rem, orange fill, button text token, weight 600 and size 1rem. While the last answer was wrong the answer box border uses the wrong colour and the text mark stays; the wrong state uses the class or attribute the panel already sets. If none exists, stop and report; no TSX hook is added without a report.
    - New test: the values (Requirement 104.5 and 105.8).
    - Tests changed: none. The Practise panel tests, the hint-stack test and `tests/physics/theme-css.test.ts` note blocks stay unchanged.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 104.1-104.5, 105.1-105.8_
    - Deferred, not built. The wrong-state answer box border needs a panel markup change (the Practise panel sets no wrong-state class or attribute on the answer box) and edits to existing layout tests (header-card-fit-css, ui-panels-radius-css, theme-css). No code was changed.

  - [x] 10.29 Physics misconception box
    - Requirement 106. Change `apps/physics/src/physics.css` only: the wrong box background, a 1px wrong box border, radius 0.875rem, padding `1rem 1.125rem` and gap 0.375rem; title weight 600 in the wrong box text token; body 0.9375rem with line height 1.5 in `#f0d9d4`. No border, background or padding while the box is empty (Requirement 20). The contrast of each text pair is at least 4.5 to 1.
    - New test: the values and the empty state (Requirement 106.6).
    - Tests changed: none. The empty-box test of task 4.10 stays unchanged.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 106.1-106.6, 20.1-20.5_

  - [x] 10.30 Physics lantern and hint box
    - Requirement 107. Change `skeleton/theme.css`: the three `.hh-ghost--1` to `.hh-ghost--3` images become the mockup lantern, 56 by 76 units (soft green glow circle, hook line, cap, glass body with a `#5e5378` outline, flame `#7ee0b5` with an inner `#dcfff1`, two small eyes `#120e1c`, base), flat fills, no text, `fill-opacity` rising 0.33, 0.66 and 1, eyes visible at all three levels. Change `apps/physics/src/physics.css`: the Hint_Box has a 1px dashed border `rgba(126,224,181,.4)`, background `rgba(126,224,181,.07)`, radius 0.875rem, padding `1rem 1.125rem` and a 1rem gap; heading 0.75rem, uppercase, letter spacing 0.4px, correct colour; hint text 1rem, line height 1.5; the lantern is 3.5rem by 4.75rem; the timing line is 0.8125rem in the faint token. Class names, `hint-ghost.tsx` and `boundGhostLevel` stay. The flame does not move under reduced motion.
    - New test: the values, the three levels and the two eyes inside the flame at each level (Requirement 107.7).
    - Tests changed (Requirement 119.4), each only where it pins a value that Requirement 107 changes: `tests/theme-ghost-eyes.test.ts` and `tests/theme-ghost-svg.test.tsx`, the assertions that read a path or colour of the lantern artwork (the case "exactly three Ghost images are found" and the class names stay); `tests/physics/hint-box-style-css.test.ts`, the cases "dashed teal border and faint teal background" and "small uppercase teal heading", the pinned border, background and heading values; `tests/physics/hint-box-css.test.ts`, the case "is 4.5rem wide and high, under the exact selector", renamed "is 3.5rem wide and 4.75rem high, under the exact selector", only its expected width and height (4.5rem becomes 3.5rem by 4.75rem; user approved). The border declaration becomes `var(--hh-border-thin) dashed var(--hh-hint-border)` (10.3 defines the thin token and runs earlier) and the background token value changes.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 107.1-107.7, 119.4_

  - [x] 10.31 Checkpoint - Ensure all tests pass, ask the user if questions arise.
    - Part 3 (Physics Practise) ends here.

  - [x] 10.32 Trade Check input rows
    - Requirement 108. Change `apps/trade-checker/ui/trade-checker.css` only: each row has the label at the left (0.875rem, control text token) and the box at the right (130px wide, 44px tall, field background, 1px control border, radius 0.625rem, weight 600, size 1rem, right-aligned tabular digits); helper lines under Stop-loss and Target 0.75rem in the faint token; the risk row shows label and value at the two ends with the slider below it in the orange accent colour with a gap of 0.5rem. Rows keep their element, type, parsing and helper texts, and wrap without sideways scrolling at 360px.
    - New test: the values (Requirement 108.6).
    - Tests changed: none. `ui-inputs.test.tsx` and the Trade UI stylesheet test stay unchanged.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 108.1-108.6_

  - [x] 10.33 Trade chips and Details buttons
    - Requirement 109. Change `apps/trade-checker/ui/trade-checker.css`: instrument and footer chips are pills (chip background, radius 999px, padding `0.5rem 0.75rem`, size 0.8125rem) in a wrapping row with a 0.5rem gap, the selected chip keeps its mark and `aria-pressed`; the "Warning limits" and "Assumptions" buttons are 44px tall, left-aligned, 1px control border, transparent background, control text token, weight 500, size 0.875rem, radius 0.625rem, gap 0.5rem. Their glyphs stay decorative `aria-hidden` spans (Requirement 60.1, 60.2, 60.6); labels stay. The Assumptions button keeps the equal width of Requirement 75.
    - New test: the values (Requirement 109.6).
    - Tests changed: none. `ui-details.test.tsx` and `ui-market-toggle.test.tsx` stay unchanged. Changed in group 10: this test keeps the 10.11 change (weight 600) and changes no further.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 109.1-109.6, 75.1_

  - [x] 10.34 Trade Check verdict card (first tombstone), flat background
    - Requirement 110.1, 110.3 to 110.5, 110.7. Facts (verified): the verdict line is `p.trade-verdict` above `ul.trade-tombstones`; the first `li` (index 0) is the main warning, with the mark span (`aria-hidden`), the explanation text, `.trade-tombstone-name` and the `.trade-tombstone-main` marker. The card is that first `li`, styled by CSS only in `apps/trade-checker/ui/trade-checker.css`: full width through `grid-column: 1 / -1` (no `span`), `width: auto`, `justify-self: stretch`; radius 1.25rem, padding 1.5rem, 1px border `#6b3a14`, gap 1.25rem, flat background `#2b1a10`, text aligned to the start, the arch shape and the `::after` ground line of the normal stone switched off for the first item, and no `min-height` of 16rem. The verdict line stays above it (0.8125rem, uppercase, letter spacing 0.4px, warm token). Explanation (the card headline): heading face, 1.375rem, weight 600, line height 1.25, colour `#d8cde6` kept. Warning name and main marker: 0.9375rem, line height 1.5. The DOM order (explanation, name, main marker) stays; no `order`, no `-reverse`, no `span` in a `grid-column` value, no markup change. The other tombstones stay below in the grid. The tombstone drawing on the card is task 10.36.
    - Lone last tombstone centring. The existing rules (`:last-child:nth-child(odd)` in the 30rem block and `:last-child:nth-child(3n + 1)` in the 48rem block) count the card as stone 1, so with a full-width card they do not keep working: they centre a stone that is not alone (odd N, and N = 3k + 1) and they hit N = 1 (the card itself). For N tombstones, card included, the remaining stones are M = N - 1, and the last stone is alone when M mod columns = 1: in two columns when N is even, in three columns when N = 3k + 2. Fix, additive, CSS only: add rules after the old ones in the same two `@container` blocks, with selectors that out-rank them (`:not(:first-child)` or `:first-child:last-child`), that cancel the old lone rules for this list (`grid-column: auto`, `width: auto`, `justify-self: stretch`) and centre for the new counts (`:last-child:nth-child(even)` at one-column width in the 30rem block; `:last-child:nth-child(3n + 2)` at one-third width in the 48rem block, where the even rule is reset). The card keeps `grid-column: 1 / -1` and `width: auto` in both blocks. The old rules are not edited, so `tests/trade-checker/ui-tombstone-grid.test.ts` passes unchanged (it reads the first match of the old selectors, `width: auto` and no 13rem on `.trade-tombstone`, no `order`, no `-reverse`, no `span` in a `grid-column` value).
    - Hand-worked example for the test (Card row 600px, gap 16px): two columns are (600 - 16) / 2 = 292px; card plus one stone leaves that stone alone, 292px wide, left edge (600 - 292) / 2 = 154px. Three columns are (600 - 32) / 3 = 189.33px; card plus one stone leaves it alone, left edge (600 - 189.33) / 2 = 205.33px. N in two columns: N = 1 card only, no lone stone; N = 2 centred; N = 3 two stones in one row, no centring; N = 4 last centred; N = 5 two full rows, none; N = 6 last centred. N in three columns: N = 2 centred; N = 3 and N = 4 none; N = 5 last centred; N = 6 and N = 7 none.
    - New test: reads the CSS, builds lists of 1 to 7 `li` in jsdom, and uses `matches()` with the selectors read from the CSS to check which stone each lone-last rule selects; also the values and that no sentence was added (Requirement 110.7).
    - Tests changed: none. `tests/trade-checker/ui-tombstone-grid.test.ts`, `ui-verdict.test.tsx`, `ui-warnings.test.tsx` and `ui-edge.test.tsx` (they read DOM text and counts) stay unchanged, and so does `tests/trade-checker/ui-tombstone-fit.test.ts` case "sets no min-height of 16rem on .trade-tombstone ..." (the card sets no such min-height).
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 110.1, 110.3-110.5, 110.7_

  - [x] 10.35 Closed with no change: Trade Check verdict card gradient
    - Q2 answered no gradient on the Check verdict card. The flat `#2b1a10` of 10.34 stays. Nothing is built here.

  - [x] 10.36 Verdict tombstone drawing (no letters)
    - Requirement 110.2, 46.7, 4.8 (Q10 = B). Verified: no new element is needed. In `apps/trade-checker/ui/trade-checker.css`, for the first tombstone only, style the existing `aria-hidden` `.trade-tombstone-mark` span as a 4rem by 4.75rem box with a CSS data image (`#4a4060` stone, `#6b5f85` edge, `#2e6b3a` ground strip), with no letters and no `<text>`, and remove the dagger there only (`::before` content none). The other tombstones keep the dagger. No TSX change.
    - New test: the image exists, holds no `<text>` element and no letters, the dagger is removed for the first item only, and the mark span is still `aria-hidden`.
    - Tests changed: none. `ui-verdict.test.tsx` and `ui-warnings.test.tsx` stay unchanged.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 110.2, 46.7, 4.8_

  - [x] 10.37 Trade Check tiles
    - Requirement 111. Change `apps/trade-checker/ui/trade-checker.css` only: the tile grid uses as many columns as fit with a minimum of 10.625rem and a 0.75rem gap; each tile has the panel token, a 1px panel border, radius 1rem and padding 1rem; label 0.8125rem in the muted token; figure in the heading face at 1.875rem, weight 600, tabular digits, every value on one line (Requirement 76); note 0.8125rem in the faint token. Label, figure and note keep their text, order and numbers. These rules are shared by class with the Simulate tiles (10.45).
    - New test: the values (Requirement 111.6).
    - Tests changed: none. `ui-tiles.test.tsx` and `ui-values-nowrap-css.test.ts` must pass unchanged.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - Changed in group 17: the hidden-answer label is not a value and wraps in small text; visible figures keep one line and 1.875rem (tasks 17.1 and 17.2, Requirement 179).
    - _Requirements: 111.1-111.6, 76.2_

  - [x] 10.38 Trade Check checks panel
    - Requirement 112.1, 112.2, 112.4 to 112.6. Change `apps/trade-checker/ui/trade-checker.css` only: the panel has the panel token, a 1px panel border, radius 1rem, padding 1.125rem and gap 0.625rem; the title is 0.8125rem in the muted token; each row is 0.875rem with tabular digits in the value column; the Show every charge button sits at the bottom of the panel, 44px tall, in the style of 10.33. The words Pass and Fail, the pass and fail shapes, the mark colours of Requirement 74.10 (`--hh-color-wrong` for Fail, `--hh-color-correct` for Pass) and the three tracks `minmax(0, 1fr) max-content max-content` on one line at every width stay as they are.
    - New test: the values (Requirement 112.6).
    - Tests changed: none. `ui-checks-list.test.tsx` and `ui-checks-list-glyph.test.tsx` stay unchanged.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 112.1, 112.2, 112.4-112.6, 74.9, 74.10_

  - [x] 10.39 Closed with no change: Fail row colour
    - Q7 = A: the Fail mark stays on `--hh-color-wrong`. `ui-checks-list-glyph.test.tsx` and Requirement 74.10 stay unchanged. Nothing is built here.

  - [x] 10.40 Trade footer look
    - Requirement 113. Change `apps/trade-checker/ui/trade-checker.css` only: footer text 0.75rem in the faint token; lines wrap with a 0.5rem gap; "Not investment advice" follows the other lines with the same gap and no right push. Every statement of Requirements 57 and 59 stays.
    - New test: the values and that no right push exists (Requirement 113.4).
    - Tests changed: none. `ui-footer-no-push-css.test.ts`, `ui-charges-footer.test.tsx` and `ui-sim-footer.test.tsx` must pass unchanged.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 113.1-113.4, 81.1_

  - [x] 10.41 Checkpoint - Ensure all tests pass, ask the user if questions arise.
    - Part 4 (Trade Check) ends here.

  - [x] 10.42 Simulate input panel
    - Requirement 114. Change `apps/trade-checker/ui/trade-checker.css` only: the note about win and loss sizes 0.8125rem in the muted token; win rate, Trades per run and Check length use the input rows of 10.32; Win size and Loss size are boxes with the field background, radius 0.625rem, padding `0.625rem 0.75rem`, weight 600 and tabular digits, in the correct colour for the win and the wrong text token for the loss, money figures only; the runs note stays plain text; no Runs input and no risk row (Changed in group 13: the read-only "Risk per trade" row is added under Loss size by task 13.2; there is still no Runs input); the Run again button is 48px tall, radius 0.75rem, orange fill, button text token, weight 600, size 1rem, at the bottom of the panel.
    - New test: the values (Requirement 114.6).
    - Tests changed: none. `ui-simulator.test.tsx`, `ui-sim-stage.test.tsx` and `ui-sim-form-state.test.tsx` stay unchanged.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 114.1-114.6, 28.1-28.6_

  - [x] 10.43 Simulate verdict card and small tombstones
    - Requirement 115.1, 115.3 to 115.7. Change `apps/trade-checker/ui/trade-checker.css`: the card has radius 1.25rem, padding 1.5rem, a 1px border `#5a2640`, gap 0.875rem and a flat background `#2a1420`; the headline is the existing verdict line in the heading face at 1.625rem, weight 600, line height 1.25; the small tombstones are 1.875rem by 2.375rem (`#4a4060` stone with a `#8d80a8` cross, as a CSS data image) with a 0.375rem gap, aligned at the base and wrapping. At most 20 stones, the "more" text above 20, no stone while the number is hidden and `aria-hidden` stay. No eyebrow, no "half the runs" line and no further sentence.
    - New test: the stone size, the gap and the markup rules (Requirement 115.7).
    - Tests changed (Requirement 119.4): `tests/trade-checker/ui-tombstone-fit.test.ts`, the case "sets no min-height of 16rem on .trade-tombstone and keeps the Simulate stone size", the pinned Simulate stone size value, changed to 1.875rem by 2.375rem, because Requirement 115.4 sets that size.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - Changed in group 17: the 1.875rem by 2.375rem stone size is replaced by about twice that size, upright and numbered (task 17.31).
    - _Requirements: 115.1, 115.3-115.7, 29.2_

  - [x] 10.44 Closed with no change: Simulate verdict card gradient
    - Q2 answered no gradient on the Simulate verdict card. The flat `#2a1420` of 10.43 stays. Nothing is built here.

  - [x] 10.45 Simulate tiles
    - Requirement 116. Change `apps/trade-checker/ui/trade-checker.css` only: the four Simulate tiles use the tile rules of 10.37 by shared class; the Bad-luck streak figure and the loss figures use the wrong text token, and the tile text names the state so colour is not the only signal; the Streak_Loss_Line keeps its place under the tiles. The four tiles stay; no deepest-drop tile. Changed in group 13: the four tiles stay four, but they are now Typical streak, Bad-luck streak, Typical deepest drop and Bad-luck drop. The "loss figures" in the wrong text token are the Bad-luck streak and Bad-luck drop figures, and the `.trade-sim-tile-loss` and `.trade-sim-tile-percent` rules go (task 13.2).
    - New test: the shared tile classes and the wrong text token on the named figures (Requirement 116.5).
    - Tests changed: none. `ui-sim-streak-figures.test.tsx` and `ui-sim-verdict.test.tsx` stay unchanged. Changed in group 13: `ui-sim-streak-figures.test.tsx` changes in task 13.2 (removed tiles) and 13.3 (shared wrapper), as those tasks name.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 116.1-116.5, 63.1_

  - [x] 10.46 Simulate histogram
    - Requirement 117. Change `apps/trade-checker/ui/streak-histogram.tsx` (SVG attributes through classes, no inline `style`) and `apps/trade-checker/ui/trade-checker.css`: the panel uses the stage token, a 1px stage border, radius 1rem and padding 1.125rem with its title 0.8125rem in the muted token; the axis line is `#3a2f52`; bars are filled `#8d80a8`; the bar of the most common streak is orange (the existing `trade-histogram-bar-top`) and the bars at and above the bad-luck streak use the wrong colour through a new class `trade-histogram-bar-bad`, decided from the summary values the component already receives (`bin.to` at least `figures.high`, no new figure). The current bar width, bar spacing, drawing box and every tick label stay. The 16-unit bar width, the 6-unit spacing and the every-third tick label are deferred and not built. The existing `trade-histogram-note` stays. The histogram fills the Card width, keeps its text summary and the position and label of each bar, hides while a revealed figure is hidden (Requirement 65), adds no annotation text and has no animation. Changed in group 13 (task 13.3): the histogram takes half the Card row where the Card content is at least 49rem wide (Requirement 155); the `viewBox` keeps its width of 320 and its existing coordinates and grows upward for one new annotation, the Bad_Luck_Label, with its own class (Requirement 156); `trade-histogram-note` stays.
    - New test: the three fills and no animation (Requirement 117.9). Bar size is not tested.
    - Tests changed (Requirement 119.4): `tests/trade-checker/ui-streak-histogram.test.tsx`, only where an assertion reads a bar class or fill, changed to the new class or fill, because Requirement 117 sets the three fills. `ui-streak-histogram-css.test.ts` must pass unchanged; if a bar class that it reads has to be renamed, the task stops and reports.
    - Stop rule: no logic, key-coverage or accessible-name test and no Protected_File changes; any other test that would need to change stops the task and is reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 117.1-117.9, 65.1-65.3, 30.1-30.6_

  - [x] 10.47 Checkpoint - Ensure all tests pass, ask the user if questions arise.
    - Part 5 (Trade Simulate) ends here.

  - [x] 10.48 Closed with no change: price-level layout helper
    - Q8: the level chart is skipped, so no helper is built. The price ladder, Requirement 73 and its tests stay unchanged.

  - [x] 10.49 Closed with no change: price levels as a level chart
    - Q8: the level chart is not built. The price ladder, Requirement 73 and `tests/trade-checker/ui-price-ladder*.test.*` stay unchanged.

  - [x] 10.50 Checkpoint - Ensure all tests pass, ask the user if questions arise.
    - Group 10 ends here. Hand checks of the look against the mockups at 360px, 768px, a laptop width and 1440px, in English and in Bengali, stay with the user (task 8). List the tasks closed with no change (10.24, 10.35, 10.39, 10.44, 10.48, 10.49) in the report. None is blocked.

  - [x] 10.51 Mockup scenery from the exact SVG files (group 10 correction)
    - Requirements 92.8 to 92.15 and 119.8 (the correction to the scenery of 10.13 to 10.19). The task number is 10.51 because 10.50 is the last number used; the task runs before the checkpoint 10.50 (see the dependency graph). The scenery is the mockup's own SVG, copied exactly, not redrawn.
    - Step 1, asset files. `skeleton/assets/scene-physics.svg` and `skeleton/assets/scene-trade.svg` are the committed source assets, UTF-8 without BOM. Each is the one scene `<svg viewBox="0 0 1440 300">` drawing with `xmlns`, no outer `style` attribute, the two RIP elements as `<path>` elements, and the fog drift CSS in a `<style>` inside the SVG with a `prefers-reduced-motion` off rule. They were first made from the mockups; the repo no longer depends on the mockup files or on a build script, and the two SVG files stay as they are.
    - Step 2, `skeleton/shell.css` (editor tools). Show the file on `.hh-scene`: the `.hh-scene--house` modifier selects `scene-physics.svg` and the base selects `scene-trade.svg`. The strip is full width, bottom-pinned, `aspect-ratio: 1440 / 300`, behind the content, `pointer-events: none`, `z-index: 0`, `margin-top: auto`, `flex: none`. Remove the old scenery images, layers and mist rules: the `--hh-scene-*` images and lists, `.hh-shell::before` and `::after`, the `hh-fog-drift` keyframes and its reduced-motion rule, `.hh-scene::after`, `.hh-scene--house::before`, the narrow-strip media blocks and the `.hh-shell` isolation. The moon, cobwebs, bats and spider do not change. `skeleton/src/ui/shell.tsx` does not change.
    - Step 3, tests. BEFORE editing, list every affected test. Delete `tests/scene-base.test.ts`, `tests/scene-fence.test.ts`, `tests/scene-house.test.ts`, `tests/scene-pumpkins.test.ts`, `tests/scene-stones.test.ts` and `tests/scene-trees.test.ts`. Add one new file `tests/scene-assets.test.ts`, which carries over the "Backdrop cobwebs" cases of `scene-base.test.ts`. Change only the scenery cases in `tests/shell-svg.test.tsx` ("every expected image is found") and `tests/ui-shell-css.test.ts` ("a narrow-window rule gives the strip a shorter image list"). Report each changed or removed assertion. If any other test must change, the task stops and reports it.
    - Step 4, finish. Run `vitest --run`, `npm run typecheck`, and a build of both apps (`npm run build -w physics` and `npm run build -w trade-checker`, or the workspace names in the `package.json` files). Report the files changed and the results, then stop.
    - Depends on 10.19 (the scenery it corrects). Runs before 10.50. Overrides the scenery drawings of 10.13 to 10.19 where they differ.
    - Every group 10 task ends with the full suite passing and the typecheck clean.
    - _Requirements: 92.8-92.15, 119.8_

  - [x] 10.54 Trade Learn tab hint lantern size
    - Requirement 122 (design subsection "Trade Learn tab hint lantern"). The task number is 10.54 because 10.53 is the last number used. This is a stand-alone repair: it depends on nothing beyond 10.53 having been done, it does not block any other task, it does not change the status of any other task, and it is not a dependency of any checkpoint task (10.50 and the others stay as they are). On the Trade Learn tab the hint lantern shows at the small shared `.hh-ghost` size (1.25rem), so it is hard to see. Make it larger inside the Learn section only.
    - Rules for this task (binding): do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never `Set-Content` or shell redirection. Change no existing test. Change no file under `skeleton` or `apps/physics`. Change no markup, no lantern image and no opacity. The working tree has uncommitted edits that must not be clobbered.
    - Step 1, check first, edit nothing yet. Before editing any code, re-check every existing test that reads `apps/trade-checker/ui/trade-checker.css` (including the whole-sheet scanners) against each declaration below, and report all conflicts at once. If there is any conflict, stop, report, and edit nothing.
    - Step 2, change only `apps/trade-checker/ui/trade-checker.css`: right after the existing `.trade-learn-section .hh-form { align-items: flex-end; }` rule and before the Streak histogram comment, add a short comment (no `order:`, no `-reverse`, no private-list words) and these two rules: `.trade-learn-section .hh-feedback__hint .hh-ghost { width: 3.5rem; height: 4.75rem; float: inline-start; }` and `.trade-learn-section .hh-feedback__hint { display: flow-root; overflow-wrap: anywhere; }`.
    - Step 3, new test file `tests/trade-checker/ui-learn-lantern-css.test.ts` (CSS text only). Hand-worked in a comment: 400px page, Card about 320px; lantern 56px + 8px margin leaves 256px for text; 3.5rem x 16 = 56px, 4.75rem x 16 = 76px. It checks: both rules with the exact values above; their placement between the `.hh-form` rule and the Streak histogram comment; that no selector matches `.hh-feedback__earlier-hint`; that `skeleton/theme.css` `.hh-ghost` is still 1.25rem; and that `apps/physics/src/physics.css` is untouched by this task.
    - Tests that must stay green, none edited: all `tests/trade-checker/ui-*css*` tests, `ui-css.test.ts`, `ui-streak-histogram-css.test.ts`, `ui-tabs-width.test.ts`, `ui-assumptions-scroll-css.test.ts`, `ui-price-ladder-columns.test.ts`, `ui-tombstone-*.test.ts`, `tests/ui-shell-css.test.ts`, `tests/ui-toggle-buttons-css.test.ts`, `tests/header-card-fit-css.test.ts`, `tests/hint-stack.test.tsx`, `tests/theme-ghost*.test.*`, `tests/trade-checker/planning-words.test.ts`.
    - Appearance-only tests that may change: none. Tests changed: none.
    - Stop rule: any existing test that would need to change stops the task and is reported.
    - Hand check for the user (not verifiable here, jsdom has no layout): the lantern is visible, and the label, the text and the level stay readable, at 400px and at a wide window, in English and in Bengali.
    - Close: full suite green, typecheck clean, then report the files changed and stop.
    - _Requirements: 122.1-122.7_

  - [x] 10.55 Check label: risk of account counts price risk only
    - Requirement 123. Files changed: `apps/trade-checker/i18n/en.json`, `apps/trade-checker/i18n/bn.json` (only the value of `trade.verdict.name.risk-of-account`; keep the key, the `needs-review` flag and any other field of that entry) and `tests/trade-checker/ui-checks-list.test.tsx` (lines 41 and 100 only, expected English label only).
    - English value: "Loss at stop, before costs". Bengali value: "স্টপে ক্ষতি (খরচের আগে)" (the existing label, a space, then "(খরচের আগে)").
    - Test edits, old to new: line 41 "Loss at stop 3.00% / 2.00% Fail" becomes "Loss at stop, before costs 3.00% / 2.00% Fail"; line 100 `toBe("Loss at stop")` becomes `toBe("Loss at stop, before costs")`. Hand-worked comment in the test: label = "Loss at stop" + ", before costs".
    - Leave `trade.output.net-stop-loss` and the other "Loss at stop" texts alone. Change no calculation and no warning limit.
    - RULES (binding): Do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never Set-Content or shell redirection. Change no calculation and no warning limit. Do not use the CSS order property or any -reverse direction. Change no key name. Do not overwrite uncommitted edits.
    - If any other test fails, stop and report.
    - Close: full suite green, typecheck clean, report each changed assertion before and after.
    - _Requirements: 123.1-123.6_
  - [x] 10.56 Price ladder result rows
    - Requirement 124. Depends on 10.55 (runs after it, one at a time). Files changed: `apps/trade-checker/ui/trade-checker.css` (ladder rules only), `apps/trade-checker/ui/price-ladder.tsx` (only add `grouped={false}` to the result `Money`; nothing else) and `tests/trade-checker/ui-price-ladder-columns.test.ts` (only the assertions named in Requirement 124.5, each with a hand-worked comment, none deleted or loosened).
    - Exact CSS: `--hh-ladder-columns: minmax(0, 1fr) max-content max-content;`. The result rule: `display: grid; grid-column: 1 / -1; grid-row: 2; grid-template-columns: subgrid; margin: 0; padding: 0; align-items: baseline;`. Then `.trade-ladder-result > .trade-currency { grid-column: 2; grid-row: 1; text-align: right; }` and `.trade-ladder-result > .trade-number { grid-column: 3; grid-row: 1; text-align: right; font-variant-numeric: tabular-nums; }`.
    - Remove the ladder's `@container (max-width: 40rem)` block. First check that the block holds only ladder rules; if it holds anything else, stop and report.
    - Do not use `order` or `-reverse`. Change no text, no shown amount and no reading order. `tests/trade-checker/ui-price-ladder.test.tsx` stays unchanged and green.
    - RULES (binding): Do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never Set-Content or shell redirection. Change no calculation and no warning limit. Do not use the CSS order property or any -reverse direction. Change no key name. Do not overwrite uncommitted edits.
    - If any other test fails, stop and report.
    - Hand check for the user (jsdom has no layout): at a wide window and at 400px, in English and in Bengali, "Profit after costs" sits under Target, "Loss after costs" under Stop, and the amounts line up with the prices.
    - Close: full suite green, typecheck clean, report each changed assertion before and after.
    - _Requirements: 124.1-124.6_

  - [x] 10.57 Checks list rows at narrow width
    - Requirement 125 (design subsection "Checks list rows at narrow width"). The task number is 10.57 because 10.56 is the last number used. Depends on 10.56 (runs after it, one at a time, before the optional checks 1.5 and 3.5 and group 7). At 400px a check row holds the name, the value and the Pass or Fail mark on one line, and a long name (Bengali especially) overlaps the value. At 40rem or less the name takes the full first line and the value and mark sit together on a second line.
    - Rules for this task (binding): do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never `Set-Content`, `Out-File` or shell redirection. Do not edit a protected file: the scan helpers, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` or the Vitest config. Do not overwrite uncommitted edits.
    - FIRST STEP, edit nothing yet: read the checks rules in `apps/trade-checker/ui/trade-checker.css` and the three test files `tests/trade-checker/ui-checks-list-glyph.test.tsx`, `tests/trade-checker/ui-footer-no-push-css.test.ts` and `tests/trade-checker/ui-price-ladder-columns.test.ts`. Report the cause before changing anything: each check is a one-line 3-track subgrid row (name in track 1, value in track 2, mark in track 3, all on row 1), so a long name shares the line with the value and the mark.
    - Change, `apps/trade-checker/ui/trade-checker.css` only: add ONE `@media (max-width: 40rem)` block right after the `.trade-check-mark.trade-check-fail > .trade-check-glyph` rule and before `.trade-sim-verdict`, with exactly these four rules: `.trade-check { row-gap: calc(var(--hh-space-unit) / 2); }`, `.trade-check > .trade-check-name { grid-column: 1 / -1; min-width: 0; overflow-wrap: anywhere; }`, `.trade-check > .trade-check-value { grid-column: 1 / 3; grid-row: 2; text-align: start; }` and `.trade-check > .trade-check-mark { grid-row: 2; }`. No `order`, no `-reverse`, no inline style, no colour literal, no `@container`. No change to the base rules, to `checks-list.tsx`, to any i18n text or to any calculation. Any CSS comment avoids the words that `tests/trade-checker/planning-words.test.ts` scans for.
    - Approved edits to existing tests (the user approved exactly these two and nothing else; each edit is narrow, deletes no case, keeps every wide-layout, footer, ladder and no-order assertion, and carries a comment saying why; report each assertion before and after):
      - `tests/trade-checker/ui-checks-list-glyph.test.tsx`, case "has no narrow-width rule or container query that moves the mark": narrow the `expect(block).not.toMatch(/@container|@media/)` assertion so it allows exactly the new block (the four exact selectors and values, compared as parsed rules) and still forbids any other `@media` or `@container` in that slice. Keep the `--hh-checks-columns` count of 1 and the base-mark-rule assertions. Check that the sibling cases in the same file that use the same slice (including "adds no colour literal in the checks block") still pass with no edit.
      - `tests/trade-checker/ui-footer-no-push-css.test.ts`, case "has no max-width 40rem block that touches the footer lines": the exact sorted selector list becomes `[".trade-check", ".trade-check > .trade-check-mark", ".trade-check > .trade-check-name", ".trade-check > .trade-check-value", ".trade-tab", ".trade-tabs"]`, in the order the test sorts them. The "no footer selector" loop stays.
    - `tests/trade-checker/ui-price-ladder-columns.test.ts` is NOT edited: the new form is `@media`, so its `@container` block stays empty. Requirement 74 criteria 9 and 11 become appearance-only for this one block (the checks row layout at 40rem or less); every other part of Requirement 74 is unchanged.
    - New test file `tests/trade-checker/ui-checks-narrow-css.test.ts`, reading the CSS text with the `cssBlocks` helper. It checks: exactly one `(max-width: 40rem)` block set for the four checks selectors, with the exact values above; the wide-layout base rules are unchanged (template declared once, name column 1 row 1, value column 2 row 1, mark column 3 row 1); no `order` and no `-reverse` in the checks rules. Hand-worked in a comment: 400px wide page, Card row about 330px; the name takes the full width on row 1; on row 2 the value "30.00% / 50.00%" takes about 120px in tracks 1 to 2 and the mark "Pass" about 60px in track 3; 120 + 60 = 180, which is at most 330, so nothing overlaps; Bengali labels wrap inside the full-width line.
    - Tests that must stay green, none else edited: all `tests/trade-checker/ui-*css*` tests, `ui-checks-list*.test.*`, `ui-price-ladder*.test.*`, `ui-tombstone-*.test.ts`, `ui-example-a11y.test.tsx` and `tests/trade-checker/planning-words.test.ts`.
    - Stop rule: if any other existing test fails, the task stops, reports the test and the assertion, and does not edit it.
    - Hand check for the user (jsdom has no layout): at 400px, in English and in Bengali, each check name is on its own line and the value and the mark sit together on the line below; at a wide window the row is one line as before.
    - Close: full suite green (`npm test`, single run) and typecheck clean (the root typecheck), both in PowerShell. Then report the files changed and each changed assertion before and after, and stop.
    - Changed in group 17: the narrow-width checks block is replaced by the two-column layout of task 17.28 (Requirement 192).
    - _Requirements: 125.1-125.7, 74.9, 74.11_

  - [x] 10.58 Run-again button fits its text
    - Requirement 126 (design subsection "Run-again button fits its text"). The task number is 10.58 because 10.57 is the last number used. Depends on 10.57 (runs after it, one at a time, before the optional checks 1.5 and 3.5 and group 7). On the Simulate streaks tab at 400px in Bengali, the Run again label wraps to two lines and the second line spills past the bottom of the button, because the rule `.trade-sim-stage button` in `apps/trade-checker/ui/trade-checker.css` sets a fixed `height: 48px` (task 10.42). The button must grow to hold every line, with equal space above and below the text, in both languages. A one-line label stays 48px tall.
    - Rules for this task (binding): do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never `Set-Content`, `Out-File` or shell redirection. Do not edit a protected file: the scan helpers, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` or the Vitest config. Do not overwrite uncommitted edits. No sub-agent may break any of these rules.
    - FIRST STEP, edit nothing yet: before editing any code, check every existing test that reads `apps/trade-checker/ui/trade-checker.css`, including the whole-sheet scanners for banned properties or values (for example `tests/ui-css.test.ts`, the tap-size tests and `planning-words.test.ts`), against each planned declaration: `min-height: 48px`, `padding-block: var(--hh-space-unit)`, and the removal of `height: 48px`. Report ALL conflicts that this task does not name, at once. If there is any, stop and edit nothing. Known and named: only `tests/trade-checker/ui-sim-input-panel-css.test.ts` reads `height` of this rule (see the approved edit below).
    - Change, `apps/trade-checker/ui/trade-checker.css` only, in the rule `.trade-sim-stage button` (the one that has `box-sizing: border-box` and `margin-top: auto`): replace `height: 48px;` with `min-height: 48px;` and add `padding-block: var(--hh-space-unit);`. Keep `box-sizing: border-box`, `border: 0` and every other declaration. No change to text, markup, logic or i18n, no `order`, no `-reverse`, no inline style, no colour literal. Any CSS comment avoids the words that `tests/trade-checker/planning-words.test.ts` scans for.
    - Approved edit to an existing test (the user approved exactly this one and nothing else; it is narrow, deletes no case, keeps every other assertion, and carries a comment saying why; report the assertion before and after): `tests/trade-checker/ui-sim-input-panel-css.test.ts`, case "styles Run again 48px tall, radius 0.75rem, orange fill, button text token, 600, 1rem, at the bottom (114.5)": `expect(button.get("height")).toBe("48px");` becomes `expect(button.get("min-height")).toBe("48px");` followed by `expect(button.has("height")).toBe(false);`. The header comment line "Button 48px tall (3rem x 16px)" becomes "Button at least 48px tall (3rem x 16px)". If the FIRST STEP finds any other test that pins this height, it is not covered by this approval: stop and report it.
    - New test file `tests/trade-checker/ui-sim-rerun-fit-css.test.ts`, reading the CSS text with the `cssBlocks` helper (as `ui-sim-input-panel-css.test.ts` does). It checks, for the non-media rule `.trade-sim-stage button`: `min-height` is `48px`; there is no `height` declaration; `padding-block` is `var(--hh-space-unit)` and no `padding-top` or `padding-bottom` is set on the rule; `box-sizing` is `border-box`; the rule has no `order`. Hand-worked in a comment: one line = line-height + 2 x padding-block + 2 x border. With text 1rem = 16px, a normal line height of about 19px, padding-block 0.5rem = 8px and border 0: 19 + 16 + 0 = 35px, which is below the 48px minimum, so the one-line button is 48px, as now. Two Bengali lines add one more line height: 38 + 16 + 0 = 54px, which is above 48px, so the button grows to 54px and the text keeps 8px above and below.
    - Tests that must stay green, none else edited: `tests/trade-checker/ui-sim-input-panel-css.test.ts` (with the one approved edit), all `tests/trade-checker/ui-*css*` tests, `tests/ui-css.test.ts`, the tap-size tests (the button stays at least 44px), `tests/ui-shell-css.test.ts` and `tests/trade-checker/planning-words.test.ts`.
    - Stop rule: if any other existing test fails, the task stops, reports the test and the assertion, and does not edit it.
    - Hand check for the user (jsdom has no layout): at 400px, in Bengali and in English, on the Simulate streaks tab, the Run again label sits inside the button with equal space above and below, also when the Bengali label wraps to two lines; with a one-line label the button looks as before (48px tall). This cannot be verified without running the app.
    - Close: full suite green (`npm test`, single run) and typecheck clean (the root typecheck), both in PowerShell. Then report the files changed and each changed assertion before and after, and stop.
    - _Requirements: 126.1-126.7_

  - [x] 10.59 Run again button at the bottom of the left panel
    - Requirement 127 (design subsection "Run again button at the bottom of the left panel"). Depends on 10.58 (runs after it, one at a time, before the optional checks 1.5 and 3.5 and group 7; if 10.58 is skipped or stopped, this task still runs after it). Appearance only, English and Bengali, 400px and 1440px. When the two Simulate panels sit side by side (1440px), the Run again button must sit at the bottom of the left panel, one panel padding (1.5rem = 24px) above the panel's bottom edge. When they are stacked (400px) it stays where it is. This is the intent of Requirement 114 criterion 5, which is not met today.
    - Rules for this task (binding): do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never `Set-Content`, `Out-File` or shell redirection. Do not edit a protected file: the scan helpers, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` or the Vitest config. Do not overwrite uncommitted edits. No sub-agent may break any of these rules. NO existing test may be edited by this task, and there is no approved edit. Before editing any code, check every existing test that reads the files this task changes, including generic tests that scan every CSS rule for banned properties or values, and check each planned declaration against them. If this task would need an existing test changed, do not change the test or this task's code: report all its conflicts, skip the task and go on to the next task (10.60).
    - FIRST STEP, edit nothing yet, part 1 (cause): find and report why the current rule and its passing test did not achieve Requirement 114 criterion 5. Read `apps/trade-checker/ui/trade-checker.css` (`.trade-sim-stage`, `.trade-sim-stage button`, `.hh-shell__stage` and `.hh-shell__body` in `skeleton/shell.css`) and `tests/trade-checker/ui-sim-input-panel-css.test.ts`. Report the cause in plain words (the design's likely cause: `margin-top: auto` on the button only works in a flex column that is taller than its content, but `.trade-sim-stage` is a flex item of the Stage panel with `flex: 0 1 auto`, so it is exactly as tall as its content and has no free space; the 114.5 case only checks that the button rule contains `margin-top: auto` and never checks the parent rule). Confirm or correct this from the real CSS. Record the cause in the new test file's header comment and in the final report, before any code change.
    - FIRST STEP, part 2 (conflicts): check every existing test that reads `apps/trade-checker/ui/trade-checker.css` or `skeleton/shell.css`, including the whole-sheet scanners (for example `tests/ui-css.test.ts`, the tap-size tests, `tests/ui-shell-css.test.ts` and `planning-words.test.ts`), plus `ui-sim-input-panel-css.test.ts`, `ui-sim-rerun-fit-css.test.ts` and `ui-sim-stage.test.tsx`, against the planned declaration `flex: 1 1 auto`. Report ALL conflicts at once. If there is any, edit nothing, skip the task and go on to 10.60.
    - Change, `apps/trade-checker/ui/trade-checker.css` only (unless the cause in part 1 shows the fix belongs in another rule of the same file): add one rule `.hh-shell__stage > .trade-sim-stage { flex: 1 1 auto; }`, so the inner column fills the Stage panel, the free space is inside it, and the existing `margin-top: auto` moves the button to the bottom. Keep every declaration of the `.trade-sim-stage button` rule, including `min-height: 48px` and `padding-block: var(--hh-space-unit)` from task 10.58 (Requirement 127 criterion 4). No change to text, markup, logic or i18n, no `order`, no `-reverse`, no inline style, no colour literal. Any CSS comment avoids the words that `tests/trade-checker/planning-words.test.ts` scans for.
    - New test file `tests/trade-checker/ui-sim-run-again-bottom-css.test.ts`, reading the CSS text with the `cssBlocks` helper. It checks the parent layout rules, not only the button: `.hh-shell__body` (`display: flex`, `flex-wrap: wrap`, `align-items: stretch`), `.hh-shell__stage` (`display: flex`, `flex-direction: column`), `.trade-sim-stage` (flex column), the new `.hh-shell__stage > .trade-sim-stage` rule (grows: `flex` starts with `1`), the button's `margin-top: auto`, the 10.58 declarations still present (`min-height: 48px`, `padding-block`, no `height`), and that none of these rules has `order` or a `-reverse` direction. Hand-worked in a comment: at 1440px the shell is min(1376, 1440 - 2 x 32) = 1376px; Stage 380 + gap 24 + Card 620 = 1024px, so 1376 - 1024 = 352px is free and the panels sit side by side; at 400px the shell is 400 - 2 x 16 = 368px and 1024 > 368, so the row wraps, the Stage is its own row, its height is its content height, there is no free space and the button stays where it is. At 1440px the Stage panel is stretched to the Card height, so the free space inside `.trade-sim-stage` pushes the button down and the gap below it is the Stage padding, 1.5rem = 24px.
    - Tests that must stay green, none edited: `ui-sim-input-panel-css.test.ts`, `ui-sim-rerun-fit-css.test.ts`, `ui-sim-stage.test.tsx`, all `tests/trade-checker/ui-*css*` tests, `tests/ui-css.test.ts`, the tap-size tests, `tests/ui-shell-css.test.ts` and `tests/trade-checker/planning-words.test.ts`.
    - Stop rule: if any existing test fails after the change, the task stops, reports the test and the assertion, does not edit it, and the task's own code change is left out (report it as skipped).
    - Hand check for the user (jsdom has no layout, and the new test reads CSS text only): at 1440px and at 400px, in English and in Bengali, on the Simulate streaks tab, the button sits at the bottom of the left panel, 24px above its bottom edge, when the panels are side by side, and is unchanged when they stack. This cannot be verified without running the app.
    - Close: run the full suite (`npm test`, single run) and the root typecheck, both in PowerShell. Report the files changed, the cause found in the first step and any conflicts, and stop.
    - _Requirements: 127.1-127.9_

  - [x] 10.60 Tile labels in normal case
    - Requirement 128 (design subsection "Tile labels in normal case"). Depends on 10.59 (runs after it, one at a time, before the optional checks 1.5 and 3.5 and group 7; if 10.59 is skipped or stopped, this task still runs after it). Appearance only, English and Bengali, 400px and 1440px. The labels on the Check tiles and the Simulate tiles show in normal case with normal spacing, as `design-ref/trade-check.html` and `design-ref/trade-simulate.html` show (13px, no uppercase, no extra spacing).
    - Rules for this task (binding): do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never `Set-Content`, `Out-File` or shell redirection. Do not edit a protected file: the scan helpers, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` or the Vitest config. Do not overwrite uncommitted edits. No sub-agent may break any of these rules. NO existing test may be edited by this task, and there is no approved edit. Before editing any code, check every existing test that reads the files this task changes, including generic tests that scan every CSS rule for banned properties or values, and check each planned declaration against them. If this task would need an existing test changed, do not change the test or this task's code: report all its conflicts, skip the task and go on to the next task (10.61).
    - FIRST STEP, edit nothing yet: check every existing test that reads `apps/trade-checker/ui/trade-checker.css`, including the whole-sheet scanners and `planning-words.test.ts`, against the planned change (removing `text-transform: uppercase` and `letter-spacing: 0.08em` from the tile label rule). In particular check `ui-tiles-css.test.ts`, `ui-sim-tiles-css.test.ts` and every test of Requirement 111 or Requirement 116 for any assertion that requires uppercase or letter spacing on the tile labels (Requirement 128 criterion 6). Keep `ui-verdict-card-css.test.ts` and the `.trade-verdict` rule in mind: the verdict line is not a tile label and stays uppercase. Report ALL conflicts at once. If there is any, edit nothing, report the test and the assertion, skip the task and go on to 10.61.
    - Change, `apps/trade-checker/ui/trade-checker.css` only, in the shared rule `.trade-tile-title, .trade-sim-tile-title` (about lines 834 to 842): remove the declarations `text-transform: uppercase;` and `letter-spacing: 0.08em;`. Keep `font-size: 0.8125rem` (0.8125 x 16 = 13px) and `color: var(--hh-color-muted-text)`, and keep both class names in the selector list (Requirement 116.1). Do not touch `.trade-verdict` or the graveyard heading. No change to text, markup, logic or i18n, no `order`, no `-reverse`, no inline style, no colour literal. Any CSS comment avoids the words that `planning-words.test.ts` scans for.
    - New test file `tests/trade-checker/ui-tile-label-case-css.test.ts`, reading the CSS text with the `cssBlocks` helper. It collects every rule whose selector list contains `.trade-tile-title` or `.trade-sim-tile-title`, and the rules of their parents (`.trade-tile`, `.trade-sim-tile`, `.trade-tiles`, `.trade-sim-tiles`, `.hh-shell__card`, `.hh-root`), including rules inside media and container blocks. It checks that none sets `text-transform` other than `none` (or sets none), and none sets `letter-spacing` other than `0`, `normal` or absent; that the shared label rule still lists both classes; and that `font-size` is `0.8125rem`. Hand-worked in a comment: 0.8125 x 16 = 13px; the old `letter-spacing: 0.08em` = 0.08 x 13 = 1.04px of extra space after every letter, and after the change it is 0, so a label such as "Risk" is drawn as "Risk", not "R I S K" with gaps and capitals.
    - Tests that must stay green, none edited: `ui-tiles-css.test.ts`, `ui-sim-tiles-css.test.ts`, `ui-verdict-card-css.test.ts`, all `tests/trade-checker/ui-*css*` tests, `tests/ui-css.test.ts`, the tap-size tests, `tests/ui-shell-css.test.ts` and `tests/trade-checker/planning-words.test.ts`.
    - Stop rule: if any existing test fails after the change, the task stops, reports the test and the assertion, does not edit it, and the task's own code change is left out (report it as skipped).
    - Hand check for the user (jsdom has no layout, and the new test reads CSS text only): at 1440px and at 400px, in English and in Bengali, the labels on the Check tiles and the Simulate tiles show in normal case with normal spacing. This cannot be verified without running the app.
    - Close: run the full suite (`npm test`, single run) and the root typecheck, both in PowerShell. Report the files changed and any conflicts, and stop.
    - _Requirements: 128.1-128.8_

  - [x] 10.61 Histogram text no larger than 14px at 1440px
    - Requirement 129 (design subsection "Histogram text no larger than 14px at 1440px"). Depends on 10.60 (runs after it, one at a time, before the optional checks 1.5 and 3.5 and group 7; if 10.60 is skipped or stopped, this task still runs after it). Appearance only, English and Bengali, 400px and 1440px. The peak label (`.trade-histogram-note`), the tick numbers (`.trade-histogram-tick`) and the axis title (`.trade-histogram-axis`) must look no larger than 14px at 1440px and no smaller than now at 400px. On-screen size = font size x SVG width / viewBox width.
    - Rules for this task (binding): do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never `Set-Content`, `Out-File` or shell redirection. Do not edit a protected file: the scan helpers, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` or the Vitest config. Do not overwrite uncommitted edits. No sub-agent may break any of these rules. NO existing test may be edited by this task, and there is no approved edit. Before editing any code, check every existing test that reads the files this task changes, including generic tests that scan every CSS rule for banned properties or values, and check each planned declaration against them. If this task would need an existing test changed, do not change the test or this task's code: report all its conflicts, skip the task and go on to the next task (10.62).
    - FIRST STEP, edit nothing yet: check every existing test that reads `apps/trade-checker/ui/trade-checker.css`, including `ui-streak-histogram-css.test.ts`, `ui-streak-histogram-fills-css.test.ts`, the whole-sheet scanners (`tests/ui-css.test.ts`, the tap-size tests), `planning-words.test.ts` and any test that scans `@container` blocks, against each planned declaration (the new `font-size` values in a `@container` block on the Card). Re-read `streak-histogram.tsx` to confirm the viewBox width (the design says 320, not 400, so the requirement's 400 is a correction) and the real font size (the design says 11px). Report ALL conflicts at once. If there is any, or if CSS cannot do it, edit nothing, report, skip the task and go on to 10.62.
    - Width arithmetic (the task and the test comment both show every step). At 1440px: shell = min(1376, 1440 - 2 x 32) = 1376px; free space in the row = 1376 - (380 Stage + 24 gap + 620 Card basis) = 352px, shared 1 : 2, so the Card = 620 + 234.67 = 854.67px; Card content = 854.67 - 2 x 1 border - 2 x 24 padding = 804.67px; the histogram box has a 1px border and 18px padding, so the SVG = 804.67 - 2 - 36 = 766.67px; scale = 766.67 / 320 = 2.396; today 11 x 2.396 = 26.4px; for at most 14px the font size must be at most 14 / 2.396 = 5.84, so 5.8 gives 13.9px. At 400px: shell = min(1376, 400 - 2 x 16) = 368px; the panels wrap, so the Card = 368px; content = 368 - 2 - 48 = 318px; SVG = 318 - 2 - 36 = 280px; scale = 280 / 320 = 0.875; today 11 x 0.875 = 9.6px, so 400px must keep font size 11 or more. One fixed size cannot meet both (5.8 x 0.875 = 5.1px at 400px), so use a container query on the Card (already `container-type: inline-size`): the base rule keeps 11px, and bands lower it, using on-screen = F x (C - 38) / 320 with C the Card content width. Choose the band edges and sizes from this formula, for example F = 7.4 from 28rem to 40rem (7.4 x 410 / 320 = 9.5px at 448px, 7.4 x 602 / 320 = 13.9px at 640px) and F = 5.8 from 40rem (13.9px at 1440px where C = 804.67). Report the in-between case: a stacked Card at about 1000px has C near 886px, SVG 848px, and F = 5.8 gives 15.4px; do not widen the scope.
    - Change, `apps/trade-checker/ui/trade-checker.css` only: add the container-query band rules for the shared rule that sets `font-size: 11px` on `.trade-histogram-note`, `.trade-histogram-tick` and `.trade-histogram-axis` (about line 1108), with the values worked out above. Keep `WIDTH`, `HEIGHT`, the viewBox, bar width and share, tick choice, the box padding and the Card width. `streak-histogram.tsx` is not edited. Changed in group 13 (task 13.3): `HEIGHT` and the `viewBox` minimum y change (the box grows upward, width stays 320), and the histogram panel is half the Card row from 49rem, so the "full Card width" model of this task is replaced; the limits (at most 14px at 1440px, at least 9.6px at 400px) stay. No change to text, markup, numbers, logic or i18n, no `order`, no `-reverse`, no inline style, no colour literal. Any CSS comment avoids the words that `planning-words.test.ts` scans for.
    - New test file `tests/trade-checker/ui-histogram-text-size-css.test.ts`, reading the CSS text with the `cssBlocks` helper. (Changed in group 13: task 13.3 changes this test's literal `viewBox={`0 0 ${WIDTH} ${HEIGHT}`}` assertion and its full-Card-width model, as Requirement 160.4 allows.) It reads the viewBox width (320) from the TSX source, the base and band font sizes from the CSS text, and the parent layout rules: `.hh-shell` width (`min(86rem, calc(100vw - 2 * var(--hh-shell-side)))`), `--hh-shell-side` (2rem, and 1rem at the narrow width), the Trade Stage and Card bases and grow, `container-type: inline-size` on `.hh-shell__card`, the Card padding and border, the histogram box padding and border, and `.trade-histogram-svg { width: 100% }`. It computes the on-screen size at 1440px (at most 14) and at 400px (at least 9.6), with every step of the arithmetic above written in a comment, and checks that no rule has `order` or a `-reverse` direction.
    - Tests that must stay green, none edited: `ui-streak-histogram-css.test.ts`, `ui-streak-histogram-fills-css.test.ts`, all `tests/trade-checker/ui-*css*` tests, `tests/ui-css.test.ts`, the tap-size tests, `tests/ui-shell-css.test.ts` and `tests/trade-checker/planning-words.test.ts`.
    - Stop rule: if any existing test fails after the change, the task stops, reports the test and the assertion, does not edit it, and the task's own code change is left out (report it as skipped).
    - Hand check for the user (jsdom has no layout, and the new test reads CSS text only): at 1440px and at 400px, in English and in Bengali, the chart text looks no larger than 14px at 1440px and no smaller than now at 400px, and the bars, ticks and Card width are unchanged. This cannot be verified without running the app.
    - Close: run the full suite (`npm test`, single run) and the root typecheck, both in PowerShell. Report the files changed, the corrections to the requirement and the in-between case, and stop.
    - _Requirements: 129.1-129.9_

  - [x] 10.62 Physics counter line at wide width
    - Requirement 130 (design subsection "Physics counter line at wide width"). Depends on 10.61 (runs after it, one at a time, before the optional checks 1.5 and 3.5 and group 7; if 10.61 is skipped or stopped, this task still runs after it). Appearance only, English and Bengali, 400px and 1440px. At 1440px the counter and step position sit at the left, and the tries text and candles at the right, of one line. At narrow width the line wraps with no overflow. DOM order stays as it is, and the task adds no `order` property and no `-reverse` direction (the existing `order` values stay).
    - Rules for this task (binding): do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never `Set-Content`, `Out-File` or shell redirection. Do not edit a protected file: the scan helpers, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` or the Vitest config. Do not overwrite uncommitted edits. No sub-agent may break any of these rules. NO existing test may be edited by this task, and there is no approved edit. Before editing any code, check every existing test that reads the files this task changes, including generic tests that scan every CSS rule for banned properties or values, and check each planned declaration against them. If this task would need an existing test changed, do not change the test or this task's code: report all its conflicts, skip the task and go on to the next task (10.63).
    - FIRST STEP, edit nothing yet: check every existing test that reads `apps/physics/src/physics.css` (the stylesheet is there, not in a `ui` folder), including `candle-line-css.test.ts`, `header-card-fit-css.test.ts`, the whole-sheet scanners and `planning-words.test.ts`, against each planned declaration. These two tests look for the first `@container` block with `42rem` and check its break item, so the existing 42rem block must stay unchanged. Re-read the rules `.hh-physics-practise`, `.hh-practise`, `.hh-budget`, the candles and the `@container (max-width: 42rem)` block to confirm the cause: the 42rem (672px) block adds a full-width `::before` break item and sets `margin-inline-start: 0` on `.hh-budget`, and the Card content at 1440px is below 672px, so the right group wraps under the left group. Report ALL conflicts at once. If there is any, or if the threshold cannot be reached without editing those tests, edit nothing, report, skip the task and go on to 10.63.
    - Width arithmetic (the task and the test comment both show every step). At 1440px: shell = min(1376, 1440 - 2 x 32) = 1376px; Physics Stage basis 560 + gap 24 + Card basis 420 = 1004px; free space = 1376 - 1004 = 372px, shared 1 : 1, so the Card = 420 + 186 = 606px; Card content = 606 - 2 x 1 border - 2 x 28 padding (1.75rem) = 548px. At 400px: shell = 400 - 2 x 16 = 368px; the Card = 368px; content = 368 - 2 - 56 = 310px. Fit check: left group about 13rem = 208px; right group = tries text about 10.5rem = 168px + 10px gap + candles at 22px each (8 candles = 176px, 5 candles = 110px); total about 208 + 168 + 10 + 176 = 562px for 8 candles and 496px for 5, against 548px of content. Measure the real widths, choose the threshold from them (548px must be at or above it, 310px below it), and report any case (such as eight candles in Bengali) that cannot fit one line.
    - Change, `apps/physics/src/physics.css` only: keep the existing 42rem block as it is. Add a later block `@container (min-width: <measured>rem)` that sets `.hh-physics-practise::before { display: none; }` and `.hh-budget { margin-inline-start: auto; }` (the later block wins at equal specificity). Update the old comment that says the groups stack "at every width from 360px to 1400px" so that it matches. No new `order`, no `-reverse`, no change to text, markup, logic or i18n, no inline style, no colour literal. Any CSS comment avoids the words that `planning-words.test.ts` scans for.
    - New test file `tests/physics/counter-line-wide-css.test.ts`, reading the CSS text with the `cssBlocks` helper. It checks the line rule `.hh-physics-practise` (`display: flex`, `flex-wrap: wrap`, `column-gap`), `.hh-practise { display: contents }`, `.hh-budget` (`margin-inline-start: auto`, `white-space: nowrap`), the Card container (`container-type: inline-size` on `.hh-shell__card`), the shell bases (35rem, 26.25rem), the existing 42rem block still present, and the new block's threshold against the arithmetic above (548px at 1440px is at or above the threshold, 310px at 400px is below it). The new block has no `order` and no `-reverse`. The arithmetic is written out in a comment.
    - Tests that must stay green, none edited: `candle-line-css.test.ts`, `header-card-fit-css.test.ts`, all other `tests/physics/*css*` tests, `tests/ui-css.test.ts`, the tap-size tests, `tests/ui-shell-css.test.ts` and `tests/trade-checker/planning-words.test.ts`.
    - Stop rule: if any existing test fails after the change, the task stops, reports the test and the assertion, does not edit it, and the task's own code change is left out (report it as skipped).
    - Hand check for the user (jsdom has no layout, and the new test reads CSS text only): at 1440px and at 400px, in English and in Bengali, the counter and step position sit at the left and the tries text and candles at the right at 1440px, and the line wraps without overflow at 400px. This cannot be verified without running the app.
    - Close: run the full suite (`npm test`, single run) and the root typecheck, both in PowerShell. Report the files changed, the threshold chosen and any case that cannot fit, and stop.
    - _Requirements: 130.1-130.7_

  - [x] 10.63 Check tombstone beside the headline
    - Requirement 131 (design subsection "Check tombstone beside the headline"). Depends on 10.62 (runs after it, one at a time, before the optional checks 1.5 and 3.5 and group 7; if 10.62 is skipped or stopped, this task still runs after it). Appearance only, English and Bengali, 400px and 1440px. At 40rem or wider, the tombstone drawing of the first Check card sits to the left of the headline, the warning name and the main marker. Below 40rem the card stays as it is. DOM order stays as it is, with no `order` property and no `-reverse` direction.
    - Rules for this task (binding): do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never `Set-Content`, `Out-File` or shell redirection. Do not edit a protected file: the scan helpers, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` or the Vitest config. Do not overwrite uncommitted edits. No sub-agent may break any of these rules. NO existing test may be edited by this task, and there is no approved edit. Before editing any code, check every existing test that reads the files this task changes, including generic tests that scan every CSS rule for banned properties or values, and check each planned declaration against them. If this task would need an existing test changed, do not change the test or this task's code: report all its conflicts, skip the task and stop at the end of group 10 (there is no next task in this group).
    - FIRST STEP, edit nothing yet: check every existing test that reads `apps/trade-checker/ui/trade-checker.css`, including `ui-verdict-card-css.test.ts`, `ui-verdict-drawing-css.test.ts`, the Requirement 125 checks-list tests, the whole-sheet scanners (`tests/ui-css.test.ts`, the tap-size tests), the tests that scan `@media` blocks, and `planning-words.test.ts`, against each planned declaration. In particular check whether any test asserts that the first card has no `grid-template-columns`, or that no `@media` block follows the mark rules, or that `grid-row`, `grid-column` or `align-self` are absent from the mark. Re-read `warnings-panel.tsx` to confirm the DOM order: mark, the explanation text (an anonymous grid item), the name `span`, the main `strong` (when shown). Report ALL conflicts at once. If there is any, edit nothing, report, and skip the task.
    - Width arithmetic (the task and the test comment both show every step). At 1440px: Card content = 804.67px (see task 10.61); the first card's inner width = 804.67 - 2 (border 1px) - 48 (padding 1.5rem) = 754.67px; column 1 = 64px (4rem), gap = 20px (1.25rem), so the text column = 754.67 - 64 - 20 = 670.67px. At 640px (the threshold): shell = 640 - 2 x 16 = 608px; Card content = 608 - 2 - 48 = 558px; inner width = 558 - 2 - 48 = 508px; text column = 508 - 64 - 20 = 424px, so the text still has room. At 400px the block does not apply: the card is 400 - 32 - 2 - 48 - 2 - 48 = 268px wide and stacked as now.
    - Change, `apps/trade-checker/ui/trade-checker.css` only: one `@media (min-width: 40rem)` block, placed after the mark rules (after `.trade-tombstone-mark::before { content: none; }`). Inside it, `.trade-tombstones > .trade-tombstone:first-child` gets `grid-template-columns: auto minmax(0, 1fr); column-gap: 1.25rem;`, and `.trade-tombstones > .trade-tombstone:first-child > .trade-tombstone-mark` gets `grid-column: 1; grid-row: 1 / span 3; align-self: start;`. Auto-placement puts the other items in column 2, rows 1 to 3, in DOM order. Nothing outside the block changes, so below 40rem the card stays stacked. No `order`, no `-reverse`, no change to text, markup, logic or i18n, no inline style, no colour literal. Any CSS comment avoids the words that `planning-words.test.ts` scans for.
    - New test file `tests/trade-checker/ui-verdict-card-side-css.test.ts`, reading the CSS text with the `cssBlocks` helper. It checks that the new rules sit inside `@media (min-width: 40rem)` and nowhere else; the card layout rule (`display: grid`, the two-column template `auto minmax(0, 1fr)`, `column-gap`); the mark placement (`grid-column: 1`, `grid-row: 1 / span 3`, `align-self: start`); the parent rules the result depends on: the base card rule (`display: grid`, `grid-column: 1 / -1`), the base mark rule (`display: block`, `width: 4rem`), the `.trade-tombstones` container, and the `.hh-shell__card` container (`container-type: inline-size`); and that the file has no `order` and no `-reverse` in these rules. The arithmetic above is written out in a comment.
    - Tests that must stay green, none edited: `ui-verdict-card-css.test.ts`, `ui-verdict-drawing-css.test.ts`, the Requirement 125 checks-list tests, all `tests/trade-checker/ui-*css*` tests, `tests/ui-css.test.ts`, the tap-size tests, `tests/ui-shell-css.test.ts` and `tests/trade-checker/planning-words.test.ts`.
    - Stop rule: if any existing test fails after the change, the task stops, reports the test and the assertion, does not edit it, and the task's own code change is left out (report it as skipped).
    - Hand check for the user (jsdom has no layout, and the new test reads CSS text only): at 1440px and at 400px, in English and in Bengali, the drawing sits left of the headline, warning name and main marker at 1440px, and the card is unchanged at 400px. This cannot be verified without running the app.
    - Close: run the full suite (`npm test`, single run) and the root typecheck, both in PowerShell. Report the files changed and any conflicts, and stop.
    - _Requirements: 131.1-131.8_
- [x] 11. Trade Check tab matched to the mockup
  - Group 11 (Requirements 132 to 145, design section "Group 11: Trade Check mockup match") runs after group 10 and before the optional checks 1.5 and 3.5 and groups 7 and 8. It changes layout, look and markup of the Trade checker Check tab only, and builds the price level chart and every control the mockup shows from numbers the app already calculates.
  - Source of truth: `design-ref/trade-check.html` and `design-ref/trade-check.png` (1440 by 1080). Whoever carries out a group 11 task must be given both paths and must read the matching rows of the difference table in `requirements.md` (group 11 introduction note) and the design section first.
  - Evidence limit: the running app was not compared with the mockup. Every look criterion has a CSS-text or markup test, and the visual comparison at 1440px and 400px, in English and in Bengali, stays a hand check for the user (task 8).
  - Rules for group 11 (they add to "Rules for every task", and each task repeats them):
    - Do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never `Set-Content`, `Out-File` or redirection.
    - Changed in group 13: the "change nothing under `apps/trade-checker/src`" rule of groups 11 and 11.x follow-ups held for group 11 only; group 13 adds one new file there (Requirement 150).
    - Change nothing under `apps/trade-checker/src`, no calculation, no formula, no rounding. Change no logic test, no key-coverage test, no accessible-name test and no Protected_File (`scan.ts`, `app-scan.ts`, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` file, the Vitest config).
    - No CSS `order` and no `-reverse` direction, no inline `style`, no colour literal outside a rule that defines a Theme_Token or a stone drawing, no dependency, no external image or font. The bottom scenery, bats, moon and cobwebs do not change.
    - New text goes in `trade.*` keys, English as a plain string and Bengali as `{ text, review: "needs-review" }` through the editor tool only (UTF-8, no byte-order mark), addressing the reader as আপনি. Add no `ui.` key. Copy no mockup sentence that reads as advice; keep the app's example numbers.
    - A task may change only the appearance-only tests it names (layout, appearance, markup structure or DOM order), each with the assertion before and after and the reason. Tests of numbers on screen, `textContent` of values and names, hidden-answer behaviour and the too-tight verdict pass unchanged.
    - If a task needs something that these rules do not allow, or an unnamed existing test would have to change, the task skips that part, says why, and reports the test and the assertion.
    - Every task ends with the full suite green (`npm test`, single run, PowerShell) and the typecheck clean, and reports each changed test assertion before and after.

  - [x] 11.1 Header tabs: unselected tab without border
    - Requirement 134 and difference table rows 3 to 11. Change `apps/trade-checker/ui/trade-checker.css` only: the unselected `.trade-tab` has `border: 0`, a transparent background, the control text token, weight 500 and size 0.9375rem, with the same radius and padding as the selected tab. The selected tab keeps the primary fill, the button text colour, weight 600 and `min-height` 44px; text stays at least 14px; `.trade-tabs` keeps `width: fit-content`, `max-width: 100%`, `box-sizing: border-box` and the 0.875rem radius. The "✓ " mark stays an `aria-hidden` element.
    - New test `tests/trade-checker/ui-tabs-borderless-css.test.ts`: unselected values, selected values kept, rows 7 to 11 values (assert each, mockup value in a comment, Requirement 133 criterion 2), no `order`, no `-reverse`.
    - Tests that may change (appearance only): `tests/trade-checker/ui-tab-bar-one-line-css.test.ts` and `ui-narrow-tabs-footer-css.test.ts`, only the assertions that require the unselected tab to have `var(--hh-border-width) solid var(--hh-color-border)` and a token background (reason: Requirement 134.2). Must stay green: `ui-tabs-width.test.ts`, `ui-tabs.test.tsx`, `ui-market-toggle.test.tsx`, `tests/ui-shell-css.test.ts`.
    - Binding rules: do not commit, push, check out, restore, reset, clean or stash; edit files with the editor tool only, never Set-Content, Out-File or redirection; change nothing under `apps/trade-checker/src`, no calculation, no logic test, no key-coverage test, no accessible-name test, no protected file (scan.ts, app-scan.ts, keys.test.ts, rate-literals.test.ts, rounding-scan.test.ts, planning-words.test.ts, any tsconfig, the Vitest config); no CSS order, no -reverse; new text in English and Bengali (Bengali needs-review); if the task needs something not allowed, skip it and say why. Give whoever does the task `design-ref/trade-check.html` and `design-ref/trade-check.png`.
    - Close: full suite green, typecheck clean, report each changed test assertion before and after.
    - _Requirements: 134.1-134.7, 133.2_

  - [x] 11.2 Chip row pills in the Stage
    - Requirement 135 criteria 1 to 4 and 13, difference table rows 14 and 15. Change `apps/trade-checker/ui/market-toggle.tsx`: add the optional prop `part` (`"market"`, `"chips"` or `"both"`, default `"both"`, so the existing output and `ui-market-toggle.test.tsx` are unchanged). Change `trade-app.tsx`: the Header passes `part="market"`; the Stage chip row renders `part="chips"` followed by two plain `span.trade-pill` elements "Delivery (CNC)" and "Zerodha", only under an India profile. Read `trade-footer.tsx` first for the existing keys of those two texts; add a `trade.*` key only if none exists. Under the US profile the row shows no Stock or ETF pill. Change `trade-checker.css`: pills with padding 0.5rem 0.75rem, radius 999px, chip background token, 0.8125rem, gap 0.5rem, wrapping; the selected pill has a 1px primary border and keeps its selection mark; button pills keep `min-height` and `min-width` 44px. The footer text of "Delivery (CNC)" and "Zerodha" stays.
    - New tests (new files): `part` renders only the requested group; India shows Stock, ETF, Delivery (CNC), Zerodha in that order; US shows none of the four; pill CSS values.
    - Tests that may change (appearance, markup structure): tests that look for the Stock and ETF buttons inside the Header (reason: they move to the Stage). Must stay green: `ui-market-toggle.test.tsx` (default `part`), `ui-inputs.test.tsx`, `ui-charges-footer.test.tsx`.
    - Binding rules: do not commit, push, check out, restore, reset, clean or stash; edit files with the editor tool only, never Set-Content, Out-File or redirection; change nothing under `apps/trade-checker/src`, no calculation, no logic test, no key-coverage test, no accessible-name test, no protected file (scan.ts, app-scan.ts, keys.test.ts, rate-literals.test.ts, rounding-scan.test.ts, planning-words.test.ts, any tsconfig, the Vitest config); no CSS order, no -reverse; new text in English and Bengali (Bengali needs-review); if the task needs something not allowed, skip it and say why. Give whoever does the task `design-ref/trade-check.html` and `design-ref/trade-check.png`.
    - Close: full suite green, typecheck clean, report each changed test assertion before and after.
    - _Requirements: 135.2-135.4, 135.13, 135.14, 109.1_

  - [x] 11.3 Price rows with the currency symbol inside the box
    - Requirement 135 criteria 5 and 6, difference table rows 16 to 19. FIRST read `fields.tsx` and `position-inputs.tsx` and report how each row is built. Change those files and `trade-checker.css`: each price row is a flex row with the label at the left (0.875rem, control text token) and `span.trade-field-box` at the right (130px wide, min-height 44px, padding 0 12px, radius 0.625rem, 1px control border, field background, text right-aligned, weight 600, 1rem, tabular digits). Inside the box, a new empty-text `span.trade-field-symbol` with `aria-hidden="true"` shows the existing currency symbol string of the profile before the input. The input keeps its element, type, `inputMode`, `onChange`, typed text and accessible name. Rows wrap with the label above the box when the width is short. Helper lines under Stop-loss and Target stay 0.75rem faint.
    - New tests (new files): the symbol is `aria-hidden`; typed text, parsed value and accessible name of each price input are the same with the symbol; CSS values. Hand-worked comment: a 360px Card of about 320px wide leaves 320 - 130 = 190px for the label.
    - Tests that may change (appearance, markup structure): tests that read the row structure (class names or DOM nesting) only; every value and parsing assertion stays. Must stay green: `ui-inputs.test.tsx`, the validation and error-text tests.
    - Binding rules: do not commit, push, check out, restore, reset, clean or stash; edit files with the editor tool only, never Set-Content, Out-File or redirection; change nothing under `apps/trade-checker/src`, no calculation, no logic test, no key-coverage test, no accessible-name test, no protected file (scan.ts, app-scan.ts, keys.test.ts, rate-literals.test.ts, rounding-scan.test.ts, planning-words.test.ts, any tsconfig, the Vitest config); no CSS order, no -reverse; new text in English and Bengali (Bengali needs-review); if the task needs something not allowed, skip it and say why. Give whoever does the task `design-ref/trade-check.html` and `design-ref/trade-check.png`.
    - Close: full suite green, typecheck clean, report each changed test assertion before and after.
    - _Requirements: 135.5, 135.6, 108.1, 108.4_

  - [x] 11.4 Risk slider, More inputs block and bottom buttons
    - Requirement 135 criteria 1, 7 to 12 and 14, difference table rows 13, 18, 20 to 25. FIRST read `sliders.tsx`, `position-inputs.tsx` and `trade-app.tsx` and report the current structure and every test that looks for the sliders, the Risk box, the Shares override, the reset button, the example label or the legend in the Stage.
    - Change `sliders.tsx`: add the exported `RiskSlider` (label, current Risk value with "%" in weight 600 tabular, native range input min 0.25, max 3, step 0.25, `accent-color` the primary token, full width, gap 0.5rem, `min-height` 44px, `disabled` with the fieldset). Its value is the typed Risk text parsed and clamped to 0.25 to 3 for display only; a move dispatches the same `edit` action as the Risk number box. `Sliders` (stop and target) is unchanged. Change `trade-app.tsx` and `position-inputs.tsx`: the Stage shows chip row, Account, Buy, Stop with hint, Target with hint, Risk slider row, then the More_Inputs_Block `DetailsButton` (new key `trade.inputs.more`, closed on load, `useId` for `aria-controls`), then the shared `div.trade-stage-actions` (`margin-top: auto`) with "Warning limits (N)" then "Assumptions (M)" with their blocks and the scroll rule of Requirement 78 unchanged. The block sits in a second `fieldset.trade-form-more` with `disabled={started}` and holds, in order: example label, reset button, Risk number box, Shares override row, `Sliders`, `SettingsPanel`. The button itself stays outside the disabled fieldset. The main fieldset legend stays as a visually hidden legend (clip rule, not `display: none`). Add `trade.inputs.more` to both catalogues (Bengali needs-review).
    - New tests (new files): slider value is the clamped number (hand-worked: typed 5 gives 3, typed 0.1 gives 0.25, typed 1.37 shows 1.37 unchanged in the box; Changed in group 22: the handle is still clamped, but the value text shows the typed 5 or 0.1, task 22.6); a slider move and the Risk box write the same field in one render; the block is closed on load, `aria-controls` equals its id, the moved controls stay in the document; in a lesson every input and the slider are disabled and the More button is usable; the two bottom buttons are last in the Stage in order.
    - Tests that may change (appearance, markup structure, DOM order): tests that look for sliders, Risk box, Shares override, reset button, example label or legend in the visible Stage (reason: they moved into the block); the `.trade-assumptions` and Stage entries of the DOM-order test in `ui-example-a11y.test.tsx` only if they move. Every value, parsing and hidden-answer assertion stays. Must stay green: `ui-details.test.tsx`, `ui-assumptions.test.tsx`, `ui-assumptions-scroll-css.test.ts`, `ui-keys`/trade key tests.
    - Binding rules: do not commit, push, check out, restore, reset, clean or stash; edit files with the editor tool only, never Set-Content, Out-File or redirection; change nothing under `apps/trade-checker/src`, no calculation, no logic test, no key-coverage test, no accessible-name test, no protected file (scan.ts, app-scan.ts, keys.test.ts, rate-literals.test.ts, rounding-scan.test.ts, planning-words.test.ts, any tsconfig, the Vitest config); no CSS order, no -reverse; new text in English and Bengali (Bengali needs-review); if the task needs something not allowed, skip it and say why. Give whoever does the task `design-ref/trade-check.html` and `design-ref/trade-check.png`.
    - Close: full suite green, typecheck clean, report each changed test assertion before and after.
    - _Requirements: 135.1, 135.7-135.12, 135.14, 144.1-144.5, 143.2_

  - [x] 11.5 Shared Haunted_Stone art (CSS and SVG data images)
    - Requirement 140, design section "Stone_Area and Haunted_Stone". Change `apps/trade-checker/ui/trade-checker.css` only; no markup yet. Define, for later tasks to use: (a) the large-stone art layer rules for `.trade-tombstone-mark` of a warning stone (position absolute, inset 0, `z-index: -1`, `pointer-events: none`; body `linear-gradient(180deg, #6e7176, #43464b)`, 2px dark edge `#2a2c30`, green outer glow in the margin, a `::before` crack image kept in the outer 12%, an `::after` with moss, a low static mist and a soil strip in the bottom 14%; chipped corner on every third stone by `clip-path`); (b) `.trade-stone-rip` (in-flow block 3rem by 1.5rem, centred, one data image with the R, I, P letters as closed paths, a lighter copy offset by 1 unit under a dark `#2a2c30` copy); (c) the Verdict_Card sprite (one data image, viewBox 0 0 64 76) and the Simulate sprite (viewBox 0 0 30 38, thicker strokes) as custom properties; (d) tilt: odd stones -1.5deg, even +1.5deg. Data images hold no `<text>`, no `href`, no `xlink`, no external URL, no `<script>` and no animation; gradients and glows are allowed here only (Requirement 140.9). Text colour custom property `--trade-stone-text: #ffffff`.
    - New test `tests/trade-checker/ui-stone-art-css.test.ts`: no `<text>`, no external URL, `pointer-events: none` on every layer, tilt at most 2 degrees for large stones and 4 for small, no `transition`, no `@keyframes`, dagger content absent. RIP geometry from the path coordinates, hand-worked in a comment: card sprite width 64, RIP x from 22 to 42 gives centre 32 = 64 / 2, bottom 32 is at most 0.45 x 76 = 34.2; Simulate sprite width 30, RIP x 8 to 22 gives centre 15, bottom 15 at most 0.45 x 38 = 17.1; large stone `.trade-stone-rip` box 48 wide, letters x 8 to 40 gives centre 24. Contrast: white against the lightest stone colour `#6e7176`, computed with the WCAG 2.x formula from the six digits (about 4.9 to 1), and against `#43464b` and the mist over it, each at least 4.5 to 1, with the working in a comment.
    - Tests that may change: none. Must stay green: `ui-tombstone-grid.test.ts`, `ui-tombstone-fit.test.ts`, `ui-css.test.ts`, `ui-verdict-card-css.test.ts`, `ui-verdict-drawing-css.test.ts`.
    - Binding rules: do not commit, push, check out, restore, reset, clean or stash; edit files with the editor tool only, never Set-Content, Out-File or redirection; change nothing under `apps/trade-checker/src`, no calculation, no logic test, no key-coverage test, no accessible-name test, no protected file (scan.ts, app-scan.ts, keys.test.ts, rate-literals.test.ts, rounding-scan.test.ts, planning-words.test.ts, any tsconfig, the Vitest config); no CSS order, no -reverse; new text in English and Bengali (Bengali needs-review); if the task needs something not allowed, skip it and say why. Give whoever does the task `design-ref/trade-check.html` and `design-ref/trade-check.png`.
    - Close: full suite green, typecheck clean, report each changed test assertion before and after.
    - _Requirements: 140.1-140.4, 140.6-140.12, 140.14, 141.6_

  - [x] 11.6 Verdict_Card
    - Requirement 136, difference table rows 26 to 31. FIRST read `warnings-panel.tsx` and report how the explanation text is rendered (a bare text node or an element). New `apps/trade-checker/ui/verdict-card.tsx`: `div.trade-tombstone.trade-verdict-card[role=status]` holding an empty `span.trade-tombstone-mark[aria-hidden]` (the card sprite of 11.5) and `div.trade-verdict-text` with the eyebrow `p.trade-verdict` (existing key `trade.verdict.line`), `p.trade-verdict-headline` (the main warning's existing explanation text, same `textContent`) and `p.trade-verdict-body` (the existing name span and the "main" marker; Changed in group 22: the "Main warning:" label now comes first, then the name, and the headline is two spans). With no fired warning only the eyebrow renders. Stop too tight keeps the existing verdict and no R figure. Change `warnings-panel.tsx`: the list renders only the fired warnings after the first, in `WARNING_IDS` order, and the verdict line leaves it. Change `trade-app.tsx` to mount the card first in the Card column. Change `trade-checker.css`: radius 1.25rem, `border: var(--hh-border-thin) solid #6b3a14`, padding 1.5rem, gap 1.25rem, background `linear-gradient(135deg, #2b1a10, #1c1530)`, grid `auto minmax(0, 1fr)` from 40rem (one column below, no overflow at 400px); eyebrow 0.8125rem uppercase 0.4px `#ffb066`; headline heading font 600 1.625rem line-height 1.25; body 0.9375rem line-height 1.5 `#d8cde6`; re-point the group 10 first-child card and side-by-side rules (tasks 10.34, 10.36, 10.63) at `.trade-verdict-card`. No new sentence, no advice wording.
    - New tests (new files): DOM order stone, eyebrow, headline, body; role status; gradient and border values; no fired warning, one fired, stop too tight cases; `.trade-tombstone` count in card plus list equals the fired count; the main warning is the first fired in `WARNING_IDS` order. Contrast of `#d8cde6` and `#ffb066` on the lightest and darkest gradient colour at least 4.5 to 1, worked in a comment.
    - Tests that may change (appearance, markup structure): `ui-verdict-card-css.test.ts`, `ui-verdict-drawing-css.test.ts`, `ui-verdict-card-side-css.test.ts`, and any test that selects `ul.trade-tombstones > li:first-child`, only the selector and value assertions that read the old first-item card, flat `#2b1a10` and grey no-letter drawing. Must stay green: `ui-verdict.test.tsx` and `ui-warnings.test.tsx` text and count assertions, `ui-tombstone-grid.test.ts`, the Requirement 33 tests.
    - Binding rules: do not commit, push, check out, restore, reset, clean or stash; edit files with the editor tool only, never Set-Content, Out-File or redirection; change nothing under `apps/trade-checker/src`, no calculation, no logic test, no key-coverage test, no accessible-name test, no protected file (scan.ts, app-scan.ts, keys.test.ts, rate-literals.test.ts, rounding-scan.test.ts, planning-words.test.ts, any tsconfig, the Vitest config); no CSS order, no -reverse; new text in English and Bengali (Bengali needs-review); if the task needs something not allowed, skip it and say why. Give whoever does the task `design-ref/trade-check.html` and `design-ref/trade-check.png`.
    - Close: full suite green, typecheck clean, report each changed test assertion before and after.
    - Changed in group 17: the eyebrow becomes two lines from two keys, "Warnings fired" and "Checks passed" (tasks 17.18 and 17.19, Requirement 188).
    - _Requirements: 136.1-136.12, 133.2, 143.4_

  - [x] 11.7 Tiles and page rhythm
    - Requirement 137, difference table rows 32 to 34. Change `trade-app.tsx` and `trade-checker.css`: the Card column order is Verdict_Card, tiles (with the existing `h2`), then the later blocks; the Card column is a flex column with a 1.25rem gap. The tile grid, box and text values stay as groups 10 and 128 set them (auto-fit minimum 10.625rem, gap 0.75rem, radius 1rem, padding 1rem, label 0.8125rem normal case, figure heading font 600 1.875rem tabular, note 0.8125rem faint). Every value stays on one line; stop too tight hides every R figure.
    - New test `tests/trade-checker/ui-card-rhythm-css.test.ts`: Card gap 1.25rem, tile values (rows 32 to 34, mockup values in comments), DOM order verdict card then tiles.
    - Tests that may change: the DOM-order list in `ui-example-a11y.test.tsx`, only if the order of Card sections changes (reason: layout order). Must stay green unchanged: `ui-tiles.test.tsx`, `ui-tiles-css.test.ts`, `ui-values-nowrap-css.test.ts`, `ui-tile-label-case-css.test.ts`.
    - Binding rules: do not commit, push, check out, restore, reset, clean or stash; edit files with the editor tool only, never Set-Content, Out-File or redirection; change nothing under `apps/trade-checker/src`, no calculation, no logic test, no key-coverage test, no accessible-name test, no protected file (scan.ts, app-scan.ts, keys.test.ts, rate-literals.test.ts, rounding-scan.test.ts, planning-words.test.ts, any tsconfig, the Vitest config); no CSS order, no -reverse; new text in English and Bengali (Bengali needs-review); if the task needs something not allowed, skip it and say why. Give whoever does the task `design-ref/trade-check.html` and `design-ref/trade-check.png`.
    - Close: full suite green, typecheck clean, report each changed test assertion before and after.
    - _Requirements: 137.1-137.5_

  - [x] 11.8 Price chart geometry helper and its test
    - Requirement 138 criteria 5, 6, 11, 12 and 16. New `apps/trade-checker/ui/price-chart-layout.ts` (pure TypeScript, no React, no browser global, not under `src`): `layoutChart(input): ChartLayout | null`. Input: target, stop, buy and break-even prices (numbers), `hasBreakEven`, and the line count (1 or 2) of each label. Map: y(price) = 20 + (target − price) ÷ (target − stop) × 166, so target is 20 and stop is 186. Labels in price order, each block 18 units high for one line and 34 for two; a label closer than the previous block moves down by the least amount (the line does not move); the last label bottom is at most 214. Returns `null` when target is not above buy, stop is not below buy, or an input is not finite; three levels when `hasBreakEven` is false. Also export a pure `splitLabel(text)`: estimated width = characters × 7.5; when above 248 split at the first " · ", else at the last space before the limit, returning one or two lines.
    - New test `tests/trade-checker/ui-price-chart-layout.test.ts` with hand-worked comments: target 276.76, stop 265.28, buy 268.15, break-even 268.76, range 11.48; buy: 8.61 ÷ 11.48 = 0.75, y = 20 + 0.75 × 166 = 144.5; break-even: 8.00 ÷ 11.48 = 0.6969, y = 20 + 115.68 = 135.68; the two lines are 8.82 apart so the buy label moves to 18 units below the break-even label (Changed in group 22: 8.82 is under the 10-unit minimum, so the break-even line is now drawn 10 units above the buy line, task 22.2). Property checks: y(target) = 20, y(stop) = 186, y strictly decreasing in price, label tops in price order and at least one block apart, every bottom at most 214, `null` guards, three-level case. A table test checks, for each chart label key in English and Bengali (once 11.9 adds them; until then a fixed sample), that after `splitLabel` no line estimates above 248.
    - Tests that may change: none. Must stay green: every existing test.
    - Binding rules: do not commit, push, check out, restore, reset, clean or stash; edit files with the editor tool only, never Set-Content, Out-File or redirection; change nothing under `apps/trade-checker/src`, no calculation, no logic test, no key-coverage test, no accessible-name test, no protected file (scan.ts, app-scan.ts, keys.test.ts, rate-literals.test.ts, rounding-scan.test.ts, planning-words.test.ts, any tsconfig, the Vitest config); no CSS order, no -reverse; new text in English and Bengali (Bengali needs-review); if the task needs something not allowed, skip it and say why. Give whoever does the task `design-ref/trade-check.html` and `design-ref/trade-check.png`.
    - Close: full suite green, typecheck clean, report each changed test assertion before and after.
    - _Requirements: 138.5, 138.6, 138.11, 138.12, 138.16, 138.18_

  - [x] 11.9 Price_Chart component and mount
    - Requirement 138, difference table rows 35 to 38. FIRST read `tiles.tsx`, `break-even-panel.tsx` and `price-ladder.tsx` and report which fields give the break-even price and its "found" check. New `apps/trade-checker/ui/price-chart.tsx`: `section.trade-chart-panel` with an `h2` title (existing ladder title key, with an `id`), one `<svg viewBox="0 0 360 220" role="img">` with `aria-label` from `trade.chart.aria`, the bar (x 60, width 40, y 20 to 186, radius 6, fill panel token), the green part (correct colour at 18%) above the buy line and the red part (wrong colour at 20%) from the buy line to 186, four `line` elements x 50 to 350 (target correct 2px, break-even `#ffc861` 1.5px `stroke-dasharray="5 4"`, buy text token 2px, stop wrong 2px) and four `text` elements at x 112, 14px by class, using `tspan` lines from `splitLabel`. Colours come from classes that read `--hh-*` tokens (`#ffc861` as a local custom property on the chart rule); no `<defs>`, no gradient, no animation, no inline style. Figures: `position.netTargetProfit`, `position.netStopLoss`, `position.rMultiple`, the prices and break-even, all through the existing formatter. Hidden answers: when any shown figure is hidden, no bar, line or label renders and `p.trade-chart-hidden` shows the existing placeholder (reuse `isHiddenAnswer`). Stop too tight: the target label uses `trade.chart.target-no-r`. Break-even not found: three lines and an accessible name without it. `layoutChart` returning `null`: no drawing, no figure. Below the SVG: `DetailsButton` "Price levels as a list" (`trade.chart.list-button`, closed on load) with a `DetailsBlock` holding `PriceLadder heading={false}` (new optional prop, default true; with false the list uses `aria-labelledby` of the chart title; default output unchanged). Add keys `trade.chart.aria`, `trade.chart.target`, `trade.chart.target-no-r`, `trade.chart.breakeven`, `trade.chart.buy`, `trade.chart.stop`, `trade.chart.list-button` to both catalogues (same placeholders, Bengali needs-review, Western digits). Mount the panel in `trade-app.tsx` in the Card after the tiles, in place of the visible ladder. Change `trade-checker.css`: panel radius 1rem, background stage token, 1px stage border, padding 1.125rem, title 0.8125rem muted; `svg` width 100% height auto.
    - New tests (new files): figures in the labels equal the formatted analysis values; hidden case renders no bar, line or label; too-tight case has no R figure; three-line case; `null` case; SVG attributes (viewBox, role, aria-label, dash, stroke widths); no `<defs>`, no `style` attribute; the list block is closed on load and holds the unchanged ladder; key parity and placeholders for the new keys.
    - Tests that may change (markup structure, DOM order): the DOM-order and heading-order cases in `ui-example-a11y.test.tsx` (the ladder `h2` is inside the Details block) and any test that expects the ladder list visible without a button press, only where they read the old visible ladder. Must stay green unchanged: `ui-price-ladder.test.tsx` (default `heading`), `ui-price-ladder-columns.test.ts`, trade key tests, the Requirement 33 and 34 tests.
    - Binding rules: do not commit, push, check out, restore, reset, clean or stash; edit files with the editor tool only, never Set-Content, Out-File or redirection; change nothing under `apps/trade-checker/src`, no calculation, no logic test, no key-coverage test, no accessible-name test, no protected file (scan.ts, app-scan.ts, keys.test.ts, rate-literals.test.ts, rounding-scan.test.ts, planning-words.test.ts, any tsconfig, the Vitest config); no CSS order, no -reverse; new text in English and Bengali (Bengali needs-review); if the task needs something not allowed, skip it and say why. Give whoever does the task `design-ref/trade-check.html` and `design-ref/trade-check.png`.
    - Close: full suite green, typecheck clean, report each changed test assertion before and after.
    - Changed in group 17: the price list behind the Details button gains price groups and the working of each result (task 17.25, Requirement 190); the chart labels stay.
    - _Requirements: 138.1-138.4, 138.7-138.10, 138.13-138.15, 138.17, 138.18, 144.1-144.6_

  - [x] 11.10 Checks panel beside the chart
    - Requirement 139, difference table rows 39 to 44. Change `trade-app.tsx`: the wrapper `div.trade-ladder-checks` becomes `div.trade-chart-row` holding, in DOM order, the chart panel then the checks panel. Change `checks-list.tsx` and `trade-checker.css`: `section.trade-checks-panel` (radius 1rem, panel background, 1px panel border, padding 1.125rem, gap 0.625rem, flex column, title 0.8125rem muted). Each row keeps its DOM order (name, value, mark span with the empty `aria-hidden` glyph span and the Pass or Fail word) and its class string and `textContent`. The mark span is `display: contents`; the grid is `auto minmax(0, 1fr) max-content` with explicit `grid-column` for glyph (1), name (2) and value (3); the word is visually hidden by a clip rule (class `trade-visually-hidden`, not `display: none`). Fail row name and glyph use `--hh-color-primary`, Pass row uses `--hh-color-correct`; glyph is a cross or a tick drawn by CSS with `currentColor`. Value keeps `white-space: nowrap` and tabular digits; the name may wrap at 400px. "Show every charge" button: `margin-top: auto`, 44px, left-aligned, padding 0 12px, radius 0.625rem, 1px control border, transparent, control text token, 500 0.875rem. Chart row: `display: flex; flex-wrap: wrap; gap: 1.25rem`, chart panel `flex: 1 1 18.75rem`, checks panel `flex: 1 1 16.25rem`, both `min-width: 0`. Delete the task 10.57 `@media (max-width: 40rem)` checks block and its rules (Requirement 139.9). Keep the old `.trade-ladder-checks` and ladder rules in the file.
    - New tests (new files): each row keeps class string and `textContent` ("Position size 30.00% / 50.00% Pass"), has one empty `aria-hidden` glyph span, the word sits in a visually hidden element and is not `display: none`; Fail and Pass colours are the two tokens; contrast of `#ff9a3c` and `#7ee0b5` on `#1c1530` at least 4.5 to 1, worked in a comment; chart row bases and wrapping, hand-worked: 300 + 260 + 20 gap = 580px, so the two panels wrap in a Card narrower than 580px; the narrow block is gone.
    - Tests that may change (appearance, markup structure): `ui-checks-list-glyph.test.tsx` (three-track template and mark rules), `ui-checks-narrow-css.test.ts` (rewritten to assert the narrow block is gone), `ui-footer-no-push-css.test.ts` (the exact sorted list of `max-width: 40rem` selectors loses the four checks selectors), visible Pass and Fail text assertions. Must stay green unchanged: `ui-checks-list.test.tsx` `textContent` and class-string assertions, `ui-price-ladder-columns.test.ts`, `ui-price-ladder.test.tsx`.
    - Binding rules: do not commit, push, check out, restore, reset, clean or stash; edit files with the editor tool only, never Set-Content, Out-File or redirection; change nothing under `apps/trade-checker/src`, no calculation, no logic test, no key-coverage test, no accessible-name test, no protected file (scan.ts, app-scan.ts, keys.test.ts, rate-literals.test.ts, rounding-scan.test.ts, planning-words.test.ts, any tsconfig, the Vitest config); no CSS order, no -reverse; new text in English and Bengali (Bengali needs-review); if the task needs something not allowed, skip it and say why. Give whoever does the task `design-ref/trade-check.html` and `design-ref/trade-check.png`.
    - Close: full suite green, typecheck clean, report each changed test assertion before and after.
    - Changed in group 17: the "value / limit" text, its `textContent` pin and the three-column rows change to two labelled columns with a sentence (task 17.28, Requirement 192).
    - _Requirements: 139.1-139.11, 74.6, 143.2_

  - [x] 11.11 Warning stones below the chart and checks
    - Requirements 140 and 141, difference table rows 45 and 46. New `apps/trade-checker/ui/stone-area.tsx`: `section.trade-stone-area` with the existing warnings heading (`trade.app.section.warnings`, `h2`) and `WarningsPanel`; it renders nothing when one warning or none fired. Change `warnings-panel.tsx`: each `li.trade-tombstone` gets, in DOM order, the art mark (`span.trade-tombstone-mark[aria-hidden]`), a new empty `span.trade-stone-rip[aria-hidden]`, the explanation text, then the name span with its shape mark; the `li` is `position: relative; isolation: isolate; display: flex; flex-direction: column; align-items: center; text-align: center`, `min-height: 9rem`, padding `0.75rem 1rem 14%`, `overflow: visible`, `overflow-wrap: anywhere`, text colour `var(--trade-stone-text)`. Odd stones tilt -1.5deg and even +1.5deg (11.5 rules). Change `trade-app.tsx`: mount the stone area in the Card after the chart row. Change `trade-checker.css`: below 30rem the list has `padding-inline: 0.5rem`; delete the group 10 additive lone-stone rules that exist only for a spanning first-child card (task 10.34) and keep the task 9.51 grid rules (two columns from the 30rem container, three from 48rem, lone last stone one column wide and centred).
    - New tests (new files): for 1 to 4 fired warnings the verdict card plus stones show each fired warning once, in `WARNING_IDS` order, with one or none showing no section and no empty box; `.trade-tombstone` count equals the fired count; DOM order card, tiles, chart row, stone area; each stone's child order; the 0.5rem side padding below 30rem; no `order`, no `-reverse`; the dagger content is gone from the Check stones.
    - Tests that may change (appearance, markup structure, DOM order): `ui-tombstone-fit.test.ts` (stone size and first-child card cases), `ui-verdict-card-css.test.ts` and `ui-verdict-drawing-css.test.ts` only where they read the first-child card rules this task deletes, tests that read the dagger or the old stone colours, and the DOM-order list in `ui-example-a11y.test.tsx`. Must stay green unchanged: `ui-tombstone-grid.test.ts`, `ui-warnings.test.tsx` and `ui-verdict.test.tsx` text and count assertions, `ui-edge.test.tsx`.
    - Binding rules: do not commit, push, check out, restore, reset, clean or stash; edit files with the editor tool only, never Set-Content, Out-File or redirection; change nothing under `apps/trade-checker/src`, no calculation, no logic test, no key-coverage test, no accessible-name test, no protected file (scan.ts, app-scan.ts, keys.test.ts, rate-literals.test.ts, rounding-scan.test.ts, planning-words.test.ts, any tsconfig, the Vitest config); no CSS order, no -reverse; new text in English and Bengali (Bengali needs-review); if the task needs something not allowed, skip it and say why. Give whoever does the task `design-ref/trade-check.html` and `design-ref/trade-check.png`.
    - Close: full suite green, typecheck clean, report each changed test assertion before and after.
    - _Requirements: 141.1-141.11, 140.4-140.8, 140.10, 140.11, 72.1-72.6_

  - [x] 11.12 Simulate small stones
    - Requirement 140 criteria 5 and 12, Requirement 115 criterion 4. Change `trade-checker.css` only: the Simulate stones (`.trade-sim-stones .trade-tombstone::before`) use the Simulate sprite of 11.5 at 1.875rem by 2.375rem with `content: ""` and no dagger, gap 0.375rem, alternate stones tilted +3 and -3 degrees (at most 4), aligned at the base and wrapping. The list stays `aria-hidden`; at most 20 stones, the "more" text, the hidden-answer rule and the streak-zero rule are unchanged (no markup change).
    - New test `tests/trade-checker/ui-sim-stones-art-css.test.ts`: size, gap, sprite used, dagger removed, tilt at most 4 degrees, hand-worked comment: 30 by 38 units drawn at 30 by 38px; RIP centre 15 of 30.
    - Tests that may change (appearance): `ui-tombstone-fit.test.ts` case "keeps the Simulate stone size" only if it reads the old dagger or colour. Must stay green unchanged: `ui-sim-verdict.test.tsx`, `ui-simulator.test.tsx`, `ui-sim-streak-figures.test.tsx`.
    - Binding rules: do not commit, push, check out, restore, reset, clean or stash; edit files with the editor tool only, never Set-Content, Out-File or redirection; change nothing under `apps/trade-checker/src`, no calculation, no logic test, no key-coverage test, no accessible-name test, no protected file (scan.ts, app-scan.ts, keys.test.ts, rate-literals.test.ts, rounding-scan.test.ts, planning-words.test.ts, any tsconfig, the Vitest config); no CSS order, no -reverse; new text in English and Bengali (Bengali needs-review); if the task needs something not allowed, skip it and say why. Give whoever does the task `design-ref/trade-check.html` and `design-ref/trade-check.png`.
    - Close: full suite green, typecheck clean, report each changed test assertion before and after.
    - Changed in group 17: the small Simulate stones become about twice the size, upright, with a number and no tilt (task 17.31, Requirement 193).
    - _Requirements: 140.5, 140.12, 140.14, 115.4, 115.5_

  - [x] 11.13 Footer line and the content moved below it
    - Requirement 142, difference table rows 31, 47 to 49. FIRST read `trade-footer.tsx`, `sim-footer.tsx`, `notes-panel.tsx` and the `footer` and `below` props in `trade-app.tsx`, and report. Change `trade-app.tsx`: the Check tab stops passing `below`; it passes one `footer` fragment: `TradeFooter` (first line only), then `div.trade-footer-sections` holding Results, Charges, Break-even and Edge in that order (same elements, classes, ids and `aria-labelledby`, hidden with `trade-tab-off` on other tabs), then the statements (`NotesPanel`, assumption statements, the "which exit" line, `SimFooter` on the Simulate tab). Other tabs keep their footers. Change `trade-checker.css`: `.trade-footer-line` is `display: flex; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem; font-size: 0.75rem; color: var(--hh-color-faint)`, with no `margin-inline-start: auto`; `.trade-footer-sections` takes the `auto-fit` grid of the old Below_Region. The Shell code is not edited; if the footer slot needs a gap, one edit to `skeleton/shell.css` is allowed and named in the report.
    - New tests (new files): first footer line holds sources and date then "Not investment advice" in DOM order; the four sections then the statements follow in DOM order; no `margin-inline-start: auto`; no empty Below_Region renders on the Check tab; every moved statement is still in the document with no button press.
    - Tests that may change (appearance, DOM order): `ui-footer-no-push-css.test.ts` (it pinned "no right push"; now it forbids only `margin-inline-start: auto`), the Below_Region cases and DOM-order list of `ui-example-a11y.test.tsx`, and `ui-charges-footer.test.tsx` and `ui-sim-footer.test.tsx` only where they read a statement by its old parent element. Every number and text assertion stays. Must stay green unchanged: `ui-edge.test.tsx`, the charges and break-even tests, `tests/ui-shell.test.tsx`.
    - Binding rules: do not commit, push, check out, restore, reset, clean or stash; edit files with the editor tool only, never Set-Content, Out-File or redirection; change nothing under `apps/trade-checker/src`, no calculation, no logic test, no key-coverage test, no accessible-name test, no protected file (scan.ts, app-scan.ts, keys.test.ts, rate-literals.test.ts, rounding-scan.test.ts, planning-words.test.ts, any tsconfig, the Vitest config); no CSS order, no -reverse; new text in English and Bengali (Bengali needs-review); if the task needs something not allowed, skip it and say why. Give whoever does the task `design-ref/trade-check.html` and `design-ref/trade-check.png`.
    - Close: full suite green, typecheck clean, report each changed test assertion before and after.
    - _Requirements: 142.1-142.8, 132.5_

  - [x] 11.14 Bengali, 400px, keyboard and tap-size checks
    - Requirements 143 and 144. Tests first: new test files that check, for the Check tab: every new `trade.*` key exists in `en.json` and `bn.json` with the same `{name}` placeholders, Bengali entries are `needs-review`, no `ui.` key was added and no Bengali digit appears; every new container and flex row that holds controls has `min-width: 0` or wraps, no fixed width above 100%, no `overflow: hidden` that clips text; every button, tab, pill button, range input, number box and Details button has `min-height` and `min-width` of at least 44px; the heading order has one `h1` and no skipped level (tiles, price levels, checks, warnings, footer sections as `h2`); DOM order is Header, Stage, Verdict_Card, tiles, chart panel, checks panel, stone area, footer; no `tabindex` above 0; decorative glyphs, stones and chart ornaments are `aria-hidden`; the chart has an accessible name and the list alternative. Hand-worked comment: at 400px the Card is about 320px, the chart SVG about 280px, so 14 units draw at 14 × 280 ÷ 360 = 10.9px (accepted, same scaling as the mockup).
    - If a test finds a fault, fix it only in the CSS or markup of files that tasks 11.1 to 11.13 already changed, and say so; if the fix needs an unnamed existing test to change, skip it and report.
    - Tests that may change: none. Must stay green: every existing test.
    - Binding rules: do not commit, push, check out, restore, reset, clean or stash; edit files with the editor tool only, never Set-Content, Out-File or redirection; change nothing under `apps/trade-checker/src`, no calculation, no logic test, no key-coverage test, no accessible-name test, no protected file (scan.ts, app-scan.ts, keys.test.ts, rate-literals.test.ts, rounding-scan.test.ts, planning-words.test.ts, any tsconfig, the Vitest config); no CSS order, no -reverse; new text in English and Bengali (Bengali needs-review); if the task needs something not allowed, skip it and say why. Give whoever does the task `design-ref/trade-check.html` and `design-ref/trade-check.png`.
    - Close: full suite green, typecheck clean, report each changed test assertion before and after.
    - _Requirements: 143.1-143.8, 144.1-144.7_

  - [x] 11.16 Checkpoint - Ensure all tests pass, ask the user if questions arise.
    - Group 11 ends here. Run the full suite and the typecheck, and build both apps. List every test changed in group 11 with its assertion before and after, every part skipped and why, and every old rule that nothing uses any more (report only; delete nothing). The comparison of the running Check tab with `design-ref/trade-check.png` at 1440px and 400px, in English and in Bengali (Requirements 133.5, 143.8, 145.7), stays with the user.
    - Binding rules: do not commit, push, check out, restore, reset, clean or stash; edit files with the editor tool only, never Set-Content, Out-File or redirection; change nothing under `apps/trade-checker/src`, no calculation, no logic test, no key-coverage test, no accessible-name test, no protected file (scan.ts, app-scan.ts, keys.test.ts, rate-literals.test.ts, rounding-scan.test.ts, planning-words.test.ts, any tsconfig, the Vitest config); no CSS order, no -reverse; if the task needs something not allowed, skip it and say why.

  - [x] 11.17 Six follow-up changes
    - Make six changes to the Trade Check screen in apps/trade-checker. Edit the code yourself in this chat. The note "Changed in group 11 (follow-up)" is already in .kiro/specs/interface-redesign/requirements.md and design.md. Read it, design-ref/trade-check.html and design-ref/trade-check.png first. These changes override earlier group 11 requirements and the mockup where they differ. Do not edit tasks.md.
    - 1. Checks panel charges: replace the "Show every charge" button with a compact summary table at the bottom of the panel: columns "At target" and "At stop"; rows buy-side total, sell-side total, round-trip total. Use only the existing values (atTarget and atStop) with the same formatter, currency and hidden-answer handling as ChargesTable. No new sums. Under it, a link "See below for more details" that goes to the Charges heading, at least 44px tall. The two full charge tables are always visible in the Charges section. Give the summary its own class, not trade-charges.
    - 2. Warning stones below the chart: thin and tall. About 10rem wide each, in a centred wrapping row, equal height in a row, two per row at 400px. Text at least 0.875rem and wraps onto more lines. Soil and moss have a fixed height, and the bottom padding keeps all text clear of them. Keep the RIP centred above the text, the tilt, and no overflow. Do not change the verdict card or Simulate stones.
    - 3. Price chart labels: target and break-even sit above their lines, buy and stop below. No line may pass through any label, including two-line labels. Labels never overlap or leave the drawing, also when prices are very close. You may change price-chart-layout.ts, the viewBox and the layout test's expected positions.
    - 4. The "two cost warnings use different sale prices" sentence: 0.8125rem, muted.
    - 5. Hide the "Trade figures" heading visually only. It stays for screen readers.
    - 6. Footer first line: sources, date checked, and product and broker grouped at the left; "Not investment advice" at the right; wraps on narrow screens.
    - Rules (Changed in group 13: the "no change to apps/trade-checker/src" limit here held for group 11 only; see the group 13 note under the group 11 rules): both languages, new Bengali marked needs-review. No change to calculations, apps/trade-checker/src or protected files (scan.ts, app-scan.ts, keys.test.ts, rate-literals.test.ts, rounding-scan.test.ts, planning-words.test.ts, any tsconfig, the Vitest config). You may change existing tests only where they check the removed button or closed block, count tables, or check stone, chart, heading or footer layout. Every expected number, shown value and hidden-answer result stays. Report each changed assertion before and after. No CSS order or -reverse. Do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never Set-Content or redirection. Run npm test, npm run typecheck and the trade-checker build, then report and stop.
    - Mockup sources to pass to the sub-agent: design-ref/trade-check.html and design-ref/trade-check.png; the note 'Changed in group 11 (follow-up)' at the end of requirements.md and design.md.
    - Changed in group 17: the summary table is headed "Charges (fees and taxes)" (tasks 17.29 to 17.31, Requirement 192). The Charge_Card of Requirement 194 is deferred, so the two full charge tables stay.
    - Close: npm test, npm run typecheck and the trade-checker build all pass; report each changed assertion before and after; stop.
    - _Requirements: 132-145_

- [x] 7. Sound and mute
  - Group 7 (sound) is optional.
  - Every task in this group imports the sound module as `skeleton/tones`, through the fourth `exports` entry added in task 1.3. No alias, `tsconfig` edit or Vitest config edit is used or needed.
  - Rules for the group: the muted state is in memory only, starts unmuted, and uses no storage. Sounds play only after a user action. The Mute_Button and every sound call live in app code, and `skeleton/src/ui` holds no sound code. The warning sound plays once when a warning goes from not fired to fired, after a user input event only, and never on page load.

  - [x]* 7.1 Sound module
    - Fill the folder `skeleton/tones/` that task 1.3 created with its minimal `index.ts` (outside `skeleton/src`, with no banned substring in its path). Add the sound files and export the API from `index.ts`. Web Audio only, no audio file. `createSoundModule()`, `playWrong()` (under 0.6 seconds, soft candle-snuff), `playCorrect()` (soft chime), `playSolved()` (short brighter flourish), `playWarning()` (low bell), `setMuted(muted)`, `isMuted()`. A fixed gain ceiling with no volume parameter. Creates or resumes the audio context only inside a user event. Silent with no error when Web Audio is missing. Tests use a fake audio context for each duration limit and the ceiling.
    - Add a test that `skeleton/tones` resolves by package name from a test file. Confirm that no existing scan reads the folder and that no `tsconfig` or Vitest config edit is needed.
    - Depends on 1.3.
    - Close: full suite green, typecheck clean.
    - _Requirements: 3.8, 35.1-35.4, 35.6-35.12_

  - [x]* 7.2 Mute button
    - A small component in each app (`apps/physics/src/` and `apps/trade-checker/ui/`), built on `Button`: text label plus icon, `aria-pressed`, 44px target, placed in the Shell `toggles` slot at the end of the row. Memory only, no storage. The mute label is a `physics.*` key and a `trade.*` key (both catalogues, both languages). Test at risk: the Trade shell test (no storage use).
    - Depends on 7.1.
    - Close: full suite green, typecheck clean.
    - _Requirements: 9.3, 9.6, 36.1-36.6, 36.9, 32.10_

  - [x]* 7.3 Wire sound into the Physics app
    - Wrong answer, correct step and solved problem, each called from the submit handler. Nothing on load. Test at risk: the Physics source scan.
    - Depends on 7.2.
    - Close: full suite green, typecheck clean.
    - _Requirements: 35.2-35.4, 35.7, 35.8_

  - [x]* 7.4 Wire sound into the Trade app
    - Learning mode wrong, correct and solved sounds. The warning bell plays once on not fired to fired, compared inside the input event path, never on page load and never on a render with no new input.
    - Depends on 7.2.
    - Close: full suite green, typecheck clean.
    - _Requirements: 35.2-35.5, 35.7, 35.8_

- [x] 12. Haunted sounds
  - Group 12 implements Requirement 146 and the design note "Changed in group 12" under Sound Module API. It runs after group 7 (after task 7.4) and before task 8, one task at a time, in order (12.2 depends on 12.1). Tasks 7.1 to 7.4 stay `[x]`.
  - Every task in this group imports the sound module as `skeleton/tones`. Rules of Requirements 35 and 36 that Requirement 146 does not change stay: no audio file, no storage, a volume cap of 0.25, no sound before a user action, and silence with no error when Web Audio is missing. The Mute_Button and every sound call live in app code, and `skeleton/src/ui` holds no sound code.

  - [x] 12.1 Sound module
    - Edit only files in `skeleton/tones/` and tests. Update the comments in `skeleton/tones/voices.ts` to match the new sounds (the wrong sound now ends at 0.55 s, and so on for each voice).
    - Voices (type, from -> bends -> to in Hz, start s, length s, attack s, peak): wrong: sine, 330 -> 392@0.14, 311@0.30 -> 262, 0, 0.55, 0.08, 0.7. reveal 1: sine, 440 -> 554@0.35, 415@0.70, 494@1.05 -> 277, 0, 1.6, 0.15, 0.5. reveal 2: triangle, 220 -> 277@0.35, 208@0.70, 247@1.05 -> 139, 0.05, 1.55, 0.2, 0.3. opening 1: triangle, 98 -> 147, 0, 2.4, 0.6, 0.5. opening 2: sine, 330 -> 440@0.6, 370@1.0 -> 247, 0.5, 1.7, 0.3, 0.35. drone (continuous sines, 3 s fade-in): 146.8 peak 0.1, 148.2 peak 0.1, 220 peak 0.04.
    - A Voice gets optional `bends` (`{hz, at}`, `at` = seconds after the voice starts) and optional `attack` (default `ATTACK`). New module methods `playReveal`, `playOpening`, `startDrone`, `setHidden`. Master gain is 0 while muted or hidden, else `GAIN_CEILING`, including when the context is first created. The drone is never started twice.
    - New export `startAmbience()` from `skeleton/tones/index.ts` returns a cleanup function. It adds a click listener on `window` (bubble phase) that calls `playOpening` and `startDrone` once, and a `visibilitychange` listener on `document` that calls `setHidden`. It does nothing where `window` or `document` is missing. No new DOM lib requirement.
    - New tests go in NEW files, using a fake audio context: durations of wrong, reveal and opening; volume cap including the drone; mute and hidden set master gain to 0 and restore it; drone not started while muted, starts on unmute, never doubled; opening plays once; `startAmbience` in jsdom (first click only, click on a mute control that mutes first, visibility change, cleanup). `tests/ui-entry.test.ts` requires that top-level `tests/*.test.ts` files do NOT carry the jsdom docblock and that every `tests/ui-*.test.tsx` does. So the jsdom `startAmbience` test goes in a `.test.tsx` file whose name does not start with `ui-` and does not contain "main", or in a subfolder, and carries the jsdom docblock.
    - Named existing test change: `tests/tones.test.ts`, test "wrong ends at 0.45 s, under 0.6 s": its title, comment and expected length change from 0.45 to 0.55. Nothing else in that file changes. No other existing test changes.
    - Before editing any code: check every existing test that reads the files this task changes (including generic tests that scan every file for banned words) against the planned changes. Report all unnamed conflicts at once. If there are any, stop. Report each changed assertion before and after.
    - Depends on 7.4.
    - Close: full suite (`npm test`, single run, PowerShell) and the root typecheck pass. Report the files changed and stop.
    - _Requirements: 35.1, 35.2, 35.6-35.12, 36.3-36.5, 146.1-146.12_

  - [x] 12.2 Wire the haunted sounds into the apps
    - `apps/physics/src/use-sound.ts` and `apps/trade-checker/ui/use-learning-sounds.ts` play `playReveal` instead of `playWrong` when a step is shown. Record flags from events and choose in the `subscribeState` callback. The reveal plays once even if several steps are shown, and never together with the wrong sound.
    - Each app calls `startAmbience` once from a mount effect in app code and returns its cleanup.
    - Named existing test change in `tests/physics/sound-wiring.test.tsx`: add `playReveal` to the mock and a reveal count to `Counts`, `counts()` and `SILENT`. Test "a wrong answer that shows the step plays the wrong sound only": expect wrong 3, reveal 1, and update its title and comment. Test "a wrong answer that uses the last try and ends the problem plays the wrong sound only": expect wrong 3, reveal 2, and update its title and comment.
    - Named existing test change in `tests/trade-checker/sound-learning.test.tsx`: add `playReveal` to the mock and a reveal count to `Counts`, `counts()` and `SILENT`. No expected number changes.
    - The ghost sounds fade out before their pitch bends can be heard. Add an optional `hold` to Voice (seconds after the voice starts until which the level stays at its peak). In `skeleton/tones/sound-module.ts`, after the attack ramp, if hold is set, call `level.gain.setValueAtTime(peak, begin + hold)` before the fade. Values: wrong 0.38, reveal 1 1.15, reveal 2 1.1, opening 1 1.5, opening 2 1.1. Voices without hold stay as they are. Lengths, peaks and pitches do not change. Update the voice comments (`skeleton/tones/voices.ts`) and the group 12 voice table in design.md. Put tests for the fix in a NEW file. No existing test changes for this fix.
    - Before editing any code: check every existing test that reads the files this task changes against the planned changes. Report all unnamed conflicts at once. If there are any, stop. Report each changed assertion before and after.
    - Depends on 12.1.
    - Close: full suite (`npm test`, single run, PowerShell) and the root typecheck pass. Report the files changed and stop.
    - _Requirements: 35.2-35.5, 35.7, 35.8, 36.3-36.5, 146.1-146.12_

- [x] 13. Simulate account figures
  - Group 13 implements Requirements 147 to 161 and the design section "Group 13: Simulate account figures". It runs after group 12 (after 12.2) and before task 8, one task at a time, in order: 13.1, 13.2, 13.5, 13.3, 13.4 (each depends on the one before; task 13.5 sits after 13.2 and before 13.3). Task 8 stays last.
  - Product-rule note (from the requirements): the product rules list the losing-streak simulator but not deepest-drop tiles, an account chart or a risk row. The user asked for them, so this group builds them. No other product rule changes: stocks and ETFs only, no advice wording, trades are independent. The user should confirm the product rule is read as widened for these items.
  - Evidence limit: the running app was not viewed. Every look-dependent criterion has a CSS-text or markup test, and the visual check (Requirement 155.7) is a hand check for the user in task 8.
  - Rules for group 13 (each task repeats them; they are Requirement 160.7):
    - Do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never `Set-Content`, `Out-File` or shell redirection.
    - Before editing any code, read every existing test that reads the files the task changes, including the generic tests that scan every source, CSS or catalogue file (`source-scan.test.ts`, `ui-source-scan.test.ts`, `planning-words.test.ts`, `rounding-scan.test.ts`, `ui-css.test.ts`, `catalogues.test.ts`, `trade-keys.test.ts`, `sim-keys.test.ts`), and check each planned change against them. Report every unnamed conflict at once.
    - Existing tests may change only in these three ways, each named in the task with the test, the assertion before and after, and the reason: (a) assertions about the two removed tiles ("Loss over a bad-luck streak" and "Same loss as a share of the account") may be replaced; (b) fixtures may gain the new input values (Requirement 160.3); (c) layout, markup and CSS assertions that group 13 makes wrong may change (Requirement 160.4). No other calculation, logic, shown-number, shown-text, accessible-name or hidden-answer assertion changes.
    - If a task would need an existing test changed outside (a) to (c), do NOT change that test or that task's code. Report every conflict, skip the task and go on to the next task.
    - No Math. call and no rounding in `apps/trade-checker/src/simulator/accounts.ts` or in any file under `apps/trade-checker/ui`. No JSX text literal, no `aria-label` literal, no `style` attribute, no colour literal in `.ts` or `.tsx`. No CSS `order` and no `-reverse` direction. No animation. No advice wording and no forecast claim. No dependency. No file under `skeleton`. No Protected_File (`scan.ts`, `app-scan.ts`, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` file, the Vitest config).
    - New text goes in `trade.*` keys in `apps/trade-checker/i18n/en.json` and `bn.json` only. English is a plain string. Bengali is `{ text, review: "needs-review" }`, written with the editor tool only (UTF-8, no byte-order mark, no regular-expression rewrite), addressing the reader as আপনি. Western digits. Same `{placeholders}` in both languages. Add no `ui.` key. Add no key to `apps/trade-checker/src/sim-keys.ts` or `trade-keys.ts` (`sim-keys.test.ts` pins `SIM_KEYS` at 17 and the group 11 `trade.chart.*` keys are in the catalogues only). Reuse `trade.sim.tile.percent.value` and `trade.learn.hidden`.
    - Every task ends with the full suite (`npm test`, single run, PowerShell) and the root typecheck passing, and reports each changed test assertion before and after.

  - [x] 13.1 Account calculation and its tests
    - Requirements 147 to 150; design "accounts.ts". New file `apps/trade-checker/src/simulator/accounts.ts` and one new line `export * from "./accounts";` in `apps/trade-checker/src/simulator/index.ts`. Reason for the second file: Requirement 150.4 allows that one export line and no other change under `apps/trade-checker/src`.
    - `balancesFor(account, winSize, lossSize, outcomes)` returns n + 1 balances, first value the account. Balance i is `account + wins x winSize - losses x lossSize` until a balance is zero or less. That balance and every later balance of the run are 0, even after a later win. Use a running `ruined` flag. A zero or negative `winSize` uses the same formula. No rounding. `RangeError` when the account is not a finite number above zero, the loss size is not a finite number above zero, or the win size is not a finite number.
    - `deepestDropPercent(balances)` returns the largest `(peak - balance) / peak x 100`, peak being the highest balance so far from trade 0, and 0 when no balance falls below an earlier one. No rounding. `RangeError` when the list is empty or its first value is not above zero.
    - `simulateAccounts(winBasisPoints, tradesPerRun, runCount, seed, account, winSize, lossSize)` returns `{ drops, band }`. Read one stream with `seedToState`, `nextState` and `isWin`, run by run and trade by trade, never restarting between runs, the same order `simulateStreaks` uses. Per run, build the outcomes, call `balancesFor` and push `deepestDropPercent` onto `drops`. Sample trades: `k` is the smaller of `tradesPerRun` and 100, and trade j is `floor(j x tradesPerRun / k)` for j = 0 to k, written with whole-number arithmetic (no `Math.`; for example `(m - m % k) / k` with `m = j x tradesPerRun`). At each sampled trade take the 5th, 50th and 95th nearest-rank percentile of the balances of all runs with `valueAtPercent`. New constant `LOW_PERCENT = 5`; reuse `MEDIAN_PERCENT` and `HIGH_PERCENT`. Keep the memory shape of the design: one growing balance array for each sampled trade, and only the current run's full list at a time. `RangeError` under the same validity rule as `simulateStreaks` for the first four arguments, plus the `balancesFor` rules for the last three.
    - Import only from `./generator`, `./constants` and `./percentile`. Do NOT import `./simulate` (the two tests `ui-simulator.test.tsx` and `ui-sim-stage.test.tsx` replace that module with a stand-in that holds `simulateStreaks` only). Engine_Core rules: no React, no DOM type, no browser global, no `Math.`, no `toFixed`, `toPrecision`, `toLocaleString`, `parseFloat` or `parseInt`, no string that reads as a sentence. Comments describe the code and are not planning notes (`planning-words.test.ts`).
    - New test file `tests/trade-checker/sim-accounts.test.ts`, in the style of `sim-oracle.test.ts` and `sim-percentile.test.ts`, with a hand-worked comment on each case:
      - The three `balancesFor` examples of Requirement 147.7 (Property 11): account 1000, win 200, loss 100, outcomes win, loss, loss, win, loss give 1000, 1200, 1100, 1000, 1200, 1100; account 250, win 200, loss 100, outcomes loss, loss, loss, win give 250, 150, 50, 0, 0; account 1000, win -10, loss 100, outcomes win, loss give 1000, 990, 890. Plus the `RangeError` cases, one bad argument at a time.
      - The three `deepestDropPercent` examples of Requirement 148.5 (Property 12), each with `toBeCloseTo(..., 9)`: 16.666..., 100 and 11. Plus the zero-drop case and the `RangeError` cases.
      - The three `simulateAccounts` examples of Requirement 149.7: win rate 0 with account 1000, win 200, loss 100 and 5 trades (every run 1000, 900, 800, 700, 600, 500, every drop 50, the three percentiles equal at every sampled trade); 250 trades (k = 100, trade 1 is 2, trade 100 is 250); 100 trades or fewer (every trade sampled). Plus the `RangeError` cases for each of the seven arguments.
      - The generator-rebuild comparison test of Requirement 149.8 (Property 13): rebuild a small set (3 runs of 4 trades) from `seedToState`, `nextState` and `isWin`, work out each run with `balancesFor` and `deepestDropPercent`, take the percentiles with `valueAtPercent`, and compare with `simulateAccounts`. Also compare the outcome stream with the one `simulateStreaks` reads, using the same four arguments (Property 13).
      - Sample trades over a grid of `tradesPerRun` values (1, 2, 99, 100, 101, 250, 1000): count is k + 1, first is 0, last is `tradesPerRun`, strictly increasing (Property 14).
    - Existing tests that may change: none. Existing tests that must stay green: `source-scan.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, `sim-oracle.test.ts`, `sim-percentile.test.ts`, `sim-run.test.ts`, `ui-simulator.test.tsx`, `ui-sim-stage.test.tsx` (the mocked-module tests), `analyse.test.ts` (it reads every `src` file only for the text `STARTING_EXAMPLE`, so the new file must not contain it).
    - Depends on 12.2.
    - Close: full suite green, typecheck clean (the Engine_Core project has no DOM lib), report the files changed.
    - _Requirements: 147.1-147.7, 148.1-148.5, 149.1-149.8, 150.1-150.7, 160.7, 161.1_

  - [x] 13.2 Drop tiles, Risk per trade row, zero-account sentence and learning-mode hiding
    - Requirements 151, 152, 153, 157 (tiles, row, sentence) and 158; design "Drop tiles", "Risk per trade row", "Zero-account sentence", "Learning mode hiding".
    - `apps/trade-checker/ui/simulator-panel.tsx` (`SimulatorResults`): call `simulateAccounts` once in its own `useMemo`, with the arguments win basis points, trades, seed, `analysis.trade.account`, `analysis.position.netTargetProfit` and `analysis.position.netStopLoss`, under the same valid-inputs guard as `simulateStreaks`. The dependency array holds those and nothing else, so a language change, a tab change or a Check length change does not run it again. Leave the `simulateStreaks` call and its `useMemo` exactly as they are (Requirement 159.4 and 159.5). Keep the verdict box markup, the `<StreakTiles` element and the `trade.sim.streak-loss-line` condition. Add the zero-account sentence (`trade.sim.zero-account`) with the other assumption sentences, outside `.trade-sim-verdict-box` and outside `.trade-sim-results`, visible in learning mode.
    - `apps/trade-checker/ui/streak-figures.tsx` (`StreakTiles`): replace the third and fourth tiles with "Typical deepest drop" (`trade-sim-tile-drop-typical`, `valueAtPercent(drops, MEDIAN_PERCENT)`) and "Bad-luck drop" (`trade-sim-tile-drop-bad`, `valueAtPercent(drops, HIGH_PERCENT)`), each through `fmt(value, 1)` and the existing key `trade.sim.tile.percent.value`. New required props `drops` and `netTargetProfit` (the Win_Size). While `isHiddenAnswer(fmt(netTargetProfit), t)` or `isHiddenAnswer(fmt(netStopLoss), t)`, both drop tiles show the hidden-answer label alone, with no percent sign. The streak tiles keep their title, figure, note and colours. Drop the `streakLoss` import here if nothing else uses it (it stays exported from `figures.ts`, and `streak-loss-line.ts` still needs it).
    - `apps/trade-checker/ui/sim-stage.tsx`: new read-only `RiskFact` row under the Loss size row, class `trade-sim-risk-fact`, text `trade.sim.risk-per-trade` ("{percent}% of account, costs included") from `fmt(streakLossPercent(netStopLoss, account), 2)`. No input, no button, no tab stop. While the Loss size is a Hidden_Figure it shows the hidden-answer label alone. It follows the Loss size flag only.
    - `apps/trade-checker/ui/trade-checker.css`: rules for the two new tile classes (the Bad-luck drop figure uses `var(--hh-color-wrong-text)`; the typical drop figure keeps the default colour; both reuse the shared `.trade-sim-tile` rules, normal-case labels and one-line figures), remove the `.trade-sim-tile-loss` and `.trade-sim-tile-percent` entries, and add the `.trade-sim-risk-fact` rule (wraps at 400px, the percent figure stays on one line). Leave the `.trade-sim-win-size`, `.trade-sim-loss-size` and `.trade-sim-fact-value` rules as they are.
    - `apps/trade-checker/i18n/en.json` and `bn.json`: the two tile titles and notes, `trade.sim.risk-per-trade`, `trade.sim.zero-account`. Notes: typical "At least half of the runs fell no further than this, measured from a high point." and bad-luck "At least 95 in every 100 runs fell no further than this."
    - Existing tests that may change in this task (Requirement 160.2 and 160.3; reason for each: the loss and percent tiles are removed, or the call needs the new props):
      - `tests/trade-checker/ui-simulator.test.tsx`: the `Expected` interface fields `loss` and `percent` and the `figuresShown` check `tileValue("loss") === ... && tileValue("percent") === ...` (about lines 105 to 170); the case "shows 0 streaks, a 0 share and a zero loss at a win rate of 100" (the two tile assertions, about lines 312 and 313); the case "shows every run at the full length and a 100 share at a win rate of 0" (the two tile assertions, about lines 331 to 333); the case "shows none of the hidden figure texts and shows the hidden label" (the `expected.loss` and `expected.percent` entries, about lines 450 and 451, and the `"loss"` and `"percent"` names in the loop at line 477). Each is replaced by the same check on the two drop tiles, with the figures recomputed from `simulateAccounts`. The streak median and high assertions stay. The hidden-label case follows Requirement 157: the drop tiles hide when the Win size or Loss size is hidden, not when the streak is hidden, so the replacement asserts that, with the working in a comment. The `simulateStreaks` call-count cases (about lines 484 to 532) stay unchanged.
      - `tests/trade-checker/ui-sim-stage.test.tsx`: the `CardFigures` fields `loss` and `percent`, the `cardFigures` lines that compute them, and the `tileValue("loss")` and `tileValue("percent")` terms of `allFiguresShown` (about lines 120 to 153). Replaced by the two drop tiles. The Win size and Loss size cases (about lines 256 to 285) and the call-count cases stay unchanged.
      - `tests/trade-checker/ui-sim-streak-figures.test.tsx`: the cases "shows the four tiles with the hand-worked figures" (loss and percent lines), "gives each tile its title and explanatory line" (the `loss` and `percent` title and note lines, about lines 68 to 71), "shows a hidden figure as the label alone, with no symbol or percent sign" (the loss and percent hidden check), and "works the tiles from the analysis: loss = high x netStopLoss". The `tiles()` fixture gains the `drops` and `netTargetProfit` props. The cases "uses its own classes", "shows a hidden streak figure as the label alone", the "1 in 20" cases and the "hides the tile and line figures together with the verdict" streak assertions stay. The case "reads verdict, line, tiles, histogram..." is untouched in this task (task 13.3 changes it).
      - `tests/trade-checker/ui-sim-streak-loss-line.test.tsx`: the assertion `document.querySelector(".trade-sim-tile-percent")?.textContent).toContain("105.00%")` (about line 68) is replaced by a check on the line text only (the tile is gone); the partial `analysis` fixture gains `position.netTargetProfit`, because `simulateAccounts` throws a `RangeError` for a missing Win size. Choose the fixture values so that no new figure on the page (a drop tile, the Risk row, a later chart value) contains the text "105", because the case "shows no line and no number while the figure is hidden" checks that the document holds no "105". Its header comment about the percent tile is updated. Its boundary cases (100 shows no line, 105 shows the line, the unrounded decision, the hidden case) stay.
      - `tests/trade-checker/ui-sim-tiles-css.test.ts`: the `it.each` list `[".trade-sim-tile-high", ".trade-sim-tile-loss", ".trade-sim-tile-percent"]` becomes `[".trade-sim-tile-high", ".trade-sim-tile-drop-bad"]`. The "typical-streak keeps the default text colour" case and the shared-rule case stay.
    - Existing tests that must stay green (read first): `ui-sim-verdict-card-css.test.ts` (the verdict box markup, two paragraphs, `<StreakTiles` element), `ui-sim-input-panel-css.test.ts` and `ui-sim-run-again-bottom-css.test.ts` (selector lists of the Win size and Loss size rule and the Simulate column rule), `ui-values-nowrap-css.test.ts`, `ui-tile-label-case-css.test.ts`, `ui-css.test.ts`, `ui-panels-radius-css.test.ts`, `ui-source-scan.test.ts`, `sim-keys.test.ts`, `trade-keys.test.ts`, `catalogues.test.ts`, `ui-sim-verdict.test.tsx`, `ui-sim-form-state.test.tsx`, `ui-sim-footer.test.tsx`.
    - New tests (new files, each with a hand-worked comment): `tests/trade-checker/ui-sim-drop-tiles.test.tsx` (both tiles against a recomputation from the drop list, the two removed tiles gone, the Streak_Loss_Line unchanged under the tiles, hidden label and no percent sign; Property 16 for the tiles); `ui-sim-risk-row.test.tsx` (Loss size 50 on account 1000 gives "5.00% of account, costs included", position directly under Loss size, read-only markup, hidden case); `ui-sim-zero-account.test.tsx` (sentence in English and Bengali, outside the verdict box and `.trade-sim-results`, visible in learning mode); `ui-sim-account-learning.test.tsx` (only Win size hidden, only Loss size hidden, both: whole-document scan for every drop, balance, risk-row percent; the Risk row follows only the Loss size flag); `ui-sim-account-calls.test.tsx` (`simulateAccounts` runs once per change of its arguments, not for a language change, a tab change or a Check length change, and `simulateStreaks` gets no extra call); a CSS-text test for the new tile and row rules; a catalogue check that each new key exists in both files with the same placeholders and that Bengali is `needs-review`.
    - Depends on 13.1.
    - Close: full suite green, typecheck clean, report each changed assertion before and after.
    - _Requirements: 151.1-151.9, 152.1-152.7, 153.1-153.5, 157.1, 157.3-157.7, 158.1-158.8, 159.1-159.10, 160.1-160.8_

  - [x] 13.5 Faster account band
    - Requirement 149.5; design "accounts.ts" (the `simulateAccounts` note marked "Changed in group 13"). Change `apps/trade-checker/src/simulator/accounts.ts` only. In `simulateAccounts`, for each sample trade, sort the balances once with `Float64Array.from(column).sort()`, then read the 5th, 50th and 95th values from that one sorted list as `sorted[rankFor(percent, sorted.length) - 1]`, using `rankFor` from `./percentile` with `LOW_PERCENT`, `MEDIAN_PERCENT` and `HIGH_PERCENT`. Today `valueAtPercent` copies and sorts the same list three times. All results stay identical: the same band, the same drops, the same values. Drop the `valueAtPercent` import from `accounts.ts` if nothing else there uses it. Leave `percentile.ts` and every other source file unchanged. Engine_Core rules stay: no `Math.`, no rounding, no React, no DOM type, no browser global, no string that reads as a sentence, and comments describe the code and are not planning notes.
    - Existing tests that may change: none. `tests/trade-checker/sim-accounts.test.ts` already compares the band with `valueAtPercent` and must pass as it is. Existing tests read first, with no conflict found: `source-scan.test.ts`, `rounding-scan.test.ts`, `rate-literals.test.ts`, `planning-words.test.ts`, `analyse.test.ts`, `sim-percentile.test.ts`, `sim-oracle.test.ts`, `sim-run.test.ts`, `ui-simulator.test.tsx`, `ui-sim-stage.test.tsx`, `ui-sim-account-calls.test.tsx`, `ui-sim-account-learning.test.tsx`, `ui-sim-drop-tiles.test.tsx`.
    - Rules: do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never `Set-Content`, `Out-File` or shell redirection. If a test would have to change, do not change it; report the conflict and stop.
    - Depends on 13.2.
    - Close: full suite green (`npm test`, single run, PowerShell), root typecheck clean, report the files changed.
    - _Requirements: 149.5, 150.3, 160.7_

  - [x] 13.3 Account chart, placement and histogram label
    - Requirements 154, 155, 156, 157 (chart) and 158; design "Account chart", "Placement and text size", "Histogram bad-luck label".
    - New pure geometry file in `apps/trade-checker/ui` (for example `account-chart-layout.ts`; no React, no `Math.`, no rounding): x is `SIDE + trade / tradesPerRun x (WIDTH - 2 x SIDE)`; the vertical scale runs over the smallest and largest of every plotted low, middle, high and the starting account; when they are equal every line and the band sit at the vertical middle and no division by zero runs (`span === 0 ? 0 : (value - min) / span`). Own `viewBox`, not the Price_Chart's and not the histogram's.
    - New component (for example `account-chart.tsx`): the Account_Panel with the title "Account over {trades} trades" (trades through `fmt(tradesPerRun, 0)`), one inline `<svg role="img">` with an accessible name from a key (names the chart, trades per run and runs, says the text below summarises the data, holds no hidden figure) and `aria-describedby` to the text summary (use `useId`, as `StreakHistogram` does). Draw, in order: the shaded band between low and high, a solid middle line, a dashed line at the start value, then the labels "start", "trade 0", "trade {trades}" and "middle value" and no other label. All drawing parts `aria-hidden`. Caption "Shaded band: at each trade, at least 90 in every 100 runs are inside it. Line: the middle value at each trade." Summary "After {trades} trades, the middle account value is {middle}. At least 90 in every 100 runs are between {low} and {high}." from the last sampled trade, money with the currency symbol and 2 decimals through the formatter. Classes of its own: none of the `trade-chart-*` names. Shows nothing when the simulator inputs are invalid. While the Win size or Loss size is a Hidden_Figure it keeps its title and shows the hidden-answer label in place of the band, lines, labels, caption and summary (the trades count stays visible).
    - `apps/trade-checker/ui/simulator-panel.tsx`: mount the Account_Panel from the `band` of the one `simulateAccounts` result of task 13.2 (no second call). Put the Histogram_Panel and the Account_Panel in one new wrapper element, histogram first in the DOM, with no `order`.
    - `apps/trade-checker/ui/streak-histogram.tsx`: the Bad_Luck_Label `{streak}+: at least 1 run in 20` (streak is `fmt(figures.high, 0)`), an SVG `<text>` with its own class (not `trade-histogram-note`, `-tick` or `-axis`) in the wrong text token, anchored at the first bar with `bin.to >= figures.high` with the same start, middle or end rule as the most-common note. The `viewBox` keeps its width of 320 and extends upward (new smaller minimum y, larger height); every existing coordinate (`SIDE`, `TOP`, `BASE`, `NOTE_Y`, tick and axis positions, bar geometry) stays. The label hides with the bars under `isHistogramHidden`, with no new flag.
    - `apps/trade-checker/ui/trade-checker.css`: the wrapper is a flex or grid row inside `@container (min-width: 49rem)` on the Card (the Card is already the size container), each panel half the row with a 1rem gap; below that width the panels stack at full width. No `order`, no `-reverse`. Chart and label text sizes by the same band arithmetic as Requirement 129 so that text is at least 9.6px and at most 14px at 1440px, 400px and a Card content width of 49rem (on-screen size = font size x SVG width / viewBox width; at 1440px each panel is (804.67 - 16) / 2 = 394.33px, the SVG 356.33px, and font size 10 in a viewBox of 320 gives 11.1px). Keep any new rule inside the "Streak histogram" CSS block free of animation words (`ui-streak-histogram-css.test.ts` reads that block up to `.trade-sim-stones-more`). Check that the new `@container` block does not break the blocks that `ui-histogram-text-size-css.test.ts` reads.
    - `apps/trade-checker/i18n/en.json` and `bn.json`: Account_Panel title, chart accessible name, the three in-chart labels, caption, summary, Bad_Luck_Label.
    - Existing tests that may change in this task (Requirement 160.4; reason for each: this task makes the assertion wrong):
      - `tests/trade-checker/ui-histogram-text-size-css.test.ts`: the case "reads the parent layout values the result depends on" (line 107, `expect(tsx).toContain("viewBox={`0 0 ${WIDTH} ${HEIGHT}`}")`, because the `viewBox` gains a minimum y), and the full-Card-width model (the `svg` width used at about lines 61 to 101, 120 to 143: from 49rem the histogram panel is half the Card row). The limits stay: at most 14px at 1440px, at least 9.6px at 400px, the 320 `viewBox` width, and the cases "the band rules sit on the Card query container and use no order or -reverse". The working is rewritten in the comment.
      - `tests/trade-checker/ui-sim-streak-figures.test.tsx`: the case "reads verdict, line, tiles, histogram, then the result sentences, all new blocks outside .trade-sim-results" (about lines 152 to 183): `children.indexOf(histogram)` is -1 once the histogram is inside the new wrapper, so the assertion reads the wrapper's position (and the histogram before the chart inside it). Every other assertion in the case stays (verdict box first, tiles, results last, stones before the line, the summary and "1 in 20" text).
      - Fixtures only: the `SimulatorPanel` and `SimulatorResults` renders in `ui-sim-streak-figures.test.tsx`, `ui-sim-streak-loss-line.test.tsx`, `ui-simulator.test.tsx` and `ui-sim-stage.test.tsx` gain no further props in this task; if one needs a new value, name it in the report and keep the "105" rule of 13.2.
    - Existing tests that must stay green (read first): `ui-streak-histogram.test.tsx` (it reads bar attributes only: height 100, widths, x at most 320, not the `viewBox` or `HEIGHT`), `ui-streak-histogram-hidden.test.tsx`, `ui-streak-histogram-css.test.ts`, `ui-streak-histogram-fills-css.test.ts`, `ui-group11-a11y-order.test.tsx` (the `trade-chart-*` names stay with the Price_Chart; its `SOURCE_FILES` list names existing files only, so the new files are not read), `ui-values-nowrap-css.test.ts`, `ui-css.test.ts`, `ui-panels-radius-css.test.ts`, `ui-source-scan.test.ts`, `catalogues.test.ts`, `ui-sim-verdict-card-css.test.ts`, `ui-simulator.test.tsx` and `ui-sim-stage.test.tsx` call counts.
    - New tests (new files, each with a hand-worked comment): the geometry (Property 15): account 1000 with a low of 800 and a high of 1200 puts the start line at the vertical middle; the flat range (win rate 100, win size 0, every balance 1000) gives finite coordinates and no division by zero; x is non-decreasing; the chart markup, labels, caption, summary text, accessible name, `aria-describedby`, `aria-hidden` parts, no `style`, no colour literal, no gradient, no `trade-chart-*` class; the hidden cases (Property 16: Win size only, Loss size only, both, with a whole-document scan); no chart for invalid inputs; the histogram label (text, class, colour, `viewBox` values, every old coordinate unchanged, band position, anchor rule, hidden with the bars); the placement and text-size CSS test (side by side from 49rem, stacked below, DOM order, no `order` or `-reverse`, text between 9.6px and 14px at 1440px, 400px and 49rem, with the arithmetic in a comment); catalogue parity for the new keys.
    - Depends on 13.5.
    - Close: full suite green, typecheck clean, report each changed assertion before and after.
    - _Requirements: 154.1-154.17, 155.1-155.7, 156.1-156.7, 157.2-157.7, 158.1-158.8, 159.5, 160.1-160.8_

  - [x] 13.4 Checkpoint - Ensure all tests pass, ask the user if questions arise.
    - Group 13 ends here. Run the full suite and the root typecheck, and build both apps. List every existing test changed in group 13 with its assertion before and after, every part skipped and why, and every conflict found. Confirm: `simulateStreaks`, `summarise`, `hitShare`, `streakLoss`, `streakLossPercent`, the verdict box, the stones, the "1 in 20" line, the longest-streak sentence, the chance sentence and the runs note are unchanged; `src` holds only the new `accounts.ts` and its export line as changes; no `skeleton` file, no Protected_File and no `package.json` changed. The visual check of Requirement 155.7 is for the user (task 8).
    - Depends on 13.3.
    - _Requirements: 161.1-161.5_

- [x] 14. Physics display fixes
  - Group 14 implements Requirements 162 to 165 and the design section "Group 14: Physics display fixes". It runs after group 13 (after 13.4) and before task 8, as one task, 14.1. Task 8 stays last.
  - Rules for group 14 (Requirement 164):
    - Do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never `Set-Content`, `Out-File` or shell redirection.
    - Before editing any code, read every existing test that reads the files the task changes, including the generic tests that scan every CSS rule, catalogue or source file, and check each planned change and each CSS declaration against them.
    - Test exception (one edit only): in `tests/physics/catalogue.test.ts`, solution texts test (about line 308), the regex `(?<![0-9.])${escapeRegExp(shown)} ${escapeRegExp(unit)}` gets `\u00a0` in place of the single normal space, that character only. Change no other existing test. Report all other conflicts at once and, if there are any, stop before editing anything.
    - No Protected_File change (`scan.ts`, `app-scan.ts`, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` file, the Vitest config). No file under `skeleton`. The Trade_App, the checkboxes, the sliders and the bats stay unchanged. No new key and no `ui.` key.

  - [x] 14.1 Predict radios and no break inside a formula
    - Files that change: `apps/physics/src/physics.css`; `apps/physics/i18n/en.json`; `apps/physics/i18n/bn.json`; new test files; and, only if a normal-space-to-non-breaking-space assertion requires it, the existing test `tests/physics/catalogue.test.ts` (see the permitted exception).
    - Step 0, before editing any code: read every existing test that reads those files, including the generic scans (the shared UI CSS test, the Physics theme CSS test, the `ui-css` and tap-size checks that read `skeleton/shell.css`, the catalogue, key and placeholder-parity tests, the Physics content tests that compare displayed text with catalogue text, the source and planning-word scans, and any test that searches strings for a normal space). Check each planned change and each CSS declaration against them. Report all conflicts at once and stop if there are any other than the permitted exception.
    - Permitted exception (one edit only): in `tests/physics/catalogue.test.ts`, solution texts test, about line 308, the regex `(?<![0-9.])${escapeRegExp(shown)} ${escapeRegExp(unit)}` gets `\u00a0` in place of the single normal space, that character only. Change no other existing test.
    - Fix 1 (Requirement 162): the approved radio plan is unchanged. In `apps/physics/src/physics.css`, use the selector `.hh-root .hh-physics-prediction .hh-physics-prediction__option input[type="radio"]` (specificity (0,4,1)) with `1.25rem` size, `appearance: none`, `margin: 0`, `box-sizing: border-box`; unchecked uses the `--hh-color-field` fill and the `--hh-color-control-border` border; checked uses `--hh-color-primary`; row `min-height: 2.75rem`; the label fills the row, with an empty `::after` covering it. Keep the focus ring of `.hh-root input[type="radio"]:focus-visible`, and make the label fill the row (or the row the label) with `min-height: 2.75rem` so the whole row, including the empty space beside the label, selects the option. Do not edit `skeleton/shell.css`. Only `--hh-*` properties, plain CSS, no inline style, no `transition`, no new `@keyframes`, no `order`, no `-reverse`. The bats stay exactly as they are: no bat rule, element or keyframes changes.
    - Fix 2 (Requirement 163): in `apps/physics/i18n/en.json` and `bn.json`, use the `\u00a0` escape (never the raw character) as follows. A number and its unit never break: the space between them is `\u00a0` everywhere. A WORD formula (written mostly in words, such as "Cost = energy in kWh × price per kWh" or "Total energy = energy for one day × number of days") keeps its normal spaces and may wrap; only a number and its unit inside it use `\u00a0`. A SYMBOL formula (letters, numbers and operators, such as "V = I × R"), counted as written with normal spaces: at 15 characters or fewer, every space is `\u00a0` and it never breaks ("V = I × R" is 9 characters, so no break); longer than 15, it may break just before an "=" sign even with only one "=": the space before each "=" stays a normal space and every other space is `\u00a0` ("1 ÷ R = 1 ÷ R1 + 1 ÷ R2" is 23 characters, so it keeps a normal space only before "="). In a chain with several "=", the space before each "=" stays normal and the others are `\u00a0`. Change no word, number, symbol, key or review mark. Keep UTF-8 without byte-order mark and the `{ text, review }` shape of Bengali entries. Edit with the editor tool only, never a PowerShell regular expression.
    - Width check (Requirement 163.8-163.11): the card text width at 360px is 270px (360 - 2 × 16 shell side space - 2 × 28 Card padding - 2 × 1 border); the Practise hint text column is about 160px. Widths are estimated, because the font cannot be measured: 0.7em per non-space glyph and 0.3em per space at 16px (for example "V = I × R" with all spaces non-breaking is 5 × 0.7 + 4 × 0.3 = 4.7em = 75.2px). Write the model out in the report. For each unbreakable piece (from one "=" to the next, or from the formula start or end to the nearest "="; also each number-and-unit piece), if it is wider than the 160px hint column but fits the 270px card, accept the existing `overflow-wrap` fallback on `.hh-physics-practise`, list that piece in the report, and continue. STOP and report only if a SYMBOL formula piece is wider than 270px. Do not stop on a word formula, because it wraps. List every word formula left breakable in the report (key, language, text).
    - New tests (new files, each with a hand-worked comment): a CSS-text test for the radio rules (1.25rem = 20px at a 16px root; row `min-height` 2.75rem = 44px; the checked colour; the selector scope and specificity (0,4,1), above the shared shell rule's (0,2,1); no `transition`, `order` or `-reverse`; `skeleton/shell.css` rule unchanged); a catalogue test that, for each key, reads every `\u00a0` (U+00A0) in the English and the Bengali text as a normal space and proves the text equals the old text, with the same keys and the same review marks, and that no raw U+00A0 stands in the file text. The catalogue test also checks that no word formula has `\u00a0` anywhere except between a number and its unit, and that every symbol formula longer than 15 characters has a normal space only before each "=".
    - Report each changed assertion before and after.
    - Run the full suite (`npm test`, single run, PowerShell) and the root typecheck. The report lists the files changed, the changed assertion before and after, every word formula left breakable (key, language, text), every piece accepted on the `overflow-wrap` fallback, the width model and the results, then stop.
    - _Requirements: 162.1-162.10, 163.1-163.12, 164.1-164.12, 165.1-165.5_

- [x] 15. Physics Practise look fixes
  - Group 15 implements Requirements 166 to 175 and the design section "Group 15: Physics Practise look fixes". It runs after group 14 (after 14.1) and before task 8, as two tasks, 15.1 and then 15.2. Task 8 stays last.
  - Rules for group 15 (Requirement 166):
    - Do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never `Set-Content`, `Out-File` or shell redirection. Pass these rules to every sub-agent.
    - Before editing any code, read every existing test that reads the files the task changes, including the generic tests that scan every CSS rule, catalogue or source file, and check each planned change and each CSS declaration against them.
    - Change no Protected_File (`scan.ts`, `app-scan.ts`, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` file, the Vitest config). No file under `skeleton`. No catalogue text and no key. No logic. The bats stay exactly as they are.

  - [x] 15.1 Circuit, earlier hints, progress steps, answer border and ideal-battery note
    - Files that change: `apps/physics/src/physics.css`; new test files; and ONLY the existing tests that pin an appearance or layout style that one of the five fixes must change. Name each such test after Step 0, with the assertion and the reason. The design's "Tests checked" paragraph lists the likely ones: the earlier-hints plain-text case of `tests/physics/hint-box-css.test.ts`; the Practise note-accent and note-background assertions of `tests/physics/theme-css.test.ts` (the explore-step note assertions stay; check first the case that the note selectors have no colour override and no hiding declaration, because the hidden heading is a different selector); in `tests/physics/stage-shade-panel.test.ts` the shade-placement cases (position, inset, z-index, radius and box-shadow of the shade rule, and the case that the Stage has no `position`) and the case that the battery and ammeter bodies take the panel colour (they become `fill: none`); `tests/physics/stage-shade.test.ts` only if it pins the shade's declarations; `tests/physics/stage-caption-pill.test.ts` only if its circuit-box case reads the Stage rules this task touches; and any case that pins the double or dashed step borders. The tests the design lists as never changing stay as they are (header, header-single-name, assumptions-fold, content-assumptions, visual-theme, label-fit, circuit-drawing, stage, hint-stack, ghost, spider position and narrow, ui-shell-css, header-card-fit-css, decorative-glyphs, the no-transition/one-@keyframes case, the key tests and every Protected_File). No `skeleton` file (including `skeleton/shell.css`), no `en.json` or `bn.json` edit, no logic, and no source file under `apps/physics/src` unless the design says a class hook is truly needed (it says none is expected; if one is needed, stop and report).
    - Step 0, before editing any code: read every existing test that reads the files this task changes (`physics.css`, the Physics catalogues and the Physics source files), including the generic tests that scan every CSS rule, catalogue or source file: the shared UI CSS test, the Physics theme CSS test, the label fit test, the tap-size checks, the scans for no `transition`, no new `@keyframes`, no `order`, no inline style and no `!important`, the key coverage tests, the catalogue and source scans, and the planning-word scan. Check each planned change and each CSS declaration against them. A test may be updated only for an appearance or layout style that one of the five fixes must change, and for that style only. Never change a test of calculations, logic, key coverage, accessible names, shown text or hidden answers, or a Protected_File. Report all other conflicts at once and, if there are any, stop before editing anything.
    - Fix 1 (Requirement 167): the cause of the faint inner rectangle is known. `skeleton/shell.css` sets `.hh-physics-stage { position: relative; }`, which makes that element the containing block of `.hh-physics-stage__shade`, so the inset shadow covers only that box instead of the whole panel and its edge shows. `tests/physics/stage-shade-panel.test.ts` misses it because it reads only `physics.css`. Fix it in `physics.css` only; `skeleton/shell.css` stays unchanged. Use the design's approach: put the inset shadow (`var(--hh-physics-stage-shadow)`) on the panel `.hh-shell .hh-shell__stage`, and change the `.hh-physics-stage__shade` rule so it no longer draws a shadow (drop its position, inset, z-index and radius; the empty `aria-hidden` element stays in the markup). Do not make the Stage `position: static`, because that would move the spider. The shade then reaches every edge of the panel, the spider and the Assumptions button stay where they are, and nothing scrolls sideways at 360px. The battery and ammeter bodies may become `fill: none` (read `layout.ts` and `parts.tsx` first: the wires stop at the body edges); if a fill is kept it uses `--hh-color-stage` only. The shade-placement assertions of `tests/physics/stage-shade-panel.test.ts` (and `stage-shade.test.ts` only if it pins the shade's declarations) may change for this fix only, each reported before and after. The new Fix 1 test reads both `skeleton/shell.css` and `physics.css` (shadow on the panel, shade rule draws no shadow, spider and Assumptions rules unchanged, no new `transition`, `order` or `-reverse`). State the fix applied in the report. At a laptop width, make the circuit larger so it fills the Stage panel's inner width, and stack the Stage content as the caption at the top, the circuit centred vertically in the free space, and the status chip below, by CSS with no `order` and no DOM change. Keep circuit labels 16px to 24px at every width from 360px to 1400px (the label fit test may change only in numbers that depend on the new size, and must still prove the band, with new hand-worked figures). The circuit must not overlap the spider or the Assumptions button, and the page must not scroll sideways at 360px.
    - Fix 2 (Requirement 168): style `.hh-feedback__earlier-hint` below the current Hint_Box as a small quiet box: muted text, `var(--hh-border-thin)` border, the box radius, one wrapping grid or flex row with the lantern first and the label, text and level after it. No hiding, clipping or line clamp. DOM order, class names and the position of Requirement 55 stay.
    - Fix 3 (Requirement 169): style `.hh-physics-steps__item` as pills. Done: green tick and green text. Current: orange fill, dark button text, bold. Upcoming: muted outline and muted text. Draw the joining lines with an empty generated `::before`, shown only from 90rem (the width from which the nav stays on one line) so no joiner can hang at the start of a wrapped row. `aria-current="step"` and the tick's accessible name from `physics.header.step-done` stay unchanged.
    - Fix 4 (Requirement 170): give the answer input a border colour of `var(--hh-color-wrong)` (2px width kept). Do not use `aria-describedby` or `.hh-feedback__message` as the hook. The hook is the presence of `.hh-feedback__hint` or `.hh-feedback__misconception` inside the same `.hh-practise`, in `physics.css` only, with the design's selector: `.hh-physics-practise .hh-practise:has(.hh-feedback__hint, .hh-feedback__misconception) input.hh-input`. A rejected input before any wrong try must not turn the box red (no hint at level 0, no misconception); after an earlier wrong try the border stays red. Verify from `skeleton/src/update.ts` and the practise UI (read only) that the two classes show exactly in the wrong-try states and that the border is cleared when the step is answered correctly or the next step starts (feedback is null). The messages stay. If no such hook exists without a `skeleton` change, stop and report. Report how the answer box looks after the answer is revealed (input disabled; by `update.ts` the revealed feedback has no hint, so it is red only where a misconception matched and plain where none did), checked against the markup.
    - Fix 5 (Requirement 171): on Practise only, show the ideal-battery statement as one small muted line (0.8125rem, muted token, `list-style: none`, no orange bar, no tinted note background). Hide the "Assumptions" heading visually with a visually-hidden technique, keeping it in the document and the accessibility tree (never `display: none`, `visibility: hidden` or `hidden`). The Assumptions button and its folded block stay unchanged. Scope every rule to `.hh-physics-practise` so Predict and Observe keep both notes as they are. For the energy problem no bare heading may show while the block is closed.
    - New tests (new files, each with a hand-worked comment where a figure is checked): a CSS-text test for each of the five fixes (for example the circuit width figure 746 - 50 = 696px and the label 15 x 696 / 640 = 16.3px; the pill radius and the three step states; the earlier-hint box values; the wrong-border selector, token and width; the muted note values and the visually-hidden heading). Also a render test of the Practise panel for the answer box in five states: a wrong value with a misconception, a wrong value without one, a rejected input before any wrong try, a correct answer, and the next step, with a hand-worked comment saying which states match the selector (red: the first two; not red: the last three). If jsdom cannot match `:has()`, check the presence or absence of `.hh-feedback__hint` and `.hh-feedback__misconception` inside `.hh-practise` for each state instead, and let the CSS-text test cover the selector.
    - Report each changed assertion before and after.
    - Run the full suite (`npm test`, single run, PowerShell) and the root typecheck. The report lists the files changed, each changed assertion before and after, the fix applied for the faint rectangle in Fix 1, how the answer box looks after the answer is revealed, and the results, then stop. Do not commit anything.
    - _Requirements: 166.1-166.13, 167.1-167.10, 168.1-168.6, 169.1-169.9, 170.1-170.9, 171.1-171.9, 172.1-172.5_

  - [x] 15.2 Steady Stage on Practise, and 16px circuit labels at 360px
    - Task 15.2 runs after 15.1 and before task 8. It carries out Requirements 173 to 175 and the design section "Task 15.2: Stage does not move on Practise, and 16px labels at 360px". Both fixes are CSS in `apps/physics/src/physics.css`.
    - Rules (Requirement 175.1): no file under `skeleton` (read `skeleton/shell.css`, do not edit it), no catalogue text, no key, no logic, the bats exactly as they are, no Protected_File (`scan.ts`, `app-scan.ts`, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` file, the Vitest config). Do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never `Set-Content`, `Out-File` or shell redirection. Pass these rules to every sub-agent.
    - Files that change: `apps/physics/src/physics.css`; `tests/physics/label-fit.test.ts`; one new test file for Fix A (Requirement 173.9); a new test file for Fix B (Requirement 174.9); and ONLY the existing tests that Fix A or Fix B makes wrong in a layout or label-size assertion (Requirement 175.3), such as the label-size case of `tests/physics/theme-css.test.ts`. Name each such test after Step 0, with the assertion and the reason.
    - Step 0, before editing any code (Requirement 175.2, 175.4): read every existing test that reads `apps/physics/src/physics.css` or `skeleton/shell.css` (grep `tests/` for `physics.css`, `shell.css`, `hh-shell__stage`, `hh-shell__body`, `hh-bulb__label` and `@container`), including the generic tests that scan every CSS rule, catalogue or source file: the no-`transition`, no-`order`, no-`-reverse`, no-inline-style and no-`!important` scans, the "animation only on flicker selectors, one @keyframes" case, the token-only and no-new-palette-value checks, the contrast checks, the Stage tests (`stage-shade-panel`, `stage-shade`, `stage-caption-pill`, `stage.test.tsx`), the spider and shell CSS tests, the tap-size checks, the key-coverage tests and the planning-word scan. Check each planned declaration against them. Only a layout or label-size assertion that Fix A or Fix B makes wrong may change, including `tests/physics/label-fit.test.ts`. Never change a test of calculations, logic, key coverage, accessible names, shown text or hidden answers, or a Protected_File. Report all other conflicts at once and, if there are any, stop before editing anything.
    - Fix A (Requirement 173): state the cause in the report (`.hh-shell__body` has `align-items: stretch`, so the Stage panel is as tall as the Card and the centred circuit moves down when hints grow the Card). In `physics.css` only, inside `@media (min-width: 66.75rem)`, add a rule with a selector like `.hh-shell__body:has(.hh-physics-practise) > .hh-shell__stage` (check the real class names in `apps/physics/src/stage` and `app.tsx`) declaring `align-self: flex-start` and `min-height: 36.875rem`. A comment shows the working: 35rem + 1.5rem + 26.25rem = 62.75rem = 1004px; 1004px + 64px = 1068px = 66.75rem. If `skeleton/shell.css` or `physics.css` shows a different basis or gap, use the values found, redo the working and report the difference. The circuit stays centred, the DOM order and the caption and chip positions stay, Predict, Observe and the stacked layout do not match, and no `order`, `-reverse`, `transition`, inline style or new palette value is added.
    - Fix B (Requirement 174): state the cause in the report (13.9px at 360px, below the 16px floor of Requirement 17.8). Fix: the circuit uses the 24px side padding of the Stage panel in the narrow band. First verify in the files and report: (a) the real class names of the circuit and the Stage in `apps/physics/src` and `skeleton/shell.css`, (b) that `--hh-panel-padding` on the Stage is 1.5rem (24px, 48px in total), (c) that the container of the query is the Stage content box, so the rule inside the query reaches the circuit as a descendant, and (d) that nothing clips or scrolls sideways (overflow on the Stage, the panel and the Shell, and the width and max-width rules of the circuit). If any check fails, stop and report. Then, in `physics.css` only, inside `@container (width < 20rem)`, add `.hh-physics-stage > .hh-circuit { margin-inline: calc(var(--hh-panel-padding) * -1); width: calc(100% + var(--hh-panel-padding) * 2); }` and keep `margin-block: auto`. There is no fourth font size and no `font-size` in that block. The three existing sizes (32, 22, 15 units) and thresholds stay. No `order`, `-reverse`, `transition`, `!important`, inline style or new palette value. Hand check: drawn width = content + 48 when the content box is below 320px, otherwise the content box. At 360px: panel 328, content 278, drawn 326, 32 x 326 / 640 = 16.3px. At 401px: content 319, drawn 367, 32 x 367 / 640 = 18.35px. At 402px: content 320, drawn 320, 32 x 320 / 640 = 16px. If the overlap check in `label-fit.test.ts` finds labels overlapping at 32 units, stop and report the labels and widths. Do not change the circuit layout, label text or any other size to hide it.
    - `tests/physics/label-fit.test.ts` (Requirement 174.7) changes in two places only: the width model becomes `drawn(w) = stageWidth(w) - 50` (48px padding + 2px border, with comments saying why) plus the 48px rule (content below 320px gives drawn = content + 48), with every worked figure redone by hand (for example w = 360: S = 328, content 278, drawn 326, size 32, 32 x 326 / 640 = 16.3; w = 1400: S = 1336, Stage 726, content 676, size 22, 22 x 676 / 640 = 23.24), and the numbers that depend on it (sizes 32, 22, 15; the widths where the size or the columns change; the CSS text of the `(width < 20rem)` block, which `^@container \(width > [\d.]+rem\)$` does not match). Recompute those widths, with each figure in a comment. The test must still prove 16px to 24px for every label from 360px to 1400px (minimum and maximum) and still prove no overlap, at 32 units.
    - New tests (new files, hand-worked comments): Fix A CSS-text test (Requirement 173.9): `skeleton/shell.css` still has `align-items: stretch`; the new rule declares `align-self: flex-start` and `min-height: 36.875rem`; it sits inside `@media (min-width: 66.75rem)`; the selector starts at `.hh-shell__body`, reaches `.hh-shell__stage` and is scoped by `:has(.hh-physics-practise)`; no rule matches Predict or Observe; no new `order`, `-reverse` or `transition`; comment: 36.875rem x 16 = 590px; 35rem + 1.5rem + 26.25rem = 62.75rem = 1004px; 1004px + 64px = 1068px = 66.75rem. Fix B test (Requirement 174.9): the narrow rule in the CSS text (selector `.hh-physics-stage > .hh-circuit` inside `@container (width < 20rem)`, `margin-inline: calc(var(--hh-panel-padding) * -1)`, `width: calc(100% + var(--hh-panel-padding) * 2)`, `margin-block: auto`), no `font-size` in a `(width < 20rem)` block, and the label size computed at 360px, 401px and 402px: 32 x 326 / 640 = 16.3, 32 x 367 / 640 = 18.35 and 32 x 320 / 640 = 16.
    - Report each changed assertion before and after.
    - Run the full suite (`npm test`, single run, PowerShell) and the root typecheck. Both must pass: the suite green and the typecheck clean. The report lists the files changed, each changed assertion before and after, the cause of Fix A and of Fix B, and the results, then stop. Do not commit anything.
    - _Requirements: 173.1-173.10, 174.1-174.10, 175.1-175.7_

- [x] 16. Practise feedback display
  - [x] 16.1 Hint number first in every hint box, and a Note box that stands out
    - Carries out Requirement 176. Runs after task 15.2 and before task 8. Display only: no engine logic, no calculation, no i18n file, no key. No Protected_File changes. Do not commit.
    - Files that change: `skeleton/src/ui/practise-parts.tsx` (part order), `skeleton/src/ui/ui.css` (hide "Hint" in hint boxes, bold level, Note box style), `apps/physics/src/physics.css` (earlier hint text on its own line, Note bar over the Physics full border), the three existing tests named in Requirement 176.10, and the new tests `tests/practise-feedback-order.test.tsx` and `tests/practise-feedback-css.test.ts`.
    - Report each changed assertion before and after, and the contrast ratio of the orange on the note background in each app. Run `npm test` (typecheck, then the full suite). Both must pass.
    - _Requirements: 176.1-176.10_
  - [x] 16.2 The current answer stands out
    - Carries out Requirement 177. CSS only: no markup, words, i18n, key or engine logic. No Protected_File changes. Do not commit.
    - Files that change: `skeleton/src/ui/ui.css`, `apps/physics/src/physics.css` (conflicting rules only), `tests/ui-practise-empty-boxes.test.tsx` (one assertion) and the new `tests/practise-answer-css.test.ts`.
    - Report the contrast ratios and each changed assertion before and after. Run `npm test`.
    - _Requirements: 177.1-177.10_

- [x] 17. Trade Learn, Check and Simulate display fixes (Requirements 178 to 195)
  - Group 17 runs after group 16 and before task 8. Changed in group 17: the run order is A, B, C, D, E, F, G, H, I, J, M, K, N, O, L, P (Requirement 195 criterion 2), with the task numbers unchanged: 17.1-17.3, 17.4, 17.5-17.7, 17.8-17.9, 17.10-17.12, 17.13-17.14, 17.15, 17.16, 17.17, 17.18-17.19, 17.26, 17.20-17.22, 17.27-17.29, 17.30-17.31, 17.23-17.25, then the checkpoint 17.36 (17.32-17.35 are deferred). Task numbers in the list below follow the item letters and are not in run order; the Task Dependency Graph holds the run order. The run does not stop between 17.5 and 17.7, 17.18 and 17.19, 17.23 and 17.25, 17.27 and 17.29, or 17.32 and 17.35. If the user stops the run early, task 17.36 runs after the last finished item. Settled answers: the bats pass in front of the Scene_Strip and behind everything else; the Finish_Box replaces only the Completed screen; the shared `PractisePanel` option is accepted and is off for Physics; the optional rates flag is accepted; thin `src` functions are accepted only if they reuse existing functions with no new formula; new keys may be listed in `trade-keys.ts` and `learn/keys.ts` after the key tests are read. Tasks that still carry a stop condition (a protected test fails, `GivenValue` or `StepConfig` would change, a new formula would be needed) keep it.
  - House rules for every group 17 task (H1 to H10). Each task below still states its own specifics and refers to these by number.
    - H1: No change to engine logic, the hint ladder, the budget rules or fee maths. If an item cannot be done without that, stop and ask.
    - H2: Physics looks and behaves exactly as before, except the bats in item B. A change in `skeleton/src/ui` is allowed only for presentation, as an option that is off for Physics, and the task names the file and the reason. Option names, type names and comments avoid the substrings that the `skeleton/src/ui` scan bans (`bulb`, `light`, `dim`, `sound`, `audio`, `voltage`, `resistance`, `lamp`, `flicker`, `glow`, `color`, `colour`, `volume`, `ohm`).
    - H3: All user text goes through the i18n catalogues. English entries are plain strings. Bengali entries are `{ text, review: "needs-review" }`, with the same `{name}` set in both languages, Western digits, and the Trade reader addressed as আপনি. `apps/trade-checker/i18n/bn.json` is edited with the editor tool only, in UTF-8 with no byte-order mark, never with a scripted or regular-expression rewrite.
    - H4: No hard-coded JSX text, no hard-coded `aria-label`, no inline `style` attribute, no inline colour, no `toFixed`, `Math.round` or other rounding call in UI code. New CSS classes start with `hh-` (shared) or follow the existing `trade-` naming (Trade). No `order` and no `-reverse` in a Trade stylesheet.
    - H5: Never edit `scan.ts`, `app-scan.ts`, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` file or the Vitest config.
    - H6: Each task lists the files that change and every existing test that must change, with the assertion before and after. No other test may change. Before editing, the task reads every existing test that reads a changed file (including the generic scans). If another test fails, the task stops and reports the test and the assertion.
    - H7: No planning or workflow wording in any repository file, comments included. Do not save the text of the request that started this group in any file.
    - H8: In Learn mode, nothing new may show a value that equals an unanswered step. Every new number goes through the existing formatter (`fmt`).
    - H9: Every task ends with the full test suite (`npm test`, single run, PowerShell) and the typecheck passing, stated in the task report. Do not commit, push, check out, reset, clean or stash. Edit files with the editor tool only.
    - H10: Changed in group 17: the design questions are answered (see the group 17 order note above and each task's "Answered" line). A task keeps a stop only for its stop condition (a protected test fails, `GivenValue` or `StepConfig` would change, a new formula would be needed). Tasks that add a catalogue key check, before editing, `apps/trade-checker/src/trade-keys.ts` and `apps/trade-checker/src/learn/keys.ts`; new keys are accepted in those lists where the lists hold keys of their group, after reading `trade-keys.test.ts`, `catalogues.test.ts` and `sim-keys.test.ts` first (`sim-keys.ts` is not changed).
  - _Requirements: 178.1-178.11, 195.1-195.3_

  - [x] 17.1 Item A: hidden label becomes one short word (catalogue)
    - House rules H1 to H10 apply. Specifics: catalogue text and the tests that spell the old text only.
    - Change `apps/trade-checker/i18n/en.json` and `bn.json`: `trade.learn.hidden` becomes "Hidden" (English) and "লুকানো" (Bengali, Needs_Review_Entry). Old English: "Hidden until you answer this step." Old Bengali: "এই ধাপের উত্তর না দেওয়া পর্যন্ত লুকানো।"
    - Add the key `trade.learn.hidden-note` with the old sentences: English "Hidden until you answer this step." and Bengali "এই ধাপের উত্তর না দেওয়া পর্যন্ত লুকানো।" (Needs_Review_Entry). The key is listed in a key list only after the H10 check.
    - Existing tests that change, each reported before and after: `tests/trade-checker/ui-account-chart.test.tsx` (`HIDDEN_PANEL` and the case that expects "Hidden until you answer this step."), and every other test found by searching `tests/` for that sentence; before: expects the sentence in the hidden spot, after: expects "Hidden". `ui-learn-hiding.test.tsx` changes only if its `hiddenLabelCount` reads the sentence; the task says how.
    - Close: full suite green, typecheck clean.
    - _Requirements: 179.1, 179.8, 178.3, 178.4_

  - [x] 17.2 Item A: one shared Hidden_Spot class that wraps, applied to every hidden place
    - House rules H1 to H10 apply. Specifics: Trade_UI and `trade-checker.css` only.
    - First step: list every place that writes `fmt` output by searching `apps/trade-checker/ui` for `fmt(`, `isHiddenAnswer` and `symbolFor`, and record the list in the task report. It must cover: Check tiles, Simulate tiles, Simulate Stage money rows and Risk per trade row, Checks list values, Verdict_Card headline and stone text (hidden `{observed}` inside a sentence), Price_Chart hidden line, Price ladder, Outputs, Charges, Break-even and Edge sections, charge summary, Streak_Loss_Line, histogram and Account_Panel.
    - Add one class (for example `trade-hidden`) set on the element that holds the hidden label, using the existing `isHiddenAnswer` guard of `hidden-answer.ts`. CSS in `trade-checker.css`: font size at most 0.875rem, `white-space: normal`, `overflow-wrap: anywhere`. A visible number keeps its nowrap and 1.875rem rules (Requirements 76 and 111). A hidden label inside a sentence shows as the one word, with no currency symbol, percent sign or unit.
    - Existing tests that change, each reported before and after: tests that check `white-space: nowrap` or the tile figure size on the hidden label only (`ui-values-nowrap-css.test.ts` stays unchanged unless it reads the hidden label; the task says). No other test.
    - New tests: a render test for each place group, and a CSS-text test for the wrap rule, with a hand-worked comment (label length 6 characters, at 360px it wraps inside a 10.625rem tile).
    - Close: full suite green, typecheck clean.
    - _Requirements: 179.2-179.4, 179.6, 179.7, 179.9_

  - [x] 17.3 Item A: Hidden_Note shows once per tab
    - House rules H1 to H10 apply. Specifics: Trade_UI only; shows `trade.learn.hidden-note` once, above the tiles of a tab, only while at least one Hidden_Spot is on the active tab.
    - Add the note element in `apps/trade-checker/ui/trade-app.tsx` (and the Simulate Card where its tiles sit), with a pure helper that reports whether any hidden label is shown on a tab. Show nowhere else. While no Hidden_Spot is on the tab, no note shows.
    - Existing tests that change: `ui-learn-hiding.test.tsx` only if `hiddenLabelCount` counts the note text; before and after reported.
    - New test: the note shows once per tab in Learn mode and not outside Learn mode, with the count worked in a comment.
    - Close: full suite green, typecheck clean.
    - _Requirements: 179.5, 179.9_

  - [x] 17.4 Item B: bats behind every panel
    - House rules H1 to H10 apply. Specifics: `skeleton/shell.css` only, plus tests. This is the one Physics change allowed (Requirement 180): the bats show in both apps.
    - Answered (was a stop-and-ask): the bats pass in front of the Scene_Strip and behind everything else (Header, Body, panels, footer). The bats container stays after the Scene_Strip in the DOM and shares its stacking order.
    - Change the bats container `z-index` so it is below the Header and the Body. Under Reduced_Motion the bats stay in the same layer and do not move. Keep every other bat rule: at least three bats, flat fills, opacity at most 0.4, each at most 4rem wide, own path and duration 15 to 30 seconds, `pointer-events: none`, `aria-hidden`, no `z-index` on a single bat rule, DOM position after the Scene_Strip.
    - Existing tests that change, each reported before and after: `tests/shell-bats-css.test.ts`, case "the bats container sits above the Body and no bat rule sets a z-index": before `z-index` greater than `BODY_Z`, after a value below `BODY_Z`; case "under reduced motion the container drops below the Body ...": before the reduced-motion block lowers the container, after the value stays below `BODY_Z` and the reduced-motion block no longer changes the layer. `shell-bats-bands-css.test.ts`, `theme-contrast.test.ts`, `shell-svg.test.tsx` and `ui-shell.test.tsx` stay unchanged.
    - New test: reads `skeleton/shell.css`, checks the container `z-index` against the Header and Body values, with the working in a comment.
    - Close: full suite green, typecheck clean. Hand check goes to task 8.
    - _Requirements: 180.1-180.9_

  - [x] 17.5 Item C: failing reproduction test for the Learn finish
    - House rules H1 to H10 apply. Specifics: a test file only, no code change.
    - Answered (was a stop-and-ask, Requirement 181): while `learning` is true there is no Start button and no other start button, also when every step is resolved but the phase is not completed. The existing Continue button (`ui.practise.advance`) stays on the last step with its feedback or revealed solution, there is no Leave button once every step is resolved, and the inputs still unlock as `isEnded` does today. The Finish_Box replaces only the Completed screen, when the phase is completed. It holds the heading, the final answers for every step (revealed steps included) and one "Practise again" button.
    - Add a failing test (new file) that runs the learning problem until every step is resolved and checks: no Start button, no Leave button, Continue present, Finish_Box absent; then presses Continue (the phase is completed) and checks: Finish_Box present with the final answers (revealed steps included), exactly one button "Practise again", no Start button, no Leave button. Note: the `runToEnd` helper in `ui-learn.test.tsx` stops before the last Continue press, so the new test presses it itself. Cause read from the code: in `trade-app.tsx` `started` is `learning && !isEnded(engineState)`, and `isEnded` is true as soon as no practise step is unresolved, so at that point `LearnPanel` shows the Start button again and a press runs a new round with no message. The test fails while the bug exists and is reported as failing on purpose.
    - Close: full suite green apart from this one reproducing test, reported as failing on purpose; typecheck clean.
    - _Requirements: 181.1, 181.11_

  - [x] 17.6 Item C: Finish_Box catalogue keys
    - House rules H1 to H10 apply. Specifics: catalogue only.
    - Add `trade.learn.finished-title` ("You have finished all the lessons!" / "আপনি সব পাঠ শেষ করেছেন!"), `trade.learn.practise-again` ("Practise again" / "আবার অনুশীলন করুন") and `trade.learn.final-answers` ("Final answers" / "চূড়ান্ত উত্তর"). Check key lists first (H10).
    - Existing tests that change: none expected; the key tests must stay green.
    - Close: full suite green apart from the 17.5 reproducing test, typecheck clean.
    - _Requirements: 181.8, 178.3, 178.4_

  - [x] 17.7 Item C: Finish_Box component and wiring
    - House rules H1 to H10 apply. Specifics: new `apps/trade-checker/ui/finish-box.tsx`; changes `trade-app.tsx` and `learn-panel.tsx`; no change under `skeleton`.
    - While `learning` is true, show no Start button and no Leave button once every step is resolved (change the `started` / button logic in `trade-app.tsx` and `learn-panel.tsx`), keep the Practise panel and its Continue button on the last step, and unlock the inputs as `isEnded` does today. When the phase is completed, show the Finish_Box in place of the Completed screen only: an `h2` heading that takes focus when it appears, the final answers from `plan.steps` (prompt, `answerText`, `unit`, no rounding in UI code, revealed steps included) and exactly one button, "Practise again", which calls `restart(true)`. No Start, no Leave and no "All done" message while it shows.
    - Existing tests that change, each reported before and after, all in `tests/trade-checker/ui-learn.test.tsx`:
      - "enables the controls at the end of the problem without rebuilding the engine": before, last line `expect(mustButton(text("trade.learn.start")).disabled).toBe(false)`; after, `expect(buttonWith(text("trade.learn.start"))).toBeNull()`, plus checks that the Continue button (`ui.practise.advance`) is on screen and the Finish_Box is absent. The checks that the win-rate box and the reset button are enabled and that `.hh-practise` and `.hh-worked` are on screen stay.
      - "rebuilds the engine on Start after the problem ended": before, `start()` (a press of the Start button) after `runToEnd()`; after, press Continue, then check the Finish_Box shows with the final answers and no Start button shows, then press "Practise again". The remaining checks (Predict heading shown, `.hh-practise` null, fieldset disabled) stay.
      - "rebuilds the engine when a learning input changes after the problem ended": expected unchanged (an edit rebuilds the engine and clears `learning`, so Start shows again); confirm by running it and report the result. Note `runToEnd` stops before the last Continue press.
      - `ui-learn-hiding.test.tsx` and `sound-warning-bell.test.tsx` stay unchanged unless a conflict is reported.
    - New tests: a run with every step correct and a run with one revealed step, in both languages. The 17.5 test passes.
    - Close: full suite and typecheck passing.
    - _Requirements: 181.1-181.11_

  - [x] 17.8 Item D: separate Simulate win rate in the form state
    - House rules H1 to H10 apply. Specifics: form state and reading only; the existing validation functions are reused.
    - Add a new text field (for example `simWinRate`) to `apps/trade-checker/ui/form-state.ts`, empty at start, cleared by `reset`, locked while a learning problem has started. Read and validate it in `read-field.ts` and the analysis call with the same rules as the Edge win rate (a number from 0 to 100, error key `trade.rule.win-rate-invalid`), by an existing function (for example `analyseTrade` with it as `winRate`). No new validation rule.
    - Existing tests that change, each reported before and after: `ui-form-state.test.tsx` (the initial form gains the new empty field).
    - New test: the field is empty at start, cleared by reset and locked in a lesson.
    - Close: full suite green, typecheck clean.
    - _Requirements: 182.2, 182.5, 182.6_

  - [x] 17.9 Item D: Simulate tab uses its own win-rate box
    - House rules H1 to H10 apply. Specifics: `sim-stage.tsx`, `simulator-panel.tsx`, `edge-panel.tsx`, `trade-app.tsx`, `win-rate-field.tsx`, the catalogue.
    - The Check tab keeps exactly one win-rate box (Edge only, key `trade.edge.win-rate`). The Simulate tab gets exactly one box of its own with a new label key `trade.sim.field.win-rate` (English "Win rate" style label; Bengali Needs_Review_Entry), reading the new field. `EdgePanel.showWinRate` is always true. Account, Win_Size and Loss_Size still come from the Check tab. While the Simulate win rate is empty, the Simulate tab shows "Enter a win rate to run the simulator." whatever the Check tab value is. Changing one box never changes the other, including after a tab change, a language change and "Run again".
    - Existing tests that change, each reported before and after (win rate typed into the shared box becomes typed into the Simulate box): `ui-simulator.test.tsx`, `ui-sim-stage.test.tsx` (including the case that edits the win rate before a lesson), `ui-sim-verdict.test.tsx`, `ui-sim-streak-figures.test.tsx`. `ui-edge.test.tsx` and `ui-inputs.test.tsx` stay unchanged. The `simulateStreaks` and `simulateAccounts` call-count cases stay.
    - New test: changing one box leaves the other unchanged in both directions, with a worked example in a comment.
    - Close: full suite green, typecheck clean.
    - _Requirements: 182.1-182.10_

  - [x] 17.10 Item E: per-step givens data and catalogue keys
    - House rules H1 to H10 apply. Specifics: `apps/trade-checker/src/learn/plan.ts`, `learn/keys.ts` and the catalogues; no engine logic change (givens are data).
    - Answered (was a stop-and-ask): the shared `PractisePanel` option is accepted and is off for Physics; adding the new keys to `LEARN_STATIC_KEYS` is accepted. Still stop and report if the shared `GivenValue` or `StepConfig` type must change.
    - Build per-step givens as data (id, label key, value, unit): step `net-target-profit` gives "Cost if sold at target" from `position.atTarget.roundTripTotal`; step `break-even` gives the sell rate (`position.sellRate`, same decimals as `runValues`, 6), the flat sell cost (`position.sellFlat`) and the buy-side cost (`position.atTarget.buySideTotal`); step `shares` gives "Risk per trade" (Requirement 183.9), the same risk value that hint 3 uses as `{risk-percent}`, shown with the percent sign after the number, and no loss-per-share given (`{loss-per-share}` stays in hint 3 only). Other steps keep their givens. Money decimals follow `decimalsFor`. No rounding in UI code.
    - New catalogue keys `trade.learn.given.*`: "Cost if sold at target" / "টার্গেটে বিক্রি করলে খরচ"; "Sell rate" / "বিক্রয়ের হার"; "Flat sell cost" / "বিক্রয়ে নির্দিষ্ট খরচ"; "Buy-side cost" / "ক্রয়ের দিকের খরচ"; "Risk per trade" / "প্রতি ট্রেডে ঝুঁকি". Add them to `LEARN_STATIC_KEYS`. Hint 3 texts stay.
    - Existing tests that change: the learn key and plan tests only where they count the keys or givens, each reported before and after.
    - New test: the givens of each step with a worked example (India stock: cost if sold at target 18.06) in a comment; a given equal to an unanswered answer text shows the Hidden_Spot label.
    - Close: full suite green, typecheck clean.
    - _Requirements: 183.1-183.9_

  - [x] 17.11 Item E: presentation option on `PractisePanel` for per-step givens
    - House rules H1 to H10 apply. Specifics: shared UI, presentation only, option off for Physics.
    - Answered (was a stop-and-ask): the shared optional `PractisePanel` option for per-step givens, currency-first numbers and a starting unit is accepted, and is off for Physics. Still stop and report if `GivenValue` or `StepConfig` must change.
    - Files: `skeleton/src/ui/practise-panel.tsx` (and `practise-parts.tsx` if the render needs it). Reason: the panel renders the givens, so the per-step display has to happen there. One optional prop (an object, default absent) carries the givens of the current step. With the prop absent the markup is identical to today. Names and comments avoid the banned substrings (H2).
    - Existing tests that change: none. `tests/ui-practise.test.tsx`, the Physics Practise tests and `content-assumptions.test.tsx` stay unchanged because the option is absent.
    - New test: markup identical with the option absent; with it present, the step's givens show.
    - Close: full suite green, typecheck clean.
    - _Requirements: 183.4, 178.2_

  - [x] 17.12 Item E: Learn panel shows the per-step givens
    - House rules H1 to H10 apply. Specifics: `apps/trade-checker/ui/learn-panel.tsx` (and `trade-app.tsx` if the plan is passed there).
    - Pass the givens of the current step to the panel option. A given whose text equals the answer text of an unanswered step shows the Hidden_Spot label (H8). Other steps show their givens as today. The shares step shows "Risk per trade" with the percent sign after the number and no loss-per-share given (Requirement 183.9).
    - Existing tests that change: `ui-learn.test.tsx` only where it counts the givens list; before and after reported.
    - New test: the profit step shows the cost given, the break-even step shows the three givens, the shares step shows the risk per trade with "%" after the number and no loss-per-share, and all are present before the hint is opened.
    - Close: full suite green, typecheck clean.
    - _Requirements: 183.1-183.3, 183.6_

  - [x] 17.13 Item F: presentation option for currency-first numbers and a starting unit
    - House rules H1 to H10 apply. Specifics: shared UI, presentation only, off for Physics, and the same shared-option question as 17.11 (answered there).
    - Files: `skeleton/src/ui/practise-panel.tsx` and `practise-parts.tsx` (`AnswerForm`). Reason: the panel renders the givens and the unit box. One optional option: the currency symbol shows before a given number (currency values only; the percent sign of the shares-step risk given stays after its number, Requirement 183.9), and the unit box starts on the currency symbol on every step and every try for money answers. On the share-count step (answer unit `null`) the unit box does not show and the submitted unit is `null`. No new `ui.` key. Unit options still come from the problem config.
    - Existing tests that change: none; absent option keeps the markup (number, no-break space, unit).
    - New test: markup identical with the option absent.
    - Close: full suite green, typecheck clean.
    - _Requirements: 184.1-184.5_

  - [x] 17.14 Item F: Learn wiring for money input (Trade only)
    - House rules H1 to H10 apply. Specifics: `learn-panel.tsx` passes the option; the typed answer reaches the engine unchanged.
    - Pass the option so the money steps (`price-risk`, `net-target-profit`, `break-even`) start on the symbol (₹ or $ by profile) on every try, and the shares step shows no unit box.
    - Existing tests that change: Trade learning tests that look for the unit placeholder, each reported before and after.
    - New test: three money steps, the shares step, a wrong try, and the US profile ($).
    - Close: full suite green, typecheck clean.
    - _Requirements: 184.1-184.7_

  - [x] 17.15 Item G: the word "profit" in the Trade Bengali text
    - House rules H1 to H10 apply. Specifics: `apps/trade-checker/i18n/bn.json` only, editor tool only. English text, keys, `{name}` placeholders and review flags stay.
    - First verify that 17 entries contain "মুনাফা". Then change each (old to new; where an entry is long, the changed sentence is shown and the rest of the entry stays):
      1. `trade.scope-note`: "… স্প্রেড, স্লিপেজ, মুনাফার উপর কর এবং মুদ্রা রূপান্তরের খরচ ধরা হয়নি।" to "… স্প্রেড, স্লিপেজ, লাভের উপর কর এবং মুদ্রা রূপান্তরের খরচ ধরা হয়নি।"
      2. `trade.output.gross-target-profit`: "টার্গেটে মুনাফা, খরচের আগে" to "টার্গেটে লাভ, খরচের আগে"
      3. `trade.output.net-target-profit`: "টার্গেটে মুনাফা, খরচের পরে" to "টার্গেটে লাভ, খরচের পরে"
      4. `trade.break-even-win-rate.unreachable`: "খরচের পরে টার্গেটে মুনাফা শূন্য বা তার কম, তাই কোনো জেতার হারেই ব্রেক-ইভেন হয় না।" to "খরচের পরে টার্গেটে লাভ শূন্য বা তার কম, তাই কোনো জেতার হারেই ব্রেক-ইভেন হয় না।"
      5. `trade.warning.cost-of-target-profit`: "টার্গেটে খরচের আগের মুনাফার {observed}% খরচে চলে যায়। সতর্কতার সীমা: {threshold}%।" to "টার্গেটে খরচের আগের লাভের {observed}% খরচে চলে যায়। সতর্কতার সীমা: {threshold}%।"
      6. `trade.threshold.cost-of-target-profit`: "খরচ টার্গেটে খরচের আগের মুনাফার এই %-এর বেশি হলে সতর্ক করুন" to "খরচ টার্গেটে খরচের আগের লাভের এই %-এর বেশি হলে সতর্ক করুন"
      7. `trade.warning.which-exit`: "… মুনাফার সতর্কতা টার্গেটের দাম ধরে, …" to "… লাভের সতর্কতা টার্গেটের দাম ধরে, …"
      8. `trade.verdict.name.cost-of-target-profit`: "খরচ বনাম টার্গেটের মুনাফা" to "খরচ বনাম টার্গেটের লাভ"
      9. `trade.learn.predict`: "… টার্গেটের মুনাফার কতটা খরচে চলে যাবে। …" to "… টার্গেটের লাভের কতটা খরচে চলে যাবে। …"
      10. `trade.learn.net-target-profit.prompt`: "খরচের পরে টার্গেটে মুনাফা কত?" to "খরচের পরে টার্গেটে লাভ কত?"
      11. `trade.learn.net-target-profit.hint1`: "দামের পরিবর্তন খরচের আগে একটি মুনাফা দেয়। …" to "দামের পরিবর্তন খরচের আগে একটি লাভ দেয়। …"
      12. `trade.learn.net-target-profit.hint2`: "খরচের পরে মুনাফা = শেয়ার × (টার্গেট মূল্য − ক্রয়মূল্য) − টার্গেটে মোট খরচ।" to "খরচের পরে লাভ = শেয়ার × (টার্গেট মূল্য − ক্রয়মূল্য) − টার্গেটে মোট খরচ।"
      13. `trade.learn.net-target-profit.misc.forgot-costs.name`: "আপনি খরচের আগের মুনাফা দিয়েছেন।" to "আপনি খরচের আগের লাভ দিয়েছেন।"
      14. `trade.learn.template.net-target-profit.hint3`: "খরচের আগে মুনাফা: {shares} × ({target} − {buy})। তারপর টার্গেটে মোট খরচ {cost-at-target} বাদ দিন।" to "খরচের আগে লাভ: {shares} × ({target} − {buy})। তারপর টার্গেটে মোট খরচ {cost-at-target} বাদ দিন।"
      15. `trade.learn.template.net-target-profit.solution`: "খরচের পরে মুনাফা = {gross} − {cost-at-target} = {net}।" to "খরচের পরে লাভ = {gross} − {cost-at-target} = {net}।"
      16. `trade.learn.template.net-target-profit.misc.forgot-costs.reason`: "এটি খরচের আগের মুনাফা। টার্গেটে মোট খরচ {cost-at-target} এখনও বাদ দিতে হবে।" to "এটি খরচের আগের লাভ। টার্গেটে মোট খরচ {cost-at-target} এখনও বাদ দিতে হবে।"
      17. `trade.learn.break-even.prompt`: "কোন বিক্রয়মূল্যে খরচের পরে কোনো মুনাফা বা ক্ষতি হয় না?" to "কোন বিক্রয়মূল্যে খরচের পরে কোনো লাভ বা ক্ষতি হয় না?"
    - After the edit, a search for "মুনাফা" finds none.
    - Existing tests that change: none expected. Any test that spells the old Bengali text stops the task and is reported.
    - New test: no "মুনাফা" left; the placeholder sets of the 17 entries equal those of the English entries.
    - Close: full suite green, typecheck clean.
    - _Requirements: 185.1-185.4_

  - [x] 17.16 Item H: the name of 1R in the Trade Bengali text (and its tile wrap)
    - House rules H1 to H10 apply. Specifics: `bn.json` (editor tool only) and one CSS rule in `trade-checker.css`. English text, keys and placeholders stay.
    - First search the whole of `bn.json` for "দামের ঝুঁকি", "ঝুঁকি (1R)" and "ঝুঁকির (1R)" and list any key not named here. Other uses of "ঝুঁকি" (risk limit, risk per trade, "ঝুঁকির সীমা", `trade.field.risk-percent`, `trade.warning.risk-of-account`, `trade.sim.stage.risk-per-trade`, the subtitles) are a different concept and stay. Changes (old to new):
      1. `trade.output.price-risk`: "দামের ঝুঁকি (1R)" to "খরচের আগে স্টপে ক্ষতি (1R)"
      2. `trade.note.one-r`: "1R হলো শুধু দামের ঝুঁকি: শেয়ার × (ক্রয়মূল্য − স্টপ মূল্য)। 1R-এর মধ্যে খরচ ধরা হয় না।" to "1R হলো খরচের আগে স্টপে ক্ষতি: শেয়ার × (ক্রয়মূল্য − স্টপ মূল্য)। 1R-এর মধ্যে খরচ ধরা হয় না।"
      3. `trade.warning.cost-of-risk` (Requirement 186.1 exact text): "স্টপে বিক্রি করলে খরচ দামের ঝুঁকির (1R) {observed}%। সতর্কতার সীমা: {threshold}%।" to "স্টপে বিক্রি করলে যে খরচ হয়, তা 1R-এর {observed}%। সতর্কতার সীমা: {threshold}%।"
      4. `trade.threshold.cost-of-risk` (Requirement 186.1 exact text): "খরচ ঝুঁকির (1R) এই %-এর বেশি হলে সতর্ক করুন" to "খরচ 1R-এর এই %-এর বেশি হলে সতর্ক করুন"
      5. `trade.tile.risk`: "ঝুঁকি (1R)" to "খরচের আগে স্টপে ক্ষতি (1R)"
      6. `trade.learn.price-risk.prompt`: "এই পজিশনের দামের ঝুঁকি কত?" to "এই পজিশনে খরচের আগে স্টপে ক্ষতি (1R) কত?"
      7. `trade.learn.price-risk.hint2`: "দামের ঝুঁকি = শেয়ার × (ক্রয়মূল্য − স্টপ মূল্য)।" to "খরচের আগে স্টপে ক্ষতি = শেয়ার × (ক্রয়মূল্য − স্টপ মূল্য)।" (no "(1R)": hints 1 and 2 hold no digit)
      8. `trade.learn.price-risk.misc.costs-in-1r.name`: "আপনি দামের ঝুঁকির সঙ্গে খরচ যোগ করেছেন।" to "আপনি খরচের আগে স্টপে ক্ষতির (1R) সঙ্গে খরচ যোগ করেছেন।"
      9. `trade.learn.template.price-risk.hint3`: "দামের ঝুঁকি = {shares} × ({buy} − {stop})। আগে এক শেয়ারের ক্ষতি বের করুন, তারপর গুণ করুন।" to "খরচের আগে স্টপে ক্ষতি (1R) = {shares} × ({buy} − {stop})। আগে এক শেয়ারের ক্ষতি বের করুন, তারপর গুণ করুন।"
      10. `trade.learn.template.price-risk.solution`: "দামের ঝুঁকি = {shares} × ({buy} − {stop}) = {price-risk}।" to "খরচের আগে স্টপে ক্ষতি (1R) = {shares} × ({buy} − {stop}) = {price-risk}।"
      11. `trade.learn.template.price-risk.misc.costs-in-1r.reason`: "আপনি স্টপের খরচ {cost-at-stop} যোগ করেছেন। 1R হলো শুধু দামের ঝুঁকি। খরচ আলাদা করে দেখানো হয়।" to "আপনি স্টপের খরচ {cost-at-stop} যোগ করেছেন। 1R হলো শুধু খরচের আগে স্টপে ক্ষতি। খরচ আলাদা করে দেখানো হয়।"
    - CSS: the tile title (`.trade-tile-title`) gets `overflow-wrap: anywhere`; long labels wrap at 360px with no clipping.
    - Existing tests that change: none expected; any test spelling the old Bengali stops the task and is reported.
    - New tests: no "দামের ঝুঁকি" left; a CSS-text test for the tile title wrap rule.
    - Close: full suite green, typecheck clean.
    - _Requirements: 186.1-186.6_

  - [x] 17.17 Item I: the share tile name
    - House rules H1 to H10 apply. Specifics: one `bn.json` entry, editor tool only.
    - `trade.tile.shares`: "কেনার শেয়ার" to "শেয়ারের সংখ্যা" (stays a Needs_Review_Entry). English "Shares to buy" stays.
    - Existing tests that change: none expected; any test spelling the old text stops the task.
    - Close: full suite green, typecheck clean.
    - _Requirements: 187.1-187.3_

  - [x] 17.18 Item J: verdict line catalogue keys
    - House rules H1 to H10 apply. Specifics: catalogue only; the old key stays.
    - Add `trade.verdict.fired` ("Warnings fired: {fired}." / "সতর্কতা এসেছে: {fired}।") and `trade.verdict.passed` ("Checks passed: {passed}." / "পরীক্ষা পাস করেছে: {passed}।"). Keep `trade.verdict.line` until no file uses it, and report where it is used.
    - Close: full suite green, typecheck clean.
    - _Requirements: 188.2_

  - [x] 17.19 Item J: verdict line on two lines
    - House rules H1 to H10 apply. Specifics: `verdict-card.tsx` and `trade-checker.css`.
    - Render two block elements (not one text with a line break) from the two keys, in the eyebrow style (0.8125rem, uppercase, letter-spacing 0.4px, warm colour), no overflow at 360px. Counts stay as the code gives them (`shownWarnings`); while the stop is too tight the passed count stays the count of the three shown checks.
    - Existing tests that change, each reported before and after (text assertion only): `ui-verdict.test.tsx`, `ui-warnings.test.tsx`, `ui-group11-a11y-order.test.tsx`; before one line "Warnings fired: N. Checks passed: M.", after two lines.
    - Close: full suite green, typecheck clean.
    - _Requirements: 188.1-188.6_

  - [x] 17.20 Item K: related-page rate ids in their own data file
    - House rules H1 to H10 apply. Specifics: a new file `apps/trade-checker/fees/related-links.ts` (the real path is `apps/trade-checker/fees/`, not under `src`). `fees/types.ts`, `fees/rates.ts` and `rate-file.test.ts` stay unchanged.
    - Answered: no new field on `RateEntry` (it would break the nine-field check of `rate-file.test.ts`). The relation of a link to its rate is stored as a separate list of ids. Read `rate-literals.test.ts` (Protected_File) and the fee data tests first. Stop condition kept: if a protected test fails, stop and report.
    - Add `related-links.ts` exporting only the three related-page rate ids: `us-stock-etf.sell.sec-fee-min`, `india-etf-delivery.buy.stamp-duty` and `us-stock-etf.sell.finra-taf-min`. Any rate not in the list is a source page. No rate value, unit, status, source, link or date changes.
    - Existing tests that change: none expected; fee data tests must stay green.
    - New test: the list holds exactly these three ids and each id exists in `RATE_ENTRIES`.
    - Close: full suite green, typecheck clean.
    - _Requirements: 189.2-189.4_

  - [x] 17.21 Item K: assumptions list label keys
    - House rules H1 to H10 apply. Specifics: catalogue only.
    - Add keys: "Rate used" / "ব্যবহৃত হার", "Status" / "অবস্থা", "Source" / "উৎস", "Date checked" / "যাচাইয়ের তারিখ", "Web page" / "ওয়েব পেজ", and `trade.assumption.related-page` "Related page, not the source of this value" / "সম্পর্কিত পেজ, এই মানের উৎস নয়". Check key lists first (H10).
    - Close: full suite green, typecheck clean.
    - _Requirements: 189.1, 189.2_

  - [x] 17.22 Item K: assumptions list as labelled lines
    - House rules H1 to H10 apply. Specifics: `assumptions-list.tsx` (`RateDetails`) and `trade-checker.css`.
    - Each rate shows five separate labelled elements: rate used, status (existing status text), source (`entry.source`), date (`entry.verifiedOn`), web page (links of `entry.sourceUrl`, or the existing `trade.assumption.no-source` text). Where the entry id is in the related-links list of task 17.20, the page label is the related-page label. Long links wrap (`overflow-wrap: anywhere`). Order, item count and rule items stay.
    - Existing tests that change, each reported before and after: `ui-assumptions.test.tsx` and the details and scroll tests only where they read the old single paragraph.
    - New test: the three related-page rates, a source-page rate (`finra-taf`), a rate with no link, both languages.
    - Close: full suite green, typecheck clean.
    - _Requirements: 189.1-189.8_

  - [x] 17.23 Item L: break-even sale charges and rounding difference (thin functions)
    - House rules H1 to H10 apply. Specifics: thin pure functions in `apps/trade-checker/src` that return numbers only; Engine_Core rules. This is the first task that needs the rounding difference (the rounding note of Requirement 190.7), so it builds it; task 17.32 (deferred) was to reuse it.
    - Answered (was a stop-and-ask): thin `src` functions are accepted as "no engine change" only if they reuse existing functions and add no new formula. Still stop and report if a new formula would be needed.
    - Function 1: the sale charges at the break-even price, calling the existing `calculateCosts` at `breakEven.price` and returning numbers only (sale money, sale charges, money left, buy value plus buy charges).
    - Function 2 (was to be reused by 17.32, which is deferred): the rounding difference, taking the unrounded total, the unrounded signed parts and the decimals (`decimalsFor`) and returning the difference between the displayed total and the sum of the displayed parts, as a number, with no `Math.` call and no rounding in UI code.
    - Tests with hand-worked comments. Break-even is confirmed (not unverified), by running the existing functions for 12 shares, buy 100, stop 96, target 104, India stock: the break-even price is 101.51; at that price the sale money is 1218.12 and the sale charges are 16.60, which leaves 1201.52; the cost to cover (buy value plus buy charges) is 1201.42, so 101.51 covers all costs; at 101.50 it does not. The break-even test uses these figures. Rounding difference example: India stock at 104, buy 1.4248872 shown 1.42, DP 15.34, other sell 1.2946827 shown 1.29, total 18.059569888 shown 18.06; shown parts add to 18.05; difference 0.01. No sentence-like string.
    - Existing tests that change: none; `source-scan.test.ts`, `rounding-scan.test.ts` and `analyse.test.ts` stay green.
    - Close: full suite green, typecheck clean.
    - _Requirements: 190.5, 190.9, 178.7_

  - [x] 17.24 Item L: price list catalogue keys
    - House rules H1 to H10 apply. Specifics: catalogue only.
    - Add keys for: "Prices (per share)" / "দাম (প্রতি শেয়ার)"; "Target price" / "টার্গেট মূল্য"; "Break-even price" / "ব্রেক-ইভেন মূল্য"; "Buy price" / "ক্রয়মূল্য"; "Stop price" / "স্টপ মূল্য"; "Profit after costs if sold at target" / "টার্গেটে বিক্রি করলে, খরচের পরে লাভ"; "Loss after costs if sold at target"; "Loss after costs if sold at stop" / "স্টপে বিক্রি করলে, খরচের পরে ক্ষতি"; the three working lines (price profit, price loss, break-even; Changed in group 22: the amounts now start with the symbol and the lines end with no final full stop, and the break-even line is replaced by `trade.ladder.working-break-even.sale`, `.left`, `.spent` and `.closing`, task 22.2) with `{name}` placeholders, for example "Price profit ({target} − {buy}) × {shares} = {gross}. Take off costs: {gross} − {costs} = {net}." / "দামের লাভ ({target}−{buy})×{shares} = {gross}; খরচ বাদ {gross}−{costs} = {net}"; the rounding note "Amounts are rounded, so the parts may differ from the result by {amount}." / "প্রতিটি অঙ্ক আসন্ন মান, তাই অংশগুলো ও ফলের মধ্যে {amount} তফাত হতে পারে।". Check key lists first (H10).
    - Close: full suite green, typecheck clean.
    - _Requirements: 190.2, 190.7_

  - [x] 17.25 Item L: price list groups and working lines
    - House rules H1 to H10 apply. Specifics: `price-ladder.tsx` and `trade-checker.css`; the Price_Chart SVG and its short labels stay.
    - Groups: prices (target, break-even, buy, stop), profit after costs at target with its working, loss after costs at stop with its working, break-even with its working (sale money, sale charges from 17.23, buy value, buy charges). A negative result at the target uses the loss heading. Rounding note where the shown parts do not add to the result, with the amount from the rounding-difference function built in 17.23 (no rounding in UI code). This task depends on 17.23 and 17.24. Break-even not found: existing "not found" text, no working. Stop too tight: no R figure. Working lines stay hidden until their step is answered (H8). Prices keep the three-track columns of Requirements 73 and 124; working lines wrap with each number on one line.
    - Existing tests that change, each reported before and after, only where the new groups change the markup: `ui-price-ladder.test.tsx`, `ui-price-ladder-columns.test.ts`. The price chart tests stay unchanged.
    - New tests: each working with the confirmed numbers 48.00, 18.06, 29.94, 17.96, 65.96 and 101.51 (break-even: sale money 1218.12, sale charges 16.60, left 1201.52, cost to cover 1201.42; 101.50 does not cover); the loss heading; the hidden case in Learn mode; both languages.
    - Close: full suite green, typecheck clean.
    - _Requirements: 190.1-190.12_

  - [x] 17.26 Item M: common-mistake box in Trade Learn
    - House rules H1 to H10 apply. Specifics: CSS in `trade-checker.css` only, scoped to `.trade-learn-section`; no markup, no `skeleton`, no Physics rule.
    - Give `.hh-feedback__misconception` in `.trade-learn-section` the Physics values: `--hh-border-thin` border in `--hh-color-wrong-box-border`, background `--hh-color-wrong-box`, `--hh-radius-box`, padding `1rem 1.125rem`, gap 0.375rem, heading in `--hh-color-wrong-box-text` at weight 600, explanation 0.9375rem. No border, background or padding while empty. Wraps at 360px; contrast of Requirement 5.
    - Existing tests that change: none.
    - New test: CSS-text values with the Physics values quoted in a comment.
    - Close: full suite green, typecheck clean.
    - _Requirements: 191.1-191.6_

  - [x] 17.27 Item N: Checks panel catalogue keys
    - House rules H1 to H10 apply. Specifics: catalogue only; old value keys stay until unused.
    - Changed in group 17: a check sentence is left out entirely if any number in it is hidden (Requirement 192.4); the verdict headline and the stone text keep the one word "Hidden" in place of the number (Requirement 179.4).
    - Add: "Yours" / "আপনার", "Limit" / "সীমা", "at most" / "সর্বোচ্চ", "at least" / "কমপক্ষে", the five check sentences (position size, loss at stop, reward, costs vs 1R, costs vs target profit) with the English and Bengali drafts of Requirement 192 criterion 3, and `trade.checks.charges-title` "Charges (fees and taxes)" / "চার্জ (ফি ও কর)". Check key lists first (H10). The keys `trade.checks.value-percent`, `value-r`, `value-percent-hidden` and `value-r-hidden` stay until no file uses them.
    - Close: full suite green, typecheck clean.
    - _Requirements: 192.1-192.3, 192.5, 192.8_

  - [x] 17.28 Item N: Checks panel with two labelled columns and a sentence per check
    - House rules H1 to H10 apply. Specifics: `checks-list.tsx` and `trade-checker.css`.
    - Two columns "Yours" and "Limit" with labels above the rows; each limit says "at most" (position size, loss at stop, costs vs 1R, costs vs target profit) or "at least" (reward after costs). Each check has one sentence from existing analysis values through `fmt` (position value and account; price risk and account; reward multiple; at-stop cost and price risk; at-target cost and gross target profit). In the "Yours" column a Hidden_Spot shows the short label (H8); a check sentence is left out entirely if any number in it is hidden (the verdict headline and stone text are not changed by this and keep the one word "Hidden"). While the stop is too tight, rows and sentences that use 1R (reward, costs vs 1R) do not show (Requirement 33). Value and limit stay on one line, the sentence wraps at 360px. Class string `trade-check trade-check-<id>`, the visually hidden Pass and Fail words and the glyph stay.
    - Existing tests that change, each reported before and after (they read the old combined "value / limit" text, the three tracks or the narrow block): `ui-checks-list.test.tsx`, `ui-checks-list-glyph.test.tsx`, `ui-checks-narrow-css.test.ts`, `ui-footer-no-push-css.test.ts`, `ui-checks-panel-css.test.ts`, `ui-checks-panel-row-css.test.tsx`. Change only what the new layout needs: the column template value (and where it is read from if the grid moves to a wrapper), the grid-column checks (one added for the Limit column), the row text line and the comments that describe these. Every other assertion stays. Before: row text "Position size 30.00% / 50.00% Pass" and the three-track template; after: two labelled columns and the sentence. The column labels are not an `li`: they sit outside the `ul`, on one shared grid with the rows (subgrid) so they line up over their columns; at 360px, in English and Bengali, nothing scrolls sideways.
    - New tests: each sentence with the example numbers (position 1200.00 of account 2000.00; loss 48.00; reward 0.62; cost 17.96 and risk 48.00; cost 18.06 of price profit 48.00), the hidden case (one hidden number leaves out the whole sentence, the "Yours" label shows "Hidden"), the too-tight case, both languages.
    - Close: full suite green, typecheck clean.
    - _Requirements: 192.1-192.9_

  - [x] 17.29 Item N: charge summary heading
    - House rules H1 to H10 apply. Specifics: the charge summary component (the one that replaced "Show every charge") and its accessible name.
    - Head the summary with `trade.checks.charges-title` in place of `trade.app.section.charges` as its label. The link to the Charges section stays.
    - Existing tests that change: `ui-charge-summary.test.tsx` only where it reads the old heading text, and `ui-outputs.test.tsx` only in its caption list, which gains "Charges (fees and taxes)" as its first item; before and after reported.
    - Close: full suite green, typecheck clean.
    - _Requirements: 192.5_

  - [x] 17.30 Item O: Simulate tombstone caption key
    - House rules H1 to H10 apply. Specifics: catalogue only.
    - Add `trade.sim.stones-caption`: "Each tombstone = one loss" / "প্রতিটি সমাধিফলক = একটি ক্ষতি". Check key lists first (H10).
    - Close: full suite green, typecheck clean.
    - _Requirements: 193.3_

  - [x] 17.31 Item O: larger numbered Simulate tombstones
    - House rules H1 to H10 apply. Specifics: `simulator-panel.tsx` and `trade-checker.css`.
    - Each stone is about twice the size (2 x 1.875rem = 3.75rem = 60px by 2 x 2.375rem = 4.75rem = 76px), upright (no tilt), with a clear outline and its number (1 to the number shown) written by the stone's own element through `fmt`. Caption shown with the stones. At most 20 stones, "+N more" above 20, none while the streak is hidden or 0. List stays `aria-hidden` and the number is decorative. Wraps at 360px, no clipping.
    - Existing tests that change, each reported before and after (old size, tilt and empty `li`): `ui-tombstone-fit.test.ts`, `ui-sim-stones-art-css.test.ts`, `ui-sim-verdict.test.tsx`, `ui-simulator.test.tsx`, `ui-sim-stage.test.tsx`, `ui-sim-verdict-card-css.test.ts` (only its stone size assertion of 115.4 and its title or comments about size) and `ui-warning-stones-css.test.ts` (only the Simulate stone width and height; every verdict card assertion stays). The caption is a `<span>` shown as a block on its own line under the stones, so the card keeps its three `<p>` elements; every other assertion of that file stays.
    - New test: size, upright rule, numbers 1 to 20, caption, "+N more" case, both languages.
    - Close: full suite green, typecheck clean.
    - _Requirements: 193.1-193.9_

  - [x] 17.36 Checkpoint - Ensure all tests pass, ask the user if questions arise.
    - Group 17 ends here. Run the full suite, the typecheck and both app builds. List every existing test changed in group 17 with its assertion before and after, every task skipped and why, every question asked and its answer, and every old task line annotated. The group 17 hand checks are for the user in task 8.
    - _Requirements: 195.1-195.4_

- [x] 18. Trade checker display fixes (Requirements 196 to 200)
  - Group 18 runs after group 17 and before task 8. Trade checker only. Items run Q, R, S, T, then the checkpoint 18.8. The hand check lines for group 18 are in task 8.
  - House rules for every group 18 task (G1 to G7). Pass them, in full, to every sub-agent.
    - G1: No change to engine logic, the hint ladder, the budget rules or fee maths, and no change under `skeleton`, `apps/physics` or `apps/trade-checker/fees`. If an item cannot be done without that, stop and report.
    - G2: Never edit a Protected_File: `scan.ts`, `app-scan.ts`, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` file or the Vitest config.
    - G3: All user text goes through the i18n catalogues. English entries are plain strings. New Bengali entries are `{ text, review: "needs-review" }` with the same `{name}` set as the English entry and Western digits. `apps/trade-checker/i18n/bn.json` is edited with the editor tool only, in UTF-8 with no byte-order mark, never with a scripted or regular-expression rewrite.
    - G4: No hard-coded JSX text, no inline `style`, no inline colour, no `toFixed`, `Math.round` or other rounding call in UI code. New CSS classes follow the existing `trade-` naming. No `order` and no `-reverse` in the Trade stylesheet.
    - G5: Older tests may change only where they pin the old chart label text or keys, the verdict full stops, the "Entered by you" line, or the old assumptions layout. Each change is reported with the assertion before and after. Before editing, read every existing test that reads a changed file, including the generic scans. If any other older test fails, stop and report the test and the assertion; do not change it.
    - G6: After each task, run the tests of the files that task changed and the typecheck (`npm run typecheck`), and state both results in the task report. The full suite runs once, in task 18.8. Commands are PowerShell.
    - G7: Do not commit, push, check out, reset, clean or stash. Edit files with the editor tool only. No planning or workflow wording in any repository file, comments included, and do not save the text of the request that started this group in any file.
  - _Requirements: 196.1-196.9, 197.1-197.10, 198.1-198.4, 199.1-199.4, 200.1-200.7_

  - [x] 18.1 Item Q: assumptions table (CSS)
    - House rules G1 to G7 apply. Specifics: `apps/trade-checker/ui/trade-checker.css`, plus tests. Markup in `assumptions-list.tsx` changes only if a test shows a row needs a class.
    - Before editing, read `ui-assumptions-lines.test.tsx`, `ui-assumptions.test.tsx`, `ui-assumptions-place.test.tsx`, `ui-assumptions-scroll-css.test.ts`, `ui-assumptions-scroll.test.tsx`, `ui-css.test.ts` and the contrast and scan tests that read the stylesheet.
    - `.trade-assumption-rate`: a border (`var(--hh-border-width) solid var(--hh-color-border)`), the radius of `.trade-assumption`, `overflow: hidden` not used (it would clip a link). `.trade-assumption-line`: `grid-template-columns: minmax(0, 2fr) minmax(0, 3fr)` at every width, so every row has the same columns; `.trade-assumption-line + .trade-assumption-line` gets a top border; `dt` and `dd` get padding; `dd` keeps `overflow-wrap: anywhere`; `dt` wraps too. Remove the `@media (min-width: 40rem)` block of `.trade-assumption-line`.
    - Hand-worked check in the test comment: at 360px the table is about 280px wide, so the columns are 2/5 x 280 = 112px and 3/5 x 280 = 168px; a 60-character link wraps in 168px by `overflow-wrap: anywhere`.
    - Existing tests that change: only where they read the single-column rule or the 40rem block, each reported before and after.
    - New test (CSS text, new file): two columns with no width condition, border on the table, line between rows, wrapping on the value, no 40rem block for the line; render test: five rows in order, the related-page label on `us-stock-etf.sell.sec-fee-min`, `india-etf-delivery.buy.stamp-duty` and `us-stock-etf.sell.finra-taf-min`, the source label on `finra-taf`, the no-source text on a commission rate, both languages.
    - Close: tests of the changed files green, typecheck clean.
    - _Requirements: 196.1-196.9_

  - [x] 18.2 Item R: catalogue keys for the chart labels
    - House rules G1 to G7 apply. Specifics: catalogue only, plus the key-list tests.
    - Add to `apps/trade-checker/i18n/en.json` and `bn.json`: `trade.chart.sell-target` "Sell at target {price}" / "টার্গেটে বিক্রির দাম {price}"; `trade.chart.sell-stop` "Sell at stop {price}" / "স্টপে বিক্রির দাম {price}"; `trade.chart.profit` "Profit after costs {amount}" / "খরচের পরে লাভ {amount}"; `trade.chart.loss` "Loss after costs {amount}" / "খরচের পরে ক্ষতি {amount}"; `trade.chart.with-r` "{result} ({r}R)" / "{result} ({r}R)". Bengali entries are Needs_Review_Entries, edited with the editor tool.
    - Do not remove the old keys yet: task 18.4 removes them once the component stops using them.
    - Existing tests that change: none expected. If a key-count or key-list test fails, report it first (G5).
    - Close: tests of the changed files green, typecheck clean.
    - _Requirements: 197.2, 197.3, 197.4_

  - [x] 18.3 Item R: fit helper and two-line layout input
    - House rules G1 to G7 apply. Specifics: `apps/trade-checker/ui/price-chart-layout.ts` (pure, no React, no rounding) and a new test.
    - Add `fitFor(text)` returning `"normal"`, `"small"`, `"smaller"` or `"squeeze"` from `estimateWidth(text)` against `MAX_LABEL_WIDTH` (normal when the estimate is at most 248; small when at most 248 x 14 / 12; smaller when at most 248 x 14 / 10; else squeeze). No other function in the file changes, and `splitLabel` stays.
    - New test with the hand-worked comment: "Sell at target ₹104.00" is 22 characters, 22 x 7.5 = 165, normal; "Profit after costs ₹2,994,000.00 (2.10R)" is 40 characters, 300, above 248 and above 248 x 14 / 12 = 289.3, within 248 x 14 / 10 = 347.2, so smaller; a 50-character line is 375, squeeze.
    - Existing tests that change: none.
    - Close: tests of the changed files green, typecheck clean.
    - _Requirements: 197.6, 197.10_

  - [x] 18.4 Item R: build the two-line target and stop labels, with the loss colour
    - House rules G1 to G7 apply. Specifics: `price-chart.tsx`, `trade-checker.css`, both i18n files (old keys removed), and tests.
    - Before editing, read `ui-price-chart.test.tsx`, `ui-price-chart-layout.test.ts`, `ui-group11-bengali-keys.test.ts`, `tests/physics/label-fit.test.ts`, `ui-css.test.ts` and the theme contrast test, and search `tests/` for the three old keys and the old label text.
    - In `price-chart.tsx`: the target label is [line 1 from `trade.chart.sell-target`, line 2], the stop label is [line 1 from `trade.chart.sell-stop`, line 2]. Line 2 is `trade.chart.profit` when `splitSign(fmt(result)).sign` is empty, else `trade.chart.loss`, with `{amount}` = currency symbol + digits (no sign). The target line 2 goes through `trade.chart.with-r` with `{r}` when the stop is not too tight. Pass `lines: 2` for the target and the stop to `layoutChart`. Do not call `splitLabel` for them. Each line gets the class from `fitFor` (`trade-chart-fit-small` or `trade-chart-fit-smaller`, nothing for normal) and, for squeeze, the smaller class plus `textLength` 248 and `lengthAdjust="spacingAndGlyphs"`. Line 2 gets `trade-chart-result-loss` or `trade-chart-result-profit`.
    - In `trade-checker.css`: `--hh-chart-loss: #ff4d4d;` on `.trade-chart-panel` beside `--hh-chart-breakeven`; `.trade-chart-result-loss { fill: var(--hh-chart-loss); }`; `.trade-chart-result-profit { fill: var(--hh-color-correct); }`; `.trade-chart-fit-small { font-size: 12px; }` and `.trade-chart-fit-smaller { font-size: 10px; }`.
    - Remove `trade.chart.target`, `trade.chart.target-no-r` and `trade.chart.stop` from both Catalogues (Bengali with the editor tool) and report where each was used. The hidden behaviour, the accessible name, the "Price levels as a list" button and the Price_List stay.
    - Existing tests that change, each reported before and after: the three listed above (key lists and the target and stop label text); `label-fit.test.ts` only if it reads a Trade chart key.
    - New tests: both languages, target and stop two lines; Profit and Loss words by the sign; no "+" or "−" in line 2; " ({r}R)" present and absent (stop too tight); red class on a loss line, green on a profit line; `--hh-chart-loss: #ff4d4d` in the CSS text; no "·" in any label; a large amount and Bengali at 360px choose the fit class and keep every label x-range inside 112 to 360; the hidden case; no label block overlaps another or a line, using `layoutChart` for a close pair of prices.
    - Close: tests of the changed files green, typecheck clean.
    - _Requirements: 197.1-197.10_

  - [x] 18.5 Item S: verdict lines without the final full stop (English)
    - House rules G1 to G7 apply. Specifics: `apps/trade-checker/i18n/en.json` only, plus the tests that spell the text.
    - `trade.verdict.fired` becomes "Warnings fired: {fired}" (Changed in group 22: it is now "Warnings: {fired}", task 22.4) and `trade.verdict.passed` becomes "Checks passed: {passed}". `trade.verdict.line` stays unchanged; report that no component uses it.
    - Existing tests that change, each reported before and after: `ui-verdict-two-lines.test.tsx`, `ui-verdict.test.tsx`, `ui-warnings.test.tsx`, `ui-group11-a11y-order.test.tsx`, only in the text assertion (before: ends with "."; after: ends with the number).
    - Close: tests of the changed files green, typecheck clean.
    - _Requirements: 198.1-198.4_

  - [x] 18.6 Item S: verdict lines without the final "।" (Bengali)
    - House rules G1 to G7 apply. Specifics: `apps/trade-checker/i18n/bn.json`, with the editor tool only.
    - `trade.verdict.fired` becomes "সতর্কতা এসেছে: {fired}" and `trade.verdict.passed` becomes "পরীক্ষা পাস করেছে: {passed}". Both stay Needs_Review_Entries. Add a test that both languages give two block elements, each ending on the number.
    - Existing tests that change: only a Bengali text assertion that spells the old ending, reported before and after.
    - Close: tests of the changed files green, typecheck clean.
    - _Requirements: 198.1, 198.2, 198.4_

  - [x] 18.7 Item T: no "Entered by you." line
    - House rules G1 to G7 apply. Specifics: `apps/trade-checker/ui/outputs-panel.tsx` and tests.
    - Render the `trade-shares-source` paragraph only when `position.sharesSource` is not `"override"`. No empty element for an override. The two keys stay in both Catalogues and in `trade-keys.ts`; report that `trade.shares.source-override` is no longer used by a component.
    - Before editing, search `tests/` for `source-override` and "Entered by you".
    - Existing tests that change: only those that expect the override line, each reported before and after.
    - New test: formula case shows the `trade.shares.source-formula` line; override case shows no line and no empty `.trade-shares-source`; both languages.
    - Close: tests of the changed files green, typecheck clean.
    - _Requirements: 199.1-199.4_

  - [x] 18.8 Checkpoint - Ensure all tests pass, ask the user if questions arise.
    - Run the full suite (`npm test`, single run, PowerShell) and the typecheck once. List every existing test changed in group 18 with its assertion before and after, every old key removed and where it was used, and every other older test failure (stop and report, G5). Report the before and after counts of test files and tests against the start of the group (310 files, 3120 tests).
    - _Requirements: 200.2, 200.4_

- [x] 19. Trade Simulate headline and stone image (Requirements 201 to 204)
  - Group 19 runs after group 18 and before task 8. Trade checker, Simulate tab only. Items run U, V, then the checkpoint 19.4.
  - House rules for every group 19 task (J1 to J6). Pass them, in full, to every sub-agent.
    - J1: No change to engine logic, the hint ladder, the budget rules or fee maths, and no change under `skeleton`, `apps/physics` or `apps/trade-checker/fees`. If an item cannot be done without that, stop and report.
    - J2: Never edit a Protected_File: `scan.ts`, `app-scan.ts`, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` file or the Vitest config.
    - J3: All user text goes through the i18n catalogues. English entries are plain strings. New and changed Bengali entries are `{ text, review: "needs-review" }` with the same `{name}` set as the English entry and Western digits. `apps/trade-checker/i18n/bn.json` is edited with the editor tool only, in UTF-8 with no byte-order mark, never with a scripted or regular-expression rewrite. No hard-coded JSX text, no inline `style`, no inline colour, no rounding call in UI code.
    - J4: Older tests may change only where they pin the old headline, the removed stone art, or the number position. Each change is reported with the assertion before and after. Before editing, read every existing test that reads a changed file, including the generic scans. If any other older test fails, stop and report the test and the assertion; do not change it.
    - J5: After each task, run the tests of the files that task changed and the typecheck (`npm run typecheck`), and state both results. The full suite runs once, in task 19.4. Commands are PowerShell.
    - J6: Do not commit, push, check out, reset, clean or stash. Edit files with the editor tool only. No planning or workflow wording in any repository file, comments included, and do not save the text of the request that started this group in any file.
  - _Requirements: 201.1-201.7, 202.1-202.7, 203.1-203.2, 204.1-204.7_

  - [x] 19.1 Item U: headline keys
    - House rules J1 to J6 apply. Specifics: catalogue only.
    - `trade.sim.verdict` becomes "Longest losing streak in a typical run: {streak}" / "সাধারণ রানে সবচেয়ে লম্বা টানা ক্ষতি: {streak}". Add `trade.sim.verdict-trades` "Trades in each run: {trades}" / "প্রতি রানে ট্রেড: {trades}". Bengali entries are Needs_Review_Entries, edited with the editor tool. Report that no other file uses the key.
    - Close: tests of the changed files green, typecheck clean (the headline test fails until 19.2 and is reported).
    - _Requirements: 201.1, 201.3_

  - [x] 19.2 Item U: two-span headline
    - House rules J1 to J6 apply. Specifics: `simulator-panel.tsx`, `trade-checker.css`, `ui-sim-verdict.test.tsx` and a new test.
    - Keep one `p.trade-sim-verdict` holding `span.trade-sim-verdict-line` and `span.trade-sim-verdict-trades`, both `display: block` with `overflow-wrap: anywhere`. Line 2: `font-size: 1rem`, `font-weight: 400`, muted text colour, in the existing `--hh-*` tokens. Line 1 keeps the heading font, 1.625rem and weight 600.
    - Existing tests that change: `ui-sim-verdict.test.tsx` (before: "Longest losing streak in a typical run: 0. Trades in each run: 10." and the "1 ... 1." case; after: the two spans). Read `ui-sim-verdict-card-css.test.ts` and `ui-sim-streak-figures.test.tsx` first.
    - New test: one `p` with two block spans, no final "." or "।" in either language, line 2 CSS (1rem, 400), the hidden case, wrapping rule.
    - Close: tests of the changed files green, typecheck clean.
    - _Requirements: 201.1-201.7, 203.1_

  - [x] 19.3 Item V: plain Simulate stone image
    - House rules J1 to J6 apply. Specifics: `trade-checker.css` and tests.
    - In `--trade-stone-sprite-sim` remove the glow ellipse, the crack path, the moss path and both RIP groups; keep the gradient, the stone path and outline, the mist ellipse, the soil rect and the viewBox. Update the comment above it. Replace the Simulate stone padding (top 2.25rem, bottom 0.5rem) with equal vertical padding and update the comment. Do not touch `--trade-stone-sprite-card`, `.trade-stone-rip` or any other stone rule. Changed in group 22: the image still has no RIP group, but task 22.5 later added a "RIP" text span above each number and a round-top stone path.
    - Existing tests that change, each reported before and after: `ui-sim-stones-art-css.test.ts` and `ui-stone-art-css.test.ts` (the Simulate sprite RIP cases and the lighter-copy loop), `ui-sim-stones-numbered.test.tsx`, `ui-tombstone-fit.test.ts` and `ui-sim-verdict-card-css.test.ts` only where they read the removed art or the padding.
    - New test: the Simulate sprite has no crack, moss (`#3f6b3a`), glow (`#7ee0b5`) or RIP group and keeps the stone path, outline, soil and viewBox (Changed in group 22: the stone path now has a round top and `ui-sim-stone-plain-css.test.ts` was extended for the RIP text span); the card sprite is unchanged; the number is centred (equal vertical padding, flex centring), with the working in a comment.
    - Close: tests of the changed files green, typecheck clean.
    - _Requirements: 202.1-202.7_

  - [x] 19.4 Checkpoint - Ensure all tests pass, ask the user if questions arise.
    - Run the full suite (`npm test`, single run, PowerShell) and the typecheck once. List every existing test changed in group 19 with its assertion before and after, and report the file and test counts against the start of the group (314 files, 3149 tests).
    - _Requirements: 204.2, 204.4_

- [x] 20. Trade checker display fixes: Learn money, streak histogram, checks panel, account chart
  - Group 20 runs after group 19 and before task 8. Trade checker only. Items A, B, C, D run in that order without a stop between them, then the checkpoint 20.9.
  - House rules for every group 20 task (K1 to K7). Pass them, in full, to every sub-agent.
    - K1: No change to logic, the simulation or the maths: not the engine, the hint ladder, the budget rules, fee maths, the Monte Carlo code or any number it produces. No change under `apps/physics` or `apps/trade-checker/fees`. The only file under `skeleton` that may change is the shared practise UI (`skeleton/src/ui/practise-parts.tsx` and `practise-panel.tsx`), and only through an optional prop, so that without the prop the markup is the same and Physics does not change. If an item cannot be done within this, stop and report.
    - K2: Never edit a Protected_File: `scan.ts`, `app-scan.ts`, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` file or the Vitest config.
    - K3: All user text goes through the i18n catalogues. English entries are plain strings. New and changed Bengali entries are `{ text, review: "needs-review" }` with the same `{name}` set as the English entry and Western digits. `apps/trade-checker/i18n/bn.json` is edited with the editor tool only, in UTF-8 with no byte-order mark, never with a scripted or regular-expression rewrite. No hard-coded JSX text, no inline `style`, no inline colour, no rounding call in UI code. Amounts use the existing formatter.
    - K4: Older tests may change only where an item replaces what they pin. Each change is reported with the assertion before and after. Before editing, read every existing test that reads a changed file, including the generic scans. If any other older test fails, stop and report the test and the assertion; do not change it.
    - K5: After each task, run the tests of the files that task changed and the typecheck (`npm run typecheck`), and state both results. The full suite runs once, in task 20.9. Commands are PowerShell.
    - K6: Do not commit, push, check out, reset, clean or stash. Edit files with the editor tool only. No planning or workflow wording in any repository file, comments included, and do not save the text of the request that started this group in any file.
    - K7: Hidden behaviour stays. Text contrast is at least 4.5 to 1. Nothing overlaps, clips or scrolls sideways at 360px or at a laptop width, in English and in Bengali.
  - [x] 20.1 Item A: money in the Learn run text
    - House rules K1 to K7 apply. Specifics: `apps/trade-checker/src/learn/run-entries.ts` and its tests.
    - In the filled `hint3` and `solution` entries (both languages), every money value shows the profile currency symbol first (₹48.00, $48.00), also inside calculations. A negative value puts the minus before the symbol. Share counts, risk-shares, afford-shares and percentages get no symbol. The misconception reasons are unchanged.
    - When a filled `hint3` or `solution` line ends in a number followed by "." or "।", remove that final mark. A line that ends in a word keeps its mark.
    - Existing tests that change: those that pin the plain money text or the final mark in `learn-run-entries.test.ts`, `learn-real-text.test.ts` and `learn-plan.test.ts`.
    - New test: both profiles' symbols, a negative value, shares and percentages without a symbol, the final mark removed after a number and kept after a word, in English and Bengali.
    - _Requirements: none added_
  - [x] 20.2 Item A: money in the step-solved box
    - House rules K1 to K7 apply. Specifics: the shared `RevealedStepDisplay` and `PractisePanel`, and `apps/trade-checker/ui/trade-checker.css` only if needed.
    - Use the existing optional `currencyFirst` prop. When set and the answer unit is its symbol, the answer line of the step-solved box (current step and worked steps) shows the symbol first with no gap and no unit after the number. A negative value puts the minus before the symbol. A step with no unit shows no symbol. Without the prop the markup is unchanged.
    - New test: the symbol first in the current and worked boxes, shares with no symbol, and the same markup as before without the prop (Physics).
    - _Requirements: none added_
  - [x] 20.3 Item B: streak histogram keys
    - House rules K1 to K7 apply. Specifics: catalogue only.
    - Add the two legend lines and the two summary lines in both languages. "Most common: {label} trades, in {count} runs" / "সবচেয়ে বেশি: {label} ট্রেড, {count}টি রানে". "Red: {streak} or more, in at least 1 run in 20" / "লাল: {streak} বা তার বেশি, প্রতি 20টি রানের অন্তত 1টিতে". "Runs: {runs}" / "রান: {runs}". "From {low} to {high} trades" / "সবচেয়ে কম {low}, সবচেয়ে বেশি {high} ট্রেড". "Every run: {value} trades" / "প্রতিটি রানে: {value} ট্রেড". Report which old keys stop being used.
    - _Requirements: none added_
  - [x] 20.4 Item B: streak histogram markup
    - House rules K1 to K7 apply. Specifics: `streak-histogram.tsx`, `trade-checker.css` and tests.
    - Remove the two floating text labels from the SVG. Above the chart show two lines, each with a small square in its bar colour (most common bar colour, loss colour). Replace the summary paragraph with two short lines (runs; range, or "Every run" when all runs are equal), still linked by `aria-describedby`. The hidden behaviour stays.
    - Existing tests that change: those that pin the two SVG labels or the old summary paragraph. Read the generic scans first.
    - New test: no `text` label in the SVG, two legend lines with swatch colours, two summary lines and the equal-runs case in both languages, `aria-describedby` target.
    - _Requirements: none added_
  - [x] 20.5 Item C: checks panel colours and charges box
    - House rules K1 to K7 apply. Specifics: `checks-list.tsx`, `trade-checker.css` and tests.
    - A failing check shows its mark, name and "Yours" value in `--hh-chart-loss`; a passing check shows all three in `--hh-color-correct`. A hidden label keeps its style. Put the "Charges (fees and taxes)" heading, table and details link in their own bordered box with the `--hh-color-stage` background and clear space above. Style its heading like the "Checks" title.
    - New test: colours by state, hidden label unchanged, the box, its border, background and spacing, the heading style.
    - _Requirements: none added_
  - [x] 20.6 Item D: account chart keys
    - House rules K1 to K7 apply. Specifics: catalogue only.
    - Add "Start {amount}" / "শুরু {amount}", "Typical {amount}" / "সাধারণ {amount}", "Line: the typical run (middle value)" / "রেখা: সাধারণ রান (মাঝের মান)", "Shaded: at least 90 in every 100 runs, at each trade" / "ছায়া: প্রতি ট্রেডে 100টি রানের অন্তত 90টি", "Start: {start}" / "শুরু: {start}", "Typical after {trades} trades: {middle}" / "{trades}টি ট্রেডের পরে সাধারণত: {middle}", "At least 90 in 100 runs: {low} to {high}" / "100টির অন্তত 90টি রানে: {low} থেকে {high}". Report which old keys stop being used.
    - _Requirements: none added_
  - [x] 20.7 Item D: account chart labels
    - House rules K1 to K7 apply. Specifics: `account-chart.tsx`, `account-chart-layout.ts`, `trade-checker.css` and tests.
    - Label the dashed line "Start {amount}" and the end of the middle line "Typical {amount}", clear of the lines. Label the lowest value at the bottom of the plot. When it is zero, draw a thin line labelled with the zero amount in the profile currency (₹0.00 or $0.00).
    - New test: the labels, their positions clear of the lines, the zero line and its label, both profiles.
    - _Requirements: none added_
  - [x] 20.8 Item D: account chart legend and summary
    - House rules K1 to K7 apply. Specifics: `account-chart.tsx`, `trade-checker.css` and tests.
    - Replace the caption with a two-line legend with swatches. Replace the summary paragraph with three lines, still linked by `aria-describedby`.
    - Existing tests that change: those that pin the old caption or summary paragraph.
    - New test: the legend lines and swatches, the three summary lines, `aria-describedby`, both languages, the hidden behaviour.
    - _Requirements: none added_
  - [x] 20.9 Checkpoint - Ensure all tests pass, ask the user if questions arise.
    - Run the full suite (`npm test`, single run, PowerShell) and the typecheck once. List every existing test changed in group 20 with its assertion before and after, and report the file and test counts against the start of the group (316 files, 3160 tests).
    - _Requirements: none added_
- [x] 21. Trade checker fixes: end label placement and Learn mistake money
  - Group 21 runs after group 20 and before task 8. Trade checker only. Both tasks run first, before tasks 17.23 to 17.25 and 17.36, and the run does not stop between them. Task 8 is left alone.
  - House rules for every group 21 task (L1 to L5). Pass them, in full, to every sub-agent.
    - L1: No change to the engine, the hint ladder, the simulation or fee maths. Never edit a Protected_File: `scan.ts`, `app-scan.ts`, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` file or the Vitest config.
    - L2: Older tests may change only where the task replaces what they pin. Each change is reported with the assertion before and after. If any other older test fails, stop and report the test and the assertion.
    - L3: After each task, run the tests of the files it changed and the typecheck (`npm run typecheck`), and state both results. The full suite runs once, at the end of the whole run. Commands are PowerShell.
    - L4: `apps/trade-checker/i18n/bn.json` is edited with the editor tool only. New and changed Bengali entries are needs-review.
    - L5: Do not commit, push, check out, reset, clean or stash. Edit files with the editor tool only. No planning or workflow wording in any repository file, comments included.
  - [x] 21.1 Account chart: the end label never leaves the plot or overlaps
    - House rules L1 to L5 apply. Specifics: `placeLabels` in `account-chart-layout.ts`, `account-chart.tsx` and tests.
    - The end label "Typical {amount}" stays right aligned and never goes below the plot. When the spots just above and just below the line end are both blocked, it moves up step by step until it is clear of the middle line, the dashed line, the zero line and the other labels.
    - New test: the middle line ends at zero partway through the run, with English and Bengali label lengths.
    - Browser check at 360px and at laptop width, with win rates 40 and 60.
  - [x] 21.2 Trade Learn: money in the mistake explanations
    - House rules L1 to L5 apply. Specifics: `apps/trade-checker/src/learn/run-entries.ts` and tests.
    - Every money value in a mistake explanation shows the currency symbol first, as in hint 3 and the solution lines. A final "." or "।" goes only when the line ends in a number.
    - Existing tests that change: the test added in group 20 that keeps the reasons without a symbol.
- [x] 22. Late changes made in plain chat, recorded afterwards
  - Group 22 records eight changes made after commit 65b9832 (1 Dec), in plain Kiro chat and not through this spec. It was written afterwards from `git log 65b9832..HEAD` and `git diff 65b9832..HEAD`. It adds no requirement and no work to do; each task below is already done, and only the spec text that these changes made false was edited (every such line says "Changed in group 22"). The commits are e8d96fc, c0d8a07, 788d140, 26bda2c, fc38313, c0fc8b7, 0bf67f4, 1bdd093, 03005d1, 3cb9895 and f43374a. Some commits hold parts of more than one task, so a file can appear in two tasks.
  - Task 8 stays last.
  - [x] 22.1 Learn mode: "no tries left" display and break-even working lines
    - Done in plain Kiro chat, recorded here after the fact. Commit 3cb9895 (and the break-even wording of f43374a).
    - No tries left: when the budget reaches 0, the practise panel shows the current step's feedback, a notice (new key `ui.practise.no-tries-notice`, "No tries left. The remaining steps are shown below.") and one worked-steps list of every revealed step in step order, with no separate box for the current step. `RevealedStepDisplay` gets an optional `label` prop (the "Step n / m" text, shown first in the box); without it the markup is unchanged.
    - Files: `skeleton/src/ui/practise-panel.tsx`, `skeleton/src/ui/practise-parts.tsx`, `skeleton/src/ui/ui-keys.ts`, `skeleton/src/ui/ui.css` (`.hh-notice`, `.hh-revealed__step`), `skeleton/i18n/en.json`, `skeleton/i18n/bn.json`.
    - Break-even working lines in Learn: the break-even prompt is now "What is the lowest sale price at which the trade does not lose money after costs?". `trade.learn.template.break-even.hint3` and `.solution` are built from optional parts (new keys `trade.learn.part.break-even.hint3-rate`, `.solution-sale-rate`, `.solution-sale-plain`, `.buy-side`), and the code leaves a part out when its amount shows as zero. The solution says to round up to the next cent (or paisa). Files: `apps/trade-checker/src/learn/run-entries.ts`, `apps/trade-checker/src/learn/keys.ts`, `apps/trade-checker/i18n/en.json`, `apps/trade-checker/i18n/bn.json`.
    - Tests touched: `tests/ui-practise.test.tsx`, `tests/ui-practise-revealed-currency.test.tsx`, `tests/ui-a11y.test.tsx`, `tests/ui-keys.test.ts`, `tests/trade-checker/learn-run-entries.test.ts`, `tests/trade-checker/learn-templates.test.ts`.
    - _Requirements: none added_
  - [x] 22.2 Trade price ladder: line wording, label clearance, break-even line spacing
    - Done in plain Kiro chat, recorded here after the fact. Commits f43374a and 3cb9895.
    - Line wording: the price profit and price loss working lines show the currency symbol first on every amount and end on the number with no final full stop. The break-even working is now a numbered list of three lines ("Money from the sale", "Left after sale charges", "Total spent to buy (price + charges)") followed by one closing line ("{price} is the lowest sale price at which you get back all you spent"). Keys `trade.ladder.working-break-even.sale`, `.left`, `.spent`, `.closing` replace `trade.ladder.working-break-even`. A hidden value still shows the hidden label alone.
    - Label clearance and spacing: the chart layout keeps a clear gap (`TEXT_CLEARANCE`) between a line and the nearest edge of label text, the viewBox height is a named constant (`VIEW_HEIGHT`), and the break-even line is drawn at least `MIN_BREAK_EVEN_GAP` (10) units above the buy line (it never goes above the target line). When the line was moved for that, a note `trade.chart.apart-note` says it is not to scale ("The break-even line is drawn apart from the buy line for clarity. It is not to scale.").
    - Files: `apps/trade-checker/ui/price-ladder.tsx`, `apps/trade-checker/ui/price-chart.tsx`, `apps/trade-checker/ui/price-chart-layout.ts`, `apps/trade-checker/ui/trade-checker.css`, `apps/trade-checker/i18n/en.json`, `apps/trade-checker/i18n/bn.json`.
    - Tests touched: `tests/trade-checker/ui-price-ladder-working.test.tsx`, `tests/trade-checker/ui-price-chart.test.tsx`, `tests/trade-checker/ui-price-chart-layout.test.ts`, `tests/trade-checker/ui-price-chart-labels.test.ts`, `tests/trade-checker/ui-price-chart-baseline.test.tsx`.
    - _Requirements: none added_
  - [x] 22.3 Physics circuit: round wire corners, and "First bulb" / "Second bulb" labels
    - Done in plain Kiro chat, recorded here after the fact. Commits 26bda2c and fc38313.
    - Wires: `.hh-circuit__wire` has `stroke-linecap: round` and `stroke-linejoin: round`, so the corner of two wires has no notch. Names: a circuit with two bulbs shows "First bulb" and "Second bulb" above the resistance label of each (new keys `physics.circuit.bulb-name.first` and `.second`, class `hh-bulb__name`). The problem circuit table gives each of those bulbs a `nameKey`, and the circuit layout has separate, wider positions for a named circuit.
    - Files: `apps/physics/src/physics.css`, `apps/physics/src/circuit/bulb.tsx`, `circuit.tsx`, `layout.ts`, `types.ts`, `apps/physics/src/explore/circuits.ts`, `read-data.ts`, `types.ts`, `apps/physics/src/practise/practise-circuit-model.ts`, `apps/physics/src/keys.ts`, `apps/physics/problems/circuit-table.ts`, `apps/physics/problems/explore-data.ts`, `apps/physics/i18n/en.json`, `apps/physics/i18n/bn.json`.
    - Tests touched: `tests/physics/circuit-drawing.test.tsx`, `tests/physics/bulb-names.test.tsx` (new), `tests/physics/catalogue-no-break.test.ts`, `tests/physics/content-structure.test.ts`, `tests/physics/practise-wiring.test.tsx`.
    - _Requirements: none added_
  - [x] 22.4 Trade Check: highlighted result rows, charges table, verdict card wording
    - Done in plain Kiro chat, recorded here after the fact. Commits 03005d1 and 1bdd093.
    - Results: the net target profit row is bold and green, the net stop loss row is bold and red, the R-multiple row is bold with a larger value, and the other rows are muted (classes `trade-output-key`, `-profit`, `-loss`, `-r`, `-secondary`). The break-even price is amber, bold and larger. Charges tables: amounts are right aligned with tabular figures, a charge that shows as zero is muted, the buy group and the sell group have a faint tint, each side total has a light band, and the round-trip total has a stronger band, bold, with a larger value.
    - Verdict card: the eyebrow line reads "Warnings: {fired}" (was "Warnings fired: {fired}"). The headline is split after its first sentence into two lines (`trade-verdict-headline-first`, `-rest`). The "Main warning:" label (key `trade.verdict.main`, now with a colon) comes first in the body line, in the small uppercase style, followed by the warning name and its shape; below 40rem the label stacks above the name.
    - Files: `apps/trade-checker/ui/outputs-panel.tsx`, `charges-table.tsx`, `break-even-panel.tsx`, `verdict-card.tsx`, `trade-checker.css`, `apps/trade-checker/i18n/en.json`, `apps/trade-checker/i18n/bn.json`.
    - Tests touched: `tests/trade-results-emphasis-css.test.ts` (new), `tests/trade-charges-emphasis-css.test.ts` (new), `tests/trade-checker/ui-verdict-headline-split.test.tsx` (new), `ui-verdict-card.test.tsx`, `ui-verdict-two-lines.test.tsx`, `ui-verdict.test.tsx`, `ui-stone-area.test.tsx`.
    - _Requirements: none added_
  - [x] 22.5 Trade Simulate: stones with RIP, and the numbers in the result box
    - Done in plain Kiro chat, recorded here after the fact. Commits 0bf67f4 and c0fc8b7.
    - Stones: each Simulate stone shows a small "RIP" (key `trade.sim.stone-rip`, decoration only, `aria-hidden`, class `trade-sim-stone-rip`) in a lighter grey above its number, and the stone image has a round top. Result box: the filled numbers of the first two result lines (longest streak, chance) are wrapped in `span.trade-sim-figure`, bold, 1.125rem, normal text colour (new component `sim-result-line.tsx`); a hidden value stays plain text.
    - Files: `apps/trade-checker/ui/simulator-panel.tsx`, `apps/trade-checker/ui/sim-result-line.tsx` (new), `apps/trade-checker/ui/trade-checker.css`, `apps/trade-checker/i18n/en.json`, `apps/trade-checker/i18n/bn.json`.
    - Tests touched: `tests/trade-checker/ui-sim-stone-plain-css.test.ts`, `tests/trade-checker/ui-sim-stones-numbered.test.tsx`, `tests/trade-checker/ui-sim-result-figures.test.tsx` (new).
    - _Requirements: none added_
  - [x] 22.6 Trade risk: slider label, shares note, reserved error line
    - Done in plain Kiro chat, recorded here after the fact. Commit 788d140.
    - The Risk slider label shows a valid typed number as typed (the handle stays held to 0.25 to 3). When the Shares box is filled, a calm note (key `trade.risk.shares-box-note`, class `trade-field-note`) shows under the slider and under the Risk box. The Risk box keeps one line free for its error (`trade-field-error-space`), so the rows below do not jump.
    - Files: `apps/trade-checker/ui/fields.tsx`, `sliders.tsx`, `position-inputs.tsx`, `trade-checker.css`, `apps/trade-checker/i18n/en.json`, `apps/trade-checker/i18n/bn.json`.
    - Tests touched: `tests/trade-checker/ui-risk-note.test.tsx` (new).
    - _Requirements: none added_
  - [x] 22.7 Physics: restyled "Common mistake" box
    - Done in plain Kiro chat, recorded here after the fact. Commit c0d8a07. CSS only.
    - In `.hh-physics-practise .hh-feedback__misconception`: a thick red bar on the start edge (4 x `--hh-border-width`), the label on its own line (small, uppercase, no letter spacing, so joined Bengali letters stay joined), then the mistake name on its own line (bold, 1.125rem), then the reason.
    - Files: `apps/physics/src/physics.css`.
    - Tests touched: `tests/physics/misconception-box-css.test.ts`, `tests/physics/misconception-stand-out-css.test.ts` (new).
    - _Requirements: none added_
  - [x] 22.8 Physics: Lesson switch in the header
    - Done in plain Kiro chat, recorded here after the fact. Commit e8d96fc.
    - A two-button group "Lesson 1 | Lesson 2" sits in the header before the language toggle (component `LessonSwitch`, group label key `physics.header.lesson-switch-label`, "Choose a lesson"; button texts from the existing `physics.header.lesson-number.l1` and `.l2`). The open lesson is marked active (`aria-pressed`, check mark) and does nothing when pressed; the other starts that lesson at once, as the Lesson 2 button of the Completed screen does (`startLesson2` in `app.tsx` became `startLesson(next)`, which also closes the assumptions panel).
    - Files: `apps/physics/src/header/lesson-switch.tsx` (new), `apps/physics/src/app.tsx`, `apps/physics/src/keys.ts`, `apps/physics/i18n/en.json`, `apps/physics/i18n/bn.json`.
    - Tests touched: `tests/physics/lesson-switch.test.tsx` (new), `tests/physics/app-flow.test.tsx`, `tests/physics/catalogue-no-break.test.ts`.
    - _Requirements: none added_
- [x] 8. Final hand check of the running apps (for the user)
  - This is for the user, not a coding agent, and it stays last. The user runs both apps and checks, at 360px, 768px and a laptop width, in English and Bengali: no scenery covers text or a control, bats do not block clicks, circuit labels stay readable, the lantern shows three levels, tabs and the language toggle keep keyboard focus, reduced motion stops the bats, fog and flames, and no empty box shows on the Practise screen. Also check that the mute button works.
  - Changed in group 13 (Requirement 155.7, 161.5): on the Trade Simulate tab, at 1440px, 400px and 360px, in English and in Bengali, check that the histogram and the account chart sit side by side where the Card is at least 49rem wide and stack below that, that chart and histogram text looks between 9.6px and 14px, that no label is clipped or overlaps, that the Drop tiles, the Risk per trade row and the zero-account sentence read correctly, and that learning mode hides every account figure.
  - Changed in group 14 (Requirement 165.5): on Physics Predict, at 360px, in English and in Bengali, check that the radios look small, dark and orange when chosen, that tapping empty space beside a label selects it, and that no formula breaks in the middle or scrolls sideways.
  - Changed in group 15 (Requirement 172.5): on the Physics Practise screen, in English and in Bengali, check that at a laptop width the circuit is larger and centred in the Stage with the caption at the top and the status chip below and no faint inner rectangle; that at 360px the page does not scroll sideways; that the earlier hints show as small quiet boxes below the current hint; that the progress steps look like joined pills; that a wrong try gives the answer box a red border which is gone when the step is right or the next step starts; and that the ideal-battery note is one small muted line with no bullet and no orange bar.
  - Changed in group 15, task 15.2 (Requirement 175.5): at 1536x730, after one wrong answer on Physics Practise, check that the circuit and the status chip stay on the screen and do not move when the hint appears; and at 360px, in English and in Bengali, check that every circuit label is readable and that no two labels overlap.
  - Changed in group 17 (Requirement 195.4; the finish box flow and the omitted check sentences below follow Requirements 181 and 192): at 360px, 768px and a laptop width, in English and in Bengali, check: no hidden value overlaps another (A) and the "Hidden" note shows once per tab; a bat never covers text or a control and shows only over empty background, in both apps (B); on the last Learn step, with every step resolved, no Start or Leave button shows and the Continue button stays; after Continue the finish box replaces the Completed screen with the final answers (revealed steps included) and one "Practise again" button (C); the Check win rate and the Simulate win rate change independently (D); the profit and break-even questions show their givens, money shows the symbol first and the unit box starts on it, and the shares question has no unit box (E, F); the Bengali words for profit, the 1R name and the share tile read right (G, H, I); the verdict shows two lines (J); the assumptions list shows labelled lines and the related-page label on the three rates (K); the price list shows prices and the working of each result (L); the common-mistake box has the red look (M); the Checks panel has two columns and a sentence for each check, and in Learn mode a check sentence is left out when any number in it is hidden while the verdict headline and stones show the word "Hidden" (N); the Simulate tombstones are larger, upright and numbered with the caption (O).
  - Changed in group 18 (Requirement 200.7): on the Trade checker at 360px, in English and in Bengali, check: each rate in the assumptions list is a two-column table with a border and a line between rows, and a long link wraps inside the right column (Q); the price ladder target and stop labels are two lines with no "·", a loss line is red and a profit line is green, and no label overlaps or is cut off with a large account size or in Bengali (R); the two verdict lines end on the number with no full stop (S); with a share count typed in, no "Entered by you." line shows under the outputs, and with the formula the "Calculated from your risk limit" line shows (T).
  - Changed in group 19 (Requirement 204.7): on the Trade Simulate tab at 360px and a laptop width, in English and in Bengali, check: the headline is two lines with no final full stop, line 2 smaller and not bold (U); the numbered stones are plain grey with no side cracks, moss, glow or RIP, and each number sits at the middle of its stone (V; Changed in group 22: each stone now shows a small "RIP" above the number, and has a round top); nothing is clipped and the page does not scroll sideways (Requirement 203).
  - Changed in group 22: look at these, at 360px and a laptop width, in English and in Bengali. (a) Physics or Trade Practise or Learn: after the last try, one "No tries left" notice and one list of every step in order, with no box repeated; the Learn break-even hint 3 and solution read as the new wording. (b) Trade price ladder: each working line starts amounts with the symbol and ends on the number; the break-even working is three numbered lines and a closing line; no chart label touches a line, and the break-even line sits clear above the buy line, with the "not to scale" note only when it was moved. (c) Physics circuit: wire corners are round with no notch; a two-bulb circuit shows "First bulb" and "Second bulb" with no overlap. (d) Trade Check: the profit row is green, the loss row red, R-multiple bold; the charges tables are right aligned with banded totals; the verdict shows "Warnings: n", a two-line headline and "Main warning:" before the name (above the name on a narrow screen). (e) Trade Simulate: each stone shows RIP above a centred number, and the first two result lines show their numbers bold. (f) Trade Risk: type 1.37 and the slider label reads 1.37%; fill the Shares box and the note shows under the slider and the Risk box; a Risk error does not move the rows below. (g) Physics Practise: after a wrong answer, the Common mistake box has the thick bar, the small label on its own line, then the bold name. (h) Physics header: "Lesson 1 | Lesson 2" sits before the language toggle, the open lesson is marked, pressing the other starts that lesson, and the header does not wrap badly at 360px.
  - _Requirements: 14.7, 155.7, 161.5, 165.5, 172.5, 175.5, 195.4_

## Notes

- Tasks marked with `*` are optional: the static checks and the sound tasks of group 7.
- A task that names an existing test never edits it. The only exception is `tests/ui-entry.test.ts` in task 1.3, with its two edits (add `Shell`; exports assertion from three mappings to four with `./tones`). Changed in group 9: group 9 tasks may change the appearance-only tests they name (test, assertion, reason), and no others; the group 9 rule block states the test rule.
- Changed in group 9: group 9 is not optional. It runs after group 6 and before group 7. The optional checks 1.5 and 3.5 run after group 9, then group 7, then group 8. Every group 9 decision is settled and written as a normal task: the bats in tasks 9.28 and 9.29 (separate Shell bats above the Content, each with its own path and a duration from 15 to 30 seconds, replacing the single 60-second drift), the earlier hints in 9.30, the Assumptions_Button in 9.31, the circuit in 9.12, the Trade footer statements in 9.32 and the Bengali wording in 9.33.
- Changed in group 9: the bats container is fixed and carries the stacking order (above the Body normally, below it under reduced motion; Changed in group 17: below the Header and the Body in both modes, task 17.4); no single bat gets a `z-index`. Each bat is at most 4rem wide and always moves. Text may fall below 4.5 to 1 only while a moving bat passes over it; the palette and every static contrast rule are unchanged, and no text-under-a-bat contrast test exists.
- Within group 9 the order is the shared shell (9.1 to 9.7), the bats (9.28, 9.29), every Physics task and the Physics checkpoint 9.15, every Trade task (9.17 first, because it also touches a Physics file), then the Check tab layout tasks 9.43 to 9.48 (after 9.33), then the Trade follow-up tasks 9.49 to 9.51, then the final checkpoint 9.34.
- Task 1.3 adds the `./tones` export and a minimal `skeleton/tones/index.ts`. Group 7 fills the folder.
- Bug A and Bug B come right after group 1. The tile, ladder and checks outputs reuse the hidden-answer guard from 2.5 and the Bug A rule from 2.3.
- Fix locations: Bug A logic in Trade_Logic as a pure flag; Bug A hiding and verdict text in Trade_UI; Bug B entirely in Trade_UI.
- Task 5.11 sets the Check card order (verdict and tombstones, tiles, ladder next to checks list, then the existing sections). It may edit the DOM-order assertion in `tests/trade-checker/ui-example-a11y.test.tsx`, which is a second exception to the rule above, for order and section count only. Changed in group 9: the below region moves the Results, Charges, Break-even and Edge sections out of the Card (task 9.44), so the order described here no longer holds for them. The same test file allows two further edits to its DOM-order test and no others: task 9.43 moves the `.trade-assumptions` entry to just after `fieldset.trade-form`, and task 9.44 puts `.trade-learn-section` before `.trade-outputs`.
- Task 6.1 moves the two simulator inputs, Run again and the win-rate box into the Simulate Stage. It may edit `tests/trade-checker/ui-simulator.test.tsx`, test "shows both errors when both inputs are invalid, then the result when they are fixed", for where the two errors are looked for (the Stage block instead of the simulator section), which is a third exception to the rule above. It also changes `trade-app.tsx`, `edge-panel.tsx` and `trade-checker.css`, and adds `win-rate-field.tsx`, `sim-stage.tsx` and `money-decimals.ts`. The win-rate box exists once at a time: in the Edge section on the Check and Learn tabs, in the Stage on the Simulate tab. Changed in group 17: the Simulate tab gets its own win-rate box and value, so there is no shared box (tasks 17.8 and 17.9).
- The tabs, tiles, ladder, checks list, histogram and Details_Buttons are app-local in the Trade app and are not exported from `skeleton/react`.
- Changed in group 10: group 10 is not optional and no task is blocked. Tasks 10.24, 10.35, 10.39, 10.44, 10.48 and 10.49 are closed with no change by the answers to Q2, Q7 and Q8, and nothing is built for them.
- Changed in group 10: the group 10 tests that may change are only those named in each task, from the Requirement 119.4 table. `tests/physics/label-fit.test.ts` and `tests/trade-checker/ui-assumptions-scroll-css.test.ts` are approved by the user and are on the Requirement 119.4 list (tasks 10.7 and 10.22).

- Changed in group 10: tasks 10.55, 10.56 and 10.57 run after 10.54 and before group 7, one at a time, in that order (10.56 depends on 10.55, 10.57 depends on 10.56). They are in the Task Dependency Graph below as waves 125, 126 and 127.
- Changed in group 10: task 10.58 runs after 10.57 and before group 7, as wave 128 (10.58 depends on 10.57). The optional checks 1.5 and 3.5 and groups 7 and 8 moved up by one wave id (now 129 to 133).
- Changed in group 10: tasks 10.59 to 10.63 run after 10.58 and before group 7, one at a time, as waves 129 to 133 (10.59 depends on 10.58, 10.60 on 10.59, 10.61 on 10.60, 10.62 on 10.61, 10.63 on 10.62). The optional checks 1.5 and 3.5 and groups 7 and 8 moved up by five wave ids (now 134 to 138). The note above that says "now 129 to 133" was true when 10.58 was added and is kept as history.
- Changed in group 11: tasks 11.1 to 11.16 run after 10.63 and before the optional checks 1.5 and 3.5 and groups 7 and 8, one at a time, in order, as waves 134 to 149. The optional checks 1.5 and 3.5 and groups 7 and 8 moved up by sixteen wave ids (now 150 to 154). Group 11 builds the price level chart that group 10 skipped (Q8), and keeps tasks 10.48 and 10.49 closed.
- Changed in group 12: tasks 12.1 and 12.2 run after 7.4 and before 8, one at a time, as waves 155 and 156. Task 8 moved to wave 157 and stays last.
- Changed in group 13: tasks 13.1 to 13.5 (Simulate account figures, Requirements 147 to 161) run after 12.2 and before task 8, one at a time, in the order 13.1, 13.2, 13.5, 13.3, 13.4, as waves 157 to 161 (13.2 depends on 13.1, 13.5 on 13.2, 13.3 on 13.5, 13.4 on 13.3). Task 8 moved to wave 162 and stays last. Group 13 adds `apps/trade-checker/src/simulator/accounts.ts` and one export line in `apps/trade-checker/src/simulator/index.ts`; it adds no key to `sim-keys.ts` or `trade-keys.ts` (the group 11 chart keys are in the catalogues only, and the catalogue test lists only keys required, not extra ones). It changes no file under `skeleton`.
- Changed in group 14: task 14.1 (Physics display fixes, Requirements 162 to 165) runs after 13.4 and before task 8, as wave 162. Task 8 moved to wave 163 and stays last. It changes only `apps/physics/src/physics.css` and the two Physics catalogues, plus new tests (and an existing test only for a normal-space-to-non-breaking-space assertion). It changes no `skeleton` file.
- Changed in group 15: task 15.1 (Physics Practise look fixes, Requirements 166 to 172) runs after 14.1 and before task 8, as wave 163. Task 8 moved to wave 164 and stays last. It changes only `apps/physics/src/physics.css`, plus new tests and appearance-only edits to the existing tests that pin an appearance style the fixes must change. It changes no `skeleton` file, no catalogue text, no logic, and leaves the bats untouched.
- Changed in group 15 (task 15.2): task 15.2 (Requirements 173 to 175) runs after 15.1 and before task 8, as wave 164 (15.2 depends on 15.1). Task 8 moved to wave 165 and stays last. It changes only `apps/physics/src/physics.css`, `tests/physics/label-fit.test.ts`, new tests, and existing tests only in a layout or label-size assertion that Fix A or Fix B makes wrong. It changes no `skeleton` file, no catalogue text, no logic, and leaves the bats untouched.
- Changed in group 16: tasks 16.1 and 16.2 (Requirements 176 and 177, Practise feedback display) run after 15.2 and before task 8, as waves 165 and 166. They were not described in this list before.
- Changed in group 17: group 17 (task 17, sub-tasks 17.1 to 17.36, Requirements 178 to 195) runs after group 16 and before task 8, one task at a time, in the order of the items A, B, C, D, E, F, G, H, I, J, M, K, N, O, L, P, as waves 167 to 202. Task 8 moved to wave 203 and stays last. The execution order ends: groups 1 to 4, then 5, 6, 9, 10, 11, then 1.5 and 3.5, then 7, 12, then 13, then 14, then 15, then 16, then 17, then 8. The house rules H1 to H10 in the group 17 introduction apply to every group 17 task. Changed in group 17: the run order is A, B, C, D, E, F, G, H, I, J, M, K, N, O, L, P, so the waves in the graph run 17.1 to 17.19, then 17.26, 17.20 to 17.22, 17.27 to 17.29, 17.30, 17.31, 17.23 to 17.25, 17.36 (17.32 to 17.35 are deferred), with the task numbers unchanged, and task 8 stays last. The questions that tasks 17.4, 17.5, 17.10, 17.11, 17.20, 17.23 and 17.32 (deferred) asked are answered (see each task); only their stop conditions remain. 17.23 builds the rounding-difference function and 17.25 reuses it (17.25 depends on 17.23 and 17.24). 17.32 and 17.34 were to reuse it and are deferred. The run does not stop between 17.5 and 17.7, 17.18 and 17.19, 17.23 and 17.25, or 17.27 and 17.29; if the user stops early, task 17.36 runs after the last finished item.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3", "1.4"] },
    { "id": 2, "tasks": ["1.6"] },
    { "id": 3, "tasks": ["2.1", "2.4"] },
    { "id": 4, "tasks": ["2.2", "2.5"] },
    { "id": 5, "tasks": ["2.3"] },
    { "id": 6, "tasks": ["2.6"] },
    { "id": 7, "tasks": ["3.1", "3.4", "4.1"] },
    { "id": 8, "tasks": ["3.2", "4.2", "4.5"] },
    { "id": 9, "tasks": ["3.3", "4.3", "4.7", "4.8"] },
    { "id": 10, "tasks": ["4.6", "4.9"] },
    { "id": 11, "tasks": ["4.4", "4.10"] },
    { "id": 12, "tasks": ["4.11"] },
    { "id": 13, "tasks": ["5.1", "5.2"] },
    { "id": 14, "tasks": ["5.3"] },
    { "id": 15, "tasks": ["5.4"] },
    { "id": 16, "tasks": ["5.5"] },
    { "id": 17, "tasks": ["5.6"] },
    { "id": 18, "tasks": ["5.7"] },
    { "id": 19, "tasks": ["5.8"] },
    { "id": 20, "tasks": ["5.9"] },
    { "id": 21, "tasks": ["5.10"] },
    { "id": 22, "tasks": ["5.11"] },
    { "id": 23, "tasks": ["6.1"] },
    { "id": 24, "tasks": ["6.2"] },
    { "id": 25, "tasks": ["6.3"] },
    { "id": 26, "tasks": ["6.4"] },
    { "id": 27, "tasks": ["6.5"] },
    { "id": 28, "tasks": ["6.6"] },
    { "id": 29, "tasks": ["9.1"] },
    { "id": 30, "tasks": ["9.2"] },
    { "id": 31, "tasks": ["9.3"] },
    { "id": 32, "tasks": ["9.4"] },
    { "id": 33, "tasks": ["9.5"] },
    { "id": 34, "tasks": ["9.6"] },
    { "id": 35, "tasks": ["9.7"] },
    { "id": 36, "tasks": ["9.28"] },
    { "id": 37, "tasks": ["9.29"] },
    { "id": 38, "tasks": ["9.8"] },
    { "id": 39, "tasks": ["9.9"] },
    { "id": 40, "tasks": ["9.10"] },
    { "id": 41, "tasks": ["9.11"] },
    { "id": 42, "tasks": ["9.13"] },
    { "id": 43, "tasks": ["9.14"] },
    { "id": 44, "tasks": ["9.12"] },
    { "id": 45, "tasks": ["9.30"] },
    { "id": 46, "tasks": ["9.31"] },
    { "id": 47, "tasks": ["9.15"] },
    { "id": 48, "tasks": ["9.17"] },
    { "id": 49, "tasks": ["9.16"] },
    { "id": 50, "tasks": ["9.18", "9.26"] },
    { "id": 51, "tasks": ["9.19", "9.20"] },
    { "id": 52, "tasks": ["9.21"] },
    { "id": 53, "tasks": ["9.22"] },
    { "id": 54, "tasks": ["9.23"] },
    { "id": 55, "tasks": ["9.24"] },
    { "id": 56, "tasks": ["9.25"] },
    { "id": 57, "tasks": ["9.32", "9.33"] },
    { "id": 58, "tasks": ["9.43"] },
    { "id": 59, "tasks": ["9.44"] },
    { "id": 60, "tasks": ["9.45"] },
    { "id": 61, "tasks": ["9.46"] },
    { "id": 62, "tasks": ["9.47"] },
    { "id": 63, "tasks": ["9.48"] },
    { "id": 64, "tasks": ["9.49"] },
    { "id": 65, "tasks": ["9.50"] },
    { "id": 66, "tasks": ["9.51"] },
    { "id": 67, "tasks": ["9.53"] },
    { "id": 68, "tasks": ["9.54"] },
    { "id": 69, "tasks": ["9.55"] },
    { "id": 70, "tasks": ["9.56"] },
    { "id": 71, "tasks": ["9.34"] },
    { "id": 72, "tasks": ["10.1"] },
    { "id": 73, "tasks": ["10.2"] },
    { "id": 74, "tasks": ["10.3"] },
    { "id": 75, "tasks": ["10.4"] },
    { "id": 76, "tasks": ["10.5"] },
    { "id": 77, "tasks": ["10.6"] },
    { "id": 78, "tasks": ["10.7"] },
    { "id": 79, "tasks": ["10.8"] },
    { "id": 80, "tasks": ["10.9"] },
    { "id": 81, "tasks": ["10.10"] },
    { "id": 82, "tasks": ["10.11"] },
    { "id": 83, "tasks": ["10.12"] },
    { "id": 84, "tasks": ["10.13"] },
    { "id": 85, "tasks": ["10.14"] },
    { "id": 86, "tasks": ["10.15"] },
    { "id": 87, "tasks": ["10.16"] },
    { "id": 88, "tasks": ["10.17"] },
    { "id": 89, "tasks": ["10.18"] },
    { "id": 90, "tasks": ["10.19"] },
    { "id": 91, "tasks": ["10.20", "10.51"] },
    { "id": 92, "tasks": ["10.21"] },
    { "id": 93, "tasks": ["10.22"] },
    { "id": 94, "tasks": ["10.23"] },
    { "id": 95, "tasks": ["10.24"] },
    { "id": 96, "tasks": ["10.25"] },
    { "id": 97, "tasks": ["10.52"] },
    { "id": 98, "tasks": ["10.53"] },
    { "id": 99, "tasks": ["10.26"] },
    { "id": 100, "tasks": ["10.27"] },
    { "id": 101, "tasks": ["10.28"] },
    { "id": 102, "tasks": ["10.29"] },
    { "id": 103, "tasks": ["10.30"] },
    { "id": 104, "tasks": ["10.31"] },
    { "id": 105, "tasks": ["10.32"] },
    { "id": 106, "tasks": ["10.33"] },
    { "id": 107, "tasks": ["10.34"] },
    { "id": 108, "tasks": ["10.35"] },
    { "id": 109, "tasks": ["10.36"] },
    { "id": 110, "tasks": ["10.37"] },
    { "id": 111, "tasks": ["10.38"] },
    { "id": 112, "tasks": ["10.39"] },
    { "id": 113, "tasks": ["10.40"] },
    { "id": 114, "tasks": ["10.41"] },
    { "id": 115, "tasks": ["10.42"] },
    { "id": 116, "tasks": ["10.43"] },
    { "id": 117, "tasks": ["10.44"] },
    { "id": 118, "tasks": ["10.45"] },
    { "id": 119, "tasks": ["10.46"] },
    { "id": 120, "tasks": ["10.47"] },
    { "id": 121, "tasks": ["10.48"] },
    { "id": 122, "tasks": ["10.49"] },
    { "id": 123, "tasks": ["10.50"] },
    { "id": 124, "tasks": ["10.54"] },
    { "id": 125, "tasks": ["10.55"] },
    { "id": 126, "tasks": ["10.56"] },
    { "id": 127, "tasks": ["10.57"] },
    { "id": 128, "tasks": ["10.58"] },
    { "id": 129, "tasks": ["10.59"] },
    { "id": 130, "tasks": ["10.60"] },
    { "id": 131, "tasks": ["10.61"] },
    { "id": 132, "tasks": ["10.62"] },
    { "id": 133, "tasks": ["10.63"] },
    { "id": 134, "tasks": ["11.1"] },
    { "id": 135, "tasks": ["11.2"] },
    { "id": 136, "tasks": ["11.3"] },
    { "id": 137, "tasks": ["11.4"] },
    { "id": 138, "tasks": ["11.5"] },
    { "id": 139, "tasks": ["11.6"] },
    { "id": 140, "tasks": ["11.7"] },
    { "id": 141, "tasks": ["11.8"] },
    { "id": 142, "tasks": ["11.9"] },
    { "id": 143, "tasks": ["11.10"] },
    { "id": 144, "tasks": ["11.11"] },
    { "id": 145, "tasks": ["11.12"] },
    { "id": 146, "tasks": ["11.13"] },
    { "id": 147, "tasks": ["11.14"] },
    { "id": 149, "tasks": ["11.16"] },
    { "id": 150, "tasks": ["11.17"] },
    { "id": 151, "tasks": ["1.5", "3.5"] },
    { "id": 152, "tasks": ["7.1"] },
    { "id": 153, "tasks": ["7.2"] },
    { "id": 154, "tasks": ["7.3", "7.4"] },
    { "id": 155, "tasks": ["12.1"] },
    { "id": 156, "tasks": ["12.2"] },
    { "id": 157, "tasks": ["13.1"] },
    { "id": 158, "tasks": ["13.2"] },
    { "id": 159, "tasks": ["13.5"] },
    { "id": 160, "tasks": ["13.3"] },
    { "id": 161, "tasks": ["13.4"] },
    { "id": 162, "tasks": ["14.1"] },
    { "id": 163, "tasks": ["15.1"] },
    { "id": 164, "tasks": ["15.2"] },
    { "id": 165, "tasks": ["16.1"] },
    { "id": 166, "tasks": ["16.2"] },
    { "id": 167, "tasks": ["17.1"] },
    { "id": 168, "tasks": ["17.2"] },
    { "id": 169, "tasks": ["17.3"] },
    { "id": 170, "tasks": ["17.4"] },
    { "id": 171, "tasks": ["17.5"] },
    { "id": 172, "tasks": ["17.6"] },
    { "id": 173, "tasks": ["17.7"] },
    { "id": 174, "tasks": ["17.8"] },
    { "id": 175, "tasks": ["17.9"] },
    { "id": 176, "tasks": ["17.10"] },
    { "id": 177, "tasks": ["17.11"] },
    { "id": 178, "tasks": ["17.12"] },
    { "id": 179, "tasks": ["17.13"] },
    { "id": 180, "tasks": ["17.14"] },
    { "id": 181, "tasks": ["17.15"] },
    { "id": 182, "tasks": ["17.16"] },
    { "id": 183, "tasks": ["17.17"] },
    { "id": 184, "tasks": ["17.18"] },
    { "id": 185, "tasks": ["17.19"] },
    { "id": 186, "tasks": ["17.26"] },
    { "id": 187, "tasks": ["17.20"] },
    { "id": 188, "tasks": ["17.21"] },
    { "id": 189, "tasks": ["17.22"] },
    { "id": 190, "tasks": ["17.27"] },
    { "id": 191, "tasks": ["17.28"] },
    { "id": 192, "tasks": ["17.29"] },
    { "id": 193, "tasks": ["17.30"] },
    { "id": 194, "tasks": ["17.31"] },
    { "id": 195, "tasks": ["17.23"] },
    { "id": 196, "tasks": ["17.24"] },
    { "id": 197, "tasks": ["17.25"] },
    { "id": 202, "tasks": ["17.36"] },
    { "id": 203, "tasks": ["18.1"] },
    { "id": 204, "tasks": ["18.2"] },
    { "id": 205, "tasks": ["18.3"] },
    { "id": 206, "tasks": ["18.4"] },
    { "id": 207, "tasks": ["18.5"] },
    { "id": 208, "tasks": ["18.6"] },
    { "id": 209, "tasks": ["18.7"] },
    { "id": 210, "tasks": ["18.8"] },
    { "id": 211, "tasks": ["19.1"] },
    { "id": 212, "tasks": ["19.2"] },
    { "id": 213, "tasks": ["19.3"] },
    { "id": 214, "tasks": ["19.4"] },
    { "id": 215, "tasks": ["8"] }
  ]
}
```

## Deferred

These tasks are not built and are not part of this spec's checkpoints. They have no checkboxes. Nothing depends on them.

- 11.15 Difference-table test: not built. It would pin the group 11 difference table, and group 17 later changed parts of the Check tab (the verdict lines and the Checks panel), so some rows it would assert are outdated.
- 17.32 Item P, reuse the rounding difference function: the Charge_Card (Requirement 194) was removed, so there is nothing to reuse the function for. Requirement 194 is deferred.
- 17.33 Item P, Charge_Card catalogue keys: the Charge_Card was removed, so its keys are not needed. Requirement 194 is deferred.
- 17.34 Item P, Charge_Card component: the Charge_Card was removed and the component was never built. Requirement 194 is deferred.
- 17.35 Item P, replace the two charge tables with the Charge_Card: the Charge_Card was removed, so the two charge tables stay. Requirement 194 is deferred.
