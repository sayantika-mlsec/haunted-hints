# Requirements Document

## Introduction

Haunted Hints is one shared learning engine that powers two apps. This spec covers the screens and the trade maths of App 2, Trade checker, in `apps/trade-checker`. It builds on the cost package that already exists there: `calculateCosts`, `Settings`, `DEFAULT_SETTINGS`, the Rate_File (`fees/rates.ts`), the Rounding_Module (`src/rounding.ts`), and the Assumptions_List (`src/assumptions.ts`). It also uses the shared engine in `/skeleton`: the lesson engine with its hint ladder and shared wrong-tries budget, `displayNumber`, `parseAnswer`, `mergeCatalogues`, `translate`, and the shared UI.

The app runs fully in the browser. It has no server, no login, and no storage. It covers stocks and ETFs only, long trades only. It has no futures, no options, and no buy or sell advice.

The spec adds:

- Position inputs with named validation rules (Requirement 2).
- A share count from a risk-per-trade percentage, or a typed share count (Requirement 3).
- 1R, costs at the target and at the stop, profit and loss after costs, and the R-multiple (Requirement 4).
- Break-even price and break-even win rate (Requirement 5).
- A rounding and display rule for every output (Requirement 6).
- Five warnings with editable thresholds, shown as tombstones (Requirement 7).
- An edge check (Requirement 8).
- On-screen statements of scope, the 1R definition, and the assumptions (Requirement 9).
- English and Bengali text (Requirement 10).
- Source rules and the list of existing tests and files that change (Requirement 11).
- Tests for the maths (Requirement 12).
- A learning mode, with a start and a leave button, and with the answers of unresolved steps hidden while it runs (Requirement 13).
- Live sliders (Requirement 14, optional).
- A starting example that fills the first screen with a position that fires all five warnings (Requirement 15).
- Accessibility rules and a hand check (Requirement 16).

Requirement 14 (sliders) is optional. A Lesson_Engine always exists in the Trade_UI. Requirements 1 to 13 and 15 to 16 stand without the sliders.

The Monte Carlo streak simulator, payments, a journal, other markets, and AI answer checking are not part of this spec.

Open decisions are marked "Open decision" in the text and collected in the section "Open decisions". Decisions that the project owner has already taken are written into the requirements as rules and listed under "Resolved decisions". The section "Differences" lists where the code or the steering files differ from this spec. The code wins.

## Glossary

- **Trade_Checker_App**: The package in `apps/trade-checker`, in its screens and logic together.
- **Cost_Package**: The existing modules in `apps/trade-checker/src` that this spec reuses unchanged in behaviour: `calculateCosts`, `Settings`, `DEFAULT_SETTINGS`, the cost keys, and the Assumptions_List.
- **Trade_Logic**: The new pure TypeScript modules of this spec in `apps/trade-checker/src`. They hold no React, no DOM type, and no browser global.
- **Trade_UI**: The React screens of this spec, in the folder `apps/trade-checker/ui`, with their own `tsconfig.json` that has the DOM lib and JSX.
- **Skeleton_Package**: The workspace package `skeleton`, imported only by that name.
- **Profile**: One of `us-stock-etf`, `india-stock-delivery`, `india-etf-delivery`. The user picks the Profile as the market.
- **Cost_Settings**: The existing `Settings` object with `indiaBrokerage`, `indiaDpCharge`, and `usCommission`.
- **Trade_Settings**: The new user values that are not Cost_Settings: the risk-per-trade percentage (Requirement 3), the five warning thresholds (Requirement 7), the optional shares override (Requirement 2), and the optional win rate (Requirement 8).
- **Position_Input**: The values `account`, `buyPrice`, `stop`, `target`, and the Profile.
- **Rate_File**: `apps/trade-checker/fees/rates.ts`, exported as `RATE_ENTRIES`.
- **Rounding_Module**: `apps/trade-checker/src/rounding.ts`. It does integer or BigInt arithmetic only.
- **Assumptions_List**: The existing export `ASSUMPTIONS` of `src/assumptions.ts`.
- **Rule_Error**: A typed error with a stable `code`, a `path`, and the i18n key `trade.rule.<code>` that names the rule that failed. The style follows `CostError`.
- **Shares**: The whole number of shares used in every output.
- **Price_Risk**: `Shares × (buyPrice − stop)`. This is 1R.
- **Cost_At_Target**: `roundTripTotal` of `calculateCosts(profile, settings, shares, buyPrice, target)`.
- **Cost_At_Stop**: `roundTripTotal` of `calculateCosts(profile, settings, shares, buyPrice, stop)`.
- **Gross_Target_Profit**: `Shares × (target − buyPrice)`.
- **Net_Target_Profit**: `Gross_Target_Profit − Cost_At_Target`.
- **Net_Stop_Loss**: `Price_Risk + Cost_At_Stop`, a positive number that is the loss at the stop after costs.
- **R_Multiple**: `Net_Target_Profit ÷ Price_Risk`.
- **Break_Even_Price**: The least price on the Price_Grid at which the profit after costs of selling is zero or above (Requirement 5).
- **Price_Grid**: One hundredth of a currency unit (one cent or one paisa), for every Profile.
- **Break_Even_Win_Rate**: The win rate at which the Edge_Value is zero (Requirement 5).
- **Edge_Value**: `winRate × Net_Target_Profit − (1 − winRate) × Net_Stop_Loss`.
- **Warning**: One of the five checks of Requirement 7.
- **Tombstone**: The visual form of a shown Warning. The Warning content and logic do not depend on the Tombstone styling.
- **Template_Text**: Catalogue text with `{name}` placeholders that the app fills with display strings made by `displayNumber`.
- **Run_Time_Entries**: Catalogue entries, in English and in Bengali, that the Trade_Logic builds at run time for the Learning_Problem (hint 3 and feedback texts that hold numbers), by filling the Learn_Templates. They are merged with the static catalogues by `mergeCatalogues`. They are not in the static JSON files and not in `TRADE_UI_KEYS`.
- **Learn_Templates**: The static Template_Text entries in the Trade_Catalogues, in the reserved key group `trade.learn.template.`, from which the Run_Time_Entries are filled. They are listed in `TRADE_UI_KEYS` (Requirement 13 criterion 11).
- **Minimal_Lesson**: The fixed lesson config that the Trade_UI gives the Lesson_Engine WHEN the position is invalid or Shares is zero. Its keys are in the Trade_Catalogues and in `TRADE_UI_KEYS` (Requirement 10 criterion 9).
- **Content_Pack**: The set of English and Bengali texts for this spec. The texts are supplied text: Kiro copies them and does not write them.
- **Advice_Phrase**: A phrase from the list in Requirement 7 criterion 13 that tells the user to trade.
- **Lesson_Engine**: The shared engine created by `createLessonEngine`, with its hint ladder and shared wrong-tries budget.
- **Learning_Problem**: The `ProblemConfig` that Requirement 13 builds from the current position.
- **Trade_Catalogues**: `apps/trade-checker/i18n/en.json` and `apps/trade-checker/i18n/bn.json`.
- **Fixture**: The worked example of Requirement 12 criterion 1.
- **Defaults_Module**: The one module in `apps/trade-checker/src`, named in the design, that holds the default values of Requirements 3, 7, and 15.
- **Started_State**: The state in which a Learning_Problem has started: from the press of the start button (key `trade.learn.start`) until the problem is completed or the leave button (key `trade.learn.leave`) is pressed (Requirement 13 criterion 18). The words "has started" in this document have this meaning.
- **Starting_Example**: The position the Trade_UI shows on first load: Profile `india-stock-delivery`, account 2000, buy price 100, stop 96, target 104, shares override 12 (Requirement 15).
- **Check_Widths**: The four viewport widths 360, 400, 768, and 1366 pixels.
- **Hand_Check**: The list of manual checks in the section "Hand check" at the end of this document.
- **Scan_Set**: The existing scans that read `apps/trade-checker`: `tests/trade-checker/source-scan.test.ts`, `rounding-scan.test.ts`, `rate-literals.test.ts`, and `planning-words.test.ts`.

## Requirements

### Requirement 1: Package, folders, and wiring

**User Story:** As a maintainer, I want the screens in a separate folder with their own type settings, so that the cost logic keeps its no-DOM rule and the existing scans keep passing.

#### Acceptance Criteria

