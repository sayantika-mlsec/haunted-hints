# Requirements Document

## Introduction

Haunted Hints is one shared learning engine that powers two apps. This spec covers the cost maths of App 2, Trade checker, in `apps/trade-checker`. It is pure TypeScript logic with no screens. It works out the trading costs of one position for three markets: `us-stock-etf`, `india-stock-delivery`, and `india-etf-delivery`.

The spec adds:

- One Rate_File that owns every rate, with a status, a source name, and a source URL on each entry.
- A Cost_Function that takes a profile, the Settings, a share count, a buy price, and a sell price, and returns each charge as its own line, the buy-side total, the sell-side total, and the round-trip total.
- Three user Settings with defaults: India brokerage, India DP charge, and US commission.
- An Assumptions_List built from the Rate_File and from a fixed list of rule assumptions, with an i18n key for each entry.
- The tests that check all of the above.
- An amendment of the steering file `tech.md` that replaces the placeholder rule with the three-status rule (Requirement 3).

`apps/trade-checker` does not exist yet, so the first task creates the package the way the physics app was created, and keeps `npm test` green. This spec does not edit `/skeleton`, the engine, or the physics app. It adds no screen, no share-count formula, no break-even price, no P&L, and no R-multiple. Those belong to later specs. The Cost_Function does not decide whether the sell price is the stop or the target. The caller decides.

The wording of every user-facing text is supplied by the project owner later. This spec lists only the keys it needs (Requirement 11).

The "Differences" section lists where the code or the steering files differ from this spec. The code wins.

## Glossary

- **Trade_Checker_App**: The package in `apps/trade-checker`.
- **Skeleton_Package**: The workspace package `skeleton` in `/skeleton`. The Trade_Checker_App imports it only by the name `skeleton`.
- **Profile**: One of the three strings `us-stock-etf`, `india-stock-delivery`, `india-etf-delivery`. A Profile fixes the market and the charges that apply.
- **Side**: `buy` or `sell`.
- **Rate_File**: The one data file in `apps/trade-checker/fees/` that holds every Rate_Entry. The file name is a design decision.
- **Rate_Entry**: One record in the Rate_File with the nine fields `id`, `value`, `unit`, `market`, `side`, `status`, `source`, `sourceUrl`, `verifiedOn`.
- **Unit**: One string of a closed union of string literals that the design defines (for example a percent of value, a flat amount per order, an amount per million dollars of value, an amount per share). Every Rate_Entry `unit` is one member of this union.
- **Status**: One of `confirmed`, `partly-confirmed`, `assumed`.
- **Source_Name**: The plain name of the official source that a Rate_Entry cites (a string such as the name of an exchange, regulator, or broker). It holds no personal name and no channel name.
- **Source_Url**: The value of the field `sourceUrl`: the web address of the published source of a Rate_Entry, or `null` where no rate is published.
- **Setting**: A value the user may change: `indiaBrokerage`, `indiaDpCharge`, `usCommission`. Each has a default that is held in a Default_Group.
- **Default_Group**: The set of Rate_Entries that hold the default of one Setting: the brokerage default entries (both India Profiles, both Sides), the DP charge entries (both India Profiles, `sell` Side), and the commission default entries (`us-stock-etf`, both Sides).
- **Settings**: The object that holds the three Setting values.
- **Default_Settings**: The Settings built from the Default_Group values.
- **Cost_Function**: The pure function `calculateCosts(profile, settings, shares, buyPrice, sellPrice)`. The name is an example and the design chooses it.
- **Charge_Line**: One element of the result: a charge, its Side, its amount, the number the rate was applied to (the basis), and the ids of the Rate_Entries used.
- **Buy_Side_Total**: The sum of the Charge_Lines of the Side `buy`.
- **Sell_Side_Total**: The sum of the Charge_Lines of the Side `sell`.
- **Round_Trip_Total**: The Buy_Side_Total plus the Sell_Side_Total.
- **Buy_Value**: `shares × buyPrice`.
- **Sell_Value**: `shares × sellPrice`.
- **Cost_Error**: A typed error with a stable `code` and a `path`, in the same style as `ValidationError` in `skeleton/src/validate.ts`.
- **Rule_Assumption_Ids**: The fixed list of three ids `us-sec-fee-rounding`, `us-finra-fee-rounding`, `india-etf-dp-no-discount`, held in one module. Each names a calculation rule that is an assumption and not a rate.
- **Assumptions_List**: The list of every Rate_Entry whose Status is `partly-confirmed` or `assumed`, in Rate_File order, followed by the three Rule_Assumption_Ids in the order given above. Each item has an i18n key.
- **Cost_Keys**: The i18n keys that this spec needs (Requirement 11).
- **Rate_Literal_Scan**: The Vitest file `tests/trade-checker/rate-literals.test.ts` (the name is an example), which scans source text for the numbers held in the Rate_File.
- **Planning_Word_Scan**: A scan like `tests/physics/planning-words.test.ts` that reads the existing Banned_Word_File `tests/private/banned-words.txt` and covers `apps/trade-checker` and `tests/trade-checker`.
- **Fixture**: The worked example of Requirement 12 criterion 1.
- **US_Rounding_Rules**: The two rules in Requirement 7: round the SEC fee up to the next cent, and round the FINRA fee up to the next cent.
- **Rounding_Module**: The one module of the Trade_Checker_App that applies the US_Rounding_Rules with integer or BigInt arithmetic (Requirement 7).

## Requirements

### Requirement 1: Package and wiring

**User Story:** As a maintainer, I want the Trade_Checker_App to be a self-contained workspace package that imports the Skeleton_Package by name, so that the root checks cover it and it does not disturb the other packages.

#### Acceptance Criteria

