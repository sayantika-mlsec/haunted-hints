# Design Document

## Overview

The reference look is one shared Shell (header row, two-column body, bottom scene strip) that both apps slot their existing content into. Almost everything in the mockups already exists: the candle row, the hint ghost, `PractisePanel`, the Trade checker panels, the simulator engine, the bats and the moon. This design extends those pieces in place. It adds new shared files only for the Shell, the scene strip and a shared stylesheet, and it adds a sound folder outside `skeleton/src`.

All sixteen earlier open points are settled. They are recorded under Resolved Decisions, together with the code fact behind each answer. Two of those facts were checked against the code as stop conditions. The result is under Verification Results: the font import is clear (with one placement rule), and the sound folder is clear, because the apps reach it through a fourth package export, `./tones`.

## Reuse Table

Each row says whether the item exists and what happens to it. Test names are the existing tests that read the file. "Stay green" means the test is not edited and still passes.

| Item | Disposition |
|---|---|
| Palette values (`ui.css`, `theme.css` fallbacks, `physics.css`, `trade-checker.css`) | exists, reuse as is. Every existing value is kept. No existing palette test changes: `tests/ui-css.test.ts`, `tests/theme-contrast.test.ts`, `tests/physics/theme-css.test.ts` and `tests/trade-checker/ui-css.test.ts` stay green. |
| New variables: correct `#7ee0b5`, wrong `#ff6b5b`, heading font | new, in `skeleton/theme.css` only (on the `.hh-root` rule). Variable names: `--hh-color-correct`, `--hh-color-wrong`, `--hh-font-family-heading`. `ui.css` is not edited, so the fifteen-variable assertion of `tests/ui-css.test.ts` and the "fifteen shared and five extra" assertion of `tests/physics/theme-css.test.ts` stay green. The apps do not redefine the new variables. |
| New contrast test | new file `tests/theme-new-colours.test.ts`. It computes the correct colour and the wrong colour against the panel colour with the WCAG 2.x formula from the six-digit values, and carries one hand-worked example in a comment. No existing contrast test changes. |
| Fonts: `@fontsource` packages for Space Grotesk and Inter | new dependency, declared in the root `package.json` (see Verification Results), imported from each app entry file: `apps/physics/src/main.tsx` and `apps/trade-checker/ui/main.tsx`. Not imported from `theme.css`. Those two entry files are the only app files that change for fonts. |
| Sound folder | new folder `skeleton/tones/`, outside `skeleton/src`, with the Web Audio code and an `index.ts`. It is imported by package name as `skeleton/tones` through the fourth `exports` entry, so no alias, no tsconfig edit and no Vitest config edit is needed. See Verification Results. |
| Mute button | new, app code: `apps/physics/src/` and `apps/trade-checker/ui/`, one small component in each app, built on the existing `Button`. |
| Package exports | exists, must change: `skeleton/package.json` gains a fourth `exports` entry, `"./tones": "./tones/index.ts"`, in task 1.3 with the Shell change. Test touched: `tests/ui-entry.test.ts` (see the next row). |
| Shell | new file `skeleton/src/ui/shell.tsx`: Header, Body (Stage and Card) and Scene_Strip as slots, mounted inside the existing `AppRoot`. |
| Shell components export | exists, must change: `skeleton/src/ui/index.ts` adds the runtime export `Shell`. The only test file edited in the whole spec is `tests/ui-entry.test.ts`, with two edits, both in task 1.3: `Shell` is added to the `expected` runtime list (12 names), and the exports assertion changes from three mappings to four (the three existing plus `./tones`), including its length check. No other existing test pins the skeleton exports. |
| Shared stylesheet | new file `skeleton/shell.css` (layout, scene strip images, drifting fog `@keyframes` with its reduced-motion off rule, lantern flame flicker if any). Reached by the alias route of `skeleton/theme.css`: one alias line in each app's `vite.config.ts`, one import line in each entry file. Only new `hh-` classes. |
| Scene_Strip | new, inside `shell.tsx` (decorative `aria-hidden` element, gated by a `house` prop for Physics) and `shell.css`. |
| Haunted house | new, part of the Scene_Strip, shown only when the Physics app sets the prop. |
| Spider | new, app-local: `apps/physics/src/stage/`. |
| Ghost to lantern | exists, artwork-only replacement. Class names `hh-ghost` and `hh-ghost--1` to `hh-ghost--3`, the file `skeleton/src/ui/hint-ghost.tsx` and `boundGhostLevel` are all kept. Only the three `background-image` data images in `skeleton/theme.css` change, keeping flat fills, no text and `fill-opacity` rising 0.33, 0.66 and 1. No ghost test changes: `tests/theme-ghost.test.tsx`, `tests/theme-static.test.tsx`, `tests/hint-stack.test.tsx` and `tests/theme-bounds.test.ts` stay green. A flame flicker, if used, goes in `shell.css` because `theme.css` is pinned to one `@keyframes`. |
| Candle size | exists, must change: `skeleton/theme.css`, `.hh-candle` width and height (1.25rem by 2.25rem today). No existing test reads these values (`tests/theme-candles.test.tsx` checks counts and order). Stays green. "Each candle larger than the earlier one" is done by size rules in `shell.css` or `theme.css` on the existing candle classes, not by new markup. |
| CandleRow | exists, reuse as is: `skeleton/src/ui/candle-row.tsx` and `boundBlownOut` unchanged. |
| Bats | exists, must change: `skeleton/theme.css`, `.hh-root::after` `z-index` goes from `-1` to a positive value so the bats draw above the content. Count, 60-second drift, opacity 0.4 and `pointer-events: none` stay, so `tests/theme-contrast.test.ts` and `tests/theme-static.test.tsx` stay green. |
| Backdrop moon, cobwebs, mist | exists, reuse as is (`.hh-root::before`). The moon stays the only moon. The mist is the static fog base of the Scene_Strip. |
| Pumpkin | exists, reuse as is: `.hh-pumpkin::before` in `theme.css`, used at larger sizes in the Scene_Strip by a size rule only. |
| Content column width | exists, must change in effect: the Shell Body is wider than 48rem. Done in `shell.css` (the Shell sets its own width inside `.hh-root`). `.hh-root` max-width of `theme.css` is not pinned by any test. |
| PractisePanel | exists, must change: `skeleton/src/ui/practise-panel.tsx` and `practise-parts.tsx` keep their DOM order. The empty feedback and result regions lose border, background and padding while empty (CSS only, in `shell.css`; the `ui.css` rules are not edited). Tests touching it: `tests/ui-practise.test.tsx`, `tests/ui-screens.test.tsx`, `tests/hint-stack.test.tsx` stay green because the regions stay in the document. |
| AppRoot | exists, reuse as is. |
| Phase screens | exists, reuse as is. |
| Button | exists, reuse as is. It is the base of every Details_Button, tab and the Mute_Button. |
| LanguageToggle | exists, reuse as is, placed inside the Header slot. |
| Physics bulbs and circuit | exists, reuse as is. The glass globe and screw base come from the existing `hh-bulb__*` rules in `apps/physics/src/physics.css`. Circuit `max-width` of 26rem stays (`tests/physics/label-fit.test.ts`). If the Stage needs more, Requirement 17 criterion 9 applies and work stops. |
| Physics progress strip | new, app-local: `apps/physics/src/`, reads the engine phase. |
| Physics Stage wrapper (caption, status line) | new, app-local: `apps/physics/src/stage/`. |
| Physics Card (Problem X of Y) | exists, must change in app code: `apps/physics/src/app.tsx` derives X and Y. The shared `PractisePanel` is not changed for this. |
| Physics Assumptions | exists, reuse as is. The Circuit_Note and assumption texts stay always visible. There is no Details_Button in Physics, and the `tests/physics/content-assumptions.test.tsx` and `tests/physics/visual-theme.test.tsx` checks stay green. |
| Trade tabs | new, app-local: `apps/trade-checker/ui/tabs.tsx`. Not exported from `skeleton/react`. |
| Market toggle and Stock/ETF chips | new, app-local: `apps/trade-checker/ui/market-toggle.tsx`. |
| Details_Button | new, app-local: `apps/trade-checker/ui/details-button.tsx`, built on `Button`. |
| Tiles, price ladder, checks list | new, app-local: `apps/trade-checker/ui/tiles.tsx`, `price-ladder.tsx`, `checks-list.tsx`. |
| Tombstones | exists, must change in place: `apps/trade-checker/ui/warnings-panel.tsx` and `trade-checker.css`. The list already renders fired warnings only, in `WARNING_IDS` order, so the first item is the main warning. A verdict line is added above it. |
| Simulator panel | exists, must change: `apps/trade-checker/ui/simulator-panel.tsx` (money win and loss sizes, four tiles, verdict, "At least 1 run in 20 ..." line, Runs as plain text 2000). No change under `apps/trade-checker/src/`. Tests: `tests/trade-checker/ui-simulator.test.tsx` and `ui-sim-form-state.test.tsx` stay green because the inputs, validation and disabled state are kept. |
| Streak histogram | new, app-local: `apps/trade-checker/ui/streak-histogram.tsx`, built from the existing Streak_List. |
| Learning mode | exists, reuse as is: `learn-panel.tsx` and `src/learn/*` unchanged. |
| Trade checker page | exists, must change: `apps/trade-checker/ui/trade-app.tsx` mounts the Shell with tabs. Panels are reused, not copied. Tests: `tests/trade-checker/ui-shell.test.tsx` (no storage use) and the other `ui-*.test.tsx` files stay green. |
| i18n keys | new, in `apps/physics/i18n/{en,bn}.json` as `physics.*` and `apps/trade-checker/i18n/{en,bn}.json` as `trade.*`. No new `ui.` key. `tests/ui-keys.test.ts` stays green. Bengali entries are edited only with the editor tool. |
| Bug A fix | new logic in `apps/trade-checker/src/` (a flag or code, no sentence) and a Trade_UI branch. |
| Bug B fix | exists, must change: `apps/trade-checker/ui/outputs-panel.tsx`, `charges-table.tsx` and `break-even-panel.tsx` (and any other panel that writes the currency span). |