1. THE Trade_Logic SHALL live in `apps/trade-checker/src` and SHALL be type-checked with `apps/trade-checker/tsconfig.json`, which keeps `include` set to `["src", "fees"]`, sets no `lib`, and sets no `target`.
2. THE Trade_UI SHALL live in `apps/trade-checker/ui`, with its own `apps/trade-checker/ui/tsconfig.json` that extends `../tsconfig.json`, sets `jsx` to `react-jsx`, sets `lib` to `["ES2022", "DOM"]`, and includes `./**/*.ts` and `./**/*.tsx`. THIS SHALL follow the pattern of `skeleton/src/ui/tsconfig.json`.
3. THE on-screen text SHALL live in `apps/trade-checker/i18n/en.json` and `apps/trade-checker/i18n/bn.json`, plus the Run_Time_Entries of Requirement 13, and the Trade_UI SHALL contain no other user-facing text.
4. THE Trade_Checker_App SHALL add the entry files `apps/trade-checker/index.html`, `apps/trade-checker/vite.config.ts`, and `apps/trade-checker/ui/main.tsx`, and the stylesheet `apps/trade-checker/ui/trade-checker.css`, as the physics app does. THE stylesheet SHALL be plain CSS that uses `--hh-*` custom properties.
5. THE `apps/trade-checker/package.json` SHALL add the dependencies `react` and `react-dom` and the dev dependency `vite`, at the same version ranges as `apps/physics/package.json`, and SHALL add the scripts `dev`, `build`, and `preview`.
6. THE root `typecheck` script SHALL add `tsc --noEmit -p apps/trade-checker/ui`, so that `npm test` fails on a type error in the Trade_UI.
7. THE Trade_Checker_App SHALL import the Skeleton_Package only by the names `skeleton`, `skeleton/react`, `skeleton/ui.css`, and `skeleton/theme.css`.
8. THE work SHALL NOT edit any file in `/skeleton` or `apps/physics`.
9. THE app SHALL run fully in the browser, with no network request, no login, and no storage.
10. THE app SHALL ignore the URL hash. The product rule for the `#lesson-2` deep link names physics lessons, and the Trade_Checker_App has no lessons.

### Requirement 2: Position inputs and validation

**User Story:** As a learner, I want each bad input to name the rule it broke, so that I know what to fix.

#### Acceptance Criteria

1. THE Trade_UI SHALL offer inputs for account size, buy price, stop, target, and the market (the three Profiles), and SHALL offer the three Cost_Settings with the values of `DEFAULT_SETTINGS` as their starting values.
2. THE Trade_UI SHALL offer an optional shares override input. WHILE the shares override is empty, THE Trade_Logic SHALL compute Shares by Requirement 3.
3. WHEN the user types a number, THE Trade_UI SHALL read it with `parseAnswer` from the Skeleton_Package, so that Bengali digits are converted to 0-9 before checking.
4. THE Trade_Logic SHALL export one function that checks a Position_Input, the Cost_Settings, and the Trade_Settings, and SHALL return `{ ok: true, ... }` or `{ ok: false, errors }` with a non-empty list of Rule_Errors. THE function SHALL NOT throw for bad input and SHALL NOT change its arguments.
5. IF the account, the buy price, the stop, or the target is not a finite number above zero, THEN THE Trade_Logic SHALL return a Rule_Error with the code `account-invalid`, `buy-price-invalid`, `stop-invalid`, or `target-invalid` and the path `$.account`, `$.buyPrice`, `$.stop`, or `$.target`.
6. IF the Profile is not one of the three Profiles, THEN THE Trade_Logic SHALL return a Rule_Error with the code `market-unknown`.
7. WHEN the buy price and the stop are both valid, IF the stop is not below the buy price, THEN THE Trade_Logic SHALL return a Rule_Error with the code `stop-not-below-buy`. WHEN the buy price and the target are both valid, IF the target is not above the buy price, THEN THE Trade_Logic SHALL return a Rule_Error with the code `target-not-above-buy`.
8. IF a Cost_Settings field is missing, is not a finite number, or is below zero, THEN THE Trade_Logic SHALL return the Rule_Error with the code `setting-invalid` and the path `$.settings.<field>`, using the existing `checkSettings` result.
9. WHEN more than one input is bad, THE Trade_Logic SHALL return all Rule_Errors in one pass, in this order: Profile, account, buy price, stop, target, the ordering rules, Cost_Settings, Trade_Settings, shares override, win rate (`$.winRate`). THE same input SHALL give the same list.
10. THE Trade_UI SHALL show, for each Rule_Error, the text of the key `trade.rule.<code>` next to the input named by the path, and SHALL link the text to the input as Requirement 16 criterion 2 states. EACH such text SHALL name the rule in plain words and SHALL NOT say only "wrong". THE Trade_Catalogues SHALL hold one key `trade.rule.<code>` for every Rule_Error code of Requirements 2, 3, 7, and 8, including `value-not-finite` and `value-too-large`, and each key SHALL be listed in `TRADE_UI_KEYS`.
11. WHILE any Rule_Error with a path other than `$.winRate` exists, THE Trade_UI SHALL show no output, no Warning, and no edge check value. WHILE the only Rule_Error has the path `$.winRate`, THE Trade_UI SHALL hide only the edge check, SHALL show its Rule_Error text next to the win-rate input, and SHALL keep the position outputs and the Warnings visible.
12. IF the share count would be computed from a product that is not finite, THEN THE Trade_Logic SHALL return a Rule_Error with the code `value-not-finite`.

### Requirement 3: Share count

**User Story:** As a learner, I want the share count worked out from my account and my risk limit, so that I can check how many shares the rules allow.

#### Acceptance Criteria

1. THE Trade_Settings SHALL include the risk-per-trade percentage, with the default 1 (percent), held in the Defaults_Module and not in the Rate_File.
2. IF the risk-per-trade percentage is not a finite number above zero and at most 100, THEN THE Trade_Logic SHALL return a Rule_Error with the code `risk-percent-invalid` and the path `$.riskPercent`.
3. WHILE the shares override is empty, THE Trade_Logic SHALL compute `riskShares = floor(account × riskPercent ÷ 100 ÷ (buyPrice − stop))`, and SHALL compute `affordableShares = floor(account ÷ buyPrice)`, and SHALL set Shares to the smaller of the two.
4. THE Trade_Logic SHALL compute both floors on the exact decimal values with the Rounding_Module (BigInt arithmetic), and SHALL NOT use `Math.floor`, `Math.trunc`, or a floating-point division to decide the floor. THE Rounding_Module SHALL turn a whole BigInt result into a number by the route that `centsToDollars` already uses: the BigInt's decimal text, read with the unary plus. THE Trade_Logic SHALL NOT use `Number(`, `parseInt`, or `parseFloat` for this step. THE Shares result SHALL use a new Rounding_Module function that follows this route, and the Break_Even_Price SHALL use `centsToDollars`.
5. THE Rounding_Module SHALL gain the functions that criterion 4, Requirement 5, and the exact comparison of Requirement 7 criterion 8 need, and SHALL keep its rule that it holds no rate. THE Cost_Package SHALL keep its behaviour, and the existing `rounding.test.ts` SHALL pass unchanged.
6. IF Shares is zero, THEN THE Trade_UI SHALL say that Shares is zero and SHALL name each cause that applies: the risk amount `account × riskPercent ÷ 100` is below the loss of one share `buyPrice − stop` (key `trade.shares-zero.risk`), or one share costs more than the account (key `trade.shares-zero.afford`). WHEN Shares is zero, THE Trade_UI SHALL show no cost, profit, or loss output.
7. WHEN the user types a shares override, THE Trade_Logic SHALL use that number as Shares and SHALL NOT apply criteria 3 and 4.
8. IF the shares override is not a whole number of at least 1, THEN THE Trade_Logic SHALL return a Rule_Error with the code `shares-override-invalid` and the path `$.sharesOverride`. THE app accepts whole shares only, although `calculateCosts` accepts any finite number above zero.
9. IF the shares override times the buy price is above the account, THEN THE Trade_Logic SHALL return a Rule_Error with the code `shares-override-exceeds-account`.
10. THE Trade_UI SHALL show whether Shares came from the formula or from the override.
11. IF a whole BigInt result is above the largest whole number that a double holds exactly (9007199254740991), THEN THE Trade_Logic SHALL return a Rule_Error with the code `value-too-large` and the i18n key `trade.rule.value-too-large`, because the unary-plus route loses exactness above that value. THE code `value-not-finite` stays for the non-finite product of Requirement 2 criterion 12.

### Requirement 4: Position outputs

**User Story:** As a learner, I want the risk, the costs, and the result after costs at the target and at the stop, so that I can see the real size of the trade.

#### Acceptance Criteria

