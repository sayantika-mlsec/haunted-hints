# Implementation Plan: skeleton-engine

## Overview

Language: TypeScript (strict). The plan builds the engine end to end first: tooling, types, parse, check, `update` (four steps), then the wrapper, so a lesson can be created, played and observed. Validation, i18n and catalogue checks come next, then the React bindings, then the property tests, then a final checkpoint.

Conventions for every task:
- Each module and its example tests are in the same task. The task is done when its named test files pass.
- Verify with PowerShell: `npx vitest --run tests/<file>` for the named files. Once the package typechecks (from 2.1), also run `npx tsc --noEmit -p skeleton`. Once the tests project typechecks (from 2.2), also run `npm run typecheck`.
- Each module task adds its own exports to `skeleton/src/index.ts` (Engine_Core exports only; never `react.ts`). Tests import from the package name `skeleton`, never by relative path.
- Test comments that cover a formula or rule show the inputs, each arithmetic step and the expected result, so a reader can check it by hand (R18.12).
- Design decisions are cited as (a) to (q).

## Tasks

- [x] 1. Workspace and tooling setup
  - [x] 1.1 Create the root workspace files
    - Create `/package.json`: `private`, `workspaces` `["skeleton", "apps/*"]`, scripts `typecheck` (`tsc --noEmit -p skeleton && tsc --noEmit -p tests`) and `test` (`npm run typecheck && vitest --run`) (decision q), and the root devDependencies from the design: `typescript`, `vitest`, `react`, `react-dom`, `@types/react`, `@types/react-dom`, `jsdom`, `@testing-library/react`, `@testing-library/dom`. No other libraries.
    - Create `/vitest.config.ts`: include `tests/**/*.test.{ts,tsx}`, default environment `node`, `globals: false`.
    - Verify: `npm install` finishes without error (PowerShell, from the repo root), then `npx vitest --version` prints a version. `node_modules/` is already in `.gitignore`.
    - _Requirements: 1.1, 1.6, 18.1_

  - [x] 1.2 Create the skeleton package files and the tests tsconfig
    - Create `skeleton/package.json`: name `skeleton`, `type: module`, `exports` `"."` → `./src/index.ts` and `"./react"` → `./src/react.ts`, `react` as an optional peer dependency (decision o).
    - Create `skeleton/tsconfig.json`: `strict`, `ES2022`, `moduleResolution: Bundler`, `resolveJsonModule`, includes `src` and `i18n/*.json`.
    - Create `tests/tsconfig.json`: extends `../skeleton/tsconfig.json`, adds `jsx: react-jsx`, includes the tests.
    - Run `npm install` again so the workspace link `node_modules/skeleton` exists.
    - Verify: `npm ls skeleton` shows the workspace link. `tsc` may report "no inputs" until 2.1 and 2.2 add files. That is expected here.
    - _Requirements: 1.1, 1.7_

- [x] 2. Types, constants and fixtures
  - [x] 2.1 Create `types.ts`, `constants.ts` and the first `index.ts`
    - Create `skeleton/src/types.ts` with every type in the design's Data Models: `Language`, `Phase`, `AnswerState`, `Tolerance`, `PhaseContent`, `LessonConfig`, `ProblemConfig`, `GivenValue`, `StepConfig`, `MisconceptionCheck`, `Catalogue`, `Catalogues`, `State`, `Feedback`, `Command`, `CommandResult`, `AnswerOutcome`, `ErrorCode`, `EventCommon`, `EngineEvent`. Also export a `CorrectAnswer` type for `StepConfig["answer"]`, because R2.1 names it.
    - Create `skeleton/src/constants.ts`: `DEMO_BUDGET = 5`, `REAL_BUDGET = 8`, and the five engine-owned message keys `engine.message.<reason>` for `empty-input`, `not-a-number`, `out-of-range`, `unit-missing`, `unit-mismatch` (decision p).
    - Event type and field names use no visual, audio or subject term.
    - Create `skeleton/src/index.ts` exporting both files.
    - Verify: `npx tsc --noEmit -p skeleton`. The constant values are asserted in 4.3.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10, 11.1, 11.2, 11.13, 12.1, 12.2, 16.1_

  - [x] 2.2 Create the arithmetic fixtures `tests/fixtures/arithmetic.ts`
    - Export `makeLesson({ budget, steps, problems })` (every field optional) returning a valid `LessonConfig` with neutral arithmetic content only. The default has at least three Steps. The first Step's answer is the distinctive number `7777.25` (used by Property 6). One Step has a `null` unit and one a unit symbol. The first Step has two Misconception_Checks.
    - Export `testCatalogues(lesson)`: `en` and `bn` entries for every key the lesson uses, plus the five engine-owned keys (taken from `constants.ts`). `bn` entries are `{ text, review: "needs-review" }`. It is a complete merged set and is never merged with the shared catalogues.
    - No `walkSequences` yet (added in 8.1). No fixture content lives in `/skeleton`.
    - Verify: `npm run typecheck`.
    - _Requirements: 1.9, 18.11_

