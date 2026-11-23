# Design Document

## Overview

This design adds a Losing-streak simulator to the Trade checker (`apps/trade-checker`). The learner types a win rate in the Edge check. The simulator makes 2000 pretend Runs of independent trades and reports how long the losing streak gets and what it costs at the stop.

The work has three parts:

1. Pure TypeScript in `apps/trade-checker/src/simulator/`: an integer random generator, the simulation, the nearest-rank percentiles, the figures, and the input checks.
2. One React section in `apps/trade-checker/ui/`: the Simulator_Panel, mounted between the Edge check section and the learn section.
3. A small change to `FormState`: two input texts and the Seed_Counter.

The design writes no user-facing text. Every text is a catalogue key from `SIM_KEYS` (Requirement 10). The English and Bengali texts come from the Content_Pack when the keys are added.

### Final decisions on the open items

| Item | Decision |
| --- | --- |
| S1 Generator and Seed-to-state mapping | xorshift32 with the shifts 13, 17, 5. The state is `(seed % 4294967295) + 1`, so it is always from 1 to 4294967295 and never 0. |
| S2 Win-rate step rule | Cut off. Win_Basis_Points is the Win_Rate_Percent cut off to a whole step of one hundredth of a percent. It is never rounded to the nearest step. |
| S3 How `Seed` is made from Base_Seed and Seed_Counter | `Seed = (BASE_SEED + (counter % SEED_COUNTER_LIMIT) × SEED_STEP) % 4294967295`. Different counters from 0 to 2999999 give different Seeds. |
| S4 Where the two input texts and the Seed_Counter live | In `FormState`: `simTrades`, `simStreak`, and `seedCounter`. |
| S5 Mirror `makeRng` | No. The simulator has its own xorshift32 generator. `rng.ts` is used only by the tests, to draw test inputs. |
| S6 Module names and file split | Nine files under `apps/trade-checker/src/simulator/` plus `src/sim-keys.ts`. See "Module split". |

## Architecture

```mermaid
flowchart TD
    FS[FormState: winRate, simTrades, simStreak, seedCounter] --> TA[TradeApp]
    TA -->|analyseTrade| AN[Analysis ready]
    AN --> SP[SimulatorPanel]
    FS --> SP
    SP -->|Edge_Ready false| PR[prompt only]
    SP -->|Edge_Ready true| SR[SimulatorResults]
    SR --> VAL[validateSimInput]
    VAL -->|errors| ERR[field errors, no result]
    VAL -->|ok| MEMO["useMemo keyed on winBasisPoints, trades, seed"]
    MEMO --> SIM[simulateStreaks]
    SIM --> LIST[Streak_List]
    LIST --> FIG[figures: median, high, max, hit share, loss]
    AN --> FIG
    FIG --> OUT[texts through fillTemplate and the Formatter]
```

Layers follow the existing rules:

- Simulator_Logic is pure. It has no React, no DOM, no `Math.`, no rounding call, and no timer.
- The Simulator_Panel is the only place that holds a hook for the simulation. The Seed_Counter lives in the reducer state of `TradeApp`.
- The page figures (win rate, Net_Stop_Loss, Account) come from the existing `Analysis`. The simulator adds no second win-rate input.

### Seed, generator, and the stream

One stream per simulation call. The stream starts at the state made from the Seed and takes exactly one step per trade, in the order Run 1 trade 1, Run 1 trade 2, to the last trade of the last Run. The stream is never restarted between Runs (Requirement 2.6).

State and step (xorshift32, all values are unsigned 32-bit, written with `>>> 0`):

```ts
state = (state ^ (state << 13)) >>> 0;
state = (state ^ (state >>> 17)) >>> 0;
state = (state ^ (state << 5)) >>> 0;
```

A trade wins when `state % 10000 < winBasisPoints`.

Seed-to-state mapping: `state0 = (seed % 4294967295) + 1`. For every whole Seed from 0 up, the result is from 1 to 4294967295, so it is never 0. Seed 0 gives state 1. xorshift32 is an invertible linear map on 32-bit values, with 0 as its only fixed point, so a non-zero state never reaches 0. The triple 13, 17, 5 has the full period 4294967295 (a published property of this generator, from Marsaglia, "Xorshift RNGs", 2003). The largest simulation uses 2000000 steps, far below the period.

Hand-worked first value for Seed 0 (used by the test, Requirement 11.10): state 1, then `1 ^ (1 << 13)` = 1 ^ 8192 = 8193; `8193 ^ (8193 >>> 17)` = 8193 ^ 0 = 8193; `8193 ^ (8193 << 5)` = 8193 ^ 262176 = 270369. The first state after one step is 270369. Run in a throwaway script, the same value came out.

Seed from the counter (S3): `SEED_STEP = 2654435761`, `SEED_MODULUS = 4294967295`, `BASE_SEED = 2463534242`, `SEED_COUNTER_LIMIT = 3000000`.

```
seedFor(counter) = (BASE_SEED + (counter % SEED_COUNTER_LIMIT) × SEED_STEP) % SEED_MODULUS
```

