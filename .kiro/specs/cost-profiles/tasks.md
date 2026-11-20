# Implementation Plan: cost-profiles

## Overview

Language: TypeScript (strict), as fixed by `design.md`. The plan builds the cost maths of `apps/trade-checker` in this order: package wiring and typecheck, the Rate_File with its tests, rate lookup and error types, Settings, the Rounding_Module with its scans, input checks, the India charges, the US charges, the Cost_Function with totals and the Fixture, the Assumptions_List and keys, the property tests, the source scans, a checkpoint, and last the steering edit.

Standing rules for every task:
- No code comment, test name, test description or string in the code or tests that these tasks produce holds a requirement number, a task number, or a label such as "R7.3". Hand-worked comments are fine. The only numbers allowed in test titles are the property tags required by the format `Feature: cost-profiles, Property N: <title>`.
- Do not edit `/skeleton`, `apps/physics`, `vitest.config.ts`, `tests/tsconfig.json`, or any existing test. The only edits to existing files are the root `package.json` `typecheck` script (task 1), `package-lock.json` through `npm install` (task 1, never by hand), and `.kiro/steering/tech.md` (the last task, and no other task touches it).
- No dependency and no dev dependency is added. No file `apps/trade-checker/i18n/en.json` or `bn.json` is created, and no catalogue test is added, because the texts are supplied later. The Cost_Keys constant in source is allowed.
- The cost source has no React, no DOM type, no browser global, no `Math.*` call, no `toFixed`, `toPrecision`, `toLocaleString`, `Intl.NumberFormat`, `parseFloat`, `parseInt` or `Number(`, no `style` attribute, no `TODO`, and no hard-coded user-facing string. Every thrown or returned message is a single token with no space.
- A rate value is written as a code literal only in `fees/rates.ts` (and in the one exempt table test). Tests write expected money amounts as strings through `displayNumber(value, 2)`. The literals 0 and 1 are exempt.
- Tests live in `tests/trade-checker/` and import the app by relative path (`../../apps/trade-checker/src/index` or the module file). Every test helper takes required arguments only, with no optional parameter and no default value. Every formula test has a hand-worked example in a comment. No test file needs jsdom.
- Every property test is one plain Vitest test over a fixed grid or a fixed-seed generator, tagged `Feature: cost-profiles, Property N: <title>`, passes `{ timeout: 120_000 }` as its second argument, uses at most 2,000 cases, and asserts that it checked at least one case.
- No test task is optional. Property tests are required.
- Listing files (File_Listing_Rule): tests that must list every `.ts` file in a folder (tasks 2.1, 5.2, 12.1 and 12.2) do it the same way the existing physics scans do. Read `tests/physics` first and use the same helper or approach they use. Use no new node API outside what `tests/node-shims.d.ts` declares (`readFileSync`, `fileURLToPath` and `posix`). If the only way is to edit `tests/node-shims.d.ts` or another existing file, stop and tell the project owner before editing it.
- Verify in every task (PowerShell, never watch mode): the named `npx vitest --run tests/trade-checker/<file>` commands, then `npm run typecheck`, then `npm test` from the root. Both `npm test` and the root typecheck must pass at the end of every task, with 0 failures.
- The design's decisions are cited as (a) to (l).

## Tasks