- [x] 3. Answer parsing and checking
  - [x] 3.1 Create `parse.ts` and `tests/parse.test.ts`
    - Create `skeleton/src/parse.ts`: `trimWs` (space, tab, CR, LF only, decision n), `parseAnswer` (Bengali digits converted first, then trim, then the form check, max 64 characters, rejections `empty-input` / `not-a-number` / `out-of-range`, no rounding), `displayNumber` (decision m). Add the exports to `index.ts`.
    - `parse.test.ts` covers: sign, decimal point, exponent, trimmed whitespace; Bengali digits and mixed digits (the Bengali-digit text for 2.5 gives 2.5); empty and whitespace-only; `,`, `NaN`, `Infinity`, a lone `.`, a bare exponent, 65 characters; `1e999`; no rounding. For `displayNumber`: half away from zero, a decimal that is not a binary tie (1.005 gives "1.00"), `-0.00` becomes `0.00`, magnitude ≥ 1e21, `RangeError` for bad `decimals` or non-finite input.
    - Each test comment shows the inputs, each arithmetic step and the expected result (for example 2.5 at 0 decimals: tie, away from zero, "3").
    - Verify: `npx vitest --run tests/parse.test.ts`, then `npm run typecheck`.
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.8, 18.6, 18.12_

  - [x] 3.2 Create `check.ts` and `tests/check.test.ts`
    - Create `skeleton/src/check.ts`: `withinTolerance` and `checkAnswer` (unit-missing rejection, unit-mismatch as a wrong try, exact case-sensitive unit comparison after `trimWs` with no normalisation, tolerance on unrounded doubles, first-match misconception, misconceptions skipped on `unit-mismatch`). Add the exports to `index.ts`.
    - `check.test.ts` covers: absolute tolerance, expected 4, ±0.5 (4.5 and 3.5 correct, 4.75 wrong); relative, expected 8, fraction 0.25, bound 2 (10 and 6 correct, 10.5 wrong); relative with expected 0 accepts only 0; 4.5004 against 4 with ±0.5 is `incorrect-value` although display-rounded 4.50 would pass; unit rules (missing, mismatch, `V` vs `v`, U+2126 vs U+03A9 are different, `null` configured unit with a unit submitted, no conversion); first matching misconception wins, tolerance applies around `wrongAnswer`, skipped on `unit-mismatch`.
    - Each tolerance and rounding test comment shows the inputs, each arithmetic step and the expected result.
    - Verify: `npx vitest --run tests/check.test.ts`, then `npm run typecheck`.
    - _Requirements: 6.7, 7.1, 7.2, 7.4, 7.5, 7.6, 7.7, 7.8, 7.9, 7.10, 10.1, 10.2, 10.8, 18.2, 18.3, 18.5, 18.12_

