# Design Document

## Overview

The cost maths of the Trade_Checker_App is one pure function, `calculateCosts(profile, settings, shares, buyPrice, sellPrice)`. It reads every rate from one data file (the Rate_File), reads three user Settings from its arguments, and returns a list of Charge_Lines plus three totals, or a list of typed errors. There is no screen, no React, no DOM, and no `skeleton` import in the source of this spec.

Four pieces make up the work:

| Piece | Holds |
| --- | --- |
| Rate_File | 31 Rate_Entries, each with a status, a source name, and source URLs. The only place a rate is written as a number. |
| Cost_Function | Input checks, the India lines, the US lines, the totals. No rounding except the two US rules. |
| Rounding_Module | The two US rounding rules, done with BigInt arithmetic on decimal digits. The only place any rounding happens. |
| Assumptions and keys | The Assumptions_List, the three rule assumption ids, and the i18n key names. No text. |

Scope is exactly Requirements 1 to 15. The design adds no screen, no share-count formula, no break-even price, no P&L, and no R-multiple.

### Decisions

| # | Decision | Reason |
| --- | --- | --- |
| a | The Rate_File is a TypeScript data module, `fees/rates.ts`, an `as const` array checked with `satisfies readonly RateEntry[]`. It is a static import. | Literal types give a `RateId` union. `rateOf` takes a `RateId`, `SETTING_GROUPS` is typed with `RateId`, and `rateId` returns a template literal type, so a wrong id or a market, side, and slug combination with no entry fails the type check. The physics app keeps its data in `.ts` files the same way. |
| b | `sourceUrl` is always `readonly string[] | null`. Every entry with a published source holds an array of one or two `https://` strings. Only the US commission default holds `null`. | One representation for every entry (R2.5). Code and tests never branch on string versus array. |
| c | A rate id is `<market>.<side>.<slug>`, for example `india-stock-delivery.sell.stt`. The market part is a Profile string and the side part is `buy` or `sell`. | Ids are unique without a counter. A Charge_Line's `rateIds` read as plain text. |
| d | Percent rates are stored as percent numbers (0.1 means 0.1%). The line amount is `value × percent ÷ 100`, evaluated in that order. The divisor is the named constant `PERCENT_DIVISOR`. | The stored number equals the number in the source document, so a reviewer compares them by eye. |
| e | `calculateCosts` takes five parameters typed `unknown`. | The function must reject any value at run time (R5), and tests then pass bad values without casts. |
| f | The result carries no text. A Charge_Line holds a `charge` id, and `keys.ts` maps that id to an i18n key. | R8.8. |
| g | A Charge_Line also carries `basisKind`, one of `value`, `shares`, `orders`, `charges`. | R8.2 asks for a `basis`. A bare number does not say what it is, and R8.5 asks every number to trace to its inputs. |
| h | The Rounding_Module reads the decimal text of each double (`String(x)`), not its binary value. The SEC fee uses the decimal product of `shares` and `sellPrice`, not the double product. | The caller wrote 20.6 and 50,000, not their binary neighbours. Section "Rounding_Module" explains the limit. |
| i | The finite check is `typeof x === "number" && x - x === 0`. | `NaN - NaN` and `Infinity - Infinity` are `NaN`. The banned-call scan flags `isFinite` and `Number(`, and this form needs neither. |
| j | The app source uses no `Math.*` call at all. Comparisons of BigInt values use `<` and `>`. | R7.7 bans rounding calls, and the simplest rule to scan is no `Math` use in this folder. |
| k | The Settings groups are lists of ids held in `src/settings.ts`. The group holds ids only. The default value is read from the Rate_File. | A7 of the requirements. |
| l | The package is created by adding `apps/trade-checker/package.json` and then running `npm install` at the root. `package-lock.json` is changed by npm, never by hand. | See "Root and lock file changes". |

## Language level

The three configs below were read from the repository.

| Config | `target` | `lib` | Notes |
| --- | --- | --- | --- |
| `skeleton/tsconfig.json` | ES2022 | ES2022 | `strict`, `module` ESNext, `moduleResolution` Bundler, `noEmit`. No DOM. |
| `tests/tsconfig.json` | ES2022 (inherited) | ES2022 and DOM | Extends the skeleton config, adds `jsx` and the DOM lib. Type-check only. |
| `apps/trade-checker/tsconfig.json` (planned) | ES2022 (inherited) | ES2022 (inherited) | Extends `skeleton/tsconfig.json`, sets no `target` and no `lib`, so it has no DOM. |

All three are at ES2020 or above, so no fix is needed and no config changes. Under ES2022:

- BigInt literals such as `10n` compile (they need target ES2020 or higher).
- `**` on BigInt operands compiles (`10n ** 3n`).
- `String.prototype.padStart` compiles (it needs lib ES2017 or higher).

The plan must keep the package config free of a `target` or `lib` override. If a later change lowers either below ES2020, the smallest fix is to set `"target": "ES2022"` and `"lib": ["ES2022"]` in `apps/trade-checker/tsconfig.json` only.

At run time the tests go through Vitest, which transpiles each file with esbuild and does not type-check. `tests/tsconfig.json` is used only by the root `typecheck` script. `vitest.config.ts` sets `environment: "node"` and no esbuild override, so BigInt literals pass through to Node unchanged. This section states no esbuild target beyond what that config shows.

## Architecture

```mermaid
flowchart LR
  Caller[Caller: later screens, tests] -->|"profile, settings, shares, buyPrice, sellPrice"| CF["calculateCosts (costs.ts)"]
  CF --> V["validate-input.ts: all errors in one pass"]
  V -->|"errors"| Caller
  CF -->|"valid"| IN["india.ts: India lines"]
  CF -->|"valid"| US["us.ts: US lines"]
  IN --> RF["rate-lookup.ts"]
  US --> RF
  RF --> RATES["fees/rates.ts: Rate_File"]
  US --> RM["rounding.ts: Rounding_Module"]
  RM --> RF
  IN --> CF
  US --> CF
  CF -->|"lines, buySideTotal, sellSideTotal, roundTripTotal"| Caller
  AS["assumptions.ts"] --> RATES
  KS["keys.ts"] --> AS
```

Source zone: everything under `apps/trade-checker` is Engine_Core style code. It has no `react`, no `react-dom`, no browser global, and no DOM type. The package `tsconfig.json` has no `DOM` lib, so a stray `window` fails the type check.

## Components and Interfaces

### Files

```
apps/trade-checker/
  package.json            name "trade-checker", private, type module, dependency "skeleton" only
  tsconfig.json           extends skeleton/tsconfig.json, strict, no DOM, include ["src", "fees"]
  fees/
    types.ts              Profile, Side, Status, Unit, RateEntry
    rates.ts              RATE_ENTRIES (the Rate_File)
  src/
    index.ts              the public exports
    finite.ts             isFiniteNumber
    errors.ts             CostError, CostErrorCode
    rate-lookup.ts        rateId, rateOf
    settings.ts           Settings, SETTING_GROUPS (typed with RateId), DEFAULT_SETTINGS, settings checks
    validate-input.ts     checkInputs
    rounding.ts           Rounding_Module
    india.ts              indiaLines
    us.ts                 usLines
    costs.ts              calculateCosts, ChargeLine, CostResult
    assumptions.ts        RULE_ASSUMPTION_IDS, ASSUMPTIONS
    keys.ts               key functions and COST_KEYS
tests/trade-checker/
  package-wiring.test.ts
  rate-file.test.ts       field types, ids, units, URLs, statuses, no placeholder, rate-lookup tests
  rate-table.test.ts      the one table that equals the Rate_File (the only exempt file)
  settings.test.ts
  input-errors.test.ts
  rounding.test.ts
  india-costs.test.ts     one test per India row, the Fixture, the DP charge test
  us-costs.test.ts
  totals.test.ts
  assumptions.test.ts
  keys.test.ts
  properties.test.ts
  rate-literals.test.ts   Rate_Literal_Scan
  rounding-scan.test.ts
  source-scan.test.ts     imports, globals, formatting calls, TODO, sentence strings
  planning-words.test.ts  Planning_Word_Scan
  helpers/
    position.ts           makePosition
    grids.ts              the property grids
    scan-rates.ts         the pure scan functions used by the scan tests
```

The tests import the app by relative path (`../../apps/trade-checker/src/index`), as the physics tests do. Only `tests/trade-checker/helpers/` holds helpers, and none of them has an optional or defaulted parameter (R14.5).

### Root and lock file changes

