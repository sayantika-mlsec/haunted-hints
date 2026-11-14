# Requirements Document

## Introduction

Haunted Hints is one shared learning engine that powers two separate apps (Physics and Trade checker). This spec covers only the engine and its supporting code in `/skeleton`.

The engine runs a lesson loop: Predict → Observe → Explain → Practise. Practise is a multi-step problem with an escalating hint ladder, one shared budget of wrong tries per problem, misconception checks, and numeric answer checking with tolerance and units. Apps supply all lessons and problems as typed config data. All user-facing text comes from i18n keys in English and Bengali. The learner can switch language live.

The engine is pure TypeScript with no DOM access, so Vitest can test it. React hooks are a thin, separate layer. The engine publishes typed events so an app can attach effects (for example, lights-out) without the engine knowing about those effects.

Everything runs in the browser. There is no login, server, database, or network call.

### Assumptions

These points were ambiguous in the request or the steering docs. Each is fixed here so the requirements stay testable. Change them here if they are wrong.

- **A1 (ladder and budget order).** On every Wrong_Try, the Budget is decremented first. If the Budget is then 0, the Step is revealed (reason `budget`). Otherwise, if the Hint_Level is below 3, the Hint_Level rises by 1. Otherwise (Hint_Level is already 3), the Step is revealed (reason `ladder`). When the ladder end and the budget end fall on the same Wrong_Try, the reason is `budget`.
- **A2 (misconception match).** A Misconception_Check match is an ordinary Wrong_Try. It decrements the Budget and moves the ladder exactly as in A1. It adds a `misconception-matched` event and a result field naming the misconception. The hint for the new level is still shown. A match never skips a hint level and never adds an extra hint level.
- **A3 (rejected input is not a try).** Input that cannot be read as an answer (empty, not a number, out of range, missing unit) is rejected. A rejected input costs no Budget and does not move the ladder.
- **A4 (unit mismatch is a wrong try).** A readable number with a unit that differs from the configured unit is a Wrong_Try, even if the number is right. No unit conversion is done (for example, mA to A is not converted).
- **A5 (tolerance form).** Tolerance is configured per Step as either absolute (`|given − expected| ≤ value`) or relative (`|given − expected| ≤ fraction × |expected|`). Both bounds are inclusive. Comparison uses full double precision with no rounding.
- **A6 (unit entry).** The App supplies the unit separately from the number text (for example, from a unit selector). The engine does not parse a unit out of the number text.
- **A7 (resolved steps wait for the learner).** After a Step is solved or revealed by the ladder, the engine waits for an explicit `advance` command before moving to the next Step. This gives the App time to show feedback. If the resolved Step is the last Step, the Problem ends at once, the Phase stays `practise`, and the next `advance` completes the Lesson.
- **A8 (phases are forward-only).** Phases move only forward, one at a time. Practise can be entered only from Explain. There is no skip and no back. Lesson state is not saved across page reloads (no browser storage).
- **A9 (budget is explicit).** Each Problem_Config must state its Budget. The engine exports the constants `DEMO_BUDGET = 5` and `REAL_BUDGET = 8` for apps to use. DEMO_BUDGET is 5 so that a demo shows hints 1, 2, and 3, and then a ladder reveal (try 4 leaves Budget_Remaining 1). A missing Budget is a config error, not a silent default.
- **A10 (tolerance and unit per Step).** Tolerance and unit are set per Step, not per Problem, because different Steps in one Problem have different magnitudes and units.
- **A11 (lesson with several problems).** A Lesson_Config holds an ordered list of one or more Problems for Practise. Each Problem has its own Budget. The Lesson completes when `advance` is received after the last Problem ends.
- **A12 (no interpolation).** Catalogue strings are static text. Placeholder interpolation is not part of this spec.
- **A13 (Bengali review marker).** Bengali Catalogue entries must carry an explicit Review_Status. English entries may be plain strings.
- **A14 (first matching check wins).** If more than one Misconception_Check matches a wrong answer, the first one in config order is used.
- **A15 (detailing choices).** These limits were chosen while making criteria testable and can be changed: number text is at most 64 characters after trimming; the display function accepts 0 to 20 decimal places and rounds half away from zero; whitespace trimming means space, tab, CR, LF; a Problem that ends keeps Phase `practise` until `advance`, for every Problem including the last.
- **A16 (feedback field).** The State_Snapshot carries a `feedback` field so that an App can show the latest hint, misconception, and message without reading Engine_Events. The field names and rules below are a choice and can be changed. `feedback` is `null` or an object with exactly three fields, each holding only i18n keys or `null`: `hintKey` (the key for the current Hint_Level, or `null` when Hint_Level is 0 or the Step is revealed), `misconception` (an object `{ nameKey, reasonKey }`, or `null`), and `messageKey` (the i18n key of the rejection reason or of `unit-mismatch`, or `null`). It describes the latest result of the current Step. A Rejected_Input sets `messageKey` and sets `misconception` to `null`, and keeps `hintKey` for the unchanged Hint_Level. A Wrong_Try sets `hintKey` for the new Hint_Level (`null` if the Step is revealed), sets `misconception` from the match (`null` if none), and sets `messageKey` for `unit-mismatch` (`null` otherwise). A correct answer sets `feedback` to `null`. `feedback` is `null` when a Step starts, so the `advance` command resets it to `null`. `feedback` is not added to any Engine_Event.

## Glossary

- **Skeleton_Package**: The npm workspace package in `/skeleton`. Apps import it by the package name `skeleton`.
- **Engine_Core**: The pure TypeScript modules in the Skeleton_Package that hold lesson, practise, answer-checking, event, and i18n logic. It excludes React_Bindings.
- **Lesson_Engine**: The Engine_Core object created from a Lesson_Config. It accepts commands and publishes events.
- **Config_Validator**: The Engine_Core component that checks a Lesson_Config and Catalogues and returns a list of errors.
- **Answer_Parser**: The Engine_Core component that turns the learner's number text into a number or a rejection.
- **Answer_Checker**: The Engine_Core component that compares a parsed answer with a Step's correct answer and Misconception_Checks.
- **I18n_Service**: The Engine_Core component that merges Catalogues and returns text for a key and language.
- **React_Bindings**: React hooks in the Skeleton_Package that wrap the Lesson_Engine and I18n_Service. They are not part of the Engine_Core.
- **App**: A separate package under `/apps` that consumes the Skeleton_Package and supplies content.
- **Learner**: The person using an App.
- **Lesson_Config**: Typed config data for one Lesson.
- **Lesson**: One run of the lesson loop for one Lesson_Config.
- **Phase**: One of `predict`, `observe`, `explain`, `practise`, or the terminal value `completed`.
- **Phase_Content**: App-supplied data for the predict, observe, or explain Phase: a list of i18n keys and an optional App data value that the engine passes through unchanged.
- **Problem_Config**: Typed config data for one Problem.
- **Problem**: A multi-step numeric question in the Practise phase.
- **Given_Value**: A named number with a unit, supplied by a Problem_Config.
- **Assumption**: An i18n key naming one assumption that a Problem states. The engine carries the list and has no subject knowledge of it.
- **Step**: One calculation inside a Problem, with one correct answer.
- **Correct_Answer**: A finite number and a unit (or no unit) that a Step expects.
- **Tolerance**: The allowed distance between the learner's number and the Correct_Answer, absolute or relative (Assumption A5).
- **Budget**: The number of Wrong_Tries a Problem allows across all its Steps.
- **Budget_Remaining**: The Budget minus the Wrong_Tries used so far in the Problem.
- **Wrong_Try**: An accepted answer that is judged incorrect. Rejected input is not a Wrong_Try.
- **Rejected_Input**: Input that cannot be read as an answer (Assumption A3).
- **Hint_Ladder**: The ordered sequence hint 1 (nudge), hint 2 (concept), hint 3 (almost the answer), then reveal.
- **Hint_Level**: A number from 0 to 3 for the current Step. 0 means no hint shown yet.
- **Reveal**: Showing a Step's Correct_Answer and its solution feedback, and marking the Step as resolved.
- **Misconception_Check**: A config entry that links one specific wrong number to a named misconception.
- **Answer_State**: The state of the current Step: `pending` (no accepted answer yet), `wrong` (last accepted answer was wrong), `correct`, or `revealed`.
- **Engine_Event**: A typed object that the Lesson_Engine publishes after a state change.
- **Listener**: A function that the App subscribes to receive Engine_Events.
- **State_Subscriber**: A function with no arguments that the App subscribes through `subscribeState` to be told that the State_Snapshot has changed. It does not receive Engine_Events.
- **State_Snapshot**: A plain-data copy of the Lesson_Engine's current state.
- **Feedback**: The `feedback` field of the State_Snapshot: `null`, or an object of i18n keys that describes the latest result of the current Step (Assumption A16).
- **Catalogue**: A map from i18n key to text for one language, with an optional Review_Status per key.
- **Review_Status**: `needs-review` or `reviewed`, attached to a Catalogue entry.
- **Language**: `en` (English) or `bn` (Bengali).

