# Implementation Plan: physics-app

## Overview

Language: TypeScript (strict) with React 19 and TSX, as fixed by `design.md`. The plan builds `apps/physics` in this order: package wiring and typecheck, pure physics functions, plain-JSON explore data and its validators, the circuit model and the lights-out map, the circuit SVG and the CSS theme, the explore slots and the result line, the practise circuit, the app shell with hash start and title, the source scans, and last the content pack. A final checkpoint runs `npm test` and lists the hand checks.

Test tiers decide what runs before content exists (design, Decision x):
- `[static]` reads source text or config files and needs no content.
- `[fixture]` runs on fixtures from `tests/fixtures/physics.ts`.
- `[content]` needs the developer's content and is added only in the content pack group.

Conventions for every task:
- A task is done when its named test files pass and `npm run typecheck` is clean. Verify with PowerShell: `npx vitest --run tests/physics/<file>` for the named files, then `npm run typecheck`. Never use watch mode.
- The suite stays green after every task. No test fails only because content has not been supplied (R1.7, R2.13).
- Tests live in `tests/physics/`. They import App files by relative path (for example `../../apps/physics/src/physics/index`) and the Skeleton_Package only by the names `skeleton` and `skeleton/react`.
- Every test file that renders a component has `// @vitest-environment jsdom` as its first line. Files that do not render stay on the default `node` environment.
- Every new fixture and helper takes all parameters as required, with no default value and no `?` (R14.5). Existing fixtures in `tests/fixtures/arithmetic.ts` and `tests/fixtures/ui.ts` are not edited.
- Every formula test and every displayed-number test has a hand-worked example in a comment: the inputs, each step, and the expected result. The test author chooses fixture inputs. They are never taken from the content pack.
- Every property test is one plain Vitest test over an enumerated grid or a fixed-seed generator, tagged `Feature: physics-app, Property N: <title>`, passes `{ timeout: 120_000 }` as its second argument, and asserts that it checked at least one case. No property-testing library is added.
- Components and source files contain no literal user-facing text, no `style` attribute, no `fill` or `stroke` attribute with a literal colour, no browser global outside `src/browser.ts`, and no banned number call (`parseFloat`, `toFixed`, `toLocaleString`, `Math.round`, `Number(`, `Number.isFinite`, and the others of the shared scan). Every message key is written out as a string literal (Decision v).
- Comments and test text describe behaviour only. They hold no project-management note and no work-item numbering.
- No file in `/skeleton` is edited. No dependency is added except `vite` as a dev dependency of `apps/physics`.
- Design decisions are cited as (a) to (ah) and differences rows as "row N" of the design's Differences table.

## Tasks

- [x] 1. Package wiring and typecheck
  - [x] 1.1 Create the `apps/physics` package files and the start-hash parser
    - Create `apps/physics/package.json`: `name` `physics`, `private` true, `type` `module`, scripts `dev`, `build`, `preview` (plain `vite` commands), `dependencies` `skeleton` (`*`), `react` and `react-dom` with the same ranges as the root, `devDependencies` `vite` with a caret range on the installed major (read `node_modules/vite/package.json`). No other entry (row 12).
    - Create `apps/physics/vite.config.ts` with `defineConfig({ base: "./" })` and nothing else (no plugin, no `server.proxy`, no SSR option) (decision r).
    - Create `apps/physics/tsconfig.json`: `extends` `../../skeleton/tsconfig.json`, `compilerOptions` `jsx: react-jsx` and `lib: ["ES2022", "DOM"]`, `include` `["src", "problems", "i18n/*.json"]` (row 5). `vite.config.ts` is not included.
    - Create `apps/physics/index.html`: `<html lang="en">`, `<title>Haunted Hints</title>`, one root element with the id `root`, one `<script type="module" src="/src/main.tsx">`, no external `src` or `href`.
    - Create `apps/physics/src/start-hash.ts` with `LessonId` (`"l1" | "l2"`) and `startLessonId(hash)`, which returns `"l2"` only for the exact string `#lesson-2`. It imports nothing and reads no global. This is also the first file that the App tsconfig includes.
    - Run `npm install` from the root (PowerShell) so the workspace links `physics`. Confirm `node_modules/vite` stays one copy.
    - Verify: `npx tsc --noEmit -p apps/physics`.
    - _Requirements: 1.1, 1.2, 1.5, 1.9, 1.10, 1.12, 1.13, 4.16, 12.6_

  - [x] 1.2 Root `typecheck` script and `tests/physics/package-wiring.test.ts` [static]
    - Edit the root `package.json` `typecheck` script to `tsc --noEmit -p skeleton && tsc --noEmit -p skeleton/src/ui && tsc --noEmit -p apps/physics && tsc --noEmit -p tests`. Change no version of React, TypeScript or Vitest.
    - Create `tests/physics/package-wiring.test.ts` (node), first part: `apps/physics/package.json` keys (`name`, `private`, `type`, scripts) and the exact `dependencies` and `devDependencies` key sets; the `vite` range major equals the major in `node_modules/vite/package.json`; `react` and `react-dom` ranges equal the root ranges; `tsconfig.json` extends the skeleton config, sets `jsx` and `DOM`, and includes only App folders; `vite.config.ts` text has no `server.proxy` and no SSR option and sets `base: "./"`; `index.html` has exactly one root element, one module script that loads `src/main.tsx`, no external `src` or `href`, and a `<title>` equal to the product name; the root `typecheck` script text includes `-p apps/physics`; no file in `tests/physics/` writes to a path under `skeleton/` (scan for `writeFileSync`, `appendFileSync`, `rmSync`, `mkdirSync`, `renameSync`, `copyFileSync` together with a `skeleton` path); every `tests/physics/*.test.tsx` file starts with the jsdom line.
    - Use only `readFileSync`, `readdirSync` and `fileURLToPath`, because `tests/node-shims.d.ts` declares only those (and `posix`).
    - Verify: `npx vitest --run tests/physics/package-wiring.test.ts`, then `npm run typecheck`, then `npm test` from the root. All must pass with 0 failures and 0 skipped tests.
    - _Requirements: 1.6, 1.7, 1.8, 1.9, 1.10, 1.12, 1.13, 1.14, 14.1, 14.2, 14.3_

- [x] 2. Physics functions
  - [x] 2.1 Grid fixtures in `tests/fixtures/physics.ts`
    - Create the file with required-argument helpers: `GRID` (`[0.5, 1, 2, 3.3, 10, 47, 220, 1000]`), `lists(minLength, maxLength, values)`, `permutations(list)`, `seededStrings(seed, count, alphabet)` (a small deterministic generator, no library).
    - Add a test to `tests/physics/package-wiring.test.ts` that scans `tests/fixtures/physics.ts` and `tests/helpers/*.ts*` for optional parameters (`?:`) and default values in function signatures (a simple text check with in-memory bad and clean sources).
    - Create `tests/physics/fixtures.test.ts` [static]: `lists(1, 3, GRID)` has 8 + 64 + 512 = 584 entries (comment shows the sum); `permutations` of three distinct items has 6 entries; `seededStrings` gives the same output for the same seed and a different output for a different seed.
    - Verify: `npx vitest --run tests/physics/fixtures.test.ts tests/physics/package-wiring.test.ts`, then `npm run typecheck`.
    - _Requirements: 14.3, 14.4, 14.5_

  - [x] 2.2 Physics functions and `tests/physics/physics-functions.test.ts` [static]
    - Create `apps/physics/src/physics/guards.ts` with `isFiniteNumber(x)` as `typeof x === "number" && Math.abs(x) < Infinity` (decision o) and two helpers that throw a `RangeError` naming the function and the argument.
    - Create `ohm.ts` (`ohmCurrent`, `ohmVoltage`, `ohmResistance`), `resistance.ts` (`seriesResistance`, `parallelResistance`), `power.ts` (`powerFromVoltageCurrent`, `powerFromCurrentResistance`, `powerFromVoltageResistance`), `energy.ts` (`energyKwh`, `costOfEnergy`) and `index.ts` re-exporting all ten. Formulas and the `RangeError` conditions are in the design's table. No rounding, no formatting, no import from `skeleton`, React or the DOM.
    - Create `tests/physics/physics-functions.test.ts`: one hand-worked example per function in a comment (for example 6 Ω and 3 Ω in parallel give 6 × 3 ÷ (6 + 3) = 18 ÷ 9 = 2 and in series 6 + 3 = 9); each function throws `RangeError` with the function name in the message for `NaN`, `Infinity`, a resistance of 0 or less, a zero divisor and an empty list as it applies; a source-text check that the files in `src/physics/` contain none of `toFixed`, `Math.round`, `Math.floor`, `Math.ceil`, and import nothing from `skeleton`, `react` or `react-dom`.
    - Verify: `npx vitest --run tests/physics/physics-functions.test.ts`, then `npm run typecheck`.
    - _Requirements: 3.1, 3.2, 3.3, 3.6, 3.8_

  - [x] 2.3 Property 1: Series is at least the largest, parallel is at most the smallest
    - Add the test to `tests/physics/physics-functions.test.ts` over the 584 lists of `GRID`, with a relative tolerance of 1e-12.
    - **Property 1: Series is at least the largest, parallel is at most the smallest**
    - **Validates: Requirements 3.2, 3.7**
    - Verify: `npx vitest --run tests/physics/physics-functions.test.ts`.

  - [x] 2.4 Property 2: Parallel is at most series
    - Add the test over the 584 lists, with a relative tolerance of 1e-12.
    - **Property 2: Parallel is at most series**
    - **Validates: Requirements 3.2, 3.7**
    - Verify: `npx vitest --run tests/physics/physics-functions.test.ts`.

  - [x] 2.5 Property 3: Ohm round trip
    - Add the test over the 64 pairs of `GRID`: `ohmVoltage(ohmCurrent(v, r), r)` equals `v` within a relative error of 1e-12.
    - **Property 3: Ohm round trip**
    - **Validates: Requirements 3.2, 3.7**
    - Verify: `npx vitest --run tests/physics/physics-functions.test.ts`.

  - [x] 2.6 Property 4: The three power formulas agree
    - Add the test over the 64 pairs, with `i = ohmCurrent(v, r)`; the three formulas agree within a relative error of 1e-12.
    - **Property 4: The three power formulas agree**
    - **Validates: Requirements 3.2, 3.7**
    - Verify: `npx vitest --run tests/physics/physics-functions.test.ts`.

  - [x] 2.7 Property 5: Cost equals the product and is zero when a factor is zero
    - Add the test over the 512 triples and the 3 × 64 zero cases. Comment shows 100 W for 2 h at a tariff of 4 gives 100 × 2 ÷ 1000 = 0.2 kWh and 0.2 × 4 = 0.8 as the style of working (inputs chosen by the test author).
    - **Property 5: Cost equals the product and is zero when a factor is zero**
    - **Validates: Requirements 3.2, 3.7**
    - Verify: `npx vitest --run tests/physics/physics-functions.test.ts`.

  - [x] 2.8 Property 6: Equal pair is half, and order does not matter
    - Add the test over the 8 equal pairs and the 584 lists with their permutations (3,208 in total).
    - **Property 6: Equal pair is half, and order does not matter**
    - **Validates: Requirements 3.7**
    - Verify: `npx vitest --run tests/physics/physics-functions.test.ts`.

  - [x] 2.9 Property 12: Only the exact hash `#lesson-2` starts Lesson_2
    - Create `tests/physics/start-hash.test.ts` [static] with the fixed grid of the design (empty, `#`, `#lesson-1`, `#Lesson-2`, `#lesson-2 `, `lesson-2`, `#lesson-2/`, `#lesson-22`, `#lesson-2?x=1`, `##lesson-2`, `#l2`, `#lesson-2`) plus 200 strings from `seededStrings` with a fixed seed over the alphabet `#lesson-2/?x= LESON`. Only the exact string `#lesson-2` gives `"l2"`. Also assert that `start-hash.ts` has no import.
    - **Property 12: Only the exact hash `#lesson-2` starts Lesson_2**
    - **Validates: Requirements 4.14, 4.15, 4.16**
    - Verify: `npx vitest --run tests/physics/start-hash.test.ts`, then `npm run typecheck`.

