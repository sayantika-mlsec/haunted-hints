# Design Document

## Overview

This design covers the screens and the trade maths of App 2, Trade checker. It builds on the cost package that already exists in `apps/trade-checker/src` (`calculateCosts`, `Settings`, `DEFAULT_SETTINGS`, `ASSUMPTIONS`, `keys.ts`, `rounding.ts`) and on the shared engine in `skeleton` (`createLessonEngine`, `validateLesson`, `mergeCatalogues`, `translate`, `displayNumber`, `parseAnswer`, `DEMO_BUDGET`, and the `skeleton/react` UI).

The work has two halves.

- **Trade_Logic** (new pure modules in `apps/trade-checker/src`). It validates input, computes the share count, the outputs, the break-even price and win rate, the five warnings, the edge value, and builds the learning problem. It has no React and no DOM. Every cost comes from `calculateCosts`.
- **Trade_UI** (new folder `apps/trade-checker/ui`). It reads text boxes, calls the Trade_Logic, and shows the results. It owns the learning-mode state machine, the number masking, and all accessibility wiring.

### Research findings that shaped the design

These come from reading the repository, not from the web.

| Finding | Where | Consequence |
|---|---|---|
| `PractisePanel` shows each step's given values and answers with `displayNumber(value, decimalsFor(id))`, and shows the worked answer on reveal. | `skeleton/src/ui/practise-panel.tsx`, `practise-parts.tsx` | The learning problem must supply a `decimalsFor`. Answers are only revealed after a step is resolved, so hiding only has to cover the Trade_UI's own outputs. |
| `unitOptions(problem)` lists only non-null units. A step with `unit: null` is answered with the dropdown left on its blank placeholder. | `practise-config.ts`, `check.ts` | The Shares step uses `unit: null`. Money steps use the currency symbol. |
| `validateLesson` rejects a misconception whose `wrongAnswer` is within tolerance of the correct answer. `checkAnswer` returns the first misconception within tolerance. | `validate.ts`, `check.ts` | A check that overlaps the correct answer is dropped (Requirement 13.8). A check that overlaps an earlier check is also dropped, otherwise `assertMisconceptionsMatch` would report the wrong id. |
| `validateLesson` requires non-empty `predict`, `observe`, `explain` keys, at least one problem with at least one step, and the five `engine.message.*` keys. Hint keys must be distinct from each other and from the solution key. | `validate.ts` | The Minimal_Lesson needs a full set of keys. Each step needs its own hint and solution keys. |
| The engine ends a problem when no step is `unresolved`, but stays in the `practise` phase until `advance` moves it to `completed`. | `update.ts` | "Completed" for Requirement 13.18 means "no unresolved step", not `phase === "completed"`. |
| `skeleton/package.json` does not export `./theme.css`. The physics app maps it with a Vite alias. | `apps/physics/vite.config.ts` | The trade checker uses the same alias. |
| `rate-literals.test.ts` scans every file under `apps/trade-checker` (the `ui` folder included) and every file under `tests/trade-checker` for a number equal to a rate value (0.1, 0.001, 0.0001, 0.00307, 0.015, 0.000195, 0.01, 9.79, 15.34, 18, 20.6). | `tests/trade-checker/rate-literals.test.ts` | No code or test may write those numbers. Price steps use integer cents. Requirement 5.9 asks for `indiaDpCharge` 15.34 in a test: the test reads it from `DEFAULT_SETTINGS.indiaDpCharge`. The Defaults_Module values (1, 2, 20, 25, 50, 2000, 96, 104, 12) are not rate values, and 100 is exempt, so no exemption is needed. |
| `scanBannedCalls` bans `parseFloat`, `parseInt`, `isNaN`, `isFinite`, `toFixed`, `toPrecision`, `toLocaleString`, `Number(`, `Math.round/floor/ceil`. `source-scan.test.ts` also bans any `Math.` and any string literal with a letter and a space. | `tests/helpers/scan.ts` | The Trade_Logic uses BigInt, ternaries, and the unary-plus route. Error codes and keys are single tokens. |
| `package-wiring.test.ts` asserts that dependencies are exactly `["skeleton"]` and that there are no devDependencies. | `tests/trade-checker/package-wiring.test.ts` | The two listed changes in Requirement 11.7 are required. |
| `keys.test.ts` requires 27 `COST_KEYS` and that `index.ts` does not export `secFeeDollars` or `toDecimal`. | `tests/trade-checker/keys.test.ts` | New keys go in a new file. New rounding helpers are not exported from `index.ts`. |
| `skeleton/src/testing.ts` exports `assertMisconceptionsMatch(problem)`. | `skeleton/src/testing.ts` | The learning tests reuse it for Requirement 13.16. |
| No property-testing library is installed, and Requirement 11.11 forbids a new dependency. | root `package.json` | Property tests use a small seeded generator in a test helper. |
| `rate-literals.test.ts` reads only `.ts` and `.tsx` files (through `walkFiles` of `tests/helpers/scan.ts`) under `apps/trade-checker` and `tests/trade-checker`, and skips `node_modules` and `dist`. It does not read `.json`, `.css`, or `.html`. | `tests/trade-checker/rate-literals.test.ts` | No rule about rate values in catalogue text or the stylesheet is added. The `.tsx` files of `ui` are read by this scan, so they follow the same no-rate-literal rule as `.ts` files. |
| `source-scan.test.ts` reads only `.ts` files (`f.endsWith(".ts")`) under `apps/trade-checker`, skipping `node_modules` and `dist`. | `tests/trade-checker/source-scan.test.ts` | The `ui` folder holds `.ts` files (`browser.ts`, `session.ts`, `display.ts`, and others), so the skip of `ui/` in Requirement 11.7 is needed. `.tsx` files are not read by it. |
| `planning-words.test.ts` reads every file of any extension (`.json`, `.css`, `.html`, `.md` included) under `apps/trade-checker` and `tests/trade-checker`, skipping `node_modules`, `dist`, `banned-words.txt`, and `.gitignore`. It looks for banned words, not for rate values. | `tests/trade-checker/planning-words.test.ts` | The catalogues, the stylesheet, and `index.html` must hold no banned word. It skips the test when `tests/private/banned-words.txt` is missing. |
| The root `vitest.config.ts` includes `tests/**/*.test.{ts,tsx}`, with environment `node` by default. `tests/tsconfig.json` extends `skeleton/tsconfig.json` (which sets `resolveJsonModule`), sets `jsx` to `react-jsx` and `lib` to `["ES2022", "DOM"]`, and includes `./**/*.ts` and `./**/*.tsx`. Existing physics tests (for example `tests/physics/app-flow.test.tsx`) start with `// @vitest-environment jsdom` and import from `../../apps/physics/src/...`. | `vitest.config.ts`, `tests/tsconfig.json`, `tests/physics/` | A `.tsx` test with the jsdom line that imports from `apps/trade-checker/ui` is already included by Vitest and type-checked through `tests/tsconfig.json`, the same way as the physics tests. No change to these two files is expected. The first task confirms it (see "Items to confirm in the first task"). |

### Decisions settled by this design

| Id | Decision |
|---|---|
| D19 learning steps | The Learning_Problem has up to four steps, in this order: `shares` (only when the shares override is empty), `price-risk` (1R), `net-target-profit`, and `break-even` (prompt "Where is your break-even?"; Changed in group 22: the English prompt is now "What is the lowest sale price at which the trade does not lose money after costs?"). The `break-even` step is left out when the search returns `break-even-not-found`, or when the hand formula of "Learning problem content" does not land within the step tolerance of the true break-even price (for example because the US SEC fee rounds up to the cent). Each step has the misconception checks listed under "Learning problem content". |
| D19 hiding scope | While a Learning_Problem has started, every number that the Trade_UI renders outside input controls goes through one formatter. This covers the outputs panel, the charge lines and totals, the break-even panel, the Tombstone observed values, and the edge value. The formatter returns the `trade.learn.hidden` text for any number whose display text equals the display text of a step that is not yet resolved. Input boxes, slider readouts, and threshold values are not masked, because they are the learner's own settings. |
| D31 rebuild on completion | The engine is not rebuilt when the problem completes. The controls turn on again at once, and the completed screen stays visible. The engine is rebuilt on the next Start press, the next Leave press, or the next change of a learning input (position, Cost_Settings, risk percentage, or shares override). Rebuilding on completion would remove the worked steps the learner is reading. |
| D32 sell-rate display | `sell-rate` is `displayNumber(sellRate × 100, 6)`, a percent with 6 decimals ("0.103741" in the Fixture). Rounding to 4 decimals moves the hand answer by about price × 5e-7, which uses the whole 0.005 tolerance at a price of 10,000. With 6 decimals the move is about price × 5e-9. |
| Run_Time_Entries key pattern | `trade.run.<stepId>.hint3`, `trade.run.<stepId>.solution`, and `trade.run.<stepId>.misc.<misconceptionId>.reason`. |
| Learn_Templates key pattern | `trade.learn.template.<stepId>.hint3`, `.solution`, and `.misc.<misconceptionId>.reason`. Each run-time key maps to the template key with the same tail. |
| Module layout | Section "Components and Interfaces" lists each file. |