1. THE Trade_Checker_App SHALL have its own `apps/trade-checker/package.json` with `"name"` set to `trade-checker`, `"private"` set to `true`, `"type"` set to `module`, and `skeleton` as its only runtime dependency, so that the root `npm install` links it through the workspace entry `apps/*`.
2. THE Trade_Checker_App SHALL have its own `apps/trade-checker/tsconfig.json` that extends `skeleton/tsconfig.json`, keeps `strict` true, keeps the `lib` of the Engine_Core without `DOM`, and includes only the folders that hold the cost source and the Rate_File. The cost source SHALL therefore be type-checked with no DOM types.
3. THE root `typecheck` script SHALL also run `tsc --noEmit -p apps/trade-checker`, so that `npm test` fails on a type error in the Trade_Checker_App. This edit changes the existing root `package.json`. The edits to existing files are the root `package.json` (the `typecheck` script), the generated `package-lock.json` (changed by `npm install` when the new workspace package is added, never edited by hand), and the steering file `.kiro/steering/tech.md` (Requirement 3 criterion 4, the last task).
4. THE Trade_Checker_App SHALL import the Skeleton_Package only by the name `skeleton`, and SHALL contain no relative import that leaves `apps/trade-checker`. Test idea: resolve every import specifier in `apps/trade-checker` with `strip` and `specifiers` from `tests/helpers/scan.ts` and report any specifier that leaves the app folder or names `skeleton/src`.
5. THE Trade_Checker_App SHALL import neither `react` nor `react-dom`, and SHALL use none of the browser globals in `FORBIDDEN_GLOBALS` from `tests/helpers/scan.ts`. Test idea: scan every `.ts` file under `apps/trade-checker` and report `<path>: <name>`.
6. THE Trade_Checker_App SHALL add no dependency and no dev dependency in this spec. The Vite config, the `index.html`, and `vite` belong to the later spec that adds the screens.
7. THE work SHALL NOT edit, add, or remove any file in `/skeleton` or in `apps/physics`, and SHALL NOT edit any existing test. THE existing test `tests/physics/package-wiring.test.ts`, which checks that the root `typecheck` script contains `-p apps/physics`, stays true after the edit of criterion 3. IF a later task finds that an existing test must change, THEN THE task SHALL list the test and the reason before the change is made.
8. THE cost source SHALL NOT use a `style` attribute, SHALL contain no `TODO` or placeholder text, and SHALL contain no hard-coded user-facing string. Test idea: scan the `.ts` files for the word `TODO` and for string literals that look like sentences (letters and a space).

### Requirement 2: The Rate_File

**User Story:** As a maintainer, I want every rate in one data file with its status and source, so that any rate can be checked and changed in one place.

#### Acceptance Criteria

1. THE Rate_File SHALL live in `apps/trade-checker/fees/`, as steering `structure.md` places the trade checker fee data, and SHALL be a static import at build time (no network request, no runtime load).
2. EVERY Rate_Entry SHALL have all nine fields `id`, `value`, `unit`, `market`, `side`, `status`, `source`, `sourceUrl`, `verifiedOn`. THE `id` SHALL be a non-empty string and SHALL be different for every entry. THE `value` SHALL be a finite number that is zero or above. THE `unit` SHALL be a member of the Unit union. THE `market` SHALL be a Profile. THE `side` SHALL be `buy` or `sell`. THE `status` SHALL be a Status. THE `source` SHALL be a non-empty Source_Name. THE `sourceUrl` SHALL be a Source_Url (criterion 4). THE `verifiedOn` SHALL be a calendar date written as `YYYY-MM-DD`, and for every entry of this spec it SHALL be `2026-11-19`. THE design SHALL choose the ids.
3. THE Rate_File SHALL hold one Rate_Entry for each rate, Profile, and Side in the table of criterion 4, so that each Profile reads only its own entries. A rate that applies to two Profiles has one entry in each.
4. THE Rate_File SHALL hold exactly these entries (the percent values are percentages of the Buy_Value or the Sell_Value). The column `Source_Url` gives the Source_Url of the entry; the same URL applies to every Profile and Side of the row.

   | Rate | Profile | Side | Value | Status | Source_Url |
   | --- | --- | --- | --- | --- | --- |
   | Brokerage default, flat per executed order (Setting) | india-stock-delivery, india-etf-delivery | buy, sell | ₹0 | confirmed | https://zerodha.com/charges |
   | STT | india-stock-delivery | buy | 0.1% | confirmed | https://zerodha.com/charges |
   | STT | india-stock-delivery | sell | 0.1% | confirmed | https://zerodha.com/charges |
   | STT | india-etf-delivery | buy | 0% | confirmed | https://support.zerodha.com/category/account-opening/resident-individual/ri-charges/articles/stt-etfs |
   | STT | india-etf-delivery | sell | 0.001% | confirmed | https://support.zerodha.com/category/account-opening/resident-individual/ri-charges/articles/stt-etfs |
   | Exchange transaction charge, NSE cash | india-stock-delivery, india-etf-delivery | buy, sell | 0.00307% | confirmed | https://zerodha.com/charges and https://nsearchives.nseindia.com/content/circulars/FA73061.pdf (two URLs, criterion 5) |
   | SEBI turnover fee | india-stock-delivery, india-etf-delivery | buy, sell | 0.0001% | confirmed | https://zerodha.com/charges |
   | GST, on brokerage plus exchange transaction charge plus SEBI fee | india-stock-delivery, india-etf-delivery | buy, sell | 18% | confirmed | https://zerodha.com/charges |
   | Stamp duty | india-stock-delivery | buy | 0.015% | confirmed | https://nseindia.com/invest/first-time-investor-sebi-turnover-fees-stt-other-levies |
   | Stamp duty | india-etf-delivery | buy | 0.015% | assumed | https://nseindia.com/invest/first-time-investor-sebi-turnover-fees-stt-other-levies |
   | DP charge, once per sale (Setting) | india-stock-delivery, india-etf-delivery | sell | ₹15.34 | confirmed | https://support.zerodha.com/category/account-opening/resident-individual/ri-charges/articles/what-do-dp-charges-mean |
   | SEC Section 31 fee, per 1,000,000 dollars of Sell_Value | us-stock-etf | sell | $20.60 | confirmed | https://www.sec.gov/rules-regulations/fee-rate-advisories/2026-2 |
   | SEC fee minimum | us-stock-etf | sell | $0.01 | assumed | https://www.sec.gov/rules-regulations/fee-rate-advisories/2026-2 |
   | FINRA trading activity fee, per share sold | us-stock-etf | sell | $0.000195 | partly-confirmed | https://www.finra.org/rules-guidance/rule-filings/sr-finra-2024-019/fee-adjustment-schedule |
   | FINRA fee maximum, per trade | us-stock-etf | sell | $9.79 | partly-confirmed | https://www.finra.org/rules-guidance/rule-filings/sr-finra-2024-019/fee-adjustment-schedule |
   | FINRA fee minimum, per trade | us-stock-etf | sell | $0.01 | partly-confirmed | https://www.finra.org/rules-guidance/rule-filings/sr-finra-2024-019/fee-adjustment-schedule |
   | Commission default, flat per executed order (Setting) | us-stock-etf | buy, sell | $0 | assumed | `null` (no published rate) |

   THE Rate_File SHALL hold no entry for the sell-side stamp duty, for the US SEC fee on the buy side, or for the US FINRA fee on the buy side, because those charges do not apply (Requirement 6 criterion 6 and Requirement 7 criterion 5).