- [x] 1. Package wiring and typecheck
  - [x] 1.1 Create the `apps/trade-checker` package files and the shared types
    - Create `apps/trade-checker/package.json`: `name` `trade-checker`, `private` true, `type` `module`, `dependencies` with `skeleton` (`*`) only, no scripts that need a dependency, no dev dependency.
    - Create `apps/trade-checker/tsconfig.json`: `extends` `../../skeleton/tsconfig.json`, no `target`, no `lib` (so no DOM), `include` `["src", "fees"]`.
    - Create `apps/trade-checker/fees/types.ts`: `Profile`, `Side`, `Status`, `Unit` (the eight members of the design), `RateEntry` (nine fields, `sourceUrl` as `readonly string[] | null`), and the constant tuples `PROFILES` and `SIDES`. This file is the first one that the tsconfig includes, so `tsc` has an input.
    - Edit the root `package.json` `typecheck` script to add `&& tsc --noEmit -p apps/trade-checker` after the `apps/physics` part and before the `tests` part. Change nothing else.
    - Run `npm install` at the root (PowerShell) so the workspace links `trade-checker`. Do not edit `package-lock.json` by hand.
    - _Requirements: 1.1, 1.2, 1.3, 1.6, 1.7, 2.2_

  - [x] 1.2 Package wiring test: `tests/trade-checker/package-wiring.test.ts`
    - Read `apps/trade-checker/package.json` and assert the fields above and that `dependencies` has exactly the key `skeleton` and there is no `devDependencies` key.
    - Read `tsconfig.json` and assert it extends the skeleton config, sets no `lib` and no `target`, and includes only `src` and `fees`.
    - Read the root `package.json` and assert the `typecheck` script contains `-p apps/trade-checker` and still contains `-p apps/physics`.
    - Read `package-lock.json` and assert its `packages` object has the keys `apps/trade-checker` and `node_modules/trade-checker`, and that the `apps/trade-checker` entry lists only `skeleton` as a dependency.
    - Use only `readFileSync` and `fileURLToPath`, because `tests/node-shims.d.ts` declares only those (and `posix`).
    - Code-writing task: no requirement number, task number or "R7.3"-style label in any comment, test name or string.
    - Verify: `npx vitest --run tests/trade-checker/package-wiring.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.
    - _Requirements: 1.1, 1.2, 1.3, 1.6, 1.7, 14.1, 14.8_

- [x] 2. Rate_File and its tests
  - [x] 2.1 Create `fees/rates.ts` with its tests
    - Create `apps/trade-checker/fees/rates.ts`: `RATE_ENTRIES`, an `as const` array checked with `satisfies readonly RateEntry[]`, with the 31 entries of the design table in file order, each with `verifiedOn` `2026-11-19`, the `source` names of the design, and `sourceUrl` as an array of one or two `https://` strings (two for the exchange transaction rows) or `null` for the two US commission rows. Percent values are stored as percent numbers. Use the full addresses of the design's URL table. This is the only file in `apps/trade-checker` where a rate is written as a number.
    - Create `tests/trade-checker/rate-file.test.ts`: every entry has the nine fields with the right types; `id` is non-empty and unique; `value` is a finite number zero or above; `unit` is in the Unit union (the test holds the union as a list); `market` is a Profile, `side` is a Side, `status` is one of the three; `source` is non-empty; `verifiedOn` matches `YYYY-MM-DD` and equals `2026-11-19`; the id equals market, dot, side, dot, and a known slug; `sourceUrl` is `null` or a non-empty array whose members start with `https://`; `null` appears only on the two US commission entries; the exchange transaction entries hold two URLs; no entry has an `unverified` status, a `null`, string or object value (the test fails while any placeholder remains); the SEC minimum and the FINRA minimum and maximum are whole cents (checked through integer arithmetic on the decimal text, with no rate literal) and the FINRA minimum is at most the maximum; there is no entry for sell-side stamp duty, the US buy-side SEC fee or the US buy-side FINRA fee; the entries hold 31 items.
    - Create `tests/trade-checker/rate-table.test.ts`: one table of (id, rate, Profile, Side, value, Status, sourceUrl) copied from the design table, compared with `RATE_ENTRIES` entry by entry. This is the one file the Rate_Literal_Scan exempts, by name.
    - List the files of each folder as the File_Listing_Rule in the standing rules says.
    - Create `tests/trade-checker/rate-literals.test.ts`: the Rate_Literal_Scan. It reads every numeric `value` from `RATE_ENTRIES` and fails with `<path>:<line>: <value>` when a `.ts` file under `apps/trade-checker` other than `fees/rates.ts`, or a `.ts` file under `tests/trade-checker` other than `rate-table.test.ts`, has a numeric literal equal to one of those values, with comments and string bodies removed (`strip` from `tests/helpers/scan.ts`, not edited). Exempt: the values 0 and 1 and the scale constant of the Rounding_Module. In-memory cases: one bad source with a rate literal, one clean source, one with the literal only in a comment, one with the literal only inside a string, one bad source where an expected money amount is a numeric literal equal to a rate value, and its clean counterpart that writes the same amount as a string through `displayNumber`. The scan of the real files asserts that it read the Rate_File and at least one file.
    - Code-writing task: no requirement number, task number or "R7.3"-style label in any comment, test name or string. The hand-worked comments show the rate and the source name only.
    - Verify: `npx vitest --run tests/trade-checker/rate-file.test.ts tests/trade-checker/rate-table.test.ts tests/trade-checker/rate-literals.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 3.1, 3.2, 14.2_

- [x] 3. Error types and rate lookup
  - [x] 3.1 Create `finite.ts`, `errors.ts`, `rate-lookup.ts` and their tests
    - Create `apps/trade-checker/src/finite.ts` (`isFiniteNumber` as `typeof x === "number" && x - x === 0`, decision i) and `errors.ts` (`CostErrorCode`, `CostError`).
    - Create `apps/trade-checker/src/rate-lookup.ts`: `RateId`, `RateSlug`, `rateId` (returns the template literal type `<market>.<side>.<slug>`), and `rateOf` (throws an `Error` with the single-token message `rate-missing:<id>` for an absent id; entries frozen with `Object.freeze`; lookup map built once at load).
    - Create `tests/trade-checker/rate-lookup.test.ts`: `rateOf` returns the entry whose `id` equals its argument for every id of the Rate_File; `rateId("india-stock-delivery", "sell", "stt")` returns `"india-stock-delivery.sell.stt"` and `rateOf` of it returns the India stock sell STT entry; `rateOf` throws for an absent id passed through a cast, with the message `rate-missing:` followed by the id; a returned entry cannot be changed (assignment throws or is ignored in strict mode, as `Object.freeze` gives); `isFiniteNumber` is true for 0, a negative number and a decimal, and false for `NaN`, `Infinity`, `-Infinity`, a string, `null` and `undefined`.
    - Code-writing task: no requirement number, task number or "R7.3"-style label in any comment, test name or string.
    - Verify: `npx vitest --run tests/trade-checker/rate-lookup.test.ts tests/trade-checker/rate-literals.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.
    - _Requirements: 2.7, 5.3, 5.10_

