# Requirements Document

## Introduction

Haunted Hints is one shared learning engine that powers two apps (Physics and Trade checker). The `skeleton-engine` spec delivered the engine, i18n, and two React hooks (`useLessonEngine`, `useTranslate`). This spec adds the shared React UI in `/skeleton`: a button, a language toggle, the phase screens, and the practise step UI (answer input, unit dropdown, feedback, budget, reveal, advance). Both apps reuse it. The Trade checker learning mode uses the same hint ladder through the same practise UI.

The UI only displays engine state and calls engine commands. It holds no lesson logic and does no answer parsing. It uses the existing public API only: `useLessonEngine(engine)`, `useTranslate(engine, catalogues)`, the State_Snapshot, `getPhaseContent`, `submit`, `advance`, `nextPhase`, `setLanguage`, and `displayNumber`.

This spec also changes one source rule. Today only `skeleton/src/react.ts` may import React, and the Skeleton_Package has no DOM types. The UI needs several React files and DOM types. The new rule (Requirement 1) allows React and DOM types in `skeleton/src/react.ts` and `skeleton/src/ui/` only, and keeps the Engine_Core free of both.

### Assumptions

These points were ambiguous in the request. Each is fixed here so the requirements stay testable. Change them here if they are wrong.

- **A1 (config as props).** The State_Snapshot holds only ids and keys, not unit strings, prompt keys, or the Correct_Answer. The engine does not expose the Lesson_Config. So the App passes the same Lesson_Config object it gave the engine to the Practise_Panel as a prop. The UI looks up the current Problem and Step by `state.problemId` and `state.stepId`. This is a lookup of config data, not lesson logic. The UI never decides whether an answer is right.
- **A2 (unit options).** The Unit_Dropdown lists the distinct non-null unit strings found in the Correct_Answers and Given_Values of the current Problem, sorted by plain string comparison (the default `Array` sort on strings, with no locale and no comparator), plus one empty choice placed first. Config order does not decide the option order, so the order does not show which unit is the answer. Listing every unit of the Problem, and not only the current Step's unit, keeps the dropdown from giving away the answer's unit. The empty choice submits `null`.
- **A3 (decimalsFor prop).** Numbers shown by the UI (Given_Values, the revealed Correct_Answer, the budget counts) go through `displayNumber`. The App passes one required function prop `decimalsFor(id: string): number` to the Practise_Panel. The UI calls it with a Given_Value id for each Given_Value, and with a Step id for that Step's revealed Correct_Answer. The returned value is an integer from 0 to 20. There is no default. Budget, step count, and Hint_Level always use 0 decimals.
- **A4 (no interpolation).** Catalogue text is static (engine Assumption A12). The budget display is built from separate parts: a label key, the number, a separator key, and the number. The texts of the separator keys `ui.practise.step-of` and `ui.budget.of` are the single character `/` in both Languages (the Bengali entry is still `{ text, review }` with `review` equal to `needs-review`), so the budget shows as `2 / 3`.
- **A5 (single advance label).** The UI cannot tell whether the next `advance` starts another Step, another Problem, or completes the Lesson without lesson logic. So the advance button has one label for all cases.
- **A6 (Given_Values and assumptions shown).** The Practise_Panel shows the Problem's Assumption keys and Given_Values, because the product rule says every problem states its assumptions on screen. This is small and is the only addition beyond the seven listed items. Remove it here if it should be an app concern.
- **A7 (forbidden-term list).** The list is the regular expression in `tests/update.events.test.ts` (engine Requirement 11 criterion 13): `bulb|light|dim|sound|audio|voltage|resistance|lamp|flicker|glow|colou?r|volume|ohm`, case-insensitive. It matches substrings, so words such as `highlight` and `dimension` are also forbidden. The scan is a plain text scan of each `.ts` and `.tsx` file in the UI_Folder, with comments and strings included, so UI source text (comments too) must avoid these terms. CSS custom property names and CSS class names are not scanned, so `--hh-color-text` is allowed. The check on UI_Key names and UI_Key texts stays as it was.
- **A8 (reserved key prefixes).** The prefix `ui.` is reserved for the Shared_UI. The prefix `engine.` stays reserved for the engine. An App that defines a key with either prefix gets a `key-collision` error from `mergeCatalogues` if the key already exists.
- **A9 (jsdom limits).** jsdom does not compute layout or real focus rings. The presence of a visible focus rule is checked on the CSS text, not in a browser. Default colours are checked by hand.

## Glossary