R1 criterion 3 and R3 criterion 4 give two hand edits to existing files: the root `package.json` `typecheck` script gains `&& tsc --noEmit -p apps/trade-checker`, and `.kiro/steering/tech.md` gets the three-status rule.

A third file changes without a hand edit. Adding `apps/trade-checker/package.json` makes npm record the new workspace in `package-lock.json` (a workspace entry for `apps/trade-checker` and a link entry `node_modules/trade-checker`). The change comes from this command at the repository root, and the file is never edited by hand:

```powershell
npm install
```

The lock file change adds no registry package, because `skeleton` is a workspace link and the package adds no dependency (R1.6). A check in `package-wiring.test.ts` reads `package-lock.json` and asserts that its `packages` object has the key `apps/trade-checker`, and that the keys `apps/trade-checker` and `node_modules/trade-checker` exist. It also asserts that the `apps/trade-checker` entry lists only `skeleton` as a dependency. `vitest.config.ts`, `tests/tsconfig.json`, `/skeleton`, and `apps/physics` are not edited.

### `fees/types.ts`

```ts
export type Profile = "us-stock-etf" | "india-stock-delivery" | "india-etf-delivery";
export type Side = "buy" | "sell";
export type Status = "confirmed" | "partly-confirmed" | "assumed";
export type Unit =
  | "percent-of-value"        // percent of the Side's value (0.1 means 0.1%)
  | "percent-of-charges"      // percent of the sum of three same-Side charge lines (GST)
  | "inr-per-order"           // flat rupees on one executed order
  | "inr-per-sale"            // flat rupees once per sale
  | "usd-per-order"           // flat dollars on one executed order
  | "usd-per-million-value"   // dollars per 1,000,000 dollars of value
  | "usd-per-share"           // dollars per share
  | "usd-per-trade";          // dollars on one trade (a minimum or a maximum)

export interface RateEntry {
  readonly id: string;
  readonly value: number;
  readonly unit: Unit;
  readonly market: Profile;
  readonly side: Side;
  readonly status: Status;
  readonly source: string;                       // plain source name, no personal or channel name
  readonly sourceUrl: readonly string[] | null;  // one or two https:// strings, or null (no published rate)
  readonly verifiedOn: string;                   // YYYY-MM-DD
}
```

`PROFILES` and `SIDES` are exported constant tuples with the same members, so the input check and the tests read one list.

### Rate_File: ids, units, values

`fees/rates.ts` holds 31 entries in the order below. File order is the order of the Assumptions_List (R10.2). Every entry has `verifiedOn` `2026-11-19`. In the file, each URL code is written out as the full address. The codes exist only to keep this table narrow.

| Code | Address |
| --- | --- |
| U1 | `https://zerodha.com/charges` |
| U2 | `https://support.zerodha.com/category/account-opening/resident-individual/ri-charges/articles/stt-etfs` |
| U3 | `https://nsearchives.nseindia.com/content/circulars/FA73061.pdf` |
| U4 | `https://nseindia.com/invest/first-time-investor-sebi-turnover-fees-stt-other-levies` |
| U5 | `https://support.zerodha.com/category/account-opening/resident-individual/ri-charges/articles/what-do-dp-charges-mean` |
| U6 | `https://www.sec.gov/rules-regulations/fee-rate-advisories/2026-2` |
| U7 | `https://www.finra.org/rules-guidance/rule-filings/sr-finra-2024-019/fee-adjustment-schedule` |

Market codes: IS is `india-stock-delivery`, IE is `india-etf-delivery`, US is `us-stock-etf`. The id is the market, a dot, the side, a dot, and the slug.

| # | Id | Market | Side | Value | Unit | Status | sourceUrl | Used by Charge_Line |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `india-stock-delivery.buy.brokerage` | IS | buy | 0 | inr-per-order | confirmed | [U1] | none; default of `indiaBrokerage` |
| 2 | `india-stock-delivery.sell.brokerage` | IS | sell | 0 | inr-per-order | confirmed | [U1] | none; default of `indiaBrokerage` |
| 3 | `india-etf-delivery.buy.brokerage` | IE | buy | 0 | inr-per-order | confirmed | [U1] | none; default of `indiaBrokerage` |
| 4 | `india-etf-delivery.sell.brokerage` | IE | sell | 0 | inr-per-order | confirmed | [U1] | none; default of `indiaBrokerage` |
| 5 | `india-stock-delivery.buy.stt` | IS | buy | 0.1 | percent-of-value | confirmed | [U1] | `stt` buy |
| 6 | `india-stock-delivery.sell.stt` | IS | sell | 0.1 | percent-of-value | confirmed | [U1] | `stt` sell |
| 7 | `india-etf-delivery.buy.stt` | IE | buy | 0 | percent-of-value | confirmed | [U2] | `stt` buy |
| 8 | `india-etf-delivery.sell.stt` | IE | sell | 0.001 | percent-of-value | confirmed | [U2] | `stt` sell |
| 9 | `india-stock-delivery.buy.exchange-txn` | IS | buy | 0.00307 | percent-of-value | confirmed | [U1, U3] | `exchange-txn` buy |
| 10 | `india-stock-delivery.sell.exchange-txn` | IS | sell | 0.00307 | percent-of-value | confirmed | [U1, U3] | `exchange-txn` sell |
| 11 | `india-etf-delivery.buy.exchange-txn` | IE | buy | 0.00307 | percent-of-value | confirmed | [U1, U3] | `exchange-txn` buy |
| 12 | `india-etf-delivery.sell.exchange-txn` | IE | sell | 0.00307 | percent-of-value | confirmed | [U1, U3] | `exchange-txn` sell |
| 13 | `india-stock-delivery.buy.sebi-fee` | IS | buy | 0.0001 | percent-of-value | confirmed | [U1] | `sebi-fee` buy |
| 14 | `india-stock-delivery.sell.sebi-fee` | IS | sell | 0.0001 | percent-of-value | confirmed | [U1] | `sebi-fee` sell |
| 15 | `india-etf-delivery.buy.sebi-fee` | IE | buy | 0.0001 | percent-of-value | confirmed | [U1] | `sebi-fee` buy |
| 16 | `india-etf-delivery.sell.sebi-fee` | IE | sell | 0.0001 | percent-of-value | confirmed | [U1] | `sebi-fee` sell |
| 17 | `india-stock-delivery.buy.gst` | IS | buy | 18 | percent-of-charges | confirmed | [U1] | `gst` buy |
| 18 | `india-stock-delivery.sell.gst` | IS | sell | 18 | percent-of-charges | confirmed | [U1] | `gst` sell |
| 19 | `india-etf-delivery.buy.gst` | IE | buy | 18 | percent-of-charges | confirmed | [U1] | `gst` buy |
| 20 | `india-etf-delivery.sell.gst` | IE | sell | 18 | percent-of-charges | confirmed | [U1] | `gst` sell |
| 21 | `india-stock-delivery.buy.stamp-duty` | IS | buy | 0.015 | percent-of-value | confirmed | [U4] | `stamp-duty` buy |
| 22 | `india-etf-delivery.buy.stamp-duty` | IE | buy | 0.015 | percent-of-value | assumed | [U4] | `stamp-duty` buy |
| 23 | `india-stock-delivery.sell.dp-charge` | IS | sell | 15.34 | inr-per-sale | confirmed | [U5] | none; default of `indiaDpCharge` |
| 24 | `india-etf-delivery.sell.dp-charge` | IE | sell | 15.34 | inr-per-sale | confirmed | [U5] | none; default of `indiaDpCharge` |
| 25 | `us-stock-etf.sell.sec-fee` | US | sell | 20.6 | usd-per-million-value | confirmed | [U6] | `sec-fee` sell |
| 26 | `us-stock-etf.sell.sec-fee-min` | US | sell | 0.01 | usd-per-trade | assumed | [U6] | `sec-fee` sell |
| 27 | `us-stock-etf.sell.finra-taf` | US | sell | 0.000195 | usd-per-share | partly-confirmed | [U7] | `finra-taf` sell |
| 28 | `us-stock-etf.sell.finra-taf-max` | US | sell | 9.79 | usd-per-trade | partly-confirmed | [U7] | `finra-taf` sell |
| 29 | `us-stock-etf.sell.finra-taf-min` | US | sell | 0.01 | usd-per-trade | partly-confirmed | [U7] | `finra-taf` sell |
| 30 | `us-stock-etf.buy.commission` | US | buy | 0 | usd-per-order | assumed | `null` | none; default of `usCommission` |
| 31 | `us-stock-etf.sell.commission` | US | sell | 0 | usd-per-order | assumed | `null` | none; default of `usCommission` |

