# Implementation Plan: shared-ui

## Overview

Language: TypeScript (strict) with React 19 and TSX. The plan adds the shared React UI in `skeleton/src/ui/`. Task 1 changes the tooling and the source-scan test first, so `npm test` and `npm run typecheck` stay green from the start. Then come fixtures, UI keys and CSS, then the components in order (Button, language, phase screens, practise panel), accessibility tests, entry and source-rule tests, the property tests, a timing check, a checkpoint, and last the three document updates.

Conventions for every task:
- Each component and its example tests are in the same task. A task is done when its named test files pass and `npm run typecheck` is clean.
- Verify with PowerShell: `npx vitest --run tests/<file>` for the named files, then `npm run typecheck`. Never use watch mode.
- Every test file that renders a component has `// @vitest-environment jsdom` as its first line. Files that do not render stay on the default `node` environment.
- Tests import the UI from the package name `skeleton/react` and the engine from `skeleton`, never by relative path. The one exception is the pure helpers in `skeleton/src/ui/practise-config.ts`, which `ui-config.test.ts` imports by relative path (design decision f).
- Tests use only the neutral arithmetic fixtures in `tests/fixtures/arithmetic.ts` and `tests/fixtures/ui.ts`. No Physics or Trade checker content.
- Every test with a number has a hand-worked example in a comment: the inputs, each step, and the expected result.
- No new dependency in any `package.json`. UI source text avoids the Forbidden_Terms as substrings (for example `highlight`, `dimension`, `colour`, `delight`), has no literal text in JSX, and never writes a forbidden global.
- Design decisions are cited as (a) to (j) and differences rows as "row N" of "Where the real API differs from the requirements".

## Tasks

- [x] 1. Tooling, exports and source-scan update (keep everything green)
  - [x] 1.1 TypeScript configs, package exports, minimal UI entry and root script
    - Edit `skeleton/tsconfig.json`: add `"exclude": ["src/ui"]`. `lib` stays `["ES2022"]`.
    - Create `skeleton/src/ui/tsconfig.json`: `extends` `../../tsconfig.json`, `compilerOptions` `jsx: react-jsx` and `lib: ["ES2022", "DOM"]`, `include` `["./**/*.ts", "./**/*.tsx"]`, and `"exclude": []`. The empty `exclude` is required: without it the config inherits `["src/ui"]` resolved against the base folder and checks no file (decision j, row 8).
    - Create the minimal `skeleton/src/ui/index.ts`: re-export `useLessonEngine`, `useTranslate` and `type LessonEngineBinding` from `../react`, so `skeleton/react` resolves.
    - Edit `skeleton/package.json` `exports`: `"./react"` → `./src/ui/index.ts`, add `"./ui.css"` → `./src/ui/ui.css`. Keep `"."` → `./src/index.ts`. Add no dependency.
    - Create a placeholder `skeleton/src/ui/ui.css` containing only a comment line with no Forbidden_Term, so the `"./ui.css"` export points at a real file. Task 2.3 replaces it.
    - Edit the root `package.json` `typecheck` script to `tsc --noEmit -p skeleton && tsc --noEmit -p skeleton/src/ui && tsc --noEmit -p tests`.
    - `tests/tsconfig.json` already has `DOM` and `jsx: react-jsx` (row 5). Make no change there.
    - Verify: `npx tsc --noEmit -p skeleton`, `npx tsc --noEmit -p skeleton/src/ui`, `npx vitest --run tests/react.test.tsx` (it imports `skeleton/react` and must still pass).
    - _Requirements: 1.1, 1.8, 1.9, 1.10, 1.11, 1.12, 1.13, 2.1, 2.2_

  - [x] 1.2 Move the scan helpers to `tests/helpers/scan.ts` and update `source-scan.test.ts`
    - Create `tests/helpers/scan.ts` (no `.test.` in the name, so Vitest does not run it). Move `strip`, `specifiers` and `scanSource` out of `tests/source-scan.test.ts` and export them. Add `zoneOf(file)` (`hooks` for `skeleton/src/react.ts`, `ui` for paths with `skeleton/src/ui/`, else `core`), `resolveSpecifier(file, spec)` (posix join and normalise for `./` and `../`, `null` for packages, drop `.ts` and `.tsx`), `scanBannedCalls`, `scanForbiddenTerms` (raw text, line by line, regex `/bulb|light|dim|sound|audio|voltage|resistance|lamp|flicker|glow|colou?r|volume|ohm/i`, report `<path>:<line>: <term>`), `uiKeyLiterals` (strings from `strip` matching `^ui\.[a-z0-9.-]+$`) and `walkFiles` (`readdirSync` with `recursive: true`, keep `.ts` and `.tsx`, keep the sub-folder in the path).
    - Make `scanSource` follow the zone table of the design's Source scan model: `/apps` imports are offences in all zones; `react` and `react-dom` are offences in `core` only; a relative import resolving to `skeleton/src/react` or under `skeleton/src/ui/` is an offence in `core` only (names `react.ts` and `ui/<rest>`); forbidden globals (also via `globalThis`, `self`, `global`) are offences in all zones; in `ui` files a value import, `export ... from`, dynamic import or `require` of an Engine_Core module with any name other than `displayNumber` is an offence (`import type` is clean, `a as b` counts as `a`, a namespace or `export *` reports `*`).
    - Edit `tests/source-scan.test.ts` to import the helpers. Keep its existing in-memory cases. Add the in-memory cases of R2.10 and the design's test plan: React import in `skeleton/src/ui/a.tsx` (clean), in `skeleton/src/b.ts` (offence), `window` in `skeleton/src/ui/a.tsx` (offence), `skeleton/src/x.ts` importing `./ui/index` (offence `ui/index`), importing `./react` (offence `react.ts`), a UI file with `import { createLessonEngine } from "../engine"` (offence `createLessonEngine`), with `import { displayNumber } from "../index"` (clean), with `import type { State } from "../types"` (clean), and an `/apps` import in a UI file (offence). Each offence report has the form `<path>: <name>`.
    - Change the real-file block to scan every `.ts` and `.tsx` file under `skeleton/src/` recursively through `walkFiles`.
    - Verify: `npx vitest --run tests/source-scan.test.ts`, then `npm run typecheck`.
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10, 2.11_

  - [x] 1.3 Fix `tests/i18n.test.ts` line 152
    - Change the assertion on `needsReviewKeys(sharedCatalogues, "bn")` so the expected value is the five `engine.message.*` keys plus every key starting with `ui.` in `sharedCatalogues.en`, sorted by UTF-16 code units (row 7). Build the expected list from `sharedCatalogues.en` in the test. Comment shows the five engine keys and that no `ui.` keys exist yet, so the list is the same five today and grows in task 2.2.
    - Verify: `npx vitest --run tests/i18n.test.ts`.
    - _Requirements: 5.4, 5.8_

  - [x] 1.4 Confirm tests and typecheck are green
    - Run `npm run typecheck` and then `npm test` from the repository root (PowerShell). Both must exit with code 0, 0 failures and 0 skipped tests. Fix any fault from 1.1 to 1.3 before moving on. Do not continue to task 2 while either command fails.
    - _Requirements: 1.10, 1.12, 18.20_

