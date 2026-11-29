# Design Document

## Overview

The reference look is one shared Shell (header row, two-column body, bottom scene strip) that both apps slot their existing content into. Almost everything in the mockups already exists: the candle row, the hint ghost, `PractisePanel`, the Trade checker panels, the simulator engine, the bats and the moon. This design extends those pieces in place. It adds new shared files only for the Shell, the scene strip and a shared stylesheet, and it adds a sound folder outside `skeleton/src`.

All sixteen earlier open points are settled. They are recorded under Resolved Decisions, together with the code fact behind each answer. Two of those facts were checked against the code as stop conditions. The result is under Verification Results: the font import is clear (with one placement rule), and the sound folder is clear, because the apps reach it through a fourth package export, `./tones`.

Group 9 (polish, Requirements 42 to 69) is designed in the section Group 9: polish near the end of this document. Where it overrides an earlier line, the earlier line is kept in place and carries a "Changed in group 9" note. Every open point of group 9 is now a settled decision, written in that section as the design (Group 9: settled decisions lists them). The running apps could not be viewed for group 9. Every layout statement in that section comes from reading the code and the CSS against the three reference images at 1440px, and the 360px behaviour is reasoned from the CSS, not observed. Changed in group 9: text keeps its contrast everywhere except while a moving bat passes over it. The bats fly above the Content at an opacity of at most 0.4, and text may fall below 4.5 to 1 only while a bat passes over it; the palette and every static contrast rule are unchanged.

Group 9 runs in this order: the shared shell, the scenery and the bats first, then every Physics concern (the circuit, the earlier hints, the Assumptions button and the rest), then every Trade concern.

## Reuse Table

Each row says whether the item exists and what happens to it. Test names are the existing tests that read the file. "Stay green" means the test is not edited and still passes.

| Item | Disposition |
|---|---|
| Palette values (`ui.css`, `theme.css` fallbacks, `physics.css`, `trade-checker.css`) | exists, reuse as is. Every existing value is kept. No existing palette test changes: `tests/ui-css.test.ts`, `tests/theme-contrast.test.ts`, `tests/physics/theme-css.test.ts` and `tests/trade-checker/ui-css.test.ts` stay green. Changed in group 9: `tests/theme-contrast.test.ts` changes in two places only: the `.hh-root::before` image count and the moon figures, because the backdrop moon leaves `theme.css` (Requirement 44.6), and the "bat images contrast" suite, because the bat rules leave `theme.css` for `skeleton/shell.css` (Requirements 47 and 48.10). The palette values, the cobweb and mist figures and the other three tests stay green. `tests/physics/theme-css.test.ts` changes in its 26rem and label-size assertions only (Requirement 51.5). |
| New variables: correct `#7ee0b5`, wrong `#ff6b5b`, heading font | new, in `skeleton/theme.css` only (on the `.hh-root` rule). Variable names: `--hh-color-correct`, `--hh-color-wrong`, `--hh-font-family-heading`. `ui.css` is not edited, so the fifteen-variable assertion of `tests/ui-css.test.ts` and the "fifteen shared and five extra" assertion of `tests/physics/theme-css.test.ts` stay green. The apps do not redefine the new variables. |
| New contrast test | new file `tests/theme-new-colours.test.ts`. It computes the correct colour and the wrong colour against the panel colour with the WCAG 2.x formula from the six-digit values, and carries one hand-worked example in a comment. No existing contrast test changes. |
| Fonts: `@fontsource` packages for Space Grotesk and Inter | new dependency, declared in the root `package.json` (see Verification Results), imported from each app entry file: `apps/physics/src/main.tsx` and `apps/trade-checker/ui/main.tsx`. Not imported from `theme.css`. Those two entry files are the only app files that change for fonts. |
| Sound folder | new folder `skeleton/tones/`, outside `skeleton/src`, with the Web Audio code and an `index.ts`. It is imported by package name as `skeleton/tones` through the fourth `exports` entry, so no alias, no tsconfig edit and no Vitest config edit is needed. See Verification Results. |
| Mute button | new, app code: `apps/physics/src/` and `apps/trade-checker/ui/`, one small component in each app, built on the existing `Button`. |
| Package exports | exists, must change: `skeleton/package.json` gains a fourth `exports` entry, `"./tones": "./tones/index.ts"`, in task 1.3 with the Shell change. Test touched: `tests/ui-entry.test.ts` (see the next row). |
| Shell | new file `skeleton/src/ui/shell.tsx`: Header, Body (Stage and Card) and Scene_Strip as slots, mounted inside the existing `AppRoot`. Changed in group 9: the Shell gains three optional props, `subtitle`, `moon` and `footer`, the Scene_Strip becomes the last in-flow child of a full-height column (Requirements 43, 44, 46 and 57), and the Shell renders the Bats_Layer, one decorative element for each bat, after the Scene_Strip (Requirements 15 and 48). The bats are out of flow, so they do not change the column. Changed in group 9: the bats container carries the one stacking order, and no single bat gets a `z-index`. With none of the three props the header children stay H1, NAV, DIV, so `tests/ui-shell.test.tsx` stays green for the header. If that test also pins the number of children of the Shell root, the task stops and reports under Requirement 2 criterion 1; this was not checked in this pass. Changed in group 9: the Shell gains a fourth optional prop, `below`, which renders the Below_Region (Requirement 71). With it absent the output is unchanged, so the default-props case and the footer case (children HEADER, MAIN, DIV, DIV, DIV) of `tests/ui-shell.test.tsx` stay green. `ui-example-a11y.test.tsx` changes in two selector-list places (see Group 9 test handling). |
| Shell components export | exists, must change: `skeleton/src/ui/index.ts` adds the runtime export `Shell`. The only test file edited in the whole spec is `tests/ui-entry.test.ts`, with two edits, both in task 1.3: `Shell` is added to the `expected` runtime list (12 names), and the exports assertion changes from three mappings to four (the three existing plus `./tones`), including its length check. No other existing test pins the skeleton exports. Changed in group 9: "the only test file edited" no longer holds for the whole spec, because group 9 may also change the appearance-only tests named under Group 9 test handling; the two `ui-entry.test.ts` edits stay in task 1.3 and group 9 adds none, since `Shell` is already exported. |
| Shared stylesheet | new file `skeleton/shell.css` (layout, scene strip images, drifting fog `@keyframes` with its reduced-motion off rule, lantern flame flicker if any). Reached by the alias route of `skeleton/theme.css`: one alias line in each app's `vite.config.ts`, one import line in each entry file. Only new `hh-` classes. Changed in group 9: `shell.css` also holds the Header_Moon, the footer region, the bottom-pinned strip rules and the richer Scene_Strip images; the drifting-fog `@keyframes` is edited in place to match the three-image backdrop. The file keeps no `order` rule and keeps `flex-wrap: wrap` (`tests/ui-shell-css.test.ts`), and keeps the image names that `tests/shell-svg.test.tsx` looks for. It also takes the bat rules and one `@keyframes` for each bat, with the off rule in its reduced-motion block (Requirements 47 and 48). Changed in group 9: the stacking order sits on the bats container rule only (positive and above the Body, and below the Body inside the reduced-motion block); no single bat rule sets a `z-index`, because the fixed container makes its own stacking context. |
| Scene_Strip | new, inside `shell.tsx` (decorative `aria-hidden` element, gated by a `house` prop for Physics) and `shell.css`. Changed in group 9: the strip is pinned to the bottom edge without the fixed 18.5rem padding, and its images may use soft glows and fuller colour (Requirements 46 and 47). |
| Haunted house | new, part of the Scene_Strip, shown only when the Physics app sets the prop. |
| Spider | new, app-local element in `apps/physics/src/stage/`; its data image rule `.hh-physics-spider` is in `skeleton/shell.css` (CSS). |
| Ghost to lantern | exists, artwork-only replacement. Class names `hh-ghost` and `hh-ghost--1` to `hh-ghost--3`, the file `skeleton/src/ui/hint-ghost.tsx` and `boundGhostLevel` are all kept. Only the three `background-image` data images in `skeleton/theme.css` change, keeping flat fills, no text and `fill-opacity` rising 0.33, 0.66 and 1. Changed in group 9: the lantern also grows inside the Physics hint box (a size rule in `apps/physics/src/physics.css`, Requirement 52), which is a size change and not artwork; `theme.css` keeps the 1.25rem box so the Trade learning mode is unchanged, and the lantern images keep their flat fills, no text and rising opacity. No ghost test changes: `tests/theme-ghost.test.tsx`, `tests/theme-static.test.tsx`, `tests/hint-stack.test.tsx` and `tests/theme-bounds.test.ts` stay green. A flame flicker, if used, goes in `shell.css`. Changed in group 9: `theme.css` held one `@keyframes` (the bat drift) when this line was written; it holds none after the bats move to `shell.css`, and every animation still lives in `shell.css` (Requirement 7.7). |
| Candle size | exists, must change: `skeleton/theme.css`, `.hh-candle` width and height (1.25rem by 2.25rem today). No existing test reads these values (`tests/theme-candles.test.tsx` checks counts and order). Stays green. "Each candle larger than the earlier one" is done by size rules in `shell.css` or `theme.css` on the existing candle classes, not by new markup. |
| CandleRow | exists, reuse as is: `skeleton/src/ui/candle-row.tsx` and `boundBlownOut` unchanged. |
| Bats | exists, must change: `skeleton/theme.css`, `.hh-root::after` `z-index` goes from `-1` to a positive value so the bats draw above the content. Count, 60-second drift, opacity 0.4 and `pointer-events: none` stay, so `tests/theme-contrast.test.ts` and `tests/theme-static.test.tsx` stay green. Changed in group 9: this row describes the state before group 9 and is superseded. The one box of three bats, its 60-second drift, its `.hh-root::after` rule and its `@keyframes` leave `theme.css`. Each bat becomes its own decorative element rendered by the Shell, drawn above the Content on its own looping path over the whole viewport with its own duration between 15 and 30 seconds, and the rules and one `@keyframes` for each bat live in `skeleton/shell.css` (Requirements 15, 47 and 48). `theme.css` keeps no bat image, no bat `@keyframes` and no bat reduced-motion entry. The bats keep flat fills, an opacity of at most 0.4, `pointer-events: none` and a width of at most 4rem. Changed in group 9: text may fall below 4.5 to 1 only while a moving bat passes over it; the palette and the static contrast rules are unchanged (Requirement 48.7). The stacking order is set on the bats container only, and no single bat gets a `z-index` (Requirement 48.1 and 48.6). Appearance-only tests that change, each with its reason: in `tests/theme-static.test.tsx`, the case "has exactly one @keyframes rule" (the count in `theme.css` becomes zero) and the case "has a prefers-reduced-motion block" (only if no such block remains in `theme.css`); in `tests/theme-contrast.test.ts`, the suite "bat images contrast" with its cases (they look up the `.hh-root::after` rule, which leaves, so they read the bat rules in `shell.css`), the `::before` image count and the moon figures (the moon left). See Group 9: bats. |
| Backdrop moon, cobwebs, mist | exists, reuse as is (`.hh-root::before`). The moon stays the only moon. The mist is the static fog base of the Scene_Strip. Changed in group 9: the backdrop moon is removed from `theme.css` and the Header_Moon in the Shell header row becomes the only moon (Requirement 44); the cobwebs and the mist stay as they are (Changed in group 10: the wave mist is removed from `theme.css` and two ground-mist layers in the Scene_Strip replace it, and each app shows one of the two cobwebs; the cobweb contrast figures still hold), and the bats are gone from `theme.css` (they live in the Shell and `skeleton/shell.css`). |
| Pumpkin | exists, reuse as is: `.hh-pumpkin::before` in `theme.css`, used at larger sizes in the Scene_Strip by a size rule only. |
| Content column width | exists, must change in effect: the Shell Body is wider than 48rem. Done in `shell.css` (the Shell sets its own width inside `.hh-root`). `.hh-root` max-width of `theme.css` is not pinned by any test. |
| PractisePanel | exists, must change: `skeleton/src/ui/practise-panel.tsx` and `practise-parts.tsx` keep their DOM order. The empty feedback and result regions lose border, background and padding while empty (CSS only, in `shell.css`; the `ui.css` rules are not edited). Tests touching it: `tests/ui-practise.test.tsx`, `tests/ui-screens.test.tsx`, `tests/hint-stack.test.tsx` stay green because the regions stay in the document. Changed in group 9: `practise-panel.tsx` and `practise-parts.tsx` gain two optional props, both default off: one renders a hint heading inside the current hint element (Requirement 54.6), and one folds the assumption texts other than one kept statement into a block that the app controls (Requirement 56.7). With both props absent the markup is identical to today, byte for byte, so the Trade learning mode and every test above are unaffected. Where the earlier hints sit needs no markup change (Requirement 55.3). |
| AppRoot | exists, reuse as is. |
| Phase screens | exists, reuse as is. |
| Button | exists, reuse as is. It is the base of every Details_Button, tab and the Mute_Button. |
| LanguageToggle | exists, reuse as is, placed inside the Header slot. |
| Physics bulbs and circuit | exists, reuse as is. The glass globe and screw base come from the existing `hh-bulb__*` rules in `apps/physics/src/physics.css`. Circuit `max-width` of 26rem stays (`tests/physics/label-fit.test.ts`). If the Stage needs more, Requirement 17 criterion 9 applies and work stops. Changed in group 9: the 26rem maximum is replaced by a circuit that fills the Stage, with the 16px to 24px label band kept by width-dependent label sizes (Requirement 51; see Physics: larger circuit and the label band). |
| Physics progress strip | new, app-local: `apps/physics/src/`, reads the engine phase. |
| Physics Stage wrapper (caption, status line) | new, app-local: `apps/physics/src/stage/`. |
| Physics Card (Problem X of Y) | exists, must change in app code: `apps/physics/src/app.tsx` derives X and Y. The shared `PractisePanel` is not changed for this. Changed in group 9: the counter is shown at the top of the Card beside the step position and no longer in the header nav (Requirements 43.4 and 53.1); the derivation is unchanged. |
| Physics Assumptions | exists, reuse as is. The Circuit_Note and assumption texts stay always visible. There is no Details_Button in Physics, and the `tests/physics/content-assumptions.test.tsx` and `tests/physics/visual-theme.test.tsx` checks stay green. Changed in group 9: the ideal-battery statement stays on screen, and every other assumption text sits behind one Assumptions_Button in the Stage (Requirement 56). The shared `PractisePanel` gets one optional, default-off prop for this, used on Practise only. Predict and Observe keep both notes visible as today, so the explore slots, the phase screen and `visual-theme.test.tsx` do not change. The texts stay in the document, so `content-assumptions.test.tsx` stays green (it renders the panel with the prop absent) (see Group 9: Assumptions button). |
| Trade tabs | new, app-local: `apps/trade-checker/ui/tabs.tsx`. Not exported from `skeleton/react`. |
| Market toggle and Stock/ETF chips | new, app-local: `apps/trade-checker/ui/market-toggle.tsx`. |
| Details_Button | new, app-local: `apps/trade-checker/ui/details-button.tsx`, built on `Button`. |
| Tiles, price ladder, checks list | new, app-local: `apps/trade-checker/ui/tiles.tsx`, `price-ladder.tsx`, `checks-list.tsx`. |
| Tombstones | exists, must change in place: `apps/trade-checker/ui/warnings-panel.tsx` and `trade-checker.css`. The list already renders fired warnings only, in `WARNING_IDS` order, so the first item is the main warning. A verdict line is added above it. Changed in group 9: the stone fits its text (the `min-height` of 16rem goes) and its decorative marks move into `aria-hidden` elements (Requirements 60 and 62). |
| Simulator panel | exists, must change: `apps/trade-checker/ui/simulator-panel.tsx` (money win and loss sizes, four tiles, verdict, "At least 1 run in 20 ..." line, Runs as plain text 2000). No change under `apps/trade-checker/src/`. Tests: `tests/trade-checker/ui-simulator.test.tsx` and `ui-sim-form-state.test.tsx` stay green because the inputs, validation and disabled state are kept. Changed in group 9: three of the six result sentences leave `.trade-sim-results` (settled decision, Requirement 64), a streak-loss line is added under the tiles (Requirement 63), and the tests named above change only where they read the numbers (see Group 9 test handling). |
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
  Shell --> Bats[Bats container: fixed, own stacking context, one element per bat, above everything]
  Header --> AppName[App name, hh-pumpkin]
  Header --> Progress[Progress strip or tabs]
  Header --> Toggles[Language toggle, Mute button]
  Body --> Stage
  Body --> Card