There is no entry for the sell-side stamp duty, the US buy-side SEC fee, or the US buy-side FINRA fee (R2.4). The India ETF STT rows use the ETF rates, never the equity rate (R2.6).

Source names (R2.8), one per group:

| Rows | `source` |
| --- | --- |
| 1 to 6, 13 to 20, 23, 24 | `Zerodha` |
| 7, 8 | `Zerodha` |
| 9 to 12 | `NSE and Zerodha` |
| 21 | `NSE` |
| 22 | `NSE (equity delivery stamp duty)` |
| 25, 26 | `SEC` |
| 27 to 29 | `FINRA` |
| 30, 31 | `Generic commission-free broker model` |

The source names hold spaces, and R1.8 bans sentence-like string literals. The sentence scan therefore skips the value of the `source` field in `fees/rates.ts`, by name and in that one file only (see "Sentence-literal rule" in the Testing Strategy). Every other string literal in the app, including every thrown or returned message, is a single token with no space.

Row 26 is `assumed` (A11), so its source names the nearest official source, the SEC advisory. The rows 27 to 29 carry the FINRA note of A5 through the Assumptions_List.

Rate values appear nowhere else in `apps/trade-checker`. The cost code reads a rate with `rateOf(id).value`.

### `src/rate-lookup.ts`

```ts
export type RateId = (typeof RATE_ENTRIES)[number]["id"];
export type RateSlug =
  | "brokerage" | "stt" | "exchange-txn" | "sebi-fee" | "gst" | "stamp-duty" | "dp-charge"
  | "sec-fee" | "sec-fee-min" | "finra-taf" | "finra-taf-max" | "finra-taf-min" | "commission";

export function rateId<M extends Profile, S extends Side, G extends RateSlug>(
  market: M, side: S, slug: G): `${M}.${S}.${G}`;   // market + "." + side + "." + slug
export function rateOf(id: RateId): RateEntry;        // throws Error("rate-missing:" + id) when absent
```

`rateId` returns a template literal type built from its three arguments, so `rateOf(rateId("india-stock-delivery", "sell", "stt"))` type-checks, and `rateOf(rateId("us-stock-etf", "buy", "stt"))` fails the type check because that id is not in `RateId`. The calls in `india.ts` and `us.ts` pass literal arguments, so the types are inferred as literals. A call whose arguments are not literals (a variable typed `Profile`) widens the type and fails the same check, so those callers pick the id with a literal in each branch.

`rateOf` throws an `Error` because a missing id is a defect. With the typed parameter, an absent id is reachable only through a cast, and the rate-lookup tests cover it. It is not an input error. The message is the single token `rate-missing:<id>` (no space). The lookup map is built once at module load. The entries are frozen with `Object.freeze` so a caller cannot change a rate.

### `src/finite.ts` and `src/errors.ts`

```ts
export function isFiniteNumber(x: unknown): x is number;   // typeof x === "number" && x - x === 0

export type CostErrorCode =
  | "profile-unknown" | "settings-invalid" | "setting-invalid"
  | "shares-invalid" | "buy-price-invalid" | "sell-price-invalid" | "value-not-finite";
export interface CostError { readonly code: CostErrorCode; readonly path: string }
```

The style follows `ValidationError` in `skeleton/src/validate.ts`: a stable `code` and a `$`-rooted `path`. The paths are `$.profile`, `$.settings`, `$.settings.<field>`, `$.shares`, `$.buyPrice`, `$.sellPrice`.

### `src/settings.ts`

```ts
export interface Settings {
  readonly indiaBrokerage: number;   // rupees per executed order, each Side
  readonly indiaDpCharge: number;    // rupees per sale
  readonly usCommission: number;     // dollars per executed order, each Side
}
export const SETTING_FIELDS: readonly ["indiaBrokerage", "indiaDpCharge", "usCommission"];
export const SETTING_GROUPS: Readonly<Record<keyof Settings, readonly RateId[]>>;
export const DEFAULT_SETTINGS: Settings;
export function checkSettings(settings: unknown): CostError[];
```

Setting-group id mapping (ids only, no values):

| Setting | Default_Group ids |
| --- | --- |
| `indiaBrokerage` | `india-stock-delivery.buy.brokerage`, `india-stock-delivery.sell.brokerage`, `india-etf-delivery.buy.brokerage`, `india-etf-delivery.sell.brokerage` |
| `indiaDpCharge` | `india-stock-delivery.sell.dp-charge`, `india-etf-delivery.sell.dp-charge` |
| `usCommission` | `us-stock-etf.buy.commission`, `us-stock-etf.sell.commission` |

`DEFAULT_SETTINGS` is built by reading `rateOf(SETTING_GROUPS[field][0]).value` for each field. It holds no numeric literal. The settings test checks that every id of a group has the same value (R4.7) and that `DEFAULT_SETTINGS` equals the group values (R12.4).

`checkSettings` returns `[]` for a valid object. For a value that is not a plain object (`null`, `undefined`, an array, a number, or another type) it returns one error, `settings-invalid` at `$.settings`, and checks no field. For an object it checks the fields in the order `indiaBrokerage`, `indiaDpCharge`, `usCommission`, and gives `setting-invalid` at `$.settings.<field>` for a missing field, a value that is not a finite number, or a negative number. Zero is valid.

### `src/validate-input.ts`

```ts
export interface CheckedInput { profile: Profile; settings: Settings; shares: number; buyPrice: number; sellPrice: number }
export function checkInputs(profile: unknown, settings: unknown, shares: unknown,
  buyPrice: unknown, sellPrice: unknown): { ok: true; input: CheckedInput } | { ok: false; errors: CostError[] };
```

Order of the one pass (R5.4):

1. `profile` is not a member of `PROFILES`: `profile-unknown` at `$.profile`.
2. `checkSettings(settings)` errors, in field order.
3. `shares` is not a finite number above zero: `shares-invalid`.
4. `buyPrice` is not a finite number above zero: `buy-price-invalid`. Otherwise, if `shares` was valid and `shares × buyPrice` is not finite, `value-not-finite` at `$.buyPrice`.
5. `sellPrice`: `sell-price-invalid`, or, with a valid `shares`, `value-not-finite` at `$.sellPrice`.

The `value-not-finite` error sits next to the errors of the price it names, so the list stays in argument order. A non-whole share count is valid (A6). The function reads its arguments and writes nothing.

### `src/costs.ts`

```ts
export type ChargeId =
  | "brokerage" | "commission" | "stt" | "exchange-txn" | "sebi-fee"
  | "gst" | "stamp-duty" | "dp-charge" | "sec-fee" | "finra-taf";
export type BasisKind = "value" | "shares" | "orders" | "charges";

export interface ChargeLine {
  readonly charge: ChargeId;
  readonly side: Side;
  readonly amount: number;                 // finite, zero or above
  readonly basis: number;                  // the number the rate was applied to
  readonly basisKind: BasisKind;
  readonly rateIds: readonly string[];     // empty for a line that comes only from a Setting
}

export type CostResult =
  | { readonly ok: true; readonly lines: readonly ChargeLine[];
      readonly buySideTotal: number; readonly sellSideTotal: number; readonly roundTripTotal: number }
  | { readonly ok: false; readonly errors: readonly CostError[] };

export function calculateCosts(profile: unknown, settings: unknown, shares: unknown,
  buyPrice: unknown, sellPrice: unknown): CostResult;
```

Flow: `checkInputs`; on failure return the errors. Otherwise compute `buyValue = shares × buyPrice` and `sellValue = shares × sellPrice`, call `indiaLines` or `usLines` with the Side and value, join the buy lines and then the sell lines, and add. The function never throws for bad input, reads no global, and returns a new object each call.

Totals (R8.3, R8.4): `buySideTotal` starts at `0` and adds each `buy` line amount in line order. `sellSideTotal` does the same for `sell` lines. `roundTripTotal = buySideTotal + sellSideTotal`. The same additions in the same order give the same double, so the test compares with `toBe`.

The source comment of `calculateCosts` states the scope note of R15: the result leaves out the spread, slippage, exchange access fees, currency conversion, and tax collected at source, and India lines are not rounded one by one, so a contract note can differ by a paisa.

### `src/india.ts`

```ts
export function indiaLines(profile: "india-stock-delivery" | "india-etf-delivery", side: Side,
  value: number, settings: Settings): ChargeLine[];
```

Lines per Side, in this order, with the formula of each (percent values are read with `rateOf`):