- [x] 4. The pure `update` function
  - [x] 4.1 `update.ts` part A: `initialState`, `practiseStateAt`, phase machine, `nextPhase`, `setLanguage`
    - Create `skeleton/src/update.ts` with `UpdateOutput`, `initialState`, `practiseStateAt` (the first Step of the first Problem with Hint_Level 0, full budget, `pending`, all Steps `unresolved`; it equals the state `nextPhase` from `explain` produces), and `update` handling `nextPhase` and `setLanguage`. Build events with the common fields computed from the final state (decision d). Results follow decision c: on `ok: false` the state is the same object and `events` is empty.
    - `submit` and `advance` outside `practise` return `wrong-phase`. In-`practise` handling comes in 4.2 and 4.3.
    - `setLanguage` to the other valid language gives one `language-changed` event. The same language gives `ok: true`, no event and the same state object. Any other value gives `language-unsupported`.
    - Create `tests/update.phases.test.ts`: initial phase `predict`; the `nextPhase` chain with one `phase-changed` event each; `nextPhase` in `practise` and `completed` is `wrong-phase`; `submit` outside `practise` is `wrong-phase`; the nulls outside `practise`; language rules; the input state and config are not mutated.
    - Verify: `npx vitest --run tests/update.phases.test.ts`, then `npm run typecheck`.
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.6, 5.1, 11.3, 11.4, 11.6, 12.3, 12.4, 12.5, 12.6, 15.2, 15.3, 15.4, 15.5_

  - [x] 4.2 `update.ts` part B: `submit` (correct and rejected), `advance`, Step and Problem flow, feedback
    - Extend `update.ts`: `submit` guards in the order `wrong-phase`, `problem-ended`, `step-resolved` (decision c); parse and unit-missing rejection as `ok: true`, `answer.kind = "rejected"`, with the engine-owned `messageKey`, a changed `feedback` only, a new State object and no event (decision k); a correct answer sets `correct`, `feedback: null`, emits `answer-correct`, and on the last Step ends the Problem with `problem-ended` (counts, end reason `completed`) while the Phase stays `practise` (decision l); `advance` to the next Step (`step-advanced`, Hint_Level 0, `pending`, `feedback: null`, budget unchanged), to the next Problem (fresh budget, previous Step id carried), to `completed` after the last Problem (one `phase-changed`, snapshot nulled), and `not-allowed` for `pending`/`wrong`.
    - A `wrong` result from `checkAnswer` is left for 4.3. A clearly marked temporary throw is acceptable until then.
    - Extend `tests/update.phases.test.ts` (Practise flow, multi-Problem, errors, snapshot after the last Problem) and create `tests/update.feedback.test.ts` (rejected input keeps `hintKey` for the unchanged level and sets `misconception: null`; unit-missing is a no-op on counters; `setLanguage` after a rejected input leaves `feedback` and `budget` unchanged; correct answer and `advance` reset `feedback`; engine-owned message keys).
    - Verify: `npx vitest --run tests/update.phases.test.ts tests/update.feedback.test.ts`, then `npm run typecheck`.
    - _Requirements: 4.5, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.10, 6.9, 7.3, 7.4, 8.1, 9.1, 9.3, 9.10, 9.12, 11.7, 12.9, 12.11, 12.12, 16.2_

  - [x] 4.3 `update.ts` part C: Wrong_Try ladder and budget exhaustion
    - Replace the temporary throw with the rule table, rules 1, 3, 4, 5 and 6: budget decrement, `hint-shown`, ladder reveal, budget exhaustion in one call (reveal the current Step, then every later Step, then `budget-exhausted`, then `problem-ended`; decision e), budget beating ladder on the same try, `step-revealed` with `revealedStepId` (decision j), `unit-mismatch` as a wrong try with its `messageKey`, feedback `hintKey` for the new level (`null` when revealed), `advance` after a ladder reveal. Misconception handling is left for 4.4.
    - Create `tests/update.ladder-budget.test.ts` with the hand-worked cases: Budget 3 (try 1: B 2, hint 1; try 2: B 1, hint 2; try 3: B 0, reveal `budget`, later Steps revealed); Budget 4 (tries 1 to 3 give hints 1 to 3, try 4 gives B 0 and reveal `budget`, not `ladder`); Budget 5 and Budget 8 as in the Worked Examples (Budget 8: try 4 gives B 4 and reveal `ladder`). Assert `DEMO_BUDGET === 5` and `REAL_BUDGET === 8`. Each test comment shows the inputs, each arithmetic step and the expected result.
    - Extend `update.phases.test.ts` (`advance` after a reveal, budget not reset, `problem-ended` after budget exhaustion, no `hint-shown` after correct or revealed) and `update.feedback.test.ts` (`hintKey` per level, `messageKey` for `unit-mismatch`).
    - Verify: `npx vitest --run tests/update.ladder-budget.test.ts tests/update.phases.test.ts tests/update.feedback.test.ts`, then `npm run typecheck`.
    - _Requirements: 2.10, 5.5, 5.7, 5.9, 7.5, 7.6, 7.8, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.9, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 9.8, 9.9, 9.12, 11.5, 12.10, 18.4, 18.12_

  - [x] 4.4 `update.ts` part D: misconceptions and event order
    - Add rule 2 of the table: a matched check (never for `unit-mismatch`) sets `feedback.misconception`, adds the `misconception` field to the result, emits `misconception-matched` after `answer-wrong` and before `hint-shown` or `step-revealed`. A match is an ordinary Wrong_Try: it never skips or adds a hint level.
    - Create `tests/update.events.test.ts`: event order on the ladder-reveal path and on the budget-reveal path, each with a matching check (`answer-wrong`, `misconception-matched`, `step-revealed`) and without (`answer-wrong`, `step-revealed`, no `misconception-matched`); the worked example (Budget 8, try 2 matches `m1`: B 7 to 6, H 1 to 2, events `answer-wrong`, `misconception-matched`, `hint-shown` level 2); one `misconception-matched` per try; the R11.14 full order across a command; all events of one command share the same common fields; the ten event type names and no forbidden visual or subject term in event type or field names. Comments show inputs, each step and the expected result.
    - Extend `update.feedback.test.ts` for `misconception` `{ nameKey, reasonKey }` and `null`.
    - Verify: `npx vitest --run tests/update.events.test.ts tests/update.feedback.test.ts tests/update.ladder-budget.test.ts`, then `npm run typecheck`.
    - _Requirements: 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 11.12, 11.13, 11.14, 12.10, 18.7, 18.12_