- [x] 4. Settings
  - [x] 4.1 Create `settings.ts` with its tests
    - Create `apps/trade-checker/src/settings.ts`: `Settings`, `SETTING_FIELDS` (order `indiaBrokerage`, `indiaDpCharge`, `usCommission`), `SETTING_GROUPS` (ids only, typed with `RateId`, the mapping table of the design, decision k), `DEFAULT_SETTINGS` (read from `rateOf(SETTING_GROUPS[field][0]).value`, no numeric literal) and `checkSettings` (`settings-invalid` at `$.settings` for a non-object, `null`, `undefined`, an array or another type, with no field check; otherwise `setting-invalid` at `$.settings.<field>` in field order for a missing field, a value that is not a finite number, or a negative number; zero is valid).
    - Create `tests/trade-checker/settings.test.ts`: all entries of each Default_Group hold the same value; `DEFAULT_SETTINGS` equals the Default_Group values read from the Rate_File (compare through `rateOf`, not through a literal); `checkSettings` returns `[]` for a valid object with zero values; `settings-invalid` for `null`, `undefined`, a number, a string and an array, each with the path `$.settings` and exactly one error; `setting-invalid` for a missing field, `NaN`, `Infinity`, a string and a negative number, with the path `$.settings.<field>`; several bad fields give the errors in field order. Hand-worked comment: for a settings object with the first field missing and the third negative the list is the first field then the third.
    - Code-writing task: no requirement number, task number or "R7.3"-style label in any comment, test name or string.
    - Verify: `npx vitest --run tests/trade-checker/settings.test.ts tests/trade-checker/rate-literals.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.
    - _Requirements: 4.1, 4.2, 4.4, 4.5, 4.6, 4.7, 5.6, 12.4_

- [x] 5. Rounding_Module
  - [x] 5.1 Create `rounding.ts` with its example tests
    - Create `apps/trade-checker/src/rounding.ts` as in the design: `Decimal`, `CENTS_PER_DOLLAR` (the one scale constant, with `100n` its BigInt form), the named constant `PER_MILLION_POWER`, `toDecimal` (decimal text of the double, mantissa and exponent split, `RangeError` with the message `decimal-out-of-domain` for a value that is not finite or is below zero), `multiplyDecimal`, `ceilCents`, `exactCents` (`RangeError` with the message `cents-not-whole`), `centsToDollars` (decimal string and unary plus), `secFeeCents`, `finraFeeCents`, `secFeeDollars`, `finraFeeDollars`. BigInt arithmetic only. No `Math.*`, no `toFixed`, no epsilon, no floating-point comparison. Rates, minima and maxima are read by the callers from the Rate_File and passed in, so the module holds no rate.
    - Create `tests/trade-checker/rounding.test.ts` with the hand-worked cases of the design. Rates are built from integers, for example `ratio(206, 10)` and `ratio(195, 1000000)`, so no rate literal appears. `toDecimal` cases: `1e-7` gives units 1 and scale 7; `1.5e-7` gives 15 and 8; `1e21` gives 10^21 and 0; `123.45` gives 12345 and 2; `0` gives 0 and 0; `5e-324` gives 5 and 324; `-1`, `NaN` and `Infinity` throw `RangeError`. Fee cases: SEC for 500 shares at 100 gives exactly 103 cents and `"1.03"`, not `"1.04"`; SEC at a value of 10,000 gives `"0.21"`; at 100 gives `"0.01"`; shares 10^21 at price 1 gives 2060000000000000000n cents; FINRA at 1,000 shares gives `"0.20"`; at 1 share `"0.01"`; at 100,000 shares `"9.79"` (capped). `centsToDollars` of 103n, 5n and 0n gives 1.03, 0.05 and 0. `exactCents` of half a cent throws. Dollar results are compared as `displayNumber(value, 2)` strings.
    - Code-writing task: no requirement number, task number or "R7.3"-style label in any comment, test name or string.
    - Verify: `npx vitest --run tests/trade-checker/rounding.test.ts tests/trade-checker/rate-literals.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.
    - _Requirements: 7.3, 7.4, 7.6, 7.7, 9.3, 12.6_

  - [x] 5.2 Rounding-calls scan: `tests/trade-checker/rounding-scan.test.ts`
    - List the files as the File_Listing_Rule in the standing rules says.
    - Use `scanBannedCalls` from `tests/helpers/scan.ts` (not edited) on every `.ts` file under `apps/trade-checker/src`, including `rounding.ts`, and fail on any hit. No file is exempt. Also fail on any `Math.` call in those files, with a local check in the same test file, because `scanBannedCalls` bans only `Math.round`, `Math.floor` and `Math.ceil`. Assert that at least one file was scanned. In-memory cases: one bad source with `Math.ceil`, one with `toFixed`, one with `Math.trunc`, one with a bare `Number(`, one clean source with BigInt arithmetic, one clean source that calls `isFiniteNumber(`.
    - Code-writing task: no requirement number, task number or "R7.3"-style label in any comment, test name or string.
    - Verify: `npx vitest --run tests/trade-checker/rounding-scan.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.
    - _Requirements: 7.7, 9.3, 14.3_

  - [x] 5.3 Property 11: The ceiling to the cent is exact
    - Create `tests/trade-checker/properties.test.ts` with this first property. Operands come from an integer grid divided by powers of ten, including values whose text uses an exponent such as `1e-7` and `1e21`. The check uses BigInt multiplication, not the algorithm of the module: the cents count `c` returned by `ceilCents` satisfies `c × 10^s ≥ units × 100` and `(c - 1) × 10^s < units × 100`, where `s` is the scale of the amount plus the divisor power. A case whose exact value is a whole number of cents is not raised. No decimal literal that equals a rate value appears.
    - **Property 11: The ceiling to the cent is exact**
    - **Validates: Requirements 7.3, 7.4, 7.6**
    - Code-writing task: no requirement number, task number or "R7.3"-style label in any comment or test name, apart from the property tag.
    - Verify: `npx vitest --run tests/trade-checker/properties.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.

  - [x] 5.4 Property 12: Decimal conversion keeps the text of the number
    - Add the test to `tests/trade-checker/properties.test.ts`: for each finite non-negative double on a grid that includes small values (the quotient of 1 by 10^7), large values (10^21 and above) and ordinary decimals, the `{ units, scale }` from `toDecimal`, written back as text with the point placed `scale` digits from the right, is read back by the unary plus as the original double.
    - **Property 12: Decimal conversion keeps the text of the number**
    - **Validates: Requirements 7.6**
    - Code-writing task: no requirement number, task number or "R7.3"-style label in any comment or test name, apart from the property tag.
    - Verify: `npx vitest --run tests/trade-checker/properties.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.

- [x] 6. Input checks
  - [x] 6.1 Create `validate-input.ts` with its tests
    - Create `apps/trade-checker/src/validate-input.ts`: `CheckedInput` and `checkInputs(profile, settings, shares, buyPrice, sellPrice)`, all `unknown` (decision e). One pass, in argument order: `profile-unknown` at `$.profile`; the `checkSettings` errors; `shares-invalid`; `buy-price-invalid` or, with a valid `shares`, `value-not-finite` at `$.buyPrice` when `shares × buyPrice` is not finite; `sell-price-invalid` or `value-not-finite` at `$.sellPrice`. A non-whole share count is valid. The function reads its arguments and writes nothing.
    - Create `tests/trade-checker/input-errors.test.ts` through `checkInputs`: each of the seven codes with at least one bad input; `shares-invalid` for `NaN`, `Infinity`, `-Infinity`, zero, a negative number and a string; the same bad values for both prices with their own codes; `value-not-finite` with a share count and a price whose product overflows, at the path of that price; `settings-invalid` for `null`, a number and an array; several bad arguments give all errors in the order profile, settings (field order), shares, buy price, sell price; the paths are exact; a fractional share count is accepted; arguments are not modified (compare a deep clone). Helper `makePosition({ profile, shares, buyPrice, sellPrice })` in `tests/trade-checker/helpers/position.ts`, required arguments only. Hand-worked comment: with a bad profile and a negative sell price the list is `profile-unknown` then `sell-price-invalid`.
    - Code-writing task: no requirement number, task number or "R7.3"-style label in any comment, test name or string.
    - Verify: `npx vitest --run tests/trade-checker/input-errors.test.ts tests/trade-checker/rate-literals.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 5.10, 5.11, 14.5_