| Charge | Sides | Amount | `basis`, `basisKind` | `rateIds` |
| --- | --- | --- | --- | --- |
| `brokerage` | both | `settings.indiaBrokerage` | 1, `orders` | `[]` |
| `stt` | both | `value × percent ÷ 100` | `value`, `value` | the STT id of the Profile and Side |
| `exchange-txn` | both | `value × percent ÷ 100` | `value`, `value` | its id |
| `sebi-fee` | both | `value × percent ÷ 100` | `value`, `value` | its id |
| `gst` | both | `(brokerage + exchange-txn + sebi-fee) × percent ÷ 100` of the same Side, unrounded, added in that order | that sum, `charges` | its id |
| `stamp-duty` | buy only | `value × percent ÷ 100` | `value`, `value` | its id |
| `dp-charge` | sell only | `settings.indiaDpCharge` | 1, `orders` | `[]` |

The ETF buy STT rate is 0, so that line has an amount of 0 and is kept (R8.7). The DP line does not read `shares`. No amount is rounded.

### `src/us.ts`

```ts
export function usLines(side: Side, shares: number, price: number, value: number, settings: Settings): ChargeLine[];
```

| Charge | Sides | Amount | `basis`, `basisKind` | `rateIds` |
| --- | --- | --- | --- | --- |
| `commission` | both | `settings.usCommission` | 1, `orders` | `[]` |
| `sec-fee` | sell only | `secFeeDollars(shares, price, secRate, secMin)` | `value`, `value` | `sec-fee`, `sec-fee-min` ids |
| `finra-taf` | sell only | `finraFeeDollars(shares, finraRate, finraMin, finraMax)` | `shares`, `shares` | `finra-taf`, `finra-taf-max`, `finra-taf-min` ids |

The `basis` of the SEC line is the double product `shares × price`. The fee itself comes from the decimal product (decision h), so the two can differ only by the last binary digit of the basis.

### `src/rounding.ts` (Rounding_Module)

The Rounding_Module applies the US_Rounding_Rules and is the only module that rounds. It uses BigInt arithmetic on decimal digits.

```ts
export interface Decimal {
  readonly units: bigint;   // zero or above
  readonly scale: bigint;   // zero or above; the value is units ÷ 10^scale
}
export const CENTS_PER_DOLLAR = 100;                 // the one scale constant
export function toDecimal(x: number): Decimal;       // RangeError("decimal-out-of-domain") unless x is finite and zero or above
export function multiplyDecimal(a: Decimal, b: Decimal): Decimal;
export function ceilCents(amount: Decimal, divisorPower: bigint): bigint;
    // least whole cents c with c ÷ 100 >= amount ÷ 10^divisorPower
export function exactCents(amount: Decimal): bigint; // RangeError("cents-not-whole") unless amount is a whole number of cents
export function centsToDollars(cents: bigint): number;
export function secFeeCents(shares: number, sellPrice: number, ratePerMillion: number, minimum: number): bigint;
export function finraFeeCents(shares: number, ratePerShare: number, minimum: number, maximum: number): bigint;
export function secFeeDollars(shares: number, sellPrice: number, ratePerMillion: number, minimum: number): number;
export function finraFeeDollars(shares: number, ratePerShare: number, minimum: number, maximum: number): number;
```

#### Turning a double into a scaled integer (`toDecimal`)

`String(x)` for a finite double gives the shortest decimal text that reads back as the same double. Its forms are digits, a plain decimal such as `0.000195`, or a mantissa with an exponent such as `1e-7`, `1.5e-7`, `1e+21`, and `1.7976931348623157e+308`. `String` switches to the exponent form below 1e-6 and from 1e21 up. Steps:

1. Reject a value that is not finite (`x - x !== 0`) or is below zero with a `RangeError` whose message is the single token `decimal-out-of-domain`. The text of an accepted value never starts with `-`.
2. `text = String(x)`. Find the index of `"e"`. The mantissa is the text before it (or all of it). The exponent is `BigInt(text after "e")`, or `0n` when there is no `e`. `BigInt("+21")` and `BigInt("-7")` both parse, so no `Number` or `parseInt` call is needed.
3. Split the mantissa at `"."` into `whole` and `fraction` (the fraction is empty when there is no point).
4. `units = BigInt(whole + fraction)`. Leading zeros are allowed by `BigInt`, so `"0" + "000195"` gives `195n`.
5. `scale = BigInt(fraction.length) - exponent`.
6. If `scale` is below zero, multiply: `units = units * 10n ** (-scale)` and set `scale = 0n`. This is how `1e+21` becomes a plain integer.

No epsilon, no `toFixed`, no `Math.*` call, and no floating-point comparison appears. The exponent and scale stay BigInt, so no BigInt-to-number conversion is needed.

Hand-worked:

| x | `String(x)` | mantissa, exponent | `units`, `scale` | Value |
| --- | --- | --- | --- | --- |
| `1e-7` | `"1e-7"` | `"1"`, -7 | 1, 7 | 0.0000001 |
| `1.5e-7` | `"1.5e-7"` | `"1.5"`, -7 | whole 1 and fraction 5 give 15; scale 1 - (-7) = 8 | 0.00000015 |
| `1e21` | `"1e+21"` | `"1"`, +21 | scale 0 - 21 = -21, so units 1 × 10^21, scale 0 | 10^21 |
| `123.45` | `"123.45"` | `"123.45"`, 0 | 12345, 2 | 123.45 |
| `0.000195` | `"0.000195"` | `"0.000195"`, 0 | `"0000195"` gives 195; scale 6 | 0.000195 |
| `5e-324` | `"5e-324"` | `"5"`, -324 | 5, 324 | smallest double |
| `0` | `"0"` | `"0"`, 0 | 0, 0 | 0 |

#### Exact products and ceiling to the cent

`multiplyDecimal(a, b)` returns `units = a.units × b.units` and `scale = a.scale + b.scale`. A product of decimals is exact in this form.

`ceilCents(amount, divisorPower)` finds the least whole cents count that is at least `amount ÷ 10^divisorPower`. In cents the exact value is `amount.units × 100 ÷ 10^(amount.scale + divisorPower)`, so with `d = 10n ** (amount.scale + divisorPower)` the result is the integer ceiling `(amount.units × 100n + d - 1n) / d`. BigInt division truncates, and the numerator is zero or above, so this is the ceiling. A value that is exactly a whole number of cents gives `d - 1n` extra that the division discards, so it is not raised.

The SEC fee, in cents:

```
secFeeCents(shares, sellPrice, ratePerMillion, minimum):
  amount = toDecimal(shares) × toDecimal(sellPrice) × toDecimal(ratePerMillion)
  raised = ceilCents(amount, 6n)             // divide by 10^6: dollars per 1,000,000
  floor  = exactCents(toDecimal(minimum))
  return raised < floor ? floor : raised
```

The minimum is a guard. `shares` and `sellPrice` are above zero, so `amount` is above zero, and `ceilCents` of any positive amount is at least 1 cent. The Rate_File minimum is 1 cent, so the comparison never raises a result today. The code stays so that a larger minimum in the Rate_File still applies.

The FINRA fee, in cents:

```
finraFeeCents(shares, ratePerShare, minimum, maximum):
  amount = toDecimal(shares) × toDecimal(ratePerShare)
  raised = ceilCents(amount, 0n)
  low    = exactCents(toDecimal(minimum))
  high   = exactCents(toDecimal(maximum))
  return raised < low ? low : (raised > high ? high : raised)
```

The minimum is a guard here too. A positive amount gives at least 1 cent after `ceilCents`, and the Rate_File minimum is 1 cent, so the minimum branch never raises a result today. The maximum branch does bind (100,000 shares). The minimum code stays for a larger minimum in the Rate_File.

The power `6n` is the named constant `PER_MILLION_POWER`. No literal `1000000` appears, and no rate value is written in code.

#### From cents back to a double (`centsToDollars`)

The result must be a double, as every other amount. To convert with one rounding only:

1. `whole = cents / 100n` and `rest = cents % 100n`.
2. `text = whole.toString() + "." + rest.toString().padStart(2, "0")`.
3. Return `+text`, the unary plus on a decimal string. It converts the exact decimal text to the nearest double in one step.

This avoids `Number(cents)` followed by `÷ 100`, which would round twice for a very large count. A decimal such as `1.03` converts to the double nearest to 1.03, the same double as the literal `1.03`.

#### Hand-worked examples