- `SEED_STEP` and `SEED_MODULUS` have a greatest common divisor of 1 (checked by a throwaway script), so counters that differ by less than the modulus give different Seeds. Counters 0 to 100000 gave 100001 different Seeds in the script. The test loops over 0 to 1000 as Requirement 7.9 asks.
- The largest product is (3000000 − 1) × 2654435761 = 7963304628564239, which is below 9007199254740991 (the largest exact whole number), so the arithmetic is exact in a double.
- `SEED_COUNTER_LIMIT` keeps the product exact for any counter. A counter at or above 3000000 repeats Seeds. This is not reachable by pressing a button, and the design states it rather than hides it.
- The multiplication spreads neighbouring counters apart, so two "Run again" presses do not start from nearby states.

### Modulo bias (Requirement 2.7)

Confirmed, with a tighter figure. A throwaway Node script (written to the temp folder, nothing in the repository) counted the states of each residue exactly in BigInt.

- The states are 1 to 4294967295, and 4294967295 = 429496 × 10000 + 7295.
- Residue 0 has 429496 states. Residues 1 to 7295 have 429497 states. Residues 7296 to 9999 have 429496 states. The counts add up to 4294967295.
- This matches Requirement 2.7: residues 0 to 7295 hold one more state in the full range 0 to 4294967295, and the missing zero state takes one from residue 0.
- The win chance for Win_Basis_Points W is `count(residues below W) ÷ 4294967295`. The largest difference from W ÷ 10000, over all W from 0 to 10000, is 4.59 × 10⁻⁷ at W = 7296 (exact search in the script).
- The bound in Requirement 2.7 (7296 ÷ 4294967295, about 1.7 × 10⁻⁶) is correct as an upper bound. The exact maximum is 4.59 × 10⁻⁷.
- The standard error of a Hit_Share at 2000 Runs is at most sqrt(0.5 × 0.5 ÷ 2000) = 0.0112. The bias is more than 20000 times smaller than that.

### Win-rate step rule (S2)

`winBasisPoints(percent)` is `wholeToNumber(floorCents(toDecimal(percent)))`, using the existing `rounding.ts` helpers. `toDecimal` reads the shortest decimal text of the double, and `floorCents` multiplies by 100 and cuts off with BigInt division. A percent is a number from 0 to 100, which `checkTrade` has already checked. The helpers are imported by relative path from `../rounding`. They are not added to `src/index.ts`.

Hand cases (Requirement 2.9): 55.559 has digits 55559 and scale 3, so 55559 × 100 ÷ 1000 = 5555.9, cut off to 5555. 40 gives 4000. 100 gives 10000. A text of 0 gives 0.

Using the text of the number avoids a float product giving a result a little below a whole number.

**Exponent text (checked).** JavaScript prints a small number with an exponent: `String(0.0000001)` is `1e-7`. `toDecimal` in `rounding.ts` splits the text at `e`, reads the exponent with `BigInt`, and sets `scale = fraction digits − exponent`, so `1e-7` gives units 1 and scale 7, and `floorCents` gives `100 ÷ 10⁷`, cut off to 0. It does not fail on exponent text. A throwaway script run from the temp folder (nothing written into the repository) gave Win_Basis_Points 0 for `0.0000001`, `1e-7`, `0.00001`, `0.0001`, and `0.00999`, and 1 for `0.01`. A typed win rate such as `1e-7` is also accepted by `parseAnswer`, whose number form allows an exponent, and gives the same result. No change to the app path is needed, and the panel does not parse the win rate again: it takes `analysis.trade.winRate`, the number that `parseAnswer` already read from the typed text.

**Step-rule test over two-decimal values (Requirement 2.9).** The test builds the text of every value from 0.00 to 100.00 as `whole + "." + two digits` for `i` from 0 to 10000, which is 10001 values. It reads each text the way the app reads it: `parseAnswer(text)` from `skeleton`, then `winBasisPoints(value)`. The result must equal `i`, which is the whole number made by removing the decimal point from the text. The script above found 0 mismatches over all 10001 values. This was run once as a throwaway check and is not yet a test in the repository.

## Components and Interfaces

### Module split (S6)

Under `apps/trade-checker/src/simulator/`:

| File | Exports | Purpose |
| --- | --- | --- |
| `constants.ts` | `RUN_COUNT` (2000), `WIN_SCALE` (10000), `MAX_TRADES_PER_RUN` (1000), `DEFAULT_TRADES_PER_RUN` (100), `DEFAULT_CHECK_LENGTH` (5), `BASE_SEED`, `SEED_STEP`, `SEED_MODULUS`, `SEED_COUNTER_LIMIT` | All named constants. |
| `generator.ts` | `seedToState(seed)`, `nextState(state)`, `isWin(state, winBasisPoints)` | The xorshift32 generator and the win rule. |
| `seed.ts` | `seedFor(counter)` | Seed from Base_Seed and Seed_Counter. |
| `win-rate.ts` | `winBasisPoints(percent)` | The cut-off step rule. |
| `simulate.ts` | `simulateStreaks(winBasisPoints, tradesPerRun, runCount, seed)` | Returns the Longest_Streak of every Run. |
| `percentile.ts` | `MEDIAN_PERCENT` (50), `HIGH_PERCENT` (95), `rankFor(percent, runCount)`, `valueAtPercent(list, percent)` | Nearest-rank rule. |
| `figures.ts` | `hitShare(list, checkLength)`, `streakLoss(highStreak, netStopLoss)`, `streakLossPercent(loss, account)`, `summarise(list)` | The derived figures. |
| `validate.ts` | `validateSimInput(trades, checkLength)` | The two input checks. |
| `index.ts` | Re-exports of the above | One import point for the panel. |

