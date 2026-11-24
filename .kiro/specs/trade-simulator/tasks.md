# Implementation Plan: Trade Simulator

## Overview

The work builds the pure Simulator_Logic first (constants, generator, seed, win-rate step, simulation, percentiles, figures, validation), then the exact-chance oracle, then the catalogue keys, then the form state, then the Simulator_Panel and its mount, then the UI tests. Language is TypeScript (strict, React 19, Vitest), as the design already uses TypeScript.

Conventions used in every task:

- Test commands run from the repo root in PowerShell. `npm test` runs `npm run typecheck && vitest --run`. A single file runs with `npx vitest --run tests/trade-checker/<file>.test.ts`. No command writes a test report file.
- Every task leaves `npm test` green, except where a task says it stops and reports.
- Property tests draw inputs with the seeded `makeRng` from `tests/trade-checker/helpers/rng.ts` (no edit to that file), at most 2000 cases, `{ timeout: 120_000 }`, Run_Count at most 100, Trades_Per_Run at most 200, and an assertion that every branch of Requirement 11.9 was reached. No new dependency.
- Hand-worked tests keep the working in a comment and write every expected amount as a string through `displayNumber`.
- Rate-literal rule: no code literal in new files may equal a rejected rate value of Requirement 1.5 (0.1, 0.001, 0.00307, 0.0001, 18, 0.015, 15.34, 20.6, 0.01, 0.000195, 9.79). Where one must be named, it goes in a comment or a string.
- Every task repeats this rule block, and it applies to every sub-agent: write no user-facing text; touch none of `apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `tests/trade-checker/rate-literals.test.ts`, `tests/trade-checker/rounding-scan.test.ts`, `tests/trade-checker/planning-words.test.ts`, `apps/trade-checker/src/rounding.ts`, anything under `skeleton/` or `apps/physics`; run no `git checkout`, `git reset`, `git clean` or `git stash`; make no commit and no push; write no test report into the repository.
- Where a figure in these tasks is a guess, the task says so.

## Tasks

- [x] 1. Constants, generator, seed, and win-rate step
  - [x] 1.1 Constants and generator
    - Create `apps/trade-checker/src/simulator/constants.ts`: `RUN_COUNT` (2000), `WIN_SCALE` (10000), `MAX_TRADES_PER_RUN` (1000), `DEFAULT_TRADES_PER_RUN` (100), `DEFAULT_CHECK_LENGTH` (5), `BASE_SEED` (2463534242), `SEED_STEP` (2654435761), `SEED_MODULUS` (4294967295), `SEED_COUNTER_LIMIT` (3000000).
    - Create `apps/trade-checker/src/simulator/generator.ts`: `seedToState(seed)` as `(seed % 4294967295) + 1`, `nextState(state)` as xorshift32 with shifts 13, 17, 5 and `>>> 0`, `isWin(state, winBasisPoints)` as `state % 10000 < winBasisPoints`. Integer arithmetic only. Single-token string literals only.
    - Create `tests/trade-checker/sim-generator.test.ts`: Seed 0 gives state 1 and first next state 270369 (working in a comment: 1 ^ 8192 = 8193, then 8193 ^ 262176 = 270369); 100000 steps never reach 0; the same Seed gives the same first 1000 values; 0 never wins and 10000 always wins over 100000 draws; the modulo-bias counts in closed form with no loop over 4294967295 states (4294967295 = 429496 × 10000 + 7295, residue 0 has 429496 states, residues 1 to 7295 have 429497, residues 7296 to 9999 have 429496, sum 4294967295) and the bias bound read from those counts, with the working in a comment.
    - Rules: write no user-facing text; touch none of the must-not-change files (`apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `tests/trade-checker/rate-literals.test.ts`, `tests/trade-checker/rounding-scan.test.ts`, `tests/trade-checker/planning-words.test.ts`, `apps/trade-checker/src/rounding.ts`, anything under `skeleton/` or `apps/physics`); no `git checkout`, `git reset`, `git clean` or `git stash`; no commit and no push; no test report file in the repo (never run Vitest with an output-file option); pass these rules to every sub-agent.
    - Changes no existing file. No existing test changes.
    - Tests that must pass: `sim-generator.test.ts`, `source-scan.test.ts`, `rounding-scan.test.ts`, `rate-literals.test.ts`, `planning-words.test.ts`.
    - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 2.1 to 2.7, 3.7, 6.2, 6.6, 11.10, 11.11, 12.7_

  - [x] 1.2 Seed from counter and win-rate step
    - Create `apps/trade-checker/src/simulator/seed.ts`: `seedFor(counter)` as `(BASE_SEED + (counter % SEED_COUNTER_LIMIT) × SEED_STEP) % SEED_MODULUS`.
    - Create `apps/trade-checker/src/simulator/win-rate.ts`: `winBasisPoints(percent)` as `wholeToNumber(floorCents(toDecimal(percent)))`, with the helpers imported by relative path from `../rounding`. Rounded down to a whole step of 0.01 percent, never to the nearest step. Do not add these helpers to `src/index.ts`.
    - Create `tests/trade-checker/sim-seed.test.ts`: counters 0 to 1000 give 1001 different Seeds; every Seed is a whole number from 0 up to 4294967294; one hand-worked `seedFor(0)` value with the working in a comment.
    - Create `tests/trade-checker/sim-win-rate.test.ts`: 55.559 gives 5555, 40 gives 4000, 100 gives 10000, 0 gives 0; every two-decimal text from 0.00 to 100.00 (10001 values), read through `parseAnswer` from `skeleton` and then `winBasisPoints`, gives the whole number made by removing the decimal point; the strings `"0.0000001"` and `"0.00001"` give 0. Write the small values as strings so the rate-literal scan does not read them. The two-decimal check was run once as a throwaway script during design and is not yet a repository test; this task makes it one.
    - The two test files are a split of the design's `sim-generator.test.ts` and `sim-run.test.ts` allowed by Requirement 11.15.
    - Rules: write no user-facing text; touch none of the must-not-change files (`apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `tests/trade-checker/rate-literals.test.ts`, `tests/trade-checker/rounding-scan.test.ts`, `tests/trade-checker/planning-words.test.ts`, `apps/trade-checker/src/rounding.ts`, anything under `skeleton/` or `apps/physics`); no `git checkout`, `git reset`, `git clean` or `git stash`; no commit and no push; no test report file in the repo (never run Vitest with an output-file option); pass these rules to every sub-agent.
    - Changes no existing file. No existing test changes.
    - Tests that must pass: `sim-seed.test.ts`, `sim-win-rate.test.ts`, `sim-generator.test.ts`, `source-scan.test.ts`, `rounding-scan.test.ts`, `rate-literals.test.ts`.
    - _Requirements: 1.3, 1.5, 1.6, 2.8, 2.9, 7.9, 12.3_

- [x] 2. Simulation of Runs
  - Create `apps/trade-checker/src/simulator/simulate.ts`: `simulateStreaks(winBasisPoints, tradesPerRun, runCount, seed)` returning a `readonly number[]` of length `runCount`. One stream from `seedToState(seed)`, exactly one step per trade in the order Run 1 trade 1 onward, never restarted between Runs. A win sets the running losing count to 0, a loss adds 1 and updates the best. Throw `RangeError("sim:argument-invalid")` for an argument that is not a whole number in range. No timer, worker, or asynchronous call.
  - Create `tests/trade-checker/sim-run.test.ts`: win rate 0 gives Trades_Per_Run in every Run and 10000 gives 0; Trades_Per_Run 1 gives only 0 or 1; a small case replayed by hand that fixes the stream order across Runs (working in a comment); equal arguments give equal lists and different Seeds give different lists; one full-size example (Run_Count 2000, Trades_Per_Run 1000: 2000 values from 0 to 1000, equal on two calls); the `RangeError` cases.
  - **Property 1: Longest_Streak is within bounds**, as a property test in the same file (every value is a whole number from 0 to Trades_Per_Run and the list has Run_Count entries). **Validates: Requirements 3.1, 3.3, 3.4**
  - Rules: write no user-facing text; touch none of the must-not-change files (`apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `tests/trade-checker/rate-literals.test.ts`, `tests/trade-checker/rounding-scan.test.ts`, `tests/trade-checker/planning-words.test.ts`, `apps/trade-checker/src/rounding.ts`, anything under `skeleton/` or `apps/physics`); no `git checkout`, `git reset`, `git clean` or `git stash`; no commit and no push; no test report file in the repo (never run Vitest with an output-file option); pass these rules to every sub-agent.
  - Changes no existing file. No existing test changes.
  - Tests that must pass: `sim-run.test.ts`, `source-scan.test.ts`, `rounding-scan.test.ts`, `rate-literals.test.ts`.
  - _Requirements: 1.3, 1.4, 2.5, 2.6, 3.1 to 3.8, 11.5, 11.6, 11.9_