- **Shared_UI**: The React components, CSS, and UI keys added by this spec in `skeleton/src/ui/`.
- **Engine_Core**: All files in `skeleton/src/` except `react.ts` and the files under `skeleton/src/ui/`.
- **Hooks_File**: `skeleton/src/react.ts`, which holds `useLessonEngine` and `useTranslate`.
- **UI_Folder**: The folder `skeleton/src/ui/`, including its subfolders.
- **React_Entry**: The package export `skeleton/react`. After this spec it re-exports the hooks and the Shared_UI components.
- **Core_Entry**: The package export `skeleton` (file `skeleton/src/index.ts`).
- **App**: A separate package under `/apps` that consumes the Skeleton_Package.
- **Learner**: The person using an App.
- **Lesson_Engine**, **State_Snapshot**, **Phase**, **Phase_Content**, **Feedback**, **Catalogue**, **Review_Status**, **Language**, **Answer_State**, **Hint_Level**, **Budget**, **Budget_Remaining**, **Step**, **Problem_Config**, **Lesson_Config**, **Given_Value**, **Assumption**, **Correct_Answer**: As defined in the `skeleton-engine` spec.
- **Slot**: A place in a screen where the App puts its own visual. A Slot accepts either React children or a render function.
- **Slot_Context**: The object passed to a render-function Slot: the State_Snapshot, the Phase_Content keys, and the Phase_Content `data` value unchanged.
- **Button**: The Shared_UI button component.
- **Language_Toggle**: The Shared_UI control that switches the Language.
- **App_Root**: The Shared_UI wrapper element that carries the `lang` attribute.
- **Phase_Screen**: One of Predict_Screen, Observe_Screen, Explain_Screen, or Completed_Screen.
- **Practise_Panel**: The Shared_UI component that shows the current Step of the current Problem and its controls.
- **Answer_Input**: The text field in which the Learner types the number.
- **Unit_Dropdown**: The native select control in which the Learner chooses a unit (Assumption A2).
- **Submit_Button**: The Button that calls `submit`.
- **Feedback_Panel**: The Shared_UI region that shows hint text, the misconception name and reason, and the message for a rejected input or a unit mismatch.
- **Live_Region**: An element with `aria-live="polite"` that is present in the document at all times.
- **Budget_Display**: The Shared_UI element that shows Budget_Remaining and the Budget.
- **Revealed_Step_Display**: The Shared_UI element that shows a revealed Step's solution text and Correct_Answer. In the worked-steps list (Requirement 13 criterion 6) it also shows that Step's translated `promptKey` above the solution text.
- **Advance_Button**: The Button that calls `advance`.
- **Decimals_Function**: The required function prop `decimalsFor(id: string): number` of the Practise_Panel (Assumption A3).
- **Theme_Property**: A CSS custom property whose name starts with `--hh-`.
- **UI_Key**: An i18n key that starts with `ui.`.
- **UI_Key_List**: The exported constant array `UI_KEYS` in the UI_Folder that lists every UI_Key the Shared_UI uses.
- **Forbidden_Terms**: The case-insensitive regular expression in Assumption A7.
- **Source_Scan**: The Vitest file `tests/source-scan.test.ts`.

## Requirements

### Requirement 1: Source rule for React and DOM types

**User Story:** As a maintainer, I want React and DOM types allowed only in the UI files, so that the Engine_Core stays testable in plain Node and the engine rule is still checked.

#### Acceptance Criteria

1. THE Shared_UI source SHALL live in the UI_Folder, in `.ts` and `.tsx` files plus one CSS file `skeleton/src/ui/ui.css`.
2. THE Hooks_File and the files in the UI_Folder SHALL be the only files in the Skeleton_Package that import `react` or `react-dom`, whether by static import, dynamic import, or `require`.
3. THE Engine_Core SHALL contain no static import, dynamic import, or `require` of `react`, `react-dom`, the Hooks_File, or any file in the UI_Folder.
4. THE Engine_Core SHALL contain no reference to the globals `window`, `document`, `navigator`, `localStorage`, `sessionStorage`, `fetch`, `XMLHttpRequest`, `WebSocket`, or `EventSource`, as in engine Requirement 1 criteria 4 and 5.
5. THE files in the UI_Folder and the Hooks_File SHALL contain no reference to the globals `window`, `document`, `navigator`, `localStorage`, `sessionStorage`, `fetch`, `XMLHttpRequest`, `WebSocket`, or `EventSource`, so that the Shared_UI reads no browser state and makes no network call.
6. THE files in the UI_Folder SHALL contain no static import, dynamic import, or `require` of any module under `/apps`.
7. THE files in the UI_Folder SHALL use only these value imports from the Engine_Core: `displayNumber`. All other imports from the Engine_Core SHALL be `import type`.
8. THE Skeleton_Package SHALL check the Engine_Core with a TypeScript configuration whose `lib` has no `DOM` entry, so that any use of a DOM type in the Engine_Core is a type error.
9. THE Skeleton_Package SHALL check the UI_Folder with a separate TypeScript configuration at `skeleton/src/ui/tsconfig.json` that extends `skeleton/tsconfig.json`, adds `DOM` to `lib`, and sets `jsx` to `react-jsx`. The Engine_Core configuration SHALL exclude the UI_Folder.
10. WHEN the TypeScript compiler checks the Engine_Core configuration and the UI configuration with `strict` mode, THE Skeleton_Package SHALL produce 0 type errors in each.
11. THE Shared_UI SHALL add no dependency to any `package.json`.
12. THE root `typecheck` script SHALL also run `tsc --noEmit -p skeleton/src/ui`.
13. THE file `tests/tsconfig.json` SHALL add `DOM` to `lib`, so that the UI tests type-check.

### Requirement 2: Package exports and Source_Scan update

**User Story:** As a maintainer, I want the exports and the source-scan test to match the new rule, so that the old guarantee still holds for the engine.

#### Acceptance Criteria

1. THE `exports` field of `skeleton/package.json` SHALL map `"./react"` to `./src/ui/index.ts`, and SHALL map `"./ui.css"` to `./src/ui/ui.css`. The mapping of `"."` SHALL stay `./src/index.ts`.
2. THE file `skeleton/src/ui/index.ts` SHALL re-export `useLessonEngine`, `useTranslate`, `LessonEngineBinding` from the Hooks_File, and every Shared_UI component, component props type, and `UI_KEYS`.
3. THE Core_Entry SHALL export no Shared_UI item and no hook, so that importing `skeleton` does not load React.
4. THE Source_Scan SHALL scan every `.ts` and `.tsx` file under `skeleton/src/` recursively, including the UI_Folder.
5. THE Source_Scan SHALL report an import of `react` or `react-dom` as an offence in any file except the Hooks_File and files under `skeleton/src/ui/`.
6. THE Source_Scan SHALL report an import of the Hooks_File, or of any path under `ui/`, from any Engine_Core file (not only from `index.ts`) as an offence.
7. THE Source_Scan SHALL report each forbidden global of Requirement 1 criterion 4 as an offence in every file, including the UI_Folder and the Hooks_File.
8. THE Source_Scan SHALL report an import of a path under `/apps` as an offence in every file.
9. THE Source_Scan SHALL report, for files in the UI_Folder, any value import from the Engine_Core other than `displayNumber` (Requirement 1 criterion 7).
10. THE Source_Scan SHALL keep its in-memory tests for bad and clean sources, and SHALL add in-memory cases for: a React import in `skeleton/src/ui/a.tsx` (clean), a React import in `skeleton/src/b.ts` (offence), a `window` use in `skeleton/src/ui/a.tsx` (offence), and an Engine_Core file importing `./ui/index` (offence).
11. IF a file violates a rule of this requirement, THEN THE Source_Scan SHALL fail and SHALL report the file path and the offending import or name, in the form `<path>: <name>`.