- [x] 3. Explore data, validators and formulas
  - [x] 3.1 Explore types, plain-JSON check and `validateExploreData`
    - Create `apps/physics/src/explore/types.ts` with the Explore_Data types of the design (`ExpectRelation`, `ExploreQuantity`, `ExploreOption`, `ExploreOutput`, `ExploreBulb`, `ExploreCircuit`, `ExploreData`) and the `EXPLORE_IDS` constant of fixed quantity and output ids per slot.
    - Create `plain-json.ts` (`isPlainJson`: numbers, strings, booleans, `null`, arrays, plain objects; no function, no `undefined`, no class instance, no cycle) and `read-data.ts` (`validateExploreData(data, slot)` returning error paths, `readExploreData` throwing an `Error` that lists every path, `exploreKeys(data)`), with every check listed in the design's Explore_Data section: plain JSON, field shapes, id sets equal to the fixed sets with no duplicate, bulb quantity and ammeter references, option id pattern, option counts 4 and 3, `expect.kind` per slot, `summaryOutputId`, bulb counts per circuit (1 and 1, 1 and 2), at most 3 bulbs, `ammeterOutputId` equal to `l1-out-current` for `l1` and `null` for `l2`, non-empty unit strings without U+2126.
    - Add `makeExploreFixture(slot)` to `tests/fixtures/physics.ts` (required parameter): `l1` with 6 V and 3 Ω, `l2` with 6 V, 6 Ω and 6 Ω, with fixture key strings and the option layouts of the design.
    - Create `tests/physics/explore-model.test.ts` [fixture]: the fixture data passes for both slots; each failure case gives the expected path (a function value, a missing field, a wrong id set, a duplicate id, a bad option id, a wrong option count, a wrong `expect.kind`, 4 bulbs, a wrong ammeter id, a unit with U+2126); `readExploreData` throws listing the paths; `isPlainJson` cases; the Lesson option id pattern `^<slot>-opt-[1-9][0-9]*$`.
    - Verify: `npx vitest --run tests/physics/explore-model.test.ts`, then `npm run typecheck`.
    - _Requirements: 2.11, 5.1, 5.3, 5.15, 6.10, 6.11, 10.1_

  - [x] 3.2 `compute.ts` and explore formula tests
    - Create `apps/physics/src/explore/compute.ts`: `VOLTAGE_FACTOR` (2, decision i), `expectedOutputIds(slot)`, `computeExplore(slot, data)` with the before and after formulas of the design's table (`ohmCurrent`, `powerFromVoltageResistance`, `parallelResistance`). Values are never rounded.
    - Extend `tests/physics/explore-model.test.ts` [fixture] with hand-worked cases in comments: Lesson_1 with 6 V and 3 Ω gives 6 ÷ 3 = 2 A before and 12 ÷ 3 = 4 A after; Lesson_2 with two 6 Ω bulbs on 6 V gives 1 A and 6² ÷ 6 = 6 W for the first bulb before and after, and a total of 1 A before and 1 + 1 = 2 A after (the total uses `parallelResistance([6, 6])` = 3 and 6 ÷ 3 = 2). One entry per id of `expectedOutputIds`. Lesson_1 has no power output and no element of the Lesson_1 outputs uses the unit `W`.
    - Verify: `npx vitest --run tests/physics/explore-model.test.ts`, then `npm run typecheck`.
    - _Requirements: 3.9, 5.11, 5.12_

  - [x] 3.3 `outcome.ts` and outcome tests
    - Create `apps/physics/src/explore/outcome.ts`: `selectOutcome(slot, data, values)` as in decision h. `ratio` options match when after ÷ before equals `value` within a relative 1e-12. `compare` options match `same`, `less` or `greater` with a tolerance of 1e-12 × |before|. It throws an `Error` naming the slot and the count when the number of matching options is not exactly 1. It reads no hard-coded option id.
    - Extend `tests/physics/explore-model.test.ts` [fixture]: with 6 V and 3 Ω the ratio is 4 ÷ 2 = 2 and the `ratio` 2 option is selected; with two 6 Ω bulbs the first bulb's power is 6 W before and 6 W after, so the `same` option is selected; a list in which two options match throws, a list in which none match throws, in both Lessons (4 broken lists).
    - Verify: `npx vitest --run tests/physics/explore-model.test.ts`, then `npm run typecheck`.
    - _Requirements: 15.2, 15.3_

  - [x] 3.4 Property 13: The Outcome_Function picks exactly one option
    - Add the test to `tests/physics/explore-model.test.ts` [fixture]: Lesson_1 over 6 voltages (1, 3, 6, 9, 12, 230) × 6 resistances (1, 2, 3, 10, 100, 470) = 36 inputs, Lesson_2 over 4 voltages (3, 6, 12, 230) × 4 × 4 resistances (1, 6, 10, 100) = 64 inputs. Each input selects exactly one option, the `ratio` 2 option for Lesson_1 and the `same` option for Lesson_2. Plus the 2 broken option lists per Lesson, which must throw an `Error` naming the slot.
    - **Property 13: The Outcome_Function picks exactly one option**
    - **Validates: Requirements 5.11, 5.12, 15.2, 15.3**
    - Verify: `npx vitest --run tests/physics/explore-model.test.ts`.

- [x] 4. Circuit model and lights-out
  - [x] 4.1 `keys.ts`, circuit types and the lights-out map
    - Create `apps/physics/src/keys.ts`: one `as const` object `KEYS` holding the literal key names of the design's groups 1 (app), 5 (result), 6 (circuit, including `bulb-first`, `bulb-second`, `bulb-third` as a tuple `ordinal`, the state and brightness keys indexed by literal tables) and 10 (completed). Names only. No wording is written anywhere in this task. Every key is a string literal that starts with `physics.` (decision v).
    - Create `apps/physics/src/circuit/types.ts` (`BulbState`, `Brightness`, `Arrangement`, `BulbLabel`, `BulbModel`, `CircuitModel`; type imports from `skeleton` only) and `lights-out.ts` with `lightsOut(answerState)` as a `switch` over the four values with no default branch (`pending` → `dark`, `wrong` → `flicker`, `correct` → `lit`, `revealed` → `dark`).
    - Add to `tests/fixtures/physics.ts`: `collectStructuralKeys()` (every leaf of `KEYS`, the three ordinals included), `markerT(key)` (returns `"[" + key + "]"`), `physicsKeyCatalogue(keys)` (a two-language catalogue with a marker text for each key and `needs-review` Bengali entries, test text only).
    - Create `tests/physics/lights-out.test.ts` [static]: `lightsOut` gives the four fixed results; the image of the map holds all three Bulb_States; `KEYS` leaves are unique, start with `physics.` and have no Forbidden-style duplicates; `physicsKeyCatalogue(collectStructuralKeys())` passes `checkParity`.
    - Verify: `npx vitest --run tests/physics/lights-out.test.ts`, then `npm run typecheck`.
    - _Requirements: 7.1, 7.13, 9.7, 9.11_

  - [x] 4.2 `circuit-name.ts` and `tests/physics/circuit-name.test.ts` [static]
    - Create `apps/physics/src/circuit/circuit-name.ts`: `circuitAccessibleName(model, t)` joined with single spaces in the order of R6.3 (circuit name key, then for each bulb the bulb word or its ordinal, the label text or the unknown-value key, the state key, and for a `lit` bulb the brightness key; then the ammeter key and text when present). One bulb uses `KEYS.circuit.bulb`; two or three bulbs use the ordinal keys by list position; a model with more than three bulbs throws an `Error`. An unknown bulb never contributes the marker text or a number.
    - Create `tests/physics/circuit-name.test.ts` using `markerT`: one bulb has `[physics.circuit.bulb]` and no ordinal; two bulbs have the first then the second ordinal in list order; three add the third; with two or three bulbs the plain bulb key (with its closing bracket) is absent; two bulbs with equal labels give different names; the four looks of one bulb (`dark`, `flicker`, `lit` at `normal`, `lit` at `bright`) give pairwise different names in `en` and `bn` with `physicsKeyCatalogue`; an unknown bulb's name holds the unknown-value key and no marker text; the ammeter part appears only when the text is not `null`; four bulbs throw.
    - Verify: `npx vitest --run tests/physics/circuit-name.test.ts`, then `npm run typecheck`.
    - _Requirements: 6.3, 6.4, 6.5, 6.9_

  - [x] 4.3 Practise circuit model and its tests
    - Create `apps/physics/src/practise/practise-circuit-model.ts`: `CircuitTableEntry`, `CircuitTable`, `buildPractiseCircuitModel({ state, lesson, table, decimalsFor })`. It returns `null` outside the Phase `practise`; throws an `Error` naming the id when `state.problemId` is not in the table; throws naming both ids when a `givenId` is not a Given_Value of the Problem; throws naming the field when a practise field of the State is `null` (it does not use `readPractise`). Each given bulb's label is `displayNumber(given.value, decimalsFor(given.id))`, a space and the unit (the number alone when the unit is `null`), whatever the quantity (decision af). Each unknown bulb has `{ kind: "unknown" }`. Bulb ids are `<problem id>-b1`, `-b2`, `-b3`. All bulbs get `lightsOut(state.answerState)` and `normal`. `ammeterText` is always `null` (decision ad). `replayToken` is `String(state.budgetRemaining)`. It reads only `phase`, `problemId`, `answerState` and `budgetRemaining`.
    - Add to `tests/fixtures/physics.ts`: `makeFixtureCircuitCase()` (a fixture lesson with a `single` Problem with an unknown bulb, a `series` Problem with two given bulbs and a `parallel` Problem with two given bulbs, the matching circuit table, a `decimalsFor` and merged catalogues; test values only), `circuitCommands(state, lesson, otherLanguage)` and `walkCommands(state, lesson)` (the five commands of Property 7: correct answer, wrong answer, rejected text, `advance`, `setLanguage`).
    - Extend `tests/physics/lights-out.test.ts` [fixture]: `null` outside `practise`; the label text of each given bulb equals `displayNumber(given.value, decimalsFor(given.id))` plus the unit (hand-worked in a comment, with a power Given_Value as one case); an unknown bulb shows the unknown marker kind in `pending`, `wrong`, `correct` and `revealed`; `ammeterText` is `null` in every state; the model changes `replayToken` only when `budgetRemaining` changes; the error cases above; the builder does not read `feedback` or `hintLevel` (the model is deep-equal for states that differ only in those fields).
    - Verify: `npx vitest --run tests/physics/lights-out.test.ts`, then `npm run typecheck`.
    - _Requirements: 3.9, 6.10, 6.11, 6.13, 7.2, 7.3, 7.4, 7.5, 7.16, 8.9_

  - [x] 4.4 Explore circuit builder and tests
    - Create `apps/physics/src/explore/circuits.ts`: `exploreCircuitModel({ data, values, side, decimalsFor })`. Bulb labels and the ammeter text use `displayNumber` with `decimalsFor(<id>)` and the unit of the quantity or output. The `replayToken` is the constant `"static"`. The model has 1 to 3 bulbs and all bulbs are `lit`.
    - Extend `tests/physics/explore-model.test.ts` [fixture]: Lesson_1 shows 1 bulb at `normal` before and the same bulb at `bright` after, with the ammeter text equal to `displayNumber(2, d)` plus `A` before and `displayNumber(4, d)` plus `A` after (hand-worked from 6 V and 3 Ω); Lesson_2 shows 1 bulb before and 2 bulbs after, all `lit` at `normal`, and no ammeter (`ammeterText` is `null`); no model has more than 3 bulbs; the model does not depend on any Answer_State.
    - Verify: `npx vitest --run tests/physics/explore-model.test.ts`, then `npm run typecheck`.
    - _Requirements: 3.9, 5.11, 5.12, 5.13, 5.15, 6.2, 6.10_

  - [x] 4.5 Property 7: Bulb state follows the Answer_State for every Problem and reachable state
    - Add the test to `tests/physics/lights-out.test.ts` [fixture] using `walkSequences` from `tests/fixtures/arithmetic.ts` and `walkCommands`: for each Problem of the fixture case, every state reached by up to 3 commands from the five-command alphabet (5 + 25 + 125 = 155 states per Problem). In `practise` the model's bulbs all have `lightsOut(state.answerState)` and the count equals the table entry. Outside `practise` the builder returns `null`. All three Bulb_States each occur at least once over the walk, and both reveal reasons (ladder and budget end) give `dark`.
    - **Property 7: Bulb state follows the Answer_State, for every Problem and every reachable state**
    - **Validates: Requirements 6.10, 6.11, 7.1, 7.3, 7.5, 7.7, 7.12, 7.13**
    - Verify: `npx vitest --run tests/physics/lights-out.test.ts`.