## Architecture

```mermaid
flowchart TD
  subgraph UI["apps/trade-checker/ui (React, DOM allowed)"]
    App[trade-app.tsx]
    Form[form-state.ts + read-field.ts]
    Panels[inputs, outputs, warnings, edge, notes, sliders]
    Learn[learn-panel.tsx + session.ts]
    Fmt[display.ts formatter + masking]
    Cats[catalogues.ts]
  end
  subgraph Logic["apps/trade-checker/src (no React, no DOM)"]
    Check[check-trade.ts]
    Shares[shares.ts]
    Pos[position.ts]
    BE[break-even.ts]
    Warn[warnings.ts]
    Edge[edge.ts]
    Analyse[analyse.ts]
    Plan[learn/plan.ts + learn/templates.ts + learn/hiding.ts + learn/minimal.ts + learn/run-entries.ts]
    Round[rounding.ts]
    Costs[costs.ts calculateCosts]
    Rates[fees/rates.ts]
  end
  subgraph Skel["skeleton"]
    Eng[createLessonEngine, validateLesson]
    I18n[mergeCatalogues, translate]
    Disp[displayNumber, parseAnswer]
    SUI[skeleton/react UI]
  end
  App --> Form --> Analyse
  Analyse --> Check --> Round
  Analyse --> Shares --> Round
  Analyse --> Pos --> Costs --> Rates
  Analyse --> BE --> Costs
  Analyse --> Warn
  Analyse --> Edge
  Learn --> Plan --> Eng
  Plan --> Costs
  Cats --> I18n
  Panels --> Fmt --> Disp
  App --> SUI
```

The rules that hold the layers apart:

1. The Trade_Logic imports only from `apps/trade-checker/src`, `apps/trade-checker/fees`, and `skeleton`. It never imports React, never touches `window` or `document`, and calls `calculateCosts` only through `./costs` so that a `vi.mock` of that module sees every call.
2. The Trade_UI imports the Trade_Logic by relative path (`../src/...`) and the shared UI by the package names `skeleton`, `skeleton/react`, `skeleton/ui.css`, and `skeleton/theme.css`.
3. Money maths stays in doubles taken from `calculateCosts`. Exact decimal arithmetic (BigInt) is used where a rule asks for it: the share count floors, the break-even price grid, and the comparisons of Warnings 1 and 4.
4. Rates exist only in `fees/rates.ts`. Defaults (risk 1, thresholds, Starting_Example) exist only in `src/defaults.ts`.

### Learning-mode state machine

`started` is derived, not stored: `started = mode === "learning" && !ended(engineState)`, where `ended(s) = s.phase === "completed" || (s.phase === "practise" && !s.stepStatus.includes("unresolved"))`.

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> Learning: Start (rebuild engine, fresh)
  Learning --> Idle: Leave (rebuild engine)
  Learning --> Learning: problem ends (no rebuild, controls on)
  Learning --> Idle: learning input changes (rebuild engine)
  Learning --> Learning: Start again after end (rebuild engine, fresh)
  Idle --> Idle: learning input changes (rebuild engine)
```

| Event | Engine | Controls |
|---|---|---|
| Start | New engine from the current plan and current language | Disabled while `started` |
| Leave | New engine from the current plan and current language | Enabled |
| Problem ends | Same engine | Enabled |
| Learning input changes (only possible when not `started`) | New engine from the new plan | Enabled |
| Language toggle | Same engine, `setLanguage` | Toggle always enabled |
| Position invalid or Shares zero | Minimal_Lesson engine | Start is disabled |

## Components and Interfaces

### Trade_Logic: `apps/trade-checker/src`

New files. Existing files `costs.ts`, `settings.ts`, `assumptions.ts`, `keys.ts`, `errors.ts`, `finite.ts`, `validate-input.ts`, `india.ts`, `us.ts`, `rate-lookup.ts` are not changed.

#### `rule-errors.ts`

```ts
export type RuleErrorCode =
  | "market-unknown" | "account-invalid" | "buy-price-invalid" | "stop-invalid" | "target-invalid"
  | "stop-not-below-buy" | "target-not-above-buy"
  | "settings-invalid" | "setting-invalid"
  | "risk-percent-invalid" | "threshold-invalid"
  | "shares-override-invalid" | "shares-override-exceeds-account"
  | "win-rate-invalid" | "value-not-finite" | "value-too-large";

export interface RuleError { readonly code: RuleErrorCode; readonly path: string }
export const RULE_ERROR_CODES: readonly RuleErrorCode[];          // all 16, for key tests
export function ruleKey(code: RuleErrorCode): string;             // "trade.rule." + code
export function fromCostErrors(errors: readonly CostError[], exit: "stop" | "target"): RuleError[];
```

`fromCostErrors` maps every `CostError` to `value-not-finite`. The path `$.sellPrice` becomes `$.stop` or `$.target`, and `$.buyPrice` stays. After `checkTrade` passes, the only error `calculateCosts` can still return is a non-finite product, so this is the only mapping needed. The code `settings-invalid` is kept because `checkSettings` already returns it for a non-object.

#### `defaults.ts` (the Defaults_Module)

```ts
export const DEFAULT_RISK_PERCENT = 1;
export const DEFAULT_THRESHOLDS: Thresholds;      // 2, 20, 2, 50, 25
export const STARTING_EXAMPLE: { profile: Profile; account: number; buyPrice: number; stop: number; target: number }; // india-stock-delivery, 2000, 100, 96, 104
export const STARTING_SHARES_OVERRIDE = 12;
```

Only the Trade_UI form-state module and the tests read `STARTING_EXAMPLE` (Requirement 15.7). No function of the Trade_Logic reads it. `STARTING_EXAMPLE` is not re-exported from `index.ts`, because the text scan would count a re-export as a read; the form state imports it from `../src/defaults`.

#### `trade-types.ts`

```ts
export const WARNING_IDS = [
  "risk-of-account", "cost-of-target-profit", "reward-multiple", "size-of-account", "cost-of-risk",
] as const;                                        // Warnings 1 to 5, in order
export type WarningId = (typeof WARNING_IDS)[number];
export type Thresholds = Readonly<Record<WarningId, number>>;

/** What the UI hands over. Every field is untrusted. null means "left empty". */
export interface RawTradeInput {
  readonly profile: unknown; readonly account: unknown; readonly buyPrice: unknown;
  readonly stop: unknown; readonly target: unknown;
  readonly settings: unknown; readonly riskPercent: unknown; readonly thresholds: unknown;
  readonly sharesOverride: unknown;                // null = empty
  readonly winRate: unknown;                       // null = empty; percent, 0 to 100
}

export interface CheckedTrade {
  readonly profile: Profile; readonly account: number; readonly buyPrice: number;
  readonly stop: number; readonly target: number;
  readonly settings: Settings; readonly riskPercent: number; readonly thresholds: Thresholds;
  readonly sharesOverride: number | null;
  readonly winRate: number | null;                 // percent, or null when empty
}
```

#### `check-trade.ts` (Requirement 2)

```ts
export type CheckTradeResult =
  | { readonly ok: true; readonly trade: CheckedTrade }
  | { readonly ok: false; readonly errors: readonly RuleError[] };