### Requirement 3: Steering files to update

**User Story:** As a maintainer, I want the list of steering and design document changes written down, so that the project rules and the engine design match the code after this spec is built.

#### Acceptance Criteria

1. THE task list of this spec SHALL contain one task to update `.kiro/steering/tech.md`, one task to update `.kiro/steering/structure.md`, and one task to update `.kiro/specs/skeleton-engine/design.md` (criterion 5). The requirements phase SHALL NOT edit any steering file or `.kiro/specs/skeleton-engine/design.md`.
2. THE update to `tech.md` SHALL add a rule under "Stack" or a new section that states: the Engine_Core is free of React and DOM types; React and DOM types are allowed only in `skeleton/src/react.ts` and `skeleton/src/ui/`; the Shared_UI uses plain CSS with Theme_Properties and no UI framework; and the Skeleton_Package type-checks the Engine_Core without the DOM lib and the UI_Folder with it.
3. THE update to `structure.md` SHALL replace the one-line description of `/skeleton` with a layout that names `skeleton/src/` (Engine_Core), `skeleton/src/react.ts` (hooks), `skeleton/src/ui/` (Shared_UI, exported through `skeleton/react`, with `ui.css` exported as `skeleton/ui.css`), and `skeleton/i18n/` (shared strings including `ui.` keys), and SHALL state that the prefixes `engine.` and `ui.` are reserved for `/skeleton`.
4. THE `product.md` and `content.md` steering files SHALL need no change for this spec, because the UI keys follow the existing content rules (Requirement 5).
5. THE update to `.kiro/specs/skeleton-engine/design.md` SHALL change the `"./react"` export target to `./src/ui/index.ts`, SHALL replace the statement that `react.ts` is the only file that imports `react` with the rule of Requirement 1 criterion 2, and SHALL update the file table to list `skeleton/src/ui/` and `skeleton/src/ui/ui.css`.

### Requirement 4: Thin UI over the engine

**User Story:** As an app author, I want the UI to only show state and call commands, so that every rule stays in the engine and stays tested.

#### Acceptance Criteria

1. THE Shared_UI SHALL read lesson state only from the State_Snapshot returned by `useLessonEngine`, from `getPhaseContent`, and from config data passed as props (Assumption A1).
2. THE Shared_UI SHALL change lesson state only by calling `submit`, `advance`, `nextPhase`, or `setLanguage` on the binding returned by `useLessonEngine`.
3. THE Shared_UI SHALL pass the text of the Answer_Input to `submit` exactly as typed, with no trimming, no digit conversion, no parsing, and no validation, so that the Lesson_Engine receives the same string the Learner typed, including Bengali digits.
4. THE Shared_UI SHALL contain no computation of Hint_Level, Budget_Remaining, Answer_State, Phase, tolerance, or correctness. Every such value it shows or branches on SHALL be a State_Snapshot field.
5. THE Shared_UI SHALL contain no call to `parseFloat`, `parseInt`, `Number(`, `isNaN`, `isFinite`, `toFixed`, `toPrecision`, `toLocaleString`, `Intl.NumberFormat`, `Math.round`, `Math.floor`, or `Math.ceil`.
6. THE Shared_UI SHALL ignore the result value of `submit`, `advance`, and `nextPhase` for display, and SHALL show feedback only from the State_Snapshot `feedback` field and `answerState`.
7. THE Shared_UI SHALL write nothing to browser storage and SHALL make no network request.
8. WHEN a component is rendered in a Phase in which it has nothing to show (for example the Practise_Panel while the Phase is `predict`), THE component SHALL render nothing.

### Requirement 5: UI i18n keys

**User Story:** As a Bengali-speaking learner, I want every Shared_UI label in my language, so that nothing in the screen is English-only.

#### Acceptance Criteria

1. THE Shared_UI SHALL render every user-facing string through the translate function from `useTranslate`, and SHALL contain no hard-coded user-facing string in any component. Unit symbols come from the config and the Language names come from UI_Keys.
2. THE Shared_UI SHALL define every new string as a UI_Key in `skeleton/i18n/en.json` and `skeleton/i18n/bn.json`, and SHALL define no UI_Key outside `/skeleton/i18n`.
3. EVERY UI_Key SHALL start with `ui.`, and no UI_Key SHALL equal or start with `engine.`, so that `mergeCatalogues` reports no `key-collision` between UI_Keys and engine keys.
4. EVERY Bengali UI_Key entry SHALL be an object `{ text, review }` with `review` equal to `needs-review`.
5. THE text of every UI_Key entry SHALL use Western digits (0-9) only and SHALL be non-empty after trimming, in both Languages.
6. THE Shared_UI SHALL define at least these UI_Keys: `ui.language.group`, `ui.language.en`, `ui.language.bn`, `ui.phase.predict.title`, `ui.phase.observe.title`, `ui.phase.explain.title`, `ui.phase.practise.title`, `ui.phase.completed.title`, `ui.phase.completed.message`, `ui.phase.next`, `ui.phase.start-practise`, `ui.practise.assumptions`, `ui.practise.givens`, `ui.practise.step-label`, `ui.practise.step-of`, `ui.practise.answer-label`, `ui.practise.unit-label`, `ui.practise.unit-placeholder`, `ui.practise.submit`, `ui.practise.advance`, `ui.practise.step-correct`, `ui.practise.step-revealed`, `ui.practise.answer-is`, `ui.practise.worked-steps`, `ui.budget.label`, `ui.budget.of`, `ui.feedback.hint-label`, `ui.feedback.misconception-label`, `ui.feedback.message-label`, and `ui.feedback.hint-level-label`.
7. THE `UI_KEYS` constant SHALL list every UI_Key that appears as a string literal in the UI_Folder, and SHALL list no key that is absent from either Catalogue.
8. WHEN `checkParity` is run on the shared Catalogues, THE shared Catalogues SHALL pass with no `review-status-missing` and no `non-western-digit` error, and with identical key sets in both Languages.
9. THE translate function SHALL throw `MissingTranslationError` for a missing UI_Key, and THE Shared_UI SHALL NOT catch that error or fall back to the key or to another Language.