```

## Components and Interfaces

- **Shell (`skeleton/src/ui/shell.tsx`, new)**: props are slots (`title`, `nav`, `toggles`, `stage`, `card`) and a boolean `house` for the Scene_Strip. It holds no app text. It renders the `h1` with `hh-pumpkin`, the Header row, the Body with two labelled regions (Stage first in document order, then Card, no `order` rule), and the Scene_Strip. The file avoids the substrings that the `skeleton/src/ui` scan bans (`bulb`, `light`, `dim`, `sound`, `audio`, `voltage`, `resistance`, `lamp`, `flicker`, `glow`, `color`, `colour`, `volume`, `ohm`), in code and in comments.
- **Scene_Strip (inside the Shell)**: `aria-hidden`, no text, `pointer-events: none`, about 290px tall, behind the Body.
- **Bats_Layer (inside the Shell, group 9)**: a decorative container that holds one empty element for each bat. It is `aria-hidden`, holds no text and ignores the pointer. It is rendered after the Scene_Strip and is out of flow, so it adds no height. Changed in group 9: the container is `position: fixed`, so it makes its own stacking context and carries the one stacking order; each bat is at most 4rem wide and gets no `z-index`. Text may fall below 4.5 to 1 only while a moving bat passes over it. See Group 9: bats.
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

1. **Physics assumptions are always visible; no Details_Button in Physics.** Fact: `tests/physics/content-assumptions.test.tsx` and `visual-theme.test.tsx` require the ideal-battery and constant-resistance texts on Predict, Observe and Practise with no hiding. Changed in group 9: the ideal-battery statement stays on screen on Predict, Observe and Practise, so the product rule holds. On Practise every other assumption text sits behind one Assumptions_Button (Requirement 56); on Predict and Observe both notes stay visible. For the energy problem, which has no ideal-battery statement, all its assumption texts sit behind the button. The reason for the change: the other texts are the constant-resistance note and the problem's own assumptions, and the Stage needs the room.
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
16. **Exactly one Existing_Test file changes, with two edits, both in task 1.3: `tests/ui-entry.test.ts`.** Fact: its `expected` list pins the runtime exports of `skeleton/react`, and a separate assertion pins the `skeleton/package.json` exports as exactly three mappings with a length of 3. The list grows by `Shell`, and the assertion changes to four mappings (the three existing plus `./tones`, length 4). The "no new dependency" check in the same file is unaffected, because `exports` is not a dependency section. Changed in group 9: "exactly one Existing_Test file changes" holds for task 1.3 only; group 9 may change the appearance-only tests listed under Group 9 test handling, each with a stated reason (Requirement 69).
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
5. The bats draw above the content; other decorations stay behind. Changed in group 9: the layering is settled. Each bat is its own Shell element inside one fixed bats container, drawn above the Header, the Body and the Scene_Strip, and under Reduced_Motion the container sits behind the Body; the stacking order is set on the container only, never on a single bat (Requirement 48). Changed in group 9: text may fall below 4.5 to 1 only while a moving bat passes over it; the palette and every static contrast rule are unchanged (Requirement 5 criterion 10).
6. The Shell Body is wider than 48rem.
7. Everything else stays, including the palette values and their tests, the backdrop moon and its contrast figures, the single `@keyframes` of `theme.css` and of `physics.css`, the no-animation rule of `ui.css`, the 16px to 24px circuit labels, the never-hidden assumptions, the no-storage and no-network rules, the ban on `order` and `-reverse` in Trade_UI stylesheets, and the no-advice wording. Changed in group 9: five of these kept rules change as named in Group 9: polish. The backdrop moon and its contrast figures go (Requirement 44). The flat-fill rule is relaxed for the moon and the Scene_Strip images only, and the bats keep flat fills and the 0.4 opacity limit (Requirement 47), with `theme.css` holding no bat image, no bat `@keyframes` and no bat reduced-motion entry. The single `@keyframes` of `theme.css` goes: the bats are separately moving bats, each with its own `@keyframes` in `skeleton/shell.css`, and `theme.css` holds none. The 16px to 24px label band stays, but the 26rem circuit width goes (Requirement 51). The never-hidden assumptions are changed by Requirement 56: only the ideal-battery statement stays never hidden.

## File List

### `/skeleton`

- New: `skeleton/src/ui/shell.tsx` (Shell, Header, Body, Scene_Strip), `skeleton/shell.css`, `skeleton/tones/` (with `index.ts`).
- Changed: `skeleton/src/ui/index.ts` (export `Shell`), `skeleton/package.json` (fourth `exports` entry `./tones`), `skeleton/theme.css` (new variables, candle size, lantern artwork). Changed in group 9: `theme.css` also loses the backdrop moon and the whole bat layer with its `@keyframes`, and gains `overflow-x: clip`; the bat elements, rules and keyframes are in `shell.tsx` and `shell.css`.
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
  - Header: "Haunted Hints" with the pumpkin class, a subtitle built from `physics.*` keys, the four-step progress strip (existing `ui.phase.*.title` texts), the language toggle, and the Mute_Button slot. Changed in group 9: the header is one row with the name once, the subtitle under it, the Header_Moon in its own cell, the progress strip only in the nav slot, and the Problem counter moved to the Card (Requirements 43 and 44).
  - Stage: the circuit, the caption that the room stays dark until the step is right, the spider, and a status line (dark, flickering or lit, with the cause when flickering).
  - Card: "Problem X of Y · Step A of B" (X and Y derived in app code; step part from the existing panel), candles and try text, question, answer, unit, Check answer, misconception box, "Hint N of 3" with the earlier hints above, and the answer-appears-after-the-last-candle line. The assumptions are always visible. Changed in group 9: the ideal-battery statement stays visible and every other assumption text sits behind one Assumptions_Button in the Stage on Practise (Requirement 56); the earlier hints sit outside the hint box, below it (Requirement 55); the hint heading and the timing line move as Requirement 54 states.
  - Scene_Strip: with the haunted house.
- **Trade_App**:
  - Header: app name, three tabs (Check, Learn, Simulate streaks), the market toggle (India ₹ / US $), the language toggle, and the Mute_Button slot. Changed in group 9: a one-line subtitle under the name and the Header_Moon in its own cell (Requirements 43 and 44).
  - Check tab: described below. Learn tab: the existing learning panel and `PractisePanel`. Simulate tab: described below.

### Trade tabs

- **Market toggle**: US $ selects `us-stock-etf`. India ₹ shows a Stock chip and an ETF chip that select `india-stock-delivery` and `india-etf-delivery`. "Delivery (CNC)" and "Zerodha" are plain footer text.
- **Check tab, Stage**: the existing inputs, number boxes and sliders kept in step as one value each; stop and target hints computed by Trade_Logic; "Warning limits (N)" and "Assumptions (M)" Details_Buttons, closed on load, counts from data.
- **Check tab, Card**: a verdict line (fired count, passed count); one Tombstone per fired warning with the main warning first. The main warning is the first fired warning in `WARNING_IDS` order. Four tiles: Shares to buy, Risk (1R, "before costs"), Round-trip cost, Break-even price.
  - The Round-trip cost tile shows the cost if sold at the stop (`atStop.roundTripTotal`), labelled so. Its "% of 1R" is `atStop.roundTripTotal / priceRisk x 100`. This is the one new ratio, and it gets a test with a hand-worked example.
  - The ladder (target, break-even, buy, stop with profit or loss after costs). The Checks list with five rows, each "value / limit" with a pass or fail mark and text: Position size (`size-of-account`), Loss at stop (`risk-of-account`), Reward after costs (`reward-multiple`, value `position.rMultiple`, limit the user's threshold), Costs vs 1R (`cost-of-risk`), Costs vs target profit (`cost-of-target-profit`). A "Show every charge" button opens the existing charges tables.
  - Footer: charge sources and the date checked (from the rate data), "Delivery (CNC)", "Zerodha" as plain text, "Not investment advice", and the scope, 1R and assumptions statements. Changed in group 9: the footer leaves the Card and sits in a full-width Footer_Region under both columns, and the long statements (scope, 1R, assumptions) sit in that region too (Requirements 57 and 59).
- **Simulate tab, Stage**: a note that win and loss sizes come from the Check tab; Trades per run, Check length, "Run again", and the one win-rate box (moved here from the Edge section while the Simulate tab shows, never shown twice); Win size and Loss size in money (`netTargetProfit`, `netStopLoss`); Runs as plain text, 2000 (`RUN_COUNT`), no input. The existing validation, seed rule and compute-once rule are kept.
- **Simulate tab, Card**: a verdict line (expected streak is `summarise(list).median`, trades per run), one Tombstone per loss in that streak (at most 20 drawn, the rest as a "+N more" text line; none for a streak of 0 or while the streak number is hidden in learning mode; the stones are `aria-hidden` because the verdict states the number), "At least 1 run in 20 had a losing streak of N or more." with N = `summarise(list).high` (exact, because `high` is the nearest-rank 95th percentile, so at least 5% of runs reach it), four tiles (Typical streak `median`, Bad-luck streak `high`, Loss over a bad-luck streak `streakLoss(high, netStopLoss)`, the same as a percent of the account `streakLossPercent(loss, account)`), and the histogram "Longest losing streak per run" built from the Streak_List (`role="img"`, accessible name, text summary of the same data). No account-band chart, no deepest-drop tile, no R conversion. The independence statement and "Not investment advice" close the tab. Changed in group 9: they close the tab in the full-width Footer_Region, three of the six result sentences leave the Card, a streak-loss line appears when the bad-luck loss is above the whole account, and the histogram hides when any figure it reveals is hidden (Requirements 57, 63, 64 and 65).
- **Learn tab**: all tabs stay selectable during a lesson. The panels outside the lesson stay disabled and their numbers stay hidden, as today.

### Trade Learn tab hint lantern

Requirement 122. The Trade Learn hint uses the shared `HintGhost`, whose box is 1.25rem from `skeleton/theme.css`. That is too small to see. Physics already enlarges only its current hint in `physics.css`. The Trade sheet gets its own scoped rule, so `skeleton` and Physics stay as they are.

Two rules go in `apps/trade-checker/ui/trade-checker.css`, right after the existing `.trade-learn-section .hh-form` rule and before the Streak histogram block. A test slices that block by its comment and `.trade-sim-stones-more {`, so the new rules must not sit inside it.

1. `.trade-learn-section .hh-feedback__hint .hh-ghost { width: 3.5rem; height: 4.75rem; float: inline-start; }`. The `margin-inline-end` of 0.5rem on `hh-ghost` from `theme.css` stays.
2. `.trade-learn-section .hh-feedback__hint { display: flow-root; overflow-wrap: anywhere; }`. This contains the float and lets long Bengali words break.

Earlier hints use `.hh-feedback__earlier-hint`, which neither selector matches, so they keep 1.25rem. No markup, lantern image or opacity changes.

- **Test conflicts checked**: the whole-sheet scanners on the Trade sheet ban only the `order` property, `-reverse`, motion without a reduced-motion block, `max-height: 24rem` and `overflow-y: auto` outside the 68rem query, `14rem`, `grid-column` spans, `margin-inline-start: auto`, and the private word list. The size and overflow scanners in `header-card-fit-css.test.ts` read `physics.css` only. `ui-shell-css.test.ts` checks only named selectors. The new rules and their CSS comment contain none of these strings or private words, so no existing test is edited.
- **Hand-worked example**: on a 400px page the Card is about 320px wide. The lantern is 56px (3.5rem) plus an 8px (0.5rem) margin, which leaves 320 - 56 - 8 = 256px for the hint text.
- **Test**: a new file `tests/trade-checker/ui-learn-lantern-css.test.ts` checks the CSS text only: both rules exist with these values, they sit after the `.hh-form` rule and before the Streak histogram comment, and no selector matches `.hh-feedback__earlier-hint`.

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

### Property 7: Streak loss above the whole account

For any account above zero, any net stop loss above zero, any whole high streak from 0 up, and any hidden flag, the streak-loss line is shown exactly when the figure is not hidden and `streakLossPercent(streakLoss(high, netStopLoss), account)` is above 100. A percent of exactly 100 shows no line. A hidden figure shows no line and no number. Hand-worked: account 10000 and net stop loss 500 give loss 20 x 500 = 10000, so 100 percent and no line; a high streak of 21 gives 10500, so 105 percent and the line. The comparison uses the unrounded percent, and rounding is for display only.

**Validates: Requirements 63.1, 63.4, 63.5**

### Property 8: Histogram hides what it reveals

For any triple of flags that say whether the median, the 95th percentile and the longest streak are hidden in learning mode, the histogram is hidden (no bars, no counts, no text summary) exactly when at least one flag is set. With no flag set, the bars, counts and summary of Requirement 30 are shown.

**Validates: Requirements 65.1, 65.2**

### Property 9: Footer sources need a source link

For any list of rate entries and any profile, the source names that the footer lists are exactly the distinct `source` names, in file order, of entries of that profile that have a non-empty `sourceUrl`. A name whose entries of that profile all have no link is listed as a note and never as a source. A name with at least one linked entry stays a source.

**Validates: Requirements 58.1, 58.2, 58.3**

### Property 10: Removed

Removed in group 9: the two bat limits cannot both hold (orange text `#ff9a3c` under bat `#8a63c7` keeps 4.5 to 1 only at an opacity of at most 0.3178, and the 1.5 to 1 visibility rule needs at least 0.3319), so text may fall below 4.5 to 1 only while a moving bat passes over it, and no text-under-a-bat property exists (Requirement 48 criteria 7 and 8). The number stays so the numbering of the other properties is stable.

**Validates: Requirements 48.7, 48.9**

Properties 1, 3, 4, 6, 7, 8 and 9 are pure functions of their inputs and could become property tests. Properties 2 and 5 depend on UI state and events, so they become example tests. Changed in group 9: Properties 7, 8 and 9 are new; the decision for each lives in a pure helper inside `apps/trade-checker/ui/` and not in `apps/trade-checker/src`, which group 9 does not change (Requirement 42.1). Property 10 is removed and adds no production code and no test.

## Testing Strategy

Property-based testing does not apply to most of this work, apart from the pure-function properties listed under Correctness Properties: it is layout, look and sound, tested with rendered-structure, CSS-text and catalogue checks, in the style of `theme-static.test.tsx`, `ui-css.test.ts` and `theme-contrast.test.ts`. Trade_Logic formulas already have property tests (`tests/trade-checker/properties.test.ts`) and this design changes none of them.

Existing tests:

- Exactly one file is edited, `tests/ui-entry.test.ts`, with two edits, both in task 1.3: add `Shell` to the `expected` runtime list (12 names), and change the exports assertion from three mappings to four (adding `./tones`, length 4). Changed in group 9: "exactly one file" describes task 1.3 only; group 9 changes further tests only as named under Group 9 test handling.
- Every other existing test stays unchanged and green, including the Theme_CSS static and contrast tests, the ghost, candle and hint-stack tests, `ui-keys`, the Physics theme CSS and label-fit tests, the Trade_UI stylesheet test, `ui-shell` (no storage) and the Physics source scan. Each task that could touch one of them says so in its text. Changed in group 9: the Theme_CSS contrast test and static test, the Physics label fit and theme CSS tests, the Physics visual theme test, the Trade example accessibility test and three Trade simulator tests may change as appearance-only tests (Requirement 69); every other test in this list stays green.

New test files:

- `tests/theme-new-colours.test.ts`: contrast of the correct and wrong colours against the panel colour, from the hex values, with one hand-worked example.
- Shell tests: slot order, Stage before Card, region labels, no sideways scroll rules, no `order`.
- Shared stylesheet text tests: 44px minimum on each control class, every `@keyframes` switched off in a `prefers-reduced-motion` block, scenery classes set `pointer-events: none` and a lower stacking order than the Body.
- Trade tests: tabs and market toggle mapping, Details_Button `aria-expanded`, tiles (including the cost-at-stop percent of 1R, hand-worked in a comment), checks list rows, Tombstone order, Simulate tab figures and histogram data from a fixed list, the "At least 1 run in 20 ..." line.
- Physics tests: the Problem X of Y derivation (including `problemId` null), progress strip states, the empty-region rule.
- Bug A: buy 500 and stop 499.99 shows the verdict and no R figure; the boundary where the round-trip cost equals 1R, with the working in a comment. Bug B: the hidden-answer placeholder has no currency prefix in every money row. Each bug test is written first and a bug that does not reproduce is marked already fixed.
- Group 9 tests: the bat rules in `shell.css` (at least three bats, distinct durations from 15 to 30 seconds, one `@keyframes` for each bat, each switched off in a reduced-motion block, `pointer-events: none`, opacity at most 0.4, width at most 4rem, keyframes that move at every step, no `z-index` on any single bat rule) and the bats container (positive `z-index` above the Body, and below the Body in the reduced-motion block), and the other tests listed under Group 9 test handling. Changed in group 9: no text-under-a-bat contrast test exists, because text may fall below 4.5 to 1 only while a moving bat passes over it and the palette and static contrast rules are unchanged (Requirement 48.7).
- Sound tests: a fake audio context checks duration and the volume cap; one check confirms `skeleton/tones` resolves by package name from a test file; app-code tests check that the warning sound plays once on not fired to fired after an input event, and not on load or on a render with no input; a scan check confirms `skeleton/src/ui` holds no sound code.

Any new formula gets a test with a hand-worked example in a comment.

## Where the Bug Fixes Belong

- **Bug A (stop too tight).** The decision of whether the round-trip cost is at least 1R, or 1R is zero or below, belongs in Trade_Logic: a new pure function in `apps/trade-checker/src/` returns a flag or a code and no sentence (the `source-scan.test.ts` sentence check already covers every non-UI file). Trade_UI reads the flag, chooses which R figures to hide, and takes the verdict text from a Catalogue key.
- **Bug B (placeholder with a currency symbol).** A Trade_UI fix only. `outputs-panel.tsx`, `charges-table.tsx` and `break-even-panel.tsx` skip the `trade-currency` span when `fmt()` returned the hidden-answer label. No Trade_Logic file changes.

## Group 9: polish

Group 9 changes appearance, layout and a few display details in both apps, against the three reference images (`design-ref/physics-practise.png`, `trade-check.png`, `trade-simulate.png`, all three viewed). It changes no engine logic, no formula, no file under `apps/trade-checker/src` and no module under `apps/physics/src/physics` (Requirement 42.1). It adds no advice wording, no new dependency and no `ui.` key.

**Evidence limit.** The running apps were not viewed. Each layout statement below comes from reading the code and the CSS against the 1440px images. The 360px behaviour is reasoned from the CSS. Every item that depends on how the page looks carries a CSS-text test or a hand check item, and the hand check stays with the user.

**Where the images and the requirements differ.** `trade-simulate.png` shows a Runs input, a "Half the runs hit 8 or more" line, R-valued win and loss sizes, two deepest-drop tiles and an account-over-time chart. Requirements 28.2, 28.3, 29.6, 29.7 and 30.2 keep all of these out, and Requirement 42.3 repeats it, so none is built. The images also show RIP letters and wording such as "before you place it" in a subtitle. The RIP letters are drawn as shapes (Requirement 46.7), and the subtitle wording is not copied because it can read as advice. No image exists for the Physics Predict, Observe, Explain or Completed screens, so the Predict and Observe layout below is extended from the Practise image.

### Reuse Table extension (group 9)

"Stay green" means the test is not edited and still passes. "May change" names the appearance-only test, the assertion and the reason (Requirement 69).

| Item | Disposition |
|---|---|
| Shell header (`skeleton/src/ui/shell.tsx`) | exists, must change: three optional props. `subtitle` wraps the `h1` and a subtitle line in one brand cell. `moon` adds the Header_Moon cell. `footer` adds the Footer_Region. With none of the three, the header children stay H1, NAV, DIV. Stay green: `tests/ui-shell.test.tsx`, `tests/ui-entry.test.ts`, `tests/ui-keys.test.ts` (no `ui.` key, `Shell` is already exported). |
| Header_Moon | new, in `shell.tsx` (an empty `aria-hidden` element) and `skeleton/shell.css` (the image and the tilt). Stay green: `tests/shell-svg.test.tsx` parses the new image as XML. |
| Backdrop moon in `skeleton/theme.css` | exists, removed (the first image of `.hh-root::before`). May change: `tests/theme-contrast.test.ts` (the four-image assertion on the `::before` rule and the moon figures, because the moon is gone); `tests/theme-static.test.tsx` only if it holds an image-count assertion (the checks read for this design, namely data URLs only, empty `content` and no text in images, do not depend on the moon; the `@keyframes` and reduced-motion cases change for the bats, see the Bats row). Stay green: the cobweb and mist contrast figures, which are untouched. |
| Page background | exists, reuse as is: the `html, body` rule of `theme.css` paints the canvas. A CSS-text test pins it. |
| Scene_Strip placement | exists, must change: `skeleton/shell.css` and `shell.tsx` (the strip moves into the flow, the fixed 18.5rem padding goes). Stay green: `tests/ui-shell.test.tsx` (the `.hh-scene` element, `aria-hidden`, the `house` modifier), `tests/ui-shell-css.test.ts` (no `order`, `flex-wrap: wrap` kept). |
| Scene_Strip images | exists, extend in `shell.css`: richer images, RIP letters as shapes. Stay green: `tests/shell-svg.test.tsx`; the image names it looks for are kept (`--hh-scene-tree`, `--hh-scene-stone-a`, `--hh-scene-stone-b`, `--hh-scene-fence`, `--hh-scene-pumpkin`, `.hh-scene--house::before`, `.hh-physics-spider`). |
| Bats | exists, replaced: the one box of three bats (`.hh-root::after` and its `@keyframes` in `theme.css`) is deleted, and the Shell renders one decorative element for each bat, with its rule and `@keyframes` in `skeleton/shell.css` (Requirements 15, 47 and 48). Appearance-only tests that change, each with its reason: `tests/theme-static.test.tsx`, the case "has exactly one @keyframes rule" (the count in `theme.css` becomes zero, because the bat `@keyframes` move to `shell.css`); `tests/theme-static.test.tsx`, the case "has a prefers-reduced-motion block", only if no such block remains in `theme.css` (the block that stops the bats moves to `shell.css`); `tests/theme-contrast.test.ts`, the suite "bat images contrast" with its cases "finds the .hh-root::after rule and its images", "uses no gradient, opacity= or style= in any image", "reads at least one paint from every image", "keeps every opacity at most 0.4 and both text colours at 4.5 to 1 or more", "keeps every bat at least 1.5 to 1 against the page" and "gives the worked bat figures" (they look up the `.hh-root::after` rule, which leaves `theme.css`, so they read the bat rules in `shell.css`); and the `::before` image count and the moon figures of the same file (the moon left). The bat suite changes only because the bat rule leaves `theme.css`, not because of a new contrast test. The assertions and the worked bat figures (blend 70.8, 51.6, 100.6; text 9.56; orange 5.13; page 1.66) stay, because the opacity stays at 0.4. Stay green: the cobweb and mist figures. See Group 9: bats. |
| Header control wrapping | exists, extend: `shell.css`, `apps/trade-checker/ui/trade-checker.css`, `apps/physics/src/physics.css`. Stay green: `tests/trade-checker/ui-tabs.test.tsx` min-height check and `ui-market-toggle.test.tsx` CSS checks. Changed in group 10: task 10.11 changes the weight check from bold to 600; the min-height and min-width checks stay. |
| Footer_Region | new slot in `shell.tsx`. The two Trade footers, `footer.trade-footer` and `footer.trade-sim-footer`, exist and are mounted in the slot instead of the Card. Stay green: `tests/trade-checker/ui-charges-footer.test.tsx`, `ui-sim-footer.test.tsx`. |
| `PhysicsHeader` (`apps/physics/src/header/physics-header.tsx`) | exists, must change: one optional prop, `only`. With `only="steps"` it renders the progress strip alone. Default output is unchanged (the `only` prop is off by default; this approach is approved), so `tests/physics/header.test.tsx` stays green and is not edited. The check mark of the strip keeps its `role="img"` and `aria-label` (see Group 9: decorative glyphs). |
| Physics explore split | exists, must change: `PredictSlot` and `ObserveSlot` get one optional prop, `showCircuit`, default true; `apps/physics/src/app.tsx` moves the explore wrapper into the Card and the circuit into the Stage. Stay green: the explore slot tests (default prop) and the one-screen check of `tests/physics/visual-theme.test.tsx`. |
| Circuit width and label sizes | exists, must change: `apps/physics/src/physics.css`. Appearance-only tests that change: `tests/physics/label-fit.test.ts` (its layout model assumes the 26rem cap) and, in `tests/physics/theme-css.test.ts`, the 26rem and single-label-size assertions only. Both must still prove circuit labels of 16px to 24px at every window width from 360px to 1400px; the palette, `@keyframes` and `transition` assertions of the second file stay. |
| Lantern size | exists, must change: a size rule in `physics.css` scoped to the lantern inside the current hint element (`.hh-feedback__hint`), so the small lanterns of the earlier hints keep their size. Stay green: `tests/theme-ghost.test.tsx`, `tests/hint-stack.test.tsx`, `tests/theme-bounds.test.ts`, `tests/theme-ghost-svg.test.tsx`. |
| Physics Card layout | exists, CSS only in `physics.css` (uses `order`, which the Physics sheet already uses and which only the Trade_UI sheets and `shell.css` forbid). `PractisePanel` DOM order is unchanged. |
| Hint heading in the hint box | exists, must change: `practise-panel.tsx` and `practise-parts.tsx` (one optional prop, default off, for the heading; a second optional prop for the assumptions, see the next row); `apps/physics/src/stage/hint-note.tsx` (one optional prop, `part`). Stay green: `tests/physics/hint-note.test.tsx` (default `part` is both), `tests/hint-stack.test.tsx`, `tests/theme-ghost.test.tsx`, `tests/trade-checker/ui-learn-hiding.test.tsx`. |
| Assumptions_Button and the fold prop | new, app-local: `apps/physics/src/stage/assumptions-button.tsx`, built on `Button`. Existing, must change: `skeleton/src/ui/practise-panel.tsx` (and `practise-parts.tsx` only if the render needs it) gain one optional prop, default off, that folds the assumption texts on Practise. The explore slots and the phase screen do not change. Stay green: `tests/physics/content-assumptions.test.tsx` (unchanged, panel prop absent), the note-rule blocks of `tests/physics/theme-css.test.ts`, the shared UI source scan (no banned substring in the prop name or comments), the Trade learning mode tests. Appearance-only tests that change: none (`tests/physics/visual-theme.test.tsx` is unchanged). New test: `tests/physics/assumptions-fold.test.tsx`. |
| Trade decorative glyphs | exists, must change: `warnings-panel.tsx`, `details-button.tsx`, `market-toggle.tsx`, `trade-checker.css`. Stay green: `tests/trade-checker/ui-market-toggle.test.tsx`, `ui-inputs.test.tsx`, `ui-verdict.test.tsx`, `ui-warnings.test.tsx`. Changed in group 10: task 10.11 changes the weight check of `ui-market-toggle.test.tsx` from bold to 600; the other checks stay. |
| Physics progress-strip done mark and `Icon` | exists, no markup change: the strip's check mark in `apps/physics/src/header/physics-header.tsx` keeps its `role="img"` and `aria-label` (the text of `physics.header.step-done`), and `skeleton/src/ui/icon.tsx` keeps drawing each glyph in an `aria-hidden` span. One new test is added. Stay green: `tests/physics/header.test.tsx` and the shared UI tests that render `Icon`. |
| Trade block headings | exists, must change: `tiles.tsx` (a new `h2` from the one new key `trade.tiles.title`), `price-ladder.tsx` and `checks-list.tsx` (their existing `h3` becomes `h2`, with the same element, classes and existing keys), `trade-app.tsx`. May change: `tests/trade-checker/ui-example-a11y.test.tsx` (the title only). |
| US footer sources | exists, must change: `apps/trade-checker/ui/trade-footer.tsx`. The rate data files are not touched. Stay green: `tests/trade-checker/ui-charges-footer.test.tsx` (it reads `sourcesFor` itself). |
| Tombstone size | exists, must change: `trade-checker.css` (`.trade-tombstone`). Stay green: `ui-warnings.test.tsx`, `ui-verdict.test.tsx`, `ui-edge.test.tsx`, `ui-sim-verdict.test.tsx`. |
| Streak-loss line | new: `apps/trade-checker/ui/streak-loss-line.ts` (the decision) and `simulator-panel.tsx` (the line). |
| Three Simulate sentences | exists, must change: `simulator-panel.tsx`. May change: `ui-simulator.test.tsx`, `ui-sim-stage.test.tsx`, `ui-sim-streak-figures.test.tsx` (where they read the numbers). |
| Histogram hiding | exists, must change: `streak-histogram.tsx` and a pure helper in `apps/trade-checker/ui/`. |
| `SelectField` | exists, removed from `apps/trade-checker/ui/fields.tsx`. The keys `trade.field.market` and `trade.market.*` stay, because `apps/trade-checker/src/trade-keys.ts` lists them and `tests/trade-checker/trade-keys.test.ts` pins the `trade.market.` count at 3 (settled decision, Requirement 66). Only the component goes. |
| i18n keys | new, `physics.*` and `trade.*` only, English as a string and Bengali as a Needs_Review_Entry. Stay green: `tests/ui-keys.test.ts`, `tests/trade-checker/trade-keys.test.ts`, `tests/trade-checker/sim-keys.test.ts`. |

```mermaid
flowchart TD
  Shell --> Header
  Shell --> Body
  Shell --> FooterRegion[Footer region slot]
  Shell --> SceneStrip[Scene strip, last in flow]
  Header --> Brand[Brand cell: h1 and subtitle]
  Header --> Moon[Header moon cell]
  Header --> Nav[Steps or tabs]
  Header --> Toggles[Market, language, mute]
  Body --> Stage
  Body --> Card
```

### One-row header (Requirement 43)

- **Shell.** With `subtitle` given, the header holds a brand cell (`hh-shell__brand`) that wraps the `h1` and a subtitle paragraph. Without it, the `h1` stays a direct child. The header stays a wrapping flex row. The brand cell does not grow, the nav cell takes the free space and centres its content, and the toggles keep `margin-inline-start: auto`. At 1440px, name, moon, nav and toggles fit one row, as the images show. The existing wrap rules take over below that width.
- **Physics.** The `h1` shows the app name once. `PhysicsHeader` is called with `only="steps"`, so the second name (`hh-physics-header__name`), the subtitle and the counter no longer come from it. The subtitle is built in `physics-header.tsx` by a small exported function that uses the existing `physics.header.*` keys, and the default render of `PhysicsHeader` uses the same function. The Shell receives it through `subtitle`.
- **Counter.** A new `ProblemCounter` component in `apps/physics/src/stage/` renders "Problem X of Y" from the existing `problemCounter` of `header-model.ts` and the existing keys, and returns nothing while `problemId` is null. It goes in the Card (see Physics: card layout).
- **Trade.** `subtitle` comes from three new `trade.subtitle.check`, `trade.subtitle.learn` and `trade.subtitle.simulate` keys, chosen by the active tab. The English wording is neutral about taking a trade, for example "Check the costs and risk of one trade" for the Check tab.
- **Test.** The Shell test gains a case: the Physics app renders one element with the app name.

### Header moon (Requirement 44)

- **Cell.** `moon` adds `<div class="hh-shell__moon" aria-hidden="true">` between the brand cell and the nav. It is a flex item with its own fixed size, so it can never sit under a control. The image is a crescent data image in `shell.css`, and `transform: rotate(-20deg)` tilts it about 20 degrees to the left. The Header_Moon is not animated.
- **Colour.** The design does not fix a grey. The Implementer chooses a grey fill and opacity that stay visible against the background `#1a1423` at a contrast of at least 3 to 1, and shows the working in a comment of a new test in the style of `tests/theme-new-colours.test.ts`. No text sits on the moon, so the 4.5 to 1 text rule has nothing to apply to.
- **Backdrop.** The first image of `.hh-root::before` in `theme.css` is removed. The three remaining entries of `background-repeat`, `background-position` and `background-size` become `no-repeat, no-repeat, repeat-x`, `left top, right top, left bottom` and `9rem 9rem, 9rem 9rem, 24rem 8rem`. The `hh-fog-drift` keyframes in `shell.css` list four positions today, so both of its `from` and `to` lists are cut to the same three entries in the same edit, or the animation would address a position that no longer exists.
- **Contrast.** The cobwebs and the mist keep their images and their 0.2 opacity, so the existing contrast figures for text over them hold. Changed in group 10: the wave mist is removed from `theme.css` (Requirement 92), and the cobweb figures still hold. The moon only ever added a lighter patch near the top right, so removing it cannot lower any text contrast.
- **Tests.** `theme-contrast.test.ts` changes its image count and drops the moon figures (appearance-only, reason: the moon moved out). `theme-static.test.tsx` changes only if an image-count assertion exists in it.
- **Hand check.** At 360px, 768px and a laptop width, in English and Bengali, the moon covers no control.

### Full-height background and the bottom-pinned strip (Requirements 45 and 46)

**Background.** The `html, body` rule of `theme.css` already paints the canvas with the background colour, and a canvas background fills the window whatever the height of `.hh-root`. The design keeps that rule and adds a CSS-text test that it exists. One fact to know: `--hh-color-background` is defined on `.hh-root`, so the `html, body` rule uses its `#1a1423` fallback, which equals the app value today. A palette change would have to change both. Whether the colour fills the area outside the 48rem column is not verified without running the app.

**Strip options.**

| Option | What it does | Trade-off |
|---|---|---|
| A. `position: fixed` at the bottom of the window | Strip always at the window bottom | Content scrolls over the scenery, so text sits over images at every scroll position, and the new richer images would each need a text-contrast figure. The strip would also overlay the last content. |
| B. In the flow, last child of a full-height column | The Shell is a flex column with `min-height: 100dvh` (with a `100vh` fallback first). The strip has `margin-top: auto` and `flex: none`. On a short page it sits at the window bottom. On a tall page it sits at the end of the page. | No text ever sits over the scenery and the last content cannot be covered. On a tall page the strip is seen only at the end of the scroll. |
| C. `position: absolute` at the bottom of `body` | Strip at the page end | Needs reserved bottom padding to keep content clear, which is the fixed padding Requirement 46.4 removes. |

Option B is the one this design uses, because it is the only one that keeps both existing rules, scenery below the Body in stacking order and scenery that ignores the pointer, with no new contrast obligation and no padding band.

- **Structure.** `.hh-shell` becomes `display: flex; flex-direction: column; min-height: 100dvh`. The header, body and footer region are `flex: none`. The strip is the last child: `margin-top: auto`, `position: relative`, `z-index: 0`, height 18.125rem (290px) as today. The Body and header keep `z-index: 1`. The fixed `padding-bottom: 18.5rem` of `.hh-shell` is deleted. The footer region keeps a block-end margin of at least 1rem, so content never touches the scenery.
- **Full width.** The strip is wider than the 72rem Shell. It takes `width: 100vw` and `margin-inline: calc(50% - 50vw)`, the same breakout the Shell already uses for its own width. Because `100vw` includes a vertical scrollbar, `overflow-x: clip` is added to the `html, body` rule of `theme.css`, so no sideways scroll appears (Requirement 8.7). The right edge of the strip can lose the scrollbar width, about 15px, and no image is placed within that margin.
- **Not cut off (Requirement 46.8).** Image positions use percentages and sizes use `min()` or `clamp()` in `rem`. Below about 40rem a `@media` block replaces the layer lists with a shorter list (one tree, two stones, one pumpkin, the fence), so nothing overlaps or runs off the edge at 360px. The house keeps `inset-inline-end: 26%` and a width of at most 15rem.
- **Hand check.** Short page and tall window, and tall page and small window, at 360px, 768px and a laptop width: no empty band below the strip, nothing cut off at either side, and no scenery under text.
- **Tests.** A CSS-text test over `shell.css`: `.hh-scene` sets `pointer-events: none` and a lower `z-index` than the Body, and no `padding-bottom` of 18.5rem remains on `.hh-shell`.

### Richer scenery and the relaxed image rules (Requirements 46.5 and 47)

- **Moon and Scene_Strip images** may use soft glows and fuller colour, for example a radial gradient behind each pumpkin and lit windows with a glow. No existing test reads fill rules in `shell.css`: `tests/shell-svg.test.tsx` only parses each image as XML. The flat-fill, no-gradient tests that exist read `theme.css`, whose remaining images are the cobwebs, mist, bats, candles and lantern, none of which change in kind.
- **Content.** Dead trees on both sides, tilted gravestones, an iron fence, several glowing pumpkins, the existing drifting fog, and the house for Physics. The RIP letters are drawn as paths, never `<text>`. If letters drawn as shapes cannot be read as letters at gravestone size, the Implementer stops and reports (Requirement 2.1) and does not add a `<text>` element.
- **Bats.** The bats keep flat fills and an opacity of at most 0.4, and text may fall below 4.5 to 1 only while a moving bat passes over it (palette and static contrast rules unchanged). Changed in group 9: an earlier version of this design kept the bats as one moving layer with the single `@keyframes` of `theme.css` and did not split them. That is superseded. The bats are separately moving bats, each with its own `@keyframes` in `shell.css`; see Group 9: bats.
- **Other keyframes.** Every other `@keyframes` stays in `shell.css` with its off rule inside a `prefers-reduced-motion` block: the fog drift and the lantern flicker already exist, and group 9 adds none besides the bat keyframes. `ui.css` stays free of animation and `physics.css` keeps its one flicker.

### Group 9: bats (Requirements 7, 15, 47 and 48)

The bats fly around the whole screen, above the Content. Each bat has its own looping path across the full width and height of the viewport and its own duration between 15 and 30 seconds. This replaces the single 60-second drift of three bats in one box. Changed in group 9: text may fall below 4.5 to 1 only while a moving bat passes over it; the palette and every static contrast rule are unchanged (Requirement 5 criterion 10 and Requirement 48 criterion 7).

- **Markup.** `shell.tsx` renders a bats container after the Scene_Strip (a decorative `div` with `aria-hidden="true"`, no text, no interactive content) that holds four empty bat elements. Four is the design's count; the requirement is at least three. Each bat has its own class so that its path and duration differ. No banned substring appears in `shell.tsx`.
- **Placement.** The container is `position: fixed` over the whole viewport with `pointer-events: none` and a stacking order above the Header and the Body (the Header and Body keep 1, the Scene_Strip keeps 0, the container takes 3). It is out of flow, so the bottom-pinned strip stays the last in-flow child. It is not inside the Scene_Strip, because the strip is its own stacking layer below the Body and would trap the bats under it. Changed in group 9: a fixed container forms its own stacking context, so a `z-index` on one bat cannot move that bat relative to the Body. The stacking order is therefore set on the container only, and no single bat rule sets a `z-index` (Requirement 48 criteria 1, 6 and 11).
- **Paths and durations.** Each bat has one `@keyframes` rule in `skeleton/shell.css` that moves it from just outside one side of the viewport to just outside the other side, through at least three waypoints at different heights, in `vw` and `vh` units, so that the path covers both the width and the height. The four durations are 16, 19, 23 and 28 seconds. They are all different and all between 15 and 30. Each animation loops with no end. Delays differ, so the bats do not start together. Changed in group 9: the keyframes never hold a bat still. Every step moves the bat, with no pause and no two consecutive steps at equal positions (Requirement 48 criterion 12).
- **Look.** Each bat is a flat-fill SVG data image on its own element. The fill is the existing bat colour, and the element opacity is 0.4 or lower. No gradient and no text. Each bat is at most 4rem wide. The bats are small and sparse, and ignore the pointer, so every control stays pressable.
- **Reduced motion.** In the `prefers-reduced-motion` block of `shell.css`, each bat has `animation: none` and a fixed resting position, and the bats container takes a stacking order below the Body (below 1). The bats then sit behind the Content and do not move. No single bat gets a `z-index`. The bat `@keyframes` names are each listed in that block, as the CSS-text test of Requirement 7.8 requires.
- **`theme.css`.** The `.hh-root::after` rule, its three-bat image list, its drift `@keyframes` and its entry in the reduced-motion block are deleted. `theme.css` then holds no `@keyframes`. A reduced-motion block remains in `theme.css` only if some other rule there still needs one; the task checks this before it edits the static test.
- **Contrast.** The bats are above the text, so text sits under a translucent bat. Changed in group 9: the two limits cannot both hold. With bat `#8a63c7` blended over both the text and the background `#1a1423`, orange text `#ff9a3c` keeps 4.5 to 1 only at a bat opacity of at most 0.3178, while the 1.5 to 1 visibility rule needs at least 0.3319. At 0.4 the orange text under a bat is 3.74 to 1. The decision: the bats stay above the Content at an opacity of at most 0.4, and text may fall below 4.5 to 1 only while a moving bat passes over it. The palette and every static contrast rule are unchanged. No text-under-a-bat contrast test is added, and the opacity is never lowered to fix text contrast (Requirement 48 criteria 7 and 8, "Removed in group 9"). The bats keep at least 1.5 to 1 against the page background (Requirement 48.9). Under reduced motion the bats sit behind the text, where the existing model applies (text over a bat, worked figure 9.56 at 0.4).
- **Appearance-only tests that change, with the reason.** `tests/theme-static.test.tsx`, the case "has exactly one @keyframes rule": the count in `theme.css` becomes zero because the bat `@keyframes` move to `shell.css`. `tests/theme-static.test.tsx`, the case "has a prefers-reduced-motion block": only if no such block remains in `theme.css`, because the block that stops the bats moves to `shell.css`. `tests/theme-contrast.test.ts`, the suite "bat images contrast" and its cases listed in the Bats row of the Reuse Table: they look up `.hh-root::after`, which leaves `theme.css`, so they read the bat rules in `shell.css`; they change only because the bat rule leaves `theme.css`, not because of a new contrast test, and the worked figures stay because the opacity stays 0.4. `tests/theme-contrast.test.ts`, the `::before` image count and the moon figures: the moon left. Stay green: `tests/shell-svg.test.tsx` (each bat image parses as XML), `tests/ui-shell-css.test.ts`, the cobweb and mist figures.
- **New tests.** A CSS-text test over `shell.css` that finds at least three bat rules, each with its own `@keyframes`, distinct durations from 15 to 30 seconds, `pointer-events: none`, opacity at most 0.4, a width of at most 4rem, keyframes that move the bat at every step, and no `z-index` on any single bat rule; the same test checks the bats container: a positive `z-index` above the Body, and a lower `z-index` below the Body inside the reduced-motion block, which also holds the off rule for each bat; a Shell test that the bats container is `aria-hidden`, holds no text and is not inside the Scene_Strip.
- **Hand check.** The bats cross the window without blocking a click, and under reduced motion they stand still behind the panels. The path coverage of the full viewport is reasoned from the keyframes and is not observed.

### Narrow windows and Bengali (Requirement 49)

- Header controls (`.hh-shell__header`, `.hh-shell__nav`, `.hh-shell__toggles`, `.trade-tabs`, `.trade-tab`, `.trade-market-group`, `.trade-market-button`, `.hh-physics-steps`, `.hh-physics-steps__item`) allow wrapping with `flex-wrap: wrap`, set no fixed `width` or `height`, and never `overflow: hidden`. They keep only the `min-width` and `min-height` of 44px that exist. Changed in group 9: Requirement 82 gives `.trade-tabs` `width: fit-content` with `max-width: 100%`. That is not a fixed width: the bar still follows its tabs, grows when they wrap, and never exceeds its container.
- Tab and toggle labels use `white-space: normal` and `overflow-wrap: anywhere`, so a long Bengali label grows the control and wraps inside it.
- The brand cell and the nav can shrink (`min-width: 0`), and the toggles move to a new row as one group.
- A CSS-text test reads `shell.css` and the two app sheets and checks, for each class above, that it allows wrapping and sets no fixed width and no clipping.
- Hand check at 360px, in English and in Bengali: no label is cut and the page does not scroll sideways.

### Footer region and the long statements (Requirements 57 and 59)

- **Slot.** `footer` renders `<div class="hh-shell__footer">` between the Body and the strip. It is a `div`, not a `footer`, because a `footer` element may not contain another `footer`. The apps pass their own `<footer>` elements, so `footer.trade-footer` and `footer.trade-sim-footer`, which the footer tests select, keep their tags and classes. `Shell` is already in the runtime export list, so no export changes.
- **Check tab.** `TradeFooter` is mounted in the slot. Charge sources and the date checked sit at the start, "Delivery (CNC)" and "Zerodha" as plain text, and "Not investment advice" at the end, in the same space-between layout that `.trade-sim-footer` already uses. Changed in group 9: "at the end" now means the last line. It is no longer pushed to the right edge (Requirement 81).
- **Simulate tab.** `SimFooter` is mounted in the slot: the independence and cluster statement at the start, "Not investment advice" at the end.
- **Learn tab.** No footer, as today. Both footers stay mounted and are hidden with the existing `trade-tab-off` class when their tab is not showing.
- **Long statements.** `NotesPanel` (the scope statement and the 1R definition), the assumption statements of Requirement 27 criterion 3 and the Simulate independence statements move into the same Footer_Region, on the lines after the first line (Requirement 59.1 and 59.3). They stay on screen with no button press, so the "keeps the scope, 1R and assumptions statements on screen" test in `ui-charges-footer.test.tsx` (it reads the page text and `.trade-assumptions`) stays green. The Stage "Assumptions (M)" Details_Button and its list of rate assumptions stay where they are (Requirement 59.4). The cost of this choice: the footer grows tall and the sources line is no longer the only line. The tests `ui-charges-footer.test.tsx` and `ui-sim-footer.test.tsx` change only where a test reads a statement by its old parent element, each named in its task as an appearance-only change (Requirement 59.6).

At a laptop width the Card and the Stage should differ in height by no more than one tile row (Requirement 59.3). That is a hand check and is not verifiable without running the app.

### Decorative glyphs (Requirement 60)

Generated content is read by some screen readers, so each glyph moves into its own empty element that carries `aria-hidden="true"`, and the CSS `::before` of that element draws it. This works in every browser, which is why the design does not rely on the alternative-text form of `content`, whose support is not uniform.

| Glyph | File | Change |
|---|---|---|
| Tombstone dagger on a warning stone | `apps/trade-checker/ui/warnings-panel.tsx`, `trade-checker.css` | Each warning `li` starts with an empty `<span class="trade-tombstone-mark" aria-hidden="true">`. The dagger is drawn by that span. The rule `.trade-tombstone::before` is narrowed to `.trade-sim-stones .trade-tombstone::before`, because the Simulate stones sit in a list that is already `aria-hidden`. |
| Shape marks of the five warnings | `warnings-panel.tsx`, `trade-checker.css` | The name span gets an empty child `<span class="trade-shape-mark trade-shape-{id}" aria-hidden="true">` before the text. The `::before` content of `.trade-shape-*` moves to that child, together with the margin. |
| Arrows of Details buttons | `apps/trade-checker/ui/details-button.tsx`, `trade-checker.css` | `DetailsButton` renders the label followed by an empty `<span class="trade-details-arrow" aria-hidden="true">`. The arrow is drawn by that span and turns when `aria-expanded` is true. |
| Check mark of a selected market button | `apps/trade-checker/ui/market-toggle.tsx` | The literal check mark and its space move into `<span aria-hidden="true">` before the label. |
| Done mark of a finished Physics step | `apps/physics/src/header/physics-header.tsx` | No markup change. The literal check mark already sits in a `span` with `role="img"` and an `aria-label` that holds the text of `physics.header.step-done` ("Done"), so a screen reader announces "Done" once for each finished step and never the glyph name, in English and in Bengali. The `only` prop of task 9.8 must keep this span as it is. A new test renders a strip with at least one finished step and checks that each finished step has one element whose accessible name equals that text, and that no accessible name in the strip holds a check mark character (Requirement 60.10). |
| Glyphs of `skeleton/src/ui/icon.tsx` | `skeleton/src/ui/icon.tsx` | No change. `ICON_CHECK` and `ICON_CORRECT` are drawn inside a `span` with `aria-hidden="true"`, next to a text that carries the state (the language toggle, the correct-step result and the revealed-step marker). No glyph without an `aria-hidden` wrapper or a neighbouring text is added to `skeleton/src/ui` (Requirement 60.11). |

- `textContent` of a selected market button stays "✓ India ₹", because `textContent` includes text inside an `aria-hidden` element. `tests/trade-checker/ui-market-toggle.test.tsx` and `ui-inputs.test.tsx` stay green. A new test checks that the accessible name holds no check mark character (Requirement 60.7). Changed in group 10: task 10.11 changes the weight check of `ui-market-toggle.test.tsx` from bold to 600; the other checks stay.
- `tombstone.textContent` and the label text of each Details button stay the same, because the new spans are empty and the glyphs come from CSS.
- The shape or text that marks a state stays, so no state shows by colour alone.
- If a Trade stylesheet test reads the old selectors, the Implementer names it and treats it as appearance-only, with that reason.
- **Search result for the Physics side.** A search of `skeleton/` and `apps/physics/` (TypeScript, TSX, CSS and the catalogues) for a literal or escaped check mark, cross mark, arrow or triangle character, and for CSS `content` values, found only these: the escapes in `skeleton/src/ui/icon.tsx`, the check mark of the progress strip, and empty-string `content` on `.hh-pumpkin::before`, `.hh-root::before`, `.hh-root::after` (all in `theme.css`; the last leaves with the bats) and `.hh-scene--house::before` (`shell.css`). These draw images and hold no character. The multiplication and division signs in Physics catalogue text (for example "V = I × R" and "R = V ÷ I") are formula content, read as text, and out of scope. A later change that adds any other glyph follows the rules above.

### Physics

**Predict and Observe balance (Requirement 50).** Today the explore wrapper and the practise stage both sit in the Stage column, and the Card column holds only an empty practise wrapper, so half the page is blank. The design splits the explore content between the columns:

- `PredictSlot` and `ObserveSlot` take an optional prop `showCircuit`, default true. The app passes false.
- A new `ExploreCircuit` component in `apps/physics/src/stage/` draws the same circuit in the Stage from the same app state (`prediction`, `pressed`). It sits in `.hh-physics-stage` with the caption and the spider, and returns nothing outside the Predict and Observe phases.
- The explore wrapper `.hh-physics-explore`, with the screen, the prediction choices, the result and the Next button, moves into the Card. The one-screen check of `visual-theme.test.tsx` does not depend on the column.
- The practise wrapper (`.hh-physics-practise`) and the practise Stage are rendered only while the phase is practise, read from the engine state, so no empty wrapper takes a column.
- No reference image exists for these screens, so this layout is extended from the Practise image. Another option, one wide block across both columns, was not used because it loses the circuit-left, controls-right look of the Practise image. If a test pins `.hh-physics-practise` in another phase, the Implementer reports it instead of editing it.
- The balance is a hand check. The Explain and Completed screens keep their one-sided look, because Requirement 50 names only Predict and Observe.

**Larger circuit and the label band (Requirement 51).**

- `max-width: 26rem` leaves `.hh-circuit`, which keeps `width: 100%` and `box-sizing: border-box`, so the circuit fills the Stage.
- **Why a single label size cannot work.** An SVG label is `F` units high, so on screen it is `F x D / 320` px, where `D` is the drawn width and 320 is the view box width. For one `F`, the band of 16px to 24px holds only while the largest `D` is at most 1.5 times the smallest. With the smallest `D` at about 324 (a 360px window), the largest `D` would be about 486. The Stage reaches about 624 at 1440px, so one size fails there.
- **Design.** The label size steps with the Stage width. `.hh-shell__stage` becomes a size container (`container-type: inline-size`, named, set in `physics.css`), and three `@container` blocks set the font size of the five label classes. In each block the largest `D` is at most 1.5 times the smallest, and `F` is chosen between `16 x 320 / Dlow` and `24 x 320 / Dhigh`. One valid set, to be fixed by the Implementer with a hand-worked comment:

| Block | `D` from to | `F` | Label height at each end |
|---|---|---|---|
| Base | 288 to 420 | 18 (1.125rem, as today) | 16.2px, 23.6px |
| Middle | above 420 to 600 | 12.5 | 16.4px, 23.4px |
| Large | above 600 to 800 | 9 | 16.9px, 22.5px |

- **Check against the layout.** The Shell is `min(72rem, 100vw - 2rem)` wide and the two columns share the space by `flex: 1 1 28rem` and `1 1 20rem` with a 1.5rem gap. At a 360px window the wrapped Stage is 328px, so `D` is 324 and the label is 18 x 324 / 320 = 18.2px. At an 823px window the Stage is still wrapped at 791px, so `D` is 787 and the label is 9 x 787 / 320 = 22.1px. At 824px the columns split and `D` is about 444, so the label is 12.5 x 444 / 320 = 17.3px. At 1400px the Stage is about 628px and `D` about 624, so the label is 9 x 624 / 320 = 17.6px. All four are inside 16px to 24px.
- **Browsers without container queries** keep the base size, which fits only a narrow Stage. This is a limit of the design, listed in the hand check.
- **Tests.** The band test must still pass at every window width from 360px to 1400px. `label-fit.test.ts` today computes `D` from a layout formula that assumes the 26rem cap and the old paddings, and `theme-css.test.ts` asserts `max-width: 26rem` and the single label font size. Both change as appearance-only tests (Requirements 51.4, 51.5 and 69): the label-fit test models the three width-dependent label sizes and the new column layout, and the theme CSS test replaces its 26rem and single-size assertions with the container-query sizes. Each changed test still proves labels of at least 16px and at most 24px at every window width from 360px to 1400px, checks the two ends and every width where the label size or the column layout changes, and carries the hand-worked figures above in a comment. The palette, `@keyframes` and `transition` assertions of the theme CSS test stay.

**Larger lantern (Requirement 52).** A rule in `physics.css`, scoped to `.hh-physics-practise .hh-feedback__hint .hh-ghost` so that the small lanterns of the earlier hints keep their size, sets a width and height of about 3rem, so the lantern is clearly larger than 1.25rem inside the hint box. `theme.css` keeps its 1.25rem box, so the Trade learning mode does not change. The class names, `boundGhostLevel`, the three levels and the ghost tests are untouched. The flicker animation of `shell.css` stays, with its off rule. Update (task 10.30, Requirement 107): in Physics the current-hint lantern is 3.5rem by 4.75rem (previously 4.5rem from task 9.40).

**Card layout (Requirement 53).** All reordering is CSS in `physics.css`; `PractisePanel` is unchanged for it.

- `.hh-physics-practise` becomes a grid and `.hh-practise` inside it takes `display: contents`, so the panel's children and the new counter become grid items. Top row: the counter (an `aria-hidden` dot separates it from the step position), then the step position (`.hh-step-position`), then the candles and the tries text at the right.
- Below that: the prompt (`.hh-prompt`, in large type), the answer row (the existing `.hh-form` already puts the answer, unit and button on one row), the misconception box, the hint box, then the timing line.
- Inside `.hh-feedback`, which is a flex column, `order` puts the misconception first, then the current hint, then the earlier hints (see Earlier hints below). The DOM order stays message, earlier hints, hint, misconception (Requirement 18.8).
- The "Practise" `h2` stays in the document and is drawn visually hidden by a CSS clip rule written in `physics.css` (no hiding class name, so the `visual-theme` regular expression is not met by anything). The givens list stays visible below the timing line, because the images do not show it but the circuit labels do not replace it; this is a hand-check item.
- **Trade-off.** `display: contents` on a `section` that has an accessible name can drop its region role in some browsers. The Card is already a labelled region, so the loss is small. If it proves a problem, Requirement 53.6 allows a change to `PractisePanel`, with the file and the reason named and the Trade learning mode unchanged.

**Hint heading and timing line (Requirement 54).**

- `PractisePanel` and `FeedbackPanel` take an optional prop, a function from the hint level to a React node. When given, the node is rendered inside the existing `p.hh-feedback__hint`, between the lantern and the label. A `p` cannot hold a heading element and `tests/hint-stack.test.tsx` and `theme-ghost.test.tsx` select `p.hh-feedback__hint`, so the node is a `span`. With the prop absent the output is identical, so the Trade learning mode is unchanged. The prop name avoids the banned substrings of `skeleton/src/ui`.
- A new function in `hint-note.tsx` builds the heading text, "Lantern: Hint N of 3", from the existing `physics.hint.*` keys and the engine hint level. `HintNote` uses the same function, so there is one source for the text.
- `HintNote` gets an optional prop, `part`, with the default "both". The app passes "timing" and the timing line renders under the box. `tests/physics/hint-note.test.tsx` renders the default and stays green.
- In Physics CSS the hint paragraph is a two-column grid: the lantern in the first column across both rows, the heading (uppercase, small) over the hint text. The original label and level spans stay in the document and are not shown in Physics, because the heading carries the same words. The Trade learning mode still shows them.

**Earlier hints (Requirement 55).** The earlier hints sit outside the Hint_Box, below it and above the timing line. They are today in `div.hh-feedback__earlier`, before the current hint in the DOM, and the DOM order stays as it is. The place is reached by CSS in `apps/physics/src/physics.css` alone: in the flex column `.hh-feedback`, `order` puts the misconception first, the current hint (the Hint_Box) second and the earlier block third, and the timing line, which `HintNote` renders after the panel, follows because the practise grid places it last. Only the current hint has the box border, the large lantern and the heading; the earlier hints keep their small lanterns and plain text, so no wrapper element and no change to `FeedbackPanel` is needed for this. They stay in the document and reachable, with no "Show earlier hints" button. The Trade learning mode shows its stack as today. Stay green: the hint stack test, the ghost tests and `ui-learn-hiding.test.tsx`, none edited.

**Assumptions button (Requirement 56).** The ideal-battery statement stays on screen with no button press, on Predict, Observe and Practise, so the product rule holds. On Practise, every other assumption text sits behind one Assumptions_Button. For the energy problem, which has no ideal-battery statement, all its assumption texts sit behind the button, and no bare "Assumptions" heading shows while it is closed. On Predict and Observe both notes stay visible and there is no button: the shared phase screen renders every Phase_Content key as its own paragraph before the slot, so a slot cannot fold one. No code stamps an id on shared markup, and no layout effect is used.

- **Button.** `AssumptionsButton` in `apps/physics/src/stage/assumptions-button.tsx` is built on `Button` and sits at the top right of the Stage on the Practise step only, as the Practise image shows. It sets `aria-expanded` and `aria-controls`. Its open state is `useState` in `PhysicsApp`, closed on load, in memory only. `PhysicsApp` also creates one id for the controlled block with React's `useId`, and hands the same id to the button and to the panel prop. The id is made in app code, so nothing is stamped on shared markup afterwards.
- **Shared prop.** `skeleton/src/ui/practise-panel.tsx` gains one optional prop, default off, and `practise-parts.tsx` changes only if the render needs it. The prop is one object with three fields: the open state, the key of the one assumption that stays on screen, and the id of the folded block. Its name is built from words that avoid the substrings the scan of `skeleton/src/ui` bans (`bulb`, `light`, `dim`, `sound`, `audio`, `voltage`, `resistance`, `lamp`, `flicker`, `glow`, `color`, `colour`, `volume`, `ohm`), and so are its type names and every comment the change adds; a name such as "fold" with the words "assumptions", "open", "keep" and "id" is safe. With the prop absent, the panel renders exactly the markup it renders today, byte for byte, so the Trade learning mode and `tests/physics/content-assumptions.test.tsx` are unchanged.
- **With the prop present.** The top level keeps one "Assumptions" `h3.hh-subheading` and one `ul` before the givens, so the 9.37 givens selectors (the second `h3.hh-subheading` and the second `ul` under `.hh-practise`) still find the givens. When a text is kept, the heading and the list are visible, the kept text is a list item, and the other texts sit in one nested list item that carries the given id and the `hidden` attribute while the state is closed. When none is kept (the energy problem), the heading and the list both carry `hidden` while closed, and the list carries the id, so no bare heading and no empty note box shows. The `hidden` attribute keeps the text in the document, takes it out of the visible page and out of the accessibility tree, and matches `aria-expanded="false"`. When the state is open, the attribute is absent and the text shows in the same render. For the energy problem no key equals the kept key, so every assumption text sits in the block.
- **Explore steps.** No change. Predict and Observe keep both notes visible as today, with no button. The slots, the phase screen and the explore tests stay as they are (Requirement 56.9).
- **CSS.** No hiding rule is added in `physics.css`: the hiding is the `hidden` attribute on the block, not a selector. The two note selectors pinned by `tests/physics/theme-css.test.ts` (which forbid `display: none` on those exact selectors) are not touched, so its note blocks stay green.
- **Tests that change.** None. `tests/physics/visual-theme.test.tsx` stays unchanged (Requirement 56.10), because both notes stay visible on Predict and Observe. New test `tests/physics/assumptions-fold.test.tsx`: for all five problems, open and closed, the givens are still the second `h3.hh-subheading` and the second `ul` and come before the question; the fold keeps the ideal-battery text visible, hides the rest while closed and shows it when open; energy-1 shows no bare heading while closed.
- **Tests that stay.** `tests/physics/content-assumptions.test.tsx` (the cases "shows both shared texts for the four circuit problems" and "shows only its own text for energy-1 and neither shared text") renders the panel with the prop absent and is not edited. The note-selector blocks of `tests/physics/theme-css.test.ts`, the Trade learning mode tests, the Physics source scan (no `document` use) and the shared UI source scan stay green.
- **Stage.** The Stage holds no assumption text (a caption and a status line), so nothing there is folded.

### Trade checker

**Headings (Requirement 61).** The tiles block gets a new `h2` from a new `trade.tiles.title` key. `PriceLadder` and `ChecksList` already render an `h3` for their own block ("Price levels", "Checks"); those two elements become `h2`, keeping their classes and their existing keys, so the page has no duplicate heading text. The tile titles stay `h3`, now under the tiles `h2`. The order of the Check card is unchanged, so `ui-example-a11y.test.tsx` keeps its selector list and its precedence checks; only its title changes. Changed in group 9: the Card no longer reads in the order results, charges, break-even, edge (task 5.11). Those four sections move into the Below_Region under both columns (Requirement 71), the assumptions list moves into the Stage (Requirement 70), and the selector list of that test changes in two places, as the section Group 9: Trade Check tab layout states. The title of that test, which says "nine sections" for fifteen selectors, is renamed to match. A new test lists the headings of the Check tab and checks that no level is skipped. The ladder and checks headings are the existing `h3` elements promoted to `h2` with their existing keys, so the only new heading key is `trade.tiles.title` (English plain string, Bengali a Needs_Review_Entry), as Requirement 61.3 states.

**US footer (Requirement 58).** `sourcesFor` in `trade-footer.tsx` keeps its name and returns only the distinct `source` names of the profile's entries that have a non-empty `sourceUrl`, in file order. A new `notesFor` returns the names of entries with no link and no linked sibling. For the US profile that is "Generic commission-free broker model", which a new `trade.footer.model-note` key shows as a note apart from the sources. The decision is a pure function of the entries and the profile (Property 9). Rate files, the Zerodha profiles and `ui-charges-footer.test.tsx` are unaffected, because the test calls `sourcesFor` itself.

**Tombstone size (Requirement 62).** `.trade-tombstone` drops `min-height: 16rem`. It keeps the top padding that clears the dagger (the dagger is absolutely placed at the top) and a normal bottom padding, so a short text gives a small stone and a long text grows it. The Simulate stones keep their own size rule. A test reads `trade-checker.css` and checks that no `min-height: 16rem` remains on `.trade-tombstone`.

**Streak-loss line (Requirement 63).** A pure helper in `apps/trade-checker/ui/streak-loss-line.ts` takes the unrounded `streakLossPercent` value and a hidden flag and returns whether to show the line: shown only when the figure is not hidden and the value is above 100. The line is rendered under the four tiles with the same formatted percent text as the fourth tile (`fmt(percent, 2)`), through a new `trade.sim.streak-loss-line` key, for example "A bad-luck streak would lose {percent}% of your account. That is more than the whole account." The hidden flag is the existing `isHiddenAnswer` result for the formatted percent, as the fourth tile uses. The comparison is on the unrounded value, since rounding is for display only, so a value between 100 and 100.005 shows "100.00" in the tile and still shows the line; the test covers 100 (no line), 100.5 (line) and a hidden figure (no line, no number anywhere in the document). The line has no advice wording and no forecast claim.

**Three duplicate sentences (Requirement 64).** `simulator-panel.tsx` removes the median, 95th-percentile and loss sentences from `.trade-sim-results`, because the tiles show the same numbers. It keeps the longest-streak sentence, the chance-of-check-length sentence and the runs note, because no tile shows them and the Check length input has no other visible effect. The `trade.sim.result.*` keys stay in both catalogues and in `sim-keys.ts`, with the placeholders `sim-keys.test.ts` pins. `ui-simulator.test.tsx`, `ui-sim-stage.test.tsx` and `ui-sim-streak-figures.test.tsx` keep every number assertion and change only where they read it (from the tiles, `.trade-sim-tiles`, and the kept sentences). This is a settled decision.

**Histogram hiding (Requirement 65).** Today `StreakHistogram` hides only when the median is hidden. It now hides its bars, counts and text summary when the median, the 95th percentile or the longest streak is hidden, using the same signal as the verdict (the formatter returns its placeholder instead of the number). A pure helper maps the three flags to hidden or shown (Property 8). Three render examples, one per flag, each with the working in a comment, check that no bar, count or summary text remains.

**`SelectField` (Requirement 66).** `SelectField` and its helper types are removed from `fields.tsx`, and nothing else changes. The keys `trade.field.market` and `trade.market.*` stay: `MARKET_KEYS` and the field list live in `apps/trade-checker/src/trade-keys.ts`, and `tests/trade-checker/trade-keys.test.ts` pins the `trade.market.` count at 3. Both are outside the limits of Requirement 42, so no `src` file and no key test changes.

### Group 9: Trade Check tab layout (Requirements 70 to 75)

Every statement here comes from reading the code and the CSS at a laptop width of 1440px. The running app was not viewed, so no layout result below is observed. The work in this section runs after the tombstone-size task (the `min-height: 16rem` removal), because requirement 72 edits the same rules.

**70: assumptions list under its button.**
- File: `apps/trade-checker/ui/trade-app.tsx`. The `DetailsBlock` that holds `AssumptionsList` moves into the `trade-details` wrapper (class from `cardOff(check, "trade-details")`), directly after the `DetailsButton`. It leaves the `off(check)` div at the end of the Card.
- The `useId` id and the `assumptionsOpen` state are unchanged, so `aria-controls` still names the block and the block is closed on load. The list content, rate statuses and links are untouched.
- Stay green: `ui-details.test.tsx`, `ui-assumptions.test.tsx`, `ui-charges-footer.test.tsx`.
- Changes (layout-only, reason: the Stage precedes the Card in the document): `ui-example-a11y.test.tsx`, DOM-order test, the `.trade-assumptions` entry only, moved to just after `fieldset.trade-form`.
- New test: the block follows its button in the Stage, `aria-controls` equals the block id, closed on load.

**71: full-width details area.**
- `skeleton/src/ui/shell.tsx` gains one optional prop, `below`. It renders `<div class="hh-shell__below">` between the `main` Body and the footer slot, and renders nothing when the prop is absent. The prop name, its type and every comment avoid the substrings that the `skeleton/src/ui` scan bans (`bulb`, `light`, `dim`, `sound`, `audio`, `voltage`, `resistance`, `lamp`, `flicker`, `glow`, `color`, `colour`, `volume`, `ohm`). The runtime export list does not change.
- `skeleton/shell.css`: the region is a full-width row with `position: relative` and `z-index: 1`, uses no `order` and no `-reverse`, and wraps to one column at 360px.
- `apps/trade-checker/ui/trade-app.tsx`: `.trade-outputs`, `.trade-charges-section`, `.trade-break-even-section` and `.trade-edge-section` move into `below` in that order, with the same elements, classes and `aria-labelledby`. On other tabs they stay hidden by `trade-tab-off`. The Learn panel stays before them in document order, because the region follows the Body.
- `trade-checker.css`: an `auto-fit` grid for the region, in Trade-only selector scope.
- Stay green: `tests/ui-shell.test.tsx` (default props and the footer case), `ui-entry.test.ts` (no export change), the Trade shell storage test, `ui-charges-footer`, the edge tests and the charges tests.
- Changes (layout-only, reason: the region follows the Body that holds the Learn panel): `ui-example-a11y.test.tsx`, DOM-order test, the selector list order, with `.trade-learn-section` before `.trade-outputs`.
- New tests: Shell cases for the slot (present, absent, between Body and footer), and a CSS-text check of the region rules.

**72: tombstone grid.**
- `trade-checker.css`: `.trade-tombstones` becomes a grid. `.trade-tombstone` drops `flex: 0 0 auto` and `width: min(100%, 13rem)` for `width: auto`.
- `.hh-shell__card` gets `container-type: inline-size` in `trade-checker.css` (Trade-only scope). An `@container` block gives three columns from about 28rem, two columns below that, and one column below about 14rem. The old `@media (max-width: 30rem)` column rule is folded into these blocks. Changed in task 9.51: the `:last-child:nth-child(odd)` rule that spanned the whole row is replaced by the lone-stone rule below.
- **Lone last stone (task 9.51, Requirement 72.3 and 72.5).** A last stone that is alone on its row is one column wide, the same width as the other stones, and centred. It does not span the row, and the rule uses no `order` and no `-reverse`. The columns stay `repeat(2, 1fr)` and `repeat(3, 1fr)`, so the DOM order, the grid and the one-column layout are unchanged. The lone stone is placed in the full row area and given the width of one column, and `justify-self: center` centres it:
  - Two columns (from the 30rem container width): `.trade-tombstones > .trade-tombstone:last-child:nth-child(odd)` sets `grid-column: 1 / -1`, `width: calc((100% - var(--trade-stone-gap)) / 2)` and `justify-self: center`. The percentage resolves against the grid area, which is the full row, so the width equals one `1fr` track.
  - Three columns (from the 48rem container width): the same selector is reset to `grid-column: auto; width: auto; justify-self: stretch`, as today it is reset to `auto`. `.trade-tombstones > .trade-tombstone:last-child:nth-child(3n + 1)` sets `grid-column: 1 / -1`, `width: calc((100% - 2 * var(--trade-stone-gap)) / 3)` and `justify-self: center`. A one-third width centred in the row sits exactly in the middle column. A last stone at `3n + 2` leaves two stones on the row, so no rule applies.
  - `--trade-stone-gap` is the column gap already used by the grid, `calc(var(--hh-space-unit) * 2)`, written once on `.trade-tombstones` as a custom property and read by both the grid `gap` and the two `width` rules, so the gap is not typed three times. The new property starts with `trade-`, not `--hh-`, because it is app-local; if a Trade stylesheet test rejects it, the Implementer follows Requirement 2 criterion 1.
  - A fixed-track alternative (four or six tracks with `span 2`) was not used: it needs `span` on every stone, which the requirement text avoids, and it changes every stone's placement.
  - **Check against the real stylesheet.** `apps/trade-checker/ui/trade-checker.css` today holds: `.trade-tombstones` as `display: grid` with `grid-template-columns: 1fr` and `gap: calc(var(--hh-space-unit) * 3) calc(var(--hh-space-unit) * 2)`; `.hh-shell__card` as a size container; `.trade-tombstone` with `width: auto`; `@container (min-width: 30rem)` with `repeat(2, 1fr)` and `grid-column: 1 / -1` on `:last-child:nth-child(odd)`; and `@container (min-width: 48rem)` with `repeat(3, 1fr)`, `grid-column: auto` on `:last-child:nth-child(odd)` and `grid-column: 1 / -1` on `:last-child:nth-child(3n + 1)`. The two spanning rules become the lone-stone rules above, so the existing grid can do this without `order` and without `-reverse`; no conflict was found. The column gap is `2 x --hh-space-unit` and the row gap is `3 x`, so only the column gap enters the width formula.
  - **Design check without `order`.** The CSS-text test reads the two `@container` blocks and checks that the lone-stone selectors set `justify-self: center`, a `width` of one column (two columns) or one third (three columns), and that no `grid-column` span value of `span` and no `order` or `-reverse` appears in the grid rules. Worked arithmetic for the comment: a Card row of 600px with a 16px column gap has two columns of (600 - 16) / 2 = 292px, and the lone stone's width is (600 - 16) / 2 = 292px, centred, so its left edge is (600 - 292) / 2 = 154px. In three columns of the same row with a 16px gap the columns are (600 - 32) / 3 = 189.33px, the lone stone is 189.33px wide and its left edge is (600 - 189.33) / 2 = 205.33px, which is the left edge of the middle column (189.33 + 16 = 205.33px).
- Worked example for the test comment: in two columns, five stones fill two rows of two, and the fifth sits alone in the third row, one column wide and centred. In three columns, four stones fill one row of three, and the fourth sits alone in the second row, one column wide and centred in the middle column. In three columns, five stones leave two stones on the second row, so no stone is alone and no rule applies. Changed in task 9.51: this replaces the spanning example.
- Stay green: `ui-warnings`, `ui-verdict`, `ui-css.test.ts` (reduced-motion block, no `order`, no `-reverse`). Names, marks and text are unchanged. Changed in task 9.51: in `tests/trade-checker/ui-tombstone-grid.test.ts` only the case "uses container queries for two and three columns and spans the odd last stone" changes, because it asserts `:last-child:nth-child(odd) { grid-column: 1 / -1 }`, which the lone-stone rule replaces; its comment changes to the worked example above. The cases for the grid base, the missing `13rem` width, the size container and the missing `order` stay unchanged. This is an Appearance_Only_Test change under Requirement 69 criterion 1 (Requirement 72.9).

**73: price ladder columns.**
- `price-ladder.tsx` markup keeps every class and text. CSS only, in `trade-checker.css`: the list is a grid and each rung uses the same column template (name, price, result after costs). The price and result cells are right-aligned with `font-variant-numeric: tabular-nums`. Buy and break-even rungs leave the result cell empty. No glyph is added.
- **Changed after a failed hand check (Requirement 73.7 to 73.10).** With large prices (buy 125000, stop 12000, target 135000) at laptop width, the fixed-width result column overflowed onto the Checks list. The fix is CSS only. `.trade-ladder-checks` becomes one full-width column (`grid-template-columns: minmax(0, 1fr)`), so the ladder sits above the Checks list in the same DOM order. The list defines `--hh-ladder-columns: auto auto auto auto` (name, symbol, number, result), sized by content, with no fixed widths. Each rung is `grid-column: 1 / -1` with `grid-template-columns: subgrid`, so all rungs share the tracks. The symbol and number have `white-space: nowrap`. In `@container (max-width: 40rem)` (the Card is the size container) the list uses three tracks and the result takes `grid-column: 1 / -1; grid-row: 2`, so it sits under the price. In that same container query only, the result is left-aligned (`text-align: left; justify-self: start; margin: 0; padding: 0`) so it starts at the rung name's left edge; the wide layout keeps the result right-aligned, and the price stays right-aligned. No `order`, no `-reverse`, no change to `price-ladder.tsx`.
- Stay green: `ui-price-ladder.test.tsx`. New test: a CSS-text check of the shared template, the alignment and the tabular digits.

**74: checks list columns and marks.**
- `checks-list.tsx` adds one empty `span` with class `trade-check-glyph` and `aria-hidden="true"` inside the existing mark span. The `{" "}` spaces and the visible text stay, so row `textContent` ("Position size 30.00% / 50.00% Pass") and the class string `trade-check trade-check-<id>` stay as `ui-checks-list.test.tsx` pins them.
- CSS in `trade-checker.css`: three aligned columns (name, "value / limit" right-aligned with tabular digits, mark). The glyph is a check for pass and a cross for fail, drawn by CSS in the empty span, so the two shapes differ in form. The state is carried by the glyph shape and the text, and colour only adds to it. Requirement 60 criteria 1, 2 and 6 apply.
- Changed after hand check: the three columns stay on one line at every width, with tracks `minmax(0, 1fr) max-content max-content`. Only the name wraps. There is no narrow-width rule, no container query and no second template. The mark (text and glyph) is coloured `var(--hh-color-wrong)` for Fail and `var(--hh-color-correct)` for Pass; the glyph draws with `currentColor`. No new colour value is added, and the name and value colours stay. Colour only adds to the shape and the text.
- Stay green: `ui-checks-list.test.tsx`. New tests: one empty `aria-hidden` glyph span in each row, unchanged `textContent` and class string, and different pass and fail shapes in the CSS.

**75: Assumptions button width.**
- The cause is not verified. The first task checks these candidates in order and states the cause in its text: `.trade-details-button { width: 100% }` against the outer width of the fieldset; the default `min-inline-size` of a fieldset; the `.hh-shell :is(button…)` tap-size rule; the border and padding of the shared `Button`.
- The fix is in `trade-checker.css` only, with no `skeleton` change: the button gets the same outer width as `.trade-form` (`box-sizing: border-box`, `max-width: 100%`), and the fieldset gets `min-inline-size: 0` if the cause needs it. No number, text or palette value changes.
- New test: a CSS-text check that the two share the box model and outer width. Hand check at 360px, 768px and a laptop width that the two edges line up; this is not verifiable without running the app.

**76: values never split across lines (task 9.49).**
- **Cause found in the code.** In `apps/trade-checker/ui/edge-panel.tsx` the Edge value is `p.trade-edge-value` holding a label `span`, then the sign (`span.trade-sign`, only when `splitSign` from `display.ts` finds a leading minus), the currency symbol (`span.trade-currency`) and the number (`span.trade-number`) as three sibling inline elements. No element holds the whole value, and `trade-checker.css` has no rule for `.trade-sign`, `.trade-currency` or `.trade-number` and no `white-space: nowrap`, so the browser may break the line between any two of them. This is reasoned from the code and not observed at 360px; task 9.49 reproduces it first.
- **Fix.** CSS in `trade-checker.css`: `white-space: nowrap` on the element that holds the whole value. Where no element holds the whole value, as in the Edge value, the Trade_UI adds one wrapper `span` (class `trade-value`) around the sign, symbol and number, keeping their existing classes. The same pattern (a sign, a `trade-currency` symbol and a number written side by side) appears in the outputs, charges, break-even, tiles, ladder and Simulate panels; task 9.49 lists each place it finds and wraps or marks it the same way. Money, percent and R values each get the no-break rule through `trade-value`, or through their existing element where one already holds the whole value.
- **Limits.** No `textContent`, accessible name, key or catalogue text changes, and no non-breaking space is inserted. The wrapper holds no text of its own. Only the value is kept together, so a sentence around it wraps as before. `splitSign` and `createFormatter` in `display.ts` are not changed, and no file under `apps/trade-checker/src` changes. A very long value inside a very narrow container could overflow; the value is short (a sign, a symbol and a number), so this is accepted.
- Stay green: `ui-edge.test.tsx`, `ui-market-toggle.test.tsx`, `ui-inputs.test.tsx`. New tests: a CSS-text check of the no-break rule for the money, percent and R value elements, and an Edge render test with the worked example of Requirement 76.7 (average -18.01 in the India profile gives "-", "₹" and "18.01" inside one `trade-value` element, and the wrap point can fall only before the whole value). Hand check at 360px, in English and in Bengali; not verifiable without running the app. Changed in group 10: task 10.11 changes the weight check of `ui-market-toggle.test.tsx` from bold to 600; the other checks stay.

**77: each charge source named once (task 9.50).**
- **What the code shows.** `sourcesFor` in `apps/trade-checker/ui/trade-footer.tsx` already keeps each `source` string once, in file order, and counts only entries with a link. `TradeFooter` then fills `trade.footer.sources` with `sourcesFor(profile).join(", ")`, so one pass of that code cannot repeat a name. The cause is therefore not shown in this file and is found first, before any fix, by task 9.50.
- **Candidates, in order.** (1) The `source` strings in `apps/trade-checker/fees/rates` differ but name the same organisation, for example one entry with "Zerodha, NSE" and another with "Zerodha", because `sourcesFor` compares whole strings and not names. (2) The `trade.footer.sources` text in `en.json` or `bn.json` already holds a list or a wrong placeholder. (3) `TradeFooter` is mounted twice, or the `statements` slot repeats the line. (4) A second place builds a sources string (for example `sim-footer.tsx`).
- **Approved fix (user decision).** The cause is candidate (1): the data holds "NSE and Zerodha" next to "Zerodha" and "NSE". The user approved a display-only fix, so the fee data stays unchanged. `sourcesFor` turns each linked `source` string into organisation names: split on " and ", drop a trailing bracketed note such as " (equity delivery stamp duty)", trim, remove repeats, keep first-appearance order. Result: India stock "Zerodha, NSE", India ETF "Zerodha, NSE", US "SEC, FINRA". `notesFor` keeps its behaviour: it compares against the raw linked `source` strings (an internal helper), so "Generic commission-free broker model" is still the US note and a raw string shared with a linked entry is still not a note. `sim-footer.tsx` reuses `sourcesFor`, so it gets the same line. The "US footer (Requirement 58)" paragraph is unchanged: SEC and FINRA, the model note, the date and "Not investment advice" stay.
- **Fix limits (before the decision).** Only files under `apps/trade-checker/ui`, and a matching `trade.footer.sources` entry in `apps/trade-checker/i18n` if the wording or placeholder is the cause (a changed Bengali entry stays a Needs_Review_Entry, written through the editor tool). If the cause is candidate (1), the fix is in the fee data, which Requirement 42.1, Requirement 58.4 and Requirement 77.4 forbid, so the task stops and reports under Requirement 2 criterion 1. No fee data file, no engine logic and no file under `apps/trade-checker/src` changes. The US profile sources, the model note, the date checked and "Not investment advice" stay as they are.
- Stay green: `ui-charges-footer.test.tsx`, `ui-sim-footer.test.tsx` and the footer tests of Requirement 58. New test: the footer for each India profile in English and in Bengali, with each organisation name counted once in the sources line (worked example of Requirement 77.7: "Charge sources: Zerodha, NSE." holds "Zerodha" once and "NSE" once).

**78: assumptions list height (task 9.52).**
- **Cause.** The open assumptions block sits in the Stage under its button (task 9.43) and adds its full height to the Stage. The Card is shorter, so at a laptop width and at 1440px the right column ends well above the left column and leaves empty space. Task 9.52 confirms this from the code before any change.
- **Breakpoint.** `skeleton/shell.css` has no media query for the columns. `.hh-shell__body` is a wrapping flex row, `.hh-shell__stage` has `flex: 1 1 28rem`, `.hh-shell__card` has `flex: 1 1 20rem`, and the gap is `calc(var(--hh-space-unit) * 3)` (1.5rem, with `--hh-space-unit` at 0.5rem in `skeleton/src/ui/ui.css`). The columns share a row once the body is at least 28 + 20 + 1.5 = 49.5rem wide. The Shell width is `min(72rem, 100vw - 2rem)`, so that is a window of at least 49.5 + 2 = 51.5rem (824px). The side-by-side rule therefore sits in `@media (min-width: 51.5rem)`. Task 9.52 re-reads the file and uses its numbers if they differ from these.
- **CSS.** In `apps/trade-checker/ui/trade-checker.css`, inside that media query only: the scrolling block class (`trade-assumptions-scroll`) gets `max-height: 24rem`, `overflow-y: auto`, a border of `var(--hh-border-width) solid var(--hh-color-border)` with `var(--hh-radius)`, an inset `box-shadow` built from existing tokens, and `scrollbar-width: thin` with `scrollbar-color` from existing tokens. Outside the media query the class has no max-height and no overflow rule, so the stacked layouts keep the full list. No `order`, no `-reverse`, no new palette value.
- **Markup.** In `apps/trade-checker/ui/trade-app.tsx` the existing `DetailsBlock` keeps its id, its `hidden` attribute and the button's `aria-controls`. Inside it, the list gets one wrapper `div` with the class above, `tabIndex={0}`, `role="region"` (so the name is announced) and `aria-label` set to the text the button already uses (`fillTemplate(t("trade.details.assumptions"), { count })`). That is an existing key, so no catalogue entry and no text is added. The wrapper stays directly under the button, so the position of task 9.43 does not change.
- **Hand-worked example (for the test comment).** 24rem = 24 x 16 = 384px. A list of 10 entries of about 60px each is 10 x 60 = 600px tall. The box shows 384px, and the rest, 600 - 384 = 216px, scrolls. In the stacked layout the same list shows all 600px.
- **Tests.** New CSS-text test: `max-height: 24rem` and `overflow-y: auto` appear for the class inside the `min-width: 51.5rem` block and in no rule outside it. New render test: the block has `tabindex` 0 and an accessible name, the button's `aria-controls` equals the block id, and the block is closed on load. Stay green: `ui-details.test.tsx`, `ui-assumptions.test.tsx`, the Trade UI stylesheet test. If another existing test must change, the task stops and reports it (Requirement 78.13).
- **Nothing else changes.** No text, no Catalogue entry, no rate data, no palette value, no engine file, no other app file. Hand check at 360px, 768px, a laptop width and 1440px; not verifiable without running the app.

### Group 9: narrow-screen tab bar and footer (Requirement 79)

All of this is read from code, not observed. The running app cannot be viewed.

- **Suspected cause (tab bar).** A full-round radius (999px, 9999px or a pill value) on the bar grows with the bar's height. When the tabs wrap to two lines, the top-left corner rounds far more than on one line, and the first tab ("Check") pokes out past it. Task 9.53 reads the CSS and states the verified cause before any change.
- **Fix direction.** Use a fixed radius in rem that is the same on one line and on two lines, set equal to today's rendered one-line corner so the one-line look stays identical. Clip nothing. Changed in group 9: Requirement 82 adds width rules to `.trade-tabs` in the same file, so the bar no longer fills the nav; the corner, the left edge and the tabs stay as they are.
- **Shared CSS.** If the rule sits in shared skeleton CSS, check the Physics tab bar or equivalent too, at 360px in English and Bengali.
- **Footer.** The cause is to be found in the CSS. Likely candidates: `margin-left: auto`, `justify-content: space-between` or `text-align: right` on the "Not investment advice" element. The fix goes inside a `@media (max-width: 40rem)` block only, so 40rem and wider is unchanged. Changed in group 9: task 9.55 removes the right-push rule and its 40rem reset, so the footer line is the same at every width (Group 9: footer line and Bengali tab label).
- **Hand-worked example (for the test comment).** A bar 3.5rem high on one line with a full-round radius has a 1.75rem radius (half the height). Wrapped to two lines it is 7rem high and the radius becomes 3.5rem, which eats 3.5rem of the first tab corner. A fixed 1.75rem radius stays 1.75rem on both. Changed in group 10: Requirement 90 sets the fixed radius to 0.875rem (14px), which is at most half of the 54px one-line bar.
- **Nothing else changes.** CSS and new tests only. No text, no Catalogue entry, no palette value, no `order`, no `-reverse`. Changed in group 9: this holds for task 9.53 only. Task 9.55 changes the footer CSS and one Catalogue entry.

**80: Trade tab bar (task 9.54).** Read from code, not observed. The running app cannot be viewed.

- **Current CSS (read).** In `apps/trade-checker/ui/trade-checker.css`, `.trade-tabs` is a wrapping flex bar with `gap: var(--hh-space-unit)`, `padding: calc(var(--hh-space-unit) / 2)`, a `1.75rem` radius and a surface background. Changed in group 10: Requirement 90 sets the bar radius to 0.875rem. `.trade-tab` has `min-height: 44px`, `min-width: 44px`, `border: 0`, a transparent background, `padding: var(--hh-space-unit) calc(var(--hh-space-unit) * 2)` and `font: inherit`. `.trade-tab-active` is filled `--hh-color-primary` with bold text. Task 9.54 reads these rules again and reports the real widths before any change.
- **Order of changes.** First reduce the side padding of `.trade-tab` and the gap of `.trade-tabs` at 360px. Reduce the font size only if the English tabs still wrap. The floors are 14px for text and 44px for tab height, and neither is lowered.
- **Button look.** The unselected tab gets a border and a background from `--hh-*` tokens, modelled on `.hh-physics-steps__item` in `apps/physics/src/physics.css` (a `var(--hh-border-width) solid var(--hh-color-border)` border, `var(--hh-radius)` radius and `var(--hh-color-text)` text). The background token is one that already exists in the theme, and no colour literal is written.
- **Selected tab.** `.trade-tab-active` keeps its filled orange background and bold text, so it stays clearly different. Changed in group 10: Requirement 90 sets the selected-tab weight to 600. No numbers, arrows or ticks, and no label changes.
- **Bengali.** The Bengali labels may be too long for one line at 360px within the floors. If so they wrap with every tab inside the bar (the Requirement 79 radius rule stays), and the report says so.
- **Scope.** CSS only, in `trade-checker.css`, plus new CSS-text tests. No existing test, no Catalogue entry, no `order`, no `-reverse`. The result is reasoned from the CSS and not observed; the hand check at 360px in English and Bengali is the user's.
- Changed in group 9: the current CSS above describes `.trade-tabs` before task 9.56. Requirement 82 adds `width: fit-content`, `max-width: 100%` and `box-sizing: border-box` to that rule, so the bar is only as wide as its tabs.

### Group 9: footer line and Bengali tab label (Requirement 81)

Read from code, not observed. The running app cannot be viewed.

- **Footer cause.** In `apps/trade-checker/ui/trade-checker.css` the rule `.trade-footer-line p:last-child { margin-inline-start: auto }` pushes "Not investment advice" to the right edge of the footer line. A `max-width: 40rem` block resets it below that width. Task 9.55 reads both rules again before any change and names them in its report.
- **Footer fix.** Delete the right-push rule and the 40rem reset (and the same pair for `.trade-sim-footer-line` if it has one). The existing flex gap spaces the lines, so "Not investment advice" follows the other lines with the same gap at every width and starts at the left edge when it wraps. No new rule is added, no `order`, no `-reverse`.
- **Bengali label.** `trade.tabs.simulate` is shortened from "টানা লোকসানের সিমুলেশন" to "টানা লোকসান", so the three Bengali tabs fit on one line at 360px. Only the text changes. The review flag "needs-review" stays, and `trade.app.section.simulator` keeps "টানা লোকসানের সিমুলেশন". The task first greps every use of `trade.tabs.simulate`. If it is used other than as the tab text, the Bengali part stops and reports where.
- **One-line fit.** No font size changes. The fit is reasoned from the CSS (the padding, the gap and the 14px floor of Requirement 80) and measured if a measurement is possible.
- **Tests.** Existing assertions change only where they require the right-push rule or the 40rem footer reset, or find a CSS block through that reset, or spell out the old Bengali label (Requirement 69, appearance-only). Each is listed before and after in the task report. Any other existing test that must change stops the task. New tests go in new files.
- **Hand check.** At 360px, 768px and a laptop width, in English and in Bengali; not verifiable without running the app.

### Group 9: Trade tab bar width (Requirement 82)

Read from code, not observed. The running app cannot be viewed.

- **Cause.** `.hh-shell__nav` in `skeleton/shell.css` has `flex: 1 1 auto`, so in the wrapping header the nav grows to the full free width of its row. Below 90rem the nav sits on a row of its own at 360px in English and Bengali, and at tablet width in Bengali. `.trade-tabs` is `display: flex`, which is block-level, with auto width and no `box-sizing`, so the bar fills the nav. The bar is wider than its three tabs and leaves an empty gap after the last tab. Task 9.56 reads both rules again and names them in its report before any change.
- **Fix.** In `apps/trade-checker/ui/trade-checker.css`, on `.trade-tabs` only: `width: fit-content; max-width: 100%; box-sizing: border-box;`. `skeleton/shell.css` is not edited.
- **Why these three.** `fit-content` makes the bar as wide as its tabs plus the padding and border, and as wide as the available space when the tabs wrap. `max-width: 100%` stops the bar from passing its container. `border-box` makes that 100% include the padding and the 1px border, so the bar cannot overflow by those amounts. This is a content-sized width, not a fixed width (see Narrow windows and Bengali).
- **Hand-worked example.** Three tabs 6rem, 5rem and 9rem wide, two gaps of 0.5rem, padding 0.25rem on two sides, border 1px on two sides: 20rem + 1rem + 0.5rem + 2px = 21.5rem + 2px. The nav row is 40rem, so the bar no longer fills it.
- **The bar does not move.** Below 90rem the nav is a block-level flex item that starts at the left, and the bar's left edge stays at the nav's left edge. At 90rem and wider the nav centres its content, and a content-sized bar sits in the same centred place, because the nav's own width and centring rule are unchanged.
- **Wrapping.** On a very narrow screen the tabs wrap inside the bar. The bar then takes the full container width (`max-width: 100%`) and every tab stays inside the border (Requirement 79 criterion 1). Labels, font size, tab padding, the 44px tab height and the 14px floor do not change.
- **Scope.** One CSS rule in `trade-checker.css`, plus new CSS-text tests in new files. One Appearance_Only_Test edit (Requirement 69 criterion 4): in `tests/ui-shell-css.test.ts`, the wrapping test for `.trade-tabs` required `width` and `max-width` to be `undefined`; it now requires `width` to be `fit-content` and `max-width` to be `100%`, and every other property stays `undefined`. No other existing test, no Catalogue entry, no palette value, no `order`, no `-reverse`. The hand check at 360px and tablet width in English and Bengali, and at 1440px, is the user's.

### Bengali wording for review (Requirements 67 and 68)

This section writes no catalogue entry; the entries are written in a normal catalogue task, through the editor tool, as Needs_Review_Entries. The final wording below needs review by a fluent speaker.

- **One term for the Simulate view (Requirement 67).** The tab key `trade.tabs.simulate` reads "টানা লোকসানের অনুকরণ" and the panel key `trade.app.section.simulator` reads "টানা ক্ষতির সিমুলেটর". Both keys take the same text, "টানা লোকসানের সিমুলেশন". Changed in group 9: after task 9.55 the tab key reads "টানা লোকসান" and the panel key keeps "টানা লোকসানের সিমুলেশন" (Requirement 81).
- **"Can cluster" (Requirement 68).** In `trade.sim.footer.assumption` the phrase "জমে যেতে পারে" reads oddly and is replaced by "কাছাকাছি সময়ে বারবার আসতে পারে". The sentence keeps the meaning that real losses can come together, so real streaks can be longer.
- New Bengali entries for group 9 address the Trade reader as আপনি and the Physics reader as তুমি. Western digits are used in both languages and the unit symbols are unchanged.

### Group 9 file list

**New.**
- `apps/physics/src/stage/assumptions-button.tsx`, `explore-circuit.tsx`, `problem-counter.tsx`.
- `apps/trade-checker/ui/streak-loss-line.ts`.
- One new test file each for the Header_Moon contrast, the CSS-text rules (footer, strip, wrapping, tombstone) and the label-fit brackets, named by the Implementer.

**Changed.**
- Shared: `skeleton/src/ui/shell.tsx` (header props, footer slot, bats container), `skeleton/shell.css` (moon, strip, bats and their keyframes), `skeleton/theme.css` (moon removed, bat layer and its keyframes removed, `overflow-x: clip`), `skeleton/src/ui/practise-panel.tsx` and `practise-parts.tsx` (two optional, default-off props: the hint heading and the assumption fold; no wrapper element).
- Physics: `src/app.tsx`, `src/header/physics-header.tsx`, `src/explore/predict-slot.tsx` and `observe-slot.tsx`, `src/stage/hint-note.tsx` and `stage.tsx`, `src/physics.css`, `i18n/en.json`, `i18n/bn.json`.
- Trade: `ui/trade-app.tsx`, `trade-footer.tsx`, `sim-footer.tsx`, `warnings-panel.tsx`, `details-button.tsx`, `market-toggle.tsx`, `tiles.tsx`, `price-ladder.tsx`, `checks-list.tsx`, `simulator-panel.tsx`, `streak-histogram.tsx`, `fields.tsx`, `trade-checker.css`, `i18n/en.json`, `i18n/bn.json`.

**Unchanged.** Everything under `apps/trade-checker/src`, `apps/trade-checker/fees`, `apps/physics/src/physics`, `apps/physics/problems`, `skeleton/src/ui/ui.css`, `skeleton/i18n`, `hint-ghost.tsx`, `candle-row.tsx`, the Protected_Files and every `tsconfig` and Vitest config.

### Group 9 test handling (Requirement 69)

- **Stay green, unchanged:** `tests/ui-shell.test.tsx` (default props), `ui-shell-css.test.ts`, `shell-svg.test.tsx`, `ui-practise-empty-boxes.test.tsx`, `ui-entry.test.ts`, `ui-keys.test.ts`, `theme-new-colours.test.ts`, the ghost, candle and hint-stack tests, `tests/physics/hint-note.test.tsx`, `tests/physics/header.test.tsx`, `tests/physics/content-assumptions.test.tsx`, the note blocks of `tests/physics/theme-css.test.ts`, `tests/trade-checker/trade-keys.test.ts`, `sim-keys.test.ts`, the Trade shell storage test, `ui-market-toggle.test.tsx`, `ui-inputs.test.tsx`, `ui-charges-footer.test.tsx`, `ui-sim-footer.test.tsx`, `ui-sim-verdict.test.tsx`, `ui-warnings.test.tsx`, `ui-verdict.test.tsx`, `ui-edge.test.tsx`, `ui-tabs.test.tsx`. Changed in group 10: task 10.11 changes the weight check of `ui-market-toggle.test.tsx` from bold to 600; the other checks stay.
- **Change as appearance-only, each named in its task with the assertion and the reason:**
  - `tests/theme-contrast.test.ts`: the `::before` image count and the moon figures (the moon moved out); the suite "bat images contrast" with its six cases (they read `.hh-root::after`, which leaves `theme.css`, so they read the bat rules in `shell.css`; they change only because the bat rule leaves `theme.css`, not because of a new contrast test).
  - `tests/theme-static.test.tsx`: the case "has exactly one @keyframes rule" (zero in `theme.css`, the bat keyframes moved to `shell.css`); the case "has a prefers-reduced-motion block" only if none remains in `theme.css`; an image-count assertion only if one exists.
  - `tests/physics/label-fit.test.ts` and the 26rem and single-label-size assertions of `tests/physics/theme-css.test.ts` (the 26rem circuit width goes; both still prove 16px to 24px labels at every width from 360px to 1400px).
  - `tests/physics/visual-theme.test.tsx`: unchanged (Requirement 56.10).
  - `tests/trade-checker/ui-example-a11y.test.tsx`: the title only ("nine sections" does not match its fifteen selectors). Changed in group 9: the DOM-order test also changes in two places of its selector list and no other (Requirements 70, 71 and 69.5). The `.trade-assumptions` entry moves from last to just after `fieldset.trade-form`, and `.trade-learn-section` comes before `.trade-outputs`. Both are layout-only changes with one reason each: the Stage precedes the Card in the document, and the full-width region follows the Body that holds the Learn panel.
  - `ui-simulator.test.tsx`, `ui-sim-stage.test.tsx` and `ui-sim-streak-figures.test.tsx`: where the numbers are read (the three removed sentences); every number assertion stays.
  - `ui-charges-footer.test.tsx` and `ui-sim-footer.test.tsx`: only where a test reads a statement by its old parent element (the long statements moved to the Footer_Region).
- **New tests:** the Header_Moon contrast figure; the bat and bats-container CSS-text rules (no text-under-a-bat contrast test, because Property 10 is removed in group 9); the Physics done-mark accessible-name test; CSS-text rules for the footer slot, the strip (no fixed padding, no pointer events, lower stacking) and header wrapping; the label-fit brackets with a hand-worked comment; the market-toggle accessible name; the Check tab heading order; the three histogram cases; the streak-loss line boundary (Property 7); the footer sources for the three profiles (Property 9); the tombstone `min-height` check; the Physics app single app name.
- **Stop rule.** If a logic test, a key-coverage test, an accessible-name test or a Protected_File fails, the task stops and reports the test and the assertion. Every group 9 task ends with the full suite passing and the typecheck clean.

### Group 9: settled decisions

Every earlier open item is a decision. Each is written as the design in the section named.

- **Bats:** separate bat elements in the Shell, each with its own path over the whole viewport and its own duration from 15 to 30 seconds, above the Content, behind it under reduced motion, at most 4rem wide, with the stacking order on the container only. Changed in group 9: text may fall below 4.5 to 1 only while a moving bat passes over it; the palette and static contrast rules are unchanged, and no text-under-a-bat contrast test exists (Group 9: bats).
- **Earlier hints:** outside the Hint_Box, below it, by CSS only (Earlier hints).
- **Long Trade statements:** in the Footer_Region (Footer region and the long statements).
- **Physics assumptions:** the ideal-battery statement stays on screen; every other assumption text sits behind one Assumptions_Button, on Practise only, through an optional default-off prop on the shared panel; Predict and Observe keep both notes visible (Assumptions button).
- **Market keys:** `trade.field.market` and `trade.market.*` stay; only `SelectField` is removed.
- **Duplicate Simulate sentences:** the median, 95th-percentile and loss sentences go; the longest, chance and runs sentences stay.
- **Circuit label band:** three width-dependent label sizes by container queries; `label-fit.test.ts` and the 26rem and label-size assertions of `theme-css.test.ts` change and still prove 16px to 24px at every width from 360px to 1400px.
- **Headings:** one new key, `trade.tiles.title`; the ladder and checks headings are the existing `h3` elements promoted to `h2`.
- **Physics header:** the default-on `only` prop approach is approved; `tests/physics/header.test.tsx` is not edited.
- **Bengali:** "টানা লোকসানের সিমুলেশন" for both `trade.tabs.simulate` and `trade.app.section.simulator` (Changed in group 9: after task 9.55 the tab key reads "টানা লোকসান" and the panel key keeps the longer text); "কাছাকাছি সময়ে বারবার আসতে পারে" in place of the "cluster" phrase of `trade.sim.footer.assumption`. Both stay Needs_Review_Entries, written through the editor tool as a normal catalogue task.

**Order of the group 9 work.** The shared shell, the scenery and the bats first; then every Physics concern (header, counter, card layout, Predict and Observe layout, lantern, hint heading, the larger circuit, the earlier hints, the Assumptions button); then every Trade concern.

**Not verified in this pass.** The running apps were not viewed. The bat path coverage, the 360px behaviour, the column balance at a laptop width, and the 3.74 to 1 figure for orange text under a bat at 0.4 (a hand calculation) are reasoned, not observed. Whether `tests/ui-shell.test.tsx` pins the child count of the Shell root, were not checked.

## Group 10: visual match

Group 10 (Requirements 83 to 121) brings the Shell and three screens close to the Mockup_Sources (`design-ref/physics-practise.html`, `trade-check.html`, `trade-simulate.html`). It changes layout and look only. It adds no feature, number, sentence or logic, changes no file under `apps/trade-checker/src` and no Physics formula module, and adds no dependency (Requirement 83).

**Evidence limit.** Every statement below comes from reading the requirements, the current CSS and TSX, the tests and the three mockup files. The running apps were not compared with the mockups. Each look criterion carries a CSS-text or markup test, and the visual comparison stays a hand check for the user.

**How the mockup is used.** The mockup files are a source of values and artwork only. Their markup uses inline `style` attributes and, in the Trade Check mockup, `<text>` elements inside drawings (the verdict tombstone letters). The apps take the values and the drawing shapes, and write them as classes, `--hh-*` tokens and rem. Two mockup habits are not copied: inline styles (Requirement 4.7) and letters on the verdict tombstone. The verdict tombstone has no letters and no `<text>` (Requirement 110.2 and 46.7). The Trade Check mockup verdict body also holds an advice sentence ("Widen the stop or lower the risk ..."), which is not copied (Requirement 110.4).

### Isolation rule for items that override an earlier requirement

Four criteria override an earlier rule: Requirement 85 criterion 5 (palette), Requirement 86 criterion 3 (the page glow only), Requirement 96 criterion 5 (own scene pumpkin) and Requirement 103 criterion 5 (equal candles, Physics Practise Card only). Each is built so that one edit drops it and leaves the rest of its requirement in place. The bulb glass, the bulb glow and both verdict cards are decided as flat fills, so they need no isolation. The rule is the same everywhere:

1. The overriding value sits in one declaration or one custom property, never mixed into a shorthand that other values share.
2. A flat fallback is written first, so deleting the overriding declaration leaves a valid, readable result.
3. Every other group 10 rule reads a semantic token name (`--hh-color-page`, `--hh-color-panel`, and so on), never a literal. The token name does not change if an override is dropped, so a later rule never depends on it.

The answers are listed together in Group 10: decisions.

### Fonts without a network request (Requirement 84)

- **What exists.** `@fontsource/inter` and `@fontsource/space-grotesk` are root `devDependencies`, and both entry files (`apps/physics/src/main.tsx`, `apps/trade-checker/ui/main.tsx`) already import `inter/latin-400.css`, `inter/latin-700.css`, `space-grotesk/latin-500.css` and `space-grotesk/latin-700.css`. `theme.css` already defines `--hh-font-family-heading` with Space Grotesk first.
- **What changes.** Weights required by Requirement 84.1: Inter 400, 500, 600 and Space Grotesk 500, 600, 700. The two entry files add `@fontsource/inter/latin-500.css`, `latin-600.css` and `@fontsource/space-grotesk/latin-600.css`. The existing Inter 700 import stays (the sheets use bold today), and no new package is added.
- **No request.** Each `@fontsource` CSS file holds `@font-face` rules whose `src` points at font files in the package. Vite bundles and hashes those files into `dist`, so the browser fetches them from the same host as the page. No `<link>` and no `@import` of a font host exists, and a test reads both entry files and both `index.html` files to confirm that (Requirement 84.5).
- **Body font.** `--hh-font-family` is set in `ui.css` to `system-ui, sans-serif` and in the app sheets. The body stack becomes `"Inter", "Nirmala UI", "Noto Sans Bengali", "Vrinda", sans-serif` in `theme.css` on `.hh-root`, because `theme.css` already owns the heading stack. The Bengali-capable families after Inter are system fonts. The `latin-*` subsets carry no Bengali glyphs, so Bengali text uses the fallback (this matches Requirement 4.4).
- **Where each face applies (Requirement 84.4).** Heading face on: the Shell `h1`, tile figures, verdict headline, the Physics question, the stage caption and the histogram numbers. Body face everywhere else. Implemented as `font-family: var(--hh-font-family-heading)` on those classes in `shell.css`, `physics.css` and `trade-checker.css`.
- **Tests.** New file for Requirement 84.5. No existing test changes.

### Tokens, palette and borders (Requirements 85 and 88)

**Where the palette lives.** `skeleton/src/ui/ui.css` defines the fifteen variables with light defaults (`--hh-color-background: #ffffff`, `--hh-color-surface: #f4f1fa`, `--hh-border-width: 2px`, `--hh-radius: 0.375rem`, and so on). Each app sheet (`physics.css`, `trade-checker.css`) redefines them with the dark palette. `theme.css` holds the fallbacks and the three variables added earlier (correct, wrong, heading font).

**New tokens.** Roles in Requirement 85.1 that no variable carries are new tokens, defined once on `.hh-root` in `theme.css`, beside the existing `--hh-color-correct` and `--hh-color-wrong`:

| Role (Requirement 85.1) | Token | Value |
|---|---|---|
| page glow | `--hh-color-page-glow` | `#221a35` |
| faint text | `--hh-color-faint` | `#8f83a8` |
| stage panel and stage border | `--hh-color-stage`, `--hh-color-stage-border` | `#0b0813`, `#2a2140` |
| panel border | `--hh-color-panel-border` | `#2f2547` |
| control border, control text | `--hh-color-control-border`, `--hh-color-control-text` | `#706390`, `#cfc4e2` |
| thin border width | `--hh-border-thin` | `1px` |
| field background | `--hh-color-field` | `#120e1c` |
| chip background | `--hh-color-chip` | `#2a2140` |
| button text | `--hh-color-button-text` | `#1a1208` |
| selected tint, selected text | `--hh-color-selected-tint`, `--hh-color-selected-text` | `rgba(255,154,60,.15)`, `#ffd0a0` |
| wrong text, warm text | `--hh-color-wrong-text`, `--hh-color-warm` | `#ff8f7a`, `#ffb066` |
| wrong box, border, text | `--hh-color-wrong-box`, `--hh-color-wrong-box-border`, `--hh-color-wrong-box-text` | `#2a1414`, `#5a2620`, `#ffb3a6` |

Page background `#120e1c`, text `#ece6f5`, muted `#b6a9cc` and panel `#1c1530` map onto the existing roles `--hh-color-background`, `--hh-color-text`, `--hh-color-muted-text` and `--hh-color-surface`. Primary `#ff9a3c`, correct `#7ee0b5` and wrong `#ff6b5b` stay. Decided (Q1 = A): the four existing roles take the mockup values, in `ui.css` fallbacks, `theme.css` fallbacks, `physics.css` and `trade-checker.css`.

**Borders.** The mockup uses 1px borders. `--hh-border-width` is 2px today, `tests/physics/theme-css.test.ts` requires at least 2px, `tests/trade-checker/ui-tab-bar-one-line-css.test.ts` (unchanged under Requirement 119.5) requires the unselected tab border to be `var(--hh-border-width) solid var(--hh-color-border)`, and `tests/physics/hint-box-css.test.ts` requires `var(--hh-border-width) solid` on three boxes. The design therefore adds a thin-border token, `--hh-border-thin: 1px`, in `theme.css`, and every group 10 panel, tile and field border reads it. `--hh-border-width` stays 2px for the controls those tests pin. Decided (Q6 = A): `--hh-border-width` stays 2px and no border-width test changes.

**Radius.** Requirement 88 needs 1.25rem, 1rem, 0.875rem, 0.75rem and 0.625rem. `--hh-radius` (0.375rem) stays for the shared controls. Five new tokens (`--hh-radius-panel`, `--hh-radius-tile`, `--hh-radius-box`, `--hh-radius-control-large`, `--hh-radius-control`) are defined once in `theme.css`.

**Contrast (Requirement 85.4).** Text pairs were estimated by hand with the WCAG 2.x formula. Faint `#8f83a8` on panel `#1c1530` is about 5.0 to 1, and the muted, text, wrong text, warm and selected text values on the dark backgrounds are well above 4.5 to 1. Decided (Q5): the control border is `#706390`, which reaches 3 to 1 as Requirement 5.6 asks. Hand work: L(`#706390`) = 0.1438 and L(`#120e1c`) = 0.0053, so (0.1438 + 0.05) / (0.0053 + 0.05) = 3.5 to 1 on the field. The other ratios are 3.2 to 1 on the panel `#1c1530`, 3.4 to 1 on `#17112a` and 3.7 to 1 on the stage panel `#0b0813`. The panel border `#2f2547` (about 1.2 to 1) and the stage border `#2a2140` (about 1.3 to 1) keep the mockup values. They are decoration, not information, and are not held to 3 to 1 (Requirements 5.6 and 85.4). The new contrast test states every ratio.

### Page background and glow (Requirement 86)

- **File.** `skeleton/theme.css`, the existing `html, body` rule that paints the canvas.
- **CSS.** The background colour stays a flat `var(--hh-color-background, ...)`. The glow is one separate declaration in a separate rule (`html`), written as `background-image: radial-gradient(ellipse at 30% 20%, var(--hh-color-page-glow), transparent 60%)`. The Trade position (70% across, 10% down) is set by one custom property each app sheet defines (`--hh-page-glow-at`), so the glow rule is shared and the apps differ by one value.
- **Isolation.** Deleting the `html` glow rule leaves the flat dark page (decided: glow yes).
- **Interaction with existing tests.** `tests/theme-contrast.test.ts` rejects the word `gradient` inside the SVG data images that it extracts from `.hh-root::before` and the bat rule. A CSS `radial-gradient()` on `html` is not an SVG data image and is not read by that test. The glow is never placed in `.hh-root::before`, so the cobweb figures are unaffected.
- **Fix rules (task 10.6, user approved).** Three rules in `skeleton/theme.css` let the glow show: `body { background: transparent; }` after `html, body` (html keeps the flat colour); `html .hh-root { background: transparent; }`, which beats the `.hh-root` rules in `ui.css`, `physics.css` and `trade-checker.css` whatever the load order; and `--hh-color-page-glow: #221a35` on `:root`, because `html` is outside `.hh-root` (the `.hh-root` declaration stays). Stacking: `.hh-root` is `isolation: isolate` and `.hh-root::before` is fixed at `z-index: -1`, so it paints above the `.hh-root` background and below its content. A transparent background does not change that, and the cobwebs, mist, scene and bats stay where they were, over the glow.
- **Full window.** The existing rule that makes the canvas fill the window stays (Requirement 45).
- **Tests.** New CSS-text test: background token, the two glow positions, flat colour present before the glow.

### Page width, spacing, panels, header, tabs, toggles (Requirements 87 to 91)

All CSS. TSX changes only where a hook is missing, and none is expected.

| Concern | File | Change |
|---|---|---|
| Column 86rem, padding 1.5rem and 2rem, gaps 1.25rem and 1.5rem, Stage and Card bases (Requirement 87) | `skeleton/shell.css` for the shared values. `apps/physics/src/physics.css` sets the Stage basis 35rem. `apps/trade-checker/ui/trade-checker.css` sets the Stage basis 23.75rem and gives the Card about twice that share. | The shared rule today is `min(72rem, 100vw - 2rem)` with flex bases 28rem and 20rem. The bases move to a custom property (`--hh-stage-basis`, `--hh-card-basis`) that each app sheet sets, so the shared file holds no app value. |
| Panels (Requirement 88.1 to 88.6) | `shell.css` (Stage and Card), `physics.css` (Stage `stage` token, inner shadow), `trade-checker.css` (tile, checks panel, histogram panel) | Radius, thin border, padding and gap from the tokens above. The Physics Stage inner shadow is drawn on one new empty decoration element (class `hh-physics-stage__shade`, `aria-hidden`, `pointer-events: none`) added to `apps/physics/src/stage/stage.tsx`. It is the only TSX change in this group, and it holds no text. |
| Header (Requirement 89) | `shell.css` for the brand cell, moon size 5.5rem and gap 1rem. `physics.css` and `trade-checker.css` for nothing new. | The Header_Moon crescent fill `#57516a` is a change inside the existing moon image in `shell.css`. The moon figures test (`tests/header-moon-contrast.test.ts`) may need its worked figure changed (Requirement 119.4). |
| Tabs (Requirement 90) | `trade-checker.css`, the existing `.trade-tabs` and `.trade-tab` rules | Radius, selected weight and size, `0 1.375rem` padding from 40rem. The width rules (`fit-content`, `max-width: 100%`) stay, because `tests/trade-checker/ui-tabs-width.test.ts` pins them. The unselected tab keeps `var(--hh-border-width) solid var(--hh-color-border)` for the same reason `ui-tab-bar-one-line-css.test.ts` pins it. |
| Language and market buttons (Requirement 91) | `shell.css` (language toggle) and `trade-checker.css` (market toggle) | Height 44px, radius, selected tint, selected text. The `aria-pressed` and `aria-current` values stay. |

**Decision (Q9 = A): two layout-model tests change.** Requirement 87.5 changes the flex bases, and Requirement 87.1 changes the Shell width from 72rem to 86rem. Both tests below are added to Requirement 119.4 and approved. Each keeps what it proves.
- `tests/physics/label-fit.test.ts` models the layout with Stage basis 28rem (448px), Card basis 20rem (320px), gap 24px and Shell width 72rem (1152px). Both the column split and the circuit width `D` change, so the model and its three container-query label sizes change. It is on the Requirement 119.4 list and still proves labels of 16px to 24px at every width from 360px to 1400px (Requirement 100.5). Final values (task 10.7): Stage basis 560px, Card basis 420px, gap 24px, Shell width min(1376, w - (w <= 640 ? 32 : 64)), label sizes 16, 11 and 7.5 units with container queries at 30.25rem and 42.9375rem. The case "circuit labels step their size by container query and stay 16px to 24px from 360px to 1400px" in `tests/physics/theme-css.test.ts` changes the same way (label unit sizes, thresholds and layout model only) and is on the Requirement 119.4 list.
- `tests/trade-checker/ui-assumptions-scroll-css.test.ts` hard-codes `@media (min-width: 51.5rem)`, derived from 28rem + 20rem + 1.5rem + 2rem. With a Trade Stage basis of 23.75rem and a Card basis of 38.75rem (grow 2 through `--hh-card-grow`), the breakpoint becomes 68rem (23.75 + 38.75 + 1.5 + 4), and so does the `@media` query in `trade-checker.css`.
The second test is also on the Requirement 119.4 list. It still proves that the scroll box applies only in the side-by-side layout. Both are appearance-only changes, so the work does not stop.

### Shared scenery (Requirements 92 to 97)

**Group 10 correction (scenery from the mockup SVG).** The per-part drawing design that stood here (data images for hills, mist, trees, stones, fence, pumpkins and house, with their sizes and positions) is superseded by Requirement 92 criteria 8 to 15. The scenery of both apps is now the exact artwork of the mockups, stored as two asset files and shown as one background image on the existing Scene_Strip. Requirements 93 to 97 add no design of their own. Their parts come from the asset file.

- **File.** `skeleton/shell.css` (the strip rule) and two new asset files, `skeleton/assets/scene-physics.svg` and `skeleton/assets/scene-trade.svg`. `skeleton/src/ui/shell.tsx` does not change: the `.hh-scene` element, its `aria-hidden` and the `house` modifier already exist, and the house modifier is the Physics selector.
- **Source (Requirement 92.8).** The two SVG files are the committed source assets and stay as they are. The repo has no build script and does not read the `design-ref` folder for them.
- **Asset files (Requirements 92.9 and 92.10).** The two files are UTF-8 with no byte-order mark. Each holds:
  1. `xmlns="http://www.w3.org/2000/svg"` on the root tag.
  2. No outer `style` attribute on the root tag.
  3. The two RIP elements as `<path>` elements with the fill `rgba(185,165,225,.35)`, not `<text>`. An SVG used as a CSS background image cannot load fonts, so text would fall back to a system font.
  4. The fog drift CSS in a `<style>` element inside the SVG: the `drift` keyframes, the `.fog` rule, the `.fog2` duration and direction override, and a `@media (prefers-reduced-motion: reduce)` rule that turns the `.fog` animation off.
  `tests/scene-assets.test.ts` checks these four points on the files. It does not read any mockup file.
- **Bundling.** Vite resolves the relative `url()` in the workspace package's `shell.css`. Each SVG is above Vite's inline limit (4 KiB), so it is emitted as a file and no data URL is made. No new dependency and no Vite config change.
- **Strip rule.** The existing `.hh-scene` rule in `skeleton/shell.css` keeps `pointer-events: none`, `z-index: 0`, `margin-top: auto` and `flex: none`, and keeps its 100vw breakout. It gains:
  - `background-image: url("./assets/scene-trade.svg")` in the base rule, and `url("./assets/scene-physics.svg")` in `.hh-scene--house` (the Physics modifier).
  - `background-repeat: no-repeat`, `background-size: 100% 100%`, `background-position: bottom` and `width: 100vw`.
  - `aspect-ratio: 1440 / 300` in place of a fixed height. Because the box has the ratio of the drawing and the image fills it, nothing is cropped or stretched at any width.
  - Hand-worked: at a window width of 1000px the strip is 1000 × 300 / 1440 = 208.33px tall. At 360px it is 75px and at 1440px it is 300px.
- **Removed from `skeleton/shell.css`.** Every `--hh-scene-*` custom property and image list; the `.hh-shell::before` and `.hh-shell::after` mist and hill layers; `@keyframes hh-fog-drift` and its reduced-motion rule (the drift now lives inside the SVG); the `.hh-scene::after` pumpkins; the `.hh-scene--house::before` house; the narrow-window media blocks that gave the strip a shorter image list; and `isolation: isolate` on `.hh-shell`, which was added only for the mist. The old wave mist already left `theme.css` (Requirement 92.12). After this edit `shell.css` still holds the bat `@keyframes`, the moon and the header rules, and its reduced-motion block still stops the bats.
- **Unchanged.** The moon (`.hh-shell__moon`), the cobwebs (`theme.css` `.hh-root::before`), the bats and the spider (Requirement 92.14).
- **Mist.** The mist drifts inside the SVG (Requirement 92.9 (d)). `skeleton/shell.css` holds no mist rule, no `hh-fog-drift` and no mist reduced-motion rule. The old wave mist and the two `.hh-root::before` animation rules were already removed from `theme.css` and `shell.css`.
- **Backdrop cobwebs.** `.hh-root::before` keeps two cobweb images, and each app shows one: Physics top left, Trade top right. The rule's `background-size` reads two custom properties with defaults: `--hh-cobweb-left-size` (default `9rem 9rem`) and `--hh-cobweb-right-size` (default `0 0`). `trade-checker.css` sets the left to `0 0` and the right to `9rem 9rem`. Both cobweb images stay in `theme.css`, so the rule keeps its text. The images, their opacity and their colours are not changed, so the cobweb contrast figures still hold.
- **Trees, stones, fence, pumpkins, house.** All are parts of the asset file. The two apps differ by file only: the house modifier selects the Physics file, and the base rule selects the Trade file. No `hh-scene--trade` modifier and no new prop are needed. The header pumpkin keeps the `hh-pumpkin` class (Requirement 96.6).
- **RIP letters.** Paths, made by edit 3 of the script, so no `<text>` remains in either file.
- **Tests.** One new file, `tests/scene-assets.test.ts`, replaces the six `tests/scene-*.test.ts` files (`scene-base`, `scene-fence`, `scene-house`, `scene-pumpkins`, `scene-stones`, `scene-trees`). It checks that both files exist, are UTF-8 without a BOM, have the viewBox "0 0 1440 300" and the `xmlns`, have no `style` attribute on the root, hold no `<text>`, and hold the fog CSS with its `prefers-reduced-motion` rule. It reads `skeleton/shell.css` and checks the `aspect-ratio: 1440 / 300`, the two `url()` values, the kept `pointer-events: none`, `z-index: 0`, `margin-top: auto` and `flex: none`, and that no `--hh-scene-` image is left. It also carries the "Backdrop cobwebs" cases moved from `tests/scene-base.test.ts`. A comment holds the hand-worked example: 1000 × 300 / 1440 = 208.33px. Changes to existing tests are in the table below.

### Physics Practise (Requirements 98 to 107)

| Requirement | Files | CSS or TSX |
|---|---|---|
| 98 Stage panel, caption, Assumptions_Button pill | `apps/physics/src/physics.css`. The glyph before the label is drawn by a CSS `::before` inside an empty `aria-hidden` span inside `apps/physics/src/stage/assumptions-button.tsx` (one empty span added, no text). | CSS, plus one empty span |
| 99 Status chip | `physics.css`. The given values stay in the Card. Verified: they are the second `h3` and the second `ul` among the children of `.hh-practise` inside `.hh-shell__card`, ordered by CSS `order` inside the Card. Only the existing Stage status line (`.hh-physics-stage__status`, which carries `data-state`) becomes a chip. No text or number is added. | CSS |
| 100 Circuit wires, battery, ammeter | `apps/physics/src/circuit/parts.tsx`, `circuit.tsx`, `layout.ts` (the drawing), `physics.css` (label sizes) | TSX (drawing only) and CSS |
| 101 Bulbs | `apps/physics/src/circuit/bulb.tsx` and `physics.css` | TSX and CSS |
| 102 Spider | element in `apps/physics/src/stage/` (unchanged); its data image rule in `skeleton/shell.css` | CSS |
| 120 Spider position below the Assumptions_Button | position declarations of `.hh-physics-spider` in `skeleton/shell.css` only; new test `tests/shell-spider-position-css.test.ts` | CSS |
| 121 Caption and spider at 40rem or less | two rules inside one `@media (max-width: 40rem)` block of `skeleton/shell.css` only; new test `tests/shell-spider-narrow-css.test.ts` | CSS |
| 103 Candle row | `skeleton/theme.css` (`.hh-candle--lit`, `.hh-candle--out`) for the images only, `physics.css` for the equal size inside `.hh-physics-practise` and for the line layout | CSS |
| 104, 105 Question, answer row | `physics.css` | CSS |
| 106 Misconception box | `physics.css` | CSS |
| 107 Lantern hint box | `physics.css` for the box, `skeleton/theme.css` for the three lantern images | CSS |

- **Spider position (Requirement 120).** Position only: the `top` (and the `right`) of `.hh-physics-spider` in `skeleton/shell.css` change. The button, the image, the `width` and `height` (3rem by 4rem) and `stage.tsx` stay. The spider is placed from `.hh-physics-stage`, which is `position: relative` with `margin: var(--hh-space-unit) 0` (`physics.css`). The Assumptions wrapper is placed from the Stage panel's padding box at `top: var(--hh-panel-padding)` and is 2.75rem tall. So the button's bottom edge is `--hh-panel-padding + 2.75rem` from the panel top, and the Stage's top edge is `--hh-panel-padding + --hh-space-unit` from it (the Stage is a flex child, so its margin does not collapse). The panel padding cancels, and `top: calc(2.75rem - var(--hh-space-unit))`. Hand-worked with `--hh-panel-padding` 1.5rem (`shell.css`), `--hh-space-unit` 0.5rem (`ui.css`) and 16px per rem: button bottom 24 + 44 = 68px, Stage top 24 + 8 = 32px, so top = 68 - 32 = 36px (2.25rem). `right: 0` stays aligned with the button's right edge, because the Stage has no side margin and the button sits at the same panel padding from the right. No other term is needed. The thread therefore starts at the button's bottom edge, with no gap. **Risk.** The spider now occupies 36px to 100px below the Stage top, so at 400px the caption (top left) may wrap down to the spider's column, or the circuit may sit under it. The test cannot see this (jsdom has no layout), so the task ends with a hand check at wide windows and at 400px, in English and in Bengali. If the spider covers the caption, the circuit or a control, the task stops and reports it, and the fix is a separate decision.
- **Caption and spider at 40rem or less (Requirement 121).** The hand check of Requirement 120 found two faults at 400px in Bengali: the Assumptions button covers the end of the Stage caption, and the spider covers the top-right corner of the circuit. Two rules go inside one `@media (max-width: 40rem)` block of `skeleton/shell.css`, and nothing outside the media query changes. Rule 1: `.hh-physics-stage .hh-physics-stage__caption { margin-top: 2.75rem }`. It has two classes, so it beats the one-class `margin: 0` of `.hh-physics-stage__caption` in `physics.css` whatever the load order (`physics.css` loads after `shell.css`). Rule 2: `.hh-physics-spider { visibility: hidden }`. Hand-worked: button bottom from the panel top = 24 + 44 = 68px; Stage top = 24 + 8 = 32px; caption top = 32 + 44 = 76px, which is at or below 68px, with an 8px gap. The caption needs 36px or more (68 - 32), and 2.75rem gives 44px. At 40rem or less the Practise screen then has no spider. This is a deliberate loss of a decoration. The wide spider position of Requirement 120 stays. The element stays in the markup with `aria-hidden`, and the button, `stage.tsx` and the image do not change. The rules use no `display`, no `order` and no `-reverse`. Do not add a `.hh-shell` rule to this media block, because `tests/ui-page-width-css.test.ts` picks the first `.hh-shell` rule in a media block. New test `tests/shell-spider-narrow-css.test.ts` reads the media block as CSS text. The visual check at 400px in Bengali and English and at wide width is a hand check for the user, because jsdom has no layout.
- **Circuit drawing (Requirements 100 and 101).** The drawing code moves to a 640 by 420 viewBox. The present layout code (`layout.ts`, `circuit.tsx`) holds the node positions in a smaller viewBox with labels at a fixed size; the move scales those positions and keeps the series and parallel arrangements, the accessible name, `role="img"` and the existing bulb state classes. The drawing change is geometry only: no value, label text or state mapping changes. The label size container queries from group 9 (three width-dependent sizes) are recomputed for the new viewBox width and the new Stage width, with the worked figures in a comment. This work is the largest single change of group 10, and `label-fit.test.ts` changes with it (Q9 = A).
- **Circuit box.** The `.hh-circuit` rule in `physics.css` loses its border and background, so the Stage panel is the only box. Verified: no existing test reads those two declarations. `tests/physics/label-fit.test.ts` reads only `box-sizing`, `width` and the absence of `max-width` on `.hh-circuit`, and those stay. The token `--hh-physics-circuit-background` stays, because the battery and ammeter body fill use it and `tests/physics/theme-css.test.ts` pins it and two contrast pairs against it, so those tests stay unchanged. The new test also checks the wire, outline and dim-outline colours against the stage token `#0b0813`. Hand-worked: wire `#8d80a8` 5.5 to 1, outline `#f5f0e8` 17.5 to 1, dim outline `#8a7aa3` 5.1 to 1. All circuits render inside the Stage panel (`ExploreCircuit` and `Stage`), so no circuit is left without a box.
- **Bulb drawing.** Glass globe 30 units, neck, highlight arc, supports, coiled filament `#ffb066`, base `#a59a74`. Flat fills only (decided): the glass and neck are opaque flat colours (`#2d2840` dark or flicker, `#ffd98a` lit, `#fff0b8` bright) with outline `#a79bc0`, and the glow is a flat `#ffc861` circle at reduced opacity. The glow and two flat halos (`hh-bulb__halo`, lit and bright only) are the first children of the bulb group, behind the glass. There is no `<defs>` block, no `url()` reference, no generated id and no `useId`.
- **Flicker.** The one existing flicker `@keyframes` of `physics.css` is reused. The mapping from answer state to bulb state and every bulb class name stay (Requirement 101.4). No new `@keyframes` is added to `physics.css` (the existing test pins exactly one).
- **Spider.** A drawing change in the existing spider element: thread 42 units `rgba(236,230,245,.45)`, eight legs, body, red eyes, hourglass. It stays `aria-hidden`, holds no text and does not move.
- **Candle row.** The images become the mockup candles (22 by 44 units): lit candle flame `#ffc861` over body `#f1e7d0`, out candle body `#8a8299` with smoke `#7d7396`. The images keep flat fills and no text, and the three existing candle selectors stay. Decided (Q3): equal candles of 1.375rem by 2.75rem, set in `physics.css` and scoped to `.hh-physics-practise`. The selector `.hh-physics-practise .hh-candles .hh-candle` has three classes and out-ranks `.hh-candle:nth-child(n + 8)` (two). The eight growing size rules in `skeleton/theme.css` stay unchanged, so the Trade learning mode keeps growing candles. `tests/theme-candles.test.tsx`, `tests/theme-bounds.test.ts` and `tests/theme-static.test.tsx` stay unchanged.
- **Counter line.** The counter text and the tries text already exist. The line layout (counter left, candles and tries right, aligned at the candle base, wrapping by Requirement 49) is CSS in `physics.css`. The counter text style (0.8125rem, uppercase, 0.4px letter spacing, muted) is CSS only, so the text itself is unchanged.
- **Question, answer row.** The answer box is 8.75rem by 48px, the unit select and the button 48px. The wrong state of the answer box adds a wrong-colour border through the existing wrong-state class or attribute that the panel already sets (the design reads it first, and if none exists the task reports it; no TSX hook is added without a report). The wrong state keeps its text mark.
- **Misconception box and empty state.** The box keeps the empty-region rule of Requirement 20: no border, background or padding while empty.
- **Lantern box.** Dashed border `rgba(126,224,181,.4)`, background `rgba(126,224,181,.07)`. `tests/physics/hint-box-style-css.test.ts` pins `border` as `var(--hh-border-width) dashed var(--hh-color-correct)` and the background as `var(--hh-physics-hint-background)`. With the thin-border token the declaration changes to `var(--hh-border-thin) dashed var(--hh-hint-border)`, and the background token value changes. Both assertions are named in Requirement 119.4. The lantern image is rewritten in `theme.css` (three images, rising opacity 0.33, 0.66 and 1 kept), so `tests/theme-ghost-eyes.test.ts` and `tests/theme-ghost-svg.test.tsx` change only where they read a path or colour. The class names, the file name and `boundGhostLevel` stay.

### Trade Check (Requirements 108 to 113)

| Requirement | Files | CSS or TSX |
|---|---|---|
| 108 Input rows | `apps/trade-checker/ui/trade-checker.css`. The rows already exist in `fields.tsx` and `trade-app.tsx`. | CSS |
| 109 Chips and Details buttons | `trade-checker.css`. A decorative glyph span exists in `details-button.tsx`; the chips are the market chips of `market-toggle.tsx`. | CSS |
| 110 Verdict card, tombstone drawing | `trade-checker.css` only. The card is the first item of the existing `ul.trade-tombstones`, styled by CSS. Verified: `warnings-panel.tsx` renders `p.trade-verdict`, then `ul.trade-tombstones` whose first `li` holds the `.trade-tombstone-mark` span (`aria-hidden`), the explanation text, `.trade-tombstone-name` and the "main" marker. No markup change. | CSS |
| 111 Tiles | `trade-checker.css`, existing `tiles.tsx` | CSS |
| 112 Checks panel | `trade-checker.css`, existing `checks-list.tsx` | CSS |
| 113 Footer | `trade-checker.css`, existing `trade-footer.tsx` and `sim-footer.tsx` | CSS |

- **Verdict card.** The card is the first item of the existing `ul.trade-tombstones`, styled by CSS only (Requirement 110.1). It shows only the existing verdict line (the `p.trade-verdict` above the list), the existing warning name and the existing explanation (Requirement 110.4). The mockup eyebrow maps to the existing verdict line; the mockup headline maps to the existing explanation (heading font, 1.375rem, weight 600, line height 1.25, `#d8cde6`), and the existing warning name and main marker are the smaller lines (0.9375rem, line height 1.5). The three keep the DOM order explanation, name, main marker, because CSS `order` is banned in Trade_UI stylesheets. The background is the flat `#2b1a10` (decided: no gradient). The tombstone drawing has no letters and no `<text>`. It is a CSS data image on the first item's `.trade-tombstone-mark`, with the dagger content removed for that item.
- **Lone last tombstone with a full-width card.** In `trade-checker.css` the base rule is one column. Inside `@container (min-width: 30rem)` there are two columns, and `.trade-tombstones > .trade-tombstone:last-child:nth-child(odd)` centres a lone last stone at one column width. Inside `@container (min-width: 48rem)` there are three columns, the odd rule is reset, and `:last-child:nth-child(3n + 1)` centres it. These rules count the card as stone 1. With a full-width card they are wrong. For N tombstones (card included), a lone last stone occurs when N is even in two columns, and when N = 3k + 2 in three columns. The old rules also hit N = 1 (the card itself) and, for odd N and N = 3k + 1, force a stone that is not alone onto its own row. The fix is CSS only and additive:
  - The card gets `grid-column: 1 / -1` (no `span`, because `tests/trade-checker/ui-tombstone-grid.test.ts` forbids `span` in a `grid-column` value), with `width: auto` and `justify-self: stretch`.
  - New rules sit after the old ones, in the same two container blocks. Their selectors out-rank the old ones (they add `:not(:first-child)` or `:first-child:last-child`). They cancel the old lone rules for this list, and centre for the new counts: `:last-child:nth-child(even)` in the two-column block, and `:last-child:nth-child(3n + 2)` in the three-column block, where the two-column even rule is reset.
  - The old rules are not edited, so `ui-tombstone-grid.test.ts` stays unchanged. It reads the first match of the old selectors, `width: auto` and no `13rem` on `.trade-tombstone`, no `order`, no `-reverse` and no `span` in `grid-column`. The case "sets no min-height of 16rem on .trade-tombstone ..." in `ui-tombstone-fit.test.ts` means the card sets no `min-height` of 16rem. `ui-verdict`, `ui-warnings` and `ui-edge` tests read DOM text and counts, which do not change.
  - Hand-worked table, Card row 600px, gap 16px:

    | Layout | Column width | N (card included) | Result |
    |---|---|---|---|
    | Two columns | (600 − 16) / 2 = 292px | 2 | lone stone, 292px wide, left edge (600 − 292) / 2 = 154px |
    | Three columns | (600 − 32) / 3 = 189.33px | 2 | lone stone, left edge (600 − 189.33) / 2 = 205.33px |
    | Three columns | 189.33px | 3 and 4 | no stone is alone, no centring |
    | Three columns | 189.33px | 5 (card plus 4: one full row and one alone) | the fifth is centred |

  - The test builds lists of 1 to 7 `li` in jsdom and uses `matches()` with the selectors read from the CSS.
- **Tiles.** `auto-fill` grid with a 10.625rem minimum, 1rem radius, thin border. Figures use the heading face and tabular digits, and keep the `trade-value` no-break rule of Requirement 76.
- **Checks panel.** Rows keep three tracks `minmax(0, 1fr) max-content max-content` and the pass and fail glyph shapes. Decided (Q7 = A): the Fail mark keeps `--hh-color-wrong`. `ui-checks-list-glyph.test.tsx` and Requirement 74.10 stay.
- **Footer.** Typography only (0.75rem, faint token). The right-push rule stays removed (Requirement 81).
- **Existing tests.** `tests/trade-checker/ui-tiles.test.tsx`, `ui-footer-no-push-css.test.ts` and `ui-values-nowrap-css.test.ts` stay unchanged (Requirement 119.5), so the tile markup, the footer rule and the no-break rule are not touched. `ui-checks-list-glyph.test.tsx` and `ui-checks-list.test.tsx` are not on either list; they read the glyph shape, `textContent` and class string, which this group keeps.

### Trade Simulate (Requirements 114 to 117)

| Requirement | Files | CSS or TSX |
|---|---|---|
| 114 Input panel, win and loss boxes, Run again | `trade-checker.css`, existing `simulator-panel.tsx` | CSS |
| 115 Verdict card and small tombstones | `trade-checker.css`, existing `sim-verdict.tsx` or the simulator panel's verdict element, and the existing Simulate stones | CSS, plus the stone image as a CSS data image |
| 116 Tiles | `trade-checker.css` (the Tile rules of Requirement 111 are shared by class) | CSS |
| 117 Histogram | `apps/trade-checker/ui/streak-histogram.tsx` for bar size, tick spacing and the three fills; `trade-checker.css` for the panel | TSX (SVG attributes) and CSS |

- **Verdict card.** The Simulate verdict card background is the flat `#2a1420` (decided: no gradient).
- **Win and loss boxes.** The two values already render as money. The correct colour and wrong text token are CSS only. Their words ("Win size", "Loss size") already name the state, so colour is not the only signal (Requirement 116.2).
- **Small tombstones.** The 1.875rem by 2.375rem size and 0.375rem gap come from the existing Simulate stones rule, which `tests/trade-checker/ui-tombstone-fit.test.ts` pins (the "keeps the Simulate stone size" case, which Requirement 119.4 allows to change). The stone drawing (`#4a4060` body, `#8d80a8` cross) is a CSS data image on the existing element. The at-most-20 rule, the "more" text, the hidden state and `aria-hidden` stay.
- **Histogram.** The bars get the fill `#8d80a8`, the most-common bar the primary orange, and bars at and above the bad-luck streak the wrong colour, through a new class `trade-histogram-bar-bad`. The "most common" bar and the "at and above bad-luck" bars are decided from the existing summary values, which the component already receives for its text summary (`bin.to` at least `figures.high`). No new figure is computed. The current bar width, bar spacing, drawing box and every tick label stay. The 16-unit bar width, the 6-unit spacing, the radius of 2 units and the every-third tick label are deferred and not built. The existing `trade-histogram-note` stays. The position and label of each bar stay so colour is not the only signal (Requirement 117.5). The SVG fills are written as attribute values that read custom properties through CSS classes on the bar elements, so no inline `style` is used (Requirement 4.7).
- **Existing tests.** `tests/trade-checker/ui-streak-histogram.test.tsx` changes only where it reads a bar class or fill, and `ui-streak-histogram-css.test.ts` stays unchanged (Requirement 119.5). If a bar class that the unchanged test reads has to be renamed, the work stops and reports it.
- **No R figures, no Runs input, no account chart, no deepest-drop tiles, no "half the runs" line.** None of these is built (Requirements 28, 29, 30 and 42 stay).

### Price-level chart (Requirement 118)

**Not built (decided).** The user skipped the price-level chart. The current price ladder, Requirement 73 and `tests/trade-checker/ui-price-ladder*.test.*` stay unchanged. There is no `level-chart-layout.ts`. Nothing in this section is built.

### Group 10: decisions

All ten questions are answered, and entry 11 records the scenery correction. Each entry gives the option chosen and what it does to the work.

1. **Palette (Requirement 85), Q1 = A.** The four existing roles (background, text, muted text, panel) take the mockup values, in `ui.css` fallbacks, `theme.css` fallbacks, `physics.css` and `trade-checker.css`. Tests that pin a palette value change (see the table below). The worked cobweb and bat figures over `#1a1423` become figures over `#120e1c`.
2. **Gradients (Requirements 86.3, 101.6, 110.6, 115.2).** Page glow: yes, as designed. Bulb glass and glow: no gradient, a flat `#2d2840` glass and a flat `#ffc861` glow circle at reduced opacity. Check verdict card: no gradient, flat `#2b1a10`. Simulate verdict card: no gradient, flat `#2a1420`.
3. **Candle size (Requirement 103.5), Q3.** Equal candles of 1.375rem by 2.75rem, set in `physics.css` and scoped to `.hh-physics-practise`. The selector `.hh-physics-practise .hh-candles .hh-candle` (three classes) out-ranks `.hh-candle:nth-child(n + 8)` (two). The eight growing size rules in `skeleton/theme.css` stay, so the Trade learning mode keeps growing candles. `theme-candles`, `theme-bounds` and `theme-static` tests stay unchanged.
4. **Scene pumpkin (Requirement 96.5), Q4 = A. Superseded (group 10 correction).** The scene pumpkins are now part of the mockup SVG asset files, so there is no `--hh-scene-pumpkin` in `shell.css`. The user approval of a scene pumpkin drawing separate from the header pumpkin still stands, as an exception to Requirement 3 criterion 2.
11. **Scenery from the mockup SVG (Requirements 92.8 to 92.15), group 10 correction.** The scenery is two committed SVG asset files (xmlns, no outer `style`, RIP as paths, fog drift CSS inside the SVG), shown as one no-repeat background on `.hh-scene` with `aspect-ratio: 1440 / 300`. There is no build script, and the repo does not depend on the mockup files for them. This closes the per-part scenery drawing tasks and the scenery tests of Requirements 92.7, 93.5, 94.5, 95.4, 96.7 and 97.6, which one new test replaces.
5. **Border contrast (Requirement 85.4), Q5.** The control border is `#706390`: 3.5 to 1 on the field `#120e1c`, 3.2 on the panel `#1c1530`, 3.4 on `#17112a` and 3.7 on the stage `#0b0813`. The panel border `#2f2547` (about 1.2 to 1) and the stage border `#2a2140` (about 1.3 to 1) keep the mockup values and are decoration, not information (Requirements 5.6 and 85.4).
6. **Border width token (Requirement 88.7), Q6 = A.** New `--hh-border-thin: 1px`. `--hh-border-width` stays 2px, and no border-width test changes.
7. **Fail row colour (Requirement 112.3), Q7 = A.** The Fail mark keeps `--hh-color-wrong`. `ui-checks-list-glyph.test.tsx` and Requirement 74.10 stay.
8. **Price-level chart (Requirement 118), Q8.** Skipped. The price ladder, Requirement 73 and its tests stay. There is no `level-chart-layout.ts`.
9. **Layout-model tests, Q9 = A.** `tests/physics/label-fit.test.ts` and `tests/trade-checker/ui-assumptions-scroll-css.test.ts` are added to Requirement 119.4 and approved. Each keeps what it proves.
10. **Verdict tombstone letters, Q10 = B.** The verdict tombstone has no letters and no `<text>`.

What each answer closes:
- Q2 closes the bulb gradient task, the Check verdict gradient task and the Simulate verdict gradient task.
- Q7 closes the Fail colour task.
- Q8 closes the helper task and the chart task.

### Group 10: test changes

**Rule.** Logic tests, key-coverage tests, accessible-name tests and Protected_Files never change (Requirement 119.2). A failure in any of them stops the work and is reported (Requirement 119.3). Each change below is an appearance-only change. Each task that makes one names the test, the assertion before and after, and the reason.

**May change (Requirement 119.4):**

| Test file | Case or assertion | Reason |
|---|---|---|
| `tests/ui-css.test.ts` | "the .hh-root block defines the fifteen Theme_Properties", only the palette value assertions | Q1 = A changes the palette values. |
| `tests/physics/theme-css.test.ts` | "one .hh-root block defines the fifteen shared and five extra properties", "colour properties are six-digit hex", "contrast: text pairs at least 4.5, border, focus ring and outline at least 3", only where they pin a palette value. The case "border width is at least 2px" stays unchanged (Q6 = A). | Q1 = A and Q5 (control border `#706390`). |
| `tests/theme-contrast.test.ts`, `tests/theme-new-colours.test.ts`, `tests/header-moon-contrast.test.ts` | worked figures that depend on the page background, the text colour or the moon colour | Q1 = A and Requirement 89.3 (moon crescent `#57516a`). |
| `tests/theme-contrast.test.ts` | the case "finds the .hh-root::before rule and its images", only the image count (3 becomes 2) and its comment | The wave mist leaves `theme.css` (Requirement 92). |
| `tests/theme-contrast.test.ts` | the case "gives the worked mist blend", only its title and comment | The wave mist leaves `theme.css`. The blend arithmetic stays as a worked example. |
| `tests/physics/label-fit.test.ts` | the layout model (Stage basis, Card basis, gap, Shell width) and the three container-query label sizes | Requirements 87 and 100 change the widths. It keeps the proof of 16px to 24px labels at every width from 360px to 1400px (Q9 = A). |
| `tests/trade-checker/ui-assumptions-scroll-css.test.ts` | the `@media (min-width: 51.5rem)` figure and its derivation, recomputed from the new bases | Requirement 87 changes the column bases. It keeps the proof that the scroll box applies only in the side-by-side layout (Q9 = A). |
| `tests/shell-svg.test.tsx` | "every expected image is found": the expected list drops every `--hh-scene-*` name (trees, stones, fence, pumpkin, hill-far, hill-near, ground, mist-2, house); `.hh-physics-spider` stays. The case "every image parses as XML" stays unchanged. | The scenery is now two asset files, not CSS images (Requirement 119.8). |
| `tests/ui-shell-css.test.ts` | the case "a narrow-window rule gives the strip a shorter image list" only. The cases for `pointer-events: none`, `z-index` below the Body, the flex column, `margin-top: auto`, `flex: none`, no 18.5rem padding and the 1rem body margin stay unchanged. | The narrow image list goes away (Requirement 119.8). |
| `tests/scene-base.test.ts`, `scene-fence.test.ts`, `scene-house.test.ts`, `scene-pumpkins.test.ts`, `scene-stones.test.ts`, `scene-trees.test.ts` | Deleted, replaced by `tests/scene-assets.test.ts`, which keeps the "Backdrop cobwebs" cases of `scene-base.test.ts`. | All six were added in group 10 and test the removed per-part images (Requirement 119.8). |

**Scenery correction limit (Requirement 119.8).** Any test change other than the three rows above stops the work and is reported. The task result lists each changed or removed assertion. Baseline before the correction: 198 test files and 2249 tests, all passing, typecheck clean.
| `tests/header-card-fit-css.test.ts` | "from 90rem (1440px) the header is one row, and the moon and toggles keep their size", and "counter, step position, tries text and candles read in that order, all before the givens", only where an assertion pins a size | Requirements 89 (moon 5.5rem) and 103 (candle line). |
| `tests/theme-ghost-eyes.test.ts`, `tests/theme-ghost-svg.test.tsx` | the assertions that read a path or colour of the lantern artwork. The case "exactly three Ghost images are found" and the class names stay. | Requirement 107 redraws the lantern. |
| `tests/physics/hint-box-style-css.test.ts` | "dashed teal border and faint teal background" and "small uppercase teal heading", only the pinned values | Requirement 107 values and the thin-border token (Q6 = A). |
| `tests/physics/hint-box-css.test.ts` | the case "is 4.5rem wide and high, under the exact selector", renamed "is 3.5rem wide and 4.75rem high, under the exact selector", only the expected width and height (user approved). | Requirement 107.2: in Physics the current-hint lantern is 3.5rem by 4.75rem (previously 4.5rem from task 9.40). |
| `tests/physics/stage-shade-panel.test.ts` | the case "no inner box: inside the Stage the circuit drawing is transparent, with no visible border or radius" only (task 10.20, appearance only). Its checks on `.hh-physics-stage .hh-circuit` are replaced by a check that `.hh-circuit` declares no border and no background and that no rule gives `.hh-circuit` either inside the Stage. The battery and ammeter body fill case stays. | Task 10.20 removes the circuit's own box, so the Stage-only override rule is removed as a duplicate. |
| `tests/trade-checker/ui-tombstone-fit.test.ts` | "sets no min-height of 16rem on .trade-tombstone and keeps the Simulate stone size", only the stone size | Requirement 115.4 (1.875rem by 2.375rem). The Check verdict card is the first tombstone and sets no `min-height` of 16rem. |
| `tests/trade-checker/ui-streak-histogram.test.tsx` | only where an assertion reads a bar class or fill | Requirement 117 (bar size and three fills). |

**Tests read and found unaffected by the cobweb and mist removal:**
- `tests/theme-contrast.test.ts`, the cases "uses no gradient, opacity= or style= in any image", "reads at least one paint from every image" and "keeps every opacity at most 0.4 and both text colours at 4.5 to 1 or more". They loop over the images that remain.
- `tests/theme-static.test.tsx`: no `@keyframes`, no reduced-motion block, only data URLs. The change only removes an image.
- `tests/ui-shell-css.test.ts`: no assertion reads `hh-fog-drift`, the backdrop animation or the reduced-motion `::before` rule.

**Must pass unchanged (Requirement 119.5):** `tests/theme-static.test.tsx`, `tests/theme-candles.test.tsx`, `tests/theme-bounds.test.ts`, `tests/trade-checker/ui-css.test.ts`, `ui-tab-bar-one-line-css.test.ts`, `ui-streak-histogram-css.test.ts`, `ui-tiles.test.tsx`, `ui-footer-no-push-css.test.ts`, `ui-values-nowrap-css.test.ts`, `ui-price-ladder-columns.test.ts`, `ui-price-ladder.test.tsx`, every key test, every accessible-name test, the Trade shell storage test and the Physics source scan. The two price ladder tests are on that list because the chart is not built (Q8).

**Kept unchanged by decision (not on the Requirement 119.5 list):** `tests/trade-checker/ui-tombstone-grid.test.ts`. The lone-tombstone fix is additive and leaves the old rules untouched, so it passes as it is.

Consequences of the unchanged list that shape the design:
- `ui-tab-bar-one-line-css.test.ts` pins the unselected tab border and background tokens, so the thin-border token never replaces `--hh-border-width` on `.trade-tab`.
- `ui-streak-histogram-css.test.ts` pins the histogram CSS, so the new bar fills are set where the existing test does not read them, or the work stops (Requirement 119.3).
- `theme-static.test.tsx` and `theme-candles.test.tsx` stay green: the candle count, order, blown-out rule and class names are kept, and the page glow is not an image in `theme.css`.
- `ui-values-nowrap-css.test.ts` stays green: the tiles and the price ladder keep their value elements.
- The Trade candles keep growing sizes, because `physics.css` sets the equal size only inside `.hh-physics-practise`.

**New tests (Requirement 119.6).** One CSS-text or markup test per requirement that names one: fonts (84.5), page background and glow (86.5), widths and gaps (87.7), panel radii and borders (88.8), header values (89.6), tab values (90.6), toggle values (91.5), the scenery (one file, `tests/scene-assets.test.ts`, for criteria 92.8 to 92.14 as Requirement 92.15 says; the per-part tests 92.7, 93.5, 94.5, 95.4, 96.7 and 97.6 are superseded), the Physics values (98.6, 99.6, 100.7, 101.7, 102.5, 103.7, 104.5, 105.8, 106.6, 107.7), the Trade values (108.6, 109.6, 110.7, 111.6, 112.6, 113.4), the Simulate values (114.6, 115.7, 116.5, 117.9), the new contrast test (85.6) (no chart test, because the chart is not built), each with a hand-worked example where a fit or a ratio is checked. Every task ends with the full suite and the typecheck passing, stated in the task text (Requirement 119.7).

### Group 10: file list

**New.**
- One new test file per requirement group above, named by the Implementer. The scenery test is named: `tests/scene-assets.test.ts`.
- `skeleton/assets/scene-physics.svg` and `skeleton/assets/scene-trade.svg` (the committed source assets).

**Deleted.**
- `tests/scene-base.test.ts`, `scene-fence.test.ts`, `scene-house.test.ts`, `scene-pumpkins.test.ts`, `scene-stones.test.ts` and `scene-trees.test.ts` (replaced by `tests/scene-assets.test.ts`).

**Changed, CSS only.**
- `skeleton/theme.css` (tokens, page glow, candle images (the growing size rules stay), lantern images, body font, wave mist and backdrop animation removal, cobweb size properties, fallback palette values under Q1 = A).
- `skeleton/src/ui/ui.css` (fallback palette values, Q1 = A).
- `skeleton/shell.css` (width, gaps, panels, header, moon, language toggle, and the strip rule that shows the asset file; the old scenery images, mist layers, `hh-fog-drift`, pumpkins, house and `isolation: isolate` are removed).
- `apps/physics/src/physics.css` (equal candles scoped to `.hh-physics-practise`, the `.hh-circuit` rule without border and background, and the Physics look), `apps/trade-checker/ui/trade-checker.css` (the Trade look, the cobweb size properties and the tombstone rules).

**Changed, markup or drawing.**
- `skeleton/src/ui/shell.tsx`: no scenery change (the Scene_Strip element and its `house` modifier already exist). It changes only if another group 10 requirement needs it; optional props default off; no banned substring from the `skeleton/src/ui` scan).
- `apps/physics/src/circuit/parts.tsx`, `circuit.tsx`, `layout.ts`, `bulb.tsx` (drawing); `apps/physics/src/stage/stage.tsx`, `assumptions-button.tsx` and the spider component (one empty decoration element each, or a drawing change).
- `apps/trade-checker/ui/streak-histogram.tsx` (bar attributes). The verdict element: no TSX change (the verdict card is the first existing tombstone, styled by CSS).
- `apps/physics/src/main.tsx`, `apps/trade-checker/ui/main.tsx` (three added font imports).