Removed from the earlier table, because the answers drop them: the header half-moon, the palette change, the palette part of `ui.css`, the account-band chart, the deepest-drop tiles and the Physics Assumptions details button.

## Architecture

The product stays a static, client-only build with no backend. The change is at the presentation layer. A shared `Shell` component wraps the content each app already renders, replacing today's flat stack of sections. `AppRoot` keeps the single `.hh-root` element and the `lang` attribute. The Shell mounts inside it, so the engine and Trade_Logic wiring (`useLessonEngine`, the analysis pipeline) is unchanged.

The Sound_Module is an independent side-effect module. It does not depend on the engine or on Trade_Logic. App code calls it from event handlers.

```mermaid
flowchart TD
  AppRoot --> Shell
  Shell --> Header
  Shell --> Body
  Shell --> SceneStrip
  Header --> AppName[App name, hh-pumpkin]
  Header --> Progress[Progress strip or tabs]
  Header --> Toggles[Language toggle, Mute button]
  Body --> Stage
  Body --> Card
```

## Components and Interfaces

- **Shell (`skeleton/src/ui/shell.tsx`, new)**: props are slots (`title`, `nav`, `toggles`, `stage`, `card`) and a boolean `house` for the Scene_Strip. It holds no app text. It renders the `h1` with `hh-pumpkin`, the Header row, the Body with two labelled regions (Stage first in document order, then Card, no `order` rule), and the Scene_Strip. The file avoids the substrings that the `skeleton/src/ui` scan bans (`bulb`, `light`, `dim`, `sound`, `audio`, `voltage`, `resistance`, `lamp`, `flicker`, `glow`, `color`, `colour`, `volume`, `ohm`), in code and in comments.
- **Scene_Strip (inside the Shell)**: `aria-hidden`, no text, `pointer-events: none`, about 290px tall, behind the Body.
- **Lantern_Helper**: `hint-ghost.tsx` is unchanged. The artwork is in `theme.css`.
- **Mute_Button (app code)**: built on `Button`, text label and icon, `aria-pressed`, 44px tap target. It calls the Sound_Module, held in memory only.
- **Sound_Module (`skeleton/tones/`, new)**: imported as `skeleton/tones`. See Sound Module API.
- **Trade_UI additions**: presentational, app-local. They take already-computed values (`PositionResult`, `WarningResult[]`, simulator output) and format them with the existing `fmt` and `displayNumber`. None adds a formula, except the two ratios named under Trade Tabs.
- **Bug A check**: a pure function in Trade_Logic, `(roundTripTotal, priceRisk) => boolean`, read by a Trade_UI verdict branch.
- **Bug B fix**: an edit to the three existing panels. It skips the currency `<span>` when the formatted value is the hidden-answer placeholder.