5. THE `sourceUrl` of every Rate_Entry SHALL be a string that starts with `https://`, except the entries of the US commission default, whose `sourceUrl` SHALL be `null`. THE `sourceUrl` of the exchange transaction charge entries SHALL carry both URLs of the table in criterion 4. THE representation of more than one URL in `sourceUrl` (for example a list of strings) is a design decision, and the design SHALL use the same representation for every entry that has more than one URL.
6. THE Rate_File SHALL NOT hold the equity STT rate for an ETF. The Zerodha charge preview can show the equity STT for ETFs, and this spec does not copy it. THE ETF rows of criterion 4 are the ones used.
7. THE Rate_File SHALL be the only place in `apps/trade-checker` and in `tests/trade-checker` where a rate value is written as a code literal (Requirement 14 criterion 2).
8. THE `source` of the `india-stock-delivery` and `india-etf-delivery` entries SHALL name the exchange, the regulator, the government, or the broker that publishes the rate. THE `source` of the `us-stock-etf` entries SHALL name the SEC or FINRA, except the US commission default, whose `source` SHALL name the generic commission-free broker model of the product. THE `source` of an entry with a Status of `assumed` SHALL name the nearest official source that the assumption is taken from (for example the equity delivery stamp duty for the ETF stamp duty), where such a source exists.
9. THE test suite SHALL check that every Rate_Entry has all nine fields with the types of criterion 2, that all `id` values are different, that every `unit` is in the Unit union, that every `sourceUrl` is a string starting with `https://` or `null`, that `null` appears only on the entries of the US commission default, that the exchange transaction charge entries hold both URLs, and that the entries equal the table of criterion 4 by (rate, Profile, Side, value, Status, Source_Url). Test idea: read the Rate_File and compare it with a table in the test. That table is the one exemption of the Rate_Literal_Scan (Requirement 14 criterion 2).

### Requirement 3: Status and the steering rule

**User Story:** As a maintainer, I want the three Status values to be the one rule for rates that are not fully confirmed, so that no assumed number hides inside the data and the steering file says the same as the code.

#### Acceptance Criteria

1. THE Rate_File SHALL use only the three Status values `confirmed`, `partly-confirmed`, and `assumed`. A `confirmed` entry has a value checked against its source. A `partly-confirmed` entry has a value checked against its source for part of its terms. An `assumed` entry has a value chosen for this spec that no source states for this market, or that the source states only in part. All three carry a number and are used in calculations.
2. THE Rate_File SHALL hold no placeholder: no entry with a Status of `unverified`, no entry without a numeric `value`, and no entry whose `value` is `null`, a string, or an object. THE test suite SHALL fail if any Rate_Entry has a Status outside the three values, a `value` that is not a finite number, or any of these placeholder forms.
3. EVERY Rate_Entry whose Status is not `confirmed` SHALL appear in the Assumptions_List (Requirement 10), so that no assumed number is hidden. THE Cost_Function SHALL use every Rate_Entry it needs as a number, and SHALL return no "rate not verified" result.
4. THE steering file `.kiro/steering/tech.md` SHALL be amended so that the placeholder rules of its section "Fee data" (the rules that store an unverified rate as a placeholder, that forbid a placeholder in a calculation, that show "rate not verified", and that fail a test while a placeholder remains) are replaced by the three-status rule: every rate is `confirmed`, `partly-confirmed`, or `assumed`; no placeholder is allowed; every entry that is not `confirmed` is in the Assumptions_List; and a test fails while any placeholder remains in any fee data file. THE other rules of that file SHALL stay unchanged.
5. THE steering edit of criterion 4 SHALL be the last task of this work, after every other task is complete and `npm test` is green. NO earlier task SHALL edit `.kiro/steering/tech.md`. THE steering edit SHALL be listed in the task list as its own task.

### Requirement 4: Settings

**User Story:** As a user, I want to change the brokerage, the DP charge, and the US commission, so that the costs match my own broker account.

#### Acceptance Criteria