- [x] 2. Fixtures, UI keys and CSS
  - [x] 2.1 Create `tests/fixtures/ui.ts`
    - Export `uiCatalogues(lesson)`: take `testCatalogues(lesson)`, drop every `engine.` key from both languages, merge the rest with `sharedCatalogues` through `mergeCatalogues`, and throw if it reports a `key-collision` (row 6). Do not edit `arithmetic.ts`.
    - Export `makeUiEngine({ budget, language, lesson })` returning `{ engine, lesson, catalogues }`, `toPractise(engine)` (three `nextPhase` calls), `decimalsFor` (`"s1"` and `"g1"` give 2, others 0), `uiAlphabet(state)` (correct answer, wrong value, wrong unit, rejected text, `advance`, `setLanguage` `en`, `setLanguage` `bn`; a function of the current state, because each Step has its own answer and unit) and `makeUnitLesson()` (Step answer units `"\u03A9"`, `"m"`, `"kg"` and Given_Value units `"A"`, `"m"`, so first-appearance order `Ω`, `m`, `kg`, `A` differs from sorted order `A`, `kg`, `m`, `Ω`).
    - Each fixture Step has a distinct prompt text and a distinct solution text in the fixture catalogue, so later tests can find each by text. Use the existing `makeLesson` and `testCatalogues`.
    - Verify: `npm run typecheck`.
    - _Requirements: 18.2, 18.19_

  - [x] 2.2 UI keys, catalogue entries and `tests/ui-keys.test.ts`
    - Create `skeleton/src/ui/ui-keys.ts`: `UI_KEYS` (a readonly tuple of the thirty keys of R5.6, no others) and `type UiKey`. No other code.
    - Add the thirty entries to `skeleton/i18n/en.json` (plain strings) and `skeleton/i18n/bn.json` (`{ "text", "review": "needs-review" }` objects) after the five `engine.message.*` keys, with the texts of the design's Data Models table. `ui.practise.step-of` and `ui.budget.of` are `/` in both languages. Western digits only, no Forbidden_Term, no subject word.
    - Export `UI_KEYS` and `UiKey` from `skeleton/src/ui/index.ts`.
    - Create `tests/ui-keys.test.ts` (node): the R5.6 list is a subset of `UI_KEYS`; every `UI_KEYS` entry exists in both languages with non-empty trimmed text and no digit other than 0-9; every Bengali `ui.` entry is `needs-review`; `checkParity(sharedCatalogues)` has no errors; `needsReviewKeys` returns the five engine keys plus all thirty `ui.` keys, sorted; `uiCatalogues(makeLesson())` succeeds (it throws on any `key-collision`) and contains every `UI_KEYS` key; no `UI_KEYS` name or text matches the Forbidden_Terms regex.
    - Verify: `npx vitest --run tests/ui-keys.test.ts tests/i18n.test.ts tests/catalogue-parity.test.ts`, then `npm run typecheck`.
    - _Requirements: 5.2, 5.3, 5.4, 5.5, 5.6, 5.8, 17.2, 17.3, 18.19_

  - [x] 2.3 `ui.css` and `tests/ui-css.test.ts`
    - Replace the placeholder `skeleton/src/ui/ui.css` with the full stylesheet. One `.hh-root` block defines the fifteen Theme_Properties with the defaults from the design and sets base `background`, `color`, `font-family` and `font-size` from them. It is the only place with a literal colour. All other rules read `var(--hh-...)` and use class names that start with `hh-`: `hh-button`, `hh-button--primary`, `hh-button--secondary`, `hh-language`, `hh-language__button`, `hh-language__button--active`, `hh-screen`, `hh-screen__heading`, `hh-screen__text`, `hh-slot`, `hh-practise`, `hh-subheading`, `hh-given__label`, `hh-given__value`, `hh-given__unit`, `hh-step-position`, `hh-prompt`, `hh-budget`, `hh-budget--empty`, `hh-form`, `hh-field`, `hh-input`, `hh-select`, `hh-feedback`, `hh-feedback__part`, `hh-feedback__message`, `hh-feedback__hint`, `hh-feedback__misconception`, `hh-feedback__label`, `hh-feedback__text`, `hh-feedback__level`, `hh-feedback__name`, `hh-feedback__reason`, `hh-result`, `hh-result__status`, `hh-revealed`, `hh-revealed__prompt`, `hh-revealed__solution`, `hh-revealed__answer`, `hh-icon`.
    - Include the `:focus-visible` rule for `button`, `input`, `select` and `[tabindex="-1"]` with literal `outline: 3px solid var(--hh-color-focus-ring)` and `outline-offset: 3px` (row 15). Disabled buttons get a dashed border and `opacity: 0.6` in addition to the colour change. `hh-budget--empty` gets bold weight and an underline. No `animation`, `transition`, `@keyframes`, `outline: none` or `outline: 0`, and no inline style anywhere.
    - Create `tests/ui-css.test.ts` (node, reads `ui.css` with `node:fs`): split into blocks by `}`; (a) all fifteen Theme_Properties are defined in the `.hh-root` block; (b) a `:focus-visible` block exists with `outline` width of at least 2px and `outline-offset` of at least 2px. Add a test that outside `.hh-root` there is no hex, `rgb(`, `hsl(` or named colour other than `transparent` and `currentColor`, and that the file has no `outline: none`, `outline: 0`, `animation`, `transition` or `@keyframes`.
    - Verify: `npx vitest --run tests/ui-css.test.ts`, then `npm run typecheck`.
    - _Requirements: 6.5, 6.8, 14.6, 15.1, 15.2, 15.3, 15.5, 15.6, 18.15_