`apps/trade-checker/src/sim-keys.ts` holds `SIM_KEYS` (the 17 keys of Requirement 10.1) and `simRuleKey(code)`, which maps `sim:trades-invalid` to `trade.sim.rule.trades-invalid` and `sim:streak-invalid` to `trade.sim.rule.streak-invalid`. The existing `ruleKey` is not used and `RuleErrorCode` is not changed.

All string literals in these files are single tokens with no space (Requirement 1.4).

### Simulator_Logic signatures

```ts
// simulate.ts
export function simulateStreaks(
  winBasisPoints: number,   // whole number 0..10000
  tradesPerRun: number,     // whole number >= 1
  runCount: number,         // whole number >= 1
  seed: number,             // whole number >= 0
): readonly number[];       // length runCount, each 0..tradesPerRun
```

The function throws `RangeError("sim:argument-invalid")` when an argument is not a whole number in its range. The panel never reaches that branch because `validateSimInput` runs first and the win rate comes from a checked trade.

The loop keeps one running losing count `current` and one `best` per Run. A win sets `current` to 0. A loss adds 1 and updates `best`. `current` and `best` start at 0 for each Run.

```ts
// validate.ts
export type SimErrorCode = "sim:trades-invalid" | "sim:streak-invalid";
export interface SimError { readonly code: SimErrorCode }
export function validateSimInput(trades: number, checkLength: number): readonly SimError[];
```

Order and rule (Requirement 6.4 to 6.7):

1. If `trades` is not a whole number from 1 to `MAX_TRADES_PER_RUN`, the first entry is `sim:trades-invalid`.
2. If `trades` is invalid, `sim:streak-invalid` is added only when `checkLength` is not a whole number of at least 1.
3. If `trades` is valid, `sim:streak-invalid` is added when `checkLength` is not a whole number from 1 to `trades`.

A whole number is a finite number `x` with `x - x === 0` and `x % 1 === 0`. `isFiniteNumber` from `../finite` is reused. Text that is empty or not a number reaches this function as `NaN` and is invalid.

```ts
// percentile.ts
export function rankFor(percent: number, runCount: number): number;
export function valueAtPercent(list: readonly number[], percent: number): number;
```

`rankFor` is `ceil(percent × runCount ÷ 100)` in integers: with `top = percent × runCount + 99`, the rank is `(top - top % 100) ÷ 100`. This division is exact because the numerator is a multiple of 100. With 2000 Runs, `rankFor(50, 2000)` is 1000 and `rankFor(95, 2000)` is 1900. `valueAtPercent` copies the list, sorts the copy with a numeric comparator, and returns the entry at `rank - 1`. The caller's array is not changed. `runCount` is `list.length`. An empty list throws `RangeError("sim:empty-list")`.

```ts
// figures.ts
export function hitShare(list: readonly number[], checkLength: number): number;
// hits × 100 ÷ list.length, with hits = count of values >= checkLength. Not rounded.
export function streakLoss(highStreak: number, netStopLoss: number): number;     // highStreak × netStopLoss
export function streakLossPercent(loss: number, account: number): number;        // loss ÷ account × 100
export function summarise(list: readonly number[]): { median: number; high: number; max: number };
```

`max` is found with a loop. `Math.max` is not allowed.

### Simulator_Panel

New files in `apps/trade-checker/ui/`:

| File | Purpose |
| --- | --- |
| `simulator-panel.tsx` | `SimulatorPanel` (decides prompt or results) and `SimulatorResults` (holds the hooks). |
| `sim-inputs.ts` | `readCount(text)`: `parseAnswer` from `skeleton`, returning the number or `NaN`. Bengali digits become 0-9 inside `parseAnswer`. |

The section wrapper is rendered by `TradeApp`, like the other sections:

```tsx
<section className="trade-sim-section" aria-labelledby="trade-sim-title">
  <h2 id="trade-sim-title">{t("trade.app.section.simulator")}</h2>
  <SimulatorPanel ... />
</section>
```

Props of `SimulatorPanel`:

```ts
interface SimulatorPanelProps {
  readonly analysis: ReadyAnalysis;        // kind "ready"
  readonly tradesText: string;             // form.simTrades
  readonly streakText: string;             // form.simStreak
  readonly seedCounter: number;            // form.seedCounter
  readonly dispatch: Dispatch<FormAction>;
  readonly disabled: boolean;              // started
  readonly currencySymbol: string;         // t(CURRENCY_KEY[profile])
  readonly fmt: Formatter;
  readonly t: (key: string) => string;
}
```

Behaviour:

- Edge_Ready is `analysis.edge.status === "ok" && analysis.winRateError === null`. When it does not hold, `SimulatorPanel` renders only `<p className="trade-sim-prompt">{t("trade.sim.prompt")}</p>`. It renders no input, no button, and no `fieldset`. The class is not `trade-field-error`, so `ui-edge.test.tsx` still counts the right elements (Requirement 7.2, 7.5, 12.4).
- When it holds, `SimulatorResults` renders the intro, two `NumberField`s (labels `trade.sim.field.trades` and `trade.sim.field.streak`), a `Button` from `skeleton/react` labelled `trade.sim.run-again`, the results, and the four assumption texts. The four assumption keys are `trade.sim.assumption-independent`, `trade.sim.assumption-fixed-size`, `trade.edge.assumption-typed` (reused), and `trade.sim.assumption-win-rate-step`.
- The two fields and the button get `disabled={disabled}`. This is the same as the win-rate input and does not use a fieldset (Requirement 8.1). The input boxes are not masked.
- Edits dispatch `{ type: "edit", field: "simTrades" | "simStreak", text }`. The button dispatches `{ type: "run-again" }`.
- `NumberField` gives the label, `aria-invalid`, and `aria-describedby` (Requirement 6.9).
- Errors: `validateSimInput(readCount(tradesText), readCount(streakText))`. For `sim:trades-invalid` the text is `fillTemplate(t(simRuleKey(code)), { max: displayNumber(MAX_TRADES_PER_RUN, 0) })`. The `{max}` value uses `displayNumber` directly, as the warnings panel does for thresholds. For `sim:streak-invalid` the text is `t(simRuleKey(code))`. While any error exists, no result is rendered, and the rest of the page is unchanged.