1. THE Trade_Logic SHALL compute Price_Risk (1R) as `Shares × (buyPrice − stop)`, with no cost included.
2. THE Trade_Logic SHALL compute Cost_At_Target by calling `calculateCosts(profile, settings, shares, buyPrice, target)` and Cost_At_Stop by calling `calculateCosts(profile, settings, shares, buyPrice, stop)`. EACH side SHALL be costed on its own price: the buy side on the buy price, and the sell side on the exit price.
3. THE Trade_Logic SHALL take every cost only from `calculateCosts`. THE Trade_Logic SHALL contain no cost formula and no rate value, and SHALL NOT read the Rate_File for a rate other than to show the Assumptions_List (Requirement 9).
4. THE Trade_UI SHALL show the charge lines of each result with the name key `chargeKey(line.charge)`, the amount, and the side totals and round-trip total with the keys of `TOTAL_KEYS`, so that every cost is traceable to a line.
5. THE Trade_Logic SHALL compute Net_Target_Profit as `Shares × (target − buyPrice) − Cost_At_Target`.
6. THE Trade_Logic SHALL compute Net_Stop_Loss as `Shares × (buyPrice − stop) + Cost_At_Stop`, shown as a loss.
7. THE Trade_Logic SHALL compute R_Multiple as `Net_Target_Profit ÷ Price_Risk`.
8. IF `calculateCosts` returns `ok: false`, THEN THE Trade_Logic SHALL return its errors as Rule_Errors with the path unchanged and SHALL show no output.
9. WHEN the user changes only the target, THE outputs that depend only on the buy price and the stop (Shares, Price_Risk, Cost_At_Stop, Net_Stop_Loss) SHALL stay equal, and WHEN the user changes only the stop and the shares override is set, THE outputs that depend only on the buy price and the target SHALL stay equal.
10. THE Trade_Logic SHALL NOT round any money value, ratio, or percentage in the middle of a calculation.
11. THE Trade_UI SHALL state, on the same screen as the outputs, that the cost at the target and the cost at the stop are two separate figures, each with its own exit price.

### Requirement 5: Break-even price and break-even win rate

**User Story:** As a learner, I want to see where the trade breaks even after costs, so that I know how far the price must move and how often the target must be hit.

#### Acceptance Criteria

1. THE Trade_Logic SHALL find the Break_Even_Price as the least price `P` on the Price_Grid, with `P > buyPrice`, for which `Shares × (P − buyPrice) − roundTripTotal(calculateCosts(profile, settings, shares, buyPrice, P))` is zero or above.
2. THE Trade_Logic SHALL find `P` by a search on whole units of the Price_Grid with integer arithmetic. THE first tested price SHALL be the least Price_Grid price above the buy price (one unit above the buy price when the buy price has at most two decimals, and the next grid price up when the buy price has more than two decimals). THE search SHALL grow its upper bound by doubling its distance, in grid units, from the first tested price until the profit after costs at the bound is zero or above or the bound reaches the search limit, and SHALL then bisect between the last price that fails and the first price that passes to find the least passing price. THE search SHALL call `calculateCosts` for each tested price, SHALL NOT restate any cost formula (Requirement 4 criterion 3), and SHALL NOT scan the grid one unit at a time.
3. THE search limit SHALL be the least Price_Grid price at or above twice the buy price (twice the buy price itself when that is on the Price_Grid), and the limit price SHALL itself be tested. IF the profit after costs at the limit price is below zero, THEN THE Trade_Logic SHALL return the code `break-even-not-found` and THE Trade_UI SHALL say so.
4. THE Trade_UI SHALL state that the Break_Even_Price is rounded up to the Price_Grid, so that it never understates the price needed.
5. THE Trade_Logic SHALL compute the Break_Even_Win_Rate as `Net_Stop_Loss ÷ (Net_Target_Profit + Net_Stop_Loss)`, the win rate at which the Edge_Value is zero.
6. IF Net_Target_Profit is zero or below, THEN THE Trade_Logic SHALL return the code `break-even-win-rate-unreachable` instead of a win rate, and THE Trade_UI SHALL say that the costs at the target use up the whole gross profit.
7. THE Trade_UI SHALL show the Break_Even_Win_Rate as a percentage and SHALL state its assumption that every trade is identical (the same assumption as Requirement 8 criterion 5).
8. THE test suite SHALL check that the profit after costs at the Break_Even_Price is zero or above and that the profit after costs at one Price_Grid step below is below zero, for every Profile.
9. THE test suite SHALL compare the search of criterion 2 with a plain linear scan of the Price_Grid on a grid of small positions, for every Profile, and SHALL check that both give the same Break_Even_Price or both give `break-even-not-found`. THE Break_Even_Price depends only on the Profile, the Cost_Settings, Shares, and the buy price, so THE grid SHALL hold no stop and no target. THE same test SHALL check, on that grid, that the profit after costs rises with the price: the profit at each next Price_Grid price is equal or higher, with a drop of at most 1e-9 allowed for floating-point noise at the US cent-rounding steps. THE "profit rises" check SHALL scan only the first 5,000 Price_Grid prices above the buy price, or the prices up to the search limit of criterion 3 if that limit comes first. THE grid of small positions SHALL be, for each Profile: buy prices 5, 50, and 500; Shares 1, 7, and 100; and the default Cost_Settings. THE grid SHALL also hold one not-found case for each of three Profiles, and the test SHALL check that both methods give `break-even-not-found` for each: `india-stock-delivery` with buy price 5, Shares 1, and `indiaDpCharge` 15.34; `india-etf-delivery` with buy price 5, Shares 1, and `indiaDpCharge` 15.34; and `us-stock-etf` with buy price 5, Shares 1, and `usCommission` 15. THE design SHALL confirm from `calculateCosts` that all three cases give `break-even-not-found`.
10. WHERE the Profile is `india-stock-delivery`, THE Trade_UI SHALL show a note, from the key `trade.break-even.tick-note`, that Indian stocks trade in price steps of 0.05, so that a Break_Even_Price on the one-hundredth grid may not be an order price. THE note SHALL exist in English and Bengali.

### Requirement 6: Rounding and display rules

**User Story:** As a learner, I want one stated rounding rule for each output, so that I can check any shown number by hand.

#### Acceptance Criteria

1. THE Trade_Logic SHALL round only in the Rounding_Module. THE rules SHALL be: Shares rounds down to a whole number (Requirement 3), the Break_Even_Price rounds up to the Price_Grid (Requirement 5), and the two US fee rules of the Cost_Package stay as they are.
2. THE Trade_Logic SHALL NOT round Price_Risk, Cost_At_Target, Cost_At_Stop, Net_Target_Profit, Net_Stop_Loss, R_Multiple, Break_Even_Win_Rate, Edge_Value, or any Warning ratio before display.
3. WHEN the Trade_UI shows a number, THE Trade_UI SHALL format it with `displayNumber` from the Skeleton_Package, and SHALL NOT call `toFixed`, `toPrecision`, `toLocaleString`, `Intl.NumberFormat`, `parseFloat`, `parseInt`, `Math.round`, `Math.floor`, or `Math.ceil`.
4. THE Trade_UI SHALL show money and the Break_Even_Price with 2 decimals, Shares with 0 decimals, the R_Multiple with 2 decimals, and percentages with 2 decimals.
5. THE Trade_UI SHALL show, for each output, a plain statement of its rounding rule: "rounded down to a whole number" for Shares, "rounded up to the next cent or paisa" for the Break_Even_Price, and "not rounded in the calculation, rounded only for display" for every other output. THE statements SHALL go through i18n.
6. WHERE the Profile is `india-stock-delivery` or `india-etf-delivery`, THE Trade_UI SHALL show the text of the key `trade.note.india-rounding`, which states that India charge lines are not rounded one by one, so a contract note can differ from the shown total by a paisa. THE key `trade.note.india-rounding` SHALL be listed in `TRADE_UI_KEYS`, and THE Trade_UI SHALL NOT show it for the US Profile. THE scope note (`SCOPE_NOTE_KEY`) SHALL NOT repeat this statement.
7. THE currency symbol shown next to a money value SHALL come from the Profile (₹ for the two India Profiles and $ for the US Profile) through catalogue keys, and SHALL be the same in English and Bengali.
8. THE number text shown SHALL use Western digits (0-9) in both languages.

### Requirement 7: Five warnings

**User Story:** As a learner, I want the five risk and cost warnings with the numbers behind them, so that I see why a warning fired.

#### Acceptance Criteria