- [x] 3. Button
  - [x] 3.1 `icon.tsx`, `button.tsx` and `tests/ui-button.test.tsx`
    - Create `skeleton/src/ui/icon.tsx`: internal `Icon` (a `<span className="hh-icon" aria-hidden="true">` holding a glyph) and the glyph constants `ICON_CHECK` and `ICON_CORRECT`. Glyphs are the only characters written in UI source.
    - Create `skeleton/src/ui/button.tsx` as in the design: `ButtonVariant`, `ButtonProps` (extends `ComponentPropsWithRef<"button">` without `type` and `style`), `Button` with defaults `variant="primary"` and `type="button"`, classes `hh-button hh-button--<variant>` plus any `className`. No key handler, no `tabIndex`, no inline style. Export `Button`, `ButtonProps`, `ButtonVariant` from `ui/index.ts`.
    - Create `tests/ui-button.test.tsx` with the jsdom docblock: both variants and their classes; default variant is `primary`; `type` defaults to `button` and `type="submit"` is kept; a disabled Button has the `disabled` attribute and `fireEvent.click` does not call `onClick`; an enabled Button calls it once; no `style` attribute; a `ref` passed in props reaches the `<button>` (React 19 ref prop).
    - Verify: `npx vitest --run tests/ui-button.test.tsx`, then `npm run typecheck`.
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 14.4, 14.5, 18.3_

- [x] 4. Language toggle and App root
  - [x] 4.1 `language-toggle.tsx`, `app-root.tsx` and `tests/ui-language.test.tsx`
    - Create `skeleton/src/ui/language-toggle.tsx` as in the design: a `role="group"` labelled with `t("ui.language.group")` holding two Buttons for `en` and `bn`, each with its own `lang`, `aria-pressed={active}`, variant `primary` when active, a check `Icon` and the `--active` class when active, and `onClick={() => setLanguage(code)}` with the literal `"en"` or `"bn"` (row 4). No guard on the active button.
    - Create `skeleton/src/ui/app-root.tsx`: `<div className="hh-root" lang={state.language}>` around the children, no read or write of `document`. Export both from `ui/index.ts`.
    - Create `tests/ui-language.test.tsx` with the jsdom docblock, using `makeUiEngine`: group label; exactly two buttons with `lang` `en` and `bn`; one `setLanguage("bn")` call and one `setLanguage("en")` call (spy with `vi.spyOn(engine, "setLanguage")`); the `aria-pressed` pairs `true`/`false` and the swap; the check icon is `aria-hidden` and sits next to text; `lang` on `.hh-root` changes in the same render as the labels; the other State fields are unchanged after the switch (comment shows the state before and after); every label comes from the catalogue.
    - Verify: `npx vitest --run tests/ui-language.test.tsx`, then `npm run typecheck`.
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 7.9, 14.3, 14.4, 14.7, 18.4_