### How the figures are built and shown

Each text is `fillTemplate(t(key), values)`, with `fillTemplate` from `../src/learn/templates` (the warnings panel does the same). Every number goes through `fmt`.

| Key | Values |
| --- | --- |
| `trade.sim.result.median` | `streak`: `fmt(median, 0)` |
| `trade.sim.result.high` | `streak`: `fmt(high, 0)` |
| `trade.sim.result.longest` | `streak`: `fmt(max, 0)` |
| `trade.sim.result.chance` | `share`: `fmt(hitShare, 1)`, `length`: `fmt(checkLength, 0)` |
| `trade.sim.result.loss` | `streak`: `fmt(high, 0)`, `amount`: see below, `percent`: `fmt(lossPercent, 2)` |
| `trade.sim.runs-note` | `runs`: `fmt(RUN_COUNT, 0)` |

**How `{amount}` is built (Requirement 5.6, 5.10, 8).** `amount = currencySymbol + fmt(streakLoss, 2)`. The symbol comes from the `currencySymbol` prop, which `TradeApp` fills with `t(CURRENCY_KEY[profile])` (the text of `trade.currency.inr` or `trade.currency.usd`), exactly as for `OutputsPanel`, `ChargesTable`, and `EdgePanel`. `CURRENCY_SYMBOL` is not used. The symbol and the number are joined with nothing between them, for example the symbol, then the digits. The existing panels show the symbol in one `<span className="trade-currency">` and the number in another `<span className="trade-number">`. A single `{amount}` placeholder lives inside one translated sentence, so the two parts are joined as text here.

**What `{amount}` shows while learning mode hides numbers.** `fmt` returns the text of `trade.learn.hidden` when the display text of the number is in the hidden set. The symbol is added around it, so the user sees the symbol followed by the hidden label. This is what the existing panels show too: they keep the symbol span and replace only the number span. The panel never checks for the hidden label itself. The same holds for every other figure: it is the Formatter that hides a number, as `createFormatter` already does (Requirement 8.3, 8.4). The hidden set holds the display text of unresolved step answers, so a streak count such as `5` is hidden when it equals an unresolved answer text. This is the existing behaviour and is not changed.

### Reuse of the Streak_List (Requirement 13)

The cache lives in the Simulator_Panel, inside `SimulatorResults`, as `useMemo`:

```ts
const winBp = winBasisPoints(analysis.trade.winRate as number); // percent, checked 0..100
const seed = seedFor(seedCounter);
const list = useMemo(
  () => (inputsValid ? simulateStreaks(winBp, trades, RUN_COUNT, seed) : null),
  [inputsValid, winBp, trades, seed],
);
```

- The cache key is the three numbers `winBp`, `trades`, `seed`. `inputsValid` is a boolean in the key so that no call is made while an error exists (13.6).
- Check_Length, the account, prices, the market, and warning settings are not in the key, so a change of any of them does not call `simulateStreaks` (13.2). The language is not in the key either (13.4).
- The sorted ranks are derived by `summarise(list)` in a second `useMemo` keyed on `list`. `hitShare`, `streakLoss`, and `streakLossPercent` run in render from the list and the current page values (`analysis.position.netStopLoss`, `analysis.trade.account`, Check_Length), so each figure follows an input change at once with no new simulation (13.5).
- Where `winBp`, `trades`, or `seed` changes, the memo callback runs once (13.3).
- `SimulatorResults` is a separate component from `SimulatorPanel` so that the hook is not behind the Edge_Ready branch.
- The cache is dropped when the panel unmounts, that is, when Edge_Ready stops holding or the analysis stops being `ready`. Returning to the same combination then costs one new call. This is a limit of the design, and the requirement does not cover it (see "Timing" for the cost). React documents `useMemo` as a performance hint, not a promise, so a call count above the stated count is possible in principle. In the tested React setup the count is exact.

**How the call-count test hooks in (Requirement 13.7, 13.8).** `SimulatorResults` imports and calls `simulateStreaks` directly from `../src/simulator/simulate`. It does not call it through a helper in the same module, because a `vi.mock` wrapper would not see a call made inside the mocked module. The test mocks that module id and wraps the real export:

```ts
vi.mock("../../apps/trade-checker/src/simulator/simulate", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../apps/trade-checker/src/simulator/simulate")>();
  return { ...real, simulateStreaks: vi.fn(real.simulateStreaks) };
});
```