## Data Models

No persistent data model is added. New runtime state:

- The Sound_Module muted flag: a boolean in memory, never stored. Not engine state.
- The Streak_List for the histogram: the existing `readonly number[]` returned by `simulateStreaks`. No new engine type.
- Active tab and market toggle: app-local React state in `trade-app.tsx`.
- New catalogue entries use the existing `CatalogueEntry` shape: a string in English, `{ text, review: "needs-review" }` in Bengali.

## Resolved Decisions

Each entry gives the answer and the code fact behind it.

1. **Physics assumptions are always visible; no Details_Button in Physics.** Fact: `tests/physics/content-assumptions.test.tsx` and `visual-theme.test.tsx` require the ideal-battery and constant-resistance texts on Predict, Observe and Practise with no hiding.
2. **The Round-trip cost tile shows the cost if sold at the stop; "% of 1R" is that cost divided by 1R.** Fact: `PositionResult` holds `atStop.roundTripTotal` and `priceRisk` (1R). The figure is `atStop.roundTripTotal / priceRisk x 100`, shown rounded only for display.
3. **The Simulate tab needs no engine work.** Fact: `simulateStreaks` returns the Streak_List; `summarise` gives `median`, `high`, `max`; `figures.ts` gives `hitShare`, `streakLoss`, `streakLossPercent`. The histogram reads the list. The account-band chart and deepest-drop tiles are dropped.
4. **The verdict uses the engine's median and 95th percentile only.** Fact: `summarise` returns `median` (`MEDIAN_PERCENT = 50`) and `high` (`HIGH_PERCENT = 95`), by the nearest-rank rule. No "half the runs hit 8 or more" line is shown.
5. **The Simulate tab shows win and loss sizes in money.** Fact: `netTargetProfit` and `netStopLoss` are money; `streakLoss` takes `netStopLoss`. R figures stay on the Check tab behind the Bug A rule.
6. **The Reward row uses the engine's reward multiple after costs.** Fact: `WarningResult.observed` for `reward-multiple` is `position.rMultiple` (`netTargetProfit / priceRisk`, costs already taken off). The limit shown is `WarningResult.threshold`, the user's own setting (default 2).
7. **The market toggle maps to the three engine market ids.** Fact: `Profile` in `fees/types.ts` is `"us-stock-etf" | "india-stock-delivery" | "india-etf-delivery"` (also listed in `PROFILES`). US $ selects `us-stock-etf`. India ₹ shows a Stock chip (`india-stock-delivery`) and an ETF chip (`india-etf-delivery`). The default profile in `defaults.ts` is `india-stock-delivery`.
8. **Tabs stay selectable while a lesson runs.** Fact: today `trade-app.tsx` keeps every panel mounted and disables inputs while `started` is true. The tabs only choose which panels show. The panels outside the lesson stay disabled and their numbers stay hidden, as today.
9. **The warning sound plays once, on not fired to fired, after a user input event only.** Fact: warnings are recomputed on every render from form state. The trigger compares the previous and new fired state inside the input event handler path, so a render with no new input, and page load, play nothing.
10. **The Sound_Module lives in a folder outside `skeleton/src`, imported as `skeleton/tones` through a fourth package export; the mute state is in memory only.** Fact: the scans of `skeleton/src` and `skeleton/src/ui` do not read `skeleton/tones/`, and the `exports` entry gives apps a package-name import that TypeScript and Vitest both resolve; see Verification Results. The in-memory state keeps `tests/trade-checker/ui-shell.test.tsx` (no storage during render and language switch) green.
11. **Fonts come from `@fontsource` packages.** Fact: no app source scan blocks the import. The `package.json` placement is the open point; see Verification Results.
12. **Existing palette values stay; only correct, wrong and heading font are new, in `theme.css` only.** Fact: `theme-contrast.test.ts` and `physics/theme-css.test.ts` hard-code the current hex values, so a palette change would break them. Adding variables breaks none of them.
13. **New text goes in each app's own Catalogue; no new `ui.` key.** Fact: `tests/ui-keys.test.ts` pins `UI_KEYS` at 30. Shared strings such as the mute label are written twice, once as `physics.*` and once as `trade.*`.
14. **"Problem X of Y" and the lesson subtitle come from app code and app keys.** Fact: `LessonConfig.problems` (`skeleton/src/types.ts`, an array of `ProblemConfig`) and `State.problemId` (`string | null`) exist. X is the index of `state.problemId` in `lesson.problems` plus 1, and Y is `lesson.problems.length`. When `problemId` is null, the counter is not shown. `PractisePanel` today shows only the step counter (`ui.practise.step-label`, `ui.practise.step-of`). `LessonConfig` has no title or topic field, so the subtitle is built from new `physics.*` keys.
15. **This is a separate spec.** It does not amend shared-ui or shared-theme.
16. **Exactly one Existing_Test file changes, with two edits, both in task 1.3: `tests/ui-entry.test.ts`.** Fact: its `expected` list pins the runtime exports of `skeleton/react`, and a separate assertion pins the `skeleton/package.json` exports as exactly three mappings with a length of 3. The list grows by `Shell`, and the assertion changes to four mappings (the three existing plus `./tones`, length 4). The "no new dependency" check in the same file is unaffected, because `exports` is not a dependency section.
17. **The Sound_Module is reached through a fourth `skeleton/package.json` export, `./tones`, pointing at the index file of the sound folder.** The shared exports are four, not three. The entry is added in task 1.3.