- [x] 5. Phase screens
  - [x] 5.1 `slot.ts`, `phase-screen.tsx`, `screens.tsx` and render tests
    - Create `skeleton/src/ui/slot.ts`: `SlotContext` (`state`, `keys`, `data: unknown`), `SlotContent`, `resolveSlot(slot, context)` (`typeof slot === "function" ? slot(context) : slot`).
    - Create `skeleton/src/ui/phase-screen.tsx`: internal two-layer `PhaseScreen` (outer layer calls `useLessonEngine`, returns `null` in the wrong Phase, and keeps the `seenPhase` ref and focus effect added in 5.2; inner `ActiveScreen` calls `useTranslate`, `useId`, renders the `<section aria-labelledby>` with an `<h2 tabIndex={-1} ref>` using the literal title key table, one `<p>` per Phase_Content key from `engine.getPhaseContent()`, the `hh-slot` div through `resolveSlot`, and the next Button). Next label: `ui.phase.next` for predict and observe, `ui.phase.start-practise` for explain. The next Button calls `nextPhase()` and drops the result and takes `nextDisabled` (default false). The Completed_Screen has the heading, a `ui.phase.completed.message` paragraph, a Slot with `{ state, keys: [], data: undefined }` and no button (row 3). Titles come from a literal table, never a built key string (design, Phase screens).
    - Create `skeleton/src/ui/screens.tsx`: `PredictScreen`, `ObserveScreen`, `ExplainScreen`, `CompletedScreen`, `PhaseScreenProps`, `CompletedScreenProps`. Export them and the `SlotContext` and `SlotContent` types from `ui/index.ts`.
    - Create `tests/ui-screens.test.tsx` with the jsdom docblock: each screen's heading is an `<h2>` and the region is a labelled `<section>`; paragraphs in configured order with translated text; Slot as nodes renders inside the region; Slot as a render function gets `{ state, keys, data }` with `data` the same reference (`toBe`) and deep equal; next button label per screen; one `nextPhase` call per click (spy); `nextDisabled` disables it and the default is enabled; each screen renders nothing in another Phase; the Completed_Screen has the message and no button and no command call; `nextPhase` error result (spy returning an error result) keeps the screen for the Phase in the snapshot.
    - Verify: `npx vitest --run tests/ui-screens.test.tsx`, then `npm run typecheck`.
    - _Requirements: 4.2, 4.8, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 8.9, 8.10, 8.11, 18.5_

  - [x] 5.2 Phase focus effect and focus tests
    - Add the focus effect to the outer `PhaseScreen` layer: `seenPhase = useRef(state.phase)`; the effect on `[state.phase, props.phase]` returns when `seenPhase.current === state.phase`, otherwise stores the new Phase and focuses the heading only when `state.phase === props.phase`. No "first render" flag set inside the effect, no cleanup (StrictMode safe).
    - Extend `tests/ui-screens.test.tsx`, each case run twice, plainly and inside `<StrictMode>`: after the first render in `predict` the heading is not the active element; with all four screens mounted, `nextPhase()` inside `act()` puts focus on the Observe_Screen heading; the next call moves it to the Explain_Screen heading; a screen first rendered when the engine is already in its own Phase moves no focus; under StrictMode a spy on `HTMLElement.prototype.focus` is called 0 times on mount and exactly once per Phase change (comment lists the calls expected for predict → observe → explain).
    - Verify: `npx vitest --run tests/ui-screens.test.tsx`, then `npm run typecheck`.
    - _Requirements: 8.12, 14.8, 18.16_