**Unchanged.** Everything under `apps/trade-checker/src`, `apps/trade-checker/fees`, `apps/physics/src/physics`, `apps/physics/problems`, both Catalogues (group 10 adds no text and no key), `skeleton/i18n`, `apps/trade-checker/ui/price-ladder.tsx`, the Protected_Files, every `tsconfig` and the Vitest config, and every `package.json`.

## Group 10 addendum: check label and ladder result rows

### Check label

- The key `trade.verdict.name.risk-of-account` is read by `checks-list.tsx` and `warnings-panel.tsx`. Only `apps/trade-checker/i18n/en.json` and `apps/trade-checker/i18n/bn.json` change, and only the value of that key. The key name and the `needs-review` flag stay.
- The check counts price risk only (`priceRisk / account`), with no costs. That is why "before costs" is correct. English becomes "Loss at stop, before costs". Bengali becomes the existing label, a space, then "(খরচের আগে)".
- `trade.output.net-stop-loss` ("Loss at stop, after costs") and the other "Loss at stop" texts stay as they are.
- Test edits, both in `tests/trade-checker/ui-checks-list.test.tsx` (Requirement 123.6): line 41 changes from "Loss at stop 3.00% / 2.00% Fail" to "Loss at stop, before costs 3.00% / 2.00% Fail", and line 100 changes from `toBe("Loss at stop")` to `toBe("Loss at stop, before costs")`. Hand-worked: label = "Loss at stop" + ", before costs". Other tests build their text with `t()` and stay green.

