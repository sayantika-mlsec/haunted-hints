# Requirements Document

## Introduction

This spec adds a Losing-streak simulator panel to the Trade checker (`apps/trade-checker`). It builds on `trade-checker-app`: the `analyseTrade` result, the Edge check panel and its win-rate input, the learning-mode lock and number hiding, and the catalogue key lists.

The simulator is a Monte Carlo run. It makes many pretend runs of trades. In each run, every trade wins with the win rate the learner typed in the Edge check, and loses otherwise. Trades are independent. The panel reports how long the losing streak gets, and what that streak costs at the stop.

The panel reads three values that already exist on the page: the win rate (the Edge check input), the net loss at the stop after costs, and the account size. It adds two inputs of its own (trades in each run, streak length to check) and one button ("Run again"). It adds no second win-rate input.

The random generator and the counting are pure TypeScript in `apps/trade-checker/src/simulator/`, under the Trade_Logic rules of `trade-checker-app` (Requirement 11 there). The same inputs and the same seed give the same output on every machine.

This document states what the later design must settle. It writes no user-facing text. Texts come from the Content_Pack, as in `trade-checker-app` Requirement 10.

## Glossary

- **Trade_Checker_App**: The package in `apps/trade-checker`.
- **Trade_Logic**: Pure TypeScript in `apps/trade-checker/src`, with no React and no DOM.
- **Trade_UI**: The React screens in `apps/trade-checker/ui`.
- **Simulator_Logic**: The new Trade_Logic modules in `apps/trade-checker/src/simulator/`.
- **Simulator_Panel**: The new Trade_UI section that shows the simulator inputs, button, results, and assumptions.
- **Analysis**: The result of `analyseTrade`. The Simulator_Panel is built from an Analysis of kind `ready`.
- **Edge_Ready**: The state in which the Analysis has kind `ready`, `analysis.edge.status` is `ok`, and `analysis.winRateError` is `null`. Shares are then at least 1.
- **Win_Rate_Percent**: The win rate typed in the Edge check input, as a percent (`analysis.trade.winRate`).
- **Win_Basis_Points**: The Win_Rate_Percent turned into a whole number of steps of 0.01 percent, from 0 to 10000.
- **Net_Stop_Loss**: `analysis.position.netStopLoss`, the loss at the stop after costs, for the whole position.
- **Account**: `analysis.trade.account`.
- **Run**: One pretend sequence of trades. A trade is a win or a loss.
- **Trades_Per_Run**: The whole number of trades in each Run, from 1 to 1000.
- **Run_Count**: The constant 2000, the number of Runs in one simulation.
- **Streak_List**: The list of the Longest_Streak value of every Run, returned by the simulation function for one combination of Win_Basis_Points, Trades_Per_Run, Run_Count, and Seed.
- **Longest_Streak**: The greatest number of losing trades in a row inside one Run. A Run with no loss has a Longest_Streak of 0.
- **Check_Length**: The streak length to check, a whole number from 1 up to Trades_Per_Run.
- **Base_Seed**: A constant whole number held in the simulator constants.
- **Seed_Counter**: A whole number in Trade_UI state, starting at 0. The "Run again" button adds 1.
- **Seed**: The whole number the generator starts from. It is a pure function of Base_Seed and Seed_Counter.
- **Generator**: The integer random-number generator in Simulator_Logic.
- **Rank**: The position, counted from 1, in the list of Runs sorted by Longest_Streak from least to greatest.
- **MEDIAN_PERCENT**: The exported constant 50.
- **HIGH_PERCENT**: The exported constant 95.
- **Median_Streak**: The Longest_Streak at the Rank for MEDIAN_PERCENT.
- **High_Streak**: The Longest_Streak at the Rank for HIGH_PERCENT.
- **Max_Streak**: The greatest Longest_Streak over all Runs.
- **Hit_Share**: The percent of Runs whose Longest_Streak is at least Check_Length.
- **Streak_Loss**: `High_Streak × Net_Stop_Loss`, in the currency of the Profile.
- **Streak_Loss_Percent**: `Streak_Loss ÷ Account × 100`.
- **Exact_Chance_Oracle**: A test helper that computes the exact chance of at least one losing run of length k in n trades.
- **SIM_KEYS**: The new exported list of catalogue keys that this spec adds.
- **Content_Pack**: The supplied English and Bengali texts. Kiro copies them and writes none of its own.
- **Formatter**: The `fmt` function made by `createFormatter` in `apps/trade-checker/ui/display.ts`.
- **Started_State**: The state defined in `trade-checker-app` Requirement 13 criterion 18 and implemented as `started` in `trade-app.tsx`: a learning problem has started and has not ended.
- **Scan_Set**: The existing scans that read `apps/trade-checker`: `source-scan.test.ts`, `rounding-scan.test.ts`, `rate-literals.test.ts`, `planning-words.test.ts`, `ui-source-scan.test.ts`, and `advice-phrases.test.ts`.

## Requirements

### Requirement 1: Placement and source rules

**User Story:** As a maintainer, I want the simulator logic in its own pure folder and the panel in the existing UI folder, so that the existing scans and typecheck rules keep passing.

#### Acceptance Criteria