- [x] 5. Engine wrapper
  - [x] 5.1 `engine.ts`: state holding, commit, freeze, commands, `getPhaseContent`
    - Because validation is built in 6.1 and 6.2, create `skeleton/src/validate.ts` now with the full `ValidationCode` union and `ValidationError` type and a temporary `validateLesson(config: unknown, catalogues)` that returns `[]`. It is replaced in 6.1.
    - Create `skeleton/src/engine.ts`: `createLessonEngine` (language check first, then validation, then create), `CreateResult`, `LessonEngine`. It holds the state, calls `update`, deep-freezes each committed state (decision a), commits only when `result.state` differs from the current one, returns the same object from `getState` until the state changes, passes command results through unchanged, and exposes `getPhaseContent()` (null in `practise` and `completed`; decision b). `subscribe` and `subscribeState` come in 5.2. Add the exports to `index.ts`.
    - Create `tests/engine.test.ts`: factory results (`language-unsupported` for `EN`, `en-US`, empty and missing values; success for `en` and `bn`; initial language read from the argument only); `getState` frozen and stable; a held snapshot is unchanged by later commands and caller edits throw or have no effect; `getPhaseContent` deep-equals the supplied `data`; play a lesson through the wrapper end to end; error results leave the snapshot deeply equal; a rejected submit commits a new state; a same-language switch commits nothing; a language switch in the middle of a Problem leaves every non-language field unchanged (comment shows the state before and after).
    - Verify: `npx vitest --run tests/engine.test.ts`, then `npm run typecheck`.
    - _Requirements: 2.3, 3.18, 4.7, 12.1, 12.3, 12.4, 12.6, 15.1, 15.2, 15.3, 15.4, 15.5, 15.7, 18.10_

  - [x] 5.2 `engine.ts`: `subscribe` and `subscribeState` delivery
    - Add `subscribe` (events only, stable function, not `this`-bound) and `subscribeState` (same, once per committed state, after all events). Both iterate over a copy of their list. A throwing Listener or state subscriber is logged with `console.error`, skipped, and does not stop delivery or throw from the command.
    - Extend `tests/engine.test.ts`: events delivered synchronously in subscription order and in the R11.14 order; a Listener reading `getState` during `language-changed` sees the new language; state subscribers run once per commit, in order, after all events; rejected input gives one state notification and no event; error results and same-language switches notify nobody; throwing Listener and throwing state subscriber (spy on `console.error`; the remaining ones still run; the state stays committed); unsubscribe during delivery is safe; destructured `subscribe` and `subscribeState` still work.
    - Verify: `npx vitest --run tests/engine.test.ts`, then `npm run typecheck`.
    - _Requirements: 11.8, 11.9, 11.10, 11.11, 11.15, 15.2, 15.4, 15.5_

  - [x] 5.3 `tests/source-scan.test.ts`
    - Placed here, right after the wrapper, so every module added later (validate, i18n, catalogue-checks, testing, react) is scanned as soon as it exists. The scan is cheap, and it is re-run in 7.1 and in the final checkpoint.
    - Define `scanSource(path, text)` inside the test file. It reports each offending file path and name for: any import, dynamic import or `require` of a path under `/apps`; `react` or `react-dom` imports outside `src/react.ts`; the globals `window`, `document`, `navigator`, `localStorage`, `sessionStorage`; the network names `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`; `index.ts` importing `react.ts`. Test it on in-memory bad strings (each case must fail and name the file and the name), then run it over every file in `skeleton/src`.
    - Verify: `npx vitest --run tests/source-scan.test.ts`, then `npm run typecheck`.
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.8, 1.10, 17.1, 18.9_