### Ladder result rows

- Each rung `li` is a subgrid over three tracks: `minmax(0, 1fr) max-content max-content` (`--hh-ladder-columns`). This holds at every width.
- The result `p` becomes a subgrid on row 2 of the rung: `display: grid; grid-column: 1 / -1; grid-row: 2; grid-template-columns: subgrid; margin: 0; padding: 0; align-items: baseline`. Its text is an anonymous item in track 1.
- With `Money grouped={false}`, the symbol span is `grid-column: 2; grid-row: 1; text-align: right`, and the number span is `grid-column: 3; grid-row: 1; text-align: right; font-variant-numeric: tabular-nums`.
- The existing nowrap rule for `.trade-ladder-rung .trade-currency` and `.trade-number` already covers the nested spans.
- When the answer is hidden, the symbol is absent and the number stays in track 3.
- The container query block for the ladder (`@container (max-width: 40rem)`) is removed, after checking that it holds only ladder rules. No `order` and no `-reverse`.
- Hand-worked example: the Target row shows 650.00 in track 3. The result row shows "Profit after costs:" in track 1 and 1200.00 in track 3. Both numbers sit in the same track and are right-aligned, so their right edges are equal.
- Only `apps/trade-checker/ui/trade-checker.css` (ladder rules) and `apps/trade-checker/ui/price-ladder.tsx` (add `grouped={false}` to the result `Money`) change. Shown amounts, reading order and hidden-answer behaviour stay the same.
- Exact test edits, all in `tests/trade-checker/ui-price-ladder-columns.test.ts` (Requirement 124.5): (a) wide track template, four tracks to three tracks; (b) narrow template assertion becomes "the narrow block no longer sets `--hh-ladder-columns` and has no `.trade-ladder-result` rule"; (c) `tracks.length toBe(2)` becomes 1; (d) result placement `grid-column 4` becomes `1 / -1`, with `grid-row 2` and `grid-template-columns subgrid`; (e) right-align and tabular-digits check moves from the result cell to the result's number cell; (f) the narrow "result under the price", "left-aligns the result in the narrow layout only" and "wide layout unchanged" cases become "the result is start-aligned in track 1 with margin 0 and padding 0 at every width, and its number cell is right-aligned"; (g) the header comment is rewritten for the three-track layout. `tests/trade-checker/ui-price-ladder.test.tsx` stays unchanged.