1. THE Trade_Checker_App SHALL export the type `Settings` with exactly three fields: `indiaBrokerage` (a flat amount in ₹ per executed order, charged on each Side), `indiaDpCharge` (an amount in ₹ per sale), and `usCommission` (a flat amount in $ per executed order, charged on each Side).
2. THE Trade_Checker_App SHALL export `DEFAULT_SETTINGS`, built from the Default_Group values: `indiaBrokerage` from the brokerage default (₹0), `indiaDpCharge` from the DP charge (₹15.34), and `usCommission` from the commission default ($0). THE `DEFAULT_SETTINGS` module SHALL contain no numeric literal for these three values.
3. THE Cost_Function SHALL take `settings` as a required argument with no default value, and SHALL NOT read `DEFAULT_SETTINGS` itself.
4. IF a field of `settings` is missing, is not a finite number, or is below zero, THEN THE Cost_Function SHALL return a Cost_Error with code `setting-invalid` and the path of that field (Requirement 5). IF `settings` is not an object, THEN THE Cost_Function SHALL return a Cost_Error with code `settings-invalid` (Requirement 5 criterion 6).
5. THE Settings SHALL cover a flat amount per executed order only. Percentage brokerage, "whichever is lower" brokerage rules, and brokerage caps SHALL be out of scope and SHALL have no field.
6. THE India Settings SHALL apply to both India Profiles, and `usCommission` SHALL apply to `us-stock-etf` only. THE Cost_Function SHALL ignore a Setting that does not apply to the chosen Profile in its result, and SHALL still check all three Settings for validity.
7. THE test suite SHALL check that all entries in each Default_Group hold the same value (for example the four brokerage default entries are equal, the two DP charge entries are equal, and the two commission default entries are equal), so that `DEFAULT_SETTINGS` reads one value per Setting without a choice between entries.

### Requirement 5: Cost_Function inputs and errors

**User Story:** As a developer, I want the function to reject bad input with typed errors, so that no number is shown for a position that cannot exist.

#### Acceptance Criteria

1. THE Cost_Function SHALL take exactly five required arguments: `profile`, `settings`, `shares`, `buyPrice`, `sellPrice`. THE function SHALL have no optional parameter and no default value for any argument.
2. THE Cost_Function SHALL return a result that is either `{ ok: true, ... }` with the Charge_Lines and the totals, or `{ ok: false, errors }` where `errors` is a non-empty list of Cost_Errors. THE function SHALL NOT throw for bad input.
3. EACH Cost_Error SHALL have a stable `code` (the same fault gives the same code on every run) and a `path` that names the argument, in the same style as `ValidationError` in `skeleton/src/validate.ts`. THE paths SHALL be `$.profile`, `$.settings`, `$.settings.<field>`, `$.shares`, `$.buyPrice`, and `$.sellPrice`.
4. WHEN more than one argument is bad, THE Cost_Function SHALL return all errors in one pass, in the argument order `profile`, `settings`, `shares`, `buyPrice`, `sellPrice`, so that the same input gives the same list in the same order. WITHIN `settings`, the field errors SHALL follow the field order `indiaBrokerage`, `indiaDpCharge`, `usCommission`.
5. IF `profile` is not one of the three Profile strings, THEN THE Cost_Function SHALL return a Cost_Error with code `profile-unknown`.
6. IF `settings` is not an object (`null`, `undefined`, an array, or a value of another type), THEN THE Cost_Function SHALL return a Cost_Error with code `settings-invalid` and the path `$.settings`, and SHALL NOT check the fields of `settings`. IF `settings` is an object and a field is missing, is not a finite number, or is below zero, THEN THE Cost_Function SHALL return a Cost_Error with code `setting-invalid` and the path `$.settings.<field>`.
7. IF `shares` is not a finite number above zero (`NaN`, `Infinity`, `-Infinity`, zero, a negative number, or a value that is not of type number), THEN THE Cost_Function SHALL return a Cost_Error with code `shares-invalid`. A non-whole share count SHALL be accepted; a whole-number rule belongs to the later share-count spec.
8. IF `buyPrice` is not a finite number above zero, THEN THE Cost_Function SHALL return a Cost_Error with code `buy-price-invalid`. IF `sellPrice` is not a finite number above zero, THEN THE Cost_Function SHALL return a Cost_Error with code `sell-price-invalid`.
9. IF `Buy_Value` or `Sell_Value` is not a finite number (the product overflows), THEN THE Cost_Function SHALL return a Cost_Error with code `value-not-finite` and the path of the price that is involved.
10. THE Cost_Function SHALL NOT modify its arguments and SHALL read no browser global, no storage, and no clock. Equal arguments SHALL give equal results.
11. THE test suite SHALL test each code (`profile-unknown`, `settings-invalid`, `setting-invalid`, `shares-invalid`, `buy-price-invalid`, `sell-price-invalid`, `value-not-finite`) with at least one bad input, SHALL test `settings-invalid` with `null`, a number, and an array, and SHALL test that several bad arguments give all their errors in the order of criterion 4.

### Requirement 6: India charges

**User Story:** As a learner, I want the India delivery costs worked out line by line on each side, so that I can check each rupee against the rate.

#### Acceptance Criteria

1. THE Cost_Function SHALL charge each Side on its own value: the `buy` Side on the Buy_Value, and the `sell` Side on the Sell_Value.
2. WHERE the Profile is `india-stock-delivery` or `india-etf-delivery`, THE Cost_Function SHALL produce, for each Side, these lines in this order: brokerage, STT, exchange transaction charge, SEBI turnover fee, GST, stamp duty (buy Side only), DP charge (sell Side only).
3. THE brokerage line SHALL be `settings.indiaBrokerage` on each Side.
4. THE STT line SHALL be the Side's value × the STT rate of the Profile and Side. FOR `india-stock-delivery` the rate applies on both Sides. FOR `india-etf-delivery` the buy rate is 0% (a line of 0) and the sell rate is 0.001% of the Sell_Value.
5. THE exchange transaction charge line SHALL be the Side's value × 0.00307%, and THE SEBI turnover fee line SHALL be the Side's value × 0.0001%, the rates read from the Rate_File. THE GST line SHALL be 18% × (the brokerage line + the exchange transaction charge line + the SEBI turnover fee line) of the same Side, using the unrounded line amounts.
6. THE stamp duty line SHALL be 0.015% of the Buy_Value on the `buy` Side only. THE `sell` Side SHALL have no stamp duty line.
7. THE DP charge line SHALL be `settings.indiaDpCharge` once per sale, on the `sell` Side only, and SHALL NOT depend on the number of shares. THE `buy` Side SHALL have no DP charge line.
8. THE DP charge SHALL be the same amount for `india-stock-delivery` and `india-etf-delivery`. No ETF DP discount SHALL be applied (Assumption A4).
9. THE Cost_Function SHALL NOT round any amount in the India calculation. WHEN a number is shown, the caller formats it with `displayNumber` (Requirement 9).
10. THE Cost_Function SHALL contain no other India charge. In particular it SHALL NOT include the equity STT rate for an ETF (Requirement 2 criterion 6).