- [x] 6. Validation, i18n and catalogue checks
  - [x] 6.1 `validate.ts` part 1: structure, ids, numbers, units
    - Replace the 5.1 stub with a real `validateLesson(config: unknown, catalogues)` that never throws on malformed input, collects every error in one pass, walks depth first in the declared field order (`predict`, `observe`, `explain`, then each Problem and its Steps), and leaves the config unmodified. Codes in this task: `problems-missing`, `phase-content-empty`, `steps-missing`, `assumptions-missing`, `budget-invalid`, `id-duplicate` (second and later occurrence only; the same id under different parents is allowed), `value-not-finite`, `unit-empty` (via `trimWs`; `null` is valid).
    - Create `tests/validate.test.ts`: one broken config per code above (with the exact path), the codes and paths are stable across runs, several faults give all errors in one pass, the config is deep-equal to its clone afterwards, empty and whitespace-only `unit` on a Correct_Answer and on a Given_Value, `null` accepted. Add `@ts-expect-error` cases showing the compiler rejects a missing or mistyped config property.
    - Verify: `npx vitest --run tests/validate.test.ts`, then `npm run typecheck`.
    - _Requirements: 2.2, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.11, 2.12, 3.1, 3.2, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 3.11, 3.15_

  - [x] 6.2 `validate.ts` part 2: hints, tolerance, overlap, missing keys, and the factory error path
    - Add `hint-missing`, `hint-key-reused` (repeats an earlier hint key or equals the solution key), `tolerance-invalid` (negative, NaN, infinite, non-number; relative with a Correct_Answer of 0; 0 itself is valid), `misconception-overlaps-correct` (uses `withinTolerance`), and `key-missing` (every referenced key, `en` then `bn` per key; empty or whitespace-only text counts as missing, via `/\S/`, decision n; the five engine-owned keys come last with the key as the path).
    - Extend `tests/validate.test.ts`: one broken config per code, a boundary case for each (tolerance 0 valid, overlap exactly at the bound), the full-order case across all codes, engine-owned keys missing in one language, a `{ text, review }` entry with empty text.
    - Extend `tests/engine.test.ts`: an invalid config gives `config-invalid` with the validator's errors unchanged and no engine; the language check happens before validation.
    - Verify: `npx vitest --run tests/validate.test.ts tests/engine.test.ts`, then `npm run typecheck`.
    - _Requirements: 3.2, 3.3, 3.4, 3.12, 3.13, 3.14, 3.16, 3.17, 16.4_

  - [x] 6.3 Shared i18n files and `i18n.ts`
    - Create `skeleton/i18n/en.json` and `skeleton/i18n/bn.json` with the five engine-owned keys. English entries are plain strings. Bengali entries are `{ "text": ..., "review": "needs-review" }`. Use short sentences, Western digits only, and no Bengali digits. Do not claim any Bengali text is reviewed.
    - Create `skeleton/src/i18n.ts`: `mergeCatalogues` (`key-collision` errors naming key and Language, no overwrite, no merged set for that Language), `translate` (exact key match, text as stored, `MissingTranslationError` for an absent key, empty or whitespace-only text, or a language other than `en`/`bn`; no fallback), `needsReviewKeys` (sorted by UTF-16 code units, no duplicates, no plain strings), `sharedCatalogues` (imports the two JSON files). Add the exports to `index.ts`.
    - Create `tests/i18n.test.ts`: merge keeps languages apart, collision (including empty text), lookup, case-sensitive keys, missing key, empty text, bad language, no fallback to the key or the other language, text returned unchanged with Western digits and V, A, Ω, W, `needsReviewKeys` ordering and empty result.
    - Verify: `npx vitest --run tests/i18n.test.ts`, then `npm run typecheck`.
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.8, 14.8, 16.1, 16.3_

  - [x] 6.4 `catalogue-checks.ts` and `tests/catalogue-parity.test.ts`
    - Create `skeleton/src/catalogue-checks.ts`: `checkParity` (the two sorted lists of keys, each key once; `review-status-missing` for Bengali plain strings or objects with no `review`; `non-western-digit` once per key and Language; a status and an error list; English is exempt from the review rule) and `checkMisconceptionKeys` (name and reason key missing, empty or whitespace-only in either Language; the failure reports key and Language). Add the exports to `index.ts`.
    - Create `tests/catalogue-parity.test.ts`: the shared catalogues pass with an empty error list (the failing run reports every key and code); the five engine keys are present and the Bengali entries are `needs-review`; crafted failing catalogues for each error code; a key only in `en`, a key only in `bn`, sort order; `checkMisconceptionKeys` on the fixture and on broken copies.
    - Verify: `npx vitest --run tests/catalogue-parity.test.ts`, then `npm run typecheck`.
    - _Requirements: 10.10, 14.1, 14.2, 14.3, 14.4, 14.5, 14.6, 14.7, 14.9, 16.1, 16.3, 18.8_

  - [x] 6.5 `testing.ts` and `tests/misconception.test.ts`
    - Create `skeleton/src/testing.ts`: `assertMisconceptionsMatch(problem)`. For each Step and each check it submits `wrongAnswer` with the Step's unit to an engine state positioned at that Step, and throws a plain `Error` (no test-framework import) naming the Step, the expected check id, and the matched id or "none". Build the state from the `State` type and `update`. Add no new exported API beyond the helper. Add the export to `index.ts`.
    - Create `tests/misconception.test.ts`: passes on the fixture Problem; fails on a broken copy where a check is shadowed by an earlier check, and on one where none match, and the message names Step, expected id and matched id or none.
    - Verify: `npx vitest --run tests/misconception.test.ts`, then `npm run typecheck`.
    - _Requirements: 10.9_