## Verification Results

### Stop condition 10: sound folder

- **No scan reads the sound folder: true.** `tests/source-scan.test.ts` walks `skeleton/src/` only. `tests/ui-source-rules.test.ts` walks `skeleton/src/ui/` for the banned terms and `skeleton/src/` for the core rules. The Physics and Trade_UI scans read only their own app folders. `skeleton/tones/` is read by none of them.
- **No tsconfig edit is needed for the folder itself: true.** `skeleton/tsconfig.json` includes `src` and the i18n JSON only, so the folder is not part of the skeleton project itself. It is type-checked as part of each importing app project.
- **The import route from app code is clear: true.** App code imports the module by package name, `skeleton/tones`, through a fourth `exports` entry, `"./tones": "./tones/index.ts"`, added to `skeleton/package.json` in task 1.3 with the Shell change.
  - **Current state, checked.** `skeleton/package.json` holds exactly three `exports` (`.`, `./react`, `./ui.css`). `tests/ui-entry.test.ts` pins them with `toEqual` and a length of 3, and it pins the `skeleton/react` runtime list at 11 names. Its two edits are named in the Reuse Table. No other test pins the skeleton exports.
  - **TypeScript resolves the entry without a tsconfig edit.** `skeleton/tsconfig.json` sets `moduleResolution` to `Bundler`, which reads package `exports`. The app projects extend it, and `tests/tsconfig.json` does too. Imported files are pulled into the importing project, so the `tones` folder needs no `include` entry. The importing projects (the Physics app, the Trade UI folder and the tests) already have the DOM lib, which the Web Audio types need. The Trade_Logic project has no DOM lib, and no Trade_Logic file imports `skeleton/tones`.
  - **Vitest resolves the entry without a config edit.** The workspace link `node_modules/skeleton` points at `skeleton/`, and Vite reads `exports` when it resolves a package name, as it already does for `skeleton/react`. `vitest.config.ts` has no alias and needs none.
  - **No alias is needed in any `vite.config.ts` for the sound module.** The alias lines stay only for the CSS files (`skeleton/theme.css`, `skeleton/shell.css`).
  - **Scans.** A package specifier is not flagged by the app scans, which report only specifiers that leave the app folder or name `skeleton/src`.