## Requirements

### Requirement 1: Package boundaries and runtime constraints

**User Story:** As a developer, I want the engine to be a pure, browser-only workspace package, so that both apps can share it and Vitest can test it without a browser.

#### Acceptance Criteria

1. THE Skeleton_Package SHALL be an npm workspace package in `/skeleton` with the package name `skeleton`, listed in the root workspaces, so that an App resolves `import ... from "skeleton"` without any relative path into `/skeleton`.
2. THE Skeleton_Package SHALL contain no static import, dynamic import, or `require` of any module under `/apps`, whether by relative path or by an App's package name.
3. THE Engine_Core SHALL contain no static import, dynamic import, or `require` of `react` or `react-dom`.
4. THE Engine_Core SHALL contain no reference to the globals `window`, `document`, `navigator`, `localStorage`, or `sessionStorage`.
5. THE Engine_Core SHALL contain no network call, meaning no use of `fetch`, `XMLHttpRequest`, `WebSocket`, or `EventSource`.
6. WHEN the Engine_Core test suite is run under Vitest with the environment set to `node`, THE Engine_Core SHALL pass every test with 0 failures and 0 skipped tests, and without any test requiring a DOM.
7. WHEN the TypeScript compiler checks the Skeleton_Package with `strict` mode enabled, THE Skeleton_Package SHALL produce 0 type errors.
8. THE Skeleton_Package SHALL require no login, server, database, or authentication, and SHALL make no network request and no browser-storage read or write at runtime.
9. THE Skeleton_Package SHALL contain no Lesson_Config, no Problem_Config, and no subject text (any Physics or Trade checker lesson, problem, hint, or user-facing string, or any App-specific data value), except test fixtures located under `/tests`.
10. IF any file in the Skeleton_Package violates criterion 2, 3, 4, or 5, THEN THE test suite run from the repository root SHALL fail and SHALL report each offending file path and the offending import or global name.

### Requirement 2: Typed lesson and problem config

**User Story:** As an app author, I want typed config shapes for lessons and problems, so that the compiler and the engine catch content mistakes early.

#### Acceptance Criteria

1. THE Skeleton_Package SHALL export, under the package name `skeleton`, the TypeScript types Lesson_Config, Phase_Content, Problem_Config, Step_Config, Given_Value, Tolerance, Correct_Answer, and Misconception_Check.
2. THE Lesson_Config type SHALL require a non-empty string `id`, Phase_Content for each of `predict`, `observe`, and `explain`, and an ordered list of one or more Problem_Configs (Assumption A11).
3. THE Phase_Content type SHALL require a list of one or more i18n keys and SHALL allow one optional App data value, and THE Lesson_Engine SHALL pass that value through unchanged, so that the value the App receives is deep-equal to the value the App supplied.
4. THE Problem_Config type SHALL require a non-empty string `id`, a non-empty string `problemType`, a list of zero or more Given_Values, a list of one or more Assumption keys, a numeric `budget`, and an ordered list of one or more Steps (Assumption A9).
5. THE Given_Value type SHALL require a non-empty string `id`, a label i18n key, a numeric `value`, and a `unit` that is either a non-empty unit symbol string or `null`.
6. THE Step_Config type SHALL require a non-empty string `id`, a prompt i18n key, a Correct_Answer, a Tolerance, three hint i18n keys (`hint1Key`, `hint2Key`, `hint3Key`), a list of zero or more Misconception_Checks, and a solution i18n key (Assumption A10).
7. THE Correct_Answer type SHALL require a numeric `value` and a `unit` that is either a non-empty unit symbol string or `null`.
8. THE Tolerance type SHALL be a union of `{ kind: "absolute", value: number }` and `{ kind: "relative", fraction: number }` (Assumption A5).
9. THE Misconception_Check type SHALL require a non-empty string `id`, a numeric `wrongAnswer`, a name i18n key, and a reason i18n key that explains why the answer is wrong (Assumption A14).
10. THE Skeleton_Package SHALL export the constants `DEMO_BUDGET` with value 5 and `REAL_BUDGET` with value 8.
11. IF an App supplies a Lesson_Config that omits a required property or gives a property a value of the wrong type, THEN THE Skeleton_Package types SHALL cause the TypeScript compiler in strict mode to report a type error at that property.
12. THE Config_Validator SHALL enforce, with the error codes of Requirement 3, every rule on a Lesson_Config that the types cannot express, and SHALL leave the supplied config unmodified.

### Requirement 3: Config validation

**User Story:** As an app author, I want invalid configs rejected with clear errors, so that broken content never reaches a learner.

#### Acceptance Criteria

1. WHEN a Lesson_Config and Catalogues are passed to the Config_Validator, THE Config_Validator SHALL return either success with no errors, or a non-empty list of errors, where each error has a stable error code (the same code for the same fault on every run) and a path that names each property and array index from the Lesson_Config root to the faulty field.
2. WHEN the Config_Validator finds more than one error, THE Config_Validator SHALL return all errors found in one pass instead of stopping at the first, in the order in which the faulty fields appear in the Lesson_Config, so that the same input always yields the same list in the same order.
3. IF a Step lacks any of `hint1Key`, `hint2Key`, or `hint3Key`, or any of them is not a non-empty string, THEN THE Config_Validator SHALL return one error with code `hint-missing` for each such key, with the path of that key.
4. IF the three hint keys of a Step are not pairwise distinct, or any hint key equals the Step's solution key, THEN THE Config_Validator SHALL return an error with code `hint-key-reused` for each hint key whose value repeats an earlier hint key of the same Step or equals the Step's solution key, with the path of that hint key.
5. IF a Problem_Config has a `budget` that is not an integer of at least 1 (including a fractional number, NaN, a non-number, or a value of 0 or below), or has no `budget`, THEN THE Config_Validator SHALL return an error with code `budget-invalid` and the path of the `budget` field, or of the Problem_Config when `budget` is absent (Assumption A9).
6. IF a Problem_Config has no Steps (the Step list is absent or empty), THEN THE Config_Validator SHALL return an error with code `steps-missing` and the path of the Problem_Config.
7. IF a Problem_Config has an Assumption list that is absent or empty, THEN THE Config_Validator SHALL return an error with code `assumptions-missing` and the path of the Problem_Config.
8. IF a Lesson_Config has no Problem_Configs (the list is absent or empty), THEN THE Config_Validator SHALL return an error with code `problems-missing` and the path of the Lesson_Config.
9. IF a Phase_Content has an absent or empty list of i18n keys, THEN THE Config_Validator SHALL return an error with code `phase-content-empty` and the path of that Phase_Content.
10. IF a Correct_Answer value, Given_Value value, or Misconception_Check `wrongAnswer` is not a finite number (including NaN, positive or negative infinity, or a non-number), THEN THE Config_Validator SHALL return an error with code `value-not-finite` and the path of that field.
11. IF a Correct_Answer unit or a Given_Value unit is a string that is empty after trimming leading and trailing whitespace (space, tab, carriage return, line feed; Assumption A15), THEN THE Config_Validator SHALL return an error with code `unit-empty` and the path of that unit. A `null` unit is valid and is not an error.
12. IF a Tolerance value or fraction is negative, NaN, infinite, or not a number, THEN THE Config_Validator SHALL return an error with code `tolerance-invalid` and the path of that field. A Tolerance of exactly 0 is valid.
13. IF a Step has a relative Tolerance and a Correct_Answer value of 0, THEN THE Config_Validator SHALL return an error with code `tolerance-invalid` and the path of the Step's Tolerance.
14. IF a Misconception_Check `wrongAnswer` lies within the Step's Tolerance of the Correct_Answer, using the inclusive bounds and full double precision comparison of Assumption A5, THEN THE Config_Validator SHALL return an error with code `misconception-overlaps-correct` and the path of that `wrongAnswer`.
15. IF two Steps in one Problem, two Problems in one Lesson, or two Misconception_Checks in one Step share an `id`, THEN THE Config_Validator SHALL return an error with code `id-duplicate` for each second and later occurrence, with the path of its `id`. The same `id` under different parents (for example, in Steps of two different Problems) is not an error.
16. IF any i18n key referenced by the Lesson_Config, or any of the five engine-owned keys of Requirement 16 criterion 1, has no entry, or only empty or whitespace-only text, in the merged Catalogues for a Language (`en` or `bn`), THEN THE Config_Validator SHALL return one error with code `key-missing` for each missing key and Language pair, naming the key and the Language and giving the path of the field that references the key (for an engine-owned key, the path is the key itself).
17. WHEN a Lesson_Config fails validation, THE Lesson_Engine factory SHALL return the validation errors from the Config_Validator unchanged and SHALL NOT create a Lesson_Engine.
18. WHEN a Lesson_Config passes validation, THE Lesson_Engine factory SHALL create a Lesson_Engine from it and SHALL return no validation errors.

