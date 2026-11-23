# Implementation Plan: Trade Checker App

## Overview

The work builds the pure Trade_Logic first, then the learning modules, then the Content_Pack wiring, then the Trade_UI, then the sliders. Language is TypeScript (strict, React 19, Vitest), as the design already uses TypeScript.

Conventions used in every task:

- Test commands run from the repo root in PowerShell. `npm test` runs `npm run typecheck && vitest --run`. A single file runs with `npx vitest --run tests/trade-checker/<file>.test.ts`.
- Every task leaves `npm test` green. A task that changes an existing test says so and names the reason (Requirement 11.9).
- No task writes user-facing text. A task that needs a key adds the key to the key list (`apps/trade-checker/src/trade-keys.ts`) only. The text comes from the Content_Pack in task 5.2.
- Property tests use the seeded generator `tests/trade-checker/helpers/rng.ts`, at most 2,000 cases, `{ timeout: 120_000 }`, and assert that at least one case ran. No new dependency.
- Hand-worked tests keep the working in a comment, write every expected amount as a string through `displayNumber`, and read rate values only from the Rate_File or `DEFAULT_SETTINGS` (the `rate-literals.test.ts` scan rejects them as code literals).
- Optional-part markers: **[CUT-1]** is the sliders, an optional part. **[CUT-2]** is learning mode, an optional part that is left out only if CUT-1 is also left out. **[KEEP]** marks a task inside an optional part that stays when the part is left out. The list is in the Notes.

## Tasks

- [x] 1. Package wiring and the UI folder shell
  - [x] 1.1 Wire react, react-dom, vite and the `ui` folder
    - Change `apps/trade-checker/package.json`: add dependencies `react` and `react-dom` and devDependency `vite`. Copy the version ranges from `apps/physics/package.json` exactly. Add scripts `dev` (`vite`), `build` (`vite build`), `preview` (`vite preview`).
    - Run `npm install` to regenerate `package-lock.json`. Never edit the lock by hand. If `npm install` fails, report the error and stop.
    - Create `apps/trade-checker/ui/tsconfig.json`: extends `../tsconfig.json`, `jsx` `react-jsx`, `lib` `["ES2022", "DOM"]`, includes `./**/*.ts` and `./**/*.tsx`.
    - Create `apps/trade-checker/ui/browser.ts` with `applyDocumentTitle(title)` and `getRootElement()`. It does not read the URL hash. It gives `tsc -p apps/trade-checker/ui` one input file.
    - Change root `package.json` `typecheck`: append `&& tsc --noEmit -p apps/trade-checker/ui` after `tsc --noEmit -p apps/trade-checker`.
    - Change `tests/trade-checker/package-wiring.test.ts` in this task: the test "depends only on skeleton and has no devDependencies" now expects dependencies `skeleton`, `react`, `react-dom` and devDependencies `vite`; the lock-file test "records only skeleton as a dependency of the workspace" expects the same set; add a test that the root `typecheck` script contains `-p apps/trade-checker/ui` and a test that the three scripts exist. The `tsconfig.json` tests stay unchanged.
    - Change `tests/trade-checker/source-scan.test.ts` in this task: the real-files walk and the test "reads at least one file, the Rate_File included" skip the folder `ui/` (it gets its own scan in 1.2). The in-memory cases stay unchanged. Reason: `ui/browser.ts` uses DOM globals that the Engine_Core scan rejects.
    - Confirm the Vitest and tsconfig setup against the repo (design.md "Research findings" and "Items to confirm in the first task"). Read `vitest.config.ts` and `tests/tsconfig.json`, and report whether a `.tsx` test that starts with `// @vitest-environment jsdom` and imports from `apps/trade-checker/ui` is already included by Vitest and type-checked, as the physics UI tests are. If a change to either file is needed, list the file and the reason first (Requirement 11.9) and stop for approval, because Requirement 11.8 says these files do not change.
    - Confirm the scan findings of design.md "Research findings" against the repo. Read `tests/trade-checker/rate-literals.test.ts`, `planning-words.test.ts` and `source-scan.test.ts`, and report for each one which file extensions it reads (`.ts` only, or also `.tsx`, `.json`, `.css`, `.html`) and which folders it skips (including whether `dist` is skipped). The expected answer, recorded in design.md, is: `rate-literals.test.ts` reads `.ts` and `.tsx`, `source-scan.test.ts` reads `.ts` only, `planning-words.test.ts` reads every extension, and all three skip `node_modules` and `dist`. If any scan reads `.json` or `.css`, the rule in design.md applies: catalogue text and the stylesheet hold no rate value, and `dist` is skipped or built outside the scanned folder. If the repo differs from design.md, report the difference and stop for approval.
    - Tests that must pass: `package-wiring.test.ts`, `source-scan.test.ts`, `rate-literals.test.ts`, `planning-words.test.ts`, `keys.test.ts`, then `npm test`.
    - _Requirements: 1.1, 1.2, 1.5, 1.6, 1.8, 1.10, 11.7, 11.9, 11.11_

  - [x] 1.2 Add the Trade_UI source scan
    - Create `tests/helpers/trade-app-scan.ts` (the rules of `tests/helpers/app-scan.ts` for the folder `apps/trade-checker/ui`, without editing `app-scan.ts`): no `style` attribute, no `.style` access, no inline colour, no `fetch`, no storage, no `Math.`, none of `toFixed`, `toPrecision`, `toLocaleString`, `Intl.NumberFormat`, `parseFloat`, `parseInt`, `Math.round`, `Math.floor`, `Math.ceil`, no `TODO`, no `tabindex` above 0, no hard-coded text in JSX text, `aria-label`, `title`, `alt`, `placeholder`, and no import of `skeleton/src` or of a file outside `apps/trade-checker` by relative path.
    - Create `tests/trade-checker/ui-source-scan.test.ts`: one bad and one clean in-memory case per rule, plus a real-files walk of `apps/trade-checker/ui` (`.ts` and `.tsx`).
    - Tests that must pass: `ui-source-scan.test.ts`, `npm test`.
    - _Requirements: 11.2, 11.3, 11.4, 11.10_