1. THE Trade_Settings SHALL hold five warning thresholds with these defaults: Warning 1 risk percentage 2, Warning 2 cost-to-target-profit percentage 20, Warning 3 minimum R_Multiple 2, Warning 4 position percentage 50, Warning 5 cost-to-risk percentage 25. THE defaults SHALL live in the Defaults_Module, and each SHALL be editable in the Trade_UI.
2. IF a threshold is not a finite number above zero, THEN THE Trade_Logic SHALL return a Rule_Error with the code `threshold-invalid` and the path `$.thresholds.<warning>`. IF a percentage threshold is above 100, THEN THE Trade_Logic SHALL return the same Rule_Error.
3. THE Trade_Logic SHALL evaluate Warning 1 as `Price_Risk ÷ account × 100` above the Warning 1 threshold.
4. THE Trade_Logic SHALL evaluate Warning 2 as `Cost_At_Target ÷ Gross_Target_Profit × 100` above the Warning 2 threshold. THE base is the gross profit at the target.
5. THE Trade_Logic SHALL evaluate Warning 3 as R_Multiple below the Warning 3 threshold. THE R_Multiple is taken after costs.
6. THE Trade_Logic SHALL evaluate Warning 4 as `Shares × buyPrice ÷ account × 100` above the Warning 4 threshold.
7. THE Trade_Logic SHALL evaluate Warning 5 as `Cost_At_Stop ÷ Price_Risk × 100` above the Warning 5 threshold.
8. WHEN a value equals its threshold, THE Trade_Logic SHALL NOT trigger the Warning, because each rule says "over" or "under". THE comparison SHALL NOT use a rounded value. FOR Warnings 1 and 4, THE Trade_Logic SHALL compare by BigInt cross-multiplication on the exact decimal values of the account, the buy price, the stop, Shares, and the threshold, so that no Warning is triggered or missed because of floating-point error on decimal inputs such as a risk of exactly 2% of the account. FOR Warnings 2, 3, and 5, which use costs from `calculateCosts` that are doubles, THE Trade_Logic SHALL compare the double observed value with the threshold with no rounding, and SHALL use the same double for the comparison that it returns as the observed value (criterion 9).
9. THE Trade_Logic SHALL return, for each Warning, its id, whether it fired, the observed value, and the threshold, so that the Trade_UI can show both numbers.
10. WHEN a Warning fires, THE Trade_UI SHALL show a Tombstone that holds the Warning name, the observed value, and the threshold, as Template_Text from `trade.warning.<id>`.
11. THE Trade_UI SHALL state which exit each cost Warning uses: Warning 2 uses the cost at the target, and Warning 5 uses the cost at the stop.
12. THE Warning content, the Warning logic, and the test results SHALL NOT depend on the Tombstone styling. THE stylesheet SHALL give the Tombstone a shape cue, as Requirement 16 criterion 3 states, and MAY style it as a gravestone shape.
13. THE Warning text and every other catalogue text SHALL describe risk and cost maths only, and SHALL contain no Advice_Phrase. THE Advice_Phrases are these, and no other single word or phrase is an Advice_Phrase: "you should buy", "sell now", "take this trade", "avoid this", "skip this", "buy now", "you should sell", "we recommend", "guaranteed", "risk-free", "sure profit", and "can't lose". THE labels "Buy price", "sell side", and "take-profit" are allowed. A catalogue scan SHALL check the English catalogue text, static and run-time, for each Advice_Phrase without regard to letter case (Requirement 12 criterion 9).
14. WHILE a Warning has not fired, THE Trade_UI SHALL show no Tombstone for it.

### Requirement 8: Edge check

**User Story:** As a learner, I want the average result per trade after costs for a win rate I choose, so that I can see whether the numbers add up over many trades.

#### Acceptance Criteria

1. THE Trade_UI SHALL offer a win-rate input in percent, with no default value.
2. IF the win rate is not a finite number from 0 to 100 inclusive, THEN THE Trade_Logic SHALL return a Rule_Error with the code `win-rate-invalid` and the path `$.winRate`.
3. WHILE the win-rate input is empty, THE Trade_UI SHALL show a prompt to enter a win rate and SHALL show no Edge_Value. THE empty input SHALL NOT be an error.
4. WHEN a valid win rate is given, THE Trade_Logic SHALL compute the Edge_Value as `winRate × Net_Target_Profit − (1 − winRate) × Net_Stop_Loss`, with the win rate as a fraction of 1, and the Trade_UI SHALL show it as the average profit or loss per trade after costs.
5. THE Trade_UI SHALL state that every trade is assumed identical: the same Shares, the same costs, and the same win rate.
6. THE Trade_UI SHALL state that the win rate is typed by the user and the app does not estimate it.

### Requirement 9: On-screen honesty and assumptions

**User Story:** As a learner, I want the screen to say what the figures leave out and which numbers are not fully confirmed, so that I do not read them as exact.

#### Acceptance Criteria

1. THE Trade_UI SHALL show the scope note (the key `SCOPE_NOTE_KEY`) on the same screen as the outputs. THE note SHALL say, in meaning, "broker, exchange, and statutory charges only". THE note SHALL also list what the figures do not model: spread, slippage, exchange access fees, currency conversion, and tax collected at source on US shares.
2. THE Trade_UI SHALL show the 1R definition: "1R is shares × (buy price − stop), the price risk only, with no costs".
3. THE Trade_UI SHALL show the Assumptions_List: every item of `ASSUMPTIONS`, in list order.
4. FOR each item of kind `rate`, THE Trade_UI SHALL read the `value`, `unit`, `status`, `source`, `sourceUrl`, and `verifiedOn` from the matching entry in `RATE_ENTRIES` at run time, and SHALL NOT retype any of them in a source file or in a catalogue. THE Trade_UI SHALL show the value with `displayNumber`, and SHALL show the status through the status keys of criterion 6.
5. FOR each item of the Assumptions_List, THE Trade_UI SHALL show the text of the key `item.key` (the existing `trade.assumption.<id>`).
6. THE Trade_UI SHALL show the unit of a rate through a catalogue key for each member of the `Unit` union, so that the unit is not typed by hand. THE Trade_UI SHALL also show the rate status and the item kind through catalogue keys: one key for each rate status (`confirmed`, `partly-confirmed`, `assumed`) with the pattern `trade.rate-status.<status>`, and one key for each item kind (`rate`, `rule`) with the pattern `trade.assumption-kind.<kind>`. THE keys SHALL exist in English and Bengali and SHALL be listed in `TRADE_UI_KEYS`. THE `source` text comes from the Rate_File and is shown as stored in both languages.
7. THE Trade_UI SHALL show each `sourceUrl` as a link, and SHALL show a text of the key `trade.assumption.no-source` where `sourceUrl` is `null`.
8. THE Trade_UI SHALL show the ideal-assumption statements that apply to the cost figures only through the Assumptions_List and the scope note, and SHALL add no further claim.
9. THE Trade_UI SHALL contain no Advice_Phrase and SHALL NOT recommend a trade.

### Requirement 10: Language and text

**User Story:** As a Bengali-speaking learner, I want every text in my language, so that nothing is shown in English only.

#### Acceptance Criteria

1. THE Trade_UI SHALL get every text through `translate` and `mergeCatalogues` of the Skeleton_Package, using the shared catalogue together with the Trade_Catalogues and the Run_Time_Entries. THE merge SHALL have no `key-collision`.
2. THE Trade_Catalogues SHALL hold every key that the Trade_UI uses, in English and in Bengali, with non-empty text, except the keys of the Run_Time_Entries (Requirement 13 criterion 10). EVERY key SHALL start with `trade.` and none SHALL start with `engine.` or `ui.`.
3. THE Trade_Catalogues SHALL hold every key of the existing `COST_KEYS` (27 keys). THE two files do not exist yet, so THE work SHALL create them.
4. THE keys that this spec adds to the Trade_Catalogues SHALL be exported as one new list, `TRADE_UI_KEYS`, and SHALL NOT be added to `COST_KEYS`, so that the existing count of 27 in `tests/trade-checker/keys.test.ts` stays true. THE filled Run_Time_Entries SHALL NOT be in `TRADE_UI_KEYS`, and THE Learn_Templates, the Minimal_Lesson keys, and the keys `trade.learn.start`, `trade.learn.leave`, and `trade.learn.hidden` (Requirement 13 criteria 18 and 19) SHALL be.
5. THE Bengali entries, static and run-time, SHALL use the form `{ "text": "...", "review": "needs-review" }`, as `apps/physics/i18n/bn.json` does, until the project owner marks an entry as reviewed. `needsReviewKeys` of the Skeleton_Package SHALL list them.
6. THE two Trade_Catalogues SHALL pass `checkParity`, and for each Template_Text key THE English text and the Bengali text SHALL hold the same set of `{name}` placeholders. THE same SHALL hold for each pair of Run_Time_Entries and each pair of Learn_Templates (Requirement 13 criterion 17).
7. THE catalogue text SHALL use Western digits (0-9) only, and SHALL keep the symbols ₹ and $ unchanged in both languages.
8. THE texts SHALL be plain, in short sentences, and SHALL describe risk and cost maths only (`content.md`). THE English and Bengali texts SHALL come from the Content_Pack, which is supplied text. Kiro SHALL write the Content_Pack texts into the catalogues and SHALL NOT invent any text. IF the Content_Pack has no text for a key, THEN Kiro SHALL list the key as missing and SHALL NOT write text for it.
9. THE Trade_UI SHALL use the shared `LanguageToggle` and the shared language handling of the Lesson_Engine. THE Trade_UI SHALL always create one Lesson_Engine, because the `LanguageToggle` needs it. THE engine rules are:
   - THE Trade_UI SHALL create the Lesson_Engine with the current language.
   - WHEN the position is invalid or Shares is zero, THE Trade_UI SHALL give the Lesson_Engine the Minimal_Lesson, so that the language toggle always works. THE keys of the Minimal_Lesson SHALL be in the Trade_Catalogues and in `TRADE_UI_KEYS`, with text from the Content_Pack.
   - WHEN the position changes and no Learning_Problem has started, THE Trade_UI SHALL rebuild the Lesson_Engine with the current language. THE word "started" has the meaning of Requirement 13 criterion 18.
   - WHILE a Learning_Problem has started, THE Trade_UI SHALL NOT rebuild the Lesson_Engine, and the position cannot change (Requirement 13 criterion 18).
   - WHEN the learner presses the leave button, THE Trade_UI SHALL rebuild the Lesson_Engine with the current language (Requirement 13 criterion 18).
   - THE test suite SHALL test that the language toggle works with an invalid position, and that the Lesson_Engine is not rebuilt while a Learning_Problem has started.