### Requirement 4: Lesson phase state machine

**User Story:** As a learner, I want each lesson to follow Predict, Observe, Explain, Practise in order, so that I think before I see and practise after I understand.

#### Acceptance Criteria

1. WHEN a Lesson_Engine is created, THE Lesson_Engine SHALL set the Phase to `predict`.
2. WHEN the `nextPhase` command is received in Phase `predict`, `observe`, or `explain`, THE Lesson_Engine SHALL move to `observe`, `explain`, or `practise` respectively and publish exactly one `phase-changed` event that carries the previous Phase and the new Phase (Assumption A8).
3. IF the `nextPhase` command is received in Phase `practise` or `completed`, THEN THE Lesson_Engine SHALL return an explicit error result that identifies the rejected command and the current Phase, leave the state unchanged (Phase, Phase_Content, and all Problem state), and publish no Engine_Event.
4. IF an answer command is received in any Phase except `practise`, THEN THE Lesson_Engine SHALL return an explicit error result that identifies the rejected command and the current Phase, leave the state unchanged (including Budget_Remaining, Hint_Level, and Answer_State), and publish no Engine_Event.
5. WHEN the `advance` command is received after the last Problem of the Lesson has ended, THE Lesson_Engine SHALL move the Phase from `practise` to `completed` and publish exactly one `phase-changed` event that carries `practise` as the previous Phase and `completed` as the new Phase, and the State_Snapshot taken after that command SHALL follow Requirement 12 criterion 5. WHEN the last Problem of the Lesson ends, THE Lesson_Engine SHALL keep the Phase at `practise`, publish no `phase-changed` event, and keep the final state in the State_Snapshot (Problem `id`, Step `id`, Step index, Hint_Level, Budget_Remaining, `budget`, Answer_State, `feedback`, and the resolution status list, each with its value at the end of the Problem).
6. THE Lesson_Engine SHALL treat Phase_Content as opaque. THE Lesson_Engine SHALL NOT evaluate, score, or store the learner's prediction, and no field of the State_Snapshot SHALL depend on the learner's prediction.
7. WHILE the Phase is `predict`, `observe`, or `explain`, THE Lesson_Engine SHALL expose that Phase's Phase_Content, through the State_Snapshot or a getter, with the list of i18n keys in configured order and the App data value deeply equal to the value supplied in the Lesson_Config.

### Requirement 5: Practise flow across steps and problems

**User Story:** As a learner, I want to work through a problem one step at a time, so that each step has one clear thing to calculate.

#### Acceptance Criteria

1. WHEN the Phase becomes `practise`, THE Lesson_Engine SHALL start the first Problem in the Lesson_Config's ordered list (Assumption A11) at its first Step with Hint_Level 0, Budget_Remaining equal to the Problem's Budget, and Answer_State `pending`.
2. WHEN an accepted answer to a non-final Step is within the Tolerance of the Correct_Answer number and has a unit equal to the Correct_Answer unit (Assumptions A4, A5), THE Lesson_Engine SHALL set the Answer_State to `correct`, publish an `answer-correct` event, leave Budget_Remaining unchanged, and wait for the `advance` command (Assumption A7).
3. WHEN the `advance` command is received while the current Step is `correct` or `revealed` and is not the last Step, THE Lesson_Engine SHALL move to the next Step, set Hint_Level to 0, set Answer_State to `pending`, leave Budget_Remaining unchanged, and publish a `step-advanced` event.
4. IF the `advance` command is received while the current Step is `pending` or `wrong`, or while the Phase is not `practise` (including `completed`), THEN THE Lesson_Engine SHALL return an error result that names the command as not allowed in the current state, publish no event, and leave the Phase, current Step, Hint_Level, Answer_State, and Budget_Remaining unchanged. The `advance` command received after the last Problem has ended is not an error; that case is the behaviour of Requirement 4 criterion 5.
5. WHEN the last Step of a Problem is solved, or is revealed with reason `ladder` (Assumption A1), THE Lesson_Engine SHALL end the Problem with end reason `completed`, and publish a `problem-ended` event after the event that reports the Step's resolution (`answer-correct` for a solved Step).
6. WHEN the `advance` command is received after a Problem has ended and a later Problem exists in the Lesson_Config, THE Lesson_Engine SHALL start that Problem at its first Step with a fresh Budget_Remaining equal to that Problem's Budget, Hint_Level 0, and Answer_State `pending`, and SHALL publish a `step-advanced` event that carries the previous Step `id` (from the ended Problem) and the new Step `id`, with common fields that describe the new Problem.
7. THE `problem-ended` event SHALL carry the end reason (`completed` or `budget-exhausted`), the number of Steps solved (Answer_State `correct`), the number of Steps revealed (Answer_State `revealed`, including Steps revealed because the Budget ran out), and the number of Wrong_Tries used (the Budget minus Budget_Remaining), each as a whole number from 0 up to the Problem's Step count (Budget for Wrong_Tries), where Steps solved plus Steps revealed equals the Problem's Step count.
8. WHILE a Problem has ended, THE Lesson_Engine SHALL return an error result for any answer command, publish no event, and leave Budget_Remaining and the state of every Step unchanged.
9. WHEN a Wrong_Try reduces Budget_Remaining to 0 (Assumption A1), THE Lesson_Engine SHALL reveal the current Step, set every later Step of the Problem to `revealed`, end the Problem with end reason `budget-exhausted`, and publish a `problem-ended` event, whether or not the current Step is the last Step.
10. IF an answer command is received while the current Step's Answer_State is `correct` or `revealed` and the Problem has not ended, THEN THE Lesson_Engine SHALL return an error result, publish no event, and leave Budget_Remaining, Hint_Level, and Answer_State unchanged (Assumption A7).

### Requirement 6: Answer input parsing and digit conversion

**User Story:** As a learner, I want my typed number read correctly, so that a typing slip is explained instead of marked wrong.

#### Acceptance Criteria