- [x] 7. India charges
  - [x] 7.1 Create the result types and `india.ts` with its tests
    - Create `apps/trade-checker/src/costs.ts` holding the types only for now: `ChargeId`, `BasisKind`, `ChargeLine`, `CostResult` as in the design. The function `calculateCosts` is added in a later task.
    - Create `apps/trade-checker/src/india.ts`: `indiaLines(profile, side, value, settings)` with the lines of the design table in order (brokerage, STT, exchange transaction charge, SEBI turnover fee, GST, then stamp duty on the buy Side or DP charge on the sell Side). Percent lines are `value × percent ÷ 100`, evaluated in that order (decision d, with the named constant `PERCENT_DIVISOR`). GST is the GST percent of the unrounded sum of brokerage, exchange charge and SEBI fee of the same Side. The DP line does not read the share count. No amount is rounded. Every rate is read through `rateOf(rateId(...))` with literal arguments in each branch. The ETF buy STT line is kept with an amount of 0. Add a header comment that states the scope: spread, slippage, exchange access fees, currency conversion and tax collected at source are left out, and India lines are not rounded one by one, so a contract note can differ by a paisa.
    - Create `tests/trade-checker/india-costs.test.ts` through `indiaLines`, one test per Rate_Entry row group, each with the working in a comment and each expected amount written as a string through a helper `money(x)` that calls `displayNumber(x, 2)` (from `skeleton`): India ETF buy STT `"0.00"` and sell STT `"4.40"` (440,000 × 0.001%); India stock STT `"400.00"` and `"440.00"`; exchange transaction on the buy value 400,000 `"12.28"`; SEBI fee on the sell value 440,000 `"0.44"`; stamp duty on the buy value `"60.00"`, with no stamp duty line on the sell Side; the ETF stamp duty line equals the stock one; DP charge with a test Setting value of 20 gives one sell line of `"20.00"`, none on the buy Side, and the same line for double the share count; brokerage 20 gives `"20.00"` on each Side and a GST line of 18% × (20 + 13.5080 + 0.44) (the working in a comment); the line order of each Side; `rateIds` of each line; the basis and `basisKind` of each line.
    - Code-writing task: no requirement number, task number or "R7.3"-style label in any comment, test name or string.
    - Verify: `npx vitest --run tests/trade-checker/india-costs.test.ts tests/trade-checker/rate-literals.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10, 8.2, 8.7, 12.2, 12.3, 12.5, 12.9, 15.1, 15.2_

- [x] 8. US charges
  - [x] 8.1 Create `us.ts` with its tests
    - Create `apps/trade-checker/src/us.ts`: `usLines(side, shares, price, value, settings)`. The buy Side has the commission line only. The sell Side has the commission, the SEC line from `secFeeDollars` and the FINRA line from `finraFeeDollars`, in that order, with the rates, minima and maxima read through `rateOf`. The SEC `basis` is the double product of shares and price, with `basisKind` `value`; the FINRA `basis` is the share count, with `basisKind` `shares`. `rateIds` as in the design table. No rounding outside the Rounding_Module.
    - Create `tests/trade-checker/us-costs.test.ts` through `usLines`, with hand-worked comments and string amounts through `money`: SEC fee at a sell value of 10,000 `"0.21"` (10,000 × 20.60 ÷ 1,000,000 = 0.206, up to 0.21), at 50,000 `"1.03"` and not `"1.04"`, at 100 `"0.01"`; FINRA fee at 1 share `"0.01"`, at 1,000 shares `"0.20"` (0.195 up to 0.20), at 100,000 shares `"9.79"`; no SEC or FINRA line on the buy Side; commission 5 (a test value) gives `"5.00"` on each Side; line order; `rateIds` and `basisKind`. Build positions from integers with `makePosition`, so no rate literal appears in test code.
    - Code-writing task: no requirement number, task number or "R7.3"-style label in any comment, test name or string.
    - Verify: `npx vitest --run tests/trade-checker/us-costs.test.ts tests/trade-checker/rate-literals.test.ts tests/trade-checker/rounding-scan.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.8, 8.2, 12.6_