- [x] 6. Practise panel
  - [x] 6.1 `practise-config.ts` and `tests/ui-config.test.ts`
    - Create `skeleton/src/ui/practise-config.ts` (pure, no React): `PractiseState`, `readPractise(state, expectedStepCount?)` (throws an `Error` naming the null field), `findProblem(lesson, id)` and `findStep(problem, id)` (throw an `Error` containing the id), `unitOptions(problem)` (distinct non-null units of every Step answer and Given_Value, default `.sort()`, no locale, no comparator). `readPractise` also throws when `stepStatus.length` differs from the Problem's Step count, so give it the Problem count as a second check in the panel (task 6.2).
    - Create `tests/ui-config.test.ts` (node, relative import of the helper file): `unitOptions` on the `makeUnitLesson` Problem is `["A", "kg", "m", "\u03A9"]` while first-appearance order is `["\u03A9", "m", "kg", "A"]` (comment shows both); the reversed Problem gives the same list; a `null` unit is never listed; `"\u03A9"` is kept exactly (U+03A9, not U+2126) and sorts after `"m"`; the fixture `p1` gives `["kg"]`; `findProblem` and `findStep` throw with the id in the message; `readPractise` throws on a null field.
    - Verify: `npx vitest --run tests/ui-config.test.ts`, then `npm run typecheck`.
    - _Requirements: 9.2, 9.3, 10.4, 10.5, 18.11_

  - [x] 6.2 `practise-panel.tsx` shell, `BudgetDisplay`, content and prompt focus
    - Create `skeleton/src/ui/practise-parts.tsx` with the internal `BudgetDisplay` (one `<p className="hh-budget">` with one text node `` `${label} ${displayNumber(remaining, 0)} ${of} ${displayNumber(budget, 0)}` ``, class `hh-budget--empty` when `remaining === 0`).
    - Create `skeleton/src/ui/practise-panel.tsx`: `DecimalsFor`, `PractisePanelProps`, outer `PractisePanel` (hooks, `null` outside `practise`) and `ActivePanel` (`findProblem`, then `readPractise(binding.state, problem.steps.length)` as the step-count check that is never skipped and throws an `Error` naming both counts, then `findStep`). Render the `<section aria-labelledby>` with the `<h2>` `ui.phase.practise.title` (row 12), `BudgetDisplay`, the assumptions list, the givens list (translated label, `displayNumber(value, decimalsFor(id))`, unit string from config, nothing when `null`), the step position line (`` `${label} ${displayNumber(stepIndex + 1, 0)} ${of} ${displayNumber(stepStatus.length, 0)}` ``) and the prompt `<h3 tabIndex={-1} ref>`. Add the prompt focus effect on `stepKey` (`problemId + "/" + stepId`). Numbers are always built by `displayNumber` into one string first. Export `PractisePanel` and its types from `ui/index.ts`.
    - Create `tests/ui-practise.test.tsx` with the jsdom docblock and the first cases: renders nothing in `predict`; section content and order; the budget text `3 / 3` shape, one text node; Given_Value formatting (`g1` value 5 with 2 decimals shows `5.00` and the unit string as in config); the step position reads `1 / 3` in English and Bengali with Western digits; a lesson without the current Problem id throws an Error naming the id (silence `console.error` for the test); one mismatched-lesson test (the lesson's Problem has a different Step count from the state's `stepStatus` length) where the render throws an Error naming both counts (silence `console.error`); the prompt `<h3>` has `tabIndex` -1 and holds focus at start and after the Step changes; a new Problem shows the new Problem's budget as both numbers (use a two-Problem fixture).
    - Verify: `npx vitest --run tests/ui-practise.test.tsx`, then `npm run typecheck`.
    - _Requirements: 4.1, 4.4, 4.8, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.8, 12.1, 12.2, 12.3, 12.4, 12.5, 16.1, 16.2, 16.3_

  - [x] 6.3 `AnswerForm` and form tests
    - Add `AnswerForm` to `practise-parts.tsx` as in the design: one `<form>` with the labelled text `<input type="text" inputMode="decimal" autoComplete="off" spellCheck={false}>`, the labelled `<select>` (empty option with `ui.practise.unit-placeholder` and value `""`, then `unitOptions(problem)` with text and value the config string), and a `type="submit"` primary Button. State is `useState` for text and unit. Mount it in `ActivePanel` with `key={stepKey}` (decision d). `onSubmit` calls `preventDefault`, then `binding.submit(text, unit === "" ? null : unit)` once, drops the result, and never trims, converts, parses or validates. Inputs and button are disabled while `answerState` is `correct` or `revealed`. `aria-describedby` is added in 6.4.
    - Extend `tests/ui-practise.test.tsx`: input attributes and no `type="number"`; both labels linked by `htmlFor` and `id`; the `<select>` options are the empty option followed by `A`, `kg`, `m`, `Ω` for `makeUnitLesson` (comment shows the config order `Ω`, `m`, `kg`, `A` differs), the same on every Step, and the last option's text equals `"\u03A9"` and is submitted exactly; the empty option submits `null`; Enter in the input (`fireEvent.submit` on the form) calls `submit` once; clicking the Submit_Button calls it once; an empty text still calls `submit`; typed text and chosen unit stay after a Wrong_Try and a rejected input and clear on a new Step; Bengali-digit text and a mixed-digit text reach the `submit` spy unchanged, and the Bengali digits for 40 give a `correct` result on Step 3 of the fixture (comment shows the digits and the reach-Step-3 sequence); inputs and button are disabled in `correct` and `revealed`.
    - Verify: `npx vitest --run tests/ui-practise.test.tsx`, then `npm run typecheck`.
    - _Requirements: 4.3, 4.6, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 10.9, 10.10, 10.11, 10.12, 10.13, 16.4, 18.10, 18.11_

  - [x] 6.4 `FeedbackPanel` and feedback tests
    - Add `FeedbackPanel` to `practise-parts.tsx` as in the design: an always-present `<div className="hh-feedback" aria-live="polite" aria-atomic="true">` with separate elements for the message (with `messageId`, label `ui.feedback.message-label`), the hint (label `ui.feedback.hint-label` and the Hint_Level text `` `${label} ${displayNumber(hintLevel, 0)}` ``) and the misconception (name element and a separate reason element, label `ui.feedback.misconception-label`). Render it directly after the form. Give the input `aria-describedby={messageId}` only while the message is shown (row 13).
    - Extend `tests/ui-practise.test.tsx`: one test per engine message (`empty-input`, `not-a-number`, `out-of-range`, `unit-missing`, `unit-mismatch`), each showing the engine's translated text next to the input with the label, and for the four rejections the budget text and hint level text unchanged (comment shows before and after); `aria-describedby` points at the message element while shown and is absent otherwise; a Wrong_Try matching a Misconception_Check shows its translated name and its reason in separate elements and the hint for the new level; hint texts for levels 1, 2, 3 appear in turn (`hint1Key`, `hint2Key`, `hint3Key`) with the earlier hints kept above the current one (hint 2 shows hint 1 above it, hint 3 shows hints 1 and 2); feedback `null` leaves the Live_Region empty and present; a language switch re-renders each shown part in the other language with no extra `submit` call (spy count unchanged).
    - Verify: `npx vitest --run tests/ui-practise.test.tsx`, then `npm run typecheck`.
    - _Requirements: 10.14, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 11.8, 11.9, 11.10, 14.1, 18.8, 18.9, 18.13_

  - [x] 6.5 Step result, `RevealedStepDisplay`, worked list and Advance button
    - Add `RevealedStepDisplay` to `practise-parts.tsx` with a `showPrompt` flag: optional prompt paragraph first, then the icon and `ui.practise.step-revealed`, the solution paragraph, and the answer paragraph (label `ui.practise.answer-is`, `displayNumber(step.answer.value, decimalsFor(step.id))`, unit string from config when not `null`) in separate spans. It takes the Step only, never the reveal reason.
    - In `ActivePanel` add the always-present `hh-result` Live_Region (correct: check icon and `ui.practise.step-correct`; revealed: `RevealedStepDisplay` with `showPrompt={false}`; else empty), the worked list (heading `ui.practise.worked-steps` and one `showPrompt={true}` item per revealed Step other than the current one, in Step order, rendered only when the list is not empty, row 10), and the Advance Button (`ui.practise.advance`, primary, only while `correct` or `revealed`, `ref`, calls `binding.advance()` once and drops the result). Add the effect on `[locked, stepKey]` that focuses the Advance button when locked.
    - Extend `tests/ui-practise.test.tsx` with the two hand-worked examples from the design's Testing Strategy: Budget 3 (wrong try 1 shows hint 1 and `2 / 3`; try 2 shows hint 2 and `1 / 3`; try 3 shows the solution of s1, the prompt above the solution for s2 and s3 in the worked list, `0 / 3` and the Advance button) and Budget 5 with three Steps (4 wrong tries on s1 give `1 / 5`; after `advance` s2 shows `1 / 5` and no hint; one more wrong try shows `0 / 5` with s2 and s3 revealed, and the worked list holds s1 and s3 with prompts). Also: correct state shows the check icon and text in a Live_Region and no revealed content; `pending` and `wrong` show no solution text, no Correct_Answer number (7777.25) and no Advance button (R18.12); revealed shows solution, `ui.practise.answer-is` and the number with `decimalsFor` decimals; the worked list heading is absent when only the current Step is revealed; the current Step is not repeated in the list; `advance` called once per click and an error result shows no message of its own; `document.activeElement` is the Advance button after a correct answer and after a reveal (R18.17) and the prompt `<h3>` after `advance`; the Revealed_Step_Display re-renders in the other language after `setLanguage` with no extra `submit` call.
    - Verify: `npx vitest --run tests/ui-practise.test.tsx`, then `npm run typecheck`.
    - _Requirements: 4.6, 9.7, 9.9, 11.10, 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 13.8, 13.9, 13.10, 14.1, 14.8, 18.6, 18.7, 18.12, 18.13, 18.17_