### Requirement 6: Button

**User Story:** As a learner who uses a keyboard, I want buttons that work with Enter and Space and show when they are disabled, so that I can use every control without a mouse.

#### Acceptance Criteria

1. THE Button SHALL render a native `<button>` element and SHALL accept the native button attributes, a `variant` prop with the value `primary` or `secondary`, and children.
2. WHERE the `variant` prop is absent, THE Button SHALL use `primary`. This is the only prop with a default.
3. THE Button SHALL set the `type` attribute to `button` unless the caller sets `type` to `submit`.
4. THE Button SHALL mark its variant with a CSS class (`hh-button--primary` or `hh-button--secondary`) and SHALL NOT use an inline style.
5. WHILE the `disabled` prop is true, THE Button SHALL set the native `disabled` attribute, SHALL NOT call `onClick`, and SHALL show a disabled style that differs from the enabled style in more than colour (the CSS SHALL change at least one of border style, text decoration, or opacity together with the colour change).
6. WHEN the Learner activates a focused, enabled Button with the Enter key or the Space key, THE Button SHALL call `onClick` once. This holds through the native element, so that the Shared_UI adds no key handler.
7. THE Button SHALL be reachable by the Tab key in document order when enabled, and SHALL be skipped when disabled.
8. WHILE a Button has keyboard focus, THE Shared_UI CSS SHALL show a focus ring (Requirement 14 criterion 6).

### Requirement 7: Language toggle and language attribute

**User Story:** As a learner, I want to switch between English and Bengali at any time, so that I can read in the language I understand best.

#### Acceptance Criteria

1. THE Language_Toggle SHALL render a group labelled with the UI_Key `ui.language.group`, containing exactly two Buttons: one for `en` and one for `bn`.
2. THE label of each toggle Button SHALL be the UI_Key `ui.language.en` or `ui.language.bn`. THE Button for `en` SHALL carry `lang="en"` and THE Button for `bn` SHALL carry `lang="bn"`, so that screen readers pronounce each name in its own Language.
3. WHEN the Learner activates the Button for a Language, THE Language_Toggle SHALL call `setLanguage` once with exactly `en` or `bn`.
4. THE Language_Toggle SHALL set `aria-pressed="true"` on the Button for `state.language` and `aria-pressed="false"` on the other Button.
5. THE Language_Toggle SHALL mark the active Language with text-visible or shape-visible styling in addition to colour (for example a check mark, a border, or bold text) (Requirement 14 criterion 3).
6. WHEN the Language changes, THE Language_Toggle SHALL show the new `aria-pressed` values and the translated labels in the same render, without a page reload, and SHALL leave all other State_Snapshot fields unchanged because the engine does (engine Requirement 15 criterion 3).
7. THE App_Root SHALL render one element that wraps its children and carries the attribute `lang` equal to `state.language` (`en` or `bn`), and SHALL update that attribute in the same render in which the Language changes.
8. THE App_Root SHALL set `lang` by rendering the attribute, not by reading or writing `document`.
9. THE App_Root SHALL carry the CSS class `hh-root`, on which the Theme_Properties are defined (Requirement 15).

### Requirement 8: Phase screens

**User Story:** As an app author, I want screens for predict, observe, explain, and completed that hold my own visual, so that each app shows its own content in a common frame.

#### Acceptance Criteria

1. THE Shared_UI SHALL provide Predict_Screen, Observe_Screen, Explain_Screen, and Completed_Screen. Each SHALL take an `engine` prop (the Lesson_Engine), a `catalogues` prop, and an optional Slot prop (`children`, which is either React nodes or a render function that takes the Slot_Context).
2. WHILE the Phase equals the screen's own Phase, THE Predict_Screen, Observe_Screen, and Explain_Screen SHALL render a heading with the UI_Key `ui.phase.<phase>.title`, then one paragraph for each key in the Phase_Content from `getPhaseContent`, in configured order, each paragraph showing the translated text of the key, then the Slot, then the next button.
3. WHILE the Phase does not equal the screen's own Phase, THE Phase_Screen SHALL render nothing.
4. WHEN a Slot is a render function, THE Phase_Screen SHALL call it with the Slot_Context, and the `data` value in the Slot_Context SHALL be the Phase_Content `data` value as returned by `getPhaseContent`, with no copy, no change, and no type conversion.
5. WHEN a Slot is React nodes, THE Phase_Screen SHALL render those nodes in the Slot position.
6. THE Phase_Screen SHALL render the Slot inside the screen's own region and SHALL NOT read, alter, or style the Slot's content.
7. THE next button of the Predict_Screen and Observe_Screen SHALL be a Button labelled with `ui.phase.next`. THE next button of the Explain_Screen SHALL be a Button labelled with `ui.phase.start-practise`. WHEN the Learner activates a next button, THE Phase_Screen SHALL call `nextPhase` once.
8. WHERE the App passes the prop `nextDisabled` as true, THE Phase_Screen SHALL set the next button to the disabled state of Requirement 6 criterion 5. THE prop `nextDisabled` SHALL default to false. THE Shared_UI SHALL NOT store, score, or check the Learner's prediction (engine Requirement 4 criterion 6).
9. WHILE the Phase is `completed`, THE Completed_Screen SHALL render a heading with `ui.phase.completed.title`, a paragraph with `ui.phase.completed.message`, and the Slot, and SHALL render no next button and no call to any command.
10. WHEN the `nextPhase` command returns an error result, THE Phase_Screen SHALL keep showing the screen for the Phase in the State_Snapshot.
11. THE Phase_Screen SHALL mark its heading as an `<h2>` and its region as a `<section>` labelled by that heading (`aria-labelledby`).
12. WHEN the Phase changes after the first render, THE Phase_Screen that becomes active SHALL move keyboard focus to its heading (the heading has `tabIndex={-1}`), so that keyboard and screen reader users start at the top of the new screen. THE Phase_Screen SHALL NOT move focus on its first mount.