### Checks list rows at narrow width (Requirement 125)

- **Query form.** ONE `@media (max-width: 40rem)` block, not `@container`. It sits in `apps/trade-checker/ui/trade-checker.css` right after the `.trade-check-mark.trade-check-fail > .trade-check-glyph` rule and before `.trade-sim-verdict`. It comes after the base rules, so it wins by source order at equal specificity. `@media` is used because the existing `@container (max-width: 40rem)` prelude is read by the price-ladder tests, which expect that block to be empty. `@media` leaves them untouched. Only the footer test and the checks glyph test are affected.
- **Rules inside the block (exact selectors and values, nothing else).**
  - `.trade-check { row-gap: calc(var(--hh-space-unit) / 2); }`
  - `.trade-check > .trade-check-name { grid-column: 1 / -1; min-width: 0; overflow-wrap: anywhere; }`
  - `.trade-check > .trade-check-value { grid-column: 1 / 3; grid-row: 2; text-align: start; }`
  - `.trade-check > .trade-check-mark { grid-row: 2; }`
- **Everything else comes from the base rules.** The name stays in grid row 1, the mark stays in grid column 3, the value keeps nowrap and tabular digits, and the mark keeps nowrap, its glyphs and its colours. The three-track template `--hh-checks-columns` is declared once and is not overridden. No `order`, no `-reverse`, no inline style, no colour literal, and no markup, text or calculation change.
- **Hand-worked example.** At 400px the Card row is about 330px wide. The name spans all of it. Row 2 holds "30.00% / 50.00%" (about 120px, nowrap) in tracks 1 to 2 and "Pass" (about 60px) in track 3 at the right edge. 120 + 60 = 180, which is at most 330, so nothing overlaps. A Bengali label wraps inside the full-width line.
- **Test impact.**
  - (a) `tests/trade-checker/ui-checks-list-glyph.test.tsx`, case "has no narrow-width rule or container query that moves the mark". The assertion that the slice from the first `--hh-checks-columns` to `.trade-sim-verdict` contains no `@container|@media` is narrowed. It allows exactly the block above (exact selectors and values) and still forbids any other `@media` or `@container` there. Its other assertions stay: one declaration of `--hh-checks-columns`, the base mark rule has `grid-row: 1` and no `grid-row: 2`, no `grid-column: 1 / -1`, and no `justify-self`.
  - (b) `tests/trade-checker/ui-footer-no-push-css.test.ts`, case "has no max-width 40rem block that touches the footer lines". The exact list of selectors in `(max-width: 40rem)` blocks grows from `.trade-tab, .trade-tabs` to those two plus the four checks selectors above. The no-footer-selector assertion stays.
  - (c) `tests/trade-checker/ui-price-ladder-columns.test.ts` is not changed, because `@media` is used and its `@container` block stays empty.
  - Requirement 74 criteria 9 and 11 become appearance-only for the narrow block.