- [x] 7. Accessibility tests
  - [x] 7.1 `tests/ui-a11y.test.tsx`
    - Create the file with the jsdom docblock and render an `AppRoot` holding the Language_Toggle, all four screens and the Practise_Panel. Cases: the feedback Live_Region has `aria-live="polite"` before and after feedback, and so does the result region; the answer input and the unit select have visible labels linked by `htmlFor` and `id`; the Language_Toggle group has an accessible name; every icon (`.hh-icon`) has `aria-hidden="true"` and a text sibling with the same meaning; no element has `tabIndex` above 0; native elements only (`button`, `input`, `select`, `label`, `form`, `section`, `h2`, `h3`, `ul`, `li`) for controls and structure; no inline `style` attribute anywhere in the rendered DOM; the full keyboard flow is covered by native element types (`type="submit"`, `disabled`) and `fireEvent.submit`, as noted in the design.
    - Verify: `npx vitest --run tests/ui-a11y.test.tsx`, then `npm run typecheck`.
    - _Requirements: 6.7, 14.1, 14.2, 14.3, 14.4, 14.5, 14.7, 14.8, 15.1, 18.14_

- [x] 8. Entry and source-rule tests
  - [x] 8.1 `tests/ui-entry.test.ts`
    - Create the file (node). Cases: `skeleton/package.json` `exports` has exactly the three mappings of R2.1; `ui/index.ts` exports every item listed in the design's `index.ts` block (check the export names of `skeleton/react`); `Object.keys` of `skeleton` and of `skeleton/react` share no name except none, so the Core_Entry exports no Shared_UI item and no hook; `vitest.config.ts` text has `environment: "node"` as default; every `tests/ui-*.test.tsx` file has `// @vitest-environment jsdom` as its first line and no other test file that does not render has that docblock; under `node`, `typeof globalThis.document` is `"undefined"`; the three `package.json` files (root, `skeleton`) have no dependency that was not there before this spec (compare against a fixed list in the test).
    - Verify: `npx vitest --run tests/ui-entry.test.ts`, then `npm run typecheck`.
    - _Requirements: 1.11, 2.1, 2.2, 2.3, 18.1, 18.20, 18.21_

  - [x] 8.2 `tests/ui-source-rules.test.ts`
    - Create the file (node, uses `tests/helpers/scan.ts`). In-memory scanner cases: `parseFloat(x)`, `Number(x)`, `Number.isFinite(x)` (through `isFinite`), `x.toFixed(2)`, `Math.round(x)` and `Intl.NumberFormat` are offences, `displayNumber(x, 2)` is clean; `highlight` in a comment is an offence with the line number and term; `scanForbiddenTerms` flags Forbidden_Terms anywhere in a UI `.ts`/`.tsx` file, strings included, and `--hh-*` names appear only in `ui.css`, which it does not scan; `uiKeyLiterals` finds `"ui.a.b"` in a string and not in a comment. Real-file cases over every file in `skeleton/src/ui/`: `scanBannedCalls` and `scanForbiddenTerms` report nothing; the set of `ui.` literals in all UI files except `ui-keys.ts` equals `new Set(UI_KEYS)`; `scanSource` reports nothing; no UI file has a `style=` attribute.
    - Verify: `npx vitest --run tests/ui-source-rules.test.ts tests/source-scan.test.ts`, then `npm run typecheck`.
    - _Requirements: 4.5, 4.7, 5.1, 5.7, 15.1, 17.1, 17.4, 18.18_