- **Result: the stop condition passes.** No tsconfig edit and no protected-file edit is needed, and no stop is raised.

### Stop condition 11: fonts

- **No app source scan blocks the `@fontsource` import: true.** In `tests/helpers/app-scan.ts` and `tests/helpers/trade-app-scan.ts`, only relative and absolute specifiers that leave the app folder, and names containing `skeleton/src`, are reported. A package specifier such as `@fontsource/inter/400.css` is neither. `tests/physics/package-wiring.test.ts` allows `src/main.tsx` to import CSS, and it requires only that `skeleton/ui.css` comes before `./physics.css`.
- **Placement rule found: the packages cannot go in an app `package.json`.** `tests/physics/package-wiring.test.ts` and `tests/trade-checker/package-wiring.test.ts` pin each app's dependency keys to exactly `react`, `react-dom`, `skeleton` (plus `vite` as the only dev dependency), and the lock-file test pins the trade-checker entry the same way. `tests/ui-entry.test.ts` pins the `skeleton` package to the `react` peer only. No test pins the root `package.json` dependency keys (the physics test reads only its React ranges and typecheck script). So the `@fontsource` packages are declared in the root `package.json`, and npm workspaces hoist them so both apps import them by name. This keeps every existing test green.
- **Result: true; the work is not stopped.**

### Other details checked

- **Streak_List**: the glossary term. In code it is the `readonly number[]` returned by `simulateStreaks(winBasisPoints, tradesPerRun, runCount, seed)`. No identifier is named `Streak_List`.
- **Median and 95th percentile**: exist as `summarise(list).median` and `summarise(list).high` (`HIGH_PERCENT = 95`). The name `high` is the code name for the 95th percentile. There is also `max`.
- **`streakLoss(highStreak, netStopLoss)` and `streakLossPercent(loss, account)`**: exist in `simulator/figures.ts`. `hitShare` also exists. `RUN_COUNT = 2000` is in `simulator/constants.ts`.
- **`WARNING_IDS`**: exists in `trade-types.ts`, exported from the Trade index, in this order: `risk-of-account`, `cost-of-target-profit`, `reward-multiple`, `size-of-account`, `cost-of-risk`.
- **`lesson.problems` and `state.problemId`**: exist (`problems: ProblemConfig[]`; `problemId: string | null`).
- **Market ids**: `us-stock-etf`, `india-stock-delivery`, `india-etf-delivery`.

## House Rule

New shared pieces that have no counterpart in `/skeleton` (the Shell and the shared stylesheet) are new files. The Sound_Module is a new folder outside `skeleton/src`. Anything that already exists (the candle row, the ghost, `PractisePanel`, `AppRoot`, `Button`, `LanguageToggle`, the backdrop in `theme.css`) is extended or replaced in its existing file and never duplicated.

Every rule of the shared-ui and shared-theme specs stays in force except the overrides of Requirement 40 of `requirements.md`:

1. Fonts only: the "no new dependency" rule, for the `@fontsource` packages.
2. The runtime export list of `skeleton/react` grows by `Shell`; `exports` grows from three to four entries, with `./tones`.
3. The ghost artwork changes; ghost class names, file name and `boundGhostLevel` stay.
4. The candle size value changes; the other candle rules stay.
5. The bats draw above the content; other decorations stay behind.
6. The Shell Body is wider than 48rem.
7. Everything else stays, including the palette values and their tests, the backdrop moon and its contrast figures, the single `@keyframes` of `theme.css` and of `physics.css`, the no-animation rule of `ui.css`, the 16px to 24px circuit labels, the never-hidden assumptions, the no-storage and no-network rules, the ban on `order` and `-reverse` in Trade_UI stylesheets, and the no-advice wording.

## File List

### `/skeleton`

- New: `skeleton/src/ui/shell.tsx` (Shell, Header, Body, Scene_Strip), `skeleton/shell.css`, `skeleton/tones/` (with `index.ts`).
- Changed: `skeleton/src/ui/index.ts` (export `Shell`), `skeleton/package.json` (fourth `exports` entry `./tones`), `skeleton/theme.css` (new variables, candle size, bat stacking, lantern artwork).
- Unchanged: `hint-ghost.tsx`, `candle-row.tsx`, `app-root.tsx`, `ui.css`, `skeleton/i18n/*`.

### `apps/physics`

- New: progress strip, Stage wrapper (caption, status line, spider) under `src/` and `src/stage/`; the mute button.
- Changed: `src/app.tsx` (mount the Shell, derive Problem X of Y), `src/main.tsx` (font imports, `shell.css` import), `vite.config.ts` (alias for `skeleton/shell.css`), `src/physics.css` (bulb glass and base, column rules), `i18n/en.json` and `i18n/bn.json` (new `physics.*` keys, subtitle keys, mute label).
- Unchanged: `problems/`, `src/physics/`, `src/explore/`, circuit component logic.

### `apps/trade-checker`

- New: `ui/tabs.tsx`, `ui/market-toggle.tsx`, `ui/details-button.tsx`, `ui/tiles.tsx`, `ui/price-ladder.tsx`, `ui/checks-list.tsx`, `ui/streak-histogram.tsx`, the Bug A check in `src/`, the mute button.
- Changed: `ui/trade-app.tsx`, `ui/main.tsx` (font imports, `shell.css` import), `vite.config.ts` (alias), `ui/outputs-panel.tsx`, `ui/charges-table.tsx`, `ui/break-even-panel.tsx` (Bug B), `ui/warnings-panel.tsx`, `ui/simulator-panel.tsx`, `ui/trade-checker.css`, `i18n/en.json` and `i18n/bn.json` (new `trade.*` keys, mute label).
- Unchanged: every `src/` module except the Bug A check; `src/simulator/*` has no change.

## Naming and Token Reuse

Every new class name starts with `hh-`. Trade_App-local classes keep the `trade-` prefix. Every colour, spacing, radius and border width in new files reads an existing `--hh-*` variable through `var(...)`. The only new variables are `--hh-color-correct`, `--hh-color-wrong` and `--hh-font-family-heading`, defined in `theme.css`. The two fonts are named in the stacks as Space Grotesk (heading) and Inter (body), each followed by a Bengali-capable family and a generic family.

## How Each App Fills the Shared Shell

- **Physics_App**:
  - Header: "Haunted Hints" with the pumpkin class, a subtitle built from `physics.*` keys, the four-step progress strip (existing `ui.phase.*.title` texts), the language toggle, and the Mute_Button slot.
  - Stage: the circuit, the caption that the room stays dark until the step is right, the spider, and a status line (dark, flickering or lit, with the cause when flickering).
  - Card: "Problem X of Y · Step A of B" (X and Y derived in app code; step part from the existing panel), candles and try text, question, answer, unit, Check answer, misconception box, "Hint N of 3" with the earlier hints above, and the answer-appears-after-the-last-candle line. The assumptions are always visible.
  - Scene_Strip: with the haunted house.
- **Trade_App**:
  - Header: app name, three tabs (Check, Learn, Simulate streaks), the market toggle (India ₹ / US $), the language toggle, and the Mute_Button slot.
  - Check tab: described below. Learn tab: the existing learning panel and `PractisePanel`. Simulate tab: described below.

### Trade tabs