### Requirement 7: US charges

**User Story:** As a learner, I want the US regulatory fees charged on sales only, so that I can see why a US buy costs nothing but the commission.

#### Acceptance Criteria

1. WHERE the Profile is `us-stock-etf`, THE Cost_Function SHALL produce these lines: on the `buy` Side, the commission; on the `sell` Side, the commission, the SEC Section 31 fee, and the FINRA trading activity fee, in this order.
2. THE commission line SHALL be `settings.usCommission` on each Side.
3. THE SEC fee line SHALL be the Sell_Value × $20.60 ÷ 1,000,000 (that is 0.00206% of the Sell_Value), rounded up to the next cent, with a minimum of $0.01. THE rate and the minimum SHALL be read from the Rate_File. Example worked by hand: a Sell_Value of $10,000 gives 10,000 × 20.60 ÷ 1,000,000 = 0.206, which rounds up to $0.21. A Sell_Value of $50,000 gives exactly $1.03 and SHALL NOT round up to $1.04. A Sell_Value of $100 gives 0.00206, which rounds up to $0.01.
4. THE FINRA fee line SHALL be the number of shares × $0.000195, rounded up to the next cent, with a minimum of $0.01 and a maximum of $9.79 per trade. THE rate, the minimum, and the maximum SHALL be read from the Rate_File. Example worked by hand: 1,000 shares give 0.195, which rounds up to $0.20. One share gives 0.000195, which rounds up to $0.01. 100,000 shares give 19.5, which is capped at $9.79. The app uses the rate that applies from 1 January 2027, and FINRA paused the fee to 31 December 2026; the pause is NOT modelled (Assumption A5).
5. THE `buy` Side SHALL have no SEC fee line and no FINRA fee line.
6. THE rounding up to the next cent in criteria 3 and 4 SHALL act on the exact decimal result. THE Rounding_Module SHALL build scaled integers (or BigInt values) from the decimal form of each input, SHALL multiply and divide those integers, and SHALL round up with integer arithmetic. THE Rounding_Module SHALL use no epsilon, no `toFixed`, and no floating-point comparison to decide the rounding, so that an amount that is exactly a whole number of cents is not raised by floating-point error. Test idea: the SEC example of $50,000 above gives exactly $1.03.
7. THE Rounding_Module SHALL be the only place where the US_Rounding_Rules are applied, and the US_Rounding_Rules SHALL be the only rounding in the Cost_Function. NO file of the Trade_Checker_App, including the Rounding_Module, SHALL call `Math.round`, `Math.floor`, `Math.ceil`, `toFixed`, or another rounding call (Requirement 14 criterion 3).
8. THE Cost_Function SHALL NOT model the spread, slippage, exchange access fees, currency conversion, or any tax collected at source (Requirement 15).

### Requirement 8: Result shape, totals, and traceability

**User Story:** As a learner, I want every number to be traceable to a rate and a base amount, so that I can check the result by hand.

#### Acceptance Criteria

1. WHEN the input is valid, THE Cost_Function SHALL return `{ ok: true, lines, buySideTotal, sellSideTotal, roundTripTotal }`, where `lines` is the list of Charge_Lines in the order of Requirements 6 and 7: all `buy` lines first, then all `sell` lines.
2. EACH Charge_Line SHALL carry a `charge` id, its `side`, its `amount` (a finite number that is zero or above), a `basis` (the amount that the rate was applied to, such as the Buy_Value, the Sell_Value, the share count, or the sum of the three charges under GST), and `rateIds` (the ids of every Rate_Entry used for the line, or an empty list for a line that comes only from a Setting).
3. THE `buySideTotal` SHALL equal the sum of the `amount` of the `buy` lines, added in line order, and THE `sellSideTotal` SHALL equal the sum of the `amount` of the `sell` lines, added in line order.
4. THE `roundTripTotal` SHALL equal `buySideTotal + sellSideTotal`. THE test SHALL compare these values with `toBe`, so that the same additions in the same order give the same number.
5. EACH Charge_Line SHALL come from one formula with its inputs given in Requirements 6 and 7, so that every displayed number traces to a formula and its inputs (`tech.md`).
6. WHEN only `sellPrice` changes, THE `buy` lines and the `buySideTotal` SHALL stay equal, and only the `sell` lines and their totals may change. THE brokerage, commission, and DP charge lines SHALL NOT change when `sellPrice` changes.
7. THE `lines` SHALL include a line for every charge of Requirements 6 and 7 that applies to the Profile and Side, including a line with an `amount` of 0 (for example the India ETF buy STT, or a brokerage of 0).
8. THE result SHALL carry no translated text. Each Charge_Line SHALL map to an i18n key through the Cost_Keys (Requirement 11).

### Requirement 9: Money display and rounding

**User Story:** As a learner, I want money shown with two decimals and never rounded inside the maths, so that a total is the sum of exact parts.

#### Acceptance Criteria

1. THE Cost_Function SHALL return unrounded money values, except the two US_Rounding_Rules, and SHALL NOT call `displayNumber` (`tech.md`).
2. WHEN a money amount is shown, THE caller SHALL use `displayNumber` from the Skeleton_Package. THE tests of this spec SHALL show money with `displayNumber(value, 2)`.
3. THE Trade_Checker_App SHALL NOT format a number itself: its source SHALL contain no `toFixed`, `toPrecision`, `toLocaleString`, `Intl.NumberFormat`, `parseFloat`, or `parseInt`, and no rounding call (Requirement 7 criterion 7).
4. THE Fixture SHALL be compared to 2 decimals through `displayNumber`, not by rounding the calculation.

### Requirement 10: Assumptions list

**User Story:** As a learner, I want to see which numbers and rules are not fully confirmed, so that I know what to double-check.

#### Acceptance Criteria