- [x] 3. Percentiles and figures
  - [x] 3.1 Percentile rule
    - Create `apps/trade-checker/src/simulator/percentile.ts`: `MEDIAN_PERCENT` (50), `HIGH_PERCENT` (95), `rankFor(percent, runCount)` by integer arithmetic (`top = percent × runCount + 99`, rank `(top - top % 100) ÷ 100`), `valueAtPercent(list, percent)` that sorts a copy with a numeric comparator and returns the entry at `rank - 1`. Throw `RangeError("sim:empty-list")` on an empty list. No `Math.`.
    - Create `tests/trade-checker/sim-percentile.test.ts`: the 10-Run hand case (sorted 0, 1, 1, 2, 2, 3, 3, 4, 5, 9: rank for 50 is 5 and value 2; rank for 95 is ceil(9.5) = 10 and value 9; integer form 950 + 99 = 1049, 1049 % 100 = 49, (1049 − 49) ÷ 100 = 10); an unsorted input of the same values gives the same result and is not changed; ranks 1000 and 1900 at 2000 Runs; the pin test for `MEDIAN_PERCENT` 50 and `HIGH_PERCENT` 95 with the comment about the keys `trade.sim.result.median` and `trade.sim.result.high`.
    - Rules: write no user-facing text; touch none of the must-not-change files (`apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `tests/trade-checker/rate-literals.test.ts`, `tests/trade-checker/rounding-scan.test.ts`, `tests/trade-checker/planning-words.test.ts`, `apps/trade-checker/src/rounding.ts`, anything under `skeleton/` or `apps/physics`); no `git checkout`, `git reset`, `git clean` or `git stash`; no commit and no push; no test report file in the repo (never run Vitest with an output-file option); pass these rules to every sub-agent.
    - Changes no existing file. No existing test changes.
    - Tests that must pass: `sim-percentile.test.ts`, `source-scan.test.ts`, `rounding-scan.test.ts`.
    - _Requirements: 4.1 to 4.6, 11.7_

  - [x] 3.2 Figures and the remaining properties
    - Create `apps/trade-checker/src/simulator/figures.ts`: `hitShare(list, checkLength)` as `hits × 100 ÷ list.length` with hits the count of values at least `checkLength`, `streakLoss(highStreak, netStopLoss)`, `streakLossPercent(loss, account)` as `loss ÷ account × 100`, `summarise(list)` returning `{ median, high, max }` with `max` found by a loop. No rounding, no `Math.`.
    - Add to `tests/trade-checker/sim-percentile.test.ts` (same file as 3.1): the hand-worked figures (10 runs above, Check_Length 3, Net_Stop_Loss 50, Account 10000: 5 hits, Hit_Share 50, Streak_Loss 450, Streak_Loss_Percent 4.5, shown through `displayNumber` as "50.0", "450.00", "4.50", working in a comment); the Check_Length equal to Trades_Per_Run edge.
    - **Property 2: Hit_Share is a percent**, from 0 to 100 for any list from `simulateStreaks` and any Check_Length from 1 to Trades_Per_Run. **Validates: Requirements 5.4, 5.5**
    - **Property 3: High_Streak is at least Median_Streak.** **Validates: Requirements 4.2, 4.3, 4.4**
    - **Property 4: Max_Streak is at least High_Streak.** **Validates: Requirements 4.4, 5.2, 5.3**
    - **Property 5: Hit_Share does not rise when Check_Length rises**, for the same list. **Validates: Requirements 5.4, 5.5**
    - Rules: write no user-facing text; touch none of the must-not-change files (`apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `tests/trade-checker/rate-literals.test.ts`, `tests/trade-checker/rounding-scan.test.ts`, `tests/trade-checker/planning-words.test.ts`, `apps/trade-checker/src/rounding.ts`, anything under `skeleton/` or `apps/physics`); no `git checkout`, `git reset`, `git clean` or `git stash`; no commit and no push; no test report file in the repo (never run Vitest with an output-file option); pass these rules to every sub-agent.
    - Changes no existing source file. The only existing file touched is the test file created in 3.1.
    - Tests that must pass: `sim-percentile.test.ts`, `source-scan.test.ts`, `rounding-scan.test.ts`, `rate-literals.test.ts`.
    - _Requirements: 4.4, 5.1 to 5.5, 5.7, 5.9, 5.11, 11.8, 11.9_