- [x] 7. React bindings
  - [x] 7.1 `react.ts` part 1: `useLessonEngine` and `tests/react.test.tsx`
    - Create `skeleton/src/react.ts` (the only file that imports `react`): `useLessonEngine(engine)` using `useSyncExternalStore(engine.subscribeState, engine.getState)`, returning `{ state, submit, advance, nextPhase, setLanguage }`. Command functions pass arguments and return results unchanged. No rules, no storage (decision g).
    - Create `tests/react.test.tsx` with `// @vitest-environment jsdom` on the first line and `@testing-library/react`: first render equals `getState`; two components on the same engine both re-render after a rejected submit and after `setLanguage`; the snapshot deep-equals `getState`; unmount calls the unsubscribe exactly once and later notifications do not re-render; state changed between render and subscribe causes a re-render with the latest snapshot; a different engine unsubscribes the old one and subscribes the new one; command results (including error codes) come back unchanged.
    - Verify: `npx vitest --run tests/react.test.tsx tests/source-scan.test.ts`, then `npm run typecheck`.
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.6, 17.7, 17.8, 17.9_

  - [x] 7.2 `react.ts` part 2: `useTranslate`
    - Add `useTranslate(engine, catalogues)` returning a translate function bound to `state.language` from the same store. It calls `translate` with no fallback and lets `MissingTranslationError` propagate.
    - Extend `tests/react.test.tsx`: text in the current language exactly as stored (including V, A, Ω, W and Western digits); a language switch re-renders with the other language; a missing key throws `MissingTranslationError` naming key and Language; no fallback.
    - Verify: `npx vitest --run tests/react.test.tsx tests/source-scan.test.ts`, then `npm run typecheck`.
    - _Requirements: 17.5, 17.6_