### Requirement 9: Practise panel content

**User Story:** As a learner, I want to see the question, the given values, and the assumptions for the step I am on, so that I know what to calculate.

#### Acceptance Criteria

1. THE Practise_Panel SHALL take an `engine` prop, a `catalogues` prop, a `lesson` prop (the Lesson_Config; Assumption A1), and a `decimalsFor` prop (a function `decimalsFor(id: string): number` that the App must pass, whose return value is an integer from 0 to 20; Assumption A3).
2. WHILE the Phase is `practise`, THE Practise_Panel SHALL find the current Problem_Config by `state.problemId` and the current Step by `state.stepId` in the `lesson` prop.
3. IF the `state.problemId` or `state.stepId` is not found in the `lesson` prop, THEN THE Practise_Panel SHALL throw an Error that names the missing id, so that a mismatched config is a loud error and not a blank screen.
4. WHILE the Phase is `practise`, THE Practise_Panel SHALL render a section containing, in this order: the Budget_Display, the Problem's Assumptions (under `ui.practise.assumptions`, one list item per Assumption key), the Problem's Given_Values (under `ui.practise.givens`, one list item per Given_Value), the Step prompt (the translated text of `promptKey`), the answer form, the Feedback_Panel, and the step result and Advance_Button (Requirement 13).
5. THE Practise_Panel SHALL show each Given_Value as its translated label key, the value formatted by `displayNumber(value, decimalsFor(givenValueId))`, and its unit string exactly as written in the config (nothing when the unit is `null`).
6. THE Practise_Panel SHALL show the step position in this order: the translated `ui.practise.step-label`, `displayNumber(stepIndex + 1, 0)`, the translated `ui.practise.step-of`, and `displayNumber(stepStatus.length, 0)`, taken from `state.stepIndex` and `state.stepStatus`.
7. THE Practise_Panel SHALL NOT show the Step's Correct_Answer, its solution key text, or any number derived from the Correct_Answer while the `answerState` is `pending` or `wrong` (engine Requirement 8 criterion 7).
8. THE Practise_Panel SHALL render the Step prompt as a heading `<h3>` with `tabIndex={-1}`. WHEN the `stepId` changes, THE Practise_Panel SHALL move keyboard focus to that heading.
9. THE Practise_Panel SHALL show the worked Steps list only as described in Requirement 13 criterion 6.

### Requirement 10: Answer form

**User Story:** As a learner, I want to type a number, choose a unit, and send it with the keyboard or the mouse, so that I can answer each step.

#### Acceptance Criteria

1. THE Answer_Input SHALL be a native `<input type="text">` with `inputMode="decimal"`, `autoComplete="off"`, and `spellCheck={false}`, and SHALL NOT use `type="number"`, so that Bengali digits and the engine's number form (for example `1e3`) can be typed.
2. THE Answer_Input SHALL have a visible `<label>` linked by `htmlFor` and `id`, with the text of `ui.practise.answer-label`.
3. THE Unit_Dropdown SHALL be a native `<select>` with a visible `<label>` linked by `htmlFor` and `id`, with the text of `ui.practise.unit-label`.
4. THE Unit_Dropdown SHALL build its `<option>` values and texts only from the unit strings in the `lesson` prop (Assumption A2), as strings character for character equal to the config strings, so that Ω is U+03A9 exactly as in the config, and SHALL contain no unit string typed in Shared_UI source.
5. THE Unit_Dropdown SHALL list the distinct non-null unit strings of the current Problem's Correct_Answers and Given_Values, sorted by plain string comparison (the default `Array` sort on strings, with no locale and no comparator, so that config order does not show which unit is the answer), preceded by one empty option whose text is the translated `ui.practise.unit-placeholder` and whose value is the empty string.
6. WHEN the Learner submits with the empty option selected, THE Practise_Panel SHALL call `submit(text, null)`. WHEN the Learner submits with a unit option selected, THE Practise_Panel SHALL call `submit(text, unit)` with that option's string exactly.
7. THE Unit_Dropdown SHALL start on the empty option when a Step starts, and SHALL keep the Learner's choice after a Wrong_Try or a rejected input on the same Step.
8. THE Answer_Input and Unit_Dropdown SHALL be inside one `<form>`, so that pressing Enter in the Answer_Input calls `submit` once, in the same way as activating the Submit_Button.
9. THE Submit_Button SHALL be a Button of type `submit` with the variant `primary`, labelled with `ui.practise.submit`.
10. WHEN the form is submitted, THE Practise_Panel SHALL call the binding's `submit` once with the current text of the Answer_Input and the chosen unit, and SHALL prevent the browser's default form submission.
11. WHEN the form is submitted with an empty Answer_Input, THE Practise_Panel SHALL still call `submit`, so that the engine returns `empty-input` and the Feedback_Panel shows it (Requirement 11).
12. WHILE the `answerState` is `correct` or `revealed`, THE Practise_Panel SHALL set the Answer_Input, the Unit_Dropdown, and the Submit_Button to disabled.
13. WHEN the `stepId` changes, THE Practise_Panel SHALL clear the Answer_Input. THE Practise_Panel SHALL keep the typed text after a Wrong_Try or a rejected input on the same Step.
14. THE Answer_Input SHALL reference the Feedback_Panel's message element in `aria-describedby`.

### Requirement 11: Feedback panel

**User Story:** As a learner, I want the hint, the named mistake, and the input message in one place next to the answer box, so that I can see what to fix.

#### Acceptance Criteria