10. WHEN the language changes, THE Trade_UI SHALL show every text and every Template_Text in the new language and SHALL keep every input value.

### Requirement 11: Source rules, scans, and files that change

**User Story:** As a maintainer, I want the new code to keep the existing rules, with every change to an existing test or file listed, so that nothing changes by surprise.

#### Acceptance Criteria

1. THE Trade_Logic SHALL import neither `react` nor `react-dom`, SHALL use none of the browser globals in `FORBIDDEN_GLOBALS` from `tests/helpers/scan.ts`, SHALL contain no `Math.` use, no `toFixed`, no `toPrecision`, no `toLocaleString`, no `Intl.NumberFormat`, no `parseFloat`, no `parseInt`, no bare `Number(`, no `style`, no `TODO`, and no string literal that reads like a sentence. THE existing `source-scan.test.ts` and `rounding-scan.test.ts` SHALL keep passing on the files of `apps/trade-checker/src` and `apps/trade-checker/fees` with no change to their rules.
2. THE Trade_UI SHALL contain no `style` attribute, no `.style` access, no inline colour, no `fetch`, no storage, no `Math.` use, none of the number-formatting calls of Requirement 6 criterion 3, no `TODO`, no `tabindex` above 0, and no hard-coded user-facing text in JSX text, `aria-label`, `title`, `alt`, or `placeholder`.
3. THE Trade_UI MAY use React and DOM types, and SHALL NOT import `skeleton/src` or any file outside `apps/trade-checker` by a relative path.
4. THE work SHALL add the new test `tests/trade-checker/ui-source-scan.test.ts` and the new helper `tests/helpers/trade-app-scan.ts` that scan `apps/trade-checker/ui` for the rules of criterion 2 (the rules of `tests/helpers/app-scan.ts` for the physics app, for the folder `apps/trade-checker/ui`). THE existing `tests/helpers/app-scan.ts` SHALL NOT change, because it names `apps/physics` in its source. EACH rule SHALL have one bad and one clean in-memory case.
5. THE Trade_Logic and the Trade_UI SHALL contain no rate value as a code literal (the existing `rate-literals.test.ts` stays true). THE defaults of Requirements 3, 7, and 15 (1, 2, 20, 25, 50, and the Starting_Example values 2000, 100, 96, 104, 12) are not rate values and live in the Defaults_Module. IF a default ever equals a rate value of the Rate_File, THEN THE Defaults_Module SHALL be added to the scan as a named exemption, and the exemption SHALL be listed in the task list.
6. THE Trade_Checker_App files, the test files, and the catalogue texts SHALL contain no internal planning note, no personal name, no channel name, and no roadmap term. THE existing `planning-words.test.ts` covers this and SHALL keep passing.
7. THE work SHALL create `apps/trade-checker/i18n/en.json` and `apps/trade-checker/i18n/bn.json`, which do not exist yet. THEY SHALL hold the 27 `COST_KEYS`, the `TRADE_UI_KEYS`, and the text of `trade.scope-note` as Requirement 9 criterion 1 states. THE work SHALL change only these existing files, and each change SHALL be made in the task that needs it:
   - `package.json` (root): the `typecheck` script gets `tsc --noEmit -p apps/trade-checker/ui`.
   - `package-lock.json`: regenerated by `npm install`, never edited by hand.
   - `apps/trade-checker/package.json`: new dependencies and scripts (Requirement 1 criterion 5).
   - `apps/trade-checker/src/index.ts`: new exports. THE new exports SHALL NOT include `secFeeDollars` or `toDecimal`, which `keys.test.ts` requires to stay unexported.
   - `apps/trade-checker/src/rounding.ts`: the new functions of Requirement 3 criteria 4 and 5 and Requirement 5.
   - `apps/trade-checker/src/keys.ts`: only if the design places `TRADE_UI_KEYS` there; otherwise a new file.
   - `tests/trade-checker/package-wiring.test.ts`: the test "depends only on skeleton and has no devDependencies" and the lock-file test "records only skeleton as a dependency of the workspace" change to allow `skeleton`, `react`, `react-dom`, and the dev dependency `vite`. THE tests of `tsconfig.json` (`include` is `["src", "fees"]`, no `lib`, no `target`) stay unchanged.
   - `tests/trade-checker/source-scan.test.ts`: the test "reads at least one file, the Rate_File included" and the real-files walk skip the folder `ui/` (the folder has its own scan, criterion 4). The in-memory cases stay unchanged.
8. THE following SHALL NOT change: `apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, and every file under `skeleton` and `apps/physics`. THE "no DOM" rule applies unchanged to `apps/trade-checker/src` and `apps/trade-checker/fees`, and does not apply to `apps/trade-checker/ui`.
9. IF a task finds that another existing test, scan, or tsconfig setting must change, THEN THE task SHALL list the file and the reason before the change is made.
10. THE tests that render the Trade_UI SHALL start with the line `// @vitest-environment jsdom`, as the existing UI tests do.
11. THE work SHALL keep `npm test` green at every step, and SHALL add no dependency other than the three of Requirement 1 criterion 5.

### Requirement 12: Tests for the maths

**User Story:** As a maintainer, I want a hand-worked example and properties for the new maths, so that a wrong formula fails at once.

#### Acceptance Criteria

1. THE test suite SHALL include the Fixture: Profile `india-stock-delivery`, `indiaBrokerage` 0, `indiaDpCharge` 0 (set by the test, not the default of 15.34), account 500,000, risk 1%, buy 1,000, stop 950, target 1,100. THE test comment SHALL show this working:
   - Shares: risk amount 500,000 × 1% = 5,000, per share 1,000 − 950 = 50, so riskShares = 100; affordableShares = floor(500,000 ÷ 1,000) = 500; Shares = 100.
   - 1R = 100 × 50 = 5,000.
   - Cost at the target: STT 100,000 × 0.1% + 110,000 × 0.1% = 100 + 110 = 210; exchange charge (100,000 + 110,000) × 0.00307% = 6.447; SEBI fee 210,000 × 0.0001% = 0.21; GST 18% × (6.447 + 0.21) = 1.19826; stamp duty 100,000 × 0.015% = 15; total 232.85526.
   - Net target profit: 100 × 100 − 232.85526 = 9,767.14474.
   - R-multiple: 9,767.14474 ÷ 5,000 = 1.953428948, so Warning 3 fires at the threshold 2.
   - Cost at the stop: STT 100 + 95 = 195; exchange (100,000 + 95,000) × 0.00307% = 5.9865; SEBI 0.195; GST 18% × (5.9865 + 0.195) = 1.11267; stamp duty 15; total 217.29417. Net stop loss: 5,000 + 217.29417 = 5,217.29417.
   - Break-even price: the sell-side charges are 0.1037406 × P and the buy-side total is 118.7406, so 100 × P − 0.1037406 × P − 118.7406 = 100,000 gives P = 1,002.227122, and the least Price_Grid price at or above it is 1,002.23.
   - Break-even win rate: 5,217.29417 ÷ (9,767.14474 + 5,217.29417) = 0.348181, shown as 34.82%.
   - Edge value at a 40% win rate: 0.4 × 9,767.14474 − 0.6 × 5,217.29417 = 3,906.857896 − 3,130.376502 = 776.481394, shown as 776.48.
   THE test SHALL assert the displayed strings "100", "5000.00", "232.86", "9767.14", "1.95", "217.29", "5217.29", "1002.23", "34.82", and "776.48" through `displayNumber`, and SHALL assert that Warnings 1, 2, 4, and 5 do not fire (risk 1%, cost-to-profit 2.33%, position 20%, cost-to-risk 4.35%) and that Warning 3 fires.