- **New test.** `tests/trade-checker/ui-checks-narrow-css.test.ts` reads the CSS text and checks the block above. The hand-worked example sits in a comment.

### Run-again button fits its text (Requirement 126)

- **Cause.** The rule `.trade-sim-stage button` in `apps/trade-checker/ui/trade-checker.css` sets `height: 48px` (task 10.42). A Bengali label that wraps to two lines is taller than the box, so the second line spills past the bottom edge.
- **Declarations (exact, same rule, nothing else changes).** Replace `height: 48px` with `min-height: 48px` and add `padding-block: var(--hh-space-unit)`. The rule already has `box-sizing: border-box` and `border: 0`. The shared rule above it already sets `padding` to one space unit above and below, so `padding-block` only makes the symmetry explicit. The button keeps `margin-top: auto`, radius, fill, weight and size.
- **Why this is the least invasive form.** A button centres its content vertically, so with a minimum height a one-line label sits in the middle of the 48px box, and a taller label makes the box grow with equal space above and below. No wrapper, no `line-height` change, no `order`, no inline style and no colour literal.
- **Hand-worked example.** Text 1rem = 16px. With a normal line height of about 19px, one line gives 19 + 2 x 8 padding + 2 x 0 border = 35px, which is below 48px, so the box is 48px as now. Two Bengali lines give about 38 + 16 = 54px, which is above 48px, so the box grows to 54px with 8px above and below the text.
- **Test impact.** `tests/trade-checker/ui-sim-input-panel-css.test.ts`, case "styles Run again 48px tall ...": the assertion `expect(button.get("height")).toBe("48px")` becomes `expect(button.get("min-height")).toBe("48px")` plus `expect(button.has("height")).toBe(false)`. Every other assertion in that case stays.
- **New test.** `tests/trade-checker/ui-sim-rerun-fit-css.test.ts` reads the CSS text with the `cssBlocks` helper. The hand-worked example sits in a comment.