| Case | Working | Result |
| --- | --- | --- |
| SEC, shares 500, price 100 (value 50,000), rate 20.6 | units 500 × 100 × 206 = 10,300,000; scale 0 + 0 + 1 = 1; divide by 10^(1+6) = 10,000,000; cents = (10,300,000 × 100) ÷ 10,000,000 = 103 exactly, no raise | 103 cents, $1.03, not $1.04 |
| SEC, shares 100, price 100 (value 10,000) | units 100 × 100 × 206 = 2,060,000; 2,060,000 × 100 ÷ 10^7 = 20.6; ceiling 21 | $0.21 |
| SEC, shares 1, price 100 (value 100) | units 100 × 206 = 20,600; 20,600 × 100 ÷ 10^7 = 0.206; ceiling 1; the minimum guard (1) does not raise it | $0.01 |
| FINRA, shares 1000, rate 0.000195 | units 1000 × 195 = 195,000; scale 6; 195,000 × 100 ÷ 10^6 = 19.5; ceiling 20 | $0.20 |
| FINRA, shares 1 | 195 × 100 ÷ 10^6 = 0.0195; ceiling 1; the minimum guard (1) does not raise it | $0.01 |
| FINRA, shares 100,000 | 100,000 × 195 = 19,500,000; × 100 ÷ 10^6 = 1950; above the maximum 979 | $9.79 |
| SEC, shares 10^21, price 1 | units 10^21 × 1 × 206 = 206 × 10^21; scale 1; × 100 ÷ 10^7 = 2.06 × 10^18 exactly | 2,060,000,000,000,000,000 cents |
| `centsToDollars(103n)` | whole 1, rest 3, text `"1.03"` | 1.03 |
| `centsToDollars(5n)` | whole 0, rest 5, text `"0.05"` | 0.05 |

#### Inputs and limits

- Every argument of the module must be a finite number that is zero or above. `toDecimal` throws a `RangeError` otherwise. The Cost_Function has already checked `shares` and `sellPrice` above zero, and the minimum, maximum and rates come from the Rate_File, so the throw is a defect guard and not an input path.
- `exactCents` throws a `RangeError` when a minimum or a maximum is not a whole number of cents. The Rate_File test checks that rows 26, 28, and 29 are whole cents and that the minimum is at most the maximum.
- The module treats the decimal text of a double as the intended value. A double typed as `20.6` has the text `"20.6"`, so the product with 500 and 100 is exactly 50,000 × 20.6. The double is not the decimal exactly (the nearest binary double to 20.6 is a little off), and the module does not use that error. A double produced by arithmetic, such as `0.1 + 0.2`, has the text `"0.30000000000000004"`, and the module uses that text as it is. The Cost_Function passes `shares`, `sellPrice`, and the Rate_File values, which are typed by a person, so this is the intent.
- Doubles up to about 1.8 × 10^308 and down to 5 × 10^-324 are handled: the exponent range needs powers of ten up to about 10^650, which BigInt holds.
- A result above the largest double converts to `Infinity`. The SEC fee is 20.6 ÷ 1,000,000 of the value, so it stays finite when the value is finite, and the FINRA fee is capped. The result of the module is therefore finite after the `value-not-finite` check.

#### Constants and scans

The only numeric literal that is not 0 or 1 in the module is `CENTS_PER_DOLLAR` (and its BigInt form `100n`). The Rate_Literal_Scan exempts that constant by name (R14.2). The module contains no `Math.*`, `toFixed`, `toPrecision`, `toLocaleString`, `parseFloat`, `parseInt`, or `Number(` text, which the rounding scan and the source scan check.

### `src/assumptions.ts`

```ts
export const ASSUMPTION_KEY_PREFIX: "trade.assumption.";
export const RULE_ASSUMPTION_IDS: readonly ["us-sec-fee-rounding", "us-finra-fee-rounding", "india-etf-dp-no-discount"];
export type AssumptionItem =
  | { readonly kind: "rate"; readonly id: string; readonly status: "partly-confirmed" | "assumed"; readonly key: string }
  | { readonly kind: "rule"; readonly id: string; readonly key: string };
export const ASSUMPTIONS: readonly AssumptionItem[];
```

`ASSUMPTIONS` is built once. It takes every Rate_Entry whose status is not `confirmed`, in file order, then the three rule ids in the order above. The key of each item is the prefix plus the id, built with a private helper in this file, and equals `assumptionKey(id)`. `assumptions.ts` exports `ASSUMPTION_KEY_PREFIX` (`"trade.assumption."`) and builds its item keys from it. It cannot import `assumptionKey` from `keys.ts`, because `keys.ts` imports `ASSUMPTIONS` and the two files would form an import cycle. `ASSUMPTION_KEY_PREFIX` is not exported through the index. With the table above the list has 10 items:

| Position | Id | Kind |
| --- | --- | --- |
| 1 | `india-etf-delivery.buy.stamp-duty` | rate, assumed |
| 2 | `us-stock-etf.sell.sec-fee-min` | rate, assumed |
| 3 | `us-stock-etf.sell.finra-taf` | rate, partly-confirmed |
| 4 | `us-stock-etf.sell.finra-taf-max` | rate, partly-confirmed |
| 5 | `us-stock-etf.sell.finra-taf-min` | rate, partly-confirmed |
| 6 | `us-stock-etf.buy.commission` | rate, assumed |
| 7 | `us-stock-etf.sell.commission` | rate, assumed |
| 8 | `us-sec-fee-rounding` | rule |
| 9 | `us-finra-fee-rounding` | rule |
| 10 | `india-etf-dp-no-discount` | rule |

The test does not hold this list as a second source. It derives the expected order from the Rate_File and the rule tuple (R10.4), and checks the length against the table once as a smoke case.

The rule ids name rules, not rates, so the Rate_File has no entry for them (R10.1).

### `src/keys.ts`

```ts
export function chargeKey(charge: ChargeId): string;                  // "trade.charge." + charge
export function settingKey(field: keyof Settings): string;            // "trade.setting." + kebab-case of the field
export function assumptionKey(id: string): string;                    // ASSUMPTION_KEY_PREFIX + id
export const TOTAL_KEYS: { buySide: string; sellSide: string; roundTrip: string };
export const SCOPE_NOTE_KEY: string;                                  // "trade.scope-note"
export const COST_KEYS: readonly string[];
```

| Group | Key | Count |
| --- | --- | --- |
| Charges | `trade.charge.brokerage`, `.commission`, `.stt`, `.exchange-txn`, `.sebi-fee`, `.gst`, `.stamp-duty`, `.dp-charge`, `.sec-fee`, `.finra-taf` | 10 |
| Settings | `trade.setting.india-brokerage`, `trade.setting.india-dp-charge`, `trade.setting.us-commission` | 3 |
| Totals | `trade.total.buy-side`, `trade.total.sell-side`, `trade.total.round-trip` | 3 |
| Scope | `trade.scope-note` | 1 |
| Assumptions | `trade.assumption.<id>` for each of the 10 items | 10 |

`COST_KEYS` holds all 27 keys. Every key starts with `trade.`. The assumption keys are computed from `ASSUMPTIONS` through `assumptionKey`, so no assumption key is written by hand. `assumptionKey` uses the same `ASSUMPTION_KEY_PREFIX` that `assumptions.ts` exports, so both files produce identical keys without `assumptions.ts` importing `keys.ts`. The catalogue files `apps/trade-checker/i18n/en.json` and `bn.json` are not created here (R11.3).

### `src/index.ts`

Exports: `calculateCosts`, the types `CostResult`, `ChargeLine`, `ChargeId`, `BasisKind`, `CostError`, `CostErrorCode`, `Settings`, `Profile`, `Side`, `RateEntry`, `Status`, `Unit`, the constants `DEFAULT_SETTINGS`, `RULE_ASSUMPTION_IDS`, `ASSUMPTIONS`, `COST_KEYS`, `PROFILES`, and the functions `assumptionKey`, `chargeKey`, `settingKey`. It also exports `RATE_ENTRIES`. It does not export the Rounding_Module through the index; tests import `src/rounding` directly.

## Data Models

### Charge_Line order (R6, R7, R8.1)

```
india-stock-delivery, india-etf-delivery:
  buy : brokerage, stt, exchange-txn, sebi-fee, gst, stamp-duty
  sell: brokerage, stt, exchange-txn, sebi-fee, gst, dp-charge
us-stock-etf:
  buy : commission
  sell: commission, sec-fee, finra-taf
```

`lines` holds all buy lines, then all sell lines.

### Fixture, worked by hand (R12.1)

Profile `india-stock-delivery`, both flat Settings 0 for brokerage and DP, shares 400, buy price 1,000, sell price 1,100. Buy value 400,000, sell value 440,000.