1. THE Trade_Checker_App SHALL export the Rule_Assumption_Ids as one fixed list of three ids in one module: `us-sec-fee-rounding`, `us-finra-fee-rounding`, `india-etf-dp-no-discount`. THE spec SHALL NOT add a Rate_Entry for any of them.
2. THE Trade_Checker_App SHALL export the Assumptions_List: every Rate_Entry whose Status is `partly-confirmed` or `assumed`, in Rate_File order, followed by the three Rule_Assumption_Ids in the order of criterion 1. EACH item SHALL hold its `id`, a kind (`rate` or `rule`), for a `rate` item its Status, and an i18n key.
3. THE i18n key of each item SHALL be `trade.assumption.<id>`, derived from the `id` by one function, so that no key is written by hand per item.
4. THE test suite SHALL check that the ids in the Assumptions_List equal, in order, the ids of the Rate_File entries with a Status other than `confirmed` followed by the three Rule_Assumption_Ids. THE test SHALL also fail if an entry with the Status `confirmed` is in the list, and SHALL fail if an `assumed` or `partly-confirmed` entry is not in the list.
5. THE test SHALL fail if the Assumptions_List lacks any of the three Rule_Assumption_Ids, and SHALL fail if the Assumptions_List is empty while the Rate_File holds an entry with one of the two Statuses.
6. THE note for `us-finra-fee-rounding` and the note for the FINRA Rate_Entries SHALL state that the app uses the FINRA rate that applies from 1 January 2027, and that FINRA paused the fee to 31 December 2026. THE texts are supplied later (Requirement 11 criterion 3); this spec lists only the keys.

### Requirement 11: i18n keys and text

**User Story:** As a Bengali-speaking learner, I want every cost name and note in my language, so that nothing is shown in English only.

#### Acceptance Criteria

1. THE Trade_Checker_App SHALL contain no hard-coded user-facing text. EVERY text SHALL go through the existing i18n of the Skeleton_Package (`mergeCatalogues`, `translate`).
2. THE Trade_Checker_App SHALL export the Cost_Keys: one key for each charge (brokerage, commission, STT, exchange transaction charge, SEBI turnover fee, GST, stamp duty, DP charge, SEC fee, FINRA fee), one key for each of the three Setting names, one key for each Side total and for the round trip total, one key for the scope note of Requirement 15, and one key for each item of the Assumptions_List (Requirement 10). EVERY key SHALL start with `trade.`, and no key SHALL start with `engine.` or `ui.`. THE keys of the Assumptions_List SHALL follow the rule `trade.assumption.<id>`. THE other key names are a design decision.
3. THE catalogue files `apps/trade-checker/i18n/en.json` and `apps/trade-checker/i18n/bn.json` SHALL be added only together with the texts, which the project owner supplies later. THIS spec SHALL NOT write any text. A task that adds the text SHALL add the test of criterion 4 in the same change, so that no test fails only because text has not been supplied yet.
4. WHEN the texts exist, THE test suite SHALL check that every Cost_Key exists in both files with non-empty text, that the Bengali entries have `review` set to `needs-review` until the project owner says otherwise, that both files pass `checkParity`, that `mergeCatalogues` with the shared catalogue has no `key-collision`, and that the text uses Western digits (0-9) only and keeps the unit symbols (₹, $) unchanged in both Languages (`content.md`).
5. THE texts for the Assumptions_List and for the charges SHALL describe cost maths only and SHALL NOT use advice wording (`content.md`). This is checked by review.
6. THE Cost_Keys list SHALL be one exported constant, so that the later catalogue test and the later screens read the same list.

### Requirement 12: Fixture and rate-row tests

**User Story:** As a maintainer, I want one tested example from the broker's own calculator and one hand-worked test per rate, so that a wrong rate or formula fails at once.

#### Acceptance Criteria

1. THE test suite SHALL include the Fixture: Profile `india-stock-delivery`, `indiaBrokerage` 0, `indiaDpCharge` 0, shares 400, buy price ₹1,000 (Buy_Value ₹400,000), sell price ₹1,100 (Sell_Value ₹440,000). THE test SHALL assert, with `displayNumber(value, 2)` compared to a string: STT `"840.00"`, exchange transaction charge `"25.79"`, SEBI turnover fee `"0.84"`, GST `"4.79"`, stamp duty `"60.00"`, and `roundTripTotal` `"931.42"`. THE broker's calculator leaves out the DP charge, so the Fixture sets `indiaDpCharge` to 0 and `roundTripTotal` then equals the total of the five lines, 931.42104 before display. THE DP charge line is tested on its own (criterion 3). THE comment SHALL show the working: STT 400,000 × 0.1% = 400 and 440,000 × 0.1% = 440, so 840; exchange charge (400,000 + 440,000) × 0.00307% = 25.788; SEBI 840,000 × 0.0001% = 0.84; GST 18% × (0 + 25.788 + 0.84) = 4.79304; stamp 400,000 × 0.015% = 60; total 840 + 25.788 + 0.84 + 4.79304 + 60 = 931.42104.
2. THE test suite SHALL include one test for each Rate_Entry row of Requirement 2 criterion 4 (each rate, Profile, and Side), with a hand-worked number and the working in a comment (`tech.md`). THE expected amounts SHALL be written as strings through `displayNumber(value, 2)` (Requirement 14 criterion 2), and the test SHALL NOT compute the expected value from the rate in the Rate_File, because that would only repeat the code.
3. THE DP charge test SHALL use a setting value chosen by the test (not the default), for example `indiaDpCharge` 20, and SHALL assert that the `sell` Side has one DP line of 20, that the `buy` Side has none, and that doubling the number of shares leaves the DP line unchanged.
4. THE test suite SHALL test that `DEFAULT_SETTINGS` equals the Default_Group values read from the Rate_File.
5. THE India ETF test SHALL assert that the `buy` Side has an STT line of 0 and the `sell` Side has an STT line equal to 0.001% of the Sell_Value. Hand-worked: shares 400, sell price ₹1,100, Sell_Value 440,000 × 0.001% = 4.40. THE India stock test SHALL assert that STT is charged on both Sides.
6. THE test suite SHALL test the three US examples of Requirement 7 (SEC fee at $10,000, $50,000, and $100; FINRA fee at 1 share, 1,000 shares, and 100,000 shares).
7. THE test suite SHALL test, for every Profile, that `roundTripTotal` equals `buySideTotal + sellSideTotal` and that each Side total equals the sum of its lines.
8. THE test suite SHALL test that changing only `sellPrice` changes no `buy` line and no `buySideTotal`, for every Profile.
9. THE test suite SHALL test that the brokerage and commission lines follow their Settings: a flat amount on each Side, for example `indiaBrokerage` 20 gives 20 on the `buy` Side and 20 on the `sell` Side, and that GST then includes the brokerage (18% × (20 + the exchange line + the SEBI line)).