2. THE test suite SHALL include a hand-worked example for each of the following, with the working in a comment (`tech.md`): the share count when the affordable limit is the smaller one, the share count when it is zero (both causes), a US example with the SEC and FINRA fees, and an India ETF example.
3. THE test suite SHALL test each Rule_Error code of Requirements 2, 3, 7, and 8 with at least one bad input, SHALL test that several bad inputs give all their errors in the order of Requirement 2 criterion 9 (the win-rate error last), SHALL test that a win-rate error alone leaves the position outputs and the Warnings available and hides only the edge check (Requirement 2 criterion 11), and SHALL test that equal arguments give equal results.
4. THE test suite SHALL test each Warning at a value just below, exactly at, and just above its threshold. FOR Warnings 1 and 4, the cases SHALL use exact decimal inputs and SHALL include the case of 2% of the account written as a decimal. FOR Warnings 2, 3, and 5, the "exactly at" case SHALL set the threshold equal to the observed value that the Trade_Logic returns and SHALL check that the Warning does not fire, and the "just below" and "just above" cases SHALL set the threshold slightly below and slightly above that observed value.
5. THE test suite SHALL test that the Trade_Logic never calls a cost formula of its own: a `vi.mock` wrapper around the module that exports `calculateCosts` SHALL call the real function and record each call's arguments and return value, and the test SHALL show that Cost_At_Target and Cost_At_Stop equal the recorded return values of the calls with the target and with the stop as the sell price.
6. THE property tests SHALL be tagged `Feature: trade-checker-app, Property N: <title>`, SHALL use a seeded generator or a fixed grid with no new dependency, SHALL use at most 2,000 cases each, SHALL pass `{ timeout: 120_000 }`, and SHALL assert that at least one case was checked. THE properties SHALL be:
   - Property 1: for every valid input, `Shares × buyPrice` is at most the account, and `Shares + 1` would break the risk limit or the affordable limit.
   - Property 2: for every valid input with Shares above zero, Price_Risk, Cost_At_Target, Cost_At_Stop, and Net_Stop_Loss are finite and zero or above.
   - Property 3: R_Multiple × Price_Risk equals Net_Target_Profit, and Net_Target_Profit equals Gross_Target_Profit − Cost_At_Target.
   - Property 4: the profit after costs at the Break_Even_Price is zero or above and one Price_Grid step below it is below zero.
   - Property 5: WHEN Net_Target_Profit is above zero, the absolute value of the Edge_Value at the Break_Even_Win_Rate is at most `1e-9 × (Net_Target_Profit + Net_Stop_Loss)`, and the Edge_Value rises as the win rate rises.
   - Property 6: for a bad input drawn from a fixed grid, the result is `ok: false` with the matching code.
   These six are the minimum set. The test tags use the property numbers of design.md.
7. THE new tests SHALL live in `tests/trade-checker/`, SHALL take required arguments in every helper that builds an input, and SHALL write every expected money amount as a string through `displayNumber`.
8. THE Scan_Set SHALL pass unchanged on the new files, except the two listed changes of Requirement 11 criterion 7.
9. THE work SHALL add the test `tests/trade-checker/advice-phrases.test.ts` and the helper `tests/helpers/advice-phrases.ts` that holds the list of Advice_Phrases and the allowed labels of Requirement 7 criterion 13. THE test SHALL scan the English text of the static catalogue and the English Run_Time_Entries on the grid of positions of Requirement 13 criterion 17, without regard to letter case, and SHALL fail on any Advice_Phrase. EACH phrase SHALL have one bad and one clean in-memory case, and the three allowed labels SHALL each have one clean case.

### Requirement 13: Learning mode

**User Story:** As a learner, I want to work out the results step by step with hints, so that I learn the maths before I read the answer.

#### Acceptance Criteria

1. THE Trade_Logic SHALL build one `ProblemConfig` (the Learning_Problem) from the current valid position, and the Lesson_Engine SHALL run it with the existing hint ladder: wrong, hint 1, wrong, hint 2, wrong, hint 3, wrong, step shown with feedback.
2. THE Learning_Problem SHALL state its wrong-tries `budget` as an explicit whole number in its config, shared by all its steps, with no default. THE value SHALL be the constant `DEMO_BUDGET` imported from the Skeleton_Package, and the source SHALL contain no literal budget.
3. WHEN a step starts, THE hint level SHALL reset to zero and the budget SHALL NOT reset. WHEN the budget runs out, THE current step SHALL be shown at once with feedback, then the remaining steps SHALL be shown worked out, and the problem SHALL end. THESE rules come from the Lesson_Engine and SHALL NOT be re-implemented.
4. THE Learning_Problem SHALL include a step with the prompt "Where is your break-even?", whose correct answer is the Break_Even_Price, and SHALL include at least a step for 1R. WHILE the shares override is empty, THE Learning_Problem SHALL also include a step for Shares. WHEN the shares override is set, THE Learning_Problem SHALL take Shares as a given value and SHALL include no Shares step. Open decision D19: the full list and order of the other steps. THE design SHALL settle it.
5. THE correct answer of every step SHALL come from the same Trade_Logic functions that produce the outputs of Requirements 3 to 5, so that a step answer equals the shown output.
6. THE answer unit of a step SHALL be the currency symbol of the Profile or none, taken from the `unit` string of the config, and any unit choice SHALL be built from the config strings.
7. THE Learning_Problem SHALL carry misconception checks that name the mistake in plain words and say why it is wrong, including at least: the sell-side cost was forgotten (wrong answer: the buy price plus the buy-side total ÷ Shares), and both sides were costed on the buy price (wrong answer: the buy price plus `roundTripTotal(calculateCosts(profile, settings, shares, buyPrice, buyPrice))` ÷ Shares). THE wrong answers SHALL be computed with `calculateCosts`.
8. IF a computed wrong answer lies within the tolerance of the correct answer (for example when all costs are zero), THEN THE Trade_Logic SHALL leave that misconception check out of the config, because `validateLesson` rejects a check that overlaps the correct answer with `misconception-overlaps-correct`. THE test suite SHALL test this case.
9. THE hints SHALL follow `content.md`: hint 1 points to what to look at and gives no formula and no number; hint 2 names the law or formula; hint 3 sets up the calculation with the numbers in place and does not give the result. NO hint SHALL give the final answer. THE test suite SHALL check that no hint text of any step contains that step's displayed correct answer.
10. THE hint 3 texts and the feedback texts that hold numbers SHALL be Run_Time_Entries: catalogue entries that the Trade_Logic builds at run time, in English and in Bengali, with the numbers filled in with `displayNumber`, and merged with the static catalogues by `mergeCatalogues`. THE filled Run_Time_Entries SHALL NOT be in the static JSON files or in `TRADE_UI_KEYS`. THE Learn_Templates of criterion 11 are in both. THEIR key pattern SHALL be fixed in the design and SHALL start with `trade.`. THEIR Bengali entries SHALL be marked `needs-review` (Requirement 10 criterion 5). THE texts SHALL come from the Content_Pack (Requirement 10 criterion 8).
11. THE text templates of the Run_Time_Entries SHALL come from the Content_Pack and SHALL be static Template_Text entries (the Learn_Templates) in the Trade_Catalogues, in English and in Bengali, in the reserved key group `trade.learn.template.`, listed in `TRADE_UI_KEYS`, with `{name}` placeholders. THE Trade_Logic SHALL fill each Learn_Template with the display strings of `displayNumber` and SHALL register the filled copies under the run-time keys of criterion 10. THE Trade_Logic and every other `.ts` file SHALL contain no sentence-like text. NO key outside the Learn_Templates SHALL use the prefix `trade.learn.template.`.
12. THE Learning_Problem SHALL state its assumptions through `assumptionKeys`, including the scope note and each Assumptions_List key that applies to the Profile.
13. THE config SHALL pass `validateLesson` with the merged catalogues, Run_Time_Entries included, for every Profile and for a grid of valid positions.
14. THE Lesson_Engine requires `predict`, `observe`, and `explain` phase content before the practise phase. THE learning mode SHALL fill these three phases with one key each, held in the Trade_Catalogues and listed in `TRADE_UI_KEYS`, with text from the Content_Pack (a short predict, observe, and explain text about costs). THE work SHALL NOT edit `/skeleton`.
15. THE tone SHALL be short, plain, and never mock the learner. THE Halloween theme MAY appear in the styling only, and SHALL NOT change the maths.
16. THE test suite SHALL test, for each misconception check, that the named misconception is shown for its wrong answer (`content.md`), and SHALL test a full ladder run through the Lesson_Engine on one position.
17. THE test suite SHALL check that the Learn_Templates hold the same set of `{name}` placeholders in English and in Bengali. THE test suite SHALL also check, on a grid of valid positions for every Profile, that each Run_Time_Entry has an English and a Bengali text, that no `{` remains in any filled Run_Time_Entry in either language, that the Bengali entry is marked `needs-review`, and that the merge with the static catalogues has no `key-collision`.
18. THE Trade_UI SHALL define "started" as follows: a Learning_Problem has started WHEN the learner presses a start button (key `trade.learn.start`), and has ended WHEN the problem is completed or the learner presses a leave button (key `trade.learn.leave`). THE keys `trade.learn.start` and `trade.learn.leave` SHALL be in `TRADE_UI_KEYS`, in English and in Bengali, with the Bengali entries marked `needs-review` and the texts from the Content_Pack (Requirement 10 criteria 5 and 8). WHILE a Learning_Problem has started, THE position inputs, the Cost_Settings, the risk-per-trade percentage, the five thresholds, the shares override, the win rate, the sliders, and the reset button SHALL be disabled, and THE language toggle SHALL stay enabled. WHEN the learner presses the leave button, THE Trade_UI SHALL rebuild the Lesson_Engine with the current language (Requirement 10 criterion 9). WHEN the problem is completed, THE Trade_UI SHALL enable the controls again. Open decision D31: whether the Lesson_Engine is rebuilt at once when the problem is completed, or only on the next press of the leave button or the next change of the position (the design settles it).
19. WHILE a Learning_Problem has started, THE Trade_UI SHALL NOT show any output, Warning value, or charge line whose displayed text equals the displayed correct answer of a step that is not yet resolved (answered correctly or shown). IN its place, THE Trade_UI SHALL show the text of the key `trade.learn.hidden`. THE key `trade.learn.hidden` SHALL be in `TRADE_UI_KEYS`, in English and in Bengali, with the Bengali entry marked `needs-review` and the text from the Content_Pack. THE test suite SHALL check, for every step of a Learning_Problem on one position per Profile, that the displayed correct answer text of an unresolved step appears nowhere in the Trade_UI. THE design settles the exact step list (D19) and which outputs the hiding covers.