1. THE Feedback_Panel SHALL be rendered directly after the answer form in the Practise_Panel, and SHALL always contain one Live_Region (`aria-live="polite"`, `aria-atomic="true"`) in the document, also when `feedback` is `null`.
2. WHEN `state.feedback.messageKey` is not `null`, THE Feedback_Panel SHALL show the translated text of that key (one of `engine.message.empty-input`, `engine.message.not-a-number`, `engine.message.out-of-range`, `engine.message.unit-missing`, `engine.message.unit-mismatch`) in the Live_Region, next to the Answer_Input, preceded by the label `ui.feedback.message-label`.
3. WHEN `state.feedback.hintKey` is not `null`, THE Feedback_Panel SHALL show the translated text of that key in the Live_Region, preceded by the label `ui.feedback.hint-label`, and SHALL show the Hint_Level by `displayNumber(hintLevel, 0)` after the label `ui.feedback.hint-level-label`.
4. WHEN `state.feedback.misconception` is not `null`, THE Feedback_Panel SHALL show the translated text of its `nameKey` and, in a separate element, the translated text of its `reasonKey`, preceded by the label `ui.feedback.misconception-label`.
5. WHEN `state.feedback` is `null`, THE Feedback_Panel SHALL show no hint, no misconception, and no message, and the Live_Region SHALL be empty.
6. THE Feedback_Panel SHALL show the current hint from `hintKey`, and SHALL show the earlier hints above it, so that hint 2 shows hint 1 above it and hint 3 shows hints 1 and 2. THE Feedback_Panel SHALL derive the earlier hints from `hint1Key`, `hint2Key`, and `hint3Key` of the Step, and SHALL put them in elements with the classes `hh-feedback__earlier` and `hh-feedback__earlier-hint`. THE Feedback_Panel SHALL also keep the seen hints beside a revealed Step, and SHALL clear them on a correct answer and when the Learner advances to the next Step.
7. THE Feedback_Panel SHALL show each of its parts (message, hint, misconception name, misconception reason) as separate elements so that a test can find each by its text.
8. THE Feedback_Panel SHALL show a rejected input (`empty-input`, `not-a-number`, `out-of-range`, `unit-missing`) so that the budget shown in the Budget_Display and the Hint_Level shown stay equal to the values before the submit, because the engine leaves them unchanged (engine Assumption A3).
9. WHEN the Language changes while `feedback` holds keys, THE Feedback_Panel SHALL show the same parts translated into the new Language in the same render, with no new `submit` call.
10. THE Feedback_Panel SHALL show no number that is derived from the Correct_Answer.

### Requirement 12: Budget display

**User Story:** As a learner, I want to see how many wrong tries I have left, so that I know how much room I have.

#### Acceptance Criteria

1. WHILE the Phase is `practise`, THE Budget_Display SHALL show, in this order: the translated `ui.budget.label`, `displayNumber(budgetRemaining, 0)`, the translated `ui.budget.of`, and `displayNumber(budget, 0)`, taken from `state.budgetRemaining` and `state.budget` (Assumption A4).
2. WHEN the engine sets Budget_Remaining to a new value, THE Budget_Display SHALL show the new value in the same render. WHEN an `advance` command starts a new Step, THE Budget_Display SHALL show the same Budget_Remaining as before the command (engine Requirement 9 criterion 3).
3. WHEN a new Problem starts, THE Budget_Display SHALL show the new Problem's Budget as both numbers.
4. THE Budget_Display SHALL give the text of its whole content (not only its numbers) to assistive technology as one element, so that a screen reader reads the label, both numbers, and the separator together.
5. WHILE Budget_Remaining is 0, THE Budget_Display SHALL show the number 0 as text, with no change that depends on colour alone (Requirement 14 criterion 3).

### Requirement 13: Step result, reveal, and advance

**User Story:** As a learner, I want to see when I am right or when the step is shown to me, and to move on when I am ready.

#### Acceptance Criteria

1. WHILE the `answerState` is `correct`, THE Practise_Panel SHALL show the text of `ui.practise.step-correct`, with a check-mark icon that has `aria-hidden="true"`, in a Live_Region.
2. WHILE the `answerState` is `revealed`, THE Revealed_Step_Display SHALL show: the text of `ui.practise.step-revealed`; the translated solution key (`solutionKey`) of the current Step; the label `ui.practise.answer-is`; the Correct_Answer value formatted by `displayNumber(value, decimalsFor(stepId))`; and the unit string exactly as in the config, when the unit is not `null`.
3. WHILE the `answerState` is `revealed`, THE Revealed_Step_Display SHALL show the revealed content for the current Step whether the reveal reason is `ladder` or `budget`, and whether or not all three hints were shown, because the State_Snapshot does not carry the reason and the UI does not need it.
4. WHILE the `answerState` is `correct` or `revealed`, THE Practise_Panel SHALL show the Advance_Button, a Button of variant `primary` labelled with `ui.practise.advance` (Assumption A5).
5. WHILE the `answerState` is `pending` or `wrong`, THE Practise_Panel SHALL NOT show the Advance_Button.
6. WHEN the Problem has more than one Step and at least one entry of `state.stepStatus` is `revealed`, THE Practise_Panel SHALL show, under the heading `ui.practise.worked-steps`, one Revealed_Step_Display for each Step whose status is `revealed`, in Step order, so that the Steps revealed after a budget end are all shown worked out. The current Step SHALL be shown once and not repeated in this list. Changed in group 22: with no tries left (Budget_Remaining 0 and the current Step revealed), the panel shows one worked list of every revealed Step in Step order and no separate current-Step box (task 22.1). Each Revealed_Step_Display in this list SHALL show the translated `promptKey` of its own Step above that Step's solution text.
7. WHEN the Learner activates the Advance_Button, THE Practise_Panel SHALL call `advance` once.
8. WHEN the `advance` command returns an error result, THE Practise_Panel SHALL keep showing the State_Snapshot state and SHALL NOT show any message of its own.
9. THE Practise_Panel SHALL show the step result (correct or revealed) with text and an icon, so that the result is never shown by colour alone (Requirement 14 criterion 3).
10. WHEN the `answerState` becomes `correct` or `revealed`, THE Practise_Panel SHALL move keyboard focus to the Advance_Button, so that disabling the focused Answer_Input does not drop focus to the document body (Requirement 14 criterion 8).