### Requirement 13: Property tests

**User Story:** As a maintainer, I want properties over random positions, so that a rare input does not break a rule that the fixed examples miss.

#### Acceptance Criteria

1. THE property tests SHALL be tagged `Feature: cost-profiles, Property N: <title>`, SHALL use a seeded generator or a fixed grid with no new dependency (as `tests/physics/content-properties.test.ts` does), and SHALL pass `{ timeout: 120_000 }` as the second argument, as in `tests/properties.test.ts`.
2. EACH property test SHALL assert that it checked at least one case (for example `expect(checked).toBeGreaterThan(0)`), so that an empty loop cannot pass.
3. Property 1: for every Profile, every valid Settings object, and every random valid position, `buySideTotal`, `sellSideTotal`, and `roundTripTotal` are zero or above.
4. Property 2: for the same inputs, every Charge_Line `amount` is a finite number that is zero or above.
5. Property 3: for the same inputs with the Profile `us-stock-etf`, the FINRA line is at most the per-trade maximum read from the Rate_File and at least the per-trade minimum when the line exists, and the SEC line is at least its minimum.
6. Property 4: for the same inputs, `roundTripTotal` equals `buySideTotal + sellSideTotal` and each Side total equals the sum of its lines.
7. Property 5: for the same inputs, a second call with only `sellPrice` changed returns equal `buy` lines.
8. Property 6: for a bad input drawn from a fixed grid (a non-finite or non-positive number for each of `shares`, `buyPrice`, and `sellPrice`), the result is `ok: false` with the matching code.
9. THE generator SHALL cover share counts from a small value to a large value (so that the FINRA maximum is reached), prices from a small value to a large value (so that the SEC minimum is reached), and Settings of zero and non-zero.

### Requirement 14: Test hygiene, scans, and speed

**User Story:** As a maintainer, I want the new tests to follow the same rules as the existing ones and to keep the suite green and fast.

#### Acceptance Criteria

1. THE tests SHALL live in `tests/trade-checker/` and SHALL run from the root with `npm test`. THE Vitest config SHALL NOT change (its include pattern `tests/**/*.test.{ts,tsx}` already covers the folder). No test of this spec needs a DOM, so no file needs `// @vitest-environment jsdom`.
2. THE Rate_Literal_Scan SHALL read the numeric `value` of every Rate_Entry from the Rate_File and SHALL fail with `<path>:<line>: <value>` when a `.ts` file under `apps/trade-checker` other than the Rate_File, or a `.test.ts` file under `tests/trade-checker`, has a numeric literal equal to one of those values, with comments and string bodies removed (`strip` from `tests/helpers/scan.ts`). THE scan SHALL treat as exempt: the values 0 and 1, and the integer scale constant of the Rounding_Module (the number of cent units in one dollar). THE test files MAY show rates in comments (the hand-worked examples), and MAY hold in test code the position values (shares and prices) that they choose. THE tests SHALL write every expected money amount as a string produced through `displayNumber(value, 2)` (for example `"9.79"`), and SHALL NOT write an expected money amount as a numeric literal equal to a rate value. THE one table in the test of Requirement 2 criterion 9 that compares the Rate_File with the expected values SHALL be in a file that the scan lists as an explicit exemption by name, and no other file SHALL be exempt. THE in-memory cases SHALL show one bad source (a rate literal), one clean source, one source with the literal only in a comment, one source with the literal only inside a string, and one bad source in which an expected money amount is written as a numeric literal equal to a rate value (a clean counterpart writes the same amount as a string through `displayNumber`).
3. THE rounding scan SHALL use `scanBannedCalls` from `tests/helpers/scan.ts` on every `.ts` file under `apps/trade-checker/src`, including the Rounding_Module, and SHALL fail on any hit. NO file SHALL be exempt, because the Rounding_Module uses integer or BigInt arithmetic only (Requirement 7 criterion 6). THE scan SHALL also fail on any `Math.` call in those files, using a local check in the same test file, because `scanBannedCalls` bans only `Math.round`, `Math.floor` and `Math.ceil`. THE in-memory cases SHALL show one bad source with `Math.ceil`, one with `toFixed`, one with `Math.trunc`, one with a bare `Number(`, one clean source with BigInt arithmetic, and one clean source that calls `isFiniteNumber(`.
4. THE Planning_Word_Scan SHALL read its words from the existing Banned_Word_File `tests/private/banned-words.txt`, SHALL cover every file of `apps/trade-checker` and `tests/trade-checker`, SHALL skip the Banned_Word_File and `.gitignore`, and SHALL report each hit as `<path>:<line>: <word>`. IF the Banned_Word_File is missing, THEN THE scan SHALL skip and SHALL print a clear message that tells the maintainer to create the file; THE scan SHALL NOT fail in that case. The existing physics scan fails when the file is missing, so it differs from this rule; it is changed in a separate change, and this spec does not change it. NO file of this spec SHALL hold a banned word, a personal name, or a channel name, and no comment SHALL hold a project-management note or a numbering of work items. THE in-memory cases of the scan SHALL use made-up words.
5. EVERY test helper that builds an input SHALL take required arguments (for example `makePosition({ profile, shares, buyPrice, sellPrice })`) and SHALL have no optional parameter with a default value.
6. EVERY formula test SHALL have a comment with a hand-worked example (`tech.md`).
7. THE new tests SHALL add less than 2 seconds in total to the Vitest run on a normal developer machine. THE property tests SHALL use at most 2,000 generated cases each, and no test SHALL use a timer, a network call, or a file read other than the Rate_File and the source files that the scans read.
8. THE work SHALL keep `npm test` green at every step: a test that needs the whole Rate_File, the whole Cost_Function, or the catalogue SHALL be added together with the content that completes it, and the first task that creates the package SHALL leave the suite at 0 failures. THE existing Engine_Core, Shared_UI, and physics tests SHALL pass unchanged.
9. THE tests SHALL use Vitest only, and SHALL add no dependency.