The test renders `TradeApp` with `render` (no `StrictMode`) and reads `vi.mocked(simulateStreaks).mock.calls.length` after each step. `main.tsx` uses `StrictMode`, and in development React calls a `useMemo` callback twice. This is why the count test must not use `StrictMode`. The count in a development browser can be double and is not a defect. If the mock proves unreliable, the fallback is an optional prop `onSimulate?: () => void` that the panel calls inside the memo callback. This fallback is not built. It is not known yet whether `vi.mock` works on this module path with the Vitest version in the repository, because no test was run (Requirement 13.8).

### State in FormState and TradeApp (S4)

`apps/trade-checker/ui/form-state.ts` gets three fields and one action:

```ts
export interface FormState {
  // existing fields unchanged ...
  readonly simTrades: string;     // starts String(DEFAULT_TRADES_PER_RUN), "100"
  readonly simStreak: string;     // starts String(DEFAULT_CHECK_LENGTH), "5"
  readonly seedCounter: number;   // starts 0
  readonly touched: boolean;
}

export type TextField = /* existing */ | "simTrades" | "simStreak";

export type FormAction = /* existing */ | { readonly type: "run-again" };
```

Reducer:

- `edit` of `simTrades` or `simStreak` goes through the existing `edit` branch, so `touched` becomes true. This meets Requirement 6.11 (a typed change counts as an input change).
- `run-again` returns `{ ...state, seedCounter: state.seedCounter + 1 }` and leaves `touched` unchanged (Requirement 6.11).
- `reset` returns `initialForm()`, which sets both texts to their starting values and `seedCounter` to 0 (Requirement 6.12).
- `language` returns the same state, so the Seed_Counter and both texts survive a language change (Requirement 7.11).

`initialForm()` imports the two defaults from `../src/simulator/constants`.

`apps/trade-checker/ui/trade-app.tsx` mounts the panel after the Edge check section and before `LearnPanel`:

```tsx
{analysis.kind === "ready" ? (
  <section className="trade-edge-section" ...>...</section>
) : null}
{analysis.kind === "ready" ? (
  <section className="trade-sim-section" aria-labelledby="trade-sim-title">
    <h2 id="trade-sim-title">{t("trade.app.section.simulator")}</h2>
    <SimulatorPanel
      analysis={analysis}
      tradesText={form.simTrades}
      streakText={form.simStreak}
      seedCounter={form.seedCounter}
      dispatch={dispatch}
      disabled={started}
      currencySymbol={t(CURRENCY_KEY[analysis.trade.profile])}
      fmt={fmt}
      t={t}
    />
  </section>
) : null}
<LearnPanel ... />
```

The DOM order is then `.trade-edge-section`, `.trade-sim-section`, `.trade-learn-section` (Requirement 7.4). For an `invalid` or `zero-shares` analysis no section is rendered (Requirement 7.3).

`TradeApp` already recomputes `analyseTrade(toRaw(form))` whenever `form` changes. This now also happens on "Run again" and on edits of the two simulator texts. `analysisKey(analysis)` does not change for them, so the Lesson_Engine is not rebuilt and the learning problem does not change (Requirement 7.12). The extra `analyseTrade` call is a small pure calculation. It is not the simulation, and Requirement 13 counts only `simulateStreaks`.

## Data Models

```ts
type WinBasisPoints = number;          // whole number 0..10000
type Seed = number;                    // whole number 0..4294967294
type StreakList = readonly number[];   // length RUN_COUNT; each value 0..tradesPerRun

interface SimErrorShape { readonly code: "sim:trades-invalid" | "sim:streak-invalid" }

interface SimFigures {
  readonly median: number;             // value at rank 1000 of 2000
  readonly high: number;               // value at rank 1900 of 2000
  readonly max: number;
  readonly hitShare: number;           // percent, unrounded
  readonly streakLoss: number;         // high × netStopLoss, unrounded
  readonly streakLossPercent: number;  // streakLoss ÷ account × 100, unrounded
}
```

Formulas, each traceable to inputs (Requirement 5.11):

- `Longest_Streak(run)` = the greatest count of consecutive trades with `state % 10000 >= winBasisPoints` in that run.
- `Median_Streak` = sorted list at rank `ceil(50 × R ÷ 100)`. `High_Streak` = sorted list at rank `ceil(95 × R ÷ 100)`.
- `Hit_Share` = hits × 100 ÷ R, where hits counts runs with a streak of at least `checkLength`.
- `Streak_Loss` = `High_Streak × netStopLoss`.
- `Streak_Loss_Percent` = `Streak_Loss ÷ account × 100`.

Hand-worked cases for the tests (all numbers avoid the rejected rate values of Requirement 1.5):

- Nearest rank, 10 runs, sorted 0, 1, 1, 2, 2, 3, 3, 4, 5, 9: rank for 50 is ceil(500 ÷ 100) = 5, value 2. Rank for 95 is ceil(950 ÷ 100) = ceil(9.5) = 10, value 9. In integers: 950 + 99 = 1049, 1049 % 100 = 49, (1049 − 49) ÷ 100 = 10.
- Figures with 10 runs, Check_Length 3, Net_Stop_Loss 50, Account 10000: hits are the values at least 3, which are 3, 3, 4, 5, 9, so 5 hits, Hit_Share = 5 × 100 ÷ 10 = 50. High_Streak 9, Streak_Loss = 9 × 50 = 450, Streak_Loss_Percent = 450 ÷ 10000 × 100 = 4.5. Displayed through `displayNumber`: "50.0" (1 decimal), "450.00", "4.50".
- Oracle: n 3, k 2, win 50% gives 3 ÷ 8 = 0.375, because LLL, LLW, and WLL are the three of eight equally likely sequences with a run of at least two losses.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The universal criteria are the bounds of the Longest_Streak, the range of the Hit_Share, the order of the percentile figures, and the behaviour of the Hit_Share as Check_Length rises. These are the five items of Requirement 11.9. Equal results for equal arguments are covered by an example test with two calls and by the full-size example, because one fixed call pair already shows it for a pure function. Nothing was merged away: each of the five proves something the others do not.