### Requirement 14: Live sliders (optional)

**User Story:** As a learner, I want to move the stop and the target and see every output change, so that I can feel how they affect the costs and the warnings.

#### Acceptance Criteria

1. THE sliders SHALL be optional for the product. WHERE the sliders are left out, THE work SHALL leave out only the files of this requirement, its catalogue keys, and its tests, and SHALL leave Requirements 1 to 13 and 15 to 16 true.
2. THE Trade_UI SHALL offer a stop slider and a target slider, each paired with its text input, so that the slider and the input always show the same value.
3. WHEN the user moves a slider, THE Trade_UI SHALL recompute every output, every Warning, the edge check, the Break_Even_Price, and (WHILE no Learning_Problem has started) the Learning_Problem, through the same Trade_Logic functions as the text inputs.
4. THE stop slider SHALL range from one Price_Grid step above zero to the greatest Price_Grid price below the buy price, and THE target slider SHALL range from the least Price_Grid price above the buy price to the search limit of Requirement 5 criterion 3, with the step equal to the Price_Grid.
5. WHILE the buy price is not valid, THE Trade_UI SHALL disable both sliders and SHALL say why, through a key.
6. WHEN a slider moves, THE shares from the formula SHALL be recomputed, and a typed shares override SHALL stay unchanged.
7. EACH slider SHALL have a visible label and an accessible name from i18n, SHALL work with the keyboard, and SHALL show its current value as text through `displayNumber`.
8. WHILE a Learning_Problem has started (Requirement 13 criterion 18), THE sliders SHALL be disabled, so that the answer to a step does not change during the problem.
9. THE slider update SHALL read no timer and SHALL NOT use an inline style.
10. THE test suite SHALL test that moving the stop slider by one step gives the same outputs as typing the same stop, and that the same holds for the target.

### Requirement 15: Starting example

**User Story:** As a first-time learner, I want the screen to open with a position that shows every warning, so that I see what each warning looks like before I type anything.

#### Acceptance Criteria

1. THE Trade_UI SHALL open with the Starting_Example filled in: Profile `india-stock-delivery`, account 2000, buy price 100, stop 96, target 104, shares override 12. THE Cost_Settings SHALL keep the values of `DEFAULT_SETTINGS` (brokerage 0, DP charge 15.34), and THE risk-per-trade percentage, the five thresholds, and the empty win-rate input SHALL keep the defaults of Requirements 3, 7, and 8. THIS requirement SHALL NOT change any default of those requirements.
2. THE Starting_Example values SHALL live in the Defaults_Module (Requirement 11 criterion 5), with the shares override as a separate named value, and SHALL NOT appear as literals in the Trade_UI or in any other Trade_Logic file.
3. THE Trade_UI SHALL show a visible label with the key `trade.example.label` while the user has not changed any input. THE label SHALL say in plain words that this is an example position and not a suggestion, and SHALL contain no Advice_Phrase (Requirement 7 criterion 13). THE label SHALL go away WHEN the user changes any input: any typed value, a slider move, or a change of the Profile. A change of language SHALL NOT count as changing an input, and the label SHALL stay. WHEN the label goes away, the inputs SHALL keep the typed values.
4. THE Trade_UI SHALL offer a button, with the key `trade.example.reset`, that restores every input to its starting value: the Starting_Example position, the shares override, the Cost_Settings, the risk-per-trade percentage, the five thresholds, and an empty win rate. THE button SHALL NOT change the language. WHILE a Learning_Problem has started (Requirement 13 criterion 18), THE button SHALL be disabled. WHEN the button restores the inputs, THE label of criterion 3 SHALL show again.
5. WITH the Starting_Example, THE Trade_Logic SHALL fire all five Warnings. The expected values, worked by hand and checked with a script, are:
   - Shares = 12 (the formula gives 5 at 1% risk, so the override is what sets 12; affordable limit floor(2000 ÷ 100) = 20; 12 × 100 = 1,200 is at most the account).
   - 1R = 12 × (100 − 96) = 48. Gross target profit = 12 × (104 − 100) = 48.
   - Cost at the target about 18.06. Cost at the stop about 17.96. Both include the DP charge 15.34.
   - Net target profit about 29.94.
   - Warning 1: 48 ÷ 2000 = 2.40%, above 2.
   - Warning 2: cost at target ÷ gross target profit = about 37.62%, above 20.
   - Warning 3: R_Multiple = (48 − 18.06) ÷ 48 = about 0.62, below 2.
   - Warning 4: 1,200 ÷ 2000 = 60.00%, above 50.
   - Warning 5: cost at stop ÷ 1R = about 37.42%, above 25.
6. THE test suite SHALL include a test that renders the Trade_UI and checks that the five Tombstones are shown on load, and a test that the expected values of criterion 5 come out of the Trade_Logic, with this working as the test comment and every expected amount written as a string through `displayNumber`:
   - Cost at target (sell 12 × 104 = 1,248): STT 1.2 + 1.248 = 2.448; exchange (1,200 + 1,248) × 0.00307% = 0.0751536; SEBI 2,448 × 0.0001% = 0.002448; GST 18% × 0.0776016 = 0.013968288; stamp 1,200 × 0.015% = 0.18; DP 15.34; total 18.059569888.
   - Cost at stop (sell 12 × 96 = 1,152): STT 1.2 + 1.152 = 2.352; exchange 2,352 × 0.00307% = 0.0722064; SEBI 0.002352; GST 18% × 0.0745584 = 0.013420512; stamp 0.18; DP 15.34; total 17.959978912.
   - Net target profit 48 − 18.059569888 = 29.940430112; R = 0.62375896.
   THE test SHALL assert the strings "48.00", "18.06", "17.96", "29.94", "0.62", "2.40", "37.62", "60.00", and "37.42" through `displayNumber`. THE tests SHALL also check that the label of criterion 3 is shown on load, is gone after one input changes, stays after a language change, and is shown again after the reset button, and that the reset button restores every input of criterion 4 and is disabled while a Learning_Problem has started.