1. THE Answer_Parser SHALL accept number text only when, after trimming leading and trailing whitespace (space, tab, carriage return, line feed), the remaining text is 1 to 64 characters long and matches this form: an optional sign (`+` or `-`), then a mantissa with at least one digit from `0` to `9` (written as digits, digits with `.` and further digits, digits followed by `.`, or `.` followed by digits), then an optional exponent made of `e` or `E`, an optional sign, and one or more digits.
2. WHEN the number text contains Bengali digits (U+09E6 to U+09EF), THE Answer_Parser SHALL convert each to the matching Western digit (U+09E6 to 0, U+09E7 to 1, U+09E8 to 2, U+09E9 to 3, U+09EA to 4, U+09EB to 5, U+09EC to 6, U+09ED to 7, U+09EE to 8, U+09EF to 9) before trimming and before the form check of criterion 1, so that text with Bengali digits, Western digits, or a mix of both is read as one number. Criterion 1 then applies to the converted text.
3. WHEN the number text is empty after trimming (including text made only of whitespace), THE Answer_Parser SHALL return a rejection with reason `empty-input`.
4. IF the number text contains any character outside the accepted form in criterion 1 (including `,` as a decimal mark, a space between characters, a lone `.`, an exponent with no digits, `NaN`, or `Infinity`), or is longer than 64 characters after trimming, THEN THE Answer_Parser SHALL return a rejection with reason `not-a-number`.
5. IF the number text matches the accepted form but the parsed number is not finite (for example `1e999`), THEN THE Answer_Parser SHALL return a rejection with reason `out-of-range`.
6. WHEN number text is accepted, THE Answer_Parser SHALL return the parsed number as the double-precision value nearest to the written decimal, with no rounding step added by the engine.
7. THE Answer_Checker SHALL use the unrounded parsed number and the unrounded Correct_Answer in every comparison, including the Tolerance comparison in Assumption A5, and SHALL NOT use any display-rounded value.
8. WHEN the display function is called with a finite number and a count of decimal places that is an integer from 0 to 20, THE Skeleton_Package SHALL return Western-digit text of the number rounded half away from zero to exactly that count of decimal places, and the display function SHALL NOT be used by the Answer_Checker.
9. WHEN the Answer_Parser returns a rejection, THE Lesson_Engine SHALL report the rejection reason to the App and SHALL leave Budget_Remaining, Hint_Level, and Answer_State unchanged (Assumption A3).

### Requirement 7: Numeric answer and unit checking

**User Story:** As an app author, I want numeric answers checked against a configured tolerance and unit, so that correct answers are accepted and the check is traceable.

#### Acceptance Criteria

1. WHEN the Answer_Checker checks an accepted number for a Step whose Tolerance is absolute, THE Answer_Checker SHALL judge the value correct if and only if |given − expected| ≤ the Tolerance value, with both bounds inclusive and no rounding before the comparison (Assumption A5).
2. WHEN the Answer_Checker checks an accepted number for a Step whose Tolerance is relative, THE Answer_Checker SHALL judge the value correct if and only if |given − expected| ≤ fraction × |expected|, with both bounds inclusive and no rounding before the comparison, so that an expected value of 0 accepts only a given value of 0 (Assumption A5).
3. THE Lesson_Engine submit command SHALL take the number text and a unit that is either a unit symbol string or `null` (Assumption A6).
4. WHEN the Answer_Parser has accepted the number text, the Step's configured unit is a symbol, and the submitted unit is `null` or is empty after whitespace trimming, THE Answer_Checker SHALL return a rejection with reason `unit-missing`. THE Lesson_Engine SHALL leave Budget_Remaining, Hint_Level, and Answer_State unchanged and SHALL NOT count the submission as a Wrong_Try (Assumption A3).
5. WHEN the Step's configured unit is a symbol and the submitted unit is non-empty and differs from it under exact, case-sensitive string comparison after removal of leading and trailing whitespace from both, THE Answer_Checker SHALL judge the answer a Wrong_Try with reason `unit-mismatch`, whether or not the value is within the Tolerance, and SHALL NOT convert units (Assumption A4).
6. WHEN the Step's configured unit is `null` and the submitted unit is a string that is non-empty after whitespace trimming, THE Answer_Checker SHALL judge the answer a Wrong_Try with reason `unit-mismatch`, whether or not the value is within the Tolerance (Assumption A4).
7. THE Answer_Checker SHALL compare unit symbols by exact, case-sensitive string equality after trimming leading and trailing whitespace from both strings, with no Unicode normalisation, so that `V` and `v` differ, and so that the Ohm sign (U+2126) and the Greek capital omega (U+03A9) are different strings.
8. WHEN the unit matches and the value is outside the Tolerance, THE Answer_Checker SHALL judge the answer a Wrong_Try with reason `incorrect-value`.
9. THE Answer_Checker SHALL return unit symbols exactly as written in the config text and SHALL NOT translate them, so that V, A, Ω, and W are character-for-character identical in English and Bengali.
10. WHEN the unit matches and the value is within the Tolerance, THE Answer_Checker SHALL judge the answer correct. The unit matches if the configured unit is a symbol and the submitted unit equals it under criterion 5's comparison, or if the configured unit is `null` and the submitted unit is `null` or empty after whitespace trimming.

### Requirement 8: Hint ladder

**User Story:** As a learner, I want hints that get more helpful with each wrong try, so that I can reach the answer myself.

#### Acceptance Criteria

1. WHEN a Step becomes the current Step, THE Lesson_Engine SHALL set the Hint_Level to 0, set the Answer_State to `pending`, and leave Budget_Remaining unchanged.
2. WHEN a Wrong_Try occurs, Budget_Remaining is still above 0 after the decrement, and Hint_Level is below 3, THE Lesson_Engine SHALL raise the Hint_Level by exactly 1, set the Answer_State to `wrong`, and publish exactly one `hint-shown` event carrying the new Hint_Level and the hint i18n key for that level (Assumptions A1, A2).
3. THE Lesson_Engine SHALL map Hint_Level 1 to `hint1Key` (nudge), Hint_Level 2 to `hint2Key` (concept), and Hint_Level 3 to `hint3Key` (almost the answer).
4. WHEN a Wrong_Try occurs, Budget_Remaining is still above 0 after the decrement, and Hint_Level is already 3, THE Lesson_Engine SHALL reveal the current Step with reason `ladder` and SHALL NOT raise the Hint_Level above 3 (Assumption A1).
5. WHEN a Step is revealed, THE Lesson_Engine SHALL set the Answer_State to `revealed` and publish exactly one `step-revealed` event carrying the reveal reason (`ladder` or `budget`), the solution i18n key, and the Correct_Answer value and unit (or no unit, if the Step has none).
6. WHILE the Answer_State of a Step is `correct` or `revealed`, THE Lesson_Engine SHALL NOT publish a `hint-shown` event for that Step.
7. WHILE the Answer_State of a Step is `pending` or `wrong`, THE Lesson_Engine SHALL NOT include the Correct_Answer value in any hint-related event or State_Snapshot field for that Step.
8. THE Lesson_Engine SHALL expose, per Step, only i18n keys for hints (`hint1Key`, `hint2Key`, `hint3Key`), and SHALL NOT expose hint text or any number derived from the Correct_Answer in those fields.
9. WHEN a Wrong_Try leads to a Reveal (reason `ladder` or `budget`), THE Lesson_Engine SHALL NOT publish a `hint-shown` event for that Wrong_Try (Assumption A1).

### Requirement 9: Shared wrong-try budget

**User Story:** As a learner, I want one fixed number of wrong tries per problem, so that I know how much room I have, and so that the problem ends clearly when I run out.

#### Acceptance Criteria