1. THE Simulator_Logic SHALL live in `apps/trade-checker/src/simulator/` and SHALL be type-checked by `apps/trade-checker/tsconfig.json`, which has no DOM lib.
2. THE Simulator_Panel SHALL live in `apps/trade-checker/ui/` and SHALL import the Simulator_Logic by relative path.
3. THE Simulator_Logic SHALL import neither `react` nor `react-dom`, SHALL use none of the browser globals of `FORBIDDEN_GLOBALS` in `tests/helpers/scan.ts`, and SHALL contain no `Math.` use, no `toFixed`, no `toPrecision`, no `toLocaleString`, no `Intl.NumberFormat`, no `parseFloat`, no `parseInt`, no bare `Number(`, no `style`, and no `TODO`.
4. THE Simulator_Logic SHALL contain no string literal that has a letter and a space. EVERY error code in the Simulator_Logic SHALL be a single token with no space, written as a colon code such as `sim:trades-invalid`.
5. THE Simulator_Logic and the new tests SHALL contain no code literal equal to a rate value of `RATE_ENTRIES` other than 0, 1, and 100. The scan in `tests/trade-checker/rate-literals.test.ts` compares by numeric value, over every file under `apps/trade-checker/` except `fees/rates.ts` and every file under `tests/trade-checker/` except `rate-table.test.ts`, and ignores comments and string bodies. The rejected values, read from `apps/trade-checker/fees/rates.ts`, are exactly 0.1, 0.001, 0.00307, 0.0001, 18, 0.015, 15.34, 20.6, 0.01, 0.000195, and 9.79. THE new code and tests SHALL NOT contain any of these as a number literal, in any written form with the same value (for example `0.10` or `1e-1`). A tolerance, a threshold, or a step of 0.01 is therefore also rejected and SHALL be written another way (for example as an integer count of steps, or inside a comment or a string). THE win-rate step SHALL be written as the integer 10000 and the percent scale as the integer 100. THE literals 0.375, 0.8101, 0.9758, 0.4897, 0.5443, 0.5, 2000, 10000, 55.559, 5555, and 5556 equal none of the rejected values and are allowed as code literals.
6. THE Simulator_Logic SHALL NOT import from `tests/` and SHALL NOT import from `skeleton/src`.
7. THE Simulator_Logic SHALL NOT add a code to `RuleErrorCode` and SHALL NOT add a key under the prefix `trade.rule.`, because `tests/trade-checker/trade-keys.test.ts` pins 16 keys with that prefix.
8. THE work SHALL NOT change any file in `skeleton/` or `apps/physics`, SHALL NOT change `apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, or `planning-words.test.ts`.

### Requirement 2: Integer random generator

**User Story:** As a learner, I want the same inputs to give the same result every time on every machine, so that a number on the page can be checked again.

#### Acceptance Criteria

1. THE Generator SHALL use integer arithmetic only. IT SHALL use no floating-point division, no `Math.` function, and no `Date` or timer.
2. THE Generator SHALL give the same sequence for the same Seed on every machine and every JavaScript engine.
3. THE Generator SHALL never reach a state of zero, for any Seed from 0 up to the largest whole number the Generator accepts. THE Seed-to-state mapping SHALL be stated in the design, and a test SHALL check that Seed 0 gives a non-zero first state.
4. THE Generator MAY be xorshift32 (shifts and xor on an unsigned 32-bit state) or another integer-only generator. IF the Generator is not xorshift32, THEN the design SHALL show that it meets criteria 1 to 3.
5. THE Simulator_Logic SHALL decide one trade as a win WHEN `state % 10000 < Win_Basis_Points`, where `state` is the Generator state after one step. A Win_Basis_Points of 0 SHALL give no win and a Win_Basis_Points of 10000 SHALL give a win on every trade.
6. THE Simulator_Logic SHALL take exactly one Generator step for each trade, in order: Run 1 trade 1, Run 1 trade 2, and so on to the last trade of the last Run, from one stream that starts at the Seed. THE Simulator_Logic SHALL NOT restart the Generator between Runs. A test SHALL rely on this order.
7. THE design SHALL state the modulo bias of the Generator for the chosen rule. FOR xorshift32 over the states 1 to 4294967295, the count 4294967296 = 429496 × 10000 + 7296 gives residues 0 to 7295 one more state than residues 7296 to 9999, with the missing zero state taking one state from residue 0. THE bias in any win chance is then at most 7296 ÷ 4294967295, about 0.0000017. THE design SHALL confirm or correct this figure, and SHALL state that this bias is far below the simulation standard error at 2000 Runs.
8. THE design SHALL state the win-rate step rule: Win_Basis_Points is the Win_Rate_Percent cut off (rounded down) to a whole step of 0.01 percent, or rounded to the nearest step. THE design SHALL choose one rule. THE code, a test, and the text of the key `trade.sim.assumption-win-rate-step` SHALL all follow that one rule. A suggested way to cut off, not yet checked, is `floorCents` of `toDecimal(Win_Rate_Percent)` from `rounding.ts`, which gives a BigInt that `wholeToNumber` turns into a number.
9. THE test suite SHALL pin the step rule with a hand case: a Win_Rate_Percent of 55.559 gives Win_Basis_Points of 5555 under cut-off and 5556 under nearest-step, and the test SHALL assert the value of the chosen rule. A Win_Rate_Percent of 40 SHALL give 4000 and a Win_Rate_Percent of 100 SHALL give 10000.
10. WHERE `tests/trade-checker/helpers/rng.ts` (`makeRng`, mulberry32) can be mirrored without `Math.`, THE design MAY mirror it. THE work SHALL NOT edit `rng.ts`. Mulberry32 as written there uses `Math.imul`, `Math.floor`, and a float division by 4294967296, so a mirror needs a hand-written 32-bit multiply and an integer output. IF the design mirrors it, THEN a test SHALL compare the integer sequence of the mirror with the 32-bit output of `makeRng` for at least one Seed before the division.

### Requirement 3: Simulation of Runs

**User Story:** As a learner, I want many pretend runs of independent trades, so that I can see how long a losing streak gets.

#### Acceptance Criteria

1. THE Simulator_Logic SHALL export one pure function that takes Win_Basis_Points, Trades_Per_Run, Run_Count, and a Seed, and returns the Longest_Streak of every Run. THE function SHALL change none of its arguments and SHALL read no state outside its arguments.
2. WHEN the same arguments are given twice, THE function SHALL return equal results.
3. THE function SHALL count a loss as a trade that is not a win by Requirement 2 criterion 5, SHALL count a streak as consecutive losses inside one Run, and SHALL reset the streak count to 0 at each win and at the start of each Run.
4. THE Longest_Streak of every Run SHALL be a whole number from 0 up to Trades_Per_Run.
5. WHEN Win_Basis_Points is 0, THE function SHALL return a Longest_Streak equal to Trades_Per_Run for every Run. WHEN Win_Basis_Points is 10000, THE function SHALL return a Longest_Streak of 0 for every Run.
6. THE function SHALL treat trades as independent: the win chance of a trade SHALL NOT depend on earlier trades.
7. THE Run_Count SHALL be the constant 2000 and the Base_Seed SHALL be a constant, both in the simulator constants and neither typed by the user.
8. THE Simulator_Logic SHALL NOT use a timer, a worker, or an asynchronous call to run the simulation. THE largest case, 2000 Runs of 1000 trades, takes 2000000 Generator steps.

### Requirement 4: Percentile rule

**User Story:** As a learner, I want the "half of runs" and "95 of every 100 runs" figures to follow one stated rule, so that I can check them by hand.

#### Acceptance Criteria

1. THE Simulator_Logic SHALL export `MEDIAN_PERCENT` with the value 50 and `HIGH_PERCENT` with the value 95.
2. THE Simulator_Logic SHALL compute the Rank for a percent P as `ceil(P × Run_Count ÷ 100)`, using integer arithmetic only. THE ceiling SHALL be written as `(P × Run_Count + 99)` divided by 100 with the quotient cut off, or an equal integer form. THE Rank SHALL NOT use `Math.ceil` or a floating-point division.
3. THE Simulator_Logic SHALL sort the Longest_Streak values from least to greatest and SHALL return the value at the Rank (the nearest-rank method). THE sort SHALL NOT change the array of the caller.
4. THE Median_Streak SHALL be the value at the Rank for MEDIAN_PERCENT, and THE High_Streak SHALL be the value at the Rank for HIGH_PERCENT.
5. WITH Run_Count 2000, THE Rank for MEDIAN_PERCENT SHALL be 1000 and THE Rank for HIGH_PERCENT SHALL be 1900.
6. THE test suite SHALL include a test that pins `MEDIAN_PERCENT` to 50 and `HIGH_PERCENT` to 95, with a comment that the English and Bengali texts of the keys `trade.sim.result.median` and `trade.sim.result.high` state "half" and "95 of every 100", so that a change of either constant needs a review of those texts.

### Requirement 5: Outputs

**User Story:** As a learner, I want to see how bad a losing streak can get and what it costs, so that I can judge whether I could stand it.

#### Acceptance Criteria

1. WHEN a simulation has run, THE Simulator_Panel SHALL show the Median_Streak through the key `trade.sim.result.median` with the placeholder `{streak}`.
2. THE Simulator_Panel SHALL show the High_Streak through the key `trade.sim.result.high` with the placeholder `{streak}`.
3. THE Simulator_Panel SHALL show the Max_Streak through the key `trade.sim.result.longest` with the placeholder `{streak}`.
4. THE Simulator_Panel SHALL show the Hit_Share through the key `trade.sim.result.chance` with the placeholders `{share}` and `{length}`, where `{share}` is the Hit_Share with 1 decimal and `{length}` is Check_Length.
5. THE Simulator_Logic SHALL compute the Hit_Share as `hits × 100 ÷ Run_Count`, where `hits` is the count of Runs with a Longest_Streak of at least Check_Length. THE Hit_Share SHALL NOT be rounded before display.
6. THE Simulator_Panel SHALL show the Streak_Loss and the Streak_Loss_Percent through the key `trade.sim.result.loss` with the placeholders `{streak}`, `{amount}`, and `{percent}`, where `{streak}` is the High_Streak, `{amount}` is the Streak_Loss with 2 decimals, shown with the currency symbol in the same way as the other money outputs (see criterion 10), and `{percent}` is the Streak_Loss_Percent with 2 decimals.
7. THE Simulator_Logic SHALL compute the Streak_Loss as `High_Streak × Net_Stop_Loss` and the Streak_Loss_Percent as `Streak_Loss ÷ Account × 100`, and SHALL NOT round either value before display.
8. THE Simulator_Panel SHALL show the Run_Count through the key `trade.sim.runs-note` with the placeholder `{runs}`.
9. THE Simulator_Panel SHALL format every number it shows with the Formatter, which uses `displayNumber`, and SHALL NOT call `toFixed`, `toPrecision`, `toLocaleString`, `Intl.NumberFormat`, `parseFloat`, `parseInt`, or `Math.round`, `Math.floor`, or `Math.ceil`.
10. THE Simulator_Panel SHALL show the currency symbol of Streak_Loss the way `OutputsPanel`, `ChargesTable`, and `EdgePanel` do. In those panels `trade-app.tsx` passes `currencySymbol={t(CURRENCY_KEY[analysis.trade.profile])}`, where `CURRENCY_KEY` (from `apps/trade-checker/src/currency.ts`) maps the Profile to the catalogue key `trade.currency.inr` or `trade.currency.usd`, and the panel renders the symbol in `<span className="trade-currency">` before the number in `<span className="trade-number">{fmt(value, 2)}</span>`. THE Simulator_Panel SHALL take the `currencySymbol` text as a prop in the same way. THE Simulator_Panel SHALL NOT use `CURRENCY_SYMBOL` for display, which is the raw symbol used for units in the learning plan. WHERE the key `trade.sim.result.loss` takes `{amount}` as one placeholder, the design SHALL state how the symbol and the number are joined into `{amount}`, and this is a guess to be settled in the design.
11. THE output of each of criteria 1 to 8 SHALL be traceable: a test SHALL recompute each figure from the list of Longest_Streak values and the three page values, with the working in a comment.

### Requirement 6: Inputs and validation

**User Story:** As a learner, I want to choose how many trades each run has and which streak length to check, so that I can ask the question I care about.

#### Acceptance Criteria

1. THE Simulator_Panel SHALL offer a Trades_Per_Run input with the label key `trade.sim.field.trades`, and a Check_Length input with the label key `trade.sim.field.streak`.
2. THE starting value of the Trades_Per_Run input SHALL be 100 and the starting value of the Check_Length input SHALL be 5, both held as named constants in the simulator folder.
3. THE Simulator_Panel SHALL read each input with `parseAnswer` from the Skeleton_Package, so that Bengali digits are converted to 0-9 before checking.
4. IF Trades_Per_Run is not a whole number from 1 to 1000, THEN THE Simulator_Logic SHALL return a Simulator rule error with the code `sim:trades-invalid` and THE Simulator_Panel SHALL show the text of the key `trade.sim.rule.trades-invalid` with the placeholder `{max}` set to 1000 next to the input.
5. IF Check_Length is not a whole number from 1 up to Trades_Per_Run, THEN THE Simulator_Logic SHALL return a Simulator rule error with the code `sim:streak-invalid` and THE Simulator_Panel SHALL show the text of the key `trade.sim.rule.streak-invalid` next to the input. WHEN Trades_Per_Run is itself invalid, THE Simulator_Logic SHALL return the `sim:trades-invalid` error and SHALL report `sim:streak-invalid` only WHEN Check_Length is not a whole number of at least 1.
6. THE largest allowed Trades_Per_Run (1000) SHALL be one named constant, and the `{max}` placeholder SHALL be filled from that constant.
7. THE Simulator_Logic SHALL return the errors as a list in a fixed order: Trades_Per_Run first, Check_Length second. THE same input SHALL give the same list.
8. WHILE any Simulator rule error exists, THE Simulator_Panel SHALL show no result and SHALL keep the other sections of the page unchanged.
9. THE Simulator_Panel SHALL give each input a visible label linked to the input, and SHALL set `aria-invalid` and `aria-describedby` on an input with an error, using the same field component as the other inputs (`NumberField`).
10. THE Simulator_Panel SHALL add no win-rate input. THE win rate SHALL come from the Edge check input, which stays the only win-rate input on the page.
11. THE text of Trades_Per_Run and Check_Length SHALL be kept with the other input texts in the form state, and a typed change of either SHALL count as a change of an input for the example label (`trade-checker-app` Requirement 15 criterion 3). THE "Run again" button SHALL NOT count as a change of an input.
12. WHEN the example reset button is pressed, THE form state SHALL restore Trades_Per_Run and Check_Length to their starting values, and THE Seed_Counter SHALL return to 0. This criterion is a design choice made here, not copied from `trade-checker-app`.

### Requirement 7: Visibility, seed, and "Run again"

**User Story:** As a learner, I want the simulator to appear only when it has a win rate to use, and I want a new draw on demand, so that I can see how much one draw varies.

#### Acceptance Criteria

1. THE Simulator_Panel SHALL render its inputs, button, results, and assumptions only WHILE Edge_Ready holds.
2. WHILE the Analysis has kind `ready` and Edge_Ready does not hold (the win-rate input is empty or has an error), THE Trade_UI SHALL show the simulator section heading (key `trade.app.section.simulator`) and the prompt (key `trade.sim.prompt`), and SHALL show no simulator input, no button, and no result.
3. WHILE the Analysis has kind `invalid` or `zero-shares`, THE Trade_UI SHALL show no simulator section, as for the other result sections. This is a design choice made here.
4. THE Trade_UI SHALL place the simulator section after the Edge check section and before the learn section, so that the DOM order is the visual order (`trade-checker-app` Requirement 16 criterion 5).
5. THE Simulator_Panel SHALL NOT contain a `<fieldset>`, because `tests/trade-checker/ui-inputs.test.tsx` expects exactly one `fieldset` on the page.
6. THE Simulator_Panel SHALL show an intro (key `trade.sim.intro`) WHILE Edge_Ready holds.
7. THE Simulator_Panel SHALL offer a button labelled by the key `trade.sim.run-again`. WHEN the button is pressed, THE Trade_UI SHALL add 1 to the Seed_Counter and THE Simulator_Panel SHALL show the result of the new Seed.
8. THE Seed_Counter SHALL be held in Trade_UI state, not in the Trade_Logic, and SHALL start at 0 on page load.
9. THE Seed SHALL be computed by integer arithmetic from Base_Seed and Seed_Counter, and different Seed_Counter values from 0 to at least 1000 SHALL give different Seeds.
10. FOR a given Win_Rate_Percent, Trades_Per_Run, Check_Length, and Seed_Counter, THE Simulator_Panel SHALL show the same figures on every render and on every machine.
11. WHEN the language changes, THE Simulator_Panel SHALL show the same figures in the new language and SHALL keep the Seed_Counter and both input texts.
12. WHEN Trades_Per_Run, Check_Length, or the Seed_Counter changes, THE Trade_UI SHALL NOT rebuild the Lesson_Engine and SHALL NOT change the learning problem, because none of the three is a learning input.

### Requirement 8: Learning-mode lock and hiding

**User Story:** As a learner who is working a learning problem, I want the simulator to follow the same lock and hiding as the other panels, so that it cannot show an answer I have not worked out.

#### Acceptance Criteria

1. THE Trade_UI computes `started` as `learning && !isEnded(engineState)`. WHILE `started` is true, THE Simulator_Panel SHALL disable the Trades_Per_Run input, the Check_Length input, and the "Run again" button, with the `disabled` attribute set on each control. This copies how the win-rate input does it (`disabled={started}` on the Edge panel input) and does not use a fieldset.
2. WHEN `started` becomes false, THE Simulator_Panel SHALL enable the three controls again.
3. THE Simulator_Panel SHALL take the Formatter as a prop and SHALL pass every number it shows through that Formatter. THIS covers the three streak counts, the Check_Length in `{length}`, the Hit_Share, the Streak_Loss, the Streak_Loss_Percent, and the Run_Count.
4. WHILE `started` is true, THE Formatter SHALL return the text of the key `trade.learn.hidden` in place of any number whose display text equals the display text of an unresolved step answer, as `createFormatter` already does.
5. THE input boxes of the panel SHALL NOT be masked, because they hold the learner's own settings (as for the other panels).
6. THE test suite SHALL render the Simulator_Panel with a Formatter built from a hidden set that holds the display text of each figure, and SHALL assert that none of those texts appears in the panel and that the hidden-label text appears in their place.
7. THE test suite SHALL render the whole app with the Edge check ready, press the start button, and assert that the three controls of criterion 1 are disabled, and assert that they are enabled after the learning problem ends or is left.

### Requirement 9: Assumptions on the page

**User Story:** As a learner, I want the simulator to say what it assumes, so that I do not read the figures as a forecast.

#### Acceptance Criteria

1. WHILE Edge_Ready holds, THE Simulator_Panel SHALL show these assumption statements, each from its own key: `trade.sim.assumption-independent` (trades are independent), `trade.sim.assumption-fixed-size` (every trade has the same size and ends at the target or at the stop), `trade.edge.assumption-typed` (the win rate is typed by the user), and `trade.sim.assumption-win-rate-step` (the win rate is used in steps of 0.01 percent).
2. THE key `trade.edge.assumption-typed` SHALL be reused with no new text and no copy under a new key.
3. THE text of `trade.sim.assumption-win-rate-step` SHALL describe the step rule chosen under Requirement 2 criterion 8 (cut off or rounded), and the Content_Pack text SHALL be checked against the design before release.
4. THE Simulator_Panel SHALL NOT claim a forecast and SHALL contain no Advice_Phrase of `trade-checker-app` Requirement 7 criterion 13. THE existing `advice-phrases.test.ts` scans `en.json` and SHALL pass with the new texts.

### Requirement 10: Catalogue keys

**User Story:** As a maintainer, I want the new keys in one list and one test, so that the existing key counts stay true.

#### Acceptance Criteria

1. THE work SHALL add a new file `apps/trade-checker/src/sim-keys.ts` that exports `SIM_KEYS`, a list of exactly these 17 keys: `trade.app.section.simulator`, `trade.sim.intro`, `trade.sim.field.trades`, `trade.sim.field.streak`, `trade.sim.run-again`, `trade.sim.prompt`, `trade.sim.rule.trades-invalid`, `trade.sim.rule.streak-invalid`, `trade.sim.result.median`, `trade.sim.result.high`, `trade.sim.result.longest`, `trade.sim.result.chance`, `trade.sim.result.loss`, `trade.sim.runs-note`, `trade.sim.assumption-independent`, `trade.sim.assumption-fixed-size`, and `trade.sim.assumption-win-rate-step`.
2. THE work SHALL NOT add any key of `SIM_KEYS` to `TRADE_UI_KEYS`, `COST_KEYS`, or `APP_KEYS`, and SHALL NOT edit `apps/trade-checker/src/trade-keys.ts` or `apps/trade-checker/src/keys.ts`.
3. THE keys SHALL carry these placeholders and no others: `trade.sim.rule.trades-invalid` has `{max}`; `trade.sim.result.median`, `trade.sim.result.high`, and `trade.sim.result.longest` have `{streak}`; `trade.sim.result.chance` has `{share}` and `{length}`; `trade.sim.result.loss` has `{streak}`, `{amount}`, and `{percent}`; `trade.sim.runs-note` has `{runs}`. THE other keys of `SIM_KEYS` have no placeholder.
4. THE work SHALL add the 17 entries to `apps/trade-checker/i18n/en.json` as plain strings and to `apps/trade-checker/i18n/bn.json` as `{ "text": "...", "review": "needs-review" }`. THE texts SHALL come from the Content_Pack. IF the Content_Pack has no text for a key, THEN Kiro SHALL list the key as missing and SHALL NOT write text for it.
5. THE English and Bengali text of each key SHALL hold the same set of `{name}` placeholders, SHALL use Western digits only, and SHALL contain no key under `engine.` or `ui.`.
6. THE reused keys `trade.edge.win-rate` and `trade.edge.assumption-typed` already exist in `EDGE_KEYS` and SHALL get no new entry.
7. THE work SHALL add the new test `tests/trade-checker/sim-keys.test.ts` that checks: `SIM_KEYS` holds 17 distinct keys; every key starts with `trade.`; no key starts with `engine.`, `ui.`, `trade.rule.`, or `trade.run.`; `SIM_KEYS` shares no key with `TRADE_UI_KEYS` or `COST_KEYS`; every key is present and non-empty in both `en.json` and `bn.json`; every Bengali entry has `review` set to `needs-review`; the placeholder sets of criterion 3 hold in both languages; the merge with the shared catalogue has no `key-collision`.
8. THE new test SHALL NOT change `tests/trade-checker/catalogues.test.ts`, which checks `COST_KEYS` and `TRADE_UI_KEYS` only and does not require `en.json` to equal those lists.

### Requirement 11: Tests

**User Story:** As a maintainer, I want an exact oracle and hand-worked cases, so that a wrong streak count or a biased generator fails at once.

#### Acceptance Criteria

1. THE work SHALL add a test helper `tests/trade-checker/helpers/streak-oracle.ts` that exports the Exact_Chance_Oracle: for n trades, a streak length k, and a win chance w, it returns the exact chance of at least one losing streak of k or more, by dynamic programming over the current losing-run length (states 0 to k − 1, plus an absorbing state once a run of k is reached). THE oracle SHALL use no randomness and SHALL NOT import the Simulator_Logic.
2. THE test suite SHALL check the oracle on a hand case with the working in a comment: n 3, k 2, win rate 50% gives 0.375, because the sequences with a run of at least 2 losses are LLL, LLW, and WLL, which is 3 of 8 equally likely sequences. THE test SHALL also check n 1, k 1 (the chance equals the loss chance) and k equal to n (the chance equals the loss chance to the power n).
3. THE test suite SHALL compare the simulated Hit_Share with the oracle for at least 4 cases with fixed Seeds and Run_Count 2000. THE tolerance SHALL be at least 4 standard errors, where the standard error is `sqrt(p × (1 − p) ÷ 2000)` and `p` is the oracle value, with the working shown in a comment. FOR example, with p = 0.8101, the standard error is sqrt(0.8101 × 0.1899 ÷ 2000) = sqrt(0.00007692) = 0.00877, so the tolerance is at least 0.0351. THE cases SHALL be at least: n 100, k 5, win 50%; n 100, k 5, win 40%; n 100, k 8, win 40%; and n 50, k 4, win 60%.
4. THE oracle values for those four cases, computed while this spec was written, are 0.8101, 0.9758, 0.4897, and 0.5443 (to 4 decimals). THESE numbers are a cross-check only. THE tests SHALL compute their own oracle values and SHALL NOT hold these numbers as expected constants.
5. THE test suite SHALL check these edge cases: a win rate of 0% gives a Longest_Streak equal to Trades_Per_Run in every Run, and so Median_Streak, High_Streak, and Max_Streak equal Trades_Per_Run and the Hit_Share is 100; a win rate of 100% gives a Longest_Streak of 0 in every Run and a Hit_Share of 0; Trades_Per_Run of 1 gives values of 0 or 1 only; and Check_Length equal to Trades_Per_Run gives a Hit_Share close to the oracle value for `(1 − w)` to the power n.
6. THE test suite SHALL check determinism: the same arguments and Seed give equal results on two calls, and at least one pair of different Seeds with the same other arguments gives different lists of Longest_Streak values.
7. THE test suite SHALL check the nearest-rank rule on a hand case with 10 Runs, with the working in a comment. FOR the sorted list 0, 1, 1, 2, 2, 3, 3, 4, 5, 9: the Rank for 50 is ceil(50 × 10 ÷ 100) = ceil(5) = 5, so the value is 2; the Rank for 95 is ceil(95 × 10 ÷ 100) = ceil(9.5) = 10, so the value is 9. THE test SHALL also check that an unsorted input of the same values gives the same result and is not changed, and that Run_Count 2000 gives the Ranks 1000 and 1900.
8. THE test suite SHALL check Requirement 5 on a hand case: with Win_Rate_Percent 50, Trades_Per_Run 3, and a fixed list of Longest_Streak values, the Hit_Share, Streak_Loss, and Streak_Loss_Percent equal their hand-worked values, with every expected figure written as a string through `displayNumber`.
9. THE test suite SHALL include these property tests with the tag `Feature: trade-simulator, Property N: <title>`, using the seeded `makeRng` from `tests/trade-checker/helpers/rng.ts` to draw inputs, at most 2000 cases each, `{ timeout: 120_000 }`, and an assertion that every branch below was reached at least once. EACH property test SHALL draw Run_Count of at most 100 (Run_Count is an argument of the simulation function of Requirement 3 criterion 1) and Trades_Per_Run of at most 200, so that 2000 cases stay fast. THE test suite SHALL also include one example test (not a property test) that runs the simulation with the full Run_Count constant of 2000 and Trades_Per_Run of 1000, and asserts that there are 2000 values, that each value is from 0 to 1000, and that two calls with the same Seed give equal lists. Properties:
   - Property 1: the Longest_Streak of every Run is at most Trades_Per_Run and at least 0.
   - Property 2: the Hit_Share is from 0 to 100.
   - Property 3: High_Streak is at least Median_Streak.
   - Property 4: Max_Streak is at least High_Streak.
   - Property 5: the Hit_Share does not rise when Check_Length rises, for the same Seed and other arguments.
   - THE branches to reach are: a win rate of 0, a win rate of 10000 basis points, a win rate strictly between, Trades_Per_Run of 1, Check_Length equal to Trades_Per_Run, and a Check_Length below Trades_Per_Run.
10. THE test suite SHALL check the Generator: Seed 0 gives a non-zero state; a long run of steps (at least 100000) never gives a zero state; the same Seed gives the same first 1000 values; and a hand-worked first value for one Seed is asserted with the working in a comment.
11. THE test suite SHALL check that Win_Basis_Points of 0 never wins and of 10000 always wins on 100000 draws.
12. THE test suite SHALL check the validation of Requirement 6 with at least one bad input per error code (`sim:trades-invalid` for 0, 1001, 2.5, and a non-number; `sim:streak-invalid` for 0, a value above Trades_Per_Run, and 2.5), the order of the list, and that the error list has no entry for a valid pair.
13. THE UI tests SHALL start with the line `// @vitest-environment jsdom` and SHALL cover: the section is absent with an invalid position; the prompt is shown with the Starting_Example (win rate empty) and no simulator control is rendered; the panel is shown after a win rate is typed; the results change after "Run again" for at least one case and return to the first values after the example reset; the language change keeps the figures and the inputs; the learn lock of Requirement 8; the DOM order of Requirement 7 criterion 4; and the call count of Requirement 13 criterion 7.
14. THE tests SHALL carry their hand-worked numbers in comments, SHALL take required arguments in every helper that builds an input, and SHALL write every expected money amount as a string through `displayNumber`.
15. THE new test files SHALL be in `tests/trade-checker/`: `sim-generator.test.ts`, `sim-run.test.ts`, `sim-percentile.test.ts`, `sim-oracle.test.ts`, `sim-validate.test.ts`, `sim-keys.test.ts`, and `ui-simulator.test.tsx`. THE design MAY merge or split these files.