- [x] 2. Trade_Logic (`apps/trade-checker/src`)
  - [x] 2.1 Rounding additions
    - Change `apps/trade-checker/src/rounding.ts`: add `MAX_EXACT_WHOLE`, `compareDecimal`, `subtractDecimal`, `floorDivide`, `floorCents`, `wholeToNumber` (decimal text, unary plus, `RangeError("whole-too-large")` above the limit), `numberToCents`, `gridCentsToPrice`, `decimalPlaces`. Do not export them from `index.ts`. The existing `rounding.test.ts` stays unchanged.
    - Create `tests/trade-checker/rounding-additions.test.ts`: hand-worked floors (for example 5000 ÷ 50 = 100 and 500000 ÷ 1000 = 500 on decimals, with the working in a comment), a value just below a whole number, the 9007199254740991 limit and the next value, `floorCents` of 100.005 (10000) and of 100 (10000), `gridCentsToPrice` of 100223 (1002.23), `decimalPlaces`.
    - Tests that must pass: `rounding-additions.test.ts`, `rounding.test.ts`, `rounding-scan.test.ts`, `source-scan.test.ts`, `keys.test.ts`.
    - _Requirements: 3.4, 3.5, 3.11, 5.2, 6.1, 11.1_

  - [x] 2.2 Rule errors, types, defaults, key list, and test helpers
    - Create `apps/trade-checker/src/rule-errors.ts` (`RuleErrorCode` with 16 codes, `RuleError`, `RULE_ERROR_CODES`, `ruleKey`, `fromCostErrors`), `trade-types.ts` (`WARNING_IDS`, `WarningId`, `Thresholds`, `RawTradeInput`, `CheckedTrade`), `defaults.ts` (risk 1, thresholds 2/20/2/50/25, `STARTING_EXAMPLE`, `STARTING_SHARES_OVERRIDE`), and `trade-keys.ts` (`TRADE_UI_KEYS`, with the 16 `trade.rule.<code>` keys only for now).
    - Create `tests/trade-checker/helpers/rng.ts` (`makeRng(seed)` with `next`, `int`, `pick`) and `tests/trade-checker/helpers/trade-grid.ts` (`makeRaw(args)` with every field required, the valid position grid per Profile, the bad-value grid per field). Grid values avoid every rate value.
    - Create `tests/trade-checker/rule-errors.test.ts` (16 codes, `ruleKey`, `fromCostErrors` path mapping to `$.stop` and `$.target`, `$.buyPrice` unchanged; every mapped error has the code `value-not-finite`, which makes 2.2 the place that tests the `value-not-finite` code) and `tests/trade-checker/trade-keys.test.ts` (every key starts with `trade.`, none starts with `engine.` or `ui.`, no duplicates, no overlap with `COST_KEYS`, no key starts with `trade.run.`, `COST_KEYS` still 27).
    - Create `tests/trade-checker/defaults.test.ts`: the values of Requirements 3.1, 7.1 and 15.1.
    - Tests that must pass: the three new test files, `rate-literals.test.ts`, `source-scan.test.ts`, `keys.test.ts`.
    - This task is the one that touches the Defaults_Module (Requirement 15.8). No existing test reads a first screen, because the Trade_UI does not exist yet, so no existing test needs a change for the Starting_Example.
    - _Requirements: 2.4, 2.10, 3.1, 7.1, 10.2, 10.4, 11.5, 12.7, 15.1, 15.2, 15.8_

  - [x] 2.3 `check-trade.ts`
    - Create `apps/trade-checker/src/check-trade.ts` with `checkTrade(raw)`: never throws, never changes `raw`, collects every error in one pass in the order market, account, buy price, stop, target, ordering rules, Cost_Settings (`checkSettings`), risk percent, thresholds in `WARNING_IDS` order, shares override, win rate. Exact test for `shares-override-exceeds-account`. A threshold above 100 is invalid except `reward-multiple`.
    - Create `tests/trade-checker/check-trade.test.ts`: each code that `checkTrade` returns (all except `value-too-large` and `value-not-finite`, which makes 14 of the 16 codes) with at least one bad input and the right path, several bad inputs give all errors in order with the win-rate error last, equal arguments give equal results, a frozen input is not changed. **Property 1** (deterministic, pure, ordered) and **Property 2** (bad field gives its matching error) on the bad-value grid, tagged `Feature: trade-checker-app, Property N: <title>`.
    - `value-too-large` is tested in task 2.4 (`shares.test.ts`). `value-not-finite` is tested in task 2.2 (`fromCostErrors`) and in task 2.5 (`computePosition` with an overflowing product). Requirement 12.3 is met across tasks 2.2, 2.3, 2.4 and 2.5.
    - Tests that must pass: `check-trade.test.ts`, `source-scan.test.ts`, `rounding-scan.test.ts`.
    - _Requirements: 2.2 to 2.9, 2.12, 3.2, 3.8, 3.9, 7.2, 8.2, 12.3, 12.6_

  - [x] 2.4 `shares.ts`
    - Create `apps/trade-checker/src/shares.ts` with `computeShares` and `zeroSharesView`: `riskShares` and `affordableShares` by `floorDivide` on exact decimals, the smaller one wins, override wins when set, `value-too-large` above 9007199254740991 with path `$.account`.
    - Create `tests/trade-checker/shares.test.ts`: hand-worked example where the affordable limit is smaller, the Fixture shares (risk amount 500,000 × 1% = 5,000, per share 50, riskShares 100, affordable 500, Shares 100), zero shares with each cause and with both causes, an override is used as given, a share count above 9007199254740991 gives the code `value-too-large` with the path `$.account`. **Property 3** (both limits respected, `Shares + 1` breaks one, floors equal a BigInt reference).
    - Tests that must pass: `shares.test.ts`, `source-scan.test.ts`, `rounding-scan.test.ts`.
    - _Requirements: 2.2, 3.3, 3.4, 3.6, 3.7, 3.10, 3.11, 12.2, 12.6_

  - [x] 2.5 `position.ts` with the Fixture position part
    - Create `apps/trade-checker/src/position.ts` with `computePosition` (two `calculateCosts` calls imported from `./costs`, one per exit; `priceRisk`, `grossTargetProfit`, `netTargetProfit`, `netStopLoss`, `rMultiple`, `sellRate`, `sellFlat`, `positionValue`). No cost formula, no rate read.
    - Create `tests/trade-checker/position.test.ts`: the Fixture (India stock delivery, brokerage 0, DP charge 0, account 500,000, risk 1%, buy 1,000, stop 950, target 1,100) with the full working in a comment and the strings "100", "5000.00", "232.86", "9767.14", "1.95", "217.29", "5217.29"; `sellRate` and `sellFlat` from the Fixture (0.001037406 and 0); a US example with SEC fee and FINRA TAF (working in a comment); an India ETF example; an overflowing product (a buy price near the largest double with Shares above 1, passed straight to `computePosition`) gives the code `value-not-finite` with the path of the exit; the no-own-formula test (`vi.mock` of `apps/trade-checker/src/costs` that calls the real `calculateCosts` and records arguments and returns, then shows `atTarget` and `atStop` equal the recorded returns for the target and the stop as sell price). **Property 4** (finite, non-negative, identities, India straight-line sell side) and **Property 5** (exits are independent).
    - Tests that must pass: `position.test.ts`, `india-costs.test.ts`, `us-costs.test.ts`, `source-scan.test.ts`, `rate-literals.test.ts`.
    - _Requirements: 4.1 to 4.10, 12.1, 12.2, 12.5, 12.6, 6.2_

  - [x] 2.6 `break-even.ts`
    - Create `apps/trade-checker/src/break-even.ts` with `profitAfterCosts`, `findBreakEven` (integer-cent exponential then bisection search, limit at the least grid price at or above twice the buy price, limit price itself tested), `breakEvenWinRate`, `handBreakEven`.
    - Create `tests/trade-checker/helpers/linear-break-even.ts` (linear scan reference built on `profitAfterCosts`).
    - Create `tests/trade-checker/break-even.test.ts`: Fixture break-even 1002.23 (working in a comment: sell-side 0.1037406 × P, buy side 118.7406, P = 1002.227122, grid 1002.23); `handBreakEven` equals the found price in the Fixture; the three not-found cases (India stock and India ETF with buy 5, Shares 1, `DEFAULT_SETTINGS.indiaDpCharge`; US with buy 5, Shares 1, `usCommission` 15), confirmed against `calculateCosts` first. **Property 6** (least passing grid price) and **Property 7** (search equals linear scan on buy 5/50/500 × Shares 1/7/100 × three Profiles, profit rises over the first 5,000 grid prices with a 1e-9 drop allowed).
    - Tests that must pass: `break-even.test.ts`, `source-scan.test.ts`, `rounding-scan.test.ts`, `rate-literals.test.ts`.
    - _Requirements: 5.1 to 5.3, 5.8, 5.9, 12.1, 12.6_

  - [x] 2.7 `edge.ts` and the break-even win rate
    - Create `apps/trade-checker/src/edge.ts` with `computeEdge`.
    - Create `tests/trade-checker/edge.test.ts`: Fixture break-even win rate 5217.29417 ÷ (9767.14474 + 5217.29417) = 0.348181, string "34.82"; edge at 40% = 776.48 (working in a comment); empty win rate gives `empty`; `breakEvenWinRate` returns `unreachable` when net target profit is zero or below. **Property 8** (edge at the break-even win rate within `1e-9 × (netTargetProfit + netStopLoss)`, edge rises with the win rate).
    - Tests that must pass: `edge.test.ts`, `source-scan.test.ts`.
    - _Requirements: 5.5, 5.6, 8.3, 8.4, 12.1, 12.6_

  - [x] 2.8 `warnings.ts`
    - Create `apps/trade-checker/src/warnings.ts` with `evaluateWarnings`: Warnings 1 and 4 by `compareDecimal` cross-multiplication, Warnings 2, 3, 5 by doubles with no rounding, strict comparison, `observed` is the compared double.
    - Create `tests/trade-checker/warnings.test.ts`: the Fixture (Warnings 1, 2, 4, 5 do not fire, Warning 3 fires; observed 1%, 2.33%, 20%, 4.35% through `displayNumber`); each Warning just below, exactly at, and just above its threshold; the 2%-of-account decimal case for Warnings 1 and 4; for Warnings 2, 3, 5 the threshold set equal to the returned `observed` does not fire. **Property 9**.
    - Tests that must pass: `warnings.test.ts`, `source-scan.test.ts`, `rounding-scan.test.ts`.
    - _Requirements: 7.3 to 7.9, 12.1, 12.4, 12.6_

  - [x] 2.9 `currency.ts`
    - Create `apps/trade-checker/src/currency.ts` with `CURRENCY_SYMBOL` (₹, ₹, $), `CURRENCY_KEY` (`trade.currency.inr`, `trade.currency.usd`) and `ASSUMPTION_APPLIES(profile)`. Add the two currency keys to `trade-keys.ts`.
    - Create `tests/trade-checker/currency.test.ts`: symbols, key mapping, `ASSUMPTION_APPLIES` returns only keys that exist in `ASSUMPTIONS` (rate items whose id starts with the Profile id, plus the three rule items for their Profiles).
    - Tests that must pass: `currency.test.ts`, `trade-keys.test.ts`, `assumptions.test.ts`, `source-scan.test.ts`.
    - _Requirements: 6.7, 13.12_

  - [x] 2.10 `analyse.ts`, public exports, Starting_Example logic test
    - Create `apps/trade-checker/src/analyse.ts` with `analyseTrade(raw)` returning `invalid`, `zero-shares` or `ready` (with `winRateError` when the win rate is the only error).
    - Change `apps/trade-checker/src/index.ts`: export the public Trade_Logic names (`analyseTrade`, `checkTrade`, types, `RuleError`, `ruleKey`, `TRADE_UI_KEYS`, the defaults other than `STARTING_EXAMPLE`, `CURRENCY_*`). `STARTING_EXAMPLE` is not re-exported from `index.ts`, because the text scan would count a re-export as a read; the form state imports it from `../src/defaults`. Do not export `secFeeDollars`, `toDecimal`, or the new rounding helpers.
    - Create `tests/trade-checker/analyse.test.ts`: the Starting_Example (shares override 12) with the working from Requirement 15.6 in a comment and the strings "48.00", "18.06", "17.96", "29.94", "0.62", "2.40", "37.62", "60.00", "37.42" through `displayNumber`; all five Warnings fire; a win-rate-only error keeps outputs and Warnings and sets `winRateError`; any other error gives `invalid`; Shares zero gives `zero-shares`; `analyseTrade` equal arguments give equal results; no Trade_Logic file other than `defaults.ts` and `analyse.test.ts` reads `STARTING_EXAMPLE` (text scan of `apps/trade-checker/src`).
    - Tests that must pass: `analyse.test.ts`, `keys.test.ts`, `source-scan.test.ts`, `planning-words.test.ts`, `rate-literals.test.ts`.
    - _Requirements: 2.11, 11.7, 15.5, 15.6 (logic part), 15.7_