### Requirement 14: Accessibility

**User Story:** As a learner with a screen reader, low vision, or only a keyboard, I want every message to be announced and every control to be reachable, so that I can use the app.

#### Acceptance Criteria

1. THE Feedback_Panel Live_Region and the step result of Requirement 13 criterion 1 SHALL be present in the document before their content appears, so that screen readers announce content that is added later.
2. EVERY form control (the Answer_Input and the Unit_Dropdown) SHALL have a visible label linked by `for` and `id`, and the group of the Language_Toggle SHALL have an accessible name (Requirement 7 criterion 1).
3. THE Shared_UI SHALL pair every colour signal with text or an icon: the active Language (Requirement 7 criterion 5), a disabled control (Requirement 6 criterion 5), a correct or revealed step (Requirement 13 criterion 9), and each part of the Feedback_Panel (each has a text label from Requirement 11).
4. EVERY icon in the Shared_UI SHALL have `aria-hidden="true"` and SHALL sit next to text that carries the same meaning.
5. THE Shared_UI SHALL use native elements (`button`, `input`, `select`, `label`, `form`, `section`, `h2`, `h3`, `ul`, `li`) for all controls and structure, and SHALL add no `tabIndex` greater than 0 and no key handler.
6. THE file `ui.css` SHALL define a `:focus-visible` rule that draws an outline with a width of at least 2px and an offset of at least 2px, for `button`, `input`, `select`, and the elements with `tabIndex={-1}` that receive programmatic focus. THE rule SHALL NOT be removed by `outline: none` or `outline: 0` anywhere in `ui.css` unless the same selector sets a visible `box-shadow` or `outline` replacement.
7. THE Shared_UI SHALL set the language of mixed-language text only through `lang` on the App_Root and on the Language_Toggle Buttons.
8. WHEN the Learner uses only the keyboard, THE Shared_UI SHALL allow this sequence with no mouse: type in the Answer_Input, press Tab to the Unit_Dropdown, choose a unit with the arrow keys, press Enter in the Answer_Input or press Tab to the Submit_Button and activate it, read the Feedback_Panel, and activate the Advance_Button.

### Requirement 15: Theming with CSS custom properties

**User Story:** As an app author, I want to set my own look with CSS custom properties, so that Physics and Trade checker look different without changing the shared code.

#### Acceptance Criteria

1. THE Shared_UI SHALL be styled by plain CSS in `skeleton/src/ui/ui.css`, loaded by an App through `import "skeleton/ui.css"`. THE Shared_UI SHALL use no CSS framework, no CSS-in-JS library, and no inline `style` attribute.
2. THE file `ui.css` SHALL define the Theme_Properties and their default values on the class `.hh-root`, and SHALL define at least these Theme_Properties: `--hh-color-background`, `--hh-color-surface`, `--hh-color-text`, `--hh-color-muted-text`, `--hh-color-primary`, `--hh-color-on-primary`, `--hh-color-secondary`, `--hh-color-on-secondary`, `--hh-color-border`, `--hh-color-focus-ring`, `--hh-font-family`, `--hh-font-size-base`, `--hh-space-unit`, `--hh-radius`, and `--hh-border-width`.
3. THE rules in `ui.css` outside `.hh-root` SHALL take every colour, font family, font size, spacing, radius, and border width from `var(--hh-...)`, and SHALL contain no literal colour value (hex, `rgb(`, `hsl(`, or a named colour except `transparent` and `currentColor`).
4. WHEN an App sets a Theme_Property on `.hh-root` or on an element inside it, THE Shared_UI SHALL use the App's value in place of the default, because every Shared_UI rule reads the Theme_Property.
5. THE Shared_UI class names SHALL start with `hh-`, so that they do not collide with App class names.
6. THE Shared_UI SHALL define no animation and no transition, so that no `prefers-reduced-motion` handling is needed.

### Requirement 16: Displayed numbers

**User Story:** As a learner, I want every number I see to be formatted by one trusted function, so that I can check each number.

#### Acceptance Criteria

1. THE Shared_UI SHALL format every number it displays with `displayNumber` from the Core_Entry, and with no other number formatting (Requirement 4 criterion 5).
2. THE Shared_UI SHALL show the numbers of the Budget_Display, the step count, and the Hint_Level with 0 decimals, and the numbers of Given_Values and the revealed Correct_Answer with the number of decimals returned by the `decimalsFor` prop of the Practise_Panel, called with the Given_Value id or the Step id.
3. THE Shared_UI SHALL show only Western digits (0-9), because `displayNumber` returns Western digits and the UI_Key texts contain none other (Requirement 5 criterion 5), also while the Language is `bn`.
4. THE Shared_UI SHALL NOT pass any number through `displayNumber` before it is sent to `submit`. The text of the Answer_Input goes to `submit` as typed (Requirement 4 criterion 3).

### Requirement 17: Neutral naming

**User Story:** As a maintainer, I want the shared code to carry no subject words, so that the Trade checker can reuse it without Physics terms.

#### Acceptance Criteria

1. THE Source_Scan SHALL scan the text of each `.ts` and `.tsx` file in the UI_Folder against the Forbidden_Terms (Assumption A7), with comments and strings included, and SHALL fail for any match.
2. THE Shared_UI SHALL define no UI_Key whose name matches the Forbidden_Terms.
3. THE English and Bengali texts of the UI_Keys SHALL contain no subject term from Physics or Trade checker content (for example circuit, battery, trade, stock). The UI_Key texts SHALL describe only the generic learning flow.
4. IF a UI_Folder source file text or a UI_Key matches the Forbidden_Terms, THEN THE test suite SHALL fail and SHALL report the file path, the line number, and the matched term (for a UI_Key, the key name and the matched term).

### Requirement 18: Verification

**User Story:** As a maintainer, I want tests for every rule and behaviour above, so that the shared UI is trustworthy before two apps use it.

#### Acceptance Criteria