- [x] 4. Input validation and the simulator index
  - Create `apps/trade-checker/src/simulator/validate.ts`: `SimErrorCode`, `SimError`, `validateSimInput(trades, checkLength)`. Order: Trades_Per_Run first, Check_Length second. `sim:trades-invalid` when `trades` is not a whole number from 1 to `MAX_TRADES_PER_RUN`. When `trades` is invalid, `sim:streak-invalid` only when `checkLength` is not a whole number of at least 1. When `trades` is valid, `sim:streak-invalid` when `checkLength` is not a whole number from 1 to `trades`. Reuse `isFiniteNumber` from `../finite`. Do not add a code to `RuleErrorCode`.
  - Create `apps/trade-checker/src/simulator/index.ts` re-exporting the modules of tasks 1 to 4. Do not change `apps/trade-checker/src/index.ts`.
  - Create `tests/trade-checker/sim-validate.test.ts`: `sim:trades-invalid` for 0, 1001, 2.5 and `NaN`; `sim:streak-invalid` for 0, a value above Trades_Per_Run, and 2.5; list order; both-invalid case where Trades_Per_Run is invalid and Check_Length is 3 (no streak error) and where Check_Length is 0 (streak error); no entry for a valid pair.
  - Rules: write no user-facing text; touch none of the must-not-change files (`apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `tests/trade-checker/rate-literals.test.ts`, `tests/trade-checker/rounding-scan.test.ts`, `tests/trade-checker/planning-words.test.ts`, `apps/trade-checker/src/rounding.ts`, anything under `skeleton/` or `apps/physics`); no `git checkout`, `git reset`, `git clean` or `git stash`; no commit and no push; no test report file in the repo (never run Vitest with an output-file option); pass these rules to every sub-agent.
  - Changes no existing file. `trade-keys.test.ts` (16 `trade.rule.` keys) must still pass.
  - Tests that must pass: `sim-validate.test.ts`, `trade-keys.test.ts`, `source-scan.test.ts`, `rounding-scan.test.ts`.
  - _Requirements: 1.1, 1.3, 1.4, 1.7, 6.4 to 6.7, 11.12, 12.3_

- [x] 5. Exact-chance oracle
  - [x] 5.1 Oracle helper and hand cases
    - Create `tests/trade-checker/helpers/streak-oracle.ts`: `exactStreakChance(n, k, w)` by dynamic programming over the current losing-run length (states 0 to k − 1, absorbing state at k). No randomness. It does not import the Simulator_Logic.
    - Create `tests/trade-checker/sim-oracle.test.ts` with the oracle hand cases: n 3, k 2, win 50% gives 0.375 (LLL, LLW, WLL are 3 of 8 sequences, working in a comment); n 1, k 1 equals the loss chance; k equal to n equals the loss chance to the power n.
    - Rules: write no user-facing text; touch none of the must-not-change files (`apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `tests/trade-checker/rate-literals.test.ts`, `tests/trade-checker/rounding-scan.test.ts`, `tests/trade-checker/planning-words.test.ts`, `apps/trade-checker/src/rounding.ts`, anything under `skeleton/` or `apps/physics`); no `git checkout`, `git reset`, `git clean` or `git stash`; no commit and no push; no test report file in the repo (never run Vitest with an output-file option); pass these rules to every sub-agent.
    - Changes no existing file.
    - Tests that must pass: `sim-oracle.test.ts`, `rate-literals.test.ts`.
    - _Requirements: 1.5, 11.1, 11.2_

  - [x] 5.2 Simulation against the oracle
    - Add to `tests/trade-checker/sim-oracle.test.ts`: the simulated Hit_Share against the oracle for n 100, k 5, win 50%; n 100, k 5, win 40%; n 100, k 8, win 40%; n 50, k 4, win 60%, with fixed Seeds and Run_Count 2000. Tolerance at least 4 standard errors, `sqrt(p × (1 − p) ÷ 2000)` with `p` the oracle value, working in a comment (for p = 0.8101 the standard error is 0.00877 and the tolerance 0.0351). The expected values come from the oracle and are not written as constants. The design's own sanity run was within 1.4 standard errors for these four cases at counter 0, but the real test has not been run, so a Seed that fails is a possible outcome; if one does, STOP, change no file, and report the case (n, k, win rate, Seed), the simulated value, the oracle value and the standard error. Do not pick another Seed and do not loosen the tolerance. A fail at 4 standard errors is very unlikely by chance, so treat it as a possible bug.
    - Add the edge cases of Requirement 11.5: win 0% gives Median, High, Max equal Trades_Per_Run and Hit_Share 100; win 100% gives Hit_Share 0; Trades_Per_Run 1; Check_Length equal to Trades_Per_Run close to the oracle value for `(1 − w)` to the power n.
    - Rules: write no user-facing text; touch none of the must-not-change files (`apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `tests/trade-checker/rate-literals.test.ts`, `tests/trade-checker/rounding-scan.test.ts`, `tests/trade-checker/planning-words.test.ts`, `apps/trade-checker/src/rounding.ts`, anything under `skeleton/` or `apps/physics`); no `git checkout`, `git reset`, `git clean` or `git stash`; no commit and no push; no test report file in the repo (never run Vitest with an output-file option); pass these rules to every sub-agent.
    - Changes no existing file other than the test file from 5.1.
    - Tests that must pass: `sim-oracle.test.ts`, `rate-literals.test.ts`, `planning-words.test.ts`.
    - _Requirements: 11.3, 11.4, 11.5, 11.6_

  - [x] 5.3 Checkpoint - Simulator_Logic complete
    - Run `npm test`.
    - Run the stub scan from the repo root (expect no output): `Get-ChildItem apps/trade-checker -Recurse -Include *.ts,*.tsx -File | Where-Object { $_.FullName -notmatch 'node_modules|dist' } | Select-String -CaseSensitive -Pattern 'TODO|FIXME|\bstub\b|not implemented|unimplemented'`.
    - Confirm `source-scan.test.ts`, `rounding-scan.test.ts`, `rate-literals.test.ts` and `planning-words.test.ts` are in the passing list.
    - Run `git status --short` and confirm no must-not-change file is modified and that `apps/trade-checker/src/index.ts` is unchanged.
    - Rules: write no user-facing text; touch none of the must-not-change files (`apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `tests/trade-checker/rate-literals.test.ts`, `tests/trade-checker/rounding-scan.test.ts`, `tests/trade-checker/planning-words.test.ts`, `apps/trade-checker/src/rounding.ts`, anything under `skeleton/` or `apps/physics`); no `git checkout`, `git reset`, `git clean` or `git stash`; no commit and no push; no test report file in the repo (never run Vitest with an output-file option); pass these rules to every sub-agent.
    - Ensure all tests pass, ask the user if questions arise.
    - _Requirements: 1.8, 12.3, 12.6, 12.7_