### Requirement 12: Changes to existing files and tests

**User Story:** As a maintainer, I want every change to an existing file listed with its test impact, so that nothing changes by surprise.

#### Acceptance Criteria

1. THE work SHALL change only these existing files, each in the task that needs it:
   - `apps/trade-checker/ui/trade-app.tsx`: render the Simulator_Panel after the Edge check section and hold the Seed_Counter.
   - `apps/trade-checker/ui/form-state.ts`: add the two input texts and their reset, if the design keeps them in the form state (Requirement 6 criterion 11).
   - `apps/trade-checker/ui/trade-checker.css`: add the styles of the panel. A transition or an animation SHALL be paired with a `@media (prefers-reduced-motion: reduce)` block, which `tests/trade-checker/ui-css.test.ts` checks.
   - `apps/trade-checker/i18n/en.json` and `apps/trade-checker/i18n/bn.json`: add the 17 entries of Requirement 10.
2. THE work SHALL add these files: the folder `apps/trade-checker/src/simulator/`, `apps/trade-checker/src/sim-keys.ts`, one or more new files under `apps/trade-checker/ui/` for the panel, `tests/trade-checker/helpers/streak-oracle.ts`, and the test files of Requirement 11 criterion 15.
3. THE work SHALL NOT need a change to `apps/trade-checker/src/index.ts`. IF the design adds exports to it, THEN it SHALL NOT export a rounding helper (`tests/trade-checker/keys.test.ts` and `analyse.test.ts` check that `secFeeDollars`, `toDecimal`, `floorDivide`, `floorCents`, and `compareDecimal` stay unexported).
4. NO existing test needs to change, on these conditions, which were checked by reading the tests:
   - `tests/trade-checker/ui-inputs.test.tsx` counts the page controls (`input, select`) and `fieldset` elements with the Starting_Example loaded, where the win rate is empty. It stays true WHILE the panel renders no input and no fieldset when Edge_Ready does not hold (Requirement 7 criteria 2 and 5).
   - `tests/trade-checker/ui-example-a11y.test.tsx` checks the order of nine sections by selector. It stays true WHILE the new section sits between `.trade-edge-section` and `.trade-learn-section` and uses its own class.
   - `tests/trade-checker/ui-edge.test.tsx` counts `.trade-field-error` elements. It stays true WHILE the prompt of Requirement 7 criterion 2 does not use that class.
   - `tests/trade-checker/ui-form-state.test.tsx` compares form states with `toEqual`. It stays true WHILE `initialForm()` and the reset action stay consistent.
   - `tests/trade-checker/catalogues.test.ts` and `trade-keys.test.ts` read `COST_KEYS` and `TRADE_UI_KEYS` only. They stay true WHILE `SIM_KEYS` is a separate list.