- [x] 9. UI property tests
  - [x] 9.1 Property 1: UI keys are complete, consistent, and collision-free
    - Add the test to `tests/ui-keys.test.ts` (and its literal-set check to `tests/ui-source-rules.test.ts`), tagged `Feature: shared-ui, Property 1: UI keys are complete, consistent, and collision-free`, with `{ timeout: 120_000 }`. Enumerate every key in `UI_KEYS` and every `ui.` key in both shared catalogues, as in the design statement.
    - **Property 1: UI keys are complete, consistent, and collision-free**
    - **Validates: Requirements 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 17.2, 17.3, 18.19**
    - Verify: `npx vitest --run tests/ui-keys.test.ts tests/ui-source-rules.test.ts`.

  - [x] 9.2 Property 2: Every source file follows its zone's rules
    - Add the test to `tests/ui-source-rules.test.ts`, tagged `Feature: shared-ui, Property 2: Every source file follows its zone's rules`. For every `.ts` and `.tsx` file under `skeleton/src/` run `scanSource`, and for every UI file `scanBannedCalls` and `scanForbiddenTerms`; all reports must be empty, and a failure lists every `<path>: <name>`.
    - **Property 2: Every source file follows its zone's rules**
    - **Validates: Requirements 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 4.5, 4.7, 16.1, 17.1, 17.4, 18.18**
    - Verify: `npx vitest --run tests/ui-source-rules.test.ts`.

  - [x] 9.3 Property 3: Unit options equal the config strings
    - Add the test to `tests/ui-config.test.ts`, tagged `Feature: shared-ui, Property 3: Unit options equal the config strings`. Enumerate every unit sequence over `kg`, `m`, `s`, `\u03A9`, `null` with 1 to 3 Step answers and 0 to 3 Given_Values, 24,180 problems (comment shows (5 + 25 + 125) × (1 + 5 + 25 + 125)), each also with Steps and Given_Values reversed. Compare with the reference `[...new Set(allNonNullUnits)].sort()`; no duplicates, no `null`, equal for the reversed Problem. For a sample of the problems also render the panel and compare the `<select>` options (empty option first) with the list.
    - **Property 3: Unit options equal the config strings**
    - **Validates: Requirements 10.4, 10.5, 18.11**
    - Verify: `npx vitest --run tests/ui-config.test.ts`.

  - [x] 9.4 Property 4: Submit receives the text exactly as typed
    - Add the test to `tests/ui-practise.test.tsx`, tagged `Feature: shared-ui, Property 4: Submit receives the text exactly as typed`. Cross a fixed list of typed texts (empty string, leading and trailing spaces, Bengali digits, mixed Bengali and Western digits, `1e3`, a lone minus sign, a 200-digit string) with the empty unit option and every option of the fixture. For each pair, submit the form and assert the `submit` spy was called once with a first argument `===` the typed text and a second argument equal to the option string or `null`.
    - **Property 4: Submit receives the text exactly as typed**
    - **Validates: Requirements 4.3, 10.6, 10.10, 10.11, 16.4, 18.10**
    - Verify: `npx vitest --run tests/ui-practise.test.tsx`.

  - [x] 9.5 Property 5: The Practise_Panel mirrors the snapshot
    - Add the test to `tests/ui-practise.test.tsx`, tagged `Feature: shared-ui, Property 5: The Practise_Panel mirrors the snapshot`. Walk every sequence of exactly 2 commands from `uiAlphabet` (7 × 7 = 49 sequences) on fixtures with Budgets 3 and 5 (98 sequences), each with a fresh engine and one render inside `AppRoot`, applying commands through the engine in `act()` and checking the DOM after each command. Check the listed items of the design: budget text, step position text, hint level text iff `hintKey` is not `null`, message element iff `messageKey` is not `null`, disabled state and Advance button iff `correct` or `revealed`, `lang` equal to `language`, Western digits only in both languages, and budget and hint level unchanged after a rejected input.
    - **Property 5: The Practise_Panel mirrors the snapshot**
    - **Validates: Requirements 4.4, 9.6, 10.12, 11.2, 11.3, 11.8, 12.1, 12.2, 12.3, 13.4, 13.5, 16.2, 16.3**
    - Verify: `npx vitest --run tests/ui-practise.test.tsx`.

  - [x] 9.6 Property 6: Solution text is shown exactly when its Step is revealed
    - Add the test to `tests/ui-practise.test.tsx`, tagged `Feature: shared-ui, Property 6: Solution text is shown exactly when its Step is revealed`, over 2-command sequences (7 � 7) on Budgets 1, 2, 3 and 5 (196 sequences), counting the revealed-Step checks that run and asserting the count is above 0. For each Step `i`: the translated solution text appears exactly once iff `stepStatus[i]` is `revealed`; for a revealed Step that is not the current one, its prompt appears in the same worked-list item before its solution; the current Step's prompt appears once in the whole panel; `7777.25` appears iff Step 1 is `revealed`; while `answerState` is `pending` or `wrong` no solution text of the current Step appears.
    - **Property 6: Solution text is shown exactly when its Step is revealed**
    - **Validates: Requirements 9.7, 11.10, 13.2, 13.3, 13.6, 18.12**
    - Verify: `npx vitest --run tests/ui-practise.test.tsx`.

  - [x] 9.7 Property 7: The Slot receives the data value unchanged
    - Add the test to `tests/ui-screens.test.tsx`, tagged `Feature: shared-ui, Property 7: The Slot receives the data value unchanged`. Enumerate `data` values: `undefined`, `null`, `0`, `""`, `false`, a number, a string, an array, a plain object, a frozen object, a class instance, an object with a cyclic reference. For each, the render-function Slot is called with a context whose `data` is `Object.is`-equal, whose `keys` equal the Phase_Content keys and whose `state` is the current snapshot. Also check that a node Slot renders inside the region and the other content is unchanged.
    - **Property 7: The Slot receives the data value unchanged**
    - **Validates: Requirements 8.4, 8.5**
    - Verify: `npx vitest --run tests/ui-screens.test.tsx`.

  - [x] 9.8 Property 8: A Language switch changes text only
    - Add the test to `tests/ui-language.test.tsx`, tagged `Feature: shared-ui, Property 8: A Language switch changes text only`, over 2-command sequences on Budgets 1, 2, 3 and 5 (196 sequences, asserted in the test). At each point with Phase `practise`, take a DOM snapshot, call `setLanguage` with the other Language inside `act()`, and assert: every digit run in the text is the same, the element tag structure and the `disabled` and `aria-pressed` attributes are the same, `.hh-root` `lang` is the new Language, the `submit` spy was called 0 times by the switch, and the shown Feedback_Panel and Revealed_Step_Display parts are the translations of the same keys. Count the revealed-Step translation checks that run after a switch and assert the count is above 0.
    - **Property 8: A Language switch changes text only**
    - **Validates: Requirements 7.6, 11.9, 18.13**
    - Verify: `npx vitest --run tests/ui-language.test.tsx`.