- [x] 6. Catalogue keys and entries (must come before task 8; do not reorder)
  - This task must run before task 8. The keys must exist in both catalogues before the Simulator_Panel is mounted, because a missing key makes `translate` throw `MissingTranslationError` in every test that renders `TradeApp` with a ready analysis.
  - The texts come from the Content_Pack supplied when this task starts. This task writes no text and invents none. Before changing any file, check the supplied Content_Pack for all 17 keys of `SIM_KEYS`. If any key has no supplied text, STOP, change no file, and list each key with no text in the task result. The task is not finished until that list is empty.
  - Once all 17 texts are supplied, create `apps/trade-checker/src/sim-keys.ts`: `SIM_KEYS` with exactly the 17 keys of Requirement 10.1, and `simRuleKey(code)` mapping `sim:trades-invalid` to `trade.sim.rule.trades-invalid` and `sim:streak-invalid` to `trade.sim.rule.streak-invalid`. Single-token strings only.
  - Change `apps/trade-checker/i18n/en.json` (plain strings) and `apps/trade-checker/i18n/bn.json` (`{ "text": "...", "review": "needs-review" }`) by adding the 17 entries, copied exactly from the Content_Pack. These two files change only in this task and only with supplied text. Reuse `trade.edge.win-rate` and `trade.edge.assumption-typed` as they are; add no entry for them.
  - Do not edit `apps/trade-checker/src/trade-keys.ts` or `apps/trade-checker/src/keys.ts`; the design adds no key of `SIM_KEYS` to `TRADE_UI_KEYS`, `COST_KEYS`, or `APP_KEYS`.
  - Create `tests/trade-checker/sim-keys.test.ts`: 17 distinct keys; every key starts with `trade.`; none starts with `engine.`, `ui.`, `trade.rule.`, or `trade.run.`; no overlap with `TRADE_UI_KEYS` or `COST_KEYS`; present and non-empty in both catalogues; every Bengali entry has `review` `needs-review`; the placeholder sets of Requirement 10.3 hold in both languages and match between languages; Western digits only; `simRuleKey` for both codes; the merge with the shared catalogue has no `key-collision`.
  - Whether the supplied texts have the placeholders of Requirement 10.3 is not known until they are supplied. If a text differs, STOP and report it; do not edit the text.
  - Rules: write no user-facing text of your own (only copy supplied Content_Pack text into `en.json` and `bn.json`, in this task only); touch none of the must-not-change files (`apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `tests/trade-checker/rate-literals.test.ts`, `tests/trade-checker/rounding-scan.test.ts`, `tests/trade-checker/planning-words.test.ts`, `apps/trade-checker/src/rounding.ts`, anything under `skeleton/` or `apps/physics`); no `git checkout`, `git reset`, `git clean` or `git stash`; no commit and no push; no test report file in the repo (never run Vitest with an output-file option); pass these rules to every sub-agent.
  - Existing tests that must stay green with no change: `catalogues.test.ts`, `trade-keys.test.ts`, `advice-phrases.test.ts`, `planning-words.test.ts`, `catalogue-parity.test.ts`.
  - Tests that must pass: `sim-keys.test.ts`, `catalogues.test.ts`, `trade-keys.test.ts`, `advice-phrases.test.ts`, `planning-words.test.ts`, then `npm test`.
  - _Requirements: 1.7, 1.8, 9.1 to 9.4, 10.1 to 10.8, 12.1, 12.2, 12.6_

- [x] 7. Form state
  - Change `apps/trade-checker/ui/form-state.ts`: add `simTrades` (starts `String(DEFAULT_TRADES_PER_RUN)`), `simStreak` (starts `String(DEFAULT_CHECK_LENGTH)`) and `seedCounter` (starts 0) to `FormState` and `initialForm()`; add `"simTrades" | "simStreak"` to `TextField`; add the action `{ type: "run-again" }` that returns `{ ...state, seedCounter: state.seedCounter + 1 }` and leaves `touched` unchanged. A typed edit of either text goes through the existing `edit` branch, so `touched` becomes true. `reset` returns `initialForm()` so both texts and the counter return to their start. A language change keeps the counter and both texts. Defaults are imported from `../src/simulator/constants`.
  - Read `form-state.ts` and `read-field.ts` first. Whether a `language` action exists in the reducer, and whether `toRaw` needs any change, is a guess in the design; report what the file shows. `toRaw` must not read the two new texts, because they are not trade inputs.
  - Create `tests/trade-checker/ui-sim-form-state.test.tsx` (first line `// @vitest-environment jsdom` only if it renders; plain reducer tests need no DOM): starting values "100", "5" and counter 0; an edit of each text sets `touched`; `run-again` adds 1 and leaves `touched` as it was; `reset` restores both texts and the counter to 0; a language change keeps the counter and both texts; `toRaw` output is equal with and without the new fields changed.
  - Rules: write no user-facing text; touch none of the must-not-change files (`apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `tests/trade-checker/rate-literals.test.ts`, `tests/trade-checker/rounding-scan.test.ts`, `tests/trade-checker/planning-words.test.ts`, `apps/trade-checker/src/rounding.ts`, anything under `skeleton/` or `apps/physics`); no `git checkout`, `git reset`, `git clean` or `git stash`; no commit and no push; no test report file in the repo (never run Vitest with an output-file option); pass these rules to every sub-agent.
  - Existing tests that must stay green with no change: `ui-form-state.test.tsx` (compares with `toEqual(initialForm())`), `ui-learn-hiding.test.tsx`, `ui-inputs.test.tsx`, `ui-example-a11y.test.tsx`, `ui-source-scan.test.ts`. If one needs a change, list the file and the reason first and stop for approval.
  - Tests that must pass: `ui-sim-form-state.test.tsx`, `ui-form-state.test.tsx`, `ui-source-scan.test.ts`, then `npm test`.
  - _Requirements: 6.2, 6.11, 6.12, 7.8, 7.11, 12.1, 12.4_

- [x] 8. Simulator panel and mount (runs after task 6; do not reorder)
  - [x] 8.1 Input reader and panel
    - This task must run after task 6. Before writing any code, confirm that all 17 `SIM_KEYS` are present in `en.json` and `bn.json`. If any is missing, STOP and report; do not write text.
    - Create `apps/trade-checker/ui/sim-inputs.ts`: `readCount(text)` using `parseAnswer` from `skeleton`, returning the number or `NaN`.
    - Create `apps/trade-checker/ui/simulator-panel.tsx` with `SimulatorPanel` (props of the design) and `SimulatorResults`. Edge_Ready is `analysis.edge.status === "ok" && analysis.winRateError === null`. When not ready, render only `<p className="trade-sim-prompt">{t("trade.sim.prompt")}</p>`: no input, no button, no `fieldset`, and not the class `trade-field-error`. When ready, render the intro, two `NumberField`s (`trade.sim.field.trades`, `trade.sim.field.streak`), a `Button` from `skeleton/react` (`trade.sim.run-again`), the results, and the four assumption texts (`trade.sim.assumption-independent`, `trade.sim.assumption-fixed-size`, `trade.edge.assumption-typed`, `trade.sim.assumption-win-rate-step`). The two fields and the button take `disabled={disabled}`. Edits dispatch `{ type: "edit", field, text }` and the button dispatches `{ type: "run-again" }`.
    - Errors from `validateSimInput(readCount(tradesText), readCount(streakText))`: show `t(simRuleKey(code))`, with `{max}` filled by `displayNumber(MAX_TRADES_PER_RUN, 0)` through `fillTemplate` from `../src/learn/templates` for the trades error. While any error exists, show no result and call no simulation.
    - Figures: `useMemo` keyed on `[inputsValid, winBp, trades, seed]` calls `simulateStreaks(winBp, trades, RUN_COUNT, seed)` imported directly from `../src/simulator/simulate` (not through the index, so a module mock sees each call). A second `useMemo` keyed on the list calls `summarise`. `hitShare`, `streakLoss` and `streakLossPercent` run in render from the list and current page values. Every number goes through the `fmt` prop (1 decimal for `{share}`, 2 for `{amount}` and `{percent}`, 0 for counts). `{amount}` is `currencySymbol + fmt(streakLoss, 2)`. No JSX text, no inline style, no `Math.`, none of the banned number calls.
    - Learn-templates path: the design reuses `fillTemplate` from `apps/trade-checker/src/learn/templates`. If that file or its export is missing, report it and stop.
    - The panel is not mounted in this sub-task, so no rendered page changes yet.
    - Rules: write no user-facing text; touch none of the must-not-change files (`apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `tests/trade-checker/rate-literals.test.ts`, `tests/trade-checker/rounding-scan.test.ts`, `tests/trade-checker/planning-words.test.ts`, `apps/trade-checker/src/rounding.ts`, anything under `skeleton/` or `apps/physics`); no `git checkout`, `git reset`, `git clean` or `git stash`; no commit and no push; no test report file in the repo (never run Vitest with an output-file option); pass these rules to every sub-agent.
    - Changes no existing file.
    - Tests that must pass: `ui-source-scan.test.ts`, `planning-words.test.ts`, then `npm test` (includes the UI typecheck).
    - _Requirements: 5.1 to 5.10, 6.1, 6.3, 6.4, 6.5, 6.8, 6.9, 6.10, 7.1, 7.2, 7.5, 7.6, 7.7, 8.1, 8.3, 8.4, 8.5, 9.1, 9.2, 9.4, 13.1 to 13.6_

  - [x] 8.2 Mount in the app and styles
    - This task must run after task 6 and 8.1.
    - Change `apps/trade-checker/ui/trade-app.tsx`: import `SimulatorPanel`; after the Edge check section and before `LearnPanel`, when `analysis.kind === "ready"`, render `<section className="trade-sim-section" aria-labelledby="trade-sim-title">` with `<h2 id="trade-sim-title">{t("trade.app.section.simulator")}</h2>` and the panel, passing `analysis`, `form.simTrades`, `form.simStreak`, `form.seedCounter`, `dispatch`, `disabled={started}`, `currencySymbol={t(CURRENCY_KEY[analysis.trade.profile])}`, `fmt`, `t`. For `invalid` and `zero-shares` analyses no section renders. Do not change how the Lesson_Engine is keyed.
    - Change `apps/trade-checker/ui/trade-checker.css`: add `.trade-sim-section`, `.trade-sim-prompt` and panel styles with `--hh-*` properties only. No transition or animation is planned, so no new reduced-motion rule.
    - Existing tests that must stay green with no change (they were checked by reading, not run): `ui-example-a11y.test.tsx` (section order), `ui-inputs.test.tsx` (control and fieldset counts with the win rate empty), `ui-edge.test.tsx` (`.trade-field-error` count), `ui-css.test.ts`, `ui-learn.test.tsx`, `ui-shell.test.tsx`, `ui-form-state.test.tsx`. If one fails, list the file and the reason before changing it, and stop for approval.
    - Rules: write no user-facing text; touch none of the must-not-change files (`apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `tests/trade-checker/rate-literals.test.ts`, `tests/trade-checker/rounding-scan.test.ts`, `tests/trade-checker/planning-words.test.ts`, `apps/trade-checker/src/rounding.ts`, anything under `skeleton/` or `apps/physics`); no `git checkout`, `git reset`, `git clean` or `git stash`; no commit and no push; no test report file in the repo (never run Vitest with an output-file option); pass these rules to every sub-agent.
    - Tests that must pass: `ui-example-a11y.test.tsx`, `ui-inputs.test.tsx`, `ui-edge.test.tsx`, `ui-css.test.ts`, `ui-source-scan.test.ts`, then `npm test`.
    - _Requirements: 7.3, 7.4, 7.12, 12.1, 12.4, 12.6_

- [ ] 9. Simulator UI tests
  - [x] 9.1 Rendered behaviour
    - Create `tests/trade-checker/ui-simulator.test.tsx`, first line `// @vitest-environment jsdom`. Cases: no simulator section with an invalid position; the prompt and no simulator control with the Starting_Example (win rate empty); the panel appears after a win rate is typed; DOM order is `.trade-edge-section`, `.trade-sim-section`, `.trade-learn-section`; no `fieldset` inside the simulator section; Bengali digits typed into the two inputs are read as 0-9; each error text shows next to its input and no result shows while an error exists; the four assumption texts show; the figures equal a recomputation from the Streak_List and the three page values (working in a comment, expected money strings through `displayNumber`); "Run again" changes the figures for a case found when the test is written (that a case with different figures exists is a guess until the test runs) and the example reset returns them to the first values; a language change keeps the figures, both inputs and the counter; learn lock (the two inputs and the button are disabled after Start and enabled after the problem ends or is left); a Formatter with a hidden set holding the display text of each figure shows none of those texts and shows the hidden label.
    - Rules: write no user-facing text; touch none of the must-not-change files (`apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `tests/trade-checker/rate-literals.test.ts`, `tests/trade-checker/rounding-scan.test.ts`, `tests/trade-checker/planning-words.test.ts`, `apps/trade-checker/src/rounding.ts`, anything under `skeleton/` or `apps/physics`); no `git checkout`, `git reset`, `git clean` or `git stash`; no commit and no push; no test report file in the repo (never run Vitest with an output-file option); pass these rules to every sub-agent.
    - Changes no existing file.
    - Tests that must pass: `ui-simulator.test.tsx`, `ui-source-scan.test.ts`, `planning-words.test.ts`, `advice-phrases.test.ts`.
    - _Requirements: 5.11, 6.8, 6.9, 7.2, 7.3, 7.4, 7.5, 7.7, 7.10, 7.11, 8.1, 8.2, 8.6, 8.7, 11.13, 11.14_

  - [x] 9.2 Call-count test
    - Add to `tests/trade-checker/ui-simulator.test.tsx` a call-count test using `vi.mock("../../apps/trade-checker/src/simulator/simulate", ...)` that wraps the real `simulateStreaks` in `vi.fn` through `importOriginal`. Render `TradeApp` with `render` and no `StrictMode`. Assert: one call after the first ready render; no new call after a change of account size, stop, target, or Check_Length; none after a language change; one more after a change of win rate; one more after a change of Trades_Per_Run; one more after "Run again"; none while Edge_Ready does not hold or an input error exists.
    - Whether `vi.mock` works on this module path with the repository's Vitest version is not known and has not been run. If the count is unreliable, STOP and report the cause. Do not change the panel or add a prop without approval; the design's fallback (an `onSimulate` prop) is not built.
    - Rules: write no user-facing text; touch none of the must-not-change files (`apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `tests/trade-checker/rate-literals.test.ts`, `tests/trade-checker/rounding-scan.test.ts`, `tests/trade-checker/planning-words.test.ts`, `apps/trade-checker/src/rounding.ts`, anything under `skeleton/` or `apps/physics`); no `git checkout`, `git reset`, `git clean` or `git stash`; no commit and no push; no test report file in the repo (never run Vitest with an output-file option); pass these rules to every sub-agent.
    - Changes no existing file other than the test file from 9.1.
    - Tests that must pass: `ui-simulator.test.tsx`.
    - _Requirements: 13.1 to 13.8, 11.13_

  - [ ] 9.3 Checkpoint - Simulator panel complete
    - Run `npm test`.
    - Run the stub scan from the repo root (expect no output): `Get-ChildItem apps/trade-checker -Recurse -Include *.ts,*.tsx -File | Where-Object { $_.FullName -notmatch 'node_modules|dist' } | Select-String -CaseSensitive -Pattern 'TODO|FIXME|\bstub\b|not implemented|unimplemented'`.
    - Run `npm run build` with the working directory `apps/trade-checker`. Confirm `$LASTEXITCODE` is 0.
    - Rules: write no user-facing text; touch none of the must-not-change files (`apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `tests/trade-checker/rate-literals.test.ts`, `tests/trade-checker/rounding-scan.test.ts`, `tests/trade-checker/planning-words.test.ts`, `apps/trade-checker/src/rounding.ts`, anything under `skeleton/` or `apps/physics`); no `git checkout`, `git reset`, `git clean` or `git stash`; no commit and no push; no test report file in the repo (never run Vitest with an output-file option); pass these rules to every sub-agent.
    - Ensure all tests pass, ask the user if questions arise.
    - _Requirements: 12.4, 12.6, 12.7_

- [ ] 10. Final check of the suite and the scans
  - Run `npm test` from the repo root.
  - Run the stub scan from checkpoint 5.3 (expect no output).
  - Run `npm run build` with the working directory `apps/trade-checker` and confirm `$LASTEXITCODE` is 0.
  - Confirm the Scan_Set is in the passing list with no change to its rules: `source-scan.test.ts`, `rounding-scan.test.ts`, `rate-literals.test.ts`, `planning-words.test.ts`, `ui-source-scan.test.ts`, `advice-phrases.test.ts`.
  - Run `git status --short` (read only). Confirm the changed existing files are only `apps/trade-checker/ui/trade-app.tsx`, `apps/trade-checker/ui/form-state.ts`, `apps/trade-checker/ui/trade-checker.css`, `apps/trade-checker/i18n/en.json` and `apps/trade-checker/i18n/bn.json`; no must-not-change file is modified; no `package.json` or lock file changed; no report file was written into the repository.
  - Report anything skipped, guessed, or not run.
  - Rules: write no user-facing text; touch none of the must-not-change files (`apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `tests/trade-checker/rate-literals.test.ts`, `tests/trade-checker/rounding-scan.test.ts`, `tests/trade-checker/planning-words.test.ts`, `apps/trade-checker/src/rounding.ts`, anything under `skeleton/` or `apps/physics`); no `git checkout`, `git reset`, `git clean` or `git stash`; no commit and no push; no test report file in the repo (never run Vitest with an output-file option); pass these rules to every sub-agent.
  - Ensure all tests pass, ask the user if questions arise.
  - _Requirements: 1.8, 12.1, 12.6, 12.7_

## Notes

- No task is ticked. Each task leaves `npm test` green unless it says it stops and reports.
- Task 6 must run before task 8. The order is fixed: the keys must exist before the panel is mounted.
- The five property tests are written inside the test tasks that own their code (Property 1 in task 2, Properties 2 to 5 in task 3.2), not as separate sub-tasks.
- Guesses and items not run: no test has been run for this spec; the `vi.mock` call count (9.2); a "Run again" case with different figures (9.1); the oracle comparison Seeds (5.2); whether `form-state.ts` has a `language` action and whether `read-field.ts` needs no change (7); the Content_Pack placeholders matching Requirement 10.3 (6).

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2"] },
    { "id": 3, "tasks": ["3.1"] },
    { "id": 4, "tasks": ["3.2"] },
    { "id": 5, "tasks": ["4"] },
    { "id": 6, "tasks": ["5.1"] },
    { "id": 7, "tasks": ["5.2"] },
    { "id": 8, "tasks": ["5.3"] },
    { "id": 9, "tasks": ["6"] },
    { "id": 10, "tasks": ["7"] },
    { "id": 11, "tasks": ["8.1"] },
    { "id": 12, "tasks": ["8.2"] },
    { "id": 13, "tasks": ["9.1"] },
    { "id": 14, "tasks": ["9.2"] },
    { "id": 15, "tasks": ["9.3"] },
    { "id": 16, "tasks": ["10"] }
  ]
}
```