export function checkTrade(raw: RawTradeInput): CheckTradeResult;
```

It never throws and never changes `raw`. It collects errors in one pass in this order: market, account, buy price, stop, target, `stop-not-below-buy`, `target-not-above-buy`, Cost_Settings (via `checkSettings`), `risk-percent-invalid`, thresholds in `WARNING_IDS` order, shares override (`shares-override-invalid`, then `shares-override-exceeds-account`), win rate (`$.winRate`, always last). A threshold above 100 is `threshold-invalid` for every id except `reward-multiple`. The exceeds-account test is exact: `compareDecimal(multiplyDecimal(toDecimal(override), toDecimal(buyPrice)), toDecimal(account)) > 0`. It runs only when the override, the buy price, and the account are all valid.

#### `rounding.ts` additions

These are exported from `rounding.ts` only, not from `index.ts` (so `keys.test.ts` keeps passing). The existing functions and the existing `rounding.test.ts` are unchanged.

```ts
export const MAX_EXACT_WHOLE: bigint;                       // 9007199254740991n
export function compareDecimal(a: Decimal, b: Decimal): -1 | 0 | 1;
export function subtractDecimal(a: Decimal, b: Decimal): Decimal;      // a >= b, else RangeError
export function floorDivide(numerator: Decimal, denominator: Decimal): bigint; // denominator > 0
export function floorCents(price: Decimal): bigint;         // floor(price x 100), whole cents
export function wholeToNumber(n: bigint): number;           // decimal text, unary plus; RangeError("whole-too-large") above MAX_EXACT_WHOLE
export function numberToCents(cents: number): bigint;       // whole cents from a slider value, via BigInt
export function gridCentsToPrice(cents: number): number;    // centsToDollars(BigInt(cents))
export function decimalPlaces(x: number): number;           // digits after the point of the shortest decimal text
```

Checked against the current `rounding.ts`: these already exist with the signatures the design uses and are not new: `Decimal` (`{ units: bigint; scale: bigint }`, non-negative), `toDecimal(x: number): Decimal` (throws `RangeError("decimal-out-of-domain")` for a negative or non-finite number), `multiplyDecimal(a: Decimal, b: Decimal): Decimal`, `ceilCents(amount: Decimal, divisorPower: bigint): bigint` (a value already on a whole cent is not raised), `exactCents`, and `centsToDollars(cents: bigint): number`. New: `MAX_EXACT_WHOLE`, `compareDecimal`, `subtractDecimal`, `floorDivide`, `floorCents`, `wholeToNumber`, `numberToCents`, `gridCentsToPrice`, and `decimalPlaces`. `numberToCents` is `BigInt(cents)` with a check that the input is a whole number, and `gridCentsToPrice(cents)` is `centsToDollars(numberToCents(cents))`.

`floorDivide(a, b)` is `a.units × 10^b.scale ÷ (b.units × 10^a.scale)` in BigInt, which is exact. `wholeToNumber` is `+n.toString()`, the same route as `centsToDollars`. No `Number(`, `parseInt`, `parseFloat`, or `Math.` appears.

#### `shares.ts` (Requirement 3)

```ts
export type SharesResult =
  | { readonly ok: true; readonly shares: number; readonly source: "formula" | "override";
      readonly riskShares: number | null; readonly affordableShares: number | null }
  | { readonly ok: false; readonly errors: readonly RuleError[] };   // value-too-large
export interface ZeroSharesView {
  readonly causes: readonly ("risk" | "afford")[];
  readonly riskAmount: number;      // account x riskPercent / 100, display only
  readonly lossPerShare: number;    // buyPrice - stop, display only
}
export function computeShares(trade: CheckedTrade): SharesResult;
export function zeroSharesView(trade: CheckedTrade): ZeroSharesView;
```

Formula mode:

- `riskShares = floorDivide(account × riskPercent, 100 × (buyPrice − stop))` on exact decimals.
- `affordableShares = floorDivide(account, buyPrice)`.
- `shares` is the smaller of the two (BigInt comparison).
- If any of the three BigInt results is above `MAX_EXACT_WHOLE`, the result is `value-too-large` with path `$.account`. When only `riskShares` is huge, `shares` is the smaller `affordableShares`; the check applies to the chosen `shares`, and `riskShares` or `affordableShares` that do not fit are reported as `null` in the result.
- A shares override above `MAX_EXACT_WHOLE` gives `value-too-large` with path `$.sharesOverride`.

`zeroSharesView` lists `"risk"` when `riskShares` is 0 and `"afford"` when `affordableShares` is 0. Both can apply at once.

#### `position.ts` (Requirement 4)

```ts
export interface CostSide {
  readonly lines: readonly ChargeLine[];
  readonly buySideTotal: number; readonly sellSideTotal: number; readonly roundTripTotal: number;
}
export interface PositionResult {
  readonly shares: number; readonly sharesSource: "formula" | "override";
  readonly positionValue: number;               // shares x buyPrice
  readonly priceRisk: number;                   // 1R = shares x (buyPrice - stop)
  readonly grossTargetProfit: number;           // shares x (target - buyPrice)
  readonly atTarget: CostSide; readonly atStop: CostSide;
  readonly netTargetProfit: number;             // gross - atTarget.roundTripTotal
  readonly netStopLoss: number;                 // priceRisk + atStop.roundTripTotal
  readonly rMultiple: number;                   // netTargetProfit / priceRisk
  // Derived from the two calculateCosts results above. No third call, no rate read.
  readonly sellRate: number;                    // (atTarget.sellSideTotal - atStop.sellSideTotal) / (shares x (target - stop)), a fraction of 1
  readonly sellFlat: number;                    // atStop.sellSideTotal - sellRate x shares x stop
}
export function computePosition(trade: CheckedTrade, shares: number, source: "formula" | "override"):
  { ok: true; position: PositionResult } | { ok: false; errors: readonly RuleError[] };
```

It calls `calculateCosts(profile, settings, shares, buyPrice, target)` and `calculateCosts(profile, settings, shares, buyPrice, stop)` once each, imported from `./costs`. It contains no cost formula and reads no rate.

`sellRate` and `sellFlat` are the straight line through the two sell-side totals, with the sell value `shares × price` as the variable. They are worked from the two results above (`target > buyPrice > stop`, so the divisor is above zero). Checked against `india.ts`: the India sell side is `value × (STT + exchange + SEBI + GST on exchange and SEBI) ÷ 100` plus a flat part (brokerage with its GST, plus the DP charge), so the line is exact for both India Profiles. In the Fixture, `sellRate` = (114.11466 − 98.55357) ÷ 15,000 = 0.001037406 and `sellFlat` = 98.55357 − 0.001037406 × 95,000 = 0. The US sell side is the commission plus the SEC fee (rounded up to the cent, with a minimum) plus the FINRA fee (per share, with a minimum and a maximum), so the line is only close for the US Profile. The learning step of "Learning problem content" tests the closeness instead of assuming it.

#### `break-even.ts` (Requirement 5)

```ts
export type BreakEvenResult =
  | { readonly status: "found"; readonly price: number; readonly cents: bigint }
  | { readonly status: "not-found" }
  | { readonly status: "error"; readonly errors: readonly RuleError[] };
export type BreakEvenWinRate =
  | { readonly status: "ok"; readonly value: number }          // fraction of 1
  | { readonly status: "unreachable" };

export interface BreakEvenArgs { profile: Profile; settings: Settings; shares: number; buyPrice: number }
export function profitAfterCosts(args: BreakEvenArgs, sellPrice: number):
  { ok: true; value: number } | { ok: false; errors: readonly RuleError[] };
export function findBreakEven(args: BreakEvenArgs): BreakEvenResult;
export function breakEvenWinRate(netTargetProfit: number, netStopLoss: number): BreakEvenWinRate;
/** The learner's hand formula, rounded up to the grid. null when the value is not finite or not above zero. */
export function handBreakEven(args: BreakEvenArgs, position: PositionResult): number | null;
```

`handBreakEven` is `(shares × buyPrice + atTarget.buySideTotal + sellFlat) ÷ (shares × (1 − sellRate))`, rounded up with `ceilCents(toDecimal(x), 0n)` and `centsToDollars`. It uses the numbers already in `position`, makes no `calculateCosts` call, and reads no rate. Derivation: set `shares × P − (sellRate × shares × P + sellFlat) − buySideTotal = shares × buyPrice` and solve for `P`. In the Fixture it gives (100,000 + 118.7406 + 0) ÷ (100 × (1 − 0.001037406)) = 1002.227122, and 1002.23 on the grid.

`profitAfterCosts` is `shares × (sellPrice − buyPrice) − roundTripTotal(calculateCosts(...))`. `findBreakEven` works in integer cents:

1. `first = floorCents(toDecimal(buyPrice)) + 1n` is the least grid price above the buy price, for any number of decimals.
2. `limit = ceilCents(multiplyDecimal(toDecimal(buyPrice), toDecimal(2)), 0n)` is the least grid price at or above twice the buy price.
3. Test `first`. If it passes, return it. If it fails and `first` is at or above `limit`, return `not-found`.
4. Otherwise set `lo = first` (the last price known to fail) and `distance = 1n`. Repeat: `hi = min(first + distance, limit)`. Test `hi`. If it fails and `hi` equals `limit`, return `not-found`. If it fails, set `lo = hi` and double `distance`. If it passes, bisect between `lo` (last fail) and `hi` (first pass) until `hi − lo` is 1, and return `hi`.
5. Each tested price is `centsToDollars(cents)`. A failed `calculateCosts` returns `status: "error"`.

The search relies on profit rising with price. Requirement 5.9 tests this on the small-position grid and compares the result to a linear scan.

`breakEvenWinRate` returns `unreachable` when `netTargetProfit <= 0`, otherwise `netStopLoss / (netTargetProfit + netStopLoss)`.

#### `warnings.ts` (Requirement 7)

```ts
export interface WarningResult {
  readonly id: WarningId; readonly fired: boolean;
  readonly observed: number;                 // percent, or R for reward-multiple
  readonly threshold: number;
}
export function evaluateWarnings(trade: CheckedTrade, position: PositionResult): readonly WarningResult[];
```

| Warning | Fires when | Comparison |
|---|---|---|
| `risk-of-account` | `priceRisk ÷ account × 100 > threshold` | Exact: `shares × (buyPrice − stop) × 100 > threshold × account` with `compareDecimal` |
| `cost-of-target-profit` | `costAtTarget ÷ grossTargetProfit × 100 > threshold` | Doubles, no rounding, the returned `observed` is the compared double |
| `reward-multiple` | `rMultiple < threshold` | Doubles, same rule |
| `size-of-account` | `shares × buyPrice ÷ account × 100 > threshold` | Exact: `shares × buyPrice × 100 > threshold × account` |
| `cost-of-risk` | `costAtStop ÷ priceRisk × 100 > threshold` | Doubles |

Equal to the threshold does not fire. For the two exact warnings, `observed` is a double for display only, and `fired` comes from the exact comparison.

#### `edge.ts` (Requirement 8)

```ts
export type EdgeState =
  | { readonly status: "empty" }
  | { readonly status: "ok"; readonly winRate: number; readonly edgeValue: number }; // winRate: fraction of 1
export function computeEdge(winRatePercent: number | null, netTargetProfit: number, netStopLoss: number): EdgeState;
```

`edgeValue = w × netTargetProfit − (1 − w) × netStopLoss` with `w = percent ÷ 100`. A bad win rate is a Rule_Error from `checkTrade`, not an `EdgeState`.

#### `analyse.ts` (the one entry point for the UI)

```ts
export type Analysis =
  | { readonly kind: "invalid"; readonly errors: readonly RuleError[] }
  | { readonly kind: "zero-shares"; readonly trade: CheckedTrade; readonly view: ZeroSharesView }
  | { readonly kind: "ready"; readonly trade: CheckedTrade; readonly position: PositionResult;
      readonly breakEven: BreakEvenResult; readonly breakEvenWinRate: BreakEvenWinRate;
      readonly warnings: readonly WarningResult[]; readonly edge: EdgeState;
      readonly winRateError: RuleError | null };
export function analyseTrade(raw: RawTradeInput): Analysis;
```

Rules:

- If `checkTrade` returns errors and every one has the path `$.winRate`, `analyseTrade` re-checks with `winRate: null`, continues as normal, and sets `winRateError` (Requirement 2.11). Any other error gives `kind: "invalid"`.
- `computeShares` or `computePosition` or `findBreakEven` errors give `kind: "invalid"`.
- Shares zero gives `kind: "zero-shares"`. No cost output is computed.
- `analyseTrade` is a pure function of `raw`.

#### Learning problem: `apps/trade-checker/src/learn/`

`templates.ts`

```ts
export function fillTemplate(template: string, values: Readonly<Record<string, string>>): string;
export function placeholders(template: string): readonly string[];   // sorted unique names
```

`fillTemplate` replaces each `{name}` that has a value and leaves any other `{name}` in place. The leftover is how tests find a missing value.

`keys.ts`

```ts
export type StepId = "shares" | "price-risk" | "net-target-profit" | "break-even";
export const STEP_IDS: readonly StepId[];
export const GIVEN_IDS: readonly ("account" | "buy-price" | "stop" | "target" | "shares")[];
export const LEARN_START_KEY = "trade.learn.start";
export const LEARN_LEAVE_KEY = "trade.learn.leave";
export const LEARN_HIDDEN_KEY = "trade.learn.hidden";
export const LEARN_UNAVAILABLE_KEY = "trade.learn.unavailable";
export function promptKey(step: StepId): string;                     // trade.learn.<step>.prompt
export function hintKey(step: StepId, level: 1 | 2): string;         // trade.learn.<step>.hint1 | hint2
export function miscNameKey(step: StepId, id: string): string;       // trade.learn.<step>.misc.<id>.name
export function givenKey(id: string): string;                        // trade.learn.given.<id>
export function templateKey(step: StepId, part: string): string;     // trade.learn.template.<step>.<part>
export function runKey(step: StepId, part: string): string;          // trade.run.<step>.<part>
export const LEARN_STATIC_KEYS: readonly string[];                   // everything except the run keys
```

`part` is `hint3`, `solution`, or `misc.<id>.reason`.

`plan.ts`

```ts
export interface PlannedStep {
  readonly id: StepId; readonly answer: number; readonly unit: string | null;
  readonly decimals: number; readonly answerText: string;     // displayNumber(answer, decimals)
}
export interface LearnPlan {
  readonly lesson: LessonConfig;               // one problem, budget DEMO_BUDGET
  readonly runEntries: Catalogues;             // filled Run_Time_Entries, en and bn
  readonly steps: readonly PlannedStep[];
  readonly decimalsFor: (id: string) => number;
}
export function buildLearnPlan(analysis: Extract<Analysis, { kind: "ready" }>, templates: Catalogues): LearnPlan;
```

`minimal.ts`

```ts
export const MINIMAL_KEYS: readonly string[];
export function buildMinimalLesson(): LessonConfig;
```

`minimal.ts` holds the Minimal_Lesson and its keys on their own, with no import from `plan.ts`, `templates.ts`, or `hiding.ts`. The Lesson_Engine always needs a lesson (Requirement 10.9), so this file stays when the learning-problem modules are not built.

`templates` is the merged static catalogue pair, so the logic reads Learn_Templates without importing JSON. `buildLearnPlan` does not call the engine and does not merge; the UI does both (see "Session").

`hiding.ts`

```ts
export function hiddenTexts(steps: readonly PlannedStep[], state: Pick<State, "phase" | "stepStatus">): ReadonlySet<string>;
```

Phase `completed` returns the empty set. Phase `practise` returns the `answerText` of each step whose `stepStatus` entry is `"unresolved"`. Any phase before `practise` (where `stepStatus` is empty) returns the `answerText` of every step.

`currency.ts`

```ts
export const CURRENCY_SYMBOL: Readonly<Record<Profile, string>>;   // "₹", "₹", "$"
export const CURRENCY_KEY: Readonly<Record<Profile, string>>;      // trade.currency.inr | trade.currency.usd
export const ASSUMPTION_APPLIES: (profile: Profile) => readonly string[]; // keys for assumptionKeys
```

A test checks that the catalogue text of each currency key equals the symbol in both languages (Requirement 6.7).

`trade-keys.ts` (new, not `keys.ts`)

```ts
export const TRADE_UI_KEYS: readonly string[];
```

It joins the static key families listed under "Data Models" and imports `LEARN_STATIC_KEYS`. `keys.ts` is unchanged.

### Learning problem content

Budget: `DEMO_BUDGET` from `skeleton` (the source holds no literal budget). Problem id `trade-position`, problem type `trade-costs`. Lesson id `trade-learn`. Phase content keys: `trade.learn.predict`, `trade.learn.observe`, `trade.learn.explain`.

`assumptionKeys` is `[SCOPE_NOTE_KEY, ...ASSUMPTION_APPLIES(profile)]`. A rate item applies when its id starts with the Profile id. The rule items apply as follows: `us-sec-fee-rounding` and `us-finra-fee-rounding` for `us-stock-etf`, and `india-etf-dp-no-discount` for `india-etf-delivery`.

Givens (unit is the currency symbol except Shares): `account`, `buy-price`, `stop`, `target`, and `shares` when the override is set. `decimalsFor` returns 0 for `shares` and 2 for everything else.

| Step | Answer | Unit | Tolerance | Misconception checks (id: wrong answer) |
|---|---|---|---|---|
| `shares` (formula mode only) | `shares` | none | absolute 0 | `forgot-afford-limit`: `riskShares`. `forgot-risk-limit`: `affordableShares`. |
| `price-risk` | `priceRisk` | currency | absolute 0.005 | `one-share-only`: `buyPrice − stop`. `costs-in-1r`: `priceRisk + atStop.roundTripTotal`. |
| `net-target-profit` | `netTargetProfit` | currency | absolute 0.005 | `forgot-costs`: `grossTargetProfit`. `forgot-sell-side`: `grossTargetProfit − atTarget.buySideTotal`. |
| `break-even` | `breakEven.price` | currency | absolute 0.005 | `forgot-sell-side`: `buyPrice + atTarget.buySideTotal ÷ shares`. `costed-on-buy-price`: `buyPrice + roundTripTotal(calculateCosts(profile, settings, shares, buyPrice, buyPrice)) ÷ shares`. |

The `break-even` step is kept only when `handBreakEven` is within the step tolerance (0.005) of `breakEven.price`. If it is not, the step is left out, as for `not-found`, because hint 3 and the solution would set up a calculation that does not reach the shown answer. This is the case for the US Profile whenever the SEC cent rounding moves the sell side off the straight line by more than the tolerance.

The `costed-on-buy-price` check against the Fixture (checked by hand against `india.ts`, with brokerage 0 and DP charge 0): buy side 118.7406, sell side at 1,000 is 103.7406, round trip 222.4812, wrong answer 1,000 + 222.4812 ÷ 100 = 1002.224812. The correct answer is the grid price 1002.23, so the gap is 0.005188. That is above the tolerance 0.005 by 0.000188, so the check is kept in the Fixture. The figure 0.0023 is the gap to the unrounded break-even (1002.227122 − 1002.224812 = 0.00231), not the gap to the correct answer. The gap to the correct answer is `(P − buyPrice) × sellRate` plus the round-up to the grid (0 to 0.01), so the check is dropped only when that sum is at most 0.005, for example when costs are zero or when the break-even lies very near the buy price. It is therefore not "usually dropped"; it is often kept; how often depends on the grid round-up and is not measured. The grid test does not verify how often the check is kept. The overlap rule (Requirement 13.8) drops it when it is within tolerance.

Rules for the checks:

- Each wrong answer is computed from the same values as the outputs, using `calculateCosts` for costs.
- A check is dropped when its wrong answer is within tolerance of the correct answer (Requirement 13.8), when it is within tolerance of an earlier kept check in the same step, or when `wholeToNumber` cannot hold it.
- `0.005` is half a cent. A learner who types the two-decimal value of an unrounded wrong answer stays within tolerance of it.
- When the break-even search returns `not-found`, or `handBreakEven` is `null` or outside the tolerance of `breakEven.price`, the `break-even` step is left out. When the search returns `error`, `analyseTrade` already returned `invalid`.

Texts per step:

| Text | Kind | Key |
|---|---|---|
| Prompt, hint 1, hint 2, misconception name | Static, no numbers | `trade.learn.<step>.prompt`, `.hint1`, `.hint2`, `.misc.<id>.name` |
| Hint 3, solution, misconception reason | Learn_Template filled at run time | template `trade.learn.template.<step>.<part>`, run key `trade.run.<step>.<part>` |

Placeholder contract for the Content_Pack. Each template may use only the names listed for it. All values are `displayNumber` strings (money 2 decimals, shares 0 decimals).

| Template | Allowed placeholders |
|---|---|
| `shares.hint3` | `account`, `risk-percent`, `loss-per-share`, `buy` |
| `shares.solution` | `risk-shares`, `afford-shares`, `shares` |
| `shares.misc.forgot-afford-limit.reason`, `shares.misc.forgot-risk-limit.reason` | `risk-shares`, `afford-shares` |
| `price-risk.hint3` | `shares`, `buy`, `stop` |
| `price-risk.solution` | `shares`, `buy`, `stop`, `price-risk` |
| `price-risk.misc.one-share-only.reason` | `loss-per-share`, `shares` |
| `price-risk.misc.costs-in-1r.reason` | `cost-at-stop` |
| `net-target-profit.hint3` | `shares`, `buy`, `target`, `cost-at-target` |
| `net-target-profit.solution` | `gross`, `cost-at-target`, `net` |
| `net-target-profit.misc.forgot-costs.reason` | `cost-at-target` |
| `net-target-profit.misc.forgot-sell-side.reason` | `sell-side-cost` |
| `break-even.hint3` | `shares`, `buy`, `buy-side-cost`, `sell-rate`, `sell-flat-cost`. Changed in group 22: the template now uses `rate-part` and `buy-part` (filled from the `trade.learn.part.break-even.*` keys, left out when the amount shows as zero) in place of the fixed rate and buy-side text. |
| `break-even.solution` | `break-even`, `buy`, `shares`, `buy-side-cost`, `sell-rate`, `sell-flat-cost`. Changed in group 22: the template now uses `sale-part` and `buy-part` (from the `trade.learn.part.break-even.*` keys) in place of the fixed sale-value and buy-side text. |
| `break-even.misc.forgot-sell-side.reason` | `sell-side-cost` |
| `break-even.misc.costed-on-buy-price.reason` | `buy-price-cost` |

`sell-rate` is `displayNumber(sellRate × 100, 6)`, a percent (Fixture: sellRate × 100 = 0.1037406, shown as "0.103741"). `sell-flat-cost` is `displayNumber(sellFlat, 2)` (Fixture: "0.00"). The 6-decimal percent is still a rounded form of `sellRate`, so a learner who uses it by hand gets a value close to, not equal to, the shown answer. Settled decision D32 covers this.

The English and Bengali version of a template must hold the same set of names. Hint 3 never uses `price-risk`, `net`, `break-even` (the answers) or any value equal to them in a worked example the Content_Pack writes; the test in Requirement 13.9 enforces this.

### Minimal_Lesson

`buildMinimalLesson()` returns a valid lesson with one problem `minimal`, one step `minimal-step` (answer 1, unit none, absolute tolerance 0, no misconceptions, no givens), `budget: DEMO_BUDGET`, and `assumptionKeys: [SCOPE_NOTE_KEY]`. Its keys are `trade.minimal.predict`, `.observe`, `.explain`, `.prompt`, `.hint1`, `.hint2`, `.hint3`, `.solution`. They are static, in `TRADE_UI_KEYS`, and need Content_Pack text. The learner never reaches it, because Start is disabled while it is the active lesson. It exists so `LanguageToggle` always has an engine.

### Trade_UI: `apps/trade-checker/ui`

| File | Role |
|---|---|
| `main.tsx` | Imports `skeleton/ui.css`, `skeleton/theme.css`, `./trade-checker.css`, and renders `TradeApp` in `StrictMode`. Same shape as `apps/physics/src/main.tsx`. |
| `browser.ts` | `applyDocumentTitle(title)` and `getRootElement()`. The URL hash is not read (Requirement 1.10). |
| `trade-app.tsx` | `TradeApp({ applyTitle })`. Holds the form state and the learn session. Builds `analysis`, `plan`, and the formatter. Lays out the sections in visual (DOM) order. |
| `catalogues.ts` | Imports `../i18n/en.json` and `../i18n/bn.json` and `sharedCatalogues`. Exports `STATIC_CATALOGUES = merge([shared, trade])` (throws at load on a collision) and `mergeWithRun(runEntries)` returning `{ ok, catalogues }`. |
| `form-state.ts` | `FormState` (text per field plus `touched`), `initialForm()` from `STARTING_EXAMPLE` and the defaults (texts made with `String(value)`), a reducer with `edit(field, text)`, `move-slider`, and `reset`. |
| `read-field.ts` | `toRaw(form): RawTradeInput`. Uses `parseAnswer`. An empty required field gives `NaN`, an empty optional field (`sharesOverride`, `winRate`) gives `null`, a text that does not parse gives `NaN`. |
| `display.ts` | `createFormatter(hidden: ReadonlySet<string>, hiddenLabel: string)` returning `fmt(value, decimals): string`. See "Masking". |
| `fields.tsx` | `NumberField`, `SelectField`: visible label, `aria-invalid`, `aria-describedby` to the error text, id from `useId`. |
| `position-inputs.tsx` | Market select and the four position inputs, shares override, risk percentage. |
| `settings-panel.tsx` | The three Cost_Settings and the five thresholds. |
| `sliders.tsx` | Stop and target sliders. |
| `outputs-panel.tsx` | Shares (with source), 1R, gross and net target profit, net stop loss, R-multiple, the two cost statements, rounding statements. |
| `charges-table.tsx` | Charge lines for one exit, side totals, round-trip total (`chargeKey`, `TOTAL_KEYS`). |
| `break-even-panel.tsx` | Break-even price, tick note, break-even win rate, not-found and unreachable messages. |
| `warnings-panel.tsx` | One Tombstone per fired warning. |
| `edge-panel.tsx` | Win-rate input, the edge value or the prompt, the assumption statements. |
| `notes-panel.tsx` | Scope note, 1R definition, rounding statements, India no-rounding note. |
| `assumptions-list.tsx` | Assumptions_List from `ASSUMPTIONS` and `RATE_ENTRIES`. |
| `learn-panel.tsx` | Start and Leave buttons, the shared phase screens and `PractisePanel`, the unavailable message. |
| `session.ts` | `createSession(plan \| null, templates, language)`. See "Session". |
| `trade-checker.css` | Plain CSS, `--hh-*` custom properties, Tombstone shape cue, `@media (prefers-reduced-motion: reduce)`. |
| `tsconfig.json` | Extends `../tsconfig.json`, `jsx: react-jsx`, `lib: ["ES2022","DOM"]`, includes `./**/*.ts` and `./**/*.tsx`. |

App-level files outside `ui`: `index.html`, `vite.config.ts` (with the `skeleton/theme.css` alias, as in physics), `i18n/en.json`, `i18n/bn.json`.

#### Session

```ts
export interface Session {
  readonly key: string;                       // learnKey of the trade, or "none"
  readonly engine: LessonEngine;
  readonly lesson: LessonConfig;
  readonly plan: LearnPlan | null;            // null when the Minimal_Lesson is active
  readonly catalogues: Catalogues;            // merged static + run entries
}
export function learnKey(trade: CheckedTrade | null, sharesOverride: number | null): string;
export function createSession(analysis: Analysis, language: Language): Session;
```

`learnKey` is the JSON text of the fields that change the learning problem: Profile, account, buy price, stop, target, Cost_Settings, risk percentage, and shares override. `createSession`:

1. If `analysis.kind` is not `ready`, build the Minimal_Lesson with `STATIC_CATALOGUES`.
2. Otherwise `buildLearnPlan`, merge with `mergeWithRun`, and call `createLessonEngine(plan.lesson, catalogues, language)`.
3. If `buildLearnPlan` throws (`missing-template`, `name-outside-contract`, or `no-value` from `buildRunEntries`), or the merge or the engine creation fails (a state the grid tests are meant to rule out), fall back to the Minimal_Lesson and set `plan: null`. The Start button is then disabled and shows `trade.learn.unavailable`.

`TradeApp` keeps the session in `useState`. While not `started`, when `learnKey` of the current analysis differs from `session.key`, it replaces the session during render (the supported "adjust state while rendering" pattern) and sets the mode to `idle`. The language passed in is the old engine's `getState().language`, so a rebuild keeps the language. No React `key` depends on the engine, so `LanguageToggle` keeps its DOM node and the keyboard focus stays on it (Requirement 16.6).

#### Masking (Requirement 13.19)

`TradeApp` computes `hidden = started ? hiddenTexts(plan.steps, engineState) : new Set()` and `fmt = createFormatter(hidden, t("trade.learn.hidden"))`. Every number in `outputs-panel`, `charges-table`, `break-even-panel`, `warnings-panel`, and `edge-panel` is produced by `fmt(value, decimals)`. `fmt` computes `displayNumber(value, decimals)` and returns the hidden label when the text is in `hidden`. In a Tombstone, `{observed}` goes through `fmt` and `{threshold}` goes through `displayNumber`.

#### Layout order (DOM order equals visual order)

1. Title (`h1`), language toggle.
2. Example label (while `!touched`).
3. One `<fieldset disabled={started}>` holding, in this order: the reset button, the market select, the position inputs, the shares override, the risk percentage, the Cost_Settings, the five thresholds, and the two sliders with their paired text inputs.
4. Rule errors next to their inputs. Zero-shares message.
5. Outputs panel, charge tables, break-even panel.
6. Tombstones.
7. Edge panel, holding the win-rate input (the only place it appears), the edge value or prompt, and the assumption statements.
8. Learn panel: Start or Leave, then `PredictScreen`, `ObserveScreen`, `ExplainScreen`, `PractisePanel`, `CompletedScreen`.
9. Notes: scope, 1R, rounding, India no-rounding note, then the assumptions list.

Which controls are disabled while `started`:

| Control | Where it sits | How it is disabled |
|---|---|---|
| Reset button, market, position inputs, shares override, risk percentage, Cost_Settings, thresholds, sliders and their paired inputs | Inside the fieldset (item 3) | The fieldset `disabled` attribute |
| Win-rate input | Edge panel (item 7), outside the fieldset | Explicit `disabled={started}` on the input |
| Language toggle | Item 1, outside the fieldset | Never disabled |
| Start button | Learn panel (item 8) | Disabled when no plan exists (Minimal_Lesson active); not shown while `started` |
| Leave button | Learn panel (item 8) | Shown only while `started` |

The win-rate input moves out of the fieldset of the earlier layout so that it appears once, beside the edge value it controls. DOM order is the visual order: the stylesheet does not reorder elements (no `order`, no `flex-direction: *-reverse`, no grid placement that changes reading order). The learn panel sits after the Tombstones and the edge panel and before the notes, so the learner reaches the practice screens without passing the long assumptions list.

#### Sliders

Integer slider values are whole cents. Let `d = toDecimal(buyPrice)`. The buy price is on the grid when `ceilCents(d, 0n)` equals `floorCents(d)`. The stop slider runs from 1 to `floorCents(d)` when the buy price is not on the grid (that grid price is below the buy price), and to `floorCents(d) − 1n` when it is on the grid (the grid price just below the buy price). The target slider runs from `floorCents(d) + 1n` (the least grid price above the buy price) to the search limit of Requirement 5.3. `step` is 1. A slider reads its position with `floorCents(toDecimal(text))` and writes `displayNumber(gridCentsToPrice(cents), 2)` into the text box, so the slider and the box show the same value and the typed path and slider path give the same outputs. Slider bounds go through `wholeToNumber`; when that throws or the buy price is invalid, both sliders are disabled with the key `trade.slider.disabled-reason`. A slider whose range is empty (the stop maximum below 1) is disabled with the same key. No literal 0.01 is written; the grid unit is the integer cent.

## Data Models

### Catalogue key families

Every key starts with `trade.`. `COST_KEYS` (27) is unchanged. `TRADE_UI_KEYS` holds the rest. Kiro writes only texts that the Content_Pack supplies; a key with no Content_Pack text is listed as missing (Requirement 10.8).

| Family | Pattern | Count driver |
|---|---|---|
| App | `trade.app.title`, section headings, field labels (`trade.field.<name>`), button labels | UI |
| Market | `trade.market.<profile>` | 3 |
| Currency | `trade.currency.inr`, `trade.currency.usd` | 2 |
| Rule errors | `trade.rule.<code>` | 16 |
| Shares | `trade.shares.source-formula`, `trade.shares.source-override`, `trade.shares-zero.risk`, `trade.shares-zero.afford` | 4 |
| Outputs | `trade.output.<name>`, `trade.rounding.<kind>` (down, up, display-only), `trade.note.one-r`, `trade.note.two-exits`, `trade.note.india-rounding` | UI |
| Break-even | `trade.break-even.price`, `.grid-note`, `.tick-note`, `.not-found`, `trade.break-even-win-rate.label`, `.unreachable`, `.assumption` | 7 |
| Warnings | `trade.warning.<id>` (templates with `{observed}`, `{threshold}`), `trade.threshold.<id>` labels, `trade.warning.which-exit` | 5 + 5 + 1 |
| Edge | `trade.edge.win-rate`, `.prompt`, `.value`, `.assumption-identical`, `.assumption-typed` | 5 |
| Assumptions | `trade.rate-status.<status>`, `trade.assumption-kind.<kind>`, `trade.assumption.no-source`, `trade.unit.<unit>` | 3 + 2 + 1 + 8 |
| Example | `trade.example.label`, `trade.example.reset` | 2 |
| Sliders | `trade.slider.stop`, `trade.slider.target`, `trade.slider.disabled-reason` | 3 |
| Learn static | start, leave, hidden, unavailable, predict, observe, explain, `trade.learn.given.<id>` (5), per step prompt, hint 1, hint 2, misconception names | see plan |
| Learn templates | `trade.learn.template.<step>.<part>` | 4 hint 3, 4 solution, 8 reasons |
| Minimal | `trade.minimal.*` | 8 |

The Run_Time_Entries (`trade.run.<step>.<part>`) are not in the static files and not in `TRADE_UI_KEYS`. They are built per position by `buildLearnPlan`: English from the English template, Bengali from the Bengali template as `{ text, review: "needs-review" }`.

### Catalogue entry shape

Bengali entries use `{ "text": "...", "review": "needs-review" }`, as `apps/physics/i18n/bn.json` does. English entries are plain strings.

### Form state

```ts
export interface FormState {
  readonly profile: string; readonly account: string; readonly buyPrice: string;
  readonly stop: string; readonly target: string;
  readonly sharesOverride: string; readonly riskPercent: string;
  readonly thresholds: Readonly<Record<WarningId, string>>;
  readonly settings: Readonly<Record<keyof Settings, string>>;
  readonly winRate: string;
  readonly touched: boolean;                 // false until any input edit, slider move, or market change
}
```

A language change does not touch `FormState`. The reset action returns `initialForm()` with `touched: false`.

### Rule error to input map

`$.profile` and `$.market` map to the market select; `$.account`, `$.buyPrice`, `$.stop`, `$.target`, `$.sharesOverride`, `$.riskPercent`, `$.winRate` map to the input of the same name; `$.settings.<field>` maps to the setting input; `$.thresholds.<id>` maps to the threshold input. `value-not-finite` and `value-too-large` map to the field named by their path.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Prework reflection: the position identities (1R, gross, net, R) were folded into one property. The break-even properties stay separate because one checks the least-price definition and the other compares two algorithms. The six properties named in Requirement 12.6 map to the properties below as follows: its Property 1 is Property 3 here, its Property 2 is Property 4, its Property 3 is Property 4, its Property 4 is Property 6, its Property 5 is Property 8, and its Property 6 is Property 2. Learning properties were combined where one grid and one built plan serve several criteria.

### Property 1: Checking is deterministic, pure, and ordered

For any raw input (valid or with any number of bad fields), `checkTrade` returns equal results on two calls, leaves the input object unchanged, never throws, and returns errors in the order market, account, buy price, stop, target, ordering rules, Cost_Settings, risk percentage, thresholds, shares override, win rate.

**Validates: Requirements 2.4, 2.9**

### Property 2: A bad field gives its matching Rule_Error

For any valid input with one field replaced by a value from the bad-value grid for that field, `checkTrade` returns `ok: false` and the list holds the code and path for that field (`account-invalid`, `buy-price-invalid`, `stop-invalid`, `target-invalid`, `market-unknown`, `stop-not-below-buy`, `target-not-above-buy`, `setting-invalid`, `risk-percent-invalid`, `threshold-invalid`, `shares-override-invalid`, `shares-override-exceeds-account`, `win-rate-invalid`).

**Validates: Requirements 2.5, 2.6, 2.7, 2.8, 3.2, 3.8, 3.9, 7.2, 8.2**

### Property 3: Shares respects both limits and is maximal

For any valid input with an empty shares override, `Shares × buyPrice` is at most the account, `Shares × (buyPrice − stop)` is at most `account × riskPercent ÷ 100`, and `Shares + 1` would break one of the two limits. The floors agree with a reference written in BigInt on the same decimals. For any valid input with a shares override, `Shares` equals the override.

**Validates: Requirements 3.3, 3.4, 3.7**

### Property 4: Position outputs are finite and satisfy their identities

For any valid input with `Shares` above zero, `priceRisk`, both round-trip costs, and `netStopLoss` are finite and zero or above, `priceRisk` equals `Shares × (buyPrice − stop)`, `netTargetProfit` equals `grossTargetProfit − atTarget.roundTripTotal`, `netStopLoss` equals `priceRisk + atStop.roundTripTotal`, and `rMultiple × priceRisk` equals `netTargetProfit` within `1e-9 × (|netTargetProfit| + priceRisk)`. For the two India Profiles, `sellRate × shares × price + sellFlat` equals the sell-side total of `calculateCosts` at both `stop` and `target` within `1e-9 × the total`.

**Validates: Requirements 4.1, 4.5, 4.6, 4.7, 4.10**

### Property 5: Exits are independent

For any valid input and any second target that is still above the buy price, changing only the target leaves `Shares` (with an override set), `priceRisk`, `atStop`, and `netStopLoss` unchanged. For any valid input with a shares override and any second stop below the buy price, changing only the stop leaves `grossTargetProfit` and `atTarget` unchanged.

**Validates: Requirements 4.9**

### Property 6: The break-even price is the least passing grid price

For any valid Profile, Cost_Settings, Shares, and buy price where the search returns `found`, `profitAfterCosts` at the price is zero or above, and `profitAfterCosts` one grid step below is below zero. Where it returns `not-found`, `profitAfterCosts` at the search limit is below zero.

**Validates: Requirements 5.1, 5.3, 5.8**

### Property 7: The search equals a linear scan

For any Profile, buy price, and Shares on the small-position grid, `findBreakEven` and a linear scan of the grid give the same price or both give `not-found`, and `profitAfterCosts` at each next grid price (over the first 5,000 prices, or up to the limit) drops by at most `1e-9`.

**Validates: Requirements 5.2, 5.9**

### Property 8: The break-even win rate zeroes the edge

For any position where `netTargetProfit` is above zero, `|edge at the break-even win rate| ≤ 1e-9 × (netTargetProfit + netStopLoss)`, and the edge value rises as the win rate rises. Where `netTargetProfit` is zero or below, `breakEvenWinRate` returns `unreachable`.

**Validates: Requirements 5.5, 5.6, 8.4**

### Property 9: Warnings are strict and carry their numbers

For any valid position and any threshold set, each Warning fires only when its observed value is strictly over (or, for the reward multiple, strictly under) its threshold, never when equal. Each result holds its id, `fired`, `observed`, and `threshold`. For Warnings 1 and 4 with decimal inputs, `fired` agrees with a BigInt reference. For Warnings 2, 3, and 5, a threshold equal to the returned `observed` does not fire it, and a threshold just below or just above fires it or not accordingly.

**Validates: Requirements 7.3, 7.4, 7.5, 7.6, 7.7, 7.8, 7.9**

### Property 10: The learning plan is valid and its answers equal the outputs

For any valid position on the grid of positions (every Profile, with and without a shares override), `buildLearnPlan` gives a lesson that passes `validateLesson` against the merged catalogues, each step answer equals the matching output value, the shares step exists exactly when the override is empty, every kept misconception is outside the tolerance of the correct answer and of every earlier kept check, `assertMisconceptionsMatch` passes, and the problem budget equals `DEMO_BUDGET`. The break-even step exists exactly when the search returns `found` and `handBreakEven` is within 0.005 of the found price, and the grid of positions holds at least one position per Profile where the break-even step is kept (the test asserts this count per Profile).

**Validates: Requirements 13.2, 13.4, 13.5, 13.7, 13.8, 13.13, 13.16**

### Property 11: Run-time text is complete and hints never give the answer

For any position on the grid, every Run_Time_Entry has an English and a Bengali text, no `{` remains in any filled text, each Bengali entry is marked `needs-review`, the merge with the static catalogues has no `key-collision`, and no step's hint 1, hint 2, or hint 3 text contains that step's displayed answer as a whole number token. Hint 1 and hint 2 texts hold no digit. The grid of positions is chosen so that no placeholder value in a hint 3 equals that step's displayed answer. If the test finds such a position, the grid position is changed, not the rule.

**Validates: Requirements 13.9, 13.10, 13.11, 13.17**

### Property 12: Hiding covers exactly the unresolved answers

For any position on the grid and any engine state (any phase, any `stepStatus`), `hiddenTexts` returns the answer text of exactly the steps that are not resolved (all steps before `practise`, none at `completed`), and the formatter returns the hidden label for a number whose display text is in the set and the plain display text otherwise.

**Validates: Requirements 13.19**

## Error Handling

| Situation | Handling |
|---|---|
| Bad input field | `checkTrade` returns Rule_Errors. The UI shows `trade.rule.<code>` next to the input, sets `aria-invalid`, links with `aria-describedby`, and shows no output. |
| Only the win rate is bad | The position outputs and Warnings stay. Only the edge panel shows the error (Requirement 2.11). |
| Shares is zero | `kind: "zero-shares"`. The UI shows `trade.shares-zero.risk` and/or `trade.shares-zero.afford` and no cost output. The Minimal_Lesson is the active lesson. |
| `calculateCosts` fails (non-finite product) | Mapped to `value-not-finite` with the path of the exit. No output. |
| Share count above 9007199254740991 | `value-too-large`, path `$.account`. |
| No break-even price up to twice the buy price | `status: "not-found"`. The UI shows `trade.break-even.not-found`. The learning problem has no break-even step. |
| Hand formula misses the true break-even price by more than the step tolerance | The break-even step is left out of the learning problem. The break-even panel still shows the searched price. |
| Net target profit is zero or below | `breakEvenWinRate` is `unreachable`. The UI shows `trade.break-even-win-rate.unreachable`. |
| Misconception overlaps the correct answer or an earlier check, or cannot be held as a number | The check is left out of the config. |
| `buildLearnPlan` throws, the run-time merge collides, or the engine rejects a real plan | Fall back to the Minimal_Lesson. Start is disabled and shows `trade.learn.unavailable`. |
| Missing translation | `translate` throws `MissingTranslationError`. Tests check that no key is missing, so this is a build-time failure, not a user path. |
| Slider bounds cannot be held as numbers, or the buy price is invalid | Both sliders disabled with `trade.slider.disabled-reason`. |
| Content_Pack has no text for a key | Kiro lists the key as missing and does not write text (Requirement 10.8). The catalogue tests fail until it is supplied. |

## Testing Strategy

### Approach

Property-based testing applies to the Trade_Logic (pure functions over a wide input space). It does not apply to rendering, layout, or the file and scan checks, which use example tests, scans, and a hand check.

- **Property tests.** No library is added (Requirement 11.11). A helper `tests/trade-checker/helpers/rng.ts` holds a small seeded generator (`makeRng(seed)` with `next()`, `int(lo, hi)`, `pick(list)`), and positions come from a fixed grid plus seeded draws. Each property is one test, at most 2,000 cases, with `{ timeout: 120_000 }` and an assertion that at least one case ran. Each test carries the tag comment `Feature: trade-checker-app, Property N: <title>`.
- **Unit tests.** Hand-worked examples, with the working in a comment and every expected money amount written as a string through `displayNumber`: the Fixture (Requirement 12.1), the Starting_Example (Requirement 15.6), the share count with the affordable limit smaller, both zero causes, a US example with SEC and FINRA fees, and an India ETF example. Each Rule_Error code has a test. Each Warning has below, at, and above cases.
- **No-own-formula test.** `vi.mock("../../apps/trade-checker/src/costs")` wraps the real `calculateCosts` and records arguments and returns. The test shows that `atTarget` and `atStop` equal the recorded returns of the calls with the target and with the stop as the sell price.
- **Scans.** The Scan_Set passes on the new `src` files. New: `tests/trade-checker/ui-source-scan.test.ts` with helper `tests/helpers/trade-app-scan.ts` (rules of Requirement 11.2, one bad and one clean in-memory case each), and `tests/trade-checker/advice-phrases.test.ts` with helper `tests/helpers/advice-phrases.ts` (twelve phrases, three allowed labels). A new test also checks that the stylesheet has a `@media (prefers-reduced-motion: reduce)` block when it holds an animation, a transition, or `@keyframes`.
- **UI tests.** Files in `tests/trade-checker/` with the first line `// @vitest-environment jsdom`. They cover: five Tombstones on load, the example label lifecycle, reset, the language toggle with an invalid position, the engine not rebuilt while `started`, the engine rebuilt on Start, Leave, and a learning-input change, controls disabled while `started` (the reset button through the fieldset, the win-rate input through its own `disabled`) and enabled after the problem ends, the win-rate input appearing exactly once, the DOM order of the nine layout sections, the language toggle never disabled, the hidden label in place of an unresolved answer on one position per Profile, `aria-invalid` and `aria-describedby`, focus staying on the toggle after a language change, slider versus typed equivalence, and one full hint-ladder run.
- **Wiring tests.** Edit `tests/trade-checker/package-wiring.test.ts` and `source-scan.test.ts` as Requirement 11.7 lists. Every other existing test is unchanged.
- **Hand check.** The five checks at the end of `requirements.md`.

### Test helpers (new)

| File | Purpose |
|---|---|
| `tests/trade-checker/helpers/rng.ts` | Seeded generator. |
| `tests/trade-checker/helpers/trade-grid.ts` | `makeRaw(args)` with every field required, the valid grid of positions per Profile, the bad-value grids per field. Grid values avoid every rate value. |
| `tests/trade-checker/helpers/linear-break-even.ts` | Linear scan reference built on `profitAfterCosts`. |

How the rate-literal scan treats the hand-worked comments. `rate-literals.test.ts` runs each file through `strip` from `tests/helpers/scan.ts` before it looks for numbers. `strip` blanks `//` and `/* */` comments and replaces string and template bodies with markers, and the scan's own in-memory cases confirm that a rate value in a comment or in a string is not reported. So the working of Requirements 12.1 and 15.6 (0.1%, 0.00307%, 0.0001%, 18%, 0.015%, 15.34) is safe in `//` or `/* */` comments, and no scan change is needed. The rules for writing it: put every rate value in a comment only, never on a code line (no `const stt = 100000 * 0.1 / 100`); write each expected amount as a string through `displayNumber` (`"232.86"`, `"18.06"`); and read the 15.34 DP charge from `DEFAULT_SETTINGS.indiaDpCharge` instead of typing it. The Fixture sets `indiaBrokerage` and `indiaDpCharge` to 0, which the scan exempts. The scan reads every file under `tests/trade-checker/`, helpers included, so the same rules apply to the helper files, and the grid constants must still avoid every rate value (`grid-guard` covers the existing grids; the new `trade-grid.ts` gets the same guard).

The not-found cases of Requirement 5.9 read `indiaDpCharge` from `DEFAULT_SETTINGS`, because 15.34 is a rate value that the Rate_Literal_Scan rejects as a literal.

### Property to test map

| Property | Test file |
|---|---|
| 1, 2 | `tests/trade-checker/check-trade.test.ts` |
| 3 | `tests/trade-checker/shares.test.ts` |
| 4, 5 | `tests/trade-checker/position.test.ts` |
| 6, 7 | `tests/trade-checker/break-even.test.ts` |
| 8 | `tests/trade-checker/edge.test.ts` |
| 9 | `tests/trade-checker/warnings.test.ts` |
| 10 | `tests/trade-checker/learn-plan.test.ts` |
| 11 | `tests/trade-checker/learn-real-text.test.ts` |
| 12 | `tests/trade-checker/learn-hiding.test.ts` |

### Existing files that change (Requirement 11.7, 11.9)

`package.json` (root `typecheck`), `package-lock.json` (by `npm install`), `apps/trade-checker/package.json`, `apps/trade-checker/src/index.ts` (exports of the public Trade_Logic names, not the rounding helpers), `apps/trade-checker/src/rounding.ts`, `tests/trade-checker/package-wiring.test.ts`, `tests/trade-checker/source-scan.test.ts`. New app files: `index.html`, `vite.config.ts`, `i18n/en.json`, `i18n/bn.json`, and the `ui` folder.

### Open decisions

- **D33 (US break-even step).** Whether any US grid position keeps the break-even step (the SEC cent rounding may push `handBreakEven` outside 0.005) is not verified by hand. The grid test must assert at least one kept step per Profile (Property 10). If no US position keeps it, the grid or the tolerance for that step must change, or the US learning problem has three steps. The SEC cent rounding moves the sell side off the line by at most 0.01 in total, so the break-even moves by at most 0.01 ÷ (Shares × (1 − sellRate)), which is small unless Shares is very low.
- **D34 (grid-edge noise).** `handBreakEven` rounds a double up to the grid. A result that is mathematically on the grid but carries floating-point noise could round up one extra cent and be dropped by the 0.005 tolerance. The chance is small, and the design does not guard it. Settle it if the grid test finds a case.
- **D35 (first at or above limit).** Step 3 of the break-even search returns `not-found` when `first` fails and is at or above `limit`. No input is known to reach it. It is a guard added by this edit.

### Items to confirm in the first task

1. `import ... from "skeleton"` type-checks under `apps/trade-checker/tsconfig.json` (no DOM lib). `skeleton/src/i18n.ts` already imports JSON, so the config should allow it.
2. `npm install` records `react`, `react-dom`, and `vite` for `apps/trade-checker` and `npm test` stays green.
3. The Content_Pack covers every key family above. Missing keys are listed, not invented.
4. A `.tsx` test with the first line `// @vitest-environment jsdom` that imports from `apps/trade-checker/ui` is included by the Vitest config and type-checked by `tests/tsconfig.json`, as the physics UI tests are. Read `vitest.config.ts` and `tests/tsconfig.json` and report the result. From the files as read for this design, no change is needed. If a change turns out to be needed, list the file and the reason first (Requirement 11.9) and stop for approval, because Requirement 11.8 says these files do not change.