- [x] 10. Run-time check
  - [x] 10.1 Run `npm test` and report the total time
    - In PowerShell from the repository root run `Measure-Command { npm test | Out-Default }` and report the total time in seconds, the number of test files and the number of tests.
    - If the total time is more than 25 seconds, STOP. Do not continue to any later task. Tell the user the measured time and the slowest test files (`npx vitest --run --reporter=verbose`), and wait for a decision.
    - If it is 25 seconds or less, report the time and continue.
    - _Requirements: 18.1, 18.20_

- [x] 11. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 12. Update steering files and the engine design
  - [x] 12.1 Update `.kiro/steering/tech.md`
    - Add the section after "Stack" exactly as in the design's Steering and design-document updates, item 1: "Source rules for `/skeleton`" with the four bullets (Engine_Core has no React or DOM types and no browser globals; React and DOM types only in `skeleton/src/react.ts` and `skeleton/src/ui/`; plain CSS with `--hh-*` custom properties, no UI framework, no CSS-in-JS, no inline styles; the Engine_Core is type-checked without the DOM lib, the UI folder has its own `tsconfig.json` with the DOM lib, root `typecheck` runs both). Change nothing else in the file.
    - _Requirements: 3.1, 3.2_

  - [x] 12.2 Update `.kiro/steering/structure.md`
    - Replace the `/skeleton` bullet with the five-line block of the design, item 2 (`skeleton/src/`, `skeleton/src/react.ts`, `skeleton/src/ui/` exported as `skeleton/react` with `ui.css` as `skeleton/ui.css`, `skeleton/i18n/`, and the reserved prefixes `engine.` and `ui.`). Change nothing else. Leave `product.md` and `content.md` untouched.
    - _Requirements: 3.1, 3.3, 3.4_

  - [x] 12.3 Update `.kiro/specs/skeleton-engine/design.md`
    - Apply the edits of the design, item 3, locating each line by its text because line numbers may have moved: the sentence "Only `react.ts` does, and it is reached only through `skeleton/react`." becomes the rule that only `react.ts` and files under `skeleton/src/ui/` import `react`, with `skeleton/react` as the UI entry; the `package.json` file-table row maps `"./react"` to `src/ui/index.ts` and adds `"./ui.css"`; the `tsconfig.json` row adds `exclude: ["src/ui"]`; the `src/react.ts` row drops "The only file that imports `react`" and a new row lists `src/ui/` and `src/ui/ui.css`; the `source-scan.test.ts` row says the scan covers `skeleton/src/` recursively with three zones; "Only `react.test.tsx` switches to `jsdom`" becomes "Only test files that render React switch to `jsdom`"; the Requirement 17 map row says "only `react.ts` and `skeleton/src/ui/` import `react`; no Engine_Core file imports `react.ts` or `ui/`". The devDependencies line does not change.
    - _Requirements: 3.1, 3.5_

  - [x] 12.4 Final run
    - Run `npm test` from the repository root (PowerShell). It must exit with code 0, with 0 failures and 0 skipped tests. Confirm `tests/source-scan.test.ts` and `tests/ui-source-rules.test.ts` pass.
    - _Requirements: 1.10, 18.1, 18.18, 18.20_

## Notes

- No sub-task is marked optional with `*`: the design has no optional work. The property tests are required, because the requirement map relies on them.
- Task 1 is ordered so the tooling, the exports, the scan and the `i18n.test.ts` fix land together. After 1.4, `npm test` and `npm run typecheck` stay green after every task.
- Properties 1 to 8 live in the test files of their component, as in the design (Properties 1 and 2 in the node-side files). The timing check in task 10 sits after all of them, because the walk-based Properties 5, 6 and 8 are the slow part. If the run takes more than 25 seconds, work stops and the user decides.
- Each internal part (`BudgetDisplay`, `AnswerForm`, `FeedbackPanel`, `RevealedStepDisplay`) is wired into `PractisePanel` in the task that creates it, so no code is left unused.
- No `apps/*` content is created. No Engine_Core file changes.
- The three document updates are the last task (R3.1). The requirements phase and this plan edit no steering file earlier.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["1.3"] },
    { "id": 3, "tasks": ["1.4"] },
    { "id": 4, "tasks": ["2.1"] },
    { "id": 5, "tasks": ["2.2"] },
    { "id": 6, "tasks": ["2.3"] },
    { "id": 7, "tasks": ["3.1"] },
    { "id": 8, "tasks": ["4.1"] },
    { "id": 9, "tasks": ["5.1"] },
    { "id": 10, "tasks": ["5.2"] },
    { "id": 11, "tasks": ["6.1"] },
    { "id": 12, "tasks": ["6.2"] },
    { "id": 13, "tasks": ["6.3"] },
    { "id": 14, "tasks": ["6.4"] },
    { "id": 15, "tasks": ["6.5"] },
    { "id": 16, "tasks": ["7.1"] },
    { "id": 17, "tasks": ["8.1"] },
    { "id": 18, "tasks": ["8.2"] },
    { "id": 19, "tasks": ["9.1"] },
    { "id": 20, "tasks": ["9.2"] },
    { "id": 21, "tasks": ["9.3"] },
    { "id": 22, "tasks": ["9.4"] },
    { "id": 23, "tasks": ["9.5"] },
    { "id": 24, "tasks": ["9.6"] },
    { "id": 25, "tasks": ["9.7"] },
    { "id": 26, "tasks": ["9.8"] },
    { "id": 27, "tasks": ["10.1"] },
    { "id": 28, "tasks": ["12.1"] },
    { "id": 29, "tasks": ["12.2"] },
    { "id": 30, "tasks": ["12.3"] },
    { "id": 31, "tasks": ["12.4"] }
  ]
}
```