7. THE Starting_Example SHALL NOT be used as a default for any calculation outside the first screen: a function of the Trade_Logic SHALL NOT read it.
8. THE Starting_Example SHALL be listed in the task list as the task that touches the Defaults_Module, and the existing tests that read the first screen (if any) SHALL be listed with the change they need.

### Requirement 16: Accessibility

**User Story:** As a learner who uses a keyboard, a screen reader, or a small screen, I want every input, error, and warning to be usable without a mouse, sight of colour, or a wide screen, so that I can read and check every number.

#### Acceptance Criteria

1. THE Trade_UI SHALL give every input a visible text label from i18n that is linked to the input. THIS covers the market, the position inputs, the Cost_Settings, the shares override, the risk-per-trade percentage, the five thresholds, the win rate, and the sliders.
2. WHEN a Rule_Error is shown, THE Trade_UI SHALL link its text to the input named by the path with `aria-describedby` and SHALL set `aria-invalid` to true on that input. WHEN the Rule_Error clears, THE Trade_UI SHALL remove both.
3. WHEN a Warning fires, THE Tombstone SHALL show its meaning in text (the Warning name, the observed value, and the threshold of Requirement 7 criterion 10) and SHALL carry a shape cue drawn by the stylesheet (a gravestone outline or a marker symbol), so that the meaning does not depend on colour alone.
4. WHILE the viewport is one of the Check_Widths wide, THE Trade_UI SHALL show its content with no horizontal scroll, in English and in Bengali. THIS is a hand check, because jsdom does not lay out a page.
5. THE tab order of the Trade_UI SHALL follow the visual order. THE Trade_UI SHALL use no `tabindex` above 0 (Requirement 11 criterion 2), and the order of the elements in the DOM SHALL be the visual order.
6. WHEN the language changes, THE keyboard focus SHALL stay on the language toggle. THE test suite SHALL check that `document.activeElement` is the toggle after the language changes.
7. WHERE the user setting `prefers-reduced-motion: reduce` is on, THE stylesheet SHALL turn off every animation and every transition of the Trade_UI. THE test suite SHALL check that a stylesheet that holds an `animation`, a `transition`, or a `@keyframes` rule also holds a `@media (prefers-reduced-motion: reduce)` block.
8. THE Hand_Check section SHALL list the checks of criteria 3, 4, 5, 6, and 7, and each SHALL be run by a person before release. THE environment SHALL be: Chrome and Edge on Windows at the four Check_Widths, Chrome on an Android phone, one keyboard-only run, and NVDA in English. THE hand check SHALL NOT check Bengali screen-reader output.

## Assumptions

- **A1 (long trades only).** Every trade is long: buy first, then sell at the target or at the stop. Short selling is out of scope.
- **A2 (two exits, one entry).** Each position has one buy and one sell. The sell is at the target in one result and at the stop in the other. The cost at each exit comes from `calculateCosts` with that exit as the sell price.
- **A3 (no slippage).** The stop and the target are filled at their prices.
- **A4 (costs unrounded).** Money amounts are doubles that are not rounded, except the Shares floor, the Break_Even_Price grid, and the two US fee rules. The India total may differ by a paisa from a contract note.
- **A5 (identical trades).** The edge check and the Break_Even_Win_Rate assume every trade has the same Shares, the same costs, and the same win rate. The trades are independent.
- **A6 (percent inputs).** The risk percentage, the thresholds, and the win rate are typed as percentages (for example 1 for one percent), and the Trade_Logic divides by 100.
- **A7 (rates unchanged).** This spec adds no rate and changes no rate. The Rate_File and its statuses stay as they are.

## Differences

1. **`structure.md` places the physics UI under `src` and the skeleton UI under `skeleton/src/ui`.** The Trade_Checker_App keeps its logic in `src` (no DOM) and puts the UI in `ui` with its own `tsconfig.json`, because the existing `apps/trade-checker/tsconfig.json` and its test fix `include` to `["src", "fees"]` with no `lib`.
2. **The existing `package-wiring.test.ts` says the trade-checker package depends only on skeleton.** Requirement 1 changes that, because a Vite and React app needs `react`, `react-dom`, and `vite`. The change is listed in Requirement 11 criterion 7.
3. **The existing `source-scan.test.ts` scans every `.ts` file under `apps/trade-checker`.** It would fail on React imports in the `ui` folder. The scan skips `ui`, and a new scan covers it.
4. **The Rounding_Module holds only the two US fee rules.** `calculateCosts` returns unrounded values. The request that all money maths goes through the Rounding_Module means, here, that every rounding goes through it (the Shares floor and the Break_Even_Price grid), and that display goes through `displayNumber`. This is the accepted meaning.
5. **The Lesson_Engine is built for lessons with fixed answers.** `StepConfig` holds one fixed `answer`, and catalogue text is static. The learning mode builds the config and the Run_Time_Entries at run time (Requirement 13).
6. **`product.md` names a `#lesson-2` deep link as shared behaviour.** The Trade_Checker_App has no lessons (Requirement 1 criterion 10).
7. **The product phrase "statutory fees only (no spread, no slippage)" does not cover brokerage, commission, or the DP charge.** This spec's scope note says "broker, exchange, and statutory charges only" and lists what is not modelled (Requirement 9 criterion 1). The Trade_Catalogues do not exist yet, so the work creates them and writes the text of `trade.scope-note` with this wording, in English and Bengali.
8. **`calculateCosts` accepts fractional shares and this spec does not.** This spec accepts whole shares only (Requirement 3 criterion 8).

## Resolved decisions

These decisions are written into the requirements as rules and are no longer open: D1 (Price_Grid 0.01, with the tick note of Requirement 5 criterion 10), D2, D3, D4, D5, D6 (limit twice the buy price), D7, D8, D9 (gross base), D10 (after costs), D11 (exact comparison for Warnings 1 and 4 only), D12 (scope note wording), D13, D14 (Content_Pack is supplied text), D15 (a Lesson_Engine always exists), D16 (`vi.mock` wrapper), D17 (tolerance `1e-9 × (Net_Target_Profit + Net_Stop_Loss)`), D18 (`DEMO_BUDGET`), D20 (run-time filled), D21 (one key per phase), D22 (twice the buy price), D23, D24 (Defaults_Module holds the Starting_Example), D25 (a language change is not an input change), D26 (the grid of small positions of Requirement 5 criterion 9: buy prices 5, 50, and 500, Shares 1, 7, and 100, default Cost_Settings, no stop and no target, a "profit rises" scan limited to the first 5,000 Price_Grid prices above the buy price or the search limit), D27 (the closed Advice_Phrase list of Requirement 7 criterion 13, twelve phrases), D28 (the hand-check environment of Requirement 16 criterion 8), D29 (limit 9007199254740991, code `value-too-large`, key `trade.rule.value-too-large`; Requirement 3 criterion 11), and D30 (the not-found cases of Requirement 5 criterion 9: `india-stock-delivery` and `india-etf-delivery` with buy price 5, Shares 1, and `indiaDpCharge` 15.34, and `us-stock-etf` with buy price 5, Shares 1, and `usCommission` 15).

## Open decisions

- **D19.** The full list and order of learning steps (Requirement 13 criterion 4), and which outputs the hiding of Requirement 13 criterion 19 covers. The design settles it.
- **D31.** Whether the Lesson_Engine is rebuilt at once when a Learning_Problem is completed, or only on the next leave press or position change (Requirement 13 criterion 18). The design settles it.

## Hand check

A person runs these checks before release, in English and in Bengali, at each of the Check_Widths (360, 400, 768, and 1366 pixels) where the check depends on width. The environment is the one of Requirement 16 criterion 8 (resolved decision D28): Chrome and Edge on Windows at the four widths, Chrome on an Android phone, one keyboard-only run, and NVDA in English. Bengali screen-reader output is not checked.

1. Tombstone cue (Requirement 16 criterion 3): with the Starting_Example loaded, view the five Tombstones in a grayscale view. Each one is still told apart from the page by its shape and its text.
2. No horizontal scroll (Requirement 16 criterion 4): at each Check_Widths width, with the Starting_Example loaded and with a Rule_Error shown, the page has no horizontal scroll bar and no clipped text.
3. Tab order (Requirement 16 criterion 5): pressing Tab moves through the inputs, the sliders, the buttons, and the language toggle in the order they appear on screen.
4. Focus on language change (Requirement 16 criterion 6): after the language toggle is used with the keyboard, the focus stays on the toggle.
5. Reduced motion (Requirement 16 criterion 7): with the system setting for reduced motion on, no animation or transition runs on the Trade_UI.