- [x] 5. Circuit drawing and theme
  - [x] 5.1 `Circuit`, `Bulb`, parts and `tests/physics/circuit-render.test.tsx`
    - Every `.tsx` file in `apps/physics/src/circuit/` starts with `import type { ReactNode } from "react";` (decision ab). It uses no value import from `skeleton` or `skeleton/react`.
    - Create `layout.ts` (pure geometry, `layoutFor(arrangement, bulbCount)`), `parts.tsx` (battery with the ideal-battery label key, wires, ammeter), `bulb.tsx` (one `<g>` per bulb with the classes `hh-bulb hh-bulb--<state>`, plus `hh-bulb--bright` for a `lit` bulb at `bright`; React `key` of `<bulb id>:<replayToken>`; `aria-hidden="true"`; children per the design's four looks, so the four looks differ pairwise) and `circuit.tsx` (one `<svg>` with `role="img"` and `aria-label` from `circuitAccessibleName`). Set geometry attributes only. No `style`, no `transform`, no `fill` or `stroke` attribute. All text is a key, a Bulb_Label or an ammeter text. The unknown bulb draws the unknown-marker key's text.
    - Create `tests/physics/circuit-render.test.tsx` (jsdom) [fixture]: one `<svg>` with `role="img"` and the accessible name of the model; the bulb classes for each Bulb_State and the bright modifier; the child class sets of `dark`, `flicker`, `lit` at `normal` and `lit` at `bright` are pairwise different; every child of the svg has `aria-hidden="true"`; the name changes in the same render as the state; no `style` attribute and no `fill` or `stroke` attribute anywhere; the battery label is present; same arguments give the same `innerHTML`; the unknown bulb shows the marker text and no number; `Circuit` does not subscribe to any engine (rendered with no engine in scope).
    - Verify: `npx vitest --run tests/physics/circuit-render.test.tsx`, then `npm run typecheck`.
    - _Requirements: 6.1, 6.2, 6.3, 6.5, 6.6, 6.7, 6.8, 6.9, 6.12, 11.6, 11.7_

  - [x] 5.2 `physics.css`, `tests/helpers/css.ts` and `tests/physics/theme-css.test.ts` [static]
    - Create `apps/physics/src/physics.css` as plain CSS. On `.hh-root` define the fifteen shared Theme_Properties and the five extras (`--hh-physics-circuit-background`, `--hh-physics-bulb-outline`, `--hh-physics-bulb-glass-dark`, `--hh-physics-bulb-glass-lit`, `--hh-physics-bulb-glow`), colours as six-digit hex chosen to pass the contrast checks, `--hh-border-width` at least 2px, `--hh-font-family` a system stack with at least one Bengali-capable family ending in a generic family. Outside `.hh-root` use only `var(--hh-...)` colours, `rem`, `em` or `var(--hh-space-unit)` for sizes. Style every class of the design's class table (circuit, bulb, app layout) and the shared classes that `ui.css` leaves unstyled (`hh-result__correct`, `hh-revealed__marker`, `hh-revealed__label`, `hh-revealed__answer-label`, `hh-revealed__answer-value`, `hh-revealed__answer-unit`, `hh-worked`, and rules for `hh-result`, `hh-revealed`, `hh-revealed__prompt`, `hh-revealed__solution`, `hh-revealed__answer`). Add the rule `.hh-root input[type="radio"]:focus-visible` with `outline: 3px solid var(--hh-color-focus-ring)` and `outline-offset: 3px`. Add the flicker animation exactly as in the design (`hh-flicker`, 0.4s, `steps(1, end)`, delay 0s, 6 iterations, only the `hh-bulb__glow` opacity moves, base opacity 0), the dashed glass outline for `flicker`, and the `prefers-reduced-motion` block with `animation: none`. No `transition`, no other `@keyframes`, no `outline: none`, no `display: none`, `visibility: hidden` or `content:` on text classes, no `@font-face`, `@import` or `url(`. Do not edit `ui.css`.
    - Create `tests/helpers/css.ts` with required-argument `readTextFile(relativeUrl, base)`, `cssBlocks(css)`, `declarationsOf(body)` and `contrastRatio(foregroundHex, backgroundHex)` (comment: black on white is (1 + 0.05) ÷ (0 + 0.05) = 21).
    - Create `tests/physics/theme-css.test.ts`: the fifteen properties on `.hh-root`; hex values; the contrast checks of R10.4 and R10.5 (text, on-primary, on-secondary, muted text on background; border and focus ring at least 3; text and muted text on surface at least 4.5; bulb outline on circuit background at least 3); no literal colour outside `.hh-root`; the font stack check (a Bengali-capable family from a list in the test and a generic family); no `@font-face`, `@import` or font `url(`; no `http://` or `https://` in the file; border width at least 2px; no `outline: none` or `outline: 0` without a visible replacement; the focus rule for radio inputs with width at least 2px and offset at least 2px; flicker limits (duration at least 0.34 s, finite count, duration × count + delay at most 3 s, no `infinite`: 0.4 × 6 + 0 = 2.4 in a comment); the reduced-motion block sets `animation` to `none` for the flicker selector; `animation` and `transition` declarations only on flicker selectors, no `transition` at all, one `@keyframes`; rules exist for every shared class listed above; no `display: none`, `visibility: hidden` or `content:` on the text classes; no `px` in any `font-size`.
    - Verify: `npx vitest --run tests/physics/theme-css.test.ts`, then `npm run typecheck`.
    - _Requirements: 6.6, 7.8, 7.9, 7.10, 7.11, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7, 10.8, 10.9, 10.10, 10.11, 10.12, 11.4, 11.9_

- [x] 6. Explore slots and result line
  - [x] 6.1 `PredictionGroup` and tests
    - Create `apps/physics/src/explore/prediction-group.tsx` as in the design: `<fieldset className="hh-physics-prediction">` with a `<legend>` and, for each option, a `div` with a native radio input and a `<label htmlFor>`, one shared `name` taken from `useId`, each input id `<useId>-<option id>`, no option checked while `value` is `null`, no default selection.
    - Create `tests/physics/explore-render.test.tsx` (jsdom) [fixture], first part: `getAllByRole("radio")` count 4 and 3 for the two fixture Lessons; the group has a legend and each radio an accessible name; no radio is checked at first; choosing an option calls `onChange` with its id; changing the choice keeps only the last; options have pairwise different ids; no `a` element.
    - Verify: `npx vitest --run tests/physics/explore-render.test.tsx`, then `npm run typecheck`.
    - _Requirements: 5.3, 5.5, 5.6, 11.1, 11.2_

  - [x] 6.2 `ResultTable` and `ResultLine` and tests
    - Create `result-table.tsx` (`<table>` with the three column header keys and one row per `data.outputs` entry; each value cell is `displayNumber(value, decimalsFor(output.id))`, a space and the unit) and `result-line.tsx` (one `<p className="hh-physics-result-line">` with the spans in the design's order: predicted key, option label key, observed key, the summary output's label key (decision ae), before value and unit, the "to" key, after value and unit, the match or no-match key). The sentence is a row of parts built from keys and `displayNumber` only. `matched` is `option.id === selectOutcome(...)`.
    - Extend `tests/physics/explore-render.test.tsx` [fixture]: table rows and cells equal `displayNumber(value, decimals)` plus unit (hand-worked from 6 V and 3 Ω: 6 V and 12 V, 2 A and 4 A); the Result_Line has the parts in the design's order in `en` and `bn`, and holds the translated summary label between the observed part and the first number; the match part is chosen by the Outcome_Function (match for the `ratio` 2 option, no-match for another); the keys used by the line contain no word of the English scoring-word list (`wrong`, `incorrect`, `mistake`, `fail`, whole word, case-insensitive) in the fixture catalogue; the Bengali list is added with the content pack; every number comes from `displayNumber`.
    - Verify: `npx vitest --run tests/physics/explore-render.test.tsx`, then `npm run typecheck`.
    - _Requirements: 5.13, 5.14, 15.1, 15.4, 15.9_

  - [x] 6.3 `PredictSlot` and `ObserveSlot` and tests
    - Create `predict-slot.tsx` (the `before` circuit and the `PredictionGroup`, reading data through `readExploreData`) and `observe-slot.tsx` (in this order: the explore `Circuit` for `pressed ? "after" : "before"`, the Explore_Action `Button` from `skeleton/react`, and the Observe_Region: a `div` with `aria-live="polite"` and `aria-atomic="true"` always rendered, empty until pressed, then `ResultTable` and `ResultLine`). The circuit sits outside the Observe_Region. A `null` Prediction while pressed throws an `Error`. The press handler only calls `onPress`, so a second press changes nothing. No timer, no effect, no focus change.
    - Extend `tests/physics/explore-render.test.tsx` [fixture]: before the press the Observe_Region exists, has `aria-live="polite"` and no text, and no Result_Line exists; after one press it holds the table and one Result_Line, is the same DOM node, and `document.activeElement` is still the action button; a second press gives the same text and the same element count; with fake timers and 10 seconds advanced without a press the region stays empty and the circuit is unchanged; each option of both Lessons in turn (4 and 3) shows its own label in the Result_Line after the press; the explore circuit has no `aria-live` ancestor and no `role="img"` element is inside the region; the Lesson_1 ammeter shows `displayNumber(ohmCurrent(v, r), d)` before the press; Lesson_1 shows no `W` token and Lesson_2 shows no ammeter; a language switch keeps the Prediction, the pressed flag and the numbers and changes the text only; the pressed-with-no-Prediction case throws.
    - Verify: `npx vitest --run tests/physics/explore-render.test.tsx`, then `npm run typecheck`.
    - _Requirements: 5.7, 5.8, 5.9, 5.10, 5.13, 5.14, 5.15, 5.16, 7.15, 11.3, 15.1, 15.5, 15.6, 15.7, 15.8_

- [x] 7. Practise circuit
  - [x] 7.1 `PractiseCircuit` and its render tests
    - Create `apps/physics/src/practise/practise-circuit.tsx`: calls `useLessonEngine` and `useTranslate` from `skeleton/react`, builds the model with `buildPractiseCircuitModel`, returns `<Circuit>` or `null`. It reads no `feedback` or `hintLevel` and keeps no copy of the Answer_State or the Budget_Remaining.
    - Extend `tests/physics/circuit-render.test.tsx` [fixture] using `makeFixtureCircuitCase` and a real engine: renders nothing outside `practise`; for each of `pending`, `wrong`, `correct`, `revealed` (both reveal reasons, ladder and budget end) the bulb class and the accessible name; a new Step starts `dark` and a correct answer gives `lit`; a rejected input in `pending` keeps `dark` and in `wrong` keeps `flicker` on the same DOM node; a wrong try replaces the bulb node (two wrong tries in a row both replace it); a language switch keeps the same node; the given bulb labels equal `displayNumber(value, decimals)` plus unit; the circuit is always in the document while the phase is `practise`; no `svg` or `role="img"` element has an `aria-live` ancestor; the practise circuit holds no numeric text other than given labels and no Step answer pair while `pending`.
    - Verify: `npx vitest --run tests/physics/circuit-render.test.tsx`, then `npm run typecheck`.
    - _Requirements: 6.5, 6.13, 7.2, 7.3, 7.5, 7.6, 7.7, 7.12, 7.15, 7.16, 8.9_

  - [x] 7.2 Property 14: The bulb node is replaced exactly when the Budget_Remaining changes
    - Add the test to `tests/physics/circuit-render.test.tsx` [fixture]: for each of the 4³ = 64 sequences over {submit-correct, submit-wrong, submit-rejected, `setLanguage` to the other Language} within the first Step of a fixture Problem, with a fresh engine and one render of `PractiseCircuit` (not the App), after each command the bulb node is a different node if and only if `state.budgetRemaining` changed. Count the cases checked and assert the count is above 0.
    - **Property 14: The bulb node is replaced exactly when the Budget_Remaining changes**
    - **Validates: Requirements 7.6, 7.16**
    - Verify: `npx vitest --run tests/physics/circuit-render.test.tsx`.

- [x] 8. Checkpoint before the app shell
  - Run `npm test` from the repository root (PowerShell). It must exit with code 0, with 0 failures and 0 skipped tests. Ask the user if questions arise.

- [x] 9. App shell
  - [x] 9.1 Content types, catalogues, decimals, browser file and `tests/physics/app-wiring.test.ts`
    - Create `apps/physics/i18n/en.json` and `apps/physics/i18n/bn.json`, each holding an empty object (`{}`). No text is added here.
    - Create `apps/physics/src/content-types.ts` (`PhysicsContent`, `Session`), `catalogues.ts` (`PHYSICS_CATALOGUES` through static JSON imports cast as in `skeleton/src/i18n.ts`, `mergeOrThrow(parts)` naming each colliding key and Language, `createEngineOrThrow(lesson, catalogues, language)` throwing with the result `code` and, for `config-invalid`, each error path), `decimals.ts` (`DecimalsTable`, `makeDecimalsFor(table)` throwing an `Error` that names an unknown id) and `browser.ts` (the only file in `src/` that names `window`, `location` or `document`: `readStartHash`, `applyDocumentTitle`, `getRootElement` throwing when `#root` is absent).
    - Create `tests/physics/app-wiring.test.ts` [fixture]: `mergeOrThrow` on a collision names the key and Language and on no collision returns the merged catalogue; `createEngineOrThrow` returns an engine for a valid fixture lesson and throws with the code for an invalid one (a missing Problem list, then a missing key, and `config-invalid` listing paths); `makeDecimalsFor` returns the table value, rejects an unknown id with the id in the message, and the returned function is required-argument; the two empty catalogue files pass `checkParity` and have no key without the `physics.` prefix.
    - Verify: `npx vitest --run tests/physics/app-wiring.test.ts`, then `npm run typecheck`.
    - _Requirements: 4.10, 4.11, 8.2, 8.4, 9.1, 9.2, 9.5, 12.4, 12.5_

  - [x] 9.2 `PhysicsApp`, app fixtures and `tests/physics/app-flow.test.tsx`
    - Add to `tests/fixtures/physics.ts`: `makeFixtureContent()` (two fixture Lessons whose ids are `l1` and `l2`, fixture catalogues merged with `sharedCatalogues`, the circuit table, `decimalsFor`; with Lesson_1 holding two Problems and Lesson_2 three, using test values and marker text only) and `collectLessonKeys(lesson)`.
    - Create `tests/helpers/physics-app.tsx` with required-argument `renderPhysicsApp({ content, startHash, strict })` (returns spies for `applyTitle` and `readStartHash`), `answerStep(lesson, problemId, stepId, language)` and `driveLesson(content, slot)`.
    - Create `apps/physics/src/app.tsx` as in the design: `PhysicsApp({ content, readStartHash, applyTitle })` holding `Session`, Prediction and pressed flag in React state; `createSession(content, slot, language)`; lazy initialisers (decision c); the `useLayoutEffect` title effect (decision d); the same mounted `AppRoot`, `LanguageToggle`, the four screens and `PractisePanel` for every engine; `nextDisabled` for the predict and observe screens; `h1` with the title key; the `div.hh-physics-practise` wrapper (decision t) with `PractiseCircuit` before `PractisePanel`; the Lesson_2 `Button` in the Completed_Screen slot in Lesson_1 only. No effect moves focus, no `hashchange` listener, no storage. It imports no CSS (decision q).
    - Create `tests/physics/app-flow.test.tsx` (jsdom) [fixture]: both Lessons driven from `predict` to `completed` through the rendered App, Lesson_1 then the button to Lesson_2, in `en` and in `bn`, with no thrown error and no console error; the Lesson_2 button appears only when Lesson_1 is `completed`, creates the Lesson_2 engine with the current Language, and starts with no option chosen and Next disabled; the same DOM nodes for the root and the language buttons before and after the Lesson switch (`toBe`); exactly one phase `<section>` shows content in each Phase; Lesson_2 completed shows only the language buttons and no button in the slot (Changed in group 22: and the two Lesson switch buttons in the header); Next of predict stays disabled until a radio is chosen and Next of observe stays disabled until the action; after the switch to Lesson_2 the Prediction and pressed flag are clear; focus goes to the Predict heading after the Lesson swap, plain and inside `StrictMode` (spy on `HTMLElement.prototype.focus`); the hash cases: `#lesson-2` starts Lesson_2 in `en` with no radio checked and Next disabled, and the six non-matching hashes start Lesson_1; the reader spy is called once in a plain render and at least once under `StrictMode`, with the same start result; a `hashchange` event changes nothing; the hash is unchanged after render; no `a` element and no `href`, and the buttons in Lesson_1 predict are only the language buttons and Next (Changed in group 22: and the two Lesson switch buttons, and the mute button); `document.title` equals the English title text at first render and the Bengali text after the switch (spy on `applyTitle`, jsdom `document.title` for the real writer); a language switch in the middle of a Lesson keeps all non-language State fields, the Prediction and the pressed flag; the Language kept across the Lesson switch; `lang` on the root follows the Language; a missing catalogue text throws `MissingTranslationError` and is not caught; the practise Step shows no Correct_Answer before it is resolved.
    - Verify: `npx vitest --run tests/physics/app-flow.test.tsx`, then `npm run typecheck`.
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.13, 4.14, 4.15, 4.17, 4.18, 4.19, 5.4, 5.6, 5.16, 8.1, 8.7, 9.8, 9.9, 9.10, 9.12, 11.5, 11.10_

  - [x] 9.3 Accessibility tests: `tests/physics/a11y.test.tsx`
    - Create the file (jsdom) [fixture] rendering the fixture App: every control is a native `button`, `input`, `select` or `a` and no element has a `tabindex` above 0; the App adds no `onKeyDown`, `onKeyUp` or `onKeyPress` (source text check on `apps/physics/src`); the Prediction_Group is a `fieldset` with a `legend` and radios with names; the Explore_Action is a native button with an accessible name; heading order in each Phase starts with one `h1` and never skips a level; no `autofocus` and focus does not move on the Explore_Action press; every `svg` has `role="img"` and an accessible name and every child is `aria-hidden`; no `svg` or `role="img"` element has an `aria-live` ancestor in the observe step or in practise; the Observe_Region is the only live region the App adds; `getRootElement` returns the root element of a jsdom document and throws when it is absent; no information is carried by colour alone (the four bulb looks differ by shape and name); the keyboard route uses native element types, `disabled` and `fireEvent` on forms and buttons only.
    - Verify: `npx vitest --run tests/physics/a11y.test.tsx`, then `npm run typecheck`.
    - _Requirements: 5.7, 6.7, 7.15, 11.1, 11.2, 11.3, 11.5, 11.6, 11.7, 11.8, 12.4_

- [x] 10. Source scans
  - [x] 10.1 App scan: `tests/helpers/app-scan.ts` and `tests/physics/app-source.test.ts` [static]
    - Create `tests/helpers/app-scan.ts` with required-argument `scanAppSource(path, text, browserFilePath)` returning `<path>: <name>` or `<path>:<line>: <name>`. It imports `strip`, `specifiers`, `FORBIDDEN_GLOBALS` and `scanBannedCalls` from `tests/helpers/scan.ts` without editing that file. Rules, as in the design's scan table: an import that leaves `apps/physics` or names `skeleton/src`; hard-coded English text in `.tsx` (JSX text with a letter and `aria-label`, `title`, `alt`, `placeholder` values that are not a `physics.` key); `style=` and `.style.`; `fill` or `stroke` with hex, `rgb(`, `hsl(` or a named colour (not `currentColor`); network and storage names and `http://` or `https://` strings; `window`, `document`, `location` outside the browser file; `location.hash =` and `history`; key handlers and `autoFocus`; banned number calls; U+2126; any value import from `skeleton` or `skeleton/react` in `src/circuit/`; global `JSX.` types (not `React.JSX.`); `feedback` and `hintLevel` in `src/practise/`; `Audio(`, `<audio`, `AudioContext`; any import from `skeleton`, `react` or `react-dom` in `src/physics/`; `toFixed`, `Math.round`, `Math.floor`, `Math.ceil` in `src/physics/`.
    - Create `tests/physics/app-source.test.ts`: for each rule one in-memory bad source and one clean source, including `fill="#ff0000"` (bad), `stroke="red"` (bad), `fill="currentColor"` (clean), and a bad and a clean source for the browser-file rule; then the scan of every real `.ts`, `.tsx`, `.css`, `.json` and `.html` file under `apps/physics/`, expecting an empty list. Also read the CSS, JSON and HTML text for `http://`, `https://` and U+2126. Add a test that the existing `tests/source-scan.test.ts` and `tests/ui-source-rules.test.ts` are unchanged in what they scan (the Forbidden_Terms scan still reads only files under `skeleton/src/ui/`).
    - Fix any hit that the scan reports in files written by the earlier tasks (no literal text, no `style`, no browser global, and so on). The scan is not weakened to make a file pass.
    - Verify: `npx vitest --run tests/physics/app-source.test.ts tests/source-scan.test.ts tests/ui-source-rules.test.ts`, then `npm run typecheck`.
    - _Requirements: 1.3, 1.4, 3.1, 3.8, 5.13, 6.6, 6.8, 7.2, 7.14, 9.7, 10.1, 11.1, 11.8, 12.1, 12.2, 12.3, 12.4, 12.5, 12.7, 14.8, 14.9_

  - [x] 10.2 Planning-word scan: `tests/physics/planning-words.test.ts` [static]
    - Confirm that the root `.gitignore` holds the line `tests/private/`. It is already there, so no edit is needed. If it is missing, add it. The developer creates `tests/private/banned-words.txt` himself.
    - Create the test file. It reads the word list from `tests/private/banned-words.txt`: one word per line, case-insensitive substring match, ignoring blank lines, lines that start with `#`, and a leading byte order mark. If the file is missing, the test fails with a message that says to create it. It scans every file of `apps/physics` and `tests/physics` (not `.kiro`), skips `banned-words.txt` and `.gitignore`, and reports each hit as `<path>:<line>: <word>`. No word is written into any spec, task, test, hook or code file. The in-memory cases use made-up words: one bad source, one clean source, and one case each for a comment line, a blank line and a leading byte order mark. No existing scan under `tests/` reads `tests/private/` (design Differences, row 17). Fix any hit in earlier files.
    - Verify: `npx vitest --run tests/physics/planning-words.test.ts`.
    - _Requirements: 14.10_

- [x] 11. Content pack
  - The whole group is supplied by the developer: Problem values, answers, tolerances, wrong answers, hints, misconception messages, prediction option wording, result-line phrases, decimals, and all English and Bengali text. No task here invents a value or a wording. Each task below starts only when the developer has supplied its content. The tests in each task are added together with the content that completes the set, so the suite is green after each one.
  - `energy-1` is a house bulb on mains, so the battery assumption does not apply there. Its `assumptionKeys` lists only `physics.assumption.energy-1.1`. The other four Problems list both shared keys (R2.12, Decision ag).

  - [x] 11.1 Explore data: `problems/explore-data.ts`
    - Create `EXPLORE_L1` and `EXPLORE_L2` as plain JSON (shapes in the design's Explore_Data section, values and key names supplied by the developer, fixed ids from `EXPLORE_IDS`): 4 `ratio` options for Lesson_1 and 3 `compare` options for Lesson_2, `summaryOutputId` `l1-out-current` and `l2-out-bulb-power`, Lesson_1 ammeter `l1-out-current`, Lesson_2 ammeter `null`.
    - Extend `tests/physics/explore-model.test.ts` [content]: `validateExploreData` returns no error for both; option counts and id patterns; every circuit has at most 3 bulbs; `selectOutcome` selects exactly one option for the real quantities; extend Property 13 to also run on the real data.
    - Verify: `npx vitest --run tests/physics/explore-model.test.ts`, then `npm run typecheck`.
    - _Requirements: 2.11, 5.1, 5.3, 5.11, 5.12, 5.15, 6.10, 15.2, 15.3_

  - [x] 11.2 Problems `ohm-1`, `series-1`, `parallel-1`, `power-1`: `problems/keys.ts`, `problems/problems.ts`
    - Create `problems/keys.ts` (`ASSUMPTION_KEYS` with the two shared assumption keys, plus the per-Problem assumption key names the developer asks for) and the four Problem_Configs with ids, `problemType` values, Given_Values with units (ohm written as U+03A9), `assumptionKeys` holding both shared keys, `budget: DEMO_BUDGET`, Steps with the id patterns of R2.11, answers with units, tolerances, hint keys, misconception checks with wrong answers, and solution keys. Hint and message keys are literals (decision v).
    - Create `tests/physics/content-structure.test.ts` and `tests/physics/content-formulas.test.ts` [content], driven by one exported list of the Problems so that the fifth can be appended later: Problem fields present (R2.4); `problem.budget === DEMO_BUDGET` and no `budget: 5` in the source text; at least one check per Step; each `wrongAnswer` outside the Tolerance (`withinTolerance` from `skeleton`) and no two wrong answers of a Step within one Tolerance; `assertMisconceptionsMatch` on each Problem; unit strings contain no U+2126; id patterns; both shared assumption keys in `assumptionKeys`; a table in `content-formulas.test.ts` mapping each (Problem id, Step id) to a formula call from `src/physics/` and each (Problem id, Step id, check id) to the formula of the named mistake, with a hand-worked example of each in a comment, asserting equality within a relative error of 1e-12 and failing when a Step or check has no table entry.
    - Verify: `npx vitest --run tests/physics/content-structure.test.ts tests/physics/content-formulas.test.ts`, then `npm run typecheck`.
    - _Requirements: 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.10, 2.11, 2.12, 2.13, 3.4, 3.5_

  - [x] 11.3 Problem `energy-1`
    - Add `energy-1` (ids, units `W`, `kWh`, `₹` U+20B9 and `₹/kWh`, Steps, checks) to the Problem list, with `assumptionKeys` equal to exactly `["physics.assumption.energy-1.1"]` (neither shared key), and its entries to the formula tables.
    - Extend the tests of the previous task: the list now holds exactly the five (id, `problemType`) pairs `ohm-1`/`ohm`, `series-1`/`series`, `parallel-1`/`parallel`, `power-1`/`power`, `energy-1`/`energy` in that order; the energy, cost and tariff unit strings of `energy-1` equal exactly `kWh`, `\u20B9` and `\u20B9/kWh`; for the four other Problems both shared keys are in `assumptionKeys`, and for `energy-1` the list equals exactly `["physics.assumption.energy-1.1"]`; rendering Practise for each Problem shows the assumption texts of its own `assumptionKeys` (both shared texts for the four, only its own text and neither shared text for `energy-1`); formula-table entries for every Step and check of `energy-1`.
    - Verify: `npx vitest --run tests/physics/content-structure.test.ts tests/physics/content-formulas.test.ts`, then `npm run typecheck`.
    - _Requirements: 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.10, 2.12, 2.13, 3.4, 3.5_

  - [x] 11.4 Lessons, circuit table, decimals table and demo reference
    - Create `problems/lesson-1.ts` (id `l1`, Problems `ohm-1`, `series-1`, explore data, both shared assumption keys in the predict and observe `keys`), `problems/lesson-2.ts` (id `l2`, Problems `parallel-1`, `power-1`, `energy-1`), `problems/circuit-table.ts` (exactly the five entries of the design's table), `problems/decimals-table.ts` (an integer from 0 to 20 for every Given_Value id, Step id, ExploreQuantity id and ExploreOutput id, values supplied by the developer) and `problems/demo-reference.ts` (`DEMO_MISCONCEPTION`: Problem `parallel-1`, the Step id and check id supplied by the developer, and the resistance Given_Value ids).
    - Extend `tests/physics/content-structure.test.ts` [content]: the two Lessons hold the Problems of the Glossary in order; all ids of the whole App (Lessons, Problems, Steps, Given_Values, checks, options, quantities, outputs) are pairwise different; the Circuit_Table keys equal the five Problem ids, the bulb counts are 1, 2, 2, 1, 1, the kind and `givenId` of every bulb equal the design's table, unknown markers are on `ohm-1` and `power-1` only, each `givenId` is a Given_Value of its own Problem, and the unit of `energy-1-g1` is `W`; the Decimals_Table key set equals the set of Given_Value ids, Step ids and displayed Explore_Data ids (fails on a missing and on an extra id) and every value is an integer from 0 to 20; the demo reference points at an existing Problem, Step and check, and the resistance ids are Given_Values of that Problem; both shared assumption keys are in `predict.keys` and `observe.keys` of each Lesson.
    - Verify: `npx vitest --run tests/physics/content-structure.test.ts`, then `npm run typecheck`.
    - _Requirements: 2.1, 2.2, 2.11, 2.12, 5.2, 6.10, 6.11, 8.3, 8.5, 13.2_

  - [x] 11.5 Catalogues: `i18n/en.json` and `i18n/bn.json`, and `tests/physics/catalogue.test.ts`
    - Fill both files with every Physics_Key that the Lessons, Problems, explore data, `KEYS` (groups 1, 5, 6, 10, including the three ordinal keys, the unknown-value and unknown-marker keys, the ideal-battery label, and the title) and the Given_Value, Step, hint and misconception groups use. English text is supplied by the developer. Every Bengali entry is written as `{ text, review: "needs-review" }`. The value changes to `reviewed` only after the developer says so. Ask the developer before changing any review value, and change none in this task. Unit symbols stay the same in both Languages, digits are Western only, no U+2126.
    - Create `tests/physics/catalogue.test.ts` [content]: `checkParity` has no error; every key starts with `physics.`; none starts with `engine.` or `ui.`; every text is non-empty after trimming and has no Bengali digit; no U+2126; Bengali entries are objects with `needs-review` or `reviewed` and plain strings are rejected; `mergeCatalogues` of the shared and Physics catalogues has no `key-collision`; both Lessons build in both Languages (4 `createLessonEngine` calls, all `ok: true`); `validateLesson` on each Lesson and `checkMisconceptionKeys` on each Problem return empty lists; the hint rule check (hint 3 text differs from the solution text, hint 1 English text has no digit 0-9); the Result_Line keys contain no word of the English scoring list and no word of the Bengali list supplied by a fluent reviewer.
    - **Property 8: Every key the App uses exists in both Languages** — add it here: for every key named by a Lesson_Config (Phase_Content keys, assumption keys, Given_Value labels, Step prompt, hint and solution keys, check name and reason keys), by `exploreKeys`, and by `KEYS`, `translate` returns a non-empty text in `en` and `bn` on the Merged_Catalogue. Add the dead-key check: collect every `physics.*` string literal from `apps/physics/src` and `apps/physics/problems`, assert each is in both catalogues, and each catalogue key appears as a literal at least once.
    - **Validates: Requirements 2.8, 2.9, 6.3, 9.2, 9.5, 9.6, 9.11, 15.9**
    - Verify: `npx vitest --run tests/physics/catalogue.test.ts`, then `npm run typecheck`.
    - _Requirements: 2.8, 2.9, 2.13, 2.16, 6.3, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.11, 15.4, 15.9_

  - [x] 11.6 Content bundle and entry: `problems/content.ts`, `src/main.tsx`
    - Create `problems/content.ts` exporting `PHYSICS_CONTENT` (`lessons` by slot, the merged catalogues through `mergeOrThrow`, `circuitTable`, `decimalsFor` through `makeDecimalsFor(DECIMALS_TABLE)`). Create `src/main.tsx` as in the design: imports `skeleton/ui.css` first, then `./physics.css`, renders `PhysicsApp` inside `StrictMode` with `PHYSICS_CONTENT`, `readStartHash` and `applyDocumentTitle` into `getRootElement()`.
    - Extend `tests/physics/package-wiring.test.ts` [static]: `main.tsx` imports `skeleton/ui.css` before `./physics.css`; `app.tsx` and every component file import no CSS; `main.tsx` has no jsdom test (text checks only).
    - Extend `tests/physics/app-flow.test.tsx` [content]: the route of both Lessons from `predict` to `completed` with the real content, answering every Step with its configured answer and unit, in `en` and in `bn`, with no thrown error and no console error.
    - Verify: `npx vitest --run tests/physics/package-wiring.test.ts tests/physics/app-flow.test.tsx tests/physics/app-source.test.ts`, then `npm run typecheck`.
    - _Requirements: 1.8, 1.11, 4.12, 9.8, 12.5_

  - [x] 11.7 Content properties: `tests/physics/content-properties.test.ts` [content]
    - Create the file with the three property tests below, each over every Step or check of the real Problem_Set and each with a hand-worked example in a comment.
    - **Property 9: Decimals are valid and show each answer to its tolerance** — for every Given_Value, Step, ExploreQuantity and ExploreOutput id, `decimalsFor(id)` is an integer from 0 to 20 and `displayNumber(value, decimalsFor(id))` does not throw; for every Step, the text `displayNumber(answer.value, decimalsFor(step.id))` read back as a number is within the Step's Tolerance of `answer.value` (`withinTolerance`).
    - **Property 10: Bengali digits give the same outcome as Western digits** — for every Step, the correct answer text with Western digits, with every digit as a Bengali digit (U+09E6 to U+09EF), and with alternating digits give the same `CommandResult` and the same state through `update`, at that Step with the Step's unit.
    - **Property 11: Each misconception check shows its own name and reason, and costs one try** — for every check and each Language, submitting its `wrongAnswer` with the Step's unit gives `wrong`, the matched check id, `feedback.misconception` holding the check's `nameKey` and `reasonKey` (both translating to non-empty text), and `budgetRemaining` one lower.
    - **Validates: Requirements 3.9, 5.13, 8.2, 8.3, 8.5, 8.6, 8.7, 8.8, 2.6, 2.7, 13.4, 13.5, 14.7**
    - Verify: `npx vitest --run tests/physics/content-properties.test.ts`, then `npm run typecheck`.
    - _Requirements: 2.6, 2.7, 3.9, 5.13, 8.2, 8.3, 8.5, 8.6, 8.7, 8.8, 13.4, 13.5, 14.7_

  - [x] 11.8 Practise wiring and demo moment: `tests/physics/practise-wiring.test.tsx` and `tests/physics/demo-moment.test.tsx` [content]
    - Create `practise-wiring.test.tsx` (jsdom): `PractisePanel` receives the current engine, the Merged_Catalogue, the Lesson_Config that built the engine, and `decimalsFor`; for each Problem both shared assumption texts are in the document; the unit options are built from the config strings; typing the correct answer with all Bengali digits in `bn`, and with mixed digits, makes the Step `correct`; the App passes the typed text unchanged (spy on `submit`); while a Step is `pending` the displayed (value, unit) pairs of the practise circuit and its accessible name equal given-bulb labels and no pair equals a Step's answer pair before it is resolved, and an unknown-marker bulb still shows the marker in `correct` and `revealed`; the explore steps show no (value, unit) pair equal to a Step answer of any Problem of that Lesson before it is resolved, except where a Given_Value already shows it; the predict and observe steps show both shared assumption texts.
    - Create `demo-moment.test.tsx` (jsdom): render the whole App in `en` (starting at Lesson_2 through the hash start) and drive it to the `parallel-1` Step of `DEMO_MISCONCEPTION`; submit `seriesResistance` of the Given_Values as text with the Step's unit; assert the misconception name and reason in separate elements, the budget text going from `DEMO_BUDGET` to `DEMO_BUDGET - 1` (using the constant, no literal), both bulbs with `hh-bulb--flicker` and the translated flicker name; then submit the `parallelResistance` answer and assert both bulbs `hh-bulb--lit`, the correct text, and the budget still `DEMO_BUDGET - 1`; repeat in a fresh render with the Language switched to `bn` before the Step and assert the Bengali texts from the Merged_Catalogue. The hand-worked sequence is in a comment: `pending` and `dark`, then `wrong` and `flicker` with the budget one lower, then `correct` and `lit`.
    - Verify: `npx vitest --run tests/physics/practise-wiring.test.tsx tests/physics/demo-moment.test.tsx`, then `npm run typecheck`.
    - _Requirements: 2.12, 7.6, 7.7, 8.1, 8.7, 8.8, 8.9, 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 13.7, 13.8, 13.9, 14.7_

  - [x] 11.9 Wiring completion in `tests/physics/package-wiring.test.ts` [static]
    - Add: the property tags `Feature: physics-app, Property 1` to `Property 14` each appear in the test files, each with `120_000` as the timeout; the required-argument scan covers every new fixture and helper file; all `tests/physics/*.test.tsx` files start with the jsdom line; the existing Engine_Core and Shared_UI test files are unchanged in the working tree (`git diff --name-only` is not used in the test; the check is that no physics test imports a path that writes under `skeleton/`).
    - Verify: `npx vitest --run tests/physics/package-wiring.test.ts`, then `npm run typecheck`.
    - _Requirements: 14.4, 14.5, 14.11_

- [x] 12. Final checkpoint
  - Run `npm test` from the repository root (PowerShell). It runs `typecheck` and then `vitest --run`, and must exit with code 0, with 0 failures and 0 skipped tests, including every existing Engine_Core and Shared_UI test unchanged.
  - Hand checks for the developer, not part of `npm test` (PowerShell): `npm run build` in `apps/physics` (it must finish without error and write a static folder; a `React is not defined` failure triggers the `esbuild: { jsx: "automatic" }` fallback in `vite.config.ts`); `npm run preview` in `apps/physics`, then open the page and open it again with `#lesson-2` at the end of the address; `npm ls vite` to confirm one installed copy.
  - Ask the user if questions arise.
  - _Requirements: 1.7, 1.8, 1.13, 1.14, 14.11_

- [x] 13. Visual theme
  - Group rules (Requirement 16, design "Visual theme", decisions ai to ax, Differences rows 20 to 27). They hold for every task below:
    - Files changed: only under `apps/physics` and `tests/` (the test tree, including `tests/fixtures/physics.ts` for type-only fields). No `/skeleton` file is edited. `skeleton/theme.css` and `skeleton/src/ui/ui.css` are not edited. The CSS import order in `main.tsx` is not touched.
    - No `style` attribute, no literal user-facing text in JSX, no `fill` or `stroke` attribute with a literal colour, no `px` in any `font-size`. Looks are set by CSS classes only. Colours outside `.hh-root` come from `var(--hh-...)`.
    - No catalogue key, no catalogue text and no Bengali text is added or edited (`apps/physics/i18n/*.json` and `skeleton/i18n/*` stay as they are).
    - No new motion. No new `@keyframes`, `animation` or `transition`. The flicker keeps `hh-flicker`, 0.4s, 6 cycles, delay 0s, and its `prefers-reduced-motion` block.
    - Every task that changes an existing test names the test and the reason. A test not named stays as it is.
    - Implementation order is the order of the tasks (decision aw). 13.9 is last and cuttable. 13.10 runs even if 13.9 is cut.
    - Verify in every task: the named `npx vitest --run tests/physics/<file>` commands, then `npm run typecheck` (PowerShell, never watch mode). The whole suite stays green after each task.

  - [x] 13.1 Title: class `hh-pumpkin` on the `h1`
    - Edit `apps/physics/src/app.tsx`: render `<h1 className="hh-pumpkin">{title}</h1>`. The text stays `t(KEYS.app.title)`. Add a class only, no text (decision ai). The `hh-pumpkin` rule already exists in `skeleton/theme.css` (imported by `main.tsx`). Add no `hh-pumpkin` rule to `physics.css`, and do not apply `hh-physics-title`.
    - Create `tests/physics/visual-theme.test.tsx` (jsdom first line) [fixture], first part, using `renderPhysicsApp` from `tests/helpers/physics-app.tsx` with fixture content: in each Phase of Lesson_1 the first heading is an `h1` with the class `hh-pumpkin` and its text equals the English title marker text, and the same after switching to `bn` with the Bengali marker text.
    - Existing tests changed: none. `app-flow.test.tsx` and `a11y.test.tsx` read the `h1` by role and text only.
    - Verify: `npx vitest --run tests/physics/visual-theme.test.tsx tests/physics/app-flow.test.tsx tests/physics/a11y.test.tsx`, then `npm run typecheck`.
    - _Requirements: 16.1, 16.2, 16.3, 16.17; design decision ai_

  - [x] 13.2 Check button alignment in `physics.css`
    - Edit only `apps/physics/src/physics.css`: add the rule `.hh-root .hh-form { align-items: flex-end; }` and no other `.hh-form` property (decision aj).
    - Cause, stated in a CSS comment: `ui.css` sets `.hh-form` to `display: flex; flex-wrap: wrap; align-items: center`, and its direct flex children are two column `.hh-field` elements (label above control) and the check button. Centring puts the button level with the middle of a column, so it sits higher than the control row. `flex-end` puts the bottom of the button level with the bottom of the controls. The selector has two classes, so it wins over `.hh-form` whatever the load order.
    - No existing test reads `.hh-form` or `align-items` (a grep of `tests/` finds no match), so no existing test changes.
    - Optional new case [static] in `tests/physics/theme-css.test.ts`: find the block for `.hh-root .hh-form` and assert `align-items` equals `flex-end` and that it declares no other property. Mark this sub-item optional in the review of the task, it is not a stand-alone task.
    - Verify: `npx vitest --run tests/physics/theme-css.test.ts`, then `npm run typecheck`.
    - _Requirements: 16.1, 16.2, 16.4, 16.17; design decision aj_

  - [x] 13.3 Battery plus and minus marks
    - Edit `apps/physics/src/circuit/layout.ts`: change the signature to `layoutFor(arrangement, bulbCount, options)` with the required `LayoutOptions { idealLines: number; ammeter: boolean }` (decision au). Add to `Layout.battery` the fields `plus: { h: Segment; v: Segment }`, `minus: Segment`, `voltage: LabelSpot` and `idealLines: LabelSpot[]`, and add `wireSegments`, with `wires` built from the segments. Add the types `Segment`, `LabelSpot` and `LayoutOptions`. Keep the current positions in this task (the new placement is task 13.8). Plus mark geometry for centre `bx`, `y`: horizontal `bx - 15` to `bx - 5`, vertical `y - 5` to `y + 5` at `x = bx - 10`. Minus mark: `bx + 5` to `bx + 15`.
    - Edit `apps/physics/src/circuit/parts.tsx` and `circuit.tsx`: draw `g.hh-circuit__battery-plus` (two `line` children) and `line.hh-circuit__battery-minus` inside `g.hh-circuit__battery`, after the body, both inside the existing `aria-hidden` group. Shapes only, so no `+` or `-` character appears as JSX text (decision al). `Circuit` passes `idealLines: 1` and `ammeter: model.ammeterText !== null` for now.
    - Edit `apps/physics/src/physics.css`: style both marks with the existing `--hh-physics-bulb-outline` (class only, no new colour).
    - Existing tests changed: any call of `layoutFor` in `tests/` gets the third argument. A grep of `tests/` for `layoutFor` finds none, so none changes (confirm with `grep_search` before editing).
    - Extend `tests/physics/visual-theme.test.tsx` [fixture]: one `.hh-circuit__battery-plus` with two `line` children and one `.hh-circuit__battery-minus` in `.hh-circuit__battery`, no text node in either, and the plus has more strokes than the minus (2 against 1).
    - Verify: `npx vitest --run tests/physics/visual-theme.test.tsx tests/physics/circuit-render.test.tsx tests/physics/app-source.test.ts`, then `npm run typecheck`.
    - _Requirements: 16.1, 16.2, 16.5, 16.17; design decisions al, au_

  - [x] 13.4 Ammeter circle with the letter A
    - Create `apps/physics/src/circuit/symbols.ts` (a `.ts` file, no JSX) exporting `AMMETER_SYMBOL = "A"` (decision am). The letter is the ampere unit symbol, the same in both Languages, so it needs no catalogue key.
    - Edit `layout.ts` to return the `ammeter` part (`cx`, `cy`, `r` 13, `symbol: LabelSpot`, `reading: LabelSpot`) and, when `options.ammeter` is true, to cut the wire around the circle. Edit `parts.tsx`: render `g.hh-circuit__ammeter` (`aria-hidden`) only when `ammeterText !== null`, with `circle.hh-circuit__ammeter-body`, `text.hh-circuit__ammeter-symbol` holding `{AMMETER_SYMBOL}` (an expression, never JSX text) and `text.hh-circuit__ammeter-text` holding exactly the reading. Edit `physics.css` to style the circle and the symbol (classes, `var(--hh-physics-bulb-outline)`).
    - The accessible name is not changed: `circuitAccessibleName` still reads `ammeterText` only. The Lesson_2 explore and every practise circuit have no `hh-circuit__ammeter` element.
    - The app scan of task 10.1 stays unchanged: its JSX text rule skips `{...}` expressions and its text rules read `.tsx` files only. Do not edit `tests/helpers/app-scan.ts` or `tests/physics/app-source.test.ts`. Their real-file scan must still report an empty list.
    - Existing tests changed: none. `explore-render.test.tsx` reads `.hh-circuit__ammeter-text`, which still holds exactly the reading. `circuit-render.test.tsx` and `circuit-name.test.ts` read the `aria-label`, which is unchanged.
    - Extend `tests/physics/visual-theme.test.tsx` [fixture]: with a reading, one `circle` and the letter `A` (compared with `AMMETER_SYMBOL`, imported) and the reading text exactly equal to the model's `ammeterText`; without a reading, no `.hh-circuit__ammeter` element; the `aria-label` is equal with and without the symbol drawn (build the name from the model and compare).
    - Verify: `npx vitest --run tests/physics/visual-theme.test.tsx tests/physics/explore-render.test.tsx tests/physics/circuit-render.test.tsx tests/physics/app-source.test.ts`, then `npm run typecheck`.
    - _Requirements: 16.1, 16.2, 16.6, 16.17; design decisions am, au; Differences row 20_

  - [x] 13.5 Bulb looks: warm glow, dimmed dark, flicker unchanged
    - Edit `apps/physics/src/circuit/bulb.tsx`: add `<circle className="hh-bulb__glow" .../>` as the first child after the glass in the `lit` branch only (decision an). Keep every class string (`hh-bulb hh-bulb--dark`, `--flicker`, `--lit`, `--bright`) and every existing child class. The bulb stays a plain bulb, not a pumpkin. The Lights_Out_Map is not touched: `pending` and `revealed` are `dark`, `wrong` is `flicker`, `correct` is `lit`.
    - Edit `physics.css`: add the three colours on `.hh-root` as six-digit hex (`--hh-physics-bulb-outline-dim` `#8a7aa3`, `--hh-physics-bulb-glass-off` `#231a33`, `--hh-physics-bulb-glow-lit` `#ffb347`) and the static rules `.hh-bulb--lit .hh-bulb__glow` (glow fill, opacity 0.45) and the `.hh-bulb--dark` glass, filament and base rules from the design. Keep the base `.hh-bulb__glow { opacity: 0 }`. Do not touch the flicker rule, `@keyframes hh-flicker` or the reduced-motion block. No `animation`, `transition` or `@keyframes` is added, so reduced motion is respected because the only motion is the existing flicker.
    - Existing tests changed: none. `circuit-render.test.tsx` asserts class sets that this task keeps. The child-set difference test (four looks pairwise different) still holds because `flicker` keeps the two filament halves and `lit` keeps the filament and rays. `theme-css.test.ts` reads the base glow opacity 0, which is kept.
    - Extend `tests/physics/theme-css.test.ts` [static]: the three new properties exist on `.hh-root` as six-digit hex; contrast at least 3 for `--hh-physics-bulb-outline-dim` on `--hh-physics-circuit-background`, `--hh-physics-bulb-glass-off` against the dim outline, and `--hh-physics-bulb-glow-lit` on the circuit background (hand-worked ratios in a comment, from the design table); `.hh-bulb--lit .hh-bulb__glow` has opacity above 0; the `.hh-bulb--dark` rules exist; the flicker numbers (0.4s, 6, 0s) and the reduced-motion block are unchanged; still one `@keyframes` and no `transition`.
    - Extend `tests/physics/visual-theme.test.tsx` [fixture]: the four child-class sets (`dark`, `flicker`, `lit` normal, `lit` bright) are pairwise different, and `lit` has a `hh-bulb__glow` child while `dark` has none.
    - Verify: `npx vitest --run tests/physics/theme-css.test.ts tests/physics/visual-theme.test.tsx tests/physics/circuit-render.test.tsx tests/physics/lights-out.test.ts`, then `npm run typecheck`.
    - _Requirements: 16.1, 16.2, 16.7, 16.8, 16.17, 16.18; design decision an_

  - [x] 13.6 Assumption note below the circuit (Predict and Observe) and smaller in Practise
    - Mechanism chosen in the design (decision aq, option 3): CSS `order` plus `display: contents` on the slot, with no DOM reorder and no change to the lesson `keys`.
    - Edit `apps/physics/src/app.tsx`: wrap `PredictScreen` and `ObserveScreen` in one stable `<div className="hh-physics-explore">` (no state, no `key`). Only one of the two children renders at a time, so the node-identity test of Requirement 4 criterion 4 is unaffected.
    - Edit `physics.css` with the rules of the design (`.hh-physics-explore .hh-screen` flex column, `.hh-slot { display: contents }`, `order` values 1 circuit, 2 first two `.hh-screen__text` paragraphs at `0.875rem`, 3 the rest of the slot, 4 the Next button) and, for Practise, only the size rule `.hh-physics-practise .hh-practise > h3:nth-of-type(1) + ul { font-size: 0.875rem; }`. In Practise the list stays where `PractisePanel` prints it, and only its size changes, by CSS scoped to the practise container, as Requirement 16 criterion 9 says (Differences row 21: the design matches R16.9, no conflict remains). The visual order differs from the DOM and reading order in the explore steps (Differences row 22). The note is never hidden: no `display: none`, `visibility: hidden`, `opacity: 0` or generated content, sizes in `rem`, text colour unchanged so the contrast checks of Requirement 10 still apply.
    - Tests that check assumption position or order, read from `tests/`: none. `content-structure.test.ts` ("lists both shared assumption keys in predict and observe of each lesson") checks membership only. `content-assumptions.test.tsx` and `practise-wiring.test.tsx` check that the texts are present. `explore-render.test.tsx` checks the DOM order of the `svg`, the button and the Observe_Region, which this task keeps. So no existing test changes.
    - Add [content] cases to `tests/physics/content-structure.test.ts`: `keys[0]` and `keys[1]` of `predict` and `observe` of both Lessons equal the two shared assumption keys, in that order (the CSS depends on it).
    - Add [static] cases to `tests/physics/theme-css.test.ts`: the note rules exist, and the note selectors have no hiding declaration and no `px` font size.
    - Add a case to `tests/physics/visual-theme.test.tsx` [fixture]: in the predict and observe steps the two assumption texts are in the document and none has an ancestor with the class of a hiding rule; the explore wrapper holds exactly one screen at a time.
    - Verify: `npx vitest --run tests/physics/content-structure.test.ts tests/physics/theme-css.test.ts tests/physics/visual-theme.test.tsx tests/physics/app-flow.test.tsx tests/physics/explore-render.test.tsx`, then `npm run typecheck`.
    - _Requirements: 16.1, 16.2, 16.9, 16.17; design decision aq; Differences rows 21, 22_

  - [x] 13.7 Explore battery voltage label (item 7a)
    - Edit `apps/physics/src/explore/types.ts`: `ExploreCircuit` gets `batteryOutputId: string`. Edit `read-data.ts`: `validateExploreData` checks it is the fixed id of the slot (`l1-out-voltage` for `l1`, `l2-out-bulb-voltage` for `l2`) and is in `outputs`, reporting `$.circuits.<side>.batteryOutputId`. Edit `problems/explore-data.ts`: set it on all four circuits (decision ar). No new number is added: the label comes from outputs already in the data.
    - Edit `apps/physics/src/circuit/types.ts`: `CircuitModel` gets `batteryLabel: string | null` (ready text, so `Circuit` formats no number). Edit `explore/circuits.ts`: `batteryLabel = displayNumber(values[id][side], decimalsFor(id)) + " " + output.unit`, throwing an `Error` that names the id when the value is missing. The practise builder sets `batteryLabel: null` for now (task 13.9 fills it). Edit `parts.tsx` and `layout.ts`: draw it in `text.hh-circuit__battery-voltage` at `battery.voltage` when not `null` (decision at). It is not added to the accessible name. Style the class in `physics.css`.
    - Expected labels, from existing data only: Lesson_1 `3 V` before and `6 V` after (3 doubled by `VOLTAGE_FACTOR`, 2 × 3 = 6); Lesson_2 `6 V` before and `6 V` after (ideal battery).
    - Existing tests changed, each only for the new required fields, with the reason:
      - `tests/fixtures/physics.ts`: `makeExploreFixture` adds `batteryOutputId` on its four circuits (required field).
      - `tests/physics/circuit-render.test.tsx` (`model` helper), `tests/physics/a11y.test.tsx` (the model literal near `replayToken: "static"`), `tests/physics/circuit-name.test.ts` (`model` helper): add `batteryLabel: null` (required field of `CircuitModel`).
    - Extend `tests/physics/explore-model.test.ts` [fixture]: a valid fixture passes; a wrong or missing `batteryOutputId` reports its path; the label text equals `displayNumber(value, decimals)` plus a space and the unit, hand-worked in a comment (Lesson_1: 6 V before is the fixture voltage; after is 2 × 6 = 12 V).
    - Extend `tests/physics/visual-theme.test.tsx` [fixture] and, with the real data, [content] cases: the battery label per side for both Lessons, no accessible-name change, and the explore battery pairs (3, V), (6, V) equal no Step answer pair of the Lesson.
    - Verify: `npx vitest --run tests/physics/explore-model.test.ts tests/physics/visual-theme.test.tsx tests/physics/circuit-render.test.tsx tests/physics/a11y.test.tsx tests/physics/circuit-name.test.ts tests/physics/explore-render.test.tsx`, then `npm run typecheck`.
    - _Requirements: 16.1, 16.2, 16.10, 16.17; design decisions ar, at; Differences rows 20, 27_

  - [x] 13.8 Label size, new layout, text-width model and overlap test (item 8)
    - Label size formula (decision ao), written in a comment in `physics.css`: `F_units = ceil(16 × viewBoxWidth ÷ smallestDrawnWidth) = ceil(16 × 320 ÷ 288) = 18`, so `font-size: 1.125rem` for all five label classes (`hh-bulb__label`, `hh-circuit__battery-label`, `hh-circuit__battery-voltage`, `hh-circuit__ammeter-text`, `hh-circuit__ammeter-symbol`) in one shared declaration. The drawn widths come from `drawnA(w) = min(min(w, 768) - 72, 412)` for Predict and Observe and `drawnB(w) = min(min(w, 768) - 32, 416) - 4` for Practise, and the smallest is 288 px at 360 px wide. Add `box-sizing: border-box` to `.hh-circuit` (Differences row 24), so `max-width` applies to the border box.
    - Max-width change in `physics.css`: `.hh-circuit` `max-width: 30rem` becomes `max-width: 26rem` (416 px at a 16 px root; drawn width 416 − 4 = 412 px). Worked numbers: label ceiling `W ≤ 24 × 320 ÷ 18 = 426.67`; at the cap `18 × 412 ÷ 320 = 23.175`, about 23.2 px, at most 24; at 1366 px wide the drawing is 412 px and the label 23.2 px (the old 30rem cap gave 27 px); the minimum stays `18 × 288 ÷ 320 = 16.2`. This assumes a 16 px root font size. Existing tests that read `30rem` or `max-width`: none in `tests/`, so none changes. No `px` in any `font-size`.
    - Edit `layout.ts` to the new geometry of the design table: viewBox 320 by 228 (plus 25 per ideal-label line after the first), battery moved to the bottom wire with the voltage label and the ideal label in a column below it, series bulb labels below the bulb, parallel bulb labels above the top wire (Changed in group 22: a circuit whose bulbs have a visible name, "First bulb" and "Second bulb", has its own wider bulb positions, a name line above each resistance label, and its bottom wire, and in a parallel circuit its top wire, moved down; the unnamed positions below are unchanged), bulb x positions `40 + (i + 1) × 240 ÷ (n + 1)` (series) and `160 + 60 × i` (parallel), the ammeter on the right wire (series and single) or the left wire (parallel). `layoutFor` stays pure and throws for a bulb count outside 1 to 3.
    - Create `apps/physics/src/circuit/text-model.ts` (pure, decision ap): `textEm(text)` (space 0.3 em, Bengali base letter 0.75, Bengali vowel sign 0.3, virama and marks 0, every other character 0.6), `splitLabel(text, maxEm)` (one line, or two lines split at the one space that minimises the wider line, joined back with single spaces) and `IDEAL_MAX_EM = 10`. Edit `circuit.tsx` and `parts.tsx`: `idealLines = splitLabel(t(KEYS.circuit.batteryIdeal), IDEAL_MAX_EM).length` passed to `layoutFor`, one `tspan` per line with absolute `x` and `y`. The lines are slices of the catalogue string, so no text is added. Text anchors are set by the classes `hh-anchor--start`, `hh-anchor--middle` and `hh-anchor--end`, never by attribute. The voltage label and the ammeter reading follow the same size, anchor and overlap rules.
    - Create `tests/physics/label-fit.test.ts` [static and content]: the text model with the hand-worked widths of the design ("Ideal battery" 7.5 em, "12 Ω" 2.1 em, "100 W" 2.7 em); the size formula and the `font-size` read from `physics.css`; the three property tests with `{ timeout: 120_000 }` and a checked-count assertion.
      - **Property 15: Every circuit label is between 16 px and 24 px tall on screen** — widths 360 to 1400 (1,041) × 2 placements; at 360, `drawnA = 288`, so 18 × 288 ÷ 320 = 16.2; at the largest drawn width 412, 18 × 412 ÷ 320 = 23.175, at most 24. The test also asserts that `.hh-circuit` `max-width` is `26rem`.
      - **Property 16: No label touches a wire, a symbol or another label** — arrangement × bulb count 1 to 3 × ammeter on and off × `en` and `bn` × the real label strings (practise bulb labels, unknown marker, explore labels of both sides, voltage labels, ideal-battery text from the real catalogue) plus a three-bulb case with "12 Ω". Boxes come from `layoutFor` and the text model. Overlap is uniform in drawing units, so it is checked once per case, and the widths 360, 400, 768 and 1366 px are used for the size check. The test comment states that jsdom has no layout, so this checks the model and the real look is a hand check (task 13.10).
      - **Property 17: Splitting a label keeps its text** — 200 seeded strings (fixed seed) and `maxEm` from 1 to 12; hand-worked "Ideal battery" at `maxEm` 5 gives ["Ideal", "battery"], and one line at `maxEm` 10.
    - **Validates: Requirements 16.14, 16.15**
    - Existing tests that check label positions or sizes: none read positions or sizes. `theme-css.test.ts` checks that the label classes exist, are never hidden and use no `px`. `circuit-render.test.tsx` reads label text only. Neither changes. Edit `tests/physics/package-wiring.test.ts`: the property-tag loop runs to 17 (it ran to 14), with the reason that Properties 15 to 17 are added here (Differences row 23).
    - Verify: `npx vitest --run tests/physics/label-fit.test.ts tests/physics/theme-css.test.ts tests/physics/circuit-render.test.tsx tests/physics/visual-theme.test.tsx tests/physics/package-wiring.test.ts tests/physics/app-source.test.ts`, then `npm run typecheck`.
    - _Requirements: 16.1, 16.2, 16.14, 16.15, 16.16, 16.17; design decisions ao, ap, au, av; Differences rows 23, 24; Properties 15, 16, 17_

  - [x] 13.9 Practise battery voltage label (item 7b), LAST implementation task, cuttable
    - Cut rule (requirement 16 criterion 20): this task may be cut. It touches only `practise-circuit-model.ts` (read `state.stepId`, build the label), `circuit-table.ts` (one field per entry), one new data file `problems/battery-map.ts`, and the type line in `circuit/types.ts` (already added in 13.7). IF it needs more than that small change, THEN cut it, report the cut, and leave `batteryLabel` as `null` for every practise circuit, so that Requirement 16 criteria 12 and 13 apply to the explore circuits only. Properties 18 and the test changes below are then not made, and 13.10 still runs.
    - Create `apps/physics/problems/battery-map.ts` exporting `BATTERY_GIVEN_MAP` (Step id to Given_Value id, or `null`), the map confirmed in the design from the Step prompts and solutions (14 Steps): `ohm-1-s1` to `ohm-1-g1` (9 V); `ohm-1-s2` to `ohm-1-g3` (12 V); `series-1-s1`, `-s2`, `-s3` to `series-1-g1` (12 V); `parallel-1-s1`, `-s2`, `-s3` to `parallel-1-g1` (12 V); `power-1-s1`, `-s2` to `power-1-g1` (12 V); `power-1-s3` to `power-1-g3` (6 V); `energy-1-s1`, `-s2`, `-s3` to `null` (mains, no label). Edit `circuit-table.ts`: each entry gets `batteryGivenByStep`, the slice of the map for its Problem (decision as). `PractiseCircuit`, `PhysicsContent` and `app.tsx` are not touched.
    - Edit `practise-circuit-model.ts`: read `state.stepId`; the label is `displayNumber(given.value, decimalsFor(given.id)) + " " + given.unit`, or `null` where the map says `null`. A `stepId` missing from the entry throws an `Error` that names the Step id. A mapped id that is not a Given_Value of the same Problem throws an `Error` naming both ids. `replayToken` stays `String(state.budgetRemaining)`, so a Step change updates the label without replaying the flicker. Update the header comment of the builder to list `stepId` among the fields it reads (it still reads no `feedback` or `hintLevel`).
    - Existing tests that change, each with the reason (Requirement 16 criterion 12, design "Tests that change", Differences row 26):
      - `tests/physics/practise-wiring.test.tsx`, the test that expects the displayed circuit labels to equal the given-bulb labels: it now expects the bulb labels plus the Battery_Voltage_Label of the current Step, because the practise circuit may show that Given_Value. It reads `.hh-bulb__label` and the `aria-label`, so it does not break on its own and is extended with the battery assertion, and the unknown bulb still shows only `?` in every state.
      - `tests/physics/circuit-render.test.tsx`, the test named "while pending, the only numbers are given labels and no Step answer appears": it fails first, because `fx-series` now shows a battery voltage. It removes `.hh-circuit__battery-voltage` text before the digit check and also expects the battery label of the current Step. The reason is the new label, which is a Given_Value.
      - `tests/fixtures/physics.ts`: the four circuit tables add `batteryGivenByStep` and `fx-series` gets one Given_Value for the battery voltage (required field and fixture data). Check by running the whole `tests/physics` folder that no test that counts the givens of `fx-series` breaks, and fix only the count in the test that does, naming it in the task notes.
      - No other existing test changes.
    - Add **Property 18: The battery label follows the map and never shows an answer** to `tests/physics/label-fit.test.ts` [content]: for each of the 14 Steps and both Languages the model label equals the formatted mapped Given_Value or `null` for the three `energy-1` Steps, every mapped id is a Given_Value of its own Problem, and no battery (value, unit) pair equals a Step answer pair of the same Problem. Hand-worked: `power-1-s3` maps to `power-1-g3`, so the label is "6 V", and the `power-1` answers are 6 W, 24 Ω and 1.5 W, none equal to (6, V). Add a structure case to `tests/physics/content-structure.test.ts` [content]: the map keys equal the 14 Step ids and the `energy-1` entries are `null`. Edit `package-wiring.test.ts`: the property-tag loop runs to 18.
    - **Validates: Requirements 16.11, 16.12, 16.13**
    - Verify: `npx vitest --run tests/physics/label-fit.test.ts tests/physics/practise-wiring.test.tsx tests/physics/circuit-render.test.tsx tests/physics/content-structure.test.ts tests/physics/lights-out.test.ts tests/physics/package-wiring.test.ts`, then `npx vitest --run tests/physics`, then `npm run typecheck`.
    - _Requirements: 16.1, 16.2, 16.11, 16.12, 16.13, 16.17, 16.19, 16.20; design decisions as, at, aw; Differences rows 20, 25, 26; Property 18_

  - [x] 13.10 Final check and hand check of the preview
    - First run `npm test` from the repository root (PowerShell). It runs `typecheck` and then `vitest --run`, and must exit with code 0, with 0 failures and 0 skipped tests, including every existing Engine_Core and Shared_UI test unchanged.
    - Hand checks for the developer, not part of `npm test` (PowerShell). Run `npm run build` in `apps/physics` (it must finish without error), then `npm run preview` in `apps/physics`, and open the page. Check each line on its own, in English and in Bengali, at 400 px wide and at a laptop width (also open it with `#lesson-2` at the end of the address, and try 360 px with a classic scrollbar):
      - the title shows the pumpkin icon;
      - the check button is level with the answer box and the unit box;
      - the battery shows a plus mark and a minus mark;
      - the ammeter shows a circle with an A and the reading;
      - a lit bulb glows, a dark bulb is dimmed, a wrong answer flickers and then settles, and the flicker is off with reduced motion on;
      - the assumptions show as a small note below the circuit directly below the circuit in the Predict and Observe steps, and as small readable text in the Practise step, where the note stays where the shared panel places it;
      - the battery voltage shows `3 V` then `6 V` in Lesson_1, `6 V` in Lesson_2, and (only if 13.9 was not cut) the right voltage in each Step of the four Practise Problems and none in `energy-1`;
      - every circuit label is easy to read at 400 px, and no label touches a wire, a symbol or another label in the series and parallel circuits, with the longer Bengali ideal-battery label.
    - Report any line that fails to the developer. Do not edit code in this task. If 13.9 was cut, state that in the report, and the voltage line for Practise is skipped.
    - Ask the user if questions arise.
    - _Requirements: 16.19, 16.21; design "Hand checks" item 4_

## Notes

- Property tests are not marked optional: the requirement map relies on them, as in the other specs. Example tests are part of their module tasks. No sub-task is marked `*`.
- Requirements checked by review only, with no automated task: 2.14 (realistic values), 2.15 (one quantity per Step), the wording part of 2.16 (hint rules), 9.13 (Bengali physics terms) and the wording rule of 14.6 (hand-worked comments). The developer has reviewed the Bengali. In task 11.5 the developer will say when to set the entries to reviewed.
- Property 8, Properties 9 to 11 and the whole-set structure tests need the content pack and are added only in its group. Properties 1 to 7, 12, 13 and 14 run before it.
- The empty catalogue files created in the app shell group are filled in the content pack. Until then the app tests use fixture catalogues built from marker text.
- The banned-word list is in `tests/private/banned-words.txt` and is read by the scan in task 10.2.
- No edit is made to `/skeleton`, `vitest.config.ts` or any existing test, except the existing tests that group 13 names one by one, each with its reason.
- Group 13 (Visual theme) adds Properties 15 to 18. Property 18 belongs to task 13.9, which can be cut.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1"] },
    { "id": 3, "tasks": ["2.2"] },
    { "id": 4, "tasks": ["2.3"] },
    { "id": 5, "tasks": ["2.4"] },
    { "id": 6, "tasks": ["2.5"] },
    { "id": 7, "tasks": ["2.6"] },
    { "id": 8, "tasks": ["2.7"] },
    { "id": 9, "tasks": ["2.8"] },
    { "id": 10, "tasks": ["2.9"] },
    { "id": 11, "tasks": ["3.1"] },
    { "id": 12, "tasks": ["3.2"] },
    { "id": 13, "tasks": ["3.3"] },
    { "id": 14, "tasks": ["3.4"] },
    { "id": 15, "tasks": ["4.1"] },
    { "id": 16, "tasks": ["4.2"] },
    { "id": 17, "tasks": ["4.3"] },
    { "id": 18, "tasks": ["4.4"] },
    { "id": 19, "tasks": ["4.5"] },
    { "id": 20, "tasks": ["5.1"] },
    { "id": 21, "tasks": ["5.2"] },
    { "id": 22, "tasks": ["6.1"] },
    { "id": 23, "tasks": ["6.2"] },
    { "id": 24, "tasks": ["6.3"] },
    { "id": 25, "tasks": ["7.1"] },
    { "id": 26, "tasks": ["7.2"] },
    { "id": 27, "tasks": ["9.1"] },
    { "id": 28, "tasks": ["9.2"] },
    { "id": 29, "tasks": ["9.3"] },
    { "id": 30, "tasks": ["10.1"] },
    { "id": 31, "tasks": ["10.2"] },
    { "id": 32, "tasks": ["11.1"] },
    { "id": 33, "tasks": ["11.2"] },
    { "id": 34, "tasks": ["11.3"] },
    { "id": 35, "tasks": ["11.4"] },
    { "id": 36, "tasks": ["11.5"] },
    { "id": 37, "tasks": ["11.6"] },
    { "id": 38, "tasks": ["11.7"] },
    { "id": 39, "tasks": ["11.8"] },
    { "id": 40, "tasks": ["11.9"] },
    { "id": 41, "tasks": ["13.1"] },
    { "id": 42, "tasks": ["13.2"] },
    { "id": 43, "tasks": ["13.3"] },
    { "id": 44, "tasks": ["13.4"] },
    { "id": 45, "tasks": ["13.5"] },
    { "id": 46, "tasks": ["13.6"] },
    { "id": 47, "tasks": ["13.7"] },
    { "id": 48, "tasks": ["13.8"] },
    { "id": 49, "tasks": ["13.9"] },
    { "id": 50, "tasks": ["13.10"] }
  ]
}
```