| Charge | Working | Amount |
| --- | --- | --- |
| STT | 400,000 × 0.1% = 400; 440,000 × 0.1% = 440 | 840 |
| Exchange transaction | (400,000 + 440,000) × 0.00307% | 25.788 |
| SEBI fee | 840,000 × 0.0001% | 0.84 |
| GST | 18% × (0 + 25.788 + 0.84) | 4.79304 |
| Stamp duty | 400,000 × 0.015% | 60 |
| Round trip | 840 + 25.788 + 0.84 + 4.79304 + 60 | 931.42104, shown as 931.42 |

### Example of a result

```ts
{
  ok: true,
  lines: [
    { charge: "commission", side: "buy", amount: 0, basis: 1, basisKind: "orders", rateIds: [] },
    { charge: "commission", side: "sell", amount: 0, basis: 1, basisKind: "orders", rateIds: [] },
    { charge: "sec-fee", side: "sell", amount: /* dollars */, basis: /* sell value */, basisKind: "value",
      rateIds: ["us-stock-etf.sell.sec-fee", "us-stock-etf.sell.sec-fee-min"] },
    /* finra-taf line */
  ],
  buySideTotal, sellSideTotal, roundTripTotal,
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Testing by properties applies to the Cost_Function and the Rounding_Module, which are pure functions with a large input space. It does not apply to the Rate_File shape, the scans, the key names, or the package wiring, which use example tests.

No property-testing library is added (R1.6, R14.9). Each property is one plain Vitest test over a fixed grid (a cross product of lists), so a run is repeatable. Each test is tagged with the feature name, the property number, and the property title, passes `{ timeout: 120_000 }` as the second argument, asserts `checked > 0`, and uses at most 2,000 cases (R13.1, R13.2, R14.7).

### Grids and the rate literal rule

The Rate_Literal_Scan fails on any numeric literal in `apps/trade-checker` (other than the Rate_File) or in `tests/trade-checker` that equals a Rate_File value, with 0 and 1 exempt. The Rate_File values are 0, 0.1, 0.001, 0.00307, 0.0001, 18, 0.015, 15.34, 20.6, 0.01, 0.000195, and 9.79. A grid therefore follows two rules:

1. A grid constant is an integer literal. No decimal literal appears in `grids.ts` or in a property test.
2. A fractional value is made by dividing an integer by a named divisor constant, so the value is computed and never written. A division result is not a literal and the scan does not see it.

`tests/trade-checker/helpers/grids.ts`:

```ts
export const PRICE_DIVISOR = 4;      // prices are integer ÷ 4: 0.25, 2.25, 32.5, ...
export const SETTING_DIVISOR = 2;    // settings are integer ÷ 2
export const SHARE_COUNTS = [1, 3, 7, 40, 250, 1000, 60000, 1200000];
export const BUY_NUMERATORS = [1, 9, 130, 4000];
export const SELL_NUMERATORS = [2, 11, 130, 5000];
export const SETTINGS_ROWS = [[0, 0, 0], [5, 40, 3], [66, 7, 12]];
export const BAD_NUMBERS = [0 / 0, Infinity, -Infinity, 0, -1, "5", null, undefined];
```

Check that no constant can equal a rate value:

| Constant | Literals | Why none is a rate value |
| --- | --- | --- |
| `PRICE_DIVISOR` | 4 | The only integers among the rate values are 0 and 18. 4 is neither. |
| `SETTING_DIVISOR` | 2 | Same reason. |
| `SHARE_COUNTS` | 1, 3, 7, 40, 250, 1000, 60000, 1200000 | All integers, none is 0 or 18. The literal 1 is exempt. |
| `BUY_NUMERATORS` | 1, 9, 130, 4000 | All integers, none is 0 or 18. |
| `SELL_NUMERATORS` | 2, 11, 130, 5000 | All integers, none is 0 or 18. |
| `SETTINGS_ROWS` | 0, 5, 40, 3, 66, 7, 12 | All integers, none is 18. The literal 0 is exempt. |
| `BAD_NUMBERS` | 0, -1 | Exempt (0, 1). `0 / 0`, `Infinity`, and `-Infinity` are not rate values. |

A non-integer rate value cannot equal an integer literal, so the integers 0 and 18 are the only values to avoid, and the table shows that none appears. The grid test `grid-guard` in `rate-literals.test.ts` repeats the check at run time: it reads every value from the Rate_File and asserts that no grid constant (`PRICE_DIVISOR`, `SETTING_DIVISOR`, and every list member) equals one, except 0 and 1. A change to a grid that introduces a rate value fails with a message that names the constant. The Rate_Literal_Scan covers `helpers/grids.ts` too, because it scans every `.ts` file under `tests/trade-checker` other than the one exempt table file.

Derived grid values show how coverage is reached without a literal:

- FINRA maximum: the cap binds from 50,206 shares (9.79 ÷ 0.000195 = 50,205.1). `SHARE_COUNTS` holds 60,000 and 1,200,000.
- FINRA line equal to the minimum amount: 1 share gives 0.000195, which `ceilCents` raises to 1 cent. The minimum guard does not act.
- SEC line equal to the minimum amount: the exact fee is below one cent when the value is below about 485. Shares 1 at a price numerator 2 give a value of 0.5, and 3 shares at 130 ÷ 4 give 97.5. `ceilCents` raises each to 1 cent. The minimum guard does not act.
- SEC above the minimum: 1,200,000 shares at 5000 ÷ 4 give a value of 1,500,000,000.

Count: 3 profiles × 8 share counts × 4 buy prices × 4 sell prices × 3 settings rows = 1,152 cases.

Position helpers take required arguments: `makePosition({ profile, shares, buyPrice, sellPrice })`, `gridPrice(numerator)` returning `numerator / PRICE_DIVISOR`, and `gridSettings(row)` returning a `Settings` with each field divided by `SETTING_DIVISOR`.

### Property 1: Totals are never negative

For any Profile, any valid Settings row, and any valid position on the grid, `buySideTotal`, `sellSideTotal`, and `roundTripTotal` are each zero or above.

**Validates: Requirements 8.1, 8.2, 8.3, 8.4, 13.3**

### Property 2: Every line amount is a finite non-negative number

For any Profile, Settings row, and position on the grid, every Charge_Line `amount` is a finite number that is zero or above, and every `rateIds` entry names an entry of the Rate_File.

**Validates: Requirements 8.2, 8.7, 13.4**

### Property 3: US fees stay inside their minimum and maximum

For any position on the grid with the Profile `us-stock-etf`, the FINRA line is at least its per-trade minimum and at most its per-trade maximum (both read from the Rate_File), the SEC line is at least its minimum, and the `buy` Side has neither line. "Reaches the minimum" means the line equals the minimum amount. The grid reaches the FINRA maximum and the SEC minimum amount, and the test asserts that each is reached at least once. The grid does not claim to exercise the minimum branch of the code, because that branch never raises a result while the Rate_File minimum is 1 cent.

**Validates: Requirements 7.3, 7.4, 7.5, 13.5, 13.9**

### Property 4: Totals equal the sums of their lines

For any Profile, Settings row, and position on the grid, `buySideTotal` equals the sum of the `buy` line amounts added in line order, `sellSideTotal` equals the sum of the `sell` line amounts added in line order, and `roundTripTotal` equals `buySideTotal + sellSideTotal`, each compared with `toBe`.

**Validates: Requirements 8.3, 8.4, 12.7, 13.6**

### Property 5: Changing only the sell price leaves the buy side unchanged

For any Profile, Settings row, buy price, and pair of sell prices on the grid, the two results have equal `buy` lines and equal `buySideTotal`, and the brokerage, commission, and DP lines are equal across the two sell prices.

**Validates: Requirements 8.6, 12.8, 13.7**

### Property 6: Bad input gives its code, and nothing else is returned

For any Profile and Settings row, and any value from `BAD_NUMBERS` in place of `shares`, `buyPrice`, or `sellPrice`, the result is `ok: false` and holds the matching code (`shares-invalid`, `buy-price-invalid`, or `sell-price-invalid`) at the matching path, and the result has no lines or totals.

**Validates: Requirements 5.2, 5.3, 5.7, 5.8, 13.8**

### Property 7: All errors come in argument order and repeat exactly

For any combination in which each of `profile`, `settings`, `shares`, `buyPrice`, and `sellPrice` is either valid or one bad value from a small bad list, `calculateCosts` returns exactly one error group per bad argument, ordered `profile`, `settings` (fields in field order), `shares`, `buyPrice`, `sellPrice`, and a second call with the same arguments returns a deep-equal result. The grid is 2 to 3 values per argument, at most 2,000 combinations.

**Validates: Requirements 5.2, 5.3, 5.4, 5.6, 5.10**

### Property 8: Inputs are not modified and the function is pure

For any valid Settings object and position on the grid, calling `calculateCosts` leaves a deep clone of the arguments equal to the arguments after the call, and two calls return deep-equal results.

**Validates: Requirements 5.10, 4.3**

### Property 9: A Setting that does not apply to the Profile changes nothing

For any position on the grid, changing `usCommission` leaves the result of both India Profiles equal, and changing `indiaBrokerage` or `indiaDpCharge` leaves the result of `us-stock-etf` equal. Settings are still checked, so a negative value in an unused field gives `setting-invalid`.

**Validates: Requirements 4.4, 4.6, 6.3, 7.2**

### Property 10: A higher brokerage raises the India round trip by at least twice the difference

For any India Profile, position, and pair of brokerage values `low` below `high` on the grid, the round-trip total at `high` minus the total at `low` is at least `2 × (high - low)` within a relative tolerance of `1e-9`, because brokerage is charged on each Side and GST is charged on top.

**Validates: Requirements 6.3, 6.5, 12.9**

### Property 11: The ceiling to the cent is exact

For any decimal operands from an integer grid divided by powers of ten (including values whose text uses an exponent, such as `1e-7` and `1e21`), the cents count `c` that `ceilCents` returns satisfies `c × 10^s ≥ units × 100` and `(c - 1) × 10^s < units × 100`, where `s` is the scale of the amount plus the divisor power, and the check uses BigInt multiplication, not the algorithm of the module. A case whose exact value is a whole number of cents is not raised.

**Validates: Requirements 7.3, 7.4, 7.6**

### Property 12: Decimal conversion keeps the text of the number

For any finite non-negative double on a grid that includes small values (such as the quotient of 1 by 10^7), large values (such as 10^21 and above), and ordinary decimals, the decimal `{ units, scale }` from `toDecimal`, written back as text with the point placed `scale` digits from the right, is read back by the unary plus as the original double.

**Validates: Requirements 7.6**

## Error Handling

| Case | Behaviour |
| --- | --- |
| `profile` is not one of the three strings | `{ ok: false }` with `profile-unknown` at `$.profile`. |
| `settings` is `null`, `undefined`, an array, a number, or another non-object | `settings-invalid` at `$.settings`. The fields are not checked. |
| A Settings field is missing, not a finite number, or negative | `setting-invalid` at `$.settings.<field>`. Zero is valid. |
| `shares` is not a finite number above zero | `shares-invalid` at `$.shares`. A non-whole share count is valid. |
| A price is not a finite number above zero | `buy-price-invalid` at `$.buyPrice`, or `sell-price-invalid` at `$.sellPrice`. |
| `shares × price` is not finite | `value-not-finite` at the path of that price. Only reported when `shares` and that price are valid. |
| More than one argument is bad | All errors are returned in one pass, in argument order. |
| A rate id is missing from the Rate_File | `rateOf` throws an `Error` with the single-token message `rate-missing:<id>`. The type check prevents it in source, so it is reachable only through a cast. This is a defect found by the rate-lookup tests, not an input case. |
| A value outside the Rounding_Module's domain | `toDecimal` throws a `RangeError` with the message `decimal-out-of-domain`, and `exactCents` throws one with the message `cents-not-whole`. The Cost_Function never passes such a value after its checks. |
| `calculateCosts` is called with bad input | It never throws for it. |

The function reads no global, storage, or clock, and it does not change its arguments or the Rate_File.

Every thrown or returned message string is a single token with no space (kebab-case, or a kebab-case token with `:` and an id), so the sentence-literal scan of R1.8 passes without an exemption.

### Known limit

A Settings value near 1e307 makes the GST amount overflow to `Infinity`, because the GST line adds the three charges, multiplies the sum by 18, and then divides by 100, and the product passes the largest double before the division. The `value-not-finite` check covers only `shares × price`. Settings are not capped in this spec, and the GST formula is not changed.

## Testing Strategy

Property-based testing applies to the Cost_Function and the Rounding_Module (see Correctness Properties). Examples cover the Rate_File, rate rows, the Fixture, scans, keys, and package wiring. Vitest only, no new dependency, no DOM, so no file needs the jsdom docblock (R14.1). The Vitest config is not changed.

### Sentence-literal rule

R1.8 bans string literals that look like sentences (letters and a space) in the cost source. The rule has two parts:

1. Every thrown or returned message string in `apps/trade-checker/src` and `fees/` is a single token with no space, such as `rate-missing:<id>`, `decimal-out-of-domain`, and `cents-not-whole`. The Cost_Error `code` values are single tokens already.
2. The `source` field of `fees/rates.ts` holds plain source names with spaces. The sentence scan skips the value of the `source` field in that one file, by name. The skip covers no other field of that file and no other file, and `source-scan.test.ts` tests its limits with in-memory cases.

### Rate_File tests (`rate-file.test.ts`, `rate-table.test.ts`)

- Every entry has the nine fields with the right types. `id` is non-empty and unique. `value` is a finite number zero or above. `unit` is in the Unit union (the test holds the union as a list and compares with the type). `market` is a Profile and `side` is a Side. `status` is one of the three. `source` is non-empty. `verifiedOn` matches `YYYY-MM-DD` and equals `2026-11-19`. (R2.2)
- The id equals `market + "." + side + "." + slug` with a known slug, for every entry. (decision c)
- `sourceUrl` is `null` or a non-empty array of strings that each start with `https://`. `null` appears only on the two US commission rows. The exchange transaction rows hold two URLs. (R2.5, R2.9)
- No entry has an `unverified` status, a `null` value, a string value, or an object value. This test fails while any placeholder remains (R3.2).
- The SEC minimum, the FINRA minimum, and the FINRA maximum are whole cents, and the FINRA minimum is at most the maximum.
- Rate-lookup tests: `rateOf` throws for an id that is absent (the id is passed through a cast, and the message is `rate-missing:` followed by the id). `rateOf` returns the entry whose `id` equals its argument, for every id of the Rate_File. `rateId("india-stock-delivery", "sell", "stt")` returns `"india-stock-delivery.sell.stt"`, and `rateOf` of that value returns row 6.
- `rate-table.test.ts` holds one table of (id, rate, Profile, Side, value, Status, sourceUrl) copied from the design table, and compares it with the Rate_File entry by entry. It is the one file the Rate_Literal_Scan exempts, by name.