### Requirement 15: Scope

**User Story:** As a learner, I want the app to say plainly what the cost figure leaves out, so that I do not read it as the whole cost of a trade.

#### Acceptance Criteria

1. THE cost result SHALL NOT include the spread, slippage, exchange access fees, currency conversion, or any tax collected at source. THE documentation of the Cost_Function (a comment in its source) and a Cost_Key for the note shown to the user SHALL state this in plain words.
2. THE note of criterion 1 SHALL also state that India lines are not rounded one by one, so a contract note can differ from the shown total by a paisa.
3. THE Trade_Checker_App SHALL cover stocks and ETFs only, with no futures and no options, and SHALL contain no buy, sell, or take-a-trade wording (`product.md`, `content.md`).
4. THE spec SHALL add no share-count formula, no break-even price, no P&L, no R-multiple, no warning, no slider, no edge check, no Monte Carlo simulation, and no learning mode. Those belong to later specs.

## Assumptions

- **A1 (settings are flat per order).** The brokerage and the commission are a flat amount per executed order on each Side. A buy is one order and a sell is one order, so there are two charges per round trip.
- **A2 (exact arithmetic).** Money amounts are doubles, added in a fixed order, and not rounded, except the two US rules. The India total may therefore differ by a paisa from a broker contract note, which rounds each line. This is stated in the scope note (Requirement 15 criterion 2).
- **A3 (Fixture precision).** The Fixture is checked to 2 decimals, as the broker's calculator shows it. The unrounded total is 931.42104.
- **A4 (ETF DP charge).** No extra DP discount is applied to ETFs, so the DP charge is the same for both India Profiles. This is the rule assumption `india-etf-dp-no-discount`.
- **A5 (FINRA 2027 rate).** The FINRA rate is the one that applies from 1 January 2027. FINRA paused the fee to 31 December 2026, and the pause is not modelled, so a trade dated before 2027 shows a fee that is not charged. The Status is `partly-confirmed` for all three FINRA entries, and the note is carried by the Assumptions_List.
- **A6 (fractional shares).** The Cost_Function accepts any finite share count above zero. It does not require a whole number. A whole-number rule belongs to the later share-count spec.
- **A7 (one Rate_File).** One data file holds every entry, with one entry per rate, Profile, and Side. Which entries are Settings is known from a fixed list of three Default_Groups in the Settings module, and that list holds ids only and no values.
- **A8 (key prefix).** The prefix `trade.` for the trade checker keys follows the prefix `physics.` used by the physics app.
- **A9 (Profile currency).** The India Profiles use ₹ and the US Profile uses $. The unit strings are in the Rate_File and are the same in both Languages (`content.md`).
- **A10 (rule assumptions).** The SEC rounding (`us-sec-fee-rounding`), the FINRA rounding (`us-finra-fee-rounding`), and the ETF DP charge without a discount (`india-etf-dp-no-discount`) are rules and not rates. They are held as a fixed list of ids and appear in the Assumptions_List after the non-confirmed Rate_Entries.
- **A11 (SEC minimum).** The SEC fee rate is `confirmed`. The SEC fee minimum of $0.01 is `assumed`.

## Differences

1. **Steering `tech.md` asks for placeholders and the spec uses three Statuses.** The spec replaces the placeholder rule with the three-status rule, and the steering file is amended as the last task of the work (Requirement 3).
2. **Steering names the cost profiles in general terms.** `tech.md` and `product.md` say Zerodha charges plus statutory charges for India, and a generic commission-free broker plus SEC fee and FINRA TAF for the US. This spec matches that: India uses brokerage (a Setting, default ₹0), STT, exchange charge, SEBI fee, GST, stamp duty, and the DP charge. The US uses a commission (a Setting, default $0), the SEC fee, and the FINRA fee.
3. **Steering `structure.md` places the fee data in `apps/trade-checker/fees/`.** This spec uses that folder and does not change the layout. The `apps/trade-checker/i18n/` files are added later with the text.
4. **The trade checker package does not exist.** `structure.md` says each app has a `package.json` and a Vite config. This spec creates the package and the `tsconfig.json` only, because there is no screen. The Vite config and `index.html` come with the screen spec.
5. **The root `typecheck` script runs only the packages that exist.** It runs `skeleton`, `skeleton/src/ui`, `apps/physics`, and `tests`. Requirement 1 criterion 3 adds `apps/trade-checker`. This is a change to the root `package.json`. The edits to existing files are the root `package.json` (the `typecheck` script), the generated `package-lock.json` (changed by `npm install`, never edited by hand), and the steering file `tech.md` (the last task). No existing test changes.
6. **`tests/helpers/scan.ts` scans text but is bound to skeleton zones in `scanSource`.** The new scans reuse `strip`, `specifiers`, `FORBIDDEN_GLOBALS`, and `scanBannedCalls` without editing that file.
7. **The engine's `ValidationError` is list-based and the engine commands use `CommandResult`.** The Cost_Function follows the list style of `validateLesson` (all errors in one pass, stable codes, paths), and does not reuse the engine types, because the engine types hold lesson codes.
8. **The physics planning-word scan fails when the Banned_Word_File is missing.** The scan of this spec skips instead (Requirement 14 criterion 4). The physics scan is changed in a separate change.