- [ ] 8. Property tests
  - [x] 8.1 `walkSequences` and the `properties.test.ts` harness
    - Extend `tests/fixtures/arithmetic.ts` with `walkSequences(start, alphabet, maxDepth, visit)`: depth first, one `update` call per node from its parent state, calling `visit(parent, command, child, events, path)`.
    - Create `tests/properties.test.ts` with the shared harness: the eight-command alphabet (correct answer, wrong value, wrong unit, rejected text, `advance`, `nextPhase`, `setLanguage` `en`, `setLanguage` `bn`), `start` from `practiseStateAt(...)`, depth at most 6, fixture Budgets 3, 4, 5 and 8. Each `test(...)` passes `{ timeout: 120_000 }` as its second argument and is tagged `Feature: skeleton-engine, Property N: <title>`. Include a small walker self-test: with 8 commands and depth 2, 8 + 64 = 72 visits (comment shows the sum).
    - Verify: `npx vitest --run tests/properties.test.ts`, then `npm run typecheck`.
    - _Requirements: 18.1, 18.11_

  - [x] 8.2 Property 1: Budget is bounded and never rises within a Problem
    - Add the test to `tests/properties.test.ts`. Compare only when `problemId` is unchanged. Check: never rises, stays from 0 to `budget`, drops by exactly 1 on each Wrong_Try, unchanged by correct answers, rejected input, `advance`, and language changes.
    - **Property 1: Budget is bounded and never rises within a Problem**
    - **Validates: Requirements 9.1, 9.2, 9.3, 9.10, 9.11**
    - Verify: `npx vitest --run tests/properties.test.ts`.

  - [ ] 8.3 Property 2: Hint level only rises within a Step and resets on advance
    - Add the test. Within one Step the level never falls, never exceeds 3, rises by 1 only with a `hint-shown` event, and is 0 on the first state of every Step after `advance`.
    - **Property 2: Hint level only rises within a Step and resets on advance**
    - **Validates: Requirements 8.1, 8.2, 8.4, 8.6, 9.4**
    - Verify: `npx vitest --run tests/properties.test.ts`.

  - [ ] 8.4 Property 3: Rejected input and errors change no counters
    - Add the test. Any `ok: false` result returns the same state object and no events. Any rejected `submit` leaves `budgetRemaining`, `hintLevel` and `answerState` unchanged and has no events.
    - **Property 3: Rejected input and errors change no counters**
    - **Validates: Requirements 4.3, 4.4, 5.4, 5.8, 5.10, 6.9, 9.12, 11.15, 12.6**
    - Verify: `npx vitest --run tests/properties.test.ts`.

  - [ ] 8.5 Property 4: `update` is pure
    - Add the test. At each node call `update` twice and require deep-equal outputs; the input state and config are deep-equal to their deep clones taken before the call.
    - **Property 4: `update` is pure**
    - **Validates: Requirements 2.12, 12.3, 12.4**
    - Verify: `npx vitest --run tests/properties.test.ts`.

  - [ ] 8.6 Property 5: Language switch changes only the language
    - Add the test using the shadow state. The shadow is the state of the sequence with its `setLanguage` commands removed. At every node check: the node state equals the shadow except for `language`; for every other command the node's events equal the shadow's events; a `setLanguage` to the other language gives exactly one `language-changed` event and a state that differs only in `language`.
    - **Property 5: Language switch changes only the language**
    - **Validates: Requirements 12.12, 15.2, 15.3, 15.6**
    - Verify: `npx vitest --run tests/properties.test.ts`.

  - [ ] 8.7 Property 6: Snapshots hold only keys, and never the answer early
    - Add the test. Every snapshot and event survives `JSON.parse(JSON.stringify(x))` unchanged; `feedback` holds only strings and `null`; while `answerState` is `pending` or `wrong`, the serialised snapshot and all earlier events along the path do not contain the Step's Correct_Answer value (`7777.25`).
    - **Property 6: Snapshots hold only keys, and never the answer early**
    - **Validates: Requirements 8.7, 8.8, 12.2, 12.7, 13.7**
    - Verify: `npx vitest --run tests/properties.test.ts`, then `npm run typecheck`.