- [x] 3. Checkpoint A - Trade_Logic complete
  - Run `npm test`.
  - Run the stub scan (from the repo root, expect no output): `Get-ChildItem apps/trade-checker -Recurse -Include *.ts,*.tsx -File | Where-Object { $_.FullName -notmatch 'node_modules|dist' } | Select-String -CaseSensitive -Pattern 'TODO|FIXME|\bstub\b|not implemented|unimplemented'`.
  - `rate-file.test.ts` ("Rate_File has no placeholder") and `source-scan.test.ts` (TODO) must be in the passing list.
  - Confirm the Scan_Set (`source-scan.test.ts`, `rounding-scan.test.ts`, `rate-literals.test.ts`, `planning-words.test.ts`) is in the passing list with no change to its rules.
  - Confirm with `git status --short` that no file of the "must not change" list of Requirement 11.8 is modified (`apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, anything under `skeleton` or `apps/physics`).
  - Ensure all tests pass, ask the user if questions arise.
  - _Requirements: 11.8, 12.8_

- [x] 4. Learning modules (`apps/trade-checker/src/learn`)
  - [x] 4.1 [KEEP] Minimal_Lesson and the fake-catalogue helper
    - Create `apps/trade-checker/src/learn/minimal.ts` with `MINIMAL_KEYS` (`trade.minimal.predict`, `.observe`, `.explain`, `.prompt`, `.hint1`, `.hint2`, `.hint3`, `.solution`) and `buildMinimalLesson()` (one problem `minimal`, one step `minimal-step`, answer 1, unit none, tolerance 0, no misconceptions, `budget: DEMO_BUDGET`, `assumptionKeys: [SCOPE_NOTE_KEY]`). Add `MINIMAL_KEYS` to `trade-keys.ts`.
    - Create `tests/trade-checker/helpers/fake-catalogues.ts`: builds English and Bengali test catalogues from a key list (one placeholder per required `{name}`), the five `engine.message.*` keys, and the scope note key, so learn tests do not need the Content_Pack. The helper is test-only and is never shipped.
    - Create `tests/trade-checker/learn-minimal.test.ts`: the lesson passes `validateLesson` with the fake catalogues; the budget is `DEMO_BUDGET`; the source holds no literal budget.
    - Tests that must pass: `learn-minimal.test.ts`, `trade-keys.test.ts`, `source-scan.test.ts`.
    - _Requirements: 10.4, 10.9, 13.2_

  - [x] 4.2 [CUT-2] Templates and learn keys
    - Create `apps/trade-checker/src/learn/templates.ts` (`fillTemplate`, `placeholders`) and `learn/keys.ts` (`STEP_IDS`, `GIVEN_IDS`, `LEARN_START_KEY`, `LEARN_LEAVE_KEY`, `LEARN_HIDDEN_KEY`, `LEARN_UNAVAILABLE_KEY`, `promptKey`, `hintKey`, `miscNameKey`, `givenKey`, `templateKey`, `runKey`, `LEARN_STATIC_KEYS`), including the key names for `trade.learn.predict`, `.observe`, `.explain`. Change `trade-keys.ts` to include `LEARN_STATIC_KEYS`.
    - Create `tests/trade-checker/learn-templates.test.ts`: `fillTemplate` fills known names and leaves unknown `{name}` in place, `placeholders` returns sorted unique names; every learn static key starts with `trade.`; only keys under `trade.learn.template.` use that prefix; no key starts with `trade.run.`.
    - Tests that must pass: `learn-templates.test.ts`, `trade-keys.test.ts`, `source-scan.test.ts`.
    - _Requirements: 13.10, 13.11, 13.14, 13.18, 13.19_

  - [x] 4.3 [CUT-2] Run-time entries
    - Create `apps/trade-checker/src/learn/run-entries.ts`: for a ready analysis and the merged templates, build the filled English and Bengali entries under `trade.run.<step>.hint3`, `.solution`, `.misc.<id>.reason`, with exactly the placeholders of the design contract table. Values come from `displayNumber` (money 2 decimals, shares 0, `sell-rate` as `displayNumber(sellRate × 100, 6)`, `sell-flat-cost` 2 decimals). Bengali entries are `{ text, review: "needs-review" }`.
    - Create `tests/trade-checker/learn-run-entries.test.ts`: Fixture break-even values (`sell-rate` "0.103741", `sell-flat-cost` "0.00", `break-even` "1002.23") filled into fake templates built from the contract; no `{` left in any filled text in either language; Bengali entries are `needs-review`; each template uses only its allowed names.
    - Tests that must pass: `learn-run-entries.test.ts`, `source-scan.test.ts`, `rate-literals.test.ts`.
    - _Requirements: 13.10, 13.11, 13.17_

  - [x] 4.4 [CUT-2] `plan.ts`
    - Create `apps/trade-checker/src/learn/plan.ts` with `buildLearnPlan` and `PlannedStep`: steps `shares` (only when the override is empty), `price-risk`, `net-target-profit`, `break-even` (left out when the search is not-found or `handBreakEven` is null or off by more than 0.005), the givens, `decimalsFor`, units (currency symbol, `null` for shares), absolute tolerances (0 for shares, 0.005 for money), `assumptionKeys` (scope note plus `ASSUMPTION_APPLIES`), `budget: DEMO_BUDGET`. Misconception checks per the design table, computed with `calculateCosts`; a check is dropped when within tolerance of the correct answer, within tolerance of an earlier kept check, or not holdable.
    - Create `tests/trade-checker/learn-plan.test.ts`: Fixture plan with a hand-worked comment (`costed-on-buy-price` wrong answer 1,000 + 222.4812 ÷ 100 = 1002.224812, gap to 1002.23 is 0.005188, so it is kept); a zero-cost position drops the overlapping checks (13.8); a US position drops the break-even step when the hand formula is off; each misconception shows its named misconception for its wrong answer (`checkAnswer` and `assertMisconceptionsMatch`); a full hint-ladder run on one position through `createLessonEngine`; **Property 10** (valid lesson against the fake catalogues, answers equal the outputs, shares step iff override empty, kept checks outside tolerance, at least one kept break-even step per Profile on the grid).
    - Tests that must pass: `learn-plan.test.ts`, `source-scan.test.ts`, `rate-literals.test.ts`.
    - _Requirements: 13.1 to 13.9, 13.12, 13.13, 13.16_

  - [x] 4.5 [CUT-2] `hiding.ts`
    - Create `apps/trade-checker/src/learn/hiding.ts` with `hiddenTexts(steps, state)`: all answer texts before the practise phase, the texts of `unresolved` steps in practise, none at `completed`.
    - Create `tests/trade-checker/learn-hiding.test.ts`: **Property 12** over every phase and `stepStatus` combination on the position grid; a resolved step is not hidden.
    - Tests that must pass: `learn-hiding.test.ts`, `source-scan.test.ts`.
    - _Requirements: 13.19_

- [x] 5. Content_Pack wiring
  - [x] 5.1 Key inventory
    - Change `apps/trade-checker/src/trade-keys.ts`: add the remaining key families of the design "Catalogue key families" table that the UI tasks use (app, field labels, market, shares, outputs, rounding, break-even, warnings, thresholds, edge, assumptions status/kind/unit/no-source, example, slider, notes). Key names only, no text.
    - Change `tests/trade-checker/trade-keys.test.ts`: add counts for `trade.rule.*` (16), `trade.market.*` (3), `trade.warning.*` (5), `trade.unit.*` (every member of the `Unit` union), `trade.rate-status.*` (3), `trade.assumption-kind.*` (2).
    - Tests that must pass: `trade-keys.test.ts`, `keys.test.ts`.
    - The task result MUST end with the complete key list, grouped by family, printed in the result so it can be handed to the supplier of the text. It holds: every key in `TRADE_UI_KEYS` (grouped by the families of the design table, with the learn static keys, Learn_Templates, and Minimal_Lesson keys as their own groups), every `COST_KEYS` key (27), `trade.scope-note`, and, for every template key (each Learn_Template and each `trade.warning.<id>` key), the placeholder names it may use (from the design placeholder contract table; `{observed}` and `{threshold}` for the warning keys). Print the list from the key arrays (for example with a throwaway `npx tsx` or Vitest run that is not saved in the repo), and do not write any text for a key.
    - _Requirements: 6.7, 9.6, 10.2, 10.4, 10.8_

  - [x] 5.2 Catalogue files from the Content_Pack
    - Create `apps/trade-checker/i18n/en.json` and `apps/trade-checker/i18n/bn.json` with the 27 `COST_KEYS`, `TRADE_UI_KEYS` and `trade.scope-note`. The text for all 27 `COST_KEYS` also comes from the Content_Pack. Kiro writes no text of its own, for any key: it copies only text that the Content_Pack supplies. Bengali entries are `{ "text": "...", "review": "needs-review" }`. Keys with no Content_Pack text are listed as missing in the task result, and the task does not finish until the list is empty.
    - Create `tests/trade-checker/catalogues.test.ts`: `checkParity`, every `COST_KEYS` and `TRADE_UI_KEYS` key present and non-empty in both files, no `engine.` or `ui.` keys, `mergeCatalogues` with the shared catalogue has no `key-collision`, Bengali entries listed by `needsReviewKeys`, Western digits only, same `{name}` set per key in English and Bengali, currency keys equal ₹, ₹ and $ in both languages, `trade.scope-note` present.
    - Tests that must pass: `catalogues.test.ts`, `planning-words.test.ts`, `catalogue-parity.test.ts`, `npm test`.
    - _Requirements: 1.3, 9.1, 10.1 to 10.8, 11.6, 11.7_

  - [x] 5.3 Advice-phrase scan
    - Create `tests/helpers/advice-phrases.ts` (the twelve phrases and the three allowed labels) and `tests/trade-checker/advice-phrases.test.ts`: one bad and one clean in-memory case per phrase, one clean case per allowed label, and a scan of the English static catalogue without regard to letter case.
    - Tests that must pass: `advice-phrases.test.ts`.
    - _Requirements: 7.13, 9.9, 12.9_

  - [x] 5.4 [CUT-2] Real-text checks for the learning entries
    - Create `tests/trade-checker/learn-real-text.test.ts`: on the position grid for every Profile, with and without a shares override, merge the real catalogues with the run-time entries (no `key-collision`), run `validateLesson` on every plan, check every Run_Time_Entry has both languages with no `{` left and Bengali `needs-review`, check the Learn_Templates hold the same `{name}` set in both languages, and check that no step's hint 1, hint 2, or hint 3 text contains that step's displayed answer as a whole number token and that hint 1 and hint 2 hold no digit. The position grid is chosen so that no placeholder value in a hint 3 equals that step's displayed answer. If the test finds such a position, change the grid position, not the rule.
    - Change `tests/trade-checker/advice-phrases.test.ts`: also scan the English run-time entries on the same grid. Property 11 runs here on the real texts.
    - Tests that must pass: `learn-real-text.test.ts`, `advice-phrases.test.ts`, `learn-plan.test.ts`.
    - _Requirements: 12.9, 13.9, 13.10, 13.13, 13.17_

- [x] 6. Trade_UI core (`apps/trade-checker/ui`)
  - [x] 6.1 App shell, catalogues, and the always-present engine
    - Create `apps/trade-checker/index.html`, `apps/trade-checker/vite.config.ts` (with the `skeleton/theme.css` alias, as `apps/physics/vite.config.ts`), `ui/main.tsx`, `ui/catalogues.ts` (`STATIC_CATALOGUES`, `mergeWithRun`), `ui/session.ts` (`Session`, `learnKey`, `createSession` that builds the Minimal_Lesson engine for any analysis for now), `ui/trade-app.tsx` (title, `LanguageToggle`, engine in state), and `ui/trade-checker.css` (plain CSS, `--hh-*` properties, reduced-motion block for any animation).
    - Create `tests/trade-checker/ui-shell.test.tsx` (first line `// @vitest-environment jsdom`): the app renders; the language toggle switches English and Bengali with an invalid position; no network call, no storage use; the hash is ignored.
    - The Halloween theme appears in the stylesheet only and never changes the maths (Requirement 13.15, styling part).
    - Tests that must pass: `ui-shell.test.tsx`, `ui-source-scan.test.ts`, `planning-words.test.ts`, `npm test`.
    - Last step: from PowerShell, run `npm run build` with the working directory `apps/trade-checker` (the `build` script, `vite build`, defined in task 1.1). Confirm it exits with code 0 (`$LASTEXITCODE` is 0) and writes the `apps/trade-checker/dist` folder. If it fails, fix the Vite setup before the task ends. Then run `npm test` again from the repo root and confirm it is still green.
    - _Requirements: 1.3, 1.4, 1.7, 1.9, 1.10, 10.1, 10.9, 10.10, 11.10, 13.15_

  - [x] 6.2 Form state, field reading, number formatter
    - Create `ui/form-state.ts` (`FormState`, `initialForm()` from `STARTING_EXAMPLE` and defaults, reducer with `edit`, `reset`, `touched` logic: a language change is not an edit), `ui/read-field.ts` (`toRaw(form)` using `parseAnswer`; empty required field gives `NaN`, empty optional field gives `null`), and `ui/display.ts` (`createFormatter(hidden, hiddenLabel)` returning `fmt(value, decimals)` through `displayNumber`).
    - Create `tests/trade-checker/ui-form-state.test.tsx`: Bengali digits converted to 0-9 before checking, the starting values, `touched` rules, reset restores every input of Requirement 15.4 and keeps the language, `fmt` with an empty set returns the plain display text, `fmt` with a matching text returns the hidden label.
    - Tests that must pass: `ui-form-state.test.tsx`, `ui-source-scan.test.ts`.
    - _Requirements: 2.1, 2.3, 6.3, 6.4, 6.8, 15.3, 15.4_

  - [x] 6.3 Inputs, Cost_Settings, thresholds, rule errors
    - Create `ui/fields.tsx` (`NumberField`, `SelectField`: visible label, `aria-invalid`, `aria-describedby`), `ui/position-inputs.tsx` (market, account, buy price, stop, target, shares override, risk percent), `ui/settings-panel.tsx` (three Cost_Settings, five thresholds). Change `ui/trade-app.tsx`: put them inside one `<fieldset>`, run `analyseTrade`, show `trade.rule.<code>` next to each input named by the path, show no output while a non-win-rate error exists, show the zero-shares message with its causes.
    - Create `tests/trade-checker/ui-inputs.test.tsx`: every input has a linked visible label; a bad input sets `aria-invalid` and `aria-describedby` and both are removed when it clears; the error text is the key text; no outputs while an error exists; the three market choices; Cost_Settings start at `DEFAULT_SETTINGS`; a language change keeps every input value.
    - Tests that must pass: `ui-inputs.test.tsx`, `ui-source-scan.test.ts`.
    - _Requirements: 2.1, 2.10, 2.11, 3.6, 3.10, 10.10, 16.1, 16.2_

  - [x] 6.4 Outputs, charge lines, notes
    - Create `ui/outputs-panel.tsx`, `ui/charges-table.tsx` (`chargeKey`, `TOTAL_KEYS`), `ui/notes-panel.tsx` (scope note, 1R definition, two-exits statement, rounding statements, India no-rounding note). Change `ui/trade-app.tsx` to show them for a `ready` analysis, with the currency symbol from `CURRENCY_KEY`.
    - Create `tests/trade-checker/ui-outputs.test.tsx`: Fixture shown strings "100", "5000.00", "232.86", "9767.14", "1.95", "217.29", "5217.29" (account and settings set through the inputs); each charge line shows its name key and amount; the scope note, the 1R text and the rounding statements are present; no output text uses a banned number call (the scan covers this).
    - Tests that must pass: `ui-outputs.test.tsx`, `ui-source-scan.test.ts`.
    - _Requirements: 4.4, 4.11, 6.4 to 6.7, 9.1, 9.2, 9.8_

  - [x] 6.5 Break-even panel and Tombstones
    - Create `ui/break-even-panel.tsx` (price, grid note, India tick note, break-even win rate and its assumption, not-found and unreachable messages) and `ui/warnings-panel.tsx` (one Tombstone per fired Warning with name, observed value, threshold, and the exit statement). Add the Tombstone shape cue to `ui/trade-checker.css`. Change `ui/trade-app.tsx` to show both.
    - Create `tests/trade-checker/ui-warnings.test.tsx`: on load (Starting_Example) five Tombstones show with the strings "48.00", "18.06", "17.96", "29.94", "0.62", "2.40", "37.62", "60.00", "37.42" present; a Warning that has not fired shows no Tombstone; the Fixture shows only the reward-multiple Tombstone and "1002.23" and "34.82"; the tick note shows for `india-stock-delivery` only; the not-found message shows for the buy 5 / Shares 1 case.
    - Tests that must pass: `ui-warnings.test.tsx`, `ui-source-scan.test.ts`.
    - The Tombstone styling is only a shape cue and does not change any Warning content or logic: `ui-warnings.test.tsx` also checks that the Tombstone text holds the name, observed value, and threshold with no reliance on class names (Requirement 7.12).
    - _Requirements: 5.4, 5.7, 5.10, 7.10, 7.11, 7.12, 7.14, 15.5, 15.6, 16.3_

  - [x] 6.6 Edge panel
    - Create `ui/edge-panel.tsx`: the win-rate input (only here, outside the fieldset), the prompt while empty, the edge value, the two assumption statements. Change `ui/trade-app.tsx` to show it and to show a win-rate-only error next to the input while keeping outputs.
    - Create `tests/trade-checker/ui-edge.test.tsx`: empty win rate shows the prompt and no value; 40% on the Fixture shows "776.48"; a bad win rate shows only its error, outputs and Tombstones stay; the win-rate input appears exactly once.
    - Tests that must pass: `ui-edge.test.tsx`, `ui-source-scan.test.ts`.
    - _Requirements: 2.11, 8.1 to 8.6_

  - [x] 6.7 Assumptions list
    - Create `ui/assumptions-list.tsx`: every `ASSUMPTIONS` item in list order; for rate items, `value`, `unit`, `status`, `source`, `sourceUrl`, `verifiedOn` read from `RATE_ENTRIES` at run time; unit, status and kind through catalogue keys; links for `sourceUrl`, the `trade.assumption.no-source` text for `null`. Change `ui/trade-app.tsx` to show it.
    - Create `tests/trade-checker/ui-assumptions.test.tsx`: item order equals `ASSUMPTIONS`; each rate value shown equals the `RATE_ENTRIES` value through `displayNumber`; a link for each non-null URL; the no-source text for a null URL; the same list in Bengali.
    - Tests that must pass: `ui-assumptions.test.tsx`, `ui-source-scan.test.ts`, `rate-literals.test.ts`.
    - _Requirements: 9.3 to 9.7_

  - [x] 6.8 Starting example label, reset, layout and accessibility
    - Create the example label and reset button in `ui/trade-app.tsx` (inside the fieldset). Finish the layout order of the design (the eight sections that exist now, DOM order equals visual order; the learn panel slot comes in task 8.1), the stylesheet reduced-motion block, and the focus rule (the toggle node keeps focus after a language change).
    - Create `tests/trade-checker/ui-example-a11y.test.tsx`: the label shows on load, goes away after one input change, stays after a language change, shows again after reset; reset restores every input and keeps the language; the layout sections that exist at this point are in DOM order (eight sections: title and toggle, example label, fieldset, errors and zero-shares message, outputs and charge tables with break-even, Tombstones, edge panel, notes with assumptions list; the learn panel does not exist yet and is added in task 8.1); no `tabindex` above 0; `document.activeElement` is the toggle after a language change.
    - Create `tests/trade-checker/ui-css.test.ts`: a stylesheet with `animation`, `transition` or `@keyframes` also holds `@media (prefers-reduced-motion: reduce)`; the stylesheet has no order or reverse-direction rules.
    - Tests that must pass: `ui-example-a11y.test.tsx`, `ui-css.test.ts`, `ui-source-scan.test.ts`.
    - _Requirements: 15.3, 15.4, 15.6, 16.5, 16.6, 16.7_

- [x] 7. Checkpoint B - Trade_UI core complete
  - Run `npm test`.
  - Run the stub scan from Checkpoint A (expect no output).
  - Run the app's build script from PowerShell: `npm run build` with the working directory `apps/trade-checker` (`vite build`, defined in task 1.1). Confirm it exits with code 0 (`$LASTEXITCODE` is 0) and writes the `apps/trade-checker/dist` folder.
  - The Hand_Check of `requirements.md` (five checks, which cover Requirements 16.3 to 16.7 and the environment of 16.8) is run by a person before release and is not part of this task list.
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. [CUT-2] Learning mode in the UI
  - [x] 8.1 [CUT-2] Session, Start and Leave, locking
    - Change `ui/session.ts`: `createSession` builds the plan with `buildLearnPlan`, merges the run entries, creates the engine, and falls back to the Minimal_Lesson on any merge or engine error. Create `ui/learn-panel.tsx` (Start, Leave, the shared phase screens, `PractisePanel`, unavailable message). Change `ui/trade-app.tsx`: place the learn panel in its slot of the design layout (section 8, after the edge panel and before the notes), and extend the DOM-order test of `ui-example-a11y.test.tsx` to the full nine sections. `started` derived from mode and engine state; rebuild on Start, Leave and learning-input change, not on problem end and not while started; set the fieldset `disabled` and the win-rate input `disabled` while started; language toggle never disabled.
    - Create `tests/trade-checker/ui-learn.test.tsx`: the engine is not rebuilt while started; it is rebuilt on Start, Leave and a learning-input change; controls disabled while started (reset button through the fieldset, win-rate input directly) and enabled when the problem ends; Start disabled for an invalid position or zero Shares, with the Minimal_Lesson active and the language toggle still working.
    - Tests that must pass: `ui-learn.test.tsx`, `ui-shell.test.tsx`, `ui-example-a11y.test.tsx` (now with nine sections in DOM order).
    - _Requirements: 10.9, 13.1, 13.3, 13.14, 13.18, 15.4, 16.5_

  - [x] 8.2 [CUT-2] Hiding unresolved answers and the ladder run
    - Change `ui/trade-app.tsx`: while started, `fmt` hides every number whose text equals an unresolved step answer (outputs, charge lines, break-even panel, Tombstone observed values, edge value), through `hiddenTexts`. Input boxes and thresholds are not hidden.
    - Create `tests/trade-checker/ui-learn-hiding.test.tsx`: for one position per Profile, the displayed correct answer of an unresolved step appears nowhere in the rendered text and the hidden label shows in its place; after the step is resolved the value shows again; a full ladder run (wrong, hint 1, wrong, hint 2, wrong, hint 3, wrong, step shown) runs through the rendered panel.
    - Tests that must pass: `ui-learn-hiding.test.tsx`, `ui-learn.test.tsx`, `ui-source-scan.test.ts`.
    - _Requirements: 13.1, 13.16, 13.19_

- [x] 9. [CUT-1] Live sliders
  - [x] 9.1 [CUT-1] Stop and target sliders
    - Create `ui/sliders.tsx`: stop slider from 1 cent to the greatest grid price below the buy price, target slider from the least grid price above the buy price to the search limit, step 1 (whole cents), each paired with its text input, visible label, value shown through `displayNumber`, disabled with a reason key when the buy price is invalid or the range is empty. Slider value to text through `gridCentsToPrice`. Change `ui/trade-app.tsx` to place both sliders inside the fieldset and to count a slider move as an input change. Add the slider keys to `trade-keys.ts` and to the catalogues from the Content_Pack.
    - Create `tests/trade-checker/ui-sliders.test.tsx`: moving the stop slider one step gives the same outputs as typing the same stop (same for the target); a typed shares override stays unchanged and formula Shares is recomputed; sliders disabled without a valid buy price and while a Learning_Problem has started; the stylesheet has no inline style for sliders.
    - Tests that must pass: `ui-sliders.test.tsx`, `catalogues.test.ts`, `trade-keys.test.ts`, `ui-source-scan.test.ts`.
    - _Requirements: 14.1 to 14.10, 16.1_

- [x] 10. Final checkpoint
  - Run `npm test`.
  - Run the stub scan from Checkpoint A (expect no output).
  - Run the app's build script from PowerShell: `npm run build` with the working directory `apps/trade-checker` (`vite build`, defined in task 1.1). Confirm it exits with code 0 (`$LASTEXITCODE` is 0) and writes the `apps/trade-checker/dist` folder.
  - Repeat the Scan_Set and `git status --short` checks of Checkpoint A.
  - Ensure all tests pass, ask the user if questions arise.
  - _Requirements: 11.8, 12.8_

## Notes

- Optional parts. CUT-1: task 9.1, its catalogue keys, and its test. CUT-2 (left out only together with CUT-1): tasks 4.2 to 4.5, 5.4, 8.1, 8.2, and the learn keys in `trade-keys.ts`. Keep: 4.1 (Minimal_Lesson, needed by the always-present Lesson_Engine) and `currency.ts`.
- Task 1.1 creates `ui/browser.ts` only so that `tsc -p apps/trade-checker/ui` has an input file when the root `typecheck` script gains that project.
- The Content_Pack is supplied text. If a key has no Content_Pack text, task 5.2 (or the UI task that adds a key) lists it as missing and stops.
- With CUT-2 applied (task 8.1 and the learn panel removed), the DOM-order test of `ui-example-a11y.test.tsx` expects eight sections, not nine.
- Manual checks, not tasks: Requirement 16.4 (no horizontal scroll at the four Check_Widths, because jsdom does not lay out a page) and Requirement 16.8 (the hand-check environment: Chrome and Edge on Windows, Chrome on Android, one keyboard-only run, NVDA in English). They are Hand_Check items 2 and the environment line of `requirements.md`. Requirements 16.3, 16.5, 16.6, and 16.7 have automated tests and also a Hand_Check item.
- Requirement 13.15 (tone, never mock the learner) is met by the Content_Pack text, which Kiro copies without writing any of its own (task 5.2), and by the Advice_Phrase scan (task 5.3). Its Halloween-in-styling-only part is in task 6.1.
- Task 6.8 is where the example label and reset logic is finished. The Starting_Example first-screen tests are in tasks 2.10, 6.5, and 6.8.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "2.1"] },
    { "id": 2, "tasks": ["2.2"] },
    { "id": 3, "tasks": ["2.3", "2.4", "2.5", "2.9"] },
    { "id": 4, "tasks": ["2.6", "2.8"] },
    { "id": 5, "tasks": ["2.7"] },
    { "id": 6, "tasks": ["2.10"] },
    { "id": 7, "tasks": ["3"] },
    { "id": 8, "tasks": ["4.1"] },
    { "id": 9, "tasks": ["4.2"] },
    { "id": 10, "tasks": ["4.3"] },
    { "id": 11, "tasks": ["4.4"] },
    { "id": 12, "tasks": ["4.5"] },
    { "id": 13, "tasks": ["5.1"] },
    { "id": 14, "tasks": ["5.2"] },
    { "id": 15, "tasks": ["5.3"] },
    { "id": 16, "tasks": ["5.4"] },
    { "id": 17, "tasks": ["6.1"] },
    { "id": 18, "tasks": ["6.2"] },
    { "id": 19, "tasks": ["6.3"] },
    { "id": 20, "tasks": ["6.4"] },
    { "id": 21, "tasks": ["6.5"] },
    { "id": 22, "tasks": ["6.6"] },
    { "id": 23, "tasks": ["6.7"] },
    { "id": 24, "tasks": ["6.8"] },
    { "id": 25, "tasks": ["7"] },
    { "id": 26, "tasks": ["8.1"] },
    { "id": 27, "tasks": ["8.2"] },
    { "id": 28, "tasks": ["9.1"] },
    { "id": 29, "tasks": ["10"] }
  ]
}
```