### Property 1: Longest_Streak is within bounds

*For any* Win_Basis_Points from 0 to 10000, Trades_Per_Run from 1 to 200, Run_Count from 1 to 100, and Seed, every value returned by `simulateStreaks` is a whole number from 0 up to Trades_Per_Run, and the list has Run_Count entries.

**Validates: Requirements 3.1, 3.3, 3.4**

### Property 2: Hit_Share is a percent

*For any* list of Longest_Streak values returned by `simulateStreaks` and any Check_Length from 1 to Trades_Per_Run, `hitShare` is from 0 to 100.

**Validates: Requirements 5.4, 5.5**

### Property 3: High_Streak is at least Median_Streak

*For any* list of Longest_Streak values returned by `simulateStreaks`, the value at the rank for HIGH_PERCENT is greater than or equal to the value at the rank for MEDIAN_PERCENT.

**Validates: Requirements 4.2, 4.3, 4.4**

### Property 4: Max_Streak is at least High_Streak

*For any* list of Longest_Streak values returned by `simulateStreaks`, Max_Streak is greater than or equal to High_Streak.

**Validates: Requirements 4.4, 5.2, 5.3**

### Property 5: Hit_Share does not rise when Check_Length rises

*For any* Win_Basis_Points, Trades_Per_Run, Run_Count, and Seed, and any two Check_Length values `a` and `b` with `a` less than or equal to `b`, `hitShare(list, a)` is greater than or equal to `hitShare(list, b)`, where `list` is the same list in both calls.

**Validates: Requirements 5.4, 5.5**

**Requirement 13 and the other criteria (example tests).** These are checked by example tests, not by generated inputs, because each needs one fixed sequence of edits in a rendered app, or one hand-worked number:

- The number of `simulateStreaks` calls follows Requirement 13.7: one after the first ready render; none after a change of account size, stop, target, or Check_Length; none after a language change; one more after a change of the win rate; one more after a change of Trades_Per_Run; one more after "Run again". No call while Edge_Ready does not hold or an input error exists.
- The oracle comparison, the percentile hand case, the win-rate step cases, the generator checks, and the validation table.

## Error Handling

| Situation | Where | What happens |
| --- | --- | --- |
| Trades_Per_Run empty, not a number, not whole, below 1, or above 1000 | `validateSimInput` | `sim:trades-invalid`. The panel shows the text of `trade.sim.rule.trades-invalid` with `{max}` set to 1000 next to the input. No result. |
| Check_Length empty, not a number, not whole, below 1, or above Trades_Per_Run | `validateSimInput` | `sim:streak-invalid`. The panel shows the text of `trade.sim.rule.streak-invalid`. No result. |
| Both inputs invalid | `validateSimInput` | The list is `[trades, streak]` in that order. When Trades_Per_Run is invalid, the streak error is reported only when Check_Length is not a whole number of at least 1. |
| Win rate empty or invalid | `SimulatorPanel` | Edge_Ready is false. The prompt is shown. Nothing is simulated. |
| Position invalid or zero shares | `TradeApp` | No simulator section. |
| `simulateStreaks` called with a bad argument | `simulate.ts` | Throws `RangeError("sim:argument-invalid")`. Not reachable from the panel. |
| `valueAtPercent` on an empty list | `percentile.ts` | Throws `RangeError("sim:empty-list")`. Not reachable from the panel. |
| Learning problem started | `SimulatorResults` | The two inputs and the button are disabled. Numbers that match an unresolved answer show the hidden label. |

No error code is added to `RuleErrorCode`, and no key is added under `trade.rule.` (Requirement 1.7).

## Simulation cost

Measured with a throwaway script in the temp folder (nothing written into the repository), copying the intended algorithm: xorshift32, integer-only, one step per trade, `state % 10000 < winBasisPoints`, a running losing count per Run. Case: 2000 Runs of 1000 trades, that is 2000000 steps, Win_Basis_Points 5000, after one warm-up call.

- Seven timed calls took 18.6, 18.9, 19.1, 20.0, 19.8, 23.5, and 30.0 milliseconds.
- This was run in Node (the version printed was v26.13.1), on the development machine, not in a browser. The time in a browser is not measured. A browser's JavaScript engine is in the same family and the loop is plain integer arithmetic, so the same order of size is expected. That is a guess.
- The largest case is the worst case. Typing in Trades_Per_Run runs the simulation after each keystroke, with at most 1000 trades. A value of 100 trades is about a tenth of the full cost.
- The call runs on the main thread and takes tens of milliseconds, so the design uses no timer, no worker, and no asynchronous call (Requirement 3.8). Sliders and other inputs do not call it again (Requirement 13).

The same script checked the logic of the design against the exact oracle for the four cases of Requirement 11.3 and the case n 3, k 2, using Seed counter 0: the simulated Hit_Share was within 1.4 standard errors of the oracle for the four cases (z = 0.22, −0.39, 1.37, 0.19), and −1.94 for the small case with n 3. This is a sanity check of the algorithm, not the test.