5. IF a task finds that another existing test, scan, or tsconfig setting must change, THEN the task SHALL list the file and the reason before the change is made.
6. THE Scan_Set SHALL pass on the new files with no change to the scans. THE new texts in `en.json` SHALL pass `advice-phrases.test.ts` and `planning-words.test.ts`, and every new file under `apps/trade-checker/ui/` SHALL pass `ui-source-scan.test.ts` (no inline style, no hard-coded user-facing text, no `Math.` use, no banned number-formatting call).
7. THE work SHALL keep `npm test` green at every step, SHALL add no dependency, and SHALL NOT write a test report file into the repository.

### Requirement 13: Compute the streak list once per input combination

**User Story:** As a learner, I want the page to stay fast while I move other inputs, so that typing an account size or dragging a slider does not rerun 2000 pretend runs.

#### Acceptance Criteria

1. THE Trade_UI SHALL compute the Streak_List once for each combination of Win_Basis_Points, Trades_Per_Run, and Seed, and SHALL reuse that Streak_List while the combination stays the same.
2. WHEN the account size, buy price, stop, target, market, a warning setting, or Check_Length changes and the combination of Win_Basis_Points, Trades_Per_Run, and Seed stays the same, THE Trade_UI SHALL NOT call the simulation function again.
3. WHEN Win_Basis_Points, Trades_Per_Run, or Seed changes, THE Trade_UI SHALL call the simulation function once for the new combination.
4. WHEN the language changes, THE Trade_UI SHALL NOT call the simulation function again.
5. THE Median_Streak, High_Streak, Max_Streak, Hit_Share, Streak_Loss, and Streak_Loss_Percent SHALL be derived from the reused Streak_List and the current page values, so that each figure follows an input change at once, with no new simulation.
6. WHILE Edge_Ready does not hold or a Simulator rule error exists, THE Trade_UI SHALL NOT call the simulation function.
7. THE UI test file `tests/trade-checker/ui-simulator.test.tsx` SHALL include a test that counts the calls of the simulation function with a wrapper that calls the real function and records each call (for example `vi.mock` of the simulation module with a `vi.fn` around the real export). THE test SHALL assert: one call after the first ready render; no further call after a change of the account size, the stop, the target, and Check_Length; no further call after a language change; one more call after a change of the win rate; one more call after a change of Trades_Per_Run; and one more call after "Run again".
8. THE count test of criterion 7 is expected to be possible because the simulation function is an exported module function, but this has not been run. IF the panel's import path or the render mode (for example a development double render) makes the count unreliable, THEN the design SHALL name the cause and use another counting point, such as a counter passed to the panel as a prop.