1. WHEN a Problem starts, THE Lesson_Engine SHALL set Budget_Remaining equal to the Problem's Budget before the first answer is accepted.
2. WHEN a Wrong_Try occurs, THE Lesson_Engine SHALL set Budget_Remaining to its previous value minus exactly 1 before choosing a hint or a Reveal.
3. WHEN a Step is solved, revealed, or advanced, THE Lesson_Engine SHALL leave Budget_Remaining unchanged, and SHALL NOT reset it to the Problem's Budget when a new Step starts.
4. WHEN a Wrong_Try makes Budget_Remaining equal 0, THE Lesson_Engine SHALL, within the processing of that same answer, reveal the current Step with reason `budget`, set its Answer_State to `revealed`, publish a `step-revealed` event for it, and leave Hint_Level unchanged, even if Hint_Level is below 3 (Assumption A1).
5. WHEN the current Step is revealed with reason `budget`, THE Lesson_Engine SHALL, within the same processing and without waiting for an `advance` command (Assumption A7), reveal every later Step of the Problem in Step order with reason `budget`, publish one `step-revealed` event for each, and then publish one `budget-exhausted` event after the last `step-revealed` event.
6. WHEN every Step of the Problem has been revealed because of budget exhaustion, THE Lesson_Engine SHALL end the Problem with end reason `budget-exhausted` and publish one `problem-ended` event after the `budget-exhausted` event.
7. IF a Wrong_Try is made while Hint_Level is 3 and that Wrong_Try makes Budget_Remaining equal 0, THEN THE Lesson_Engine SHALL reveal the Step with reason `budget` (not `ladder`) and treat the event as a Budget exhaustion (Assumption A1).
8. WHEN a Problem has a Budget of 3 and the learner gives three Wrong_Tries on its first Step, THE Lesson_Engine SHALL show hint 1 after the first (Budget_Remaining 2), show hint 2 after the second (Budget_Remaining 1), and after the third (Budget_Remaining 0) reveal that Step and every later Step with reason `budget`.
9. WHEN a Wrong_Try is the fourth Wrong_Try on one Step and Budget_Remaining is above 0 after that Wrong_Try, THE Lesson_Engine SHALL reveal that Step with reason `ladder`. For a Problem with a Budget of 8, the fourth Wrong_Try on its first Step leaves Budget_Remaining equal 4, and the Problem stays active.
10. THE Lesson_Engine SHALL NOT reduce Budget_Remaining on a correct answer, a Rejected_Input, an `advance` command, or a language change.
11. THE Lesson_Engine SHALL include Budget_Remaining, as an integer from 0 up to the Problem's Budget, in every State_Snapshot taken during the Problem.
12. IF an answer is submitted after the Problem has ended, THEN THE Lesson_Engine SHALL reject the command with a result indicating that the Problem has ended, leave Budget_Remaining and all other state unchanged, and publish no event.

### Requirement 10: Misconception checks

**User Story:** As a learner, I want a wrong answer that comes from a known mistake to be named and explained, so that I learn why it is wrong.

#### Acceptance Criteria

1. WHEN an accepted answer is not within the Tolerance of the Correct_Answer and the unit matches the Step's configured unit, THE Answer_Checker SHALL test the answer against the Step's Misconception_Checks in config order and SHALL stop at the first Misconception_Check that matches (Assumption A14).
2. WHEN the Answer_Checker tests a Misconception_Check, THE Answer_Checker SHALL report the check as matched if and only if the parsed number lies within the Step's Tolerance around the check's `wrongAnswer`, using the same form and inclusive bounds as for the Correct_Answer (absolute: `|given − wrongAnswer| ≤ value`; relative: `|given − wrongAnswer| ≤ fraction × |wrongAnswer|`) (Assumption A5).
3. WHEN a Misconception_Check matches, THE Lesson_Engine SHALL publish exactly one `misconception-matched` event for that Wrong_Try, carrying the check `id`, the name i18n key, and the reason i18n key (Assumption A14).
4. WHEN a Misconception_Check matches, THE Lesson_Engine SHALL treat the answer as a Wrong_Try, decrement Budget_Remaining by 1, and move the Hint_Ladder exactly as in Requirement 8 and Requirement 9 (Assumption A2).
5. WHEN a Misconception_Check matches on a Wrong_Try that causes a Reveal, THE Lesson_Engine SHALL include the matched check `id`, name i18n key, and reason i18n key in the result of that answer submission, and SHALL publish the `misconception-matched` event before the first `step-revealed` event.
6. WHEN no Misconception_Check matches a Wrong_Try, or the Step has no Misconception_Checks, THE Lesson_Engine SHALL process the Wrong_Try with no misconception fields in the result and SHALL NOT publish a `misconception-matched` event.
7. WHEN the Lesson_Engine processes a Wrong_Try, THE Lesson_Engine SHALL publish its events in this order: `answer-wrong` first, then `misconception-matched` only if a Misconception_Check matched, then either one `hint-shown` event or one or more `step-revealed` events (Requirement 9 criteria 4 and 5).
8. IF a Wrong_Try has reason `unit-mismatch`, THEN THE Answer_Checker SHALL skip the Misconception_Checks, and THE Lesson_Engine SHALL process the Wrong_Try as in criterion 6 (Assumption A4).
9. THE Skeleton_Package SHALL export a test helper that takes a Problem_Config and, for each Misconception_Check of each Step, submits its `wrongAnswer` with the Step's configured unit to a fresh Lesson_Engine whose current Step is that Step, and fails if no misconception is matched or the matched misconception `id` differs from the check's `id`. The failure SHALL report the Step, the expected check `id`, and the matched `id` (or that none matched).
10. THE Skeleton_Package SHALL export a Catalogue check that fails when the name key or reason key of any Misconception_Check is missing from the Catalogue of either Language, or has text that is empty or contains only whitespace. The failure SHALL report the key and the Language.

### Requirement 11: Engine events

**User Story:** As an app author, I want typed events with enough detail, so that I can drive effects such as lights-out without the engine knowing about bulbs.

#### Acceptance Criteria