### Rate rows and the Fixture

One test per row group of the table (R12.2), each with a comment that shows the working. Expected amounts are written as strings produced by `displayNumber(value, 2)` through a helper `money(x)`, and never as a numeric literal that equals a rate value. Hand-worked examples (position values chosen by the test):

| Test | Working | Expected |
| --- | --- | --- |
| India ETF buy STT | rate 0, so 400,000 × 0 | `"0.00"` |
| India ETF sell STT | 440,000 × 0.001% = 4.40 | `"4.40"` |
| India stock STT on both Sides | 400,000 × 0.1% = 400; 440,000 × 0.1% = 440 | `"400.00"`, `"440.00"` |
| Exchange transaction, buy | 400,000 × 0.00307% = 12.28 | `"12.28"` |
| SEBI fee, sell | 440,000 × 0.0001% = 0.44 | `"0.44"` |
| Stamp duty, buy | 400,000 × 0.015% = 60 | `"60.00"` |
| Brokerage 20 (a test value) | GST sell = 18% × (20 + 13.5080 + 0.44) = 6.11 (rounded for display); brokerage lines 20 and 20 | `"20.00"` both Sides |
| DP charge 20 (a test value) | one sell line of 20; none on buy; 800 shares give the same line | `"20.00"` |

The Fixture (R12.1) asserts STT `"840.00"`, exchange `"25.79"`, SEBI `"0.84"`, GST `"4.79"`, stamp `"60.00"`, and `roundTripTotal` `"931.42"`, with the working of "Data Models" in a comment.

### Rounding_Module tests (`rounding.test.ts`)

Example tests with hand-worked comments:

| Test | Working | Expected |
| --- | --- | --- |
| `toDecimal(1e-7)` | text `"1e-7"`, mantissa 1, exponent -7, scale 0 + 7 | units 1, scale 7 |
| `toDecimal(1.5e-7)` | text `"1.5e-7"`, digits 15, fraction length 1, scale 1 + 7 | units 15, scale 8 |
| `toDecimal(1e21)` | text `"1e+21"`, scale -21 raised to 0 by multiplying by 10^21 | units 10^21, scale 0 |
| `toDecimal(123.45)` | text `"123.45"` | units 12345, scale 2 |
| `toDecimal(0)` | text `"0"` | units 0, scale 0 |
| `toDecimal(5e-324)` | text `"5e-324"` | units 5, scale 324 |
| `toDecimal` of -1, `NaN`, `Infinity` | not accepted | `RangeError` |
| FINRA, 1000 shares, rate 195 ÷ 10^6 | 1000 × 195 = 195,000 at scale 6; × 100 ÷ 10^6 = 19.5; ceiling 20 | 20 cents, `"0.20"` |
| SEC, 500 × 100, rate 206 ÷ 10 | 500 × 100 × 206 = 10,300,000 at scale 1; × 100 ÷ 10^7 = 103 exactly | 103 cents, `"1.03"` |
| SEC, 100 × 100 | 2,060,000 × 100 ÷ 10^7 = 20.6; ceiling 21 | `"0.21"` |
| SEC, 1 × 100 | 20,600 × 100 ÷ 10^7 = 0.206; ceiling 1 | `"0.01"` |
| SEC, shares 10^21, price 1 | 206 × 10^21 × 100 ÷ 10^7 = 2.06 × 10^18 | 2060000000000000000n cents |
| FINRA, 1 share | 195 × 100 ÷ 10^6 = 0.0195; ceiling 1 | `"0.01"` |
| FINRA, 100,000 shares | 19,500,000 × 100 ÷ 10^6 = 1950, capped | `"9.79"` |
| `centsToDollars` | 103n, 5n, 0n | 1.03, 0.05, 0 |
| `exactCents` of 0.005 | half a cent is not whole | `RangeError` |

The test builds each rate from integers, for example `ratio(206, 10)` and `ratio(195, 1000000)`, where `ratio(a, b)` returns `a / b`. A quotient of two integers is the double nearest to the decimal, the same double as the literal, so the test writes no rate literal. Dollar results are compared as `displayNumber(value, 2)` strings, and large cent counts as BigInt values from `secFeeCents`. Property 11 and Property 12 live in `properties.test.ts`.

### Other tests

| File | Holds |
| --- | --- |
| `package-wiring.test.ts` | `package.json` fields and dependency list, `tsconfig.json` (extends the skeleton config, no DOM, includes only `src` and `fees`), the root `typecheck` script contains `-p apps/trade-checker` and still contains `-p apps/physics`, and the lock file holds the workspace key `apps/trade-checker`. |
| `settings.test.ts` | Default_Group equality, `DEFAULT_SETTINGS` equals the group values, `settings` required with no default, each `setting-invalid` and `settings-invalid` case (`null`, a number, an array). |
| `input-errors.test.ts` | Each of the seven codes with at least one bad input, several bad arguments in order, the paths. |
| `india-costs.test.ts`, `us-costs.test.ts` | Row tests, the Fixture, the DP charge test, SEC and FINRA examples at all three sizes. |
| `totals.test.ts` | Line order per Profile, totals, `toBe` on the round trip total, the sell-price independence for each Profile, brokerage and commission Settings flow into GST. |
| `assumptions.test.ts` | The list equals the non-confirmed entries in file order then the three rule ids, no `confirmed` entry in it, not empty, the keys follow `trade.assumption.<id>`. |
| `keys.test.ts` | `COST_KEYS` holds 27 distinct keys, every key starts with `trade.`, none starts with `engine.` or `ui.`, the assumption keys come from one function. |
| `rate-literals.test.ts` | The Rate_Literal_Scan with the five in-memory cases of R14.2, the scan of real files, and `grid-guard`. |
| `rounding-scan.test.ts` | `scanBannedCalls` on every `.ts` file under `apps/trade-checker/src` with no exempt file, plus a local check in the same file that fails on any `Math.` call (because `scanBannedCalls` bans only `Math.round`, `Math.floor` and `Math.ceil`), and in-memory cases: `Math.ceil` (bad), `toFixed` (bad), `Math.trunc` (bad), a bare `Number(` (bad), BigInt arithmetic (clean), a source calling `isFiniteNumber(` (clean). |
| `source-scan.test.ts` | No import that leaves the app folder or names `skeleton/src`, no `react` or `react-dom`, no `FORBIDDEN_GLOBALS` name, no `style` attribute, no `TODO`, no sentence-like string literal (letters and a space), none of `toFixed`, `toPrecision`, `toLocaleString`, `Intl.NumberFormat`, `parseFloat`, `parseInt`. The sentence scan skips only the value of the `source` field in `fees/rates.ts`, by name (see "Sentence-literal rule"). Its in-memory cases: a sentence literal in another field of `rates.ts` (bad), a `source` value with spaces in `rates.ts` (clean), the same `source` value with spaces in any other file (bad), a single-token message (clean), a message with a space (bad). |
| `planning-words.test.ts` | Reads the words from `tests/private/banned-words.txt`, covers `apps/trade-checker` and `tests/trade-checker`, skips the word file and `.gitignore`, reports `<path>:<line>: <word>`, skips with a clear message when the file is missing, and uses made-up words in its in-memory cases. |

### Requirement map

| Req | Implemented in | Covered by |
| --- | --- | --- |
| 1 | package files, root `package.json`, `package-lock.json` (npm) | `package-wiring.test.ts`, `source-scan.test.ts` |
| 2 | `fees/types.ts`, `fees/rates.ts` | `rate-file.test.ts`, `rate-table.test.ts` |
| 3 | `fees/rates.ts`, `tech.md` amendment | `rate-file.test.ts` (3.1 to 3.3), steering text check by review (3.4, 3.5) |
| 4 | `settings.ts` | `settings.test.ts`, Property 9 |
| 5 | `validate-input.ts`, `errors.ts` | `input-errors.test.ts`, Properties 6, 7, 8 |
| 6 | `india.ts` | `india-costs.test.ts`, Properties 9, 10 |
| 7 | `us.ts`, `rounding.ts` | `us-costs.test.ts`, `rounding.test.ts`, `rounding-scan.test.ts`, Properties 3, 11, 12 |
| 8 | `costs.ts` | `totals.test.ts`, Properties 1, 2, 4, 5 |
| 9 | `costs.ts` (no formatting) | `source-scan.test.ts`, the use of `displayNumber` in every money assertion |
| 10 | `assumptions.ts`, `keys.ts` | `assumptions.test.ts` |
| 11 | `keys.ts` | `keys.test.ts`; the catalogue test is added with the texts |
| 12 | all of the above | `india-costs.test.ts`, `us-costs.test.ts`, `settings.test.ts`, `totals.test.ts` |
| 13 | `properties.test.ts` | Properties 1 to 6 |
| 14 | scans and helpers | `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, run-time review |
| 15 | the comment in `costs.ts`, `trade.scope-note` key | `keys.test.ts`, `source-scan.test.ts` |

## Steering update

`.kiro/steering/tech.md`, section "Fee data": the rules that store an unverified rate as a placeholder, that forbid a placeholder in a calculation, and that show "rate not verified" are replaced by the three-status rule of R3 criterion 4: every rate is `confirmed`, `partly-confirmed`, or `assumed`; no placeholder is allowed; every entry that is not `confirmed` is in the Assumptions_List; and a test fails while any placeholder remains in any fee data file. The other rules stay. Requirement 3 criterion 5 puts this edit after all other work, with `npm test` green.

## Differences

| # | requirements.md says | Design response |
| --- | --- | --- |
| 1 | R2.2 and R2.5 describe `sourceUrl` as a string that starts with `https://`, with the representation of two URLs left to the design. | `sourceUrl` is `readonly string[] | null` for every entry, with one or two strings, so the field has one type. R2.9 checks and R2.5 read as "each element starts with `https://`". |
| 2 | R8.2 lists five fields for a Charge_Line. | The line also carries `basisKind`, so a basis number says what it measures. |
| 3 | R5.1 names the five arguments without types. | They are typed `unknown` so every bad value is testable at run time. |
| 4 | R7.3 and R7.4 name `Sell_Value` as the base of the SEC fee. | The fee uses the decimal product of `shares` and `sellPrice`, and the Charge_Line `basis` is the double product. The two agree except in the last binary digit of the double. |
| 5 | R14.2 asks the scan to cover `.ts` files under `apps/trade-checker` and `.test.ts` under `tests/trade-checker`. | The scan covers every `.ts` file under `tests/trade-checker` (helpers included) except the one table file. |