1. THE UI tests SHALL use Vitest, jsdom, and `@testing-library/react` (`render`, `screen`, `fireEvent`, `cleanup`) only, SHALL add no dependency, and SHALL put `// @vitest-environment jsdom` as the first line of every test file that renders a component, as in `tests/react.test.tsx`. UI test files SHALL be placed under `/tests` and run from the root with `npm test`.
2. THE UI tests SHALL build their engines from the neutral fixtures in `tests/fixtures/arithmetic.ts` (or a neutral extension of it), and SHALL use no Physics or Trade checker content.
3. THE test suite SHALL include a test for each of these Button cases: render for each variant, disabled does not call `onClick`, and Enter and Space activate through the native element (checked by `type` and `disabled` attributes and by `fireEvent.click`).
4. THE test suite SHALL include tests for the Language_Toggle: one call to `setLanguage("bn")` and one call to `setLanguage("en")`, the `aria-pressed` values, the `lang` attribute of the App_Root changing in the same render, and the translated labels changing after the switch.
5. THE test suite SHALL include tests for each Phase_Screen: heading, paragraphs in configured order, Slot as nodes, Slot as a render function receiving `data` with deep equality and with the same object reference, the next button calling `nextPhase` once, `nextDisabled`, rendering nothing in another Phase, and the Completed_Screen having no button.
6. THE test suite SHALL include a test, with a hand-worked example in a comment, of the hint ladder through the UI for a fixture with Budget 3: wrong try 1 shows hint 1 and the Budget_Display `2 / 3`; wrong try 2 shows hint 2 and `1 / 3`; wrong try 3 shows the Revealed_Step_Display, every later Step worked out with its prompt shown above its solution text, `0 / 3`, and the Advance_Button.
7. THE test suite SHALL include a test, with a hand-worked example in a comment, for Budget 5 with three Steps (engine worked example, "Budget 5"): after 4 wrong tries on Step 1 the Step is revealed and `1 / 5` is shown; after `advance`, Step 2 shows `1 / 5` and no hint; one more wrong try shows `0 / 5` and Steps 2 and 3 revealed.
8. THE test suite SHALL include a test that, for a Wrong_Try matching a Misconception_Check, the Feedback_Panel shows the translated name and the translated reason in separate elements, and shows the hint for the new level.
9. THE test suite SHALL include one test for each of the five engine messages (`empty-input`, `not-a-number`, `out-of-range`, `unit-missing`, `unit-mismatch`), each shown next to the Answer_Input with the engine's translated text, and with the Budget_Display unchanged for the four rejections.
10. THE test suite SHALL include a test that types Bengali-digit text and a mixed-digit text into the Answer_Input and asserts that the spy on `submit` received the same string, with no change, and that the engine accepts the answer.
11. THE test suite SHALL include a test that the Unit_Dropdown options equal the empty option plus the distinct non-null unit strings of the fixture Problem in sorted order (default `Array` sort on strings), character for character, including a fixture unit written with U+03A9, with a fixture whose config order differs from the sorted order, so that the test fails if the options follow config order, and that choosing the empty option submits `null`.
12. THE test suite SHALL include a test that the Practise_Panel shows no solution text and no Correct_Answer number while the `answerState` is `pending` or `wrong`.
13. THE test suite SHALL include a test that every component re-renders with translated text after `setLanguage`, for the Feedback_Panel, the Budget_Display, and the Revealed_Step_Display, with no extra `submit` call.
14. THE test suite SHALL include accessibility tests for: the Live_Region present with `aria-live="polite"` before and after feedback, labels linked to the Answer_Input and the Unit_Dropdown, `aria-hidden="true"` on every icon, text present next to every icon, and no `tabIndex` above 0.
15. THE test suite SHALL include CSS text tests for `ui.css`: all required Theme_Properties are defined on `.hh-root`, and a `:focus-visible` rule exists.
16. THE test suite SHALL include tests that a Phase_Screen moves no focus on its first mount and moves focus to its heading on a later Phase change (Requirement 8 criterion 12).
17. THE test suite SHALL include a test that, after submitting a correct answer, and after a reveal, `document.activeElement` is the Advance_Button (Requirement 13 criterion 10).
18. THE test suite SHALL include the Source_Scan changes of Requirement 2 and the tests of Requirement 4 criterion 5 (banned calls), Requirement 5 criteria 6 to 8 (UI_Keys), and Requirement 17 (Forbidden_Terms), each run on the real files.
19. THE test suite SHALL include a test that merges the shared Catalogues with the engine-owned keys and with a neutral fixture Catalogue through `mergeCatalogues` with no `key-collision`, and that every UI_Key exists in both Languages.
20. THE test suite SHALL include a test that the Engine_Core test files still run under the `node` environment with 0 failures and no DOM, and that the Engine_Core source is still scanned as React-free and DOM-free (Requirement 2 criteria 4 to 7).
21. THE test suite SHALL include a test that the Core_Entry exports no Shared_UI item, so that importing `skeleton` does not load React.

## Out of Scope

These items belong to the app specs or are not part of the product. This spec adds none of them.

- The circuit SVG and the live circuit explore step (Physics app spec).
- The lights-out effect: bulbs dark, flickering, or lit while the answer is wrong or right (Physics app spec). The Shared_UI only supplies the `answerState` that such an effect reads.
- Tombstone warnings (Trade checker app spec).
- Live sliders (Trade checker app spec).
- The Monte Carlo losing-streak simulator (Trade checker app spec).
- Moving from lesson 1 to lesson 2, and any lesson picker or lesson list.
- Routing and page navigation.
- Any server, login, storage, or network call.
- Problem content, hint wording, misconception wording, and Bengali subject terms.
- Evaluating, storing, or scoring the Learner's prediction.
- A component that chooses a Phase_Screen from the Phase (the App does this with a plain `switch`).
- Animations, transitions, sounds, and any Halloween artwork. An App adds its own theme through Theme_Properties and its own CSS.
- Answer parsing, digit conversion, tolerance checks, ladder or budget logic. The engine owns all of these.