1. THE Lesson_Engine SHALL publish these Engine_Event types: `answer-correct`, `answer-wrong`, `hint-shown`, `misconception-matched`, `step-revealed`, `step-advanced`, `budget-exhausted`, `problem-ended`, `phase-changed`, and `language-changed`.
2. THE Lesson_Engine SHALL define Engine_Event as a TypeScript discriminated union keyed by a `type` field, where the `type` value of each member is exactly one of the names listed in criterion 1.
3. THE Lesson_Engine SHALL include in every Engine_Event the `lessonId`, the current Phase, the `problemId`, the `stepId`, the zero-based `stepIndex`, the Hint_Level, Budget_Remaining, the Budget, and the Answer_State. Outside the Practise Phase (including the `completed` Phase), THE Lesson_Engine SHALL set `problemId`, `stepId`, `stepIndex`, Hint_Level, Budget_Remaining, Budget, and Answer_State to `null`.
4. THE Lesson_Engine SHALL set the common fields of each Engine_Event to the state after the command that caused the event has been fully applied, so that all Engine_Events caused by one command carry the same common field values.
5. THE `answer-wrong` event SHALL carry exactly one reason, either `incorrect-value` or `unit-mismatch` (Assumption A4). THE `step-revealed` event SHALL carry exactly one reason, either `budget` or `ladder` (Assumption A1).
6. THE `phase-changed` event and the `language-changed` event SHALL each carry the previous value and the new value, and the two values SHALL differ.
7. THE `step-advanced` event SHALL carry the previous Step `id` and the new Step `id`. WHEN the `advance` command starts the next Problem (Requirement 5 criterion 6), the previous Step `id` is the last Step `id` of the ended Problem.
8. THE Lesson_Engine SHALL provide a `subscribe` function that takes a Listener and returns an unsubscribe function.
9. WHEN an Engine_Event occurs, THE Lesson_Engine SHALL call every subscribed Listener synchronously, in subscription order, after the state is updated.
10. IF a Listener throws, THEN THE Lesson_Engine SHALL log the error with `console.error`, skip that Listener for that event only, continue to call the remaining Listeners, keep the committed state, and SHALL NOT throw from the command because of a Listener error.
11. THE Lesson_Engine SHALL provide a `subscribeState` function that takes a State_Subscriber (a function with no arguments) and returns an unsubscribe function. WHEN a command commits a new State_Snapshot, THE Lesson_Engine SHALL call every State_Subscriber once, synchronously, in subscription order, after the state is updated and after all Engine_Events of that command have been delivered to Listeners. This covers commands that publish events and commands that give Rejected_Input. It does not cover commands that return an error result or leave the state unchanged. The `subscribe` function (criterion 8) and its Engine_Events are unchanged. IF a State_Subscriber throws, THEN THE Lesson_Engine SHALL handle it by the rule of criterion 10: log the error with `console.error`, skip that State_Subscriber for that notification only, continue to call the remaining State_Subscribers, and not throw from the command.
12. WHILE the Answer_State is `wrong`, THE Lesson_Engine SHALL report Answer_State `wrong` in every Engine_Event and every State_Snapshot, and WHILE the Answer_State is `correct`, THE Lesson_Engine SHALL report Answer_State `correct` in every Engine_Event and every State_Snapshot until an `advance` command sets the Answer_State of the new Step to `pending`, so that an App can switch an effect on and off without engine knowledge of the effect.
13. THE Lesson_Engine SHALL NOT use a visual, audio, or subject-matter term (for example bulb, light, dim, sound, voltage, resistance) in any Engine_Event type name or field name.
14. WHEN a command changes state, THE Lesson_Engine SHALL publish only the Engine_Events that apply to that command, in this order: `answer-correct` or `answer-wrong`; then `misconception-matched` (only if a Misconception_Check matched, at most one per Wrong_Try, per Assumptions A2 and A14); then `hint-shown` (the Hint_Level rises by 1) or one or more `step-revealed` (one for the current Step and, on Budget exhaustion, one for each later Step in Step order); then `budget-exhausted` (after the last `step-revealed`); then `step-advanced`; then `problem-ended`; then `phase-changed` (including the change to `completed`); then `language-changed`.
15. (a) IF a command is Rejected_Input (Assumption A3), THEN THE Lesson_Engine SHALL publish no Engine_Event, SHALL NOT call any Listener, SHALL leave Budget_Remaining, Hint_Level, and Answer_State unchanged, SHALL update `feedback` (Requirement 12 criterion 9), and SHALL notify every State_Subscriber once (criterion 11). (b) IF a command asks to switch to the Language that is already active, THEN THE Lesson_Engine SHALL change nothing, publish no Engine_Event, and notify no Listener and no State_Subscriber.

### Requirement 12: State snapshot

**User Story:** As an app author, I want a plain-data view of the engine state, so that I can render it and test it.

#### Acceptance Criteria