## Testing Strategy

Property-based testing applies to the Simulator_Logic. It is pure, the input space is large, and universal bounds and orderings hold. It does not apply to the panel, the key lists, the scans, or the call count. These use example tests, scans, and a mock-based test.

### Property tests (Requirement 11.9)

- Library: the seeded `makeRng` from `tests/trade-checker/helpers/rng.ts` draws the inputs. It is used only in tests. No property-testing library is added, because Requirement 12.7 allows no new dependency. `makeRng` is not implemented again.
- Each of Properties 1 to 5 is one test with 2000 cases, `{ timeout: 120_000 }`, Run_Count at most 100, and Trades_Per_Run at most 200.
- Each test carries the tag comment `Feature: trade-simulator, Property N: <title>`, with the property text.
- Each test asserts that every branch was reached at least once: Win_Basis_Points 0, Win_Basis_Points 10000, a value strictly between, Trades_Per_Run 1, Check_Length equal to Trades_Per_Run, and Check_Length below Trades_Per_Run.
- The 2000 cases times 100 Runs times up to 200 trades is up to 40000000 steps for one property in the worst case, which is 20 times the 2000000 steps timed above. At about 19 milliseconds per 2000000 steps that is roughly 0.4 seconds in Node, well under the timeout. This is an estimate and was not run as a test.

### Example and edge tests

| Test file | What it checks |
| --- | --- |
| `sim-generator.test.ts` | Seed 0 gives state 1 and a first state of 270369 (working in a comment). 100000 steps never give 0. The same Seed gives the same first 1000 values. `seedFor` gives different Seeds for counters 0 to 1000. The modulo-bias residue counts and the bound of 4.59 × 10⁻⁷, computed in closed form and never by looping over the 4294967295 states: 4294967295 = 429496 × 10000 + 7295, so residue 0 has 429496 states, residues 1 to 7295 have 429497 states, and residues 7296 to 9999 have 429496 states, and the test checks that these counts add up to 4294967295. The bound is read from those counts, with the working in a comment. Win rule: 0 never wins and 10000 always wins on 100000 draws. |
| `sim-run.test.ts` | Win rate 0 gives Trades_Per_Run in every Run; win rate 100 gives 0. Trades_Per_Run 1 gives values 0 or 1 only. A small case replayed by hand in the test checks the stream order (Requirement 2.6). Same arguments give equal results; different Seeds give different lists. One full-size example: Run_Count 2000, Trades_Per_Run 1000, 2000 values from 0 to 1000, equal on two calls. `winBasisPoints`: 55.559 gives 5555, 40 gives 4000, 100 gives 10000, 0 gives 0. Every two-decimal text from 0.00 to 100.00 (10001 values), read through `parseAnswer` and then `winBasisPoints`, gives the whole number made by removing the decimal point. Very small values, written in the test as strings and read through `parseAnswer`: `"0.0000001"` (which JavaScript prints as `1e-7`) and `"0.00001"` give 0, because they are below one step of one hundredth of a percent. The test literals are strings, so the rate-literal scan, which strips string bodies, does not read them. Written as numbers they would still pass, because neither equals a rejected rate value (the rejected 0.0001 is a different value from 0.00001). |
| `sim-percentile.test.ts` | The 10-Run hand case (rank 5 gives 2, rank 10 gives 9). An unsorted input of the same values gives the same result and is not changed. Ranks 1000 and 1900 at 2000 Runs. `MEDIAN_PERCENT` is 50 and `HIGH_PERCENT` is 95, with the comment about the keys `trade.sim.result.median` and `trade.sim.result.high`. The hand-worked figures (Hit_Share 50, Streak_Loss 450, percent 4.5) as `displayNumber` strings. |
| `sim-oracle.test.ts` | The oracle on n 3, k 2, win 50% (0.375, with the working), n 1, k 1, and k equal to n. Simulated Hit_Share against the oracle for the four cases of Requirement 11.3 with Run_Count 2000 and a tolerance of 4 standard errors, with the working in a comment. The expected values are computed by the oracle, not written as constants. The edge cases of Requirement 11.5. |
| `sim-validate.test.ts` | One bad input per code: 0, 1001, 2.5, and a non-number for `sim:trades-invalid`; 0, a value above Trades_Per_Run, and 2.5 for `sim:streak-invalid`. The list order. No entry for a valid pair. |
| `sim-keys.test.ts` | The checks of Requirement 10.7 on `SIM_KEYS` and the two JSON catalogues, and `simRuleKey`. |
| `ui-simulator.test.tsx` | Starts with `// @vitest-environment jsdom`. Covers the cases of Requirement 11.13, the learn lock and the hidden Formatter (Requirement 8.6, 8.7), and the call count above. Bengali digits typed into the two inputs are read as 0-9. |

`tests/trade-checker/helpers/streak-oracle.ts` exports `exactStreakChance(n, k, w)`: a dynamic program over the current losing-run length, with states 0 to k − 1 and an absorbing state at k. It uses no randomness and does not import the Simulator_Logic.

The test for "Run again" picks a fixed case (for example win rate 40, 100 trades, Check_Length 5) and compares figures for counter 0 and counter 1. Two Seeds can give the same displayed figures by chance. The case must be one whose figures differ, found when the test is written, and the test also asserts that `simulateStreaks` was called once more. That the chosen case differs is a guess until the test is run.

### Scans and rate literals

The existing scans read the new files without any change to the scans:

- `rate-literals.test.ts` strips comments and string bodies with `strip` before it looks for number literals. Template literals are treated as strings as a whole, so a number inside `${...}` is not scanned either. It reads every number literal in code, including exponent forms such as `1e-1`, underscore forms such as `120_000`, and BigInt suffixes, and it compares by value. A hexadecimal literal is not matched by its token pattern. Therefore comments are not read by the rate-literal scan. Code and tests nevertheless avoid every rejected value as a code literal: the step is written as `10000` and the scale as `100`; the tolerance uses a multiplier of 4 standard errors; and hand-worked test numbers are chosen away from 0.1, 0.001, 0.00307, 0.0001, 18, 0.015, 15.34, 20.6, 0.01, 0.000195, and 9.79. Where one of these must be named, it goes in a comment or a string.
- Other scans do read raw text. `source-scan.test.ts` and `ui-source-scan.test.ts` look for `TODO` in the whole text, comments included, and `planning-words.test.ts` reads the whole raw text of every file under `apps/trade-checker` and `tests/trade-checker`. New comments therefore avoid `TODO` and any word of the private word list.
- `source-scan.test.ts` rejects any string literal with a letter and a space in `src`, so the Simulator_Logic holds only single-token strings (error codes such as `sim:trades-invalid`).
- `rounding-scan.test.ts` and `source-scan.test.ts` reject `Math.`, `toFixed`, and the other banned calls in `src`. The generator uses shifts and xor, the percentile uses `%` and integer division, and the maximum uses a loop.
- `ui-source-scan.test.ts` rejects JSX text, inline styles, `Math.`, and the banned calls in `ui`. The panel has no JSX text. It uses `t(...)`.

## Existing files that change

| File | Change | Test impact |
| --- | --- | --- |
| `apps/trade-checker/ui/trade-app.tsx` | Import `SimulatorPanel`. Mount the simulator section between `.trade-edge-section` and `LearnPanel`. | `ui-example-a11y.test.tsx` checks the order of nine sections by selector. It stays true because the new section sits between two of them and has its own class. `ui-inputs.test.tsx` counts controls with the Starting_Example loaded (win rate empty). It stays true because the panel renders no control then. It also counts one `fieldset`, which stays true. `ui-edge.test.tsx` counts `.trade-field-error`. It stays true because the prompt uses `.trade-sim-prompt`. |
| `apps/trade-checker/ui/form-state.ts` | Add `simTrades`, `simStreak`, `seedCounter`, the two `TextField` values, and the `run-again` action. | `ui-form-state.test.tsx` compares with `toEqual(initialForm())` and spreads `initialForm()`, so it stays true. `ui-learn-hiding.test.tsx` spreads `initialForm()` too. The example reset restores the new fields because `reset` returns `initialForm()`. |
| `apps/trade-checker/ui/trade-checker.css` | Add the styles for `.trade-sim-section`, `.trade-sim-prompt`, and the panel, with `--hh-*` properties only. No animation or transition is planned, so no new reduced-motion rule is needed. | `ui-css.test.ts` stays true: it needs the existing reduced-motion block, no `order`, and no `-reverse`. |
| `apps/trade-checker/i18n/en.json` and `apps/trade-checker/i18n/bn.json` | Add the 17 entries of `SIM_KEYS` from the Content_Pack (Bengali with `needs-review`). This design does not edit them. | `catalogues.test.ts` and `trade-keys.test.ts` read `COST_KEYS` and `TRADE_UI_KEYS` only. They stay true. `advice-phrases.test.ts` scans the new English texts. |

The keys must be added in the same step that mounts the panel. Without them, `translate` throws `MissingTranslationError` for the first simulator key and every test that renders `TradeApp` with a ready analysis fails.

New files: the folder `apps/trade-checker/src/simulator/` (nine files), `apps/trade-checker/src/sim-keys.ts`, `apps/trade-checker/ui/simulator-panel.tsx`, `apps/trade-checker/ui/sim-inputs.ts`, `tests/trade-checker/helpers/streak-oracle.ts`, and the seven test files of Requirement 11.15.

Not changed: `apps/trade-checker/src/index.ts` (no new export, so the rounding helpers stay unexported), `apps/trade-checker/src/trade-keys.ts`, `apps/trade-checker/src/keys.ts`, `apps/trade-checker/tsconfig.json`, the Vitest config, `tests/tsconfig.json`, `tests/helpers/scan.ts`, `tests/helpers/app-scan.ts`, `tests/trade-checker/keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, `tests/trade-checker/helpers/rng.ts`, and anything under `skeleton/` or `apps/physics`.

## Guesses and items not run

- Not run: the full test suite, the type check, and `vi.mock` on `simulate.ts`. No source or test file was written.
- Guess: the browser timing is the same order of size as the Node timing.
- Guess: the "Run again" test case whose figures differ between counter 0 and counter 1 has to be found when the test is written.
- Guess: no debounce is needed on typing in Trades_Per_Run.
- Checked once in a throwaway script, not yet in a repository test: that `floorCents(toDecimal(p))` gives the intended step for every two-decimal p from 0.00 to 100.00. Values with more than two decimals were checked on the hand cases and the small values only.
- The full-period claim for the triple 13, 17, 5 comes from the published description of xorshift32. It was not recomputed here. The design depends on it only for the largest run of 2000000 steps. The never-zero property does not depend on the period: it follows from the map being invertible.