## Assumptions

- **A1 (independent trades).** Each trade wins with the typed win rate whatever happened before. Real trade results can depend on each other, and this simulator does not model that.
- **A2 (same size, two exits).** Every trade has the same Shares and ends at the target or at the stop. Each losing trade loses the Net_Stop_Loss.
- **A3 (typed win rate).** The win rate is typed by the user and is not estimated by the app.
- **A4 (win rate step).** The win rate is used in steps of 0.01 percent (Requirement 2).
- **A5 (what the figures are).** The Median_Streak and the High_Streak describe 2000 pretend Runs of one draw. They are not a forecast, and a different Seed gives slightly different figures.
- **A6 (the loss figure).** The Streak_Loss is the High_Streak times the Net_Stop_Loss. It adds no further cost, no change of position size, and no gain from wins between losses.

## Open decisions for the design

- **S1.** The Generator: xorshift32 or another integer-only rule, and the Seed-to-state mapping (Requirement 2). Recommended, not final: xorshift32.
- **S2.** The win-rate step rule: cut off or nearest step (Requirement 2 criterion 8). The key `trade.sim.assumption-win-rate-step` and its test follow the choice. Recommended, not final: cut off.
- **S3.** How `Seed` is made from Base_Seed and Seed_Counter (Requirement 7 criterion 9).
- **S4.** Whether the two input texts live in `FormState` or in separate panel state (Requirement 6 criterion 11). Recommended, not final: `FormState`.
- **S5.** Whether to mirror `makeRng` (Requirement 2 criterion 10). Recommended, not final: do not mirror `makeRng`.
- **S6.** The names and file split of the simulator modules.

## Unchecked or guessed

- The modulo-bias figure in Requirement 2 criterion 7 is worked by hand and is not yet run in code. The design must confirm it.
- The suggestion to cut off with `floorCents(toDecimal(...))` is not yet run.
- Requirement 7 criterion 3 (no section for an invalid or zero-share position) and Requirement 6 criterion 12 (the reset returns the Seed_Counter to 0) are choices made here, not taken from an earlier spec.
- The four oracle values of Requirement 11 criterion 4 were computed by a throwaway script while writing this spec and match the cross-check values. The script is not in the repository.
- The rejected rate values in Requirement 1 criterion 5 were read from `fees/rates.ts` and checked with a read-only Node command that wrote no file. The full `rate-literals.test.ts` was not run.
- How the currency symbol and the number are joined into the single `{amount}` placeholder (Requirement 5 criterion 10) is a guess left to the design.
- Requirement 13 criterion 8: that a `vi.mock` wrapper can count the calls reliably is a guess and was not run.
- No test was run for this spec. The statements in Requirement 12 criterion 4 come from reading the test files, not from running them.