1. WHEN `getState` is called, THE Lesson_Engine SHALL return a State_Snapshot containing the Language, the Phase, the current Problem `id`, the current Step `id`, the zero-based index of the current Step, the Hint_Level, the Budget_Remaining, the total `budget` (the Problem's Budget), the Answer_State, a `feedback` field (Assumption A16), and an ordered list with one resolution status per Step of the current Problem, where each status is `unresolved`, `solved`, or `revealed`.
2. THE State_Snapshot SHALL contain only JSON-serialisable data: strings, finite numbers, booleans, `null`, arrays, and plain objects. It SHALL NOT contain functions, `undefined`, `NaN`, `Infinity`, Map, Set, Date, or class instances.
3. WHEN a State_Snapshot has been returned, THE Lesson_Engine SHALL leave that State_Snapshot unchanged by any later command, and SHALL leave the engine's own state unchanged by any modification the caller makes to that State_Snapshot.
4. WHEN a command is executed, THE Lesson_Engine SHALL return a typed result value that is either a success, or an error carrying an error code. The error code SHALL be a string that is the same for the same failure cause on every run and in both Languages.
5. WHILE the Phase is `predict`, `observe`, `explain`, or `completed`, THE Lesson_Engine SHALL return a State_Snapshot in which the Problem `id`, Step `id`, Step index, Hint_Level, Budget_Remaining, `budget`, Answer_State, and `feedback` are `null` and the resolution status list is empty.
6. IF a command returns an error, THEN THE Lesson_Engine SHALL leave the State_Snapshot returned by `getState` deeply equal to the one returned before the command, and SHALL publish no Engine_Event for that command.
7. THE `feedback` field of the State_Snapshot SHALL be either `null` or an object holding only i18n keys (and `null` values), with exactly the fields `hintKey`, `misconception`, and `messageKey`, and SHALL contain no translated text, no number, and no Correct_Answer value (Assumption A16).
8. THE `hintKey` field SHALL be the i18n key for the current Hint_Level, or `null` when the Hint_Level is 0 or the Step is revealed. THE `misconception` field SHALL be an object with `nameKey` and `reasonKey`, or `null`. THE `messageKey` field SHALL be the i18n key of the rejection reason or of `unit-mismatch`, or `null`.
9. WHEN the Lesson_Engine receives a Rejected_Input, THE Lesson_Engine SHALL set `feedback` with `messageKey` equal to the i18n key of the rejection reason, `misconception` equal to `null`, and `hintKey` equal to the key for the unchanged Hint_Level.
10. WHEN a Wrong_Try occurs, THE Lesson_Engine SHALL set `feedback` with `hintKey` equal to the key for the new Hint_Level (`null` if the Step is revealed), `misconception` equal to the matched check's `nameKey` and `reasonKey` (`null` if no check matched), and `messageKey` equal to the `unit-mismatch` key when the reason is `unit-mismatch` (`null` otherwise).
11. WHEN an accepted answer is correct, or a Step starts (including through the `advance` command), THE Lesson_Engine SHALL set `feedback` to `null`.
12. WHEN the Language changes, THE Lesson_Engine SHALL leave `feedback` and `budget` unchanged.

### Requirement 13: i18n lookup and missing keys

**User Story:** As a learner, I want all text in my language, and as a developer, I want a missing translation to be a loud error, so that nothing ships half translated.

#### Acceptance Criteria

1. THE I18n_Service SHALL accept the shared Catalogues from `/skeleton/i18n/en.json` and `/skeleton/i18n/bn.json` and zero or more App-supplied Catalogues for each Language, and SHALL merge the Catalogues of each Language into one set for that Language, without mixing keys or text between Languages.
2. IF two Catalogues being merged for the same Language define the same key, whatever the text of either entry (including empty text), THEN THE I18n_Service SHALL return an error with code `key-collision` that names the key and the Language, SHALL NOT overwrite either definition, and SHALL NOT produce a merged set for that Language.
3. WHEN a key and a Language are given, THE I18n_Service SHALL return the text of that key in that Language, matching the key by exact, case-sensitive comparison.
4. IF a requested key is absent from the merged set for the requested Language, or the requested Language is not `en` or `bn`, THEN THE I18n_Service SHALL throw a `MissingTranslationError` that names the key and the requested Language.
5. IF a requested key has empty text (a zero-length string, or a string made up only of whitespace characters), THEN THE I18n_Service SHALL treat the key as absent and throw the `MissingTranslationError` described in criterion 4.
6. THE I18n_Service SHALL NOT return text from another Language, and SHALL NOT return the key itself, as a fallback.
7. THE Lesson_Engine SHALL return i18n keys, and no translated text, in results, events, and State_Snapshots, and SHALL leave the translation of keys to the I18n_Service (Assumption A12: no placeholder interpolation).
8. THE I18n_Service SHALL return Catalogue text exactly as stored, character for character, with no digit conversion, so that Western digits (0-9) and unit symbols (V, A, Ω, W) are returned unchanged in both Languages.

### Requirement 14: Catalogue parity, digits, and review status

**User Story:** As a maintainer, I want a test that proves English and Bengali have the same keys, so that no string ships in one language only.

#### Acceptance Criteria

1. THE Skeleton_Package SHALL export a parity check that takes the merged Catalogues and returns a result containing two lists: the keys present in `en` but absent from `bn`, and the keys present in `bn` but absent from `en`. Each list SHALL contain each key at most once, sorted in ascending order of UTF-16 code units.
2. IF either list from criterion 1 is not empty, THEN THE parity check SHALL return a result with a failure status that names every key in both lists and states, for each key, the Language in which it is absent.
3. WHEN both lists from criterion 1 are empty and no `review-status-missing` or `non-western-digit` error is found, THE parity check SHALL return a result with a success status and an empty error list.
4. THE Skeleton_Package test suite SHALL include a Vitest test that runs the parity check on the shared Catalogues and fails if the result has a failure status.
5. THE Skeleton_Package SHALL export the parity check so that each App test suite can run it on the shared Catalogues merged with that App's Catalogues.
6. THE Catalogue type SHALL allow each entry to be either a plain string or an object with `text` and `review` (Review_Status), where `review` is `needs-review` or `reviewed` (Assumption A13).
7. IF a Bengali Catalogue entry is a plain string or is an object with no `review` value, THEN THE parity check SHALL return a failure status and report that key with error code `review-status-missing`. The parity check SHALL NOT apply this rule to English entries.
8. THE I18n_Service SHALL provide a function that takes a Language and returns the list of keys whose Review_Status is `needs-review` in that Language, without duplicates and sorted in ascending order of UTF-16 code units. The list SHALL be empty if no key has that Review_Status. Plain-string entries SHALL NOT appear in the list.
9. IF the text of any Catalogue entry in either Language (the plain string, or the `text` value of an object entry) contains a Bengali digit (U+09E6 to U+09EF), THEN THE parity check SHALL return a failure status and report that key and Language with error code `non-western-digit`. The parity check SHALL report each key once per Language.

### Requirement 15: Live language switch

**User Story:** As a learner, I want to switch between English and Bengali at any time without losing my place, so that I can read in the language I understand best.

#### Acceptance Criteria

1. WHEN a Lesson_Engine is created with an initial Language of exactly `en` or exactly `bn`, THE Lesson_Engine SHALL use that value as its current Language and SHALL NOT read the Language from the browser environment (for example, browser locale or browser storage).
2. WHEN the `setLanguage` command is received with a Language that is exactly `en` or `bn` and differs from the current Language, THE Lesson_Engine SHALL change the current Language and then publish exactly one `language-changed` event to each Listener, identifying the new Language. A State_Snapshot read by a Listener during that event SHALL show the new Language.
3. WHEN the Language changes, THE Lesson_Engine SHALL leave the following unchanged, in every Phase including `completed`: the Phase, current Problem, current Step, Hint_Level, Budget_Remaining, Answer_State, `feedback`, the Wrong_Try count, and the resolution status (solved, revealed, or unresolved) of every Step.
4. WHEN the `setLanguage` command is received with the current Language, THE Lesson_Engine SHALL leave the State_Snapshot identical to the one taken before the command and SHALL publish no event.
5. IF the `setLanguage` command is received with any value other than exactly `en` or `bn` (including an empty value, a missing value, a different letter case such as `EN`, or a regional form such as `en-US`), THEN THE Lesson_Engine SHALL return an explicit error result with code `language-unsupported`, SHALL leave the State_Snapshot identical to the one taken before the command, and SHALL publish no event.
6. THE Lesson_Engine SHALL produce the same Answer_Parser outcome (parsed number or Rejected_Input), Answer_State, matched Misconception_Check (Assumption A14), Hint_Level, Budget_Remaining, and Reveal decision for the same answer input and the same prior state, whether the current Language is `en` or `bn`. This includes the same sequence of answer-related Engine_Events, and includes a Language switch made at any point before the answer.
7. IF a Lesson_Engine is created with an initial Language that is missing or is any value other than exactly `en` or `bn`, THEN THE Lesson_Engine SHALL NOT be created, and the creation call SHALL return an explicit error result with code `language-unsupported`.

### Requirement 16: Engine-owned messages

**User Story:** As a learner, I want clear short messages when my input cannot be read, so that I know how to fix it.

#### Acceptance Criteria

1. THE Skeleton_Package SHALL provide one shared i18n key for each of the five engine-owned reasons (`empty-input`, `not-a-number`, `out-of-range`, `unit-missing`, `unit-mismatch`), with non-empty text for that key in both `/skeleton/i18n/en.json` and `/skeleton/i18n/bn.json`.
2. WHEN the Learner submits an answer that is Rejected_Input (Assumption A3) or is a Wrong_Try because of a unit mismatch (Assumption A4), THE Lesson_Engine SHALL include in the submission result exactly one i18n key, the key for the reason that applies.
3. WHILE a fluent speaker has not marked an engine-owned Bengali message as `reviewed`, THE Skeleton_Package SHALL carry the Review_Status `needs-review` on that message's Bengali Catalogue entry (Assumption A13).
4. IF any of the five engine-owned keys is missing or has empty text in either the English or the Bengali Catalogue, THEN THE Config_Validator SHALL return an error with code `key-missing` that names the key and the Language (Requirement 3 criterion 16).

### Requirement 17: React bindings

**User Story:** As an app author, I want React hooks over the engine, so that components update when the engine state changes, without duplicating engine logic.

#### Acceptance Criteria

1. THE React_Bindings SHALL live in files separate from the Engine_Core, under their own export path of the Skeleton_Package, and importing the Engine_Core export path SHALL NOT load React or any React_Bindings file.
2. THE React_Bindings SHALL provide a hook that takes a Lesson_Engine and returns the latest State_Snapshot and one function for each command that the Lesson_Engine provides.
3. THE React_Bindings SHALL be driven by the state-change subscription (`subscribeState`, Requirement 11 criterion 11) and not by Engine_Events. WHEN the Lesson_Engine notifies its State_Subscribers after a command, THE React_Bindings SHALL cause every component using the hook for that Lesson_Engine to re-render, not only the component that called the command, with a State_Snapshot deeply equal to the result of `getState` taken after that notification. This includes a Rejected_Input that changes `feedback`, and a `language-changed` event. The hook does not force re-renders itself: a re-render happens only through a state-change notification or the check of criterion 7.
4. WHEN a component using the hook unmounts, THE React_Bindings SHALL call the unsubscribe function returned by `subscribeState` exactly once, and the component SHALL NOT re-render for any later state-change notification.
5. THE React_Bindings SHALL provide a hook that returns a translate function bound to the current Language of the Lesson_Engine. The translate function SHALL return the I18n_Service text for the key in that Language exactly as stored, and SHALL throw the `MissingTranslationError` from the I18n_Service, naming the key and the Language, for a missing key. It SHALL NOT return the key or text from another Language as a fallback (Requirement 13).
6. THE React_Bindings SHALL contain no answer-checking, ladder, budget, or phase logic: every value they return SHALL come from `getState`, a command result, or the I18n_Service, and they SHALL NOT compute Hint_Level, Budget_Remaining, Answer_State, or Phase themselves, and SHALL NOT write to browser storage (Assumption A8).
7. WHEN a component first renders with the hook, THE React_Bindings SHALL return the result of `getState` for that render without waiting for a state-change notification, and IF the Lesson_Engine state changed between that render and the moment the hook subscribed through `subscribeState`, THEN THE React_Bindings SHALL re-render the component with the latest State_Snapshot.
8. WHEN a command function returned by the hook is called, THE React_Bindings SHALL pass the arguments to the Lesson_Engine unchanged and SHALL return the Lesson_Engine's typed result value unchanged, including error results with their stable error codes.
9. WHEN the hook receives a different Lesson_Engine than on the previous render, THE React_Bindings SHALL call the `subscribeState` unsubscribe function of the previous Lesson_Engine, subscribe to the new Lesson_Engine through its `subscribeState`, and return the State_Snapshot of the new Lesson_Engine.

### Requirement 18: Verification

**User Story:** As a maintainer, I want every formula and rule covered by a test with worked working, so that every displayed number can be traced.

#### Acceptance Criteria

1. WHEN a maintainer runs `npm test` from the repository root, THE repository SHALL run every test file under `/tests` that covers the Skeleton_Package, and SHALL exit with code 0 if and only if every test passes.
2. THE test suite SHALL include a Vitest test for the absolute Tolerance formula (Assumption A5), with a hand-worked example in a comment. For expected 4 and absolute Tolerance 0.5, the test SHALL assert that 4.5 and 3.5 are judged correct (|4.5 − 4| = 0.5 ≤ 0.5 and |3.5 − 4| = 0.5 ≤ 0.5), and that 4.75 is judged a Wrong_Try with reason `incorrect-value` (0.75 > 0.5).
3. THE test suite SHALL include a Vitest test for the relative Tolerance formula (Assumption A5), with a hand-worked example in a comment. For expected 8 and fraction 0.25, the bound is 0.25 × 8 = 2, and the test SHALL assert that 10 and 6 are judged correct (|10 − 8| = 2 ≤ 2 and |6 − 8| = 2 ≤ 2), and that 10.5 is judged a Wrong_Try with reason `incorrect-value` (2.5 > 2).
4. THE test suite SHALL include a Vitest test for the Budget decrement and the ladder-or-reveal choice (Assumption A1), with a hand-worked example in a comment for each of these cases (Requirement 9, criteria 7, 8, and 9):
   - **Budget 3.** Wrong_Try 1 gives Budget_Remaining 2 and hint 1. Wrong_Try 2 gives Budget_Remaining 1 and hint 2. Wrong_Try 3 gives Budget_Remaining 0 and a Reveal with reason `budget`, followed by a Reveal of every later Step.
   - **Budget 8.** Wrong_Tries 1 to 3 give Budget_Remaining 7, 6, and 5, with hints 1, 2, and 3. Wrong_Try 4 gives Budget_Remaining 4 and a Reveal with reason `ladder`.
   - **Budget 4 (ladder end and budget end on the same Wrong_Try).** Wrong_Tries 1 to 3 give hints 1, 2, and 3. Wrong_Try 4 gives Budget_Remaining 0 and a Reveal with reason `budget`, not `ladder`.
5. THE test suite SHALL include a Vitest test that fails if display rounding changes any comparison result, with a hand-worked example in a comment. For expected 4 and absolute Tolerance 0.5, the test SHALL assert that 4.5004 is judged a Wrong_Try with reason `incorrect-value` (|4.5004 − 4| = 0.5004 > 0.5), although the display-rounded value 4.50 at 2 decimal places would be accepted (|4.50 − 4| = 0.5 ≤ 0.5).
6. THE test suite SHALL include Vitest tests for the Answer_Parser cases of Requirement 6, criteria 1 to 6. The tests SHALL cover:
   - accepted number text, with a sign, a decimal point, and an exponent, and with surrounding whitespace trimmed
   - Bengali digits and a mix of Bengali and Western digits, converted and parsed (for example, the Bengali-digit text for 2.5 parses as 2.5)
   - empty input and whitespace-only input, each rejected with reason `empty-input`
   - `,` as a decimal mark, `NaN`, and `Infinity`, each rejected with reason `not-a-number`
   - `1e999`, rejected with reason `out-of-range`
   - parsing with no rounding
7. THE test suite SHALL include Vitest tests for the event order of Requirement 10 criterion 7, for each of the ladder-reveal path and the budget-reveal path. Each test SHALL assert the order `answer-wrong`, then `misconception-matched`, then `step-revealed` when a Misconception_Check matches. Each test SHALL also assert the order `answer-wrong` then `step-revealed`, with no `misconception-matched` event, when no Misconception_Check matches.
8. THE test suite SHALL include a Vitest test that runs the parity check from Requirement 14 on the shared Catalogues, and that fails if the parity check reports any key, including the error codes `review-status-missing` and `non-western-digit`.
9. THE test suite SHALL include a Vitest test that scans the Engine_Core source for the forbidden imports and globals of Requirement 1 criteria 2 to 5, and fails with the offending file path and name.
10. THE test suite SHALL include a Vitest test that a language switch in the middle of a Problem leaves all non-language state fields unchanged (Requirement 15 criterion 3).
11. THE test suite SHALL use fixtures with neutral arithmetic content located under `/tests`, and no Physics or Trade checker content.
12. THE test suite SHALL give each test for a formula or a rule in criteria 2 to 5 a comment that shows the input values, each arithmetic step, and the expected result, so that a reader can check the expected result by hand without running the test.

## Out of Scope

These items belong to other specs or are not part of the product. This spec adds none of them.

- Physics content: problem configs, hint wording, misconception wording, and Bengali physics terms (Physics app spec).
- Circuit visuals, bulbs, and the lights-out effect itself. This spec only supplies the events and the Answer_State that such an effect reads.
- Trade checker maths: share count, round-trip costs, break-even, P&L, R-multiple, and the edge check.
- Fee data and the unverified-rate placeholder rule.
- Warnings and tombstones.
- Live sliders.
- Monte Carlo losing-streak simulator.
- Trade checker learning mode content. This spec supplies the shared hint ladder it will reuse.
- Shared React UI components such as buttons, language toggle widgets, and phase screens (shared UI spec).
- Wording of hints, misconception messages, and solutions. Apps write them. The engine checks only that the keys exist and are distinct.
- Checking that a hint does not reveal the final answer. This is a content review task for each App spec.
- Unit conversion (for example, mA to A).
- Saving state across page reloads.
- Placeholder interpolation inside Catalogue text.
- Evaluating the learner's prediction.

### Future-spec note: unavailable results

The trade checker needs a generic result of the form "value" or "rate not verified" instead of a number. This does not fit cleanly in the answer-checking engine. The Answer_Checker only compares learner input with Correct_Answers, and Requirement 3 already rejects any non-finite Correct_Answer, so an unverified value can never be used as an expected answer. A generic `Value | Unavailable` result type should be specified with the trade checker maths and, if both apps use it, moved into `/skeleton` at that time.

## Worked Examples

These examples are the reference for Requirements 8, 9, and 10. `B` is Budget_Remaining, `H` is Hint_Level. Each row is one Wrong_Try on the stated Step.

**Budget 5 (DEMO_BUDGET), three Steps (S1, S2, S3), all wrong**

| Try | Step | B after | H after | Result |
| --- | --- | --- | --- | --- |
| 1 | S1 | 4 | 1 | hint 1 shown |
| 2 | S1 | 3 | 2 | hint 2 shown |
| 3 | S1 | 2 | 3 | hint 3 shown |
| 4 | S1 | 1 | n/a | S1 revealed (`ladder`); wait for `advance` |
| advance | S2 | 1 | 0 | step advanced (budget not reset) |
| 5 | S2 | 0 | n/a | S2 revealed (`budget`, hint level 0, not all hints used), S3 revealed (`budget`), Problem ended (`budget-exhausted`) |

**Budget 8, two Steps (S1, S2), all wrong**

| Try | Step | B after | H after | Result |
| --- | --- | --- | --- | --- |
| 1 | S1 | 7 | 1 | hint 1 shown |
| 2 | S1 | 6 | 2 | hint 2 shown |
| 3 | S1 | 5 | 3 | hint 3 shown |
| 4 | S1 | 4 | n/a | S1 revealed (`ladder`); wait for `advance` |
| advance | S2 | 4 | 0 | step advanced (budget not reset) |
| 5 | S2 | 3 | 1 | hint 1 shown |
| 6 | S2 | 2 | 2 | hint 2 shown |
| 7 | S2 | 1 | 3 | hint 3 shown |
| 8 | S2 | 0 | n/a | S2 revealed (`budget`, not `ladder`), Problem ended (`budget-exhausted`) |

**Misconception match (Budget 8, on S1)**

A wrong answer on try 2 matches check `m1`. Result: B goes from 7 to 6, H goes from 1 to 2, events are `answer-wrong`, `misconception-matched` (`m1`), `hint-shown` (level 2). The ladder is not skipped and not extended.