- **Market toggle**: US $ selects `us-stock-etf`. India ₹ shows a Stock chip and an ETF chip that select `india-stock-delivery` and `india-etf-delivery`. "Delivery (CNC)" and "Zerodha" are plain footer text.
- **Check tab, Stage**: the existing inputs, number boxes and sliders kept in step as one value each; stop and target hints computed by Trade_Logic; "Warning limits (N)" and "Assumptions (M)" Details_Buttons, closed on load, counts from data.
- **Check tab, Card**: a verdict line (fired count, passed count); one Tombstone per fired warning with the main warning first. The main warning is the first fired warning in `WARNING_IDS` order. Four tiles: Shares to buy, Risk (1R, "before costs"), Round-trip cost, Break-even price.
  - The Round-trip cost tile shows the cost if sold at the stop (`atStop.roundTripTotal`), labelled so. Its "% of 1R" is `atStop.roundTripTotal / priceRisk x 100`. This is the one new ratio, and it gets a test with a hand-worked example.
  - The ladder (target, break-even, buy, stop with profit or loss after costs). The Checks list with five rows, each "value / limit" with a pass or fail mark and text: Position size (`size-of-account`), Loss at stop (`risk-of-account`), Reward after costs (`reward-multiple`, value `position.rMultiple`, limit the user's threshold), Costs vs 1R (`cost-of-risk`), Costs vs target profit (`cost-of-target-profit`). A "Show every charge" button opens the existing charges tables.
  - Footer: charge sources and the date checked (from the rate data), "Delivery (CNC)", "Zerodha" as plain text, "Not investment advice", and the scope, 1R and assumptions statements.
- **Simulate tab, Stage**: a note that win and loss sizes come from the Check tab; Trades per run, Check length, "Run again", and the one win-rate box (moved here from the Edge section while the Simulate tab shows, never shown twice); Win size and Loss size in money (`netTargetProfit`, `netStopLoss`); Runs as plain text, 2000 (`RUN_COUNT`), no input. The existing validation, seed rule and compute-once rule are kept.
- **Simulate tab, Card**: a verdict line (expected streak is `summarise(list).median`, trades per run), one Tombstone per loss in that streak (at most 20 drawn, the rest as a "+N more" text line; none for a streak of 0 or while the streak number is hidden in learning mode; the stones are `aria-hidden` because the verdict states the number), "At least 1 run in 20 had a losing streak of N or more." with N = `summarise(list).high` (exact, because `high` is the nearest-rank 95th percentile, so at least 5% of runs reach it), four tiles (Typical streak `median`, Bad-luck streak `high`, Loss over a bad-luck streak `streakLoss(high, netStopLoss)`, the same as a percent of the account `streakLossPercent(loss, account)`), and the histogram "Longest losing streak per run" built from the Streak_List (`role="img"`, accessible name, text summary of the same data). No account-band chart, no deepest-drop tile, no R conversion. The independence statement and "Not investment advice" close the tab.
- **Learn tab**: all tabs stay selectable during a lesson. The panels outside the lesson stay disabled and their numbers stay hidden, as today.

## Sound Module API

The module is in `skeleton/tones/`, reached as `skeleton/tones` through the fourth package export, and exposes:

- Import path for app code: `skeleton/tones`.
- `createSoundModule(): SoundModule` builds the audio graph lazily and is safe to call before any user gesture.
- `playWrong()` (under 0.6 seconds), `playCorrect()`, `playSolved()`, `playWarning()`. Each creates or resumes the audio context only inside a user event handler, and does nothing if Web Audio is missing.
- `setMuted(muted)` and `isMuted()`. The state is in memory only, starts unmuted, and no storage is used.
- A fixed gain ceiling caps the volume. No caller can pass a volume.
- The Mute_Button and every `play*` call live in app code. `skeleton/src/ui` holds no sound code.
- Call sites: `playWrong` on a wrong submit, `playCorrect` on a correct step, `playSolved` on problem completion, `playWarning` once when a warning goes from not fired to fired inside a user input handler. Nothing plays on load or on a render with no new input.

## Error Handling

- **Sound_Module**: never throws to the caller. A missing Web Audio API or a suspended context leaves it silent. There is no storage, so there is no storage error path.
- **Bug A check**: a pure function with no error path. Its inputs have already passed `checkTrade` and `computePosition`. No new `RuleError` code.
- **Bug B fix**: changes which node is rendered; no computation that can fail.
- **Shell, Scene_Strip, tabs, tiles, histogram**: presentational, reading already validated state. A missing slot is a compile-time prop error.
- **Simulate tab**: invalid inputs keep the existing behaviour (no list, no figures).

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system. It is a statement of what the system does for every input in a stated range, which an automated test can check.*

### Property 1: Stop too tight

For any round-trip cost and any 1R, the stop-too-tight flag is true exactly when the cost is at least 1R, or 1R is zero or below. When the flag is true, the Check tab shows no R figure and no percent of 1R.

**Validates: Requirements 33.3, 33.4, 33.5, 33.8**

### Property 2: Hidden answer has no currency prefix

For any learning-mode state, a hidden answer (the `trade.learn.hidden` placeholder) is never shown with a currency symbol in front of it, in every money output.

**Validates: Requirements 34.3, 34.5**

### Property 3: Tombstones match fired warnings

For any set of results over `WARNING_IDS`, the number of Tombstones that `WarningsPanel` renders equals the number of fired warnings. The checks list shows exactly five rows, and the fired count plus the passed count equals the number of checks that could be calculated (five, or three when the stop is too tight). Changed in 5.6: two checks cannot be calculated when the stop is too tight.

**Validates: Requirements 24.1, 24.3, 24.4, 26.2**

### Property 4: Histogram counts add up

For any list of longest streaks per run, the bar counts of the streak histogram add up to the number of runs in the list.

**Validates: Requirements 30.2, 30.5**

### Property 5: Warning sound only after new input

For any warning state change, the warning sound plays only when a warning goes from not fired to fired after a user input event. It never plays on load or on a render with no new input.

**Validates: Requirements 35.5, 35.7**

### Property 6: Lantern and candles stay in bounds

For any hint level and any budget, `boundGhostLevel` returns a whole number from 1 to 3, and `boundBlownOut` returns a count from 0 to the budget (or 0 when the budget is below 0). The lit and out candles together equal the budget. Both functions are reused unchanged.

**Validates: Requirements 18.2, 19.3, 19.5**

Properties 1, 3, 4 and 6 are pure functions of their inputs and could become property tests. Properties 2 and 5 depend on UI state and events, so they become example tests.

## Testing Strategy

Property-based testing does not apply to most of this work, apart from the pure-function properties listed under Correctness Properties: it is layout, look and sound, tested with rendered-structure, CSS-text and catalogue checks, in the style of `theme-static.test.tsx`, `ui-css.test.ts` and `theme-contrast.test.ts`. Trade_Logic formulas already have property tests (`tests/trade-checker/properties.test.ts`) and this design changes none of them.

Existing tests:

- Exactly one file is edited, `tests/ui-entry.test.ts`, with two edits, both in task 1.3: add `Shell` to the `expected` runtime list (12 names), and change the exports assertion from three mappings to four (adding `./tones`, length 4).
- Every other existing test stays unchanged and green, including the Theme_CSS static and contrast tests, the ghost, candle and hint-stack tests, `ui-keys`, the Physics theme CSS and label-fit tests, the Trade_UI stylesheet test, `ui-shell` (no storage) and the Physics source scan. Each task that could touch one of them says so in its text.

New test files:

- `tests/theme-new-colours.test.ts`: contrast of the correct and wrong colours against the panel colour, from the hex values, with one hand-worked example.
- Shell tests: slot order, Stage before Card, region labels, no sideways scroll rules, no `order`.
- Shared stylesheet text tests: 44px minimum on each control class, every `@keyframes` switched off in a `prefers-reduced-motion` block, scenery classes set `pointer-events: none` and a lower stacking order than the Body.
- Trade tests: tabs and market toggle mapping, Details_Button `aria-expanded`, tiles (including the cost-at-stop percent of 1R, hand-worked in a comment), checks list rows, Tombstone order, Simulate tab figures and histogram data from a fixed list, the "At least 1 run in 20 ..." line.
- Physics tests: the Problem X of Y derivation (including `problemId` null), progress strip states, the empty-region rule.
- Bug A: buy 500 and stop 499.99 shows the verdict and no R figure; the boundary where the round-trip cost equals 1R, with the working in a comment. Bug B: the hidden-answer placeholder has no currency prefix in every money row. Each bug test is written first and a bug that does not reproduce is marked already fixed.
- Sound tests: a fake audio context checks duration and the volume cap; one check confirms `skeleton/tones` resolves by package name from a test file; app-code tests check that the warning sound plays once on not fired to fired after an input event, and not on load or on a render with no input; a scan check confirms `skeleton/src/ui` holds no sound code.

Any new formula gets a test with a hand-worked example in a comment.

## Where the Bug Fixes Belong

- **Bug A (stop too tight).** The decision of whether the round-trip cost is at least 1R, or 1R is zero or below, belongs in Trade_Logic: a new pure function in `apps/trade-checker/src/` returns a flag or a code and no sentence (the `source-scan.test.ts` sentence check already covers every non-UI file). Trade_UI reads the flag, chooses which R figures to hide, and takes the verdict text from a Catalogue key.
- **Bug B (placeholder with a currency symbol).** A Trade_UI fix only. `outputs-panel.tsx`, `charges-table.tsx` and `break-even-panel.tsx` skip the `trade-currency` span when `fmt()` returned the hidden-answer label. No Trade_Logic file changes.