- [x] 9. Cost_Function, totals and the Fixture
  - [x] 9.1 Add `calculateCosts` to `costs.ts` with its tests
    - Edit `apps/trade-checker/src/costs.ts`: add `calculateCosts(profile, settings, shares, buyPrice, sellPrice)`, all five parameters typed `unknown`, no optional parameter and no default value. It calls `checkInputs`; on failure it returns `{ ok: false, errors }` and never throws for bad input. Otherwise it computes the buy value and the sell value, calls `indiaLines` or `usLines` for each Side, joins the buy lines and then the sell lines, and adds: `buySideTotal` from 0 in line order, `sellSideTotal` the same, `roundTripTotal = buySideTotal + sellSideTotal`. It reads no global and never reads `DEFAULT_SETTINGS`. A comment above it states the scope note (what the result leaves out, and that India lines are not rounded one by one).
    - Create `tests/trade-checker/totals.test.ts`: the line order per Profile (all buy lines, then all sell lines); each Side total equals the sum of its lines added in line order and `roundTripTotal` equals `buySideTotal + sellSideTotal`, compared with `toBe`, for every Profile; changing only the sell price keeps every buy line and `buySideTotal` equal, and keeps the brokerage, commission and DP lines equal, for every Profile; the brokerage Setting flows into GST (brokerage 20 adds 18% × 20 to each Side's GST compared with brokerage 0, the working in a comment); the commission Setting gives a flat line on each Side; the result carries no text; the result is `ok: true` with six lines on the India buy Side (brokerage, STT, exchange transaction charge, SEBI turnover fee, GST, stamp duty) and six on the India sell Side (brokerage, STT, exchange transaction charge, SEBI turnover fee, GST, DP charge), and the US lines for the US Profile; arguments and the Rate_File are not modified.
    - Add to `tests/trade-checker/input-errors.test.ts` the cases that go through `calculateCosts`: it returns `{ ok: false }` with the same errors as `checkInputs`, never throws for the bad values of the earlier cases, and `calculateCosts.length` equals 5.
    - Add to `tests/trade-checker/india-costs.test.ts` the Fixture through `calculateCosts`: Profile `india-stock-delivery`, brokerage 0, DP charge 0, 400 shares, buy price 1,000, sell price 1,100. Expected strings through `money`: STT `"840.00"`, exchange transaction `"25.79"`, SEBI `"0.84"`, GST `"4.79"`, stamp duty `"60.00"`, round trip `"931.42"`. The comment shows the working: STT 400,000 × 0.1% = 400 and 440,000 × 0.1% = 440 so 840; exchange (400,000 + 440,000) × 0.00307% = 25.788; SEBI 840,000 × 0.0001% = 0.84; GST 18% × (0 + 25.788 + 0.84) = 4.79304; stamp 400,000 × 0.015% = 60; total 840 + 25.788 + 0.84 + 4.79304 + 60 = 931.42104. Also add the DP charge test through `calculateCosts` with a test value of 20.
    - Code-writing task: no requirement number, task number or "R7.3"-style label in any comment, test name or string.
    - Verify: `npx vitest --run tests/trade-checker/totals.test.ts tests/trade-checker/input-errors.test.ts tests/trade-checker/india-costs.test.ts tests/trade-checker/rate-literals.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.
    - _Requirements: 4.3, 5.1, 5.2, 5.10, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 8.8, 9.1, 9.2, 9.4, 12.1, 12.3, 12.7, 12.8, 12.9, 15.1, 15.2_

- [x] 10. Assumptions, keys and the index
  - [x] 10.1 Create `assumptions.ts`, `keys.ts` and `index.ts` with their tests
    - Create `apps/trade-checker/src/assumptions.ts`: `RULE_ASSUMPTION_IDS` (`us-sec-fee-rounding`, `us-finra-fee-rounding`, `india-etf-dp-no-discount`), `AssumptionItem` and `ASSUMPTIONS` (every Rate_Entry whose status is not `confirmed`, in file order, then the three rule ids; each item has its id, kind, for a rate its status, and its key). The file exports `ASSUMPTION_KEY_PREFIX` (`"trade.assumption."`) and builds the item keys from it with a private helper, because `keys.ts` imports `ASSUMPTIONS` and `assumptions.ts` cannot import `keys.ts` without an import cycle. The prefix is not exported through the index.
    - Create `apps/trade-checker/src/keys.ts`: `chargeKey`, `settingKey` (kebab-case of the field), `assumptionKey` (built from the same `ASSUMPTION_KEY_PREFIX`), `TOTAL_KEYS`, `SCOPE_NOTE_KEY` and the one constant `COST_KEYS` with the 27 keys of the design. Every key starts with `trade.`. No text and no catalogue file is written.
    - Create `apps/trade-checker/src/index.ts` with the exports listed in the design (`calculateCosts`, the types, `DEFAULT_SETTINGS`, `RULE_ASSUMPTION_IDS`, `ASSUMPTIONS`, `COST_KEYS`, `PROFILES`, `assumptionKey`, `chargeKey`, `settingKey`, `RATE_ENTRIES`). The Rounding_Module is not exported through the index.
    - Create `tests/trade-checker/assumptions.test.ts`: the ids equal, in order, the ids of the Rate_File entries with a status other than `confirmed` followed by the three rule ids (derived from the Rate_File and the tuple, not held as a second list); no `confirmed` entry is in the list; every `assumed` and `partly-confirmed` entry is in it; all three rule ids are present; the list is not empty; the list holds 10 items (a single smoke case); the keys follow `trade.assumption.<id>`.
    - Create `tests/trade-checker/keys.test.ts`: `COST_KEYS` holds 27 distinct keys; every key starts with `trade.`; none starts with `engine.` or `ui.`; the assumption keys equal `assumptionKey` of each `ASSUMPTIONS` id; every `ChargeId` has a key; the scope-note key and the three total keys are present; the index exports the names of the design.
    - Code-writing task: no requirement number, task number or "R7.3"-style label in any comment, test name or string.
    - Verify: `npx vitest --run tests/trade-checker/assumptions.test.ts tests/trade-checker/keys.test.ts tests/trade-checker/rate-literals.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 11.1, 11.2, 11.6, 15.1_

- [ ] 11. Property tests for the Cost_Function
  - [x] 11.1 Grids, helpers and the grid guard
    - Create `tests/trade-checker/helpers/grids.ts` as in the design: `PRICE_DIVISOR` 4, `SETTING_DIVISOR` 2, `SHARE_COUNTS`, `BUY_NUMERATORS`, `SELL_NUMERATORS`, `SETTINGS_ROWS`, `BAD_NUMBERS`, and the helpers `gridPrice(numerator)` and `gridSettings(row)`, required arguments only. Grid constants are integer literals. A fractional value is made by dividing an integer by a named divisor, never written as a decimal literal.
    - Extend `tests/trade-checker/helpers/position.ts` if needed (required arguments only).
    - Add to `tests/trade-checker/rate-literals.test.ts` the grid guard: it reads every value from the Rate_File and asserts that no grid constant (the two divisors and every list member) equals one, except 0 and 1, with a message that names the constant.
    - Code-writing task: no requirement number, task number or "R7.3"-style label in any comment, test name or string.
    - Verify: `npx vitest --run tests/trade-checker/rate-literals.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.
    - _Requirements: 13.1, 13.9, 14.2, 14.5_

  - [x] 11.2 Property 1: Totals are never negative
    - Add to `tests/trade-checker/properties.test.ts`: for every Profile, Settings row and position on the grid (3 Profiles × 3 Settings rows × 8 share counts × 4 buy prices × 4 sell prices = 1,152 cases), each of `buySideTotal`, `sellSideTotal` and `roundTripTotal` is zero or above.
    - **Property 1: Totals are never negative**
    - **Validates: Requirements 8.1, 8.2, 8.3, 8.4, 13.3**
    - Verify: `npx vitest --run tests/trade-checker/properties.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.

  - [x] 11.3 Property 2: Every line amount is a finite non-negative number
    - Add the test over the same grid: every `amount` is finite and zero or above, and every `rateIds` member names an entry of the Rate_File.
    - **Property 2: Every line amount is a finite non-negative number**
    - **Validates: Requirements 8.2, 8.7, 13.4**
    - Verify: `npx vitest --run tests/trade-checker/properties.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.

  - [x] 11.4 Property 3: US fees stay inside their minimum and maximum
    - Add the test over the grid for `us-stock-etf`: the FINRA line is at least its minimum and at most its maximum (read from the Rate_File through `rateOf`), the SEC line is at least its minimum, and the buy Side has neither line. Assert that the grid reaches the FINRA maximum amount and the SEC minimum amount at least once each. Do not claim that the grid exercises the minimum branch of the code.
    - **Property 3: US fees stay inside their minimum and maximum**
    - **Validates: Requirements 7.3, 7.4, 7.5, 13.5, 13.9**
    - Verify: `npx vitest --run tests/trade-checker/properties.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.

  - [x] 11.5 Property 4: Totals equal the sums of their lines
    - Add the test over the grid: `buySideTotal` equals the sum of the buy line amounts in line order, `sellSideTotal` the same for sell lines, and `roundTripTotal` equals `buySideTotal + sellSideTotal`, each compared with `toBe`.
    - **Property 4: Totals equal the sums of their lines**
    - **Validates: Requirements 8.3, 8.4, 12.7, 13.6**
    - Verify: `npx vitest --run tests/trade-checker/properties.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.

  - [x] 11.6 Property 5: Changing only the sell price leaves the buy side unchanged
    - Add the test over every Profile, Settings row, buy price and unordered pair of sell prices of the grid (3 Profiles × 3 Settings rows × 8 share counts × 4 buy prices × 6 unordered pairs of the 4 sell prices = 1,728 cases). Ordered pairs would give 3,456 cases, which is over the 2,000-case limit, so the grid uses unordered pairs. The two results have equal buy lines and equal `buySideTotal`, and the brokerage, commission and DP lines are equal across the two sell prices.
    - **Property 5: Changing only the sell price leaves the buy side unchanged**
    - **Validates: Requirements 8.6, 12.8, 13.7**
    - Verify: `npx vitest --run tests/trade-checker/properties.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.

  - [x] 11.7 Property 6: Bad input gives its code and nothing else is returned
    - Add the test: for every Profile and Settings row, and each value of `BAD_NUMBERS` in place of `shares`, `buyPrice` or `sellPrice`, the result is `ok: false`, holds the matching code (`shares-invalid`, `buy-price-invalid`, `sell-price-invalid`) at the matching path, and has no lines and no totals.
    - **Property 6: Bad input gives its code and nothing else is returned**
    - **Validates: Requirements 5.2, 5.3, 5.7, 5.8, 13.8**
    - Verify: `npx vitest --run tests/trade-checker/properties.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.

  - [x] 11.8 Property 7: All errors come in argument order and repeat exactly
    - Add the test: each of `profile`, `settings`, `shares`, `buyPrice` and `sellPrice` is either valid or one bad value from a small list (2 to 3 values per argument, at most 2,000 combinations). The result has exactly one error group per bad argument, ordered profile, settings (fields in field order), shares, buy price, sell price, and a second call with the same arguments returns a deep-equal result.
    - **Property 7: All errors come in argument order and repeat exactly**
    - **Validates: Requirements 5.2, 5.3, 5.4, 5.6, 5.10**
    - Verify: `npx vitest --run tests/trade-checker/properties.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.

  - [x] 11.9 Property 8: Inputs are not modified and the function is pure
    - Add the test: for every valid Settings row and position of the grid, a deep clone of the arguments equals the arguments after the call, and two calls return deep-equal results.
    - **Property 8: Inputs are not modified and the function is pure**
    - **Validates: Requirements 4.3, 5.10**
    - Verify: `npx vitest --run tests/trade-checker/properties.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.

  - [x] 11.10 Property 9: A Setting that does not apply to the Profile changes nothing
    - Add the test: for every position of the grid, changing `usCommission` leaves the result of both India Profiles equal, and changing `indiaBrokerage` or `indiaDpCharge` leaves the result of `us-stock-etf` equal. A negative value in an unused field still gives `setting-invalid`.
    - **Property 9: A Setting that does not apply to the Profile changes nothing**
    - **Validates: Requirements 4.4, 4.6, 6.3, 7.2**
    - Verify: `npx vitest --run tests/trade-checker/properties.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.

  - [ ] 11.11 Property 10: A higher brokerage raises the India round trip by at least twice the difference
    - Add the test for both India Profiles, every position and every pair of brokerage values `low` below `high` on the grid: the round trip at `high` minus the round trip at `low` is at least `2 × (high - low)` within a relative tolerance of 1e-9. The comment shows why: brokerage is charged on each Side and GST is added on top.
    - **Property 10: A higher brokerage raises the India round trip by at least twice the difference**
    - **Validates: Requirements 6.3, 6.5, 12.9**
    - Verify: `npx vitest --run tests/trade-checker/properties.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.

- [ ] 12. Source scans
  - [ ] 12.1 Source scan: `tests/trade-checker/source-scan.test.ts`
    - List the files as the File_Listing_Rule in the standing rules says.
    - Scan every `.ts` file under `apps/trade-checker` (using `strip`, `specifiers` and `FORBIDDEN_GLOBALS` from `tests/helpers/scan.ts`, not edited) and report `<path>` or `<path>: <name>`: no import specifier that leaves the app folder or names `skeleton/src`; no `react` or `react-dom` import; no name in `FORBIDDEN_GLOBALS`; no `style` attribute; no `TODO`; none of `toFixed`, `toPrecision`, `toLocaleString`, `Intl.NumberFormat`, `parseFloat`, `parseInt`; no `Math.` use; no string literal that looks like a sentence (letters and a space). The sentence scan skips only the value of the `source` field in `fees/rates.ts`, by name and in that one file. In-memory cases: a sentence literal in another field of `rates.ts` (bad), a `source` value with spaces in `rates.ts` (clean), the same value in any other file (bad), a single-token message (clean), a message with a space (bad), plus one bad and one clean source for each other rule. Assert that the real scan read at least one file.
    - Fix any hit in earlier files. The scan is not weakened to make a file pass.
    - Code-writing task: no requirement number, task number or "R7.3"-style label in any comment, test name or string.
    - Verify: `npx vitest --run tests/trade-checker/source-scan.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.
    - _Requirements: 1.4, 1.5, 1.8, 9.3, 11.1, 15.3_

  - [ ] 12.2 Planning-word scan: `tests/trade-checker/planning-words.test.ts`
    - List the files as the File_Listing_Rule in the standing rules says.
    - Read the words from the existing word file `tests/private/banned-words.txt` (one word per line, case-insensitive substring match, ignoring blank lines, lines that start with `#`, and a leading byte order mark). Cover every file of `apps/trade-checker` and `tests/trade-checker` (not `.kiro`). Skip the word file and `.gitignore`. Report each hit as `<path>:<line>: <word>`. IF the word file is missing, the test skips and prints a clear message that tells the maintainer to create the file, and does not fail. No word is written into any file of this spec. In-memory cases use made-up words: one bad source, one clean source, and one case each for a comment line, a blank line and a leading byte order mark.
    - Fix any hit in earlier files.
    - Code-writing task: no requirement number, task number or "R7.3"-style label in any comment, test name or string.
    - Verify: `npx vitest --run tests/trade-checker/planning-words.test.ts`, then `npm run typecheck`, then `npm test`. Both must pass.
    - _Requirements: 14.4_

- [ ] 13. Checkpoint - Ensure all tests pass
  - Run `npm test` from the repository root (PowerShell). It must exit with code 0, with 0 failures and 0 skipped tests (apart from the planning-word scan when the word file is absent), including every existing Engine_Core, Shared_UI and physics test unchanged. Run `npx vitest --run tests/trade-checker` and confirm that the added run time is below 2 seconds. Ask the user if questions arise.
  - Both `npm test` and the root typecheck must pass.
  - _Requirements: 14.7, 14.8_

- [ ] 14. Steering edit (last task)
  - [ ] 14.1 Replace the placeholder rule in `.kiro/steering/tech.md`
    - Edit only the section "Fee data" of `.kiro/steering/tech.md`. Replace the rules that store an unverified rate as a placeholder, that forbid a placeholder in a calculation, that show "rate not verified", and that fail a test while a placeholder remains, with the three-status rule: every rate is `confirmed`, `partly-confirmed` or `assumed`; no placeholder is allowed; every entry that is not `confirmed` is in the Assumptions_List; and a test fails while any placeholder remains in any fee data file. Leave every other rule of the file unchanged. No other file is edited.
    - This task starts only after every other task is complete and `npm test` is green.
    - Verify: `npm run typecheck`, then `npm test` from the root. Both must pass.
    - _Requirements: 3.4, 3.5_

## Notes

- No sub-task is marked optional. Property tests are required.
- Requirements checked by review only, with no automated task: 11.5 (no advice wording in the texts) and the steering text of 3.4 (checked by reading the edited file).
- The catalogue files and the catalogue test belong to the later spec that receives the texts. The Cost_Keys constant is created here.
- The Rate_File tests are created in the same task as `fees/rates.ts`. Every test that needs a module is created in the task that creates the module, or later.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["2.1"] },
    { "id": 3, "tasks": ["3.1"] },
    { "id": 4, "tasks": ["4.1"] },
    { "id": 5, "tasks": ["5.1"] },
    { "id": 6, "tasks": ["5.2"] },
    { "id": 7, "tasks": ["5.3"] },
    { "id": 8, "tasks": ["5.4"] },
    { "id": 9, "tasks": ["6.1"] },
    { "id": 10, "tasks": ["7.1"] },
    { "id": 11, "tasks": ["8.1"] },
    { "id": 12, "tasks": ["9.1"] },
    { "id": 13, "tasks": ["10.1"] },
    { "id": 14, "tasks": ["11.1"] },
    { "id": 15, "tasks": ["11.2"] },
    { "id": 16, "tasks": ["11.3"] },
    { "id": 17, "tasks": ["11.4"] },
    { "id": 18, "tasks": ["11.5"] },
    { "id": 19, "tasks": ["11.6"] },
    { "id": 20, "tasks": ["11.7"] },
    { "id": 21, "tasks": ["11.8"] },
    { "id": 22, "tasks": ["11.9"] },
    { "id": 23, "tasks": ["11.10"] },
    { "id": 24, "tasks": ["11.11"] },
    { "id": 25, "tasks": ["12.1"] },
    { "id": 26, "tasks": ["12.2"] },
    { "id": 27, "tasks": ["13"] },
    { "id": 28, "tasks": ["14.1"] }
  ]
}
```