- [ ] 9. Final checkpoint
  - Run `npm test` from the repository root (PowerShell). It runs `typecheck` and then `vitest --run`, and must exit with code 0 with 0 failures and 0 skipped tests. Confirm `source-scan.test.ts` passes with `react.ts` present. Ask the user if anything is unclear.
  - _Requirements: 1.6, 1.7, 1.10, 18.1_

## Notes

- Property tests are not marked optional: the requirement map relies on them for coverage of R8, R9, R12 and R13. Module example tests are part of their module tasks and are not optional either. No sub-task is a pure extra, so none is marked `*`.
- 5.1 adds a temporary `validateLesson` stub that returns `[]`, because the user-approved order builds the wrapper before validation. 6.1 replaces it, and 6.2 adds the `config-invalid` factory test.
- Each task adds its own `index.ts` exports so tests can import from `skeleton`. `index.ts` never exports `react.ts`.
- `source-scan.test.ts` is placed in 5.3, right after the wrapper, so later modules are scanned from the moment they exist. 7.1 and the final checkpoint re-run it.
- No `apps/*` content is created. Only the workspace entry in the root `package.json`.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1"] },
    { "id": 3, "tasks": ["2.2"] },
    { "id": 4, "tasks": ["3.1"] },
    { "id": 5, "tasks": ["3.2"] },
    { "id": 6, "tasks": ["4.1"] },
    { "id": 7, "tasks": ["4.2"] },
    { "id": 8, "tasks": ["4.3"] },
    { "id": 9, "tasks": ["4.4"] },
    { "id": 10, "tasks": ["5.1"] },
    { "id": 11, "tasks": ["5.2"] },
    { "id": 12, "tasks": ["5.3"] },
    { "id": 13, "tasks": ["6.1"] },
    { "id": 14, "tasks": ["6.2"] },
    { "id": 15, "tasks": ["6.3"] },
    { "id": 16, "tasks": ["6.4"] },
    { "id": 17, "tasks": ["6.5"] },
    { "id": 18, "tasks": ["7.1"] },
    { "id": 19, "tasks": ["7.2"] },
    { "id": 20, "tasks": ["8.1"] },
    { "id": 21, "tasks": ["8.2"] },
    { "id": 22, "tasks": ["8.3"] },
    { "id": 23, "tasks": ["8.4"] },
    { "id": 24, "tasks": ["8.5"] },
    { "id": 25, "tasks": ["8.6"] },
    { "id": 26, "tasks": ["8.7"] }
  ]
}
```
