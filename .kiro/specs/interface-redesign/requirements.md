# Requirements Document

## Introduction

This spec gives both Haunted Hints apps (Physics and Trade checker) a new look, a new layout and a small set of sounds. The two apps share one shell: a header row, a two-column body (a large "stage" on the left, a "card" on the right), a scenery strip along the bottom, and bats flying above the content.

Most of the look already exists in `/skeleton` and in the two apps. This spec extends or replaces those existing pieces in place. It adds new files only for pieces that have no counterpart today: the header shell, the scene strip, the sound module, and any further shared piece that nothing existing can grow into. It builds no parallel copy of an existing item.

The spec covers three screens of the reference design: Physics Practise, Trade checker Check, and Trade checker Simulate streaks. It also fixes two display bugs in the Trade checker (Bug A and Bug B). Each bug is reproduced by a failing test first, and a bug that does not reproduce is marked "already fixed" and left alone.

This spec changes layout, look and sound only. Engine logic, the hint ladder, the fee maths and every existing test stay as they are, with two allowed edits in one test file, both named in Requirement 41. Changed in group 9: group 9 (Requirements 42 to 69) may also change appearance-only tests, each named with its reason in Requirement 69. Every rule of the earlier shared-ui, shared-theme, physics-app, trade-checker-app and trade-simulator specs stays in force unless Requirement 40 names it as overridden. This is a separate spec and amends none of them. Changed in group 13: group 13 (Requirements 147 to 161) adds one pure calculation file and new Simulate figures and a chart to the Trade app, leaves every existing calculation unchanged, and may change appearance, markup and CSS tests as Requirement 160 states.

Changed in group 9: the work runs in the order groups 1 to 4, then 5, 6, 9, 7, 8, and the optional checks 1.5 and 3.5 run after group 9. Within group 9, the shared-shell and scenery work runs first, then every Physics task (including 9.12, 9.30 and 9.31, which do not depend on the bats), then every Trade task. Every decision of group 9 is settled and is listed under "Decisions" in the group 9 introduction note.

Changed in group 12: the sounds become haunted (Requirement 146), and the wrong sound of Requirement 35 changes.

Changed in group 17: group 17 (Requirements 178 to 195) fixes display and wording of the Trade Learn, Check and Simulate tabs and moves the bats behind the panels. Each older line that it changes carries a "Changed in group 17" note.

### Facts found in the existing code

- **Shared theme file.** `skeleton/theme.css` draws, on two pseudo-elements of `.hh-root`, one moon, two cobwebs and one strip of mist (`::before`, fixed, behind the content), and one box that holds three bats (`::after`, fixed, behind the content, drifting across in 60 seconds). The bat drift is the only `@keyframes` in the file, and a `prefers-reduced-motion` block stops it. The file also defines the class `hh-pumpkin` (a small pumpkin before a title), the candle classes `hh-candles`, `hh-candle`, `hh-candle--lit`, `hh-candle--out` (each candle 1.25rem by 2.25rem), and the ghost classes `hh-ghost`, `hh-ghost--1`, `hh-ghost--2`, `hh-ghost--3`. All images are flat-colour SVG data URIs on empty elements. Its fallback palette is background `#1a1423`, text `#f5f0e8`, orange `#ff9a3c`, focus ring `#ffd23f`. The `.hh-root` rule fixes a centred column of at most 48rem. Changed in group 9: the moon leaves the backdrop and moves into the Header row (Requirement 44), and the flat-fill and opacity limits are relaxed for the moon and the Scene_Strip images only (Requirement 47). Changed in group 9: the one box of three bats and its single 60-second drift leave Theme_CSS and are replaced by separately moving bats that live in the Shell (Requirements 15, 47 and 48), so the `.hh-root::after` bat rule and the bat `@keyframes` no longer live in this file.
- **Shared UI.** `skeleton/src/ui` holds `AppRoot` (a `div` with class `hh-root` and the `lang` attribute), the four phase screens (`PredictScreen`, `ObserveScreen`, `ExplainScreen`, `CompletedScreen`), `PractisePanel`, `Button`, `LanguageToggle`, the internal `CandleRow` (with `boundBlownOut`) and the internal `HintGhost` (with `boundGhostLevel`). `PractisePanel` renders the budget text, then the candle row, then the assumptions, the given values, the prompt, the answer form, the feedback region, and the result region. The hint stack already exists: each earlier hint and the current hint each carry a ghost at their own level. The language labels "English" and "বাংলা" and the phase titles Predict, Observe, Explain and Practise already exist as `ui.` keys.
- **Theme variables.** `skeleton/src/ui/ui.css` defines fifteen `--hh-*` variables on `.hh-root` with light default values, plus the focus rule (3px outline, 3px offset) for buttons, inputs, selects and `tabindex="-1"` elements. Each app then redefines the variables with a dark palette in its own stylesheet (`physics.css` and `trade-checker.css`), so the palette is written in three places today. No variable exists for a "correct" colour or a "wrong" colour. `ui.css` holds no animation, and a test requires that.
- **Imports and exports.** `skeleton/package.json` holds exactly three `exports` today (`.`, `./react`, `./ui.css`), and one test in `tests/ui-entry.test.ts` pins that map; no other test pins it. The Redesign adds a fourth entry, `./tones`, as Requirement 3 criterion 8 states. And `skeleton/react` exports exactly eleven runtime names. `theme.css` is not an export. Each app imports it as `skeleton/theme.css` through an alias in its Vite config, after `skeleton/ui.css` and before its own stylesheet. A new shared stylesheet can use the same alias route, because only the app entry file imports CSS. A new shared TypeScript module needs a package export, because the tests resolve `skeleton/...` through package exports and the type-check settings are protected.
- **Tests that pin the shared pieces.** One test pins exactly one `@keyframes` in `theme.css`, and others pin its image rules (flat fills, no gradient, opacity at most 0.4, worked contrast figures for the moon and the bats over `#1a1423`, no text in any image). Tests pin the candle and ghost classes, `boundBlownOut`, `boundGhostLevel`, the three ghost images with opacity rising 0.33, 0.66 and 1, and the ghost class names on each hint in the hint stack. One test pins exactly 30 `ui.` keys and the exact "needs review" key list. Physics tests pin exactly one `@keyframes` (the flicker) and no `transition` in `physics.css`, a circuit `max-width` of 26rem, and label sizes between 16px and 24px. The Trade checker style test rejects a stylesheet that uses `order` or a `-reverse` direction and requires a reduced-motion block in every stylesheet of its UI folder. Changed in group 9: the pins on the number of images and `@keyframes` in `theme.css`, on the flat fills and opacity limit of its images, on the moon figures and on the 26rem circuit width may change as appearance-only tests under Requirements 47, 48, 51 and 69. The bats keep flat fills and the opacity limit. Changed in group 9: text may fall below 4.5 to 1 only while a moving bat passes over it, and the palette and every static contrast rule are unchanged (Requirement 48.7). Changed in group 9: the tests affected by the bat change are named in Requirement 69 criterion 4: in `tests/theme-static.test.tsx` the case "has exactly one @keyframes rule" (the count in Theme_CSS drops to zero because the bat `@keyframes` move to `skeleton/shell.css`) and, only if no reduced-motion block remains in Theme_CSS, the case "has a prefers-reduced-motion block"; in `tests/theme-contrast.test.ts` the suite "bat images contrast" (it looks up the `.hh-root::after` rule, which leaves Theme_CSS) and the case "finds the .hh-root::after rule and its images".
- **Source scans.** The scans of `skeleton/src` forbid the browser globals `window`, `document`, `navigator`, `localStorage`, `sessionStorage`, `fetch` and a few more. A further scan of the `.ts` and `.tsx` files under `skeleton/src/ui` forbids the substrings `bulb`, `light`, `dim`, `sound`, `audio`, `voltage`, `resistance`, `lamp`, `flicker`, `glow`, `color`, `colour`, `volume` and `ohm`, comments included. The Physics scan forbids `Audio(`, `<audio` and `AudioContext`, any storage name, and `window`, `document` and `location` outside one browser file. The Trade UI scan forbids storage and network names. A Trade shell test requires that the app reads and writes no `localStorage` while it renders and the language switches. Physics tests require every `<svg>` in the Physics app to have `role="img"` and an accessible name.
- **Physics visual group.** The Physics app already draws the circuit with a battery plus and minus mark, an ammeter circle, bulb states (dark, flicker, lit with a warm glow, bright), a battery voltage label, and a Circuit_Note that holds the assumption texts. The Physics rules state that the assumption texts are never hidden, that circuit labels stay between 16px and 24px on screen, and that the title carries `hh-pumpkin`. The Physics app lays out the explore steps with a CSS `order` rule, which the Trade checker style test would reject in its own sheets. Changed in group 9: the ideal-battery text stays on screen on Predict, Observe and Practise, and the other assumption texts sit behind one Assumptions_Button (Requirement 56), and the 26rem circuit width is replaced (Requirement 51).
- **Trade checker page.** The Trade checker is one page. The sections run in a stack: position inputs (with sliders for stop and target, in one `fieldset` that learning mode disables), outputs, charges, break-even, warnings, edge, simulator, learning panel, notes, assumptions. The warnings appear as a list of Tombstones, one for each fired warning, and nothing lists the passed checks. There are no tabs, no market toggle and no header. The learning panel reuses the shared `PractisePanel`, so the candles and hints appear there too.
- **Trade simulator today.** The simulator panel takes Trades per run and Check length, has a "Run again" button, and shows median streak, 95th-percentile streak, longest streak, a chance figure, and a streak-loss figure. The number of runs is a fixed constant (2000). The single win-rate box is the typed input of the Edge check on the Check tab, and it appears in the Simulate Stage on the Simulate tab, one box at a time. Changed in group 17: the Simulate tab gets its own box and value, so there is no shared box any more (Requirement 182). There is no histogram, no account-over-time band, no deepest-drop figure, and no win-size or loss-size input.
- **Hidden-answer placeholder.** In learning mode the formatter in `apps/trade-checker/ui/display.ts` returns the label of the key `trade.learn.hidden` in place of a formatted number. `OutputsPanel` then writes the currency symbol in front of the number text for every money row.
- **Empty boxes.** The two empty bordered boxes on the Physics Practise screen are the feedback region and the result region. Both are live regions that existing requirements and tests keep in the document at all times, and `ui.css` gives each a border, padding and background.

### Resolved decisions

These decisions are settled. The requirements below state each one as a firm rule.

1. Physics assumption statements stay always visible on Predict, Observe and Practise. Physics has no Details_Button for them. Changed in group 9: the ideal-battery statement stays on screen on all three steps, and on Practise every other assumption text sits behind one Assumptions_Button, still in the document and reachable in one press (Requirement 56). On Predict and Observe both notes stay visible. For the energy problem, which has no ideal-battery statement, all its assumption texts sit behind the button. This keeps the product rule that the ideal-battery assumption is stated on screen.
2. The Round-trip cost tile shows the cost if sold at the stop, and "% of 1R" is that cost divided by 1R.
3. The Simulate tab needs no engine work. The histogram comes from the existing Streak_List. The account-band chart and the deepest-drop tiles are dropped. Changed in group 13: the Simulate tab gets one new pure calculation file (Requirement 150), the deepest-drop tiles (Requirement 151) and the account chart (Requirement 154). The histogram still comes from the existing Streak_List.
4. The Simulate verdict uses the engine's median and 95th percentile only.
5. The Simulate tab shows win and loss sizes in money. R figures stay on the Check tab, behind the Bug A rule.
6. The Reward row uses the engine's reward multiple after costs.
7. The market toggle maps to the three engine market values: US $ selects `us-stock-etf`, and India ₹ shows a Stock chip and an ETF chip.
8. Tabs stay selectable while a lesson runs.
9. The warning sound plays once when a warning goes from not fired to fired, after a user input event only.
10. The Sound_Module lives in a new folder outside `skeleton/src`, imported as `skeleton/tones` through a fourth package export, and the mute state is held in memory only.
11. Fonts come from `@fontsource` packages, which is the one dependency addition.
12. The existing palette values stay. Only the correct colour, the wrong colour and the heading font are new variables, in Theme_CSS only.
13. New text goes in each app's own Catalogue. No new `ui.` key is added.
14. "Problem X of Y" and the lesson subtitle come from app code and app keys.
15. This is a separate spec. It does not amend the shared-ui or shared-theme specs.
16. Exactly one test file may change, with two edits, both in the Shell task (task 1.3): the entry test adds the new Shell components to the runtime export list, and its exports assertion changes from three mappings to four (the three existing plus `./tones`). Changed in group 9: appearance-only tests named in Requirement 69 may also change.
17. The Sound_Module is reached through a fourth `skeleton/package.json` export, `./tones`, pointing at the index file of the sound folder. The shared exports are therefore four, not three.

## Glossary

- **Redesign**: The whole change described by this spec.
- **Existing_Pieces**: The items that exist before this spec starts and that the Redesign extends or replaces in place: Theme_CSS, the Theme_Tokens, the Bats_Layer, the mist, the `hh-pumpkin` class, the CandleRow, the hint ghost, `PractisePanel`, `AppRoot`, `LanguageToggle`, `Button`, the Tombstones, the simulator panel, the learning panel, and the Trade checker sliders.
- **Theme_CSS**: The existing file `skeleton/theme.css`.
- **Shell**: The new shared layout component set in `/skeleton` that holds the Header, the Body and the Scene_Strip inside the existing `AppRoot` element.
- **Header**: The top row of the Shell: logo and app name, progress strip or tabs, toggles and Mute_Button.
- **Streak_List**: The existing list of longest-losing-streak values, one per simulated run, returned by the simulator engine.
- **Body**: The area under the Header that holds the Stage and the Card.
- **Stage**: The left column of the Body. It holds the large visual.
- **Card**: The right column of the Body. It holds the question or the verdict, and the actions.
- **Details_Button**: A button that opens and closes a block of detail (assumptions, charges, warning limits).
- **Scene_Strip**: The new bottom scenery band, about 290px tall, drawn behind the content.
- **Bats_Layer**: The set of at least three bats that replaces the former single box of three bats in Theme_CSS. Each bat is its own decorative element in the Shell and flies on its own looping path over the whole viewport, above the Content. Changed in group 9: this replaces the single 60-second drift of three bats in one box. Changed in group 9: the bats sit in one fixed container that carries the stacking order, and text may fall below 4.5 to 1 only while a moving bat passes over it (Requirement 48).
- **Scenery**: The Scene_Strip, the moon and the Bats_Layer together. Changed in group 9: the moon is the Header_Moon, because the backdrop moon leaves Theme_CSS (Requirement 44).
- **Content**: Every text, control, number, chart and drawing that carries information or accepts input.
- **Palette**: The existing colour set of the apps, unchanged, plus two new colours: correct `#7ee0b5` and wrong `#ff6b5b`.
- **Theme_Tokens**: The existing `--hh-*` custom properties on `.hh-root`, extended only where no existing variable fits.
- **Tap_Target**: The area that reacts to a pointer press on a control.
- **Reduced_Motion**: The state in which the media feature `prefers-reduced-motion: reduce` matches.
- **Sound_Module**: The new module that makes sounds with the Web Audio API. It lives in a new folder outside `skeleton/src` (for example `skeleton/tones`), reached through the `skeleton/package.json` export `./tones`.
- **Mute_Button**: The button in the Header that turns the Sound_Module on and off. It lives in app code, not in `skeleton/src/ui`.
- **Physics_App**: The app in `apps/physics`.
- **Trade_App**: The app in `apps/trade-checker`.
- **Trade_Logic**: The pure TypeScript modules of the Trade_App. They hold no React, no DOM type, no browser global and no sentence-like string.
- **Trade_UI**: The React screens of the Trade_App in `apps/trade-checker/ui`.
- **Practise_Screen**: The Physics_App screen that shows a problem step, the circuit and the hint ladder.
- **Check_Tab**: The Trade_App view that takes the position inputs and shows the verdict.
- **Learn_Tab**: The Trade_App view for learning mode.
- **Simulate_Tab**: The Trade_App view named "Simulate streaks".
- **Lantern_Helper**: The hint helper: a lantern with a green flame and two small eyes. It replaces the artwork of the existing hint ghost and keeps the ghost class names.
- **Tombstone**: The existing visual form of a shown warning.
- **R_Figure**: Any displayed number or percentage that uses 1R as its divisor.
- **Round_Trip_Cost**: The total cost of buying and selling, from the existing cost package.
- **Hint_Ladder**: The existing escalating hint sequence and shared wrong-tries budget.
- **Existing_Tests**: Every test file that exists before this spec starts. The two allowed edits, both in one test file, are named in Requirement 41. Changed in group 9: appearance-only tests named in Requirement 69 may also change.
- **Protected_Files**: The scan helpers `scan.ts` and `app-scan.ts`, the tests `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts` and `planning-words.test.ts`, every `tsconfig` file, and the Vitest config.
- **Overridden_Rule**: A rule of an earlier spec that Requirement 40 names as changed by this spec.
- **Kept_Rule**: Every rule of an earlier spec that Requirement 40 does not name as overridden.
- **Catalogue**: An i18n file pair (`en.json`, `bn.json`) in `/skeleton/i18n` or in an app.
- **Needs_Review_Entry**: A Bengali Catalogue entry written as `{ text, review: "needs-review" }`.
- **Implementer**: The developer or agent who carries out the work of this spec.
- **Group_9**: The polish work of Requirements 42 to 69, which runs after group 6 and before group 7.
- **Reference_Images**: The three PNG files `design-ref/physics-practise.png`, `design-ref/trade-check.png` and `design-ref/trade-simulate.png`.
- **Header_Moon**: The crescent moon, filled `#57516a` and tilted about 20 degrees to the left, that is decoration only and carries no information, so it has no contrast floor, and that sits in its own cell of the Header row between the app name and the navigation.
- **Footer_Region**: The full-width region of the Trade_App under both columns of the Body, with the sources and date at the start and "Not investment advice" at the end.
- **Assumptions_Button**: The Physics_App button, built on the existing `Button` in Physics app code, that shows and hides every assumption text except the ideal-battery statement. The ideal-battery statement stays on screen at all times.
- **Hint_Box**: The bordered box of the Physics_App Card that holds the Lantern_Helper, the hint heading and the hint text (class `hh-feedback__hint`).
- **Decorative_Glyph**: A mark that carries no information beyond a neighbouring text, such as a CSS `::before` or `::after` shape, an arrow or a check mark.
- **Appearance_Only_Test**: An Existing_Test whose assertion reads a CSS value, an image count, a class list, a test title or a layout order, and no logic, key coverage or accessible name.
- **Streak_Loss_Line**: The line that states that the loss over a bad-luck streak is more than the whole account.
- **Settled_Decision**: A choice that the group 9 introduction note lists under "Decisions" and that the requirements state as a firm rule.
- **Below_Region**: The optional full-width `div` of the Shell between the Body and the footer region. It holds app content given through a slot, and the Shell omits it when no content is given.
- **Group_10**: The visual-match work of Requirements 83 to 121.
- **Mockup_Sources**: The three files `design-ref/physics-practise.html`, `design-ref/trade-check.html` and `design-ref/trade-simulate.html`, and the matching Reference_Images. They are the source for colours, sizes, spacing and artwork.
- **Current_Screenshots**: The images in `design-ref/current`. They show the app as it looks today and are never a target.
- **Mockup_Value**: A colour, size, spacing or shape that a Mockup_Source states for an item. Sizes in px are written in CSS as rem at 16px to the rem.
- **Tile**: One of the boxes that show a label, a large figure and a note, on the Check_Tab and on the Simulate_Tab.

## Requirements

### Requirement 1: Scope of the Redesign

**User Story:** As a maintainer, I want the Redesign limited to layout, look and sound, so that the engine and the maths stay trustworthy.

#### Acceptance Criteria

1. THE Redesign SHALL change layout, look and sound, and the two display fixes of Requirements 33 and 34. Changed in group 13: the Simulate account figures of Requirements 147 to 161 are also in scope, including one new pure calculation.
2. THE Redesign SHALL leave the engine logic, the Hint_Ladder, the budget rules and the fee maths unchanged in behaviour. Changed in group 13: group 13 adds a new calculation file and leaves `simulateStreaks`, the existing Simulate figures, the Hint_Ladder, the budget rules and the fee maths unchanged in behaviour (Requirement 159).
3. THE Redesign SHALL leave every Existing_Test unchanged, except the two edits in one test file that Requirement 41 allows. Changed in group 9: group 9 may also change appearance-only tests, each with a stated reason (Requirement 69).
4. THE Implementer SHALL leave every Protected_File unchanged.
5. THE Redesign SHALL add no feature that the product rules do not list, and SHALL add no buy or sell advice wording. Changed in group 13: the user asked for the deepest-drop tiles, the account chart and the Risk per trade row, which the product rules do not list. The conflict is named in the group 13 introduction note, and the no-advice rule stays.
6. THE Redesign SHALL add no dependency to any `package.json`, except the `@fontsource` font packages of Requirement 4 criterion 4.
7. THE Redesign SHALL keep every number on screen traceable to a formula and its inputs, as the product rules require.

### Requirement 2: Conflict with an existing test

**User Story:** As a maintainer, I want any clash with an existing test reported and not hidden, so that I decide how to settle it.

#### Acceptance Criteria

1. IF an Existing_Test would have to change for the work to pass, THEN THE Implementer SHALL leave that test unchanged, SHALL name the test and the assertion and the reason in the task text, and SHALL stop for the user's answer. Changed in 5.4: the market select became a toggle and chips. Changed in group 9: an appearance-only test named in Requirement 69 may change without a stop; every other test keeps this rule.
2. IF a change to an existing `/skeleton` file is needed, THEN THE task that makes the change SHALL list the file and the reason.
3. WHEN a task is complete, THE full test suite SHALL pass and THE typecheck SHALL report no error, and the task text SHALL say so.

### Requirement 3: Extend in place, add new files only for new pieces

**User Story:** As a maintainer, I want the new look built on what already exists, so that the repository holds one copy of each piece.

#### Acceptance Criteria

1. THE Redesign SHALL extend or replace each Existing_Piece in place, in the file where the piece lives today. Changed in group 9: the one exception is the bats, whose single box in Theme_CSS is replaced by separate bat elements in the Shell and their rules in `skeleton/shell.css` (Requirement 15). No second copy of the old box stays in Theme_CSS.
2. THE Redesign SHALL add no second copy of any Existing_Piece, including a second pumpkin drawing, a second set of bats, a second candle row, a second language toggle, a second button component, a second app root, or a second Tombstone. Changed in group 10 (user approved): the one exception is the Scene_Strip pumpkins, which use their own drawing as `--hh-scene-pumpkin` in `skeleton/shell.css` (Requirement 96 criterion 5). The header pumpkin keeps the `hh-pumpkin` class and no second pumpkin drawing is added anywhere else.
3. THE Redesign SHALL add new files only for the Shell (Header and layout), the Scene_Strip, the Sound_Module, and any other shared piece that no Existing_Piece can grow into. Changed in group 13: group 13 also adds new Trade app files for the account calculation (`apps/trade-checker/src/simulator/accounts.ts`) and for the account chart, because no Existing_Piece can grow into them (Requirements 150 and 154).
4. THE Redesign SHALL add a new Theme_Token only for a value that no existing `--hh-*` variable can carry, and SHALL map each Palette value onto the existing variable of the same role.
5. THE Redesign SHALL write the Palette in the places that define it today and SHALL add no further copy of it.
6. THE `/skeleton` folder SHALL import nothing from an app.
7. THE Engine_Core SHALL stay free of React, DOM types and browser globals.
8. THE Sound_Module SHALL live in a new folder outside `skeleton/src`, named without the substrings that the `skeleton/src/ui` scan bans (for example `skeleton/tones`), and THE `exports` map of `skeleton/package.json` SHALL gain a fourth entry, `./tones`, that points at the index file of that folder, so that the apps import the Sound_Module as `skeleton/tones`. THE Implementer SHALL add the entry in the same task as the Shell change (task 1.3).
9. WHERE the Redesign adds a shared stylesheet, THE apps SHALL import the stylesheet by the alias route that `skeleton/theme.css` uses today.
10. WHERE the Redesign adds a shared React component or hook that an app must import, THE apps SHALL reach it through the existing `skeleton/react` export, THE `exports` map of `skeleton/package.json` SHALL hold four entries (the three existing and `./tones`), and THE runtime export list of `skeleton/react` SHALL grow only by the new Shell components. THE tabs of the Trade_App SHALL stay app-local and SHALL NOT join the list.

### Requirement 4: Theme tokens, palette and fonts

**User Story:** As a learner, I want one consistent dark Halloween look in both apps, so that the apps feel like one product.

#### Acceptance Criteria

1. THE Redesign SHALL keep every existing palette value in `ui.css`, in `theme.css` and in the two app stylesheets unchanged, and SHALL change no palette test.
2. THE Redesign SHALL add, in Theme_CSS only, one new variable for the correct colour `#7ee0b5` and one for the wrong colour `#ff6b5b`, because no existing variable carries either role, and SHALL change no palette value in `ui.css`.
3. THE Theme_Tokens SHALL name Space Grotesk as the heading font and Inter as the body font, each followed by a fallback stack that includes a font with Bengali glyphs and a generic family, and SHALL add a new variable only for the heading font in Theme_CSS, because the existing font variable holds one family.
4. THE Redesign SHALL take Space Grotesk and Inter from `@fontsource` packages, which overrides Requirement 1 criterion 6 for fonts only. THE Redesign SHALL import the font CSS from each app's entry file and never from Theme_CSS, SHALL load no font from a network host, and SHALL keep the system fallback for Bengali. IF an app source scan blocks the import, THEN THE Implementer SHALL stop and report, following Requirement 2 criterion 1.
5. THE Redesign SHALL use plain CSS with no UI framework and no CSS-in-JS.
6. THE Redesign SHALL give every new CSS class a name that starts with `hh-`.
7. THE Redesign SHALL contain no inline `style` attribute and no inline colour in any markup or script.
8. THE Redesign SHALL draw all artwork as original flat-colour SVG data images on empty elements, with no `<svg>` element in new shared React files, no gradient, no third-party image, font file, logo or trademarked character, as the shared-theme rules require. Changed in group 9: the moon and the Scene_Strip images may use soft glows and fuller colour, because they never sit behind text (Requirement 47).
9. THE Redesign SHALL write font sizes and spacing in `rem`, `em` or a Theme_Token so that browser text zoom works.
10. THE Redesign SHALL add no palette value other than the correct colour and the wrong colour.

### Requirement 5: Contrast

**User Story:** As a learner with weak eyesight, I want text and controls that stand out against the dark background, so that I can read every number.

#### Acceptance Criteria

1. THE Redesign SHALL keep a contrast ratio of at least 4.5 to 1 for the text colour against the background and against the panel colour.
2. THE Redesign SHALL keep a contrast ratio of at least 4.5 to 1 for the muted text colour against the background and against the panel colour.
3. THE Redesign SHALL keep a contrast ratio of at least 4.5 to 1 for the pumpkin orange used as text against the background and against the panel colour.
4. THE Redesign SHALL keep a contrast ratio of at least 4.5 to 1 between the text of a filled orange button and the orange fill.
5. THE Redesign SHALL keep a contrast ratio of at least 4.5 to 1 for the correct colour and for the wrong colour used as text against the panel colour.
6. THE Redesign SHALL keep a contrast ratio of at least 3 to 1 for borders, focus rings and graphic parts that carry information, against the colour behind them. Changed in group 10: borders and graphic parts that carry information keep 3 to 1, and the control border (inputs, selects, buttons, toggles) uses `#706390`, which gives 3.5 to 1 on the field, 3.2 to 1 on the panel, 3.4 to 1 on `#17112a` and 3.7 to 1 on the stage panel. Panel borders (`#2f2547`) and stage borders (`#2a2140`) keep the mockup values, are decoration and not information, and are not held to 3 to 1, because every state they sit beside is also shown by text, shape or position.
7. THE Redesign SHALL show every state that colour marks (correct, wrong, lit, dark, open, closed, active tab, active language) with a text, a shape or an icon change as well as a colour change.
8. THE Redesign SHALL add a new contrast test file for the correct colour and the wrong colour, which computes each ratio of criterion 5 from the six-digit hexadecimal values with the WCAG 2.x formula and includes one hand-worked example in a comment.
9. THE existing contrast tests for the existing palette SHALL stay unchanged and SHALL keep covering criteria 1 to 4.
10. WHILE a moving bat passes over text, THE Redesign SHALL accept a contrast ratio for that text below the ratios of criteria 1 to 5, and THE Redesign SHALL change no palette value and no static contrast rule. Changed in group 9: this is the only exception to criteria 1 to 5, and its reason is the finding in Requirement 48 criterion 7. Changed in group 17: the bats now sit behind the text (Requirement 180), where the worked figure of text over a bat holds (9.56 to 1), so the exception is no longer needed. It stays written, and no palette value changes.

### Requirement 6: Tap size

**User Story:** As a learner on a phone, I want buttons and boxes large enough to press, so that I do not miss.

#### Acceptance Criteria

1. THE Redesign SHALL give every button, toggle, tab, slider thumb area, select, checkbox, radio input and number box a Tap_Target at least 44px wide and 44px tall.
2. WHERE a control looks smaller than 44px, THE Redesign SHALL extend the Tap_Target to 44px by padding or by a larger hit area.
3. THE Redesign SHALL keep at least 8px between two adjacent Tap_Targets.
4. THE test suite SHALL read the CSS text and check that each control class carries a minimum size of 44px, expressed in a unit that follows text zoom or in `px`.

### Requirement 7: Reduced motion

**User Story:** As a learner who is sensitive to motion, I want all movement to stop when I ask for it, so that the page is calm.

#### Acceptance Criteria

1. WHILE Reduced_Motion is on, THE Bats_Layer SHALL show no animation and SHALL sit behind the Content. Changed in group 9: the rule that stops the bats lives in `skeleton/shell.css` with the bat elements, and no longer in the reduced-motion block of Theme_CSS (Requirement 15).
2. WHILE Reduced_Motion is on, THE drifting fog SHALL show no animation.
3. WHILE Reduced_Motion is on, THE flicker of the Physics_App bulbs and of the Lantern_Helper flame SHALL show no animation and SHALL show a steady settled look.
4. WHILE Reduced_Motion is on, THE Redesign SHALL show no other animation, no transition that moves an element, and no auto-playing movement.
5. THE Redesign SHALL write every new animation inside a rule that Reduced_Motion switches off, or SHALL list an off rule for it inside a `prefers-reduced-motion` block.
6. THE flicker of any element SHALL flash no more than 3 times per second and SHALL end on its own within 3 seconds.
7. WHERE the Redesign adds a `@keyframes` rule, THE rule SHALL live in a new stylesheet and not in Theme_CSS, `ui.css` or `physics.css`, because existing tests pin the number of `@keyframes` in Theme_CSS and in `physics.css` and forbid animation in `ui.css`. Changed in group 9: the bats are separately moving bats, and each bat's `@keyframes` rule lives in `skeleton/shell.css`, so this criterion holds for the bats too. Theme_CSS holds no `@keyframes` rule after the bats leave it (Requirement 47).
8. THE test suite SHALL read the CSS text of each new stylesheet and check that every `@keyframes` name is switched off inside a `prefers-reduced-motion` block.

### Requirement 8: Shared shell

**User Story:** As an app author, I want one shell with fixed regions, so that both apps use the same frame.

#### Acceptance Criteria

1. THE Shell SHALL render, in order, the Header, the Body and the Scene_Strip as separate regions inside the existing `AppRoot` element, and the Bats_Layer SHALL stay the existing layer of Theme_CSS. Changed in group 9: the Bats_Layer is a set of bat elements that the Shell renders, drawn above the Header, the Body and the Scene_Strip (Requirement 15). Changed in group 9: the Shell may also render one optional Below_Region, a `div` between the Body and the footer region, which the Shell omits when the app gives no content for it (Requirement 71).
2. THE Shell SHALL accept the content of each region from the app through slots, with no app-specific text in the Shell.
3. THE Shell SHALL keep the `lang` attribute that `AppRoot` already sets from the lesson language, and SHALL render no second root element.
4. THE Shell SHALL keep the heading order sound: one `h1` for the app name, which keeps the existing `hh-pumpkin` class, then `h2` for each screen section.
5. THE Shell SHALL keep every control reachable by keyboard in reading order and SHALL show a focus ring of at least 3px for each control, using the existing focus rule.
6. THE Shell SHALL reuse the existing `LanguageToggle` for the language switch and SHALL keep its group, its two buttons and their `lang` attributes.
7. WHEN the window is 360px wide, THE Shell SHALL show every region without sideways scrolling.

### Requirement 9: Header

**User Story:** As a learner, I want a clear top row with the app name, my progress and my switches, so that I know where I am.

#### Acceptance Criteria

1. THE Header SHALL hold, in one row that wraps on small screens, the logo and app name, the progress strip or the tabs, and the toggles and the Mute_Button.
2. THE Header SHALL draw no moon, because the backdrop moon of Theme_CSS stays as the only moon. Changed in group 9: the Header draws the one moon, in its own cell, and the backdrop moon leaves Theme_CSS (Requirement 44).
3. THE Header SHALL take the Mute_Button from the app through a slot, because the Mute_Button lives in app code.
4. THE Header SHALL show the existing language toggle with its existing labels "English" and "বাংলা".
5. THE Header SHALL use the existing `hh-pumpkin` class for the logo and SHALL add no second pumpkin drawing.
6. THE Header SHALL place the Mute_Button in the toggles group, at the end of the row.
7. WHEN the Header wraps, THE Header SHALL keep the app name and the Mute_Button visible.

### Requirement 10: Two-column body

**User Story:** As a learner, I want the big visual on the left and the question or verdict on the right, so that I look at one and act on the other.

#### Acceptance Criteria

1. THE Body SHALL show the Stage in the left column and the Card in the right column when the window is wide enough for two columns.
2. WHEN the window is too narrow for two columns, THE Body SHALL wrap the Card below the Stage.
3. THE Body SHALL keep the Stage before the Card in document order, and SHALL reach the two-column look without a CSS `order` rule or a `-reverse` direction, so that the Trade_UI stylesheet test passes.
4. THE Stage and THE Card SHALL each be a labelled region.
5. WHEN the window is 360px wide, THE Body SHALL fit both regions without sideways scrolling.
6. THE Body SHALL be wider than the existing 48rem content column of Theme_CSS, as Requirement 40 lists.

### Requirement 11: Collapsed details

**User Story:** As a learner, I want long details tucked away until I ask, so that the screen stays simple.

#### Acceptance Criteria

1. THE Trade_App SHALL place the assumptions, every charge, and the warning limits behind a Details_Button each, and THE Physics_App SHALL have no Details_Button for its assumptions. Changed in group 9: the Physics_App keeps the ideal-battery statement on screen and shows one Assumptions_Button for every other assumption text (Requirement 56). That button is the Assumptions_Button, and it is not a Details_Button.
2. WHEN a screen first loads, THE Details_Button blocks SHALL be closed.
3. WHEN the learner activates a Details_Button, THE Redesign SHALL open or close the matching block and SHALL set `aria-expanded` to match.
4. THE Details_Button SHALL be a native `button` that names the block it controls through `aria-controls`.
5. WHILE a block is closed, THE Redesign SHALL keep the text of the block out of the visible page but SHALL keep each rule and assumption available in the document after the learner opens it.
6. THE Details_Button label SHALL show the count of items it holds where the reference design shows one, with the count taken from the data and not typed.
7. THE Redesign SHALL build each Details_Button on the existing `Button` component, and SHALL keep the existing charges table, warning-limit settings and assumptions list as the content of the blocks.

### Requirement 12: One value, one shared state

**User Story:** As a learner, I want a number box and a slider for the same value to agree, so that I am never unsure which control counts.

#### Acceptance Criteria

1. THE Redesign SHALL keep the existing number boxes and sliders for the stop and the target, and SHALL keep each pair in step as one value.
2. THE Redesign SHALL add no second control for a value that already has a number box, other than a slider that moves the same value.
3. WHERE a slider is used, THE slider SHALL show its current value as text beside it.
4. WHEN the learner changes a value, THE Redesign SHALL show the new value in the same render.
5. THE Redesign SHALL keep the existing parsing and validation of typed values unchanged.

### Requirement 13: Scene strip

**User Story:** As a learner, I want a Halloween scene along the bottom, so that the apps feel themed.

#### Acceptance Criteria

1. THE Scene_Strip SHALL be about 290px tall and span the full width of the window.
2. THE Scene_Strip SHALL draw dead trees, tilted gravestones, an iron fence, glowing pumpkins and drifting fog.
3. WHERE the app is the Physics_App, THE Scene_Strip SHALL also draw a haunted house with lit windows.
4. THE Scene_Strip SHALL draw its parts as original flat-colour SVG data images on empty elements, and SHALL draw each pumpkin with the existing `hh-pumpkin` class at a larger size and not with a second pumpkin drawing. Changed in group 9: the flat-colour limit is relaxed for the Scene_Strip images (Requirement 47), and the Scene_Strip is richer and pinned to the bottom edge (Requirement 46).
5. THE Scene_Strip SHALL keep the existing mist as its static fog base, and THE drifting fog SHALL be an added moving layer. Changed in group 10: the existing wave mist (the third image of the backdrop rule in `theme.css`) is removed, and the two ground-mist layers of Requirement 92 replace it.
6. THE Scene_Strip SHALL be hidden from assistive technology, SHALL hold no text and SHALL ignore pointer events.
7. WHEN the window is resized, THE Scene_Strip SHALL stay along the bottom edge.

### Requirement 14: Scenery never covers content

**User Story:** As a learner, I want the decorations to stay behind what I read and press, so that nothing important is hidden.

#### Acceptance Criteria

1. THE Scene_Strip SHALL sit behind the Content in stacking order.
2. THE backdrop moon SHALL stay behind the Content and SHALL change no existing moon contrast figure. Changed in group 9: the moon moves into the Header row as its own cell and the backdrop moon contrast figures leave Theme_CSS (Requirement 44).
3. THE Scenery SHALL ignore pointer events so that every control stays pressable.
4. WHEN the page is taller than the window, THE Redesign SHALL reserve space or layer the Scene_Strip so that the last Content is not covered by the scenery at any scroll position.
5. THE Redesign SHALL keep every text drawn over a scenery part at the contrast of Requirement 5, using the same blend method that the existing contrast tests of Theme_CSS use. Changed in group 9: the exception of Requirement 5 criterion 10 applies while a moving bat passes over text; the Scene_Strip and the Header_Moon never sit behind text.
6. THE test suite SHALL check in the CSS text that each scenery class sets `pointer-events: none` and a lower stacking order than the Body.
7. THE hand check SHALL confirm, at 360px, 768px and a laptop width, in English and in Bengali, that no scenery covers any text or control.

### Requirement 15: Bats

**User Story:** As a learner, I want bats to fly across the screen, so that the scene feels alive.

#### Acceptance Criteria

1. THE Bats_Layer SHALL hold at least three bats, each its own decorative element in the Shell, SHALL draw every bat above the Content, and SHALL give each bat its own looping path that covers the width and the height of the viewport and its own duration between 15 and 30 seconds, with no two bats sharing a duration, as Requirement 40 lists. Changed in group 9: this replaces the three bats in one box with the single 60-second drift of Theme_CSS. The layering is settled in Requirement 48. Changed in group 17: the bats no longer draw above the Content. They draw behind every panel, the Header and the Content (Requirement 180).
2. THE Bats_Layer SHALL ignore pointer events.
3. THE Bats_Layer SHALL be hidden from assistive technology and SHALL hold no text.
4. WHILE Reduced_Motion is on, THE Bats_Layer SHALL follow Requirement 7 criterion 1.
5. THE bats SHALL keep flat fills and a fill opacity of at most 0.4, so that the text under them stays at the contrast of Requirement 5. Changed in group 9: the existing worked bat figures stay (bat `#8a63c7` at 0.4 over `#1a1423`), text under a bat may fall below the Requirement 5 ratios only while a moving bat passes over it (Requirement 5 criterion 10 and Requirement 48 criterion 7), no new bat contrast test is added, and the bat opacity is never lowered to fix text contrast. The palette is unchanged.

### Requirement 16: Physics header and progress strip

**User Story:** As a physics learner, I want to see my lesson and progress at the top, so that I know what comes next.

#### Acceptance Criteria

1. THE Physics_App Header SHALL show the app name "Haunted Hints" and a subtitle that names the topic, lesson number and lesson title, built from new `physics.*` keys in the Physics Catalogue.
2. THE Physics_App Header SHALL show a progress strip with the four steps Predict, Observe, Explain and Practise in that order, using the existing `ui.phase.*.title` texts.
3. WHILE a step is finished, THE progress strip SHALL mark the step with a check mark and the step name.
4. WHILE a step is the current step, THE progress strip SHALL mark the step with a shape or weight change as well as colour.
5. THE Physics_App Header SHALL show the existing language toggle.
6. THE progress strip SHALL read its state from the existing engine phase and SHALL change no engine behaviour.

### Requirement 17: Physics stage

**User Story:** As a physics learner, I want a big circuit with real-looking bulbs, so that I can see what my answer does.

#### Acceptance Criteria

1. THE Physics_App Stage SHALL show a caption that says the room stays dark until the step is right.
2. THE Physics_App Stage SHALL show the existing circuit with the battery and each bulb labelled with its Given_Value from the problem config, including the existing battery voltage label.
3. THE Physics_App Stage SHALL keep the existing bulb drawing (a plain bulb with a filament, a warm glow when lit, a dimmed look when dark) and its existing class names, and SHALL add a glass globe and a screw base only through the existing bulb classes.
4. THE Physics_App Stage SHALL show a small spider that hangs over the circuit and is hidden from assistive technology.
5. THE Physics_App Stage SHALL show a status line that names the bulb state: dark, flickering or lit, with the wrong-answer cause when the bulbs flicker.
6. THE Physics_App SHALL keep the existing lights-out mapping from answer state to bulb state.
7. THE Physics_App SHALL keep the existing circuit accessible name and the rule that no pending step shows its answer.
8. THE Physics_App SHALL keep every circuit label at least 16px and at most 24px tall on screen at widths from 360px to 1400px, as the existing label rules require.
9. IF the larger Stage would need a change to the existing circuit `max-width` of 26rem, THEN THE Implementer SHALL follow Requirement 2 criterion 1. Changed in group 9: the 26rem circuit width is replaced by a larger circuit that fills the Stage, and the Physics label fit and Physics theme CSS tests may change as appearance-only tests, and still prove 16px to 24px circuit labels at every width from 360px to 1400px (Requirements 51 and 69).

### Requirement 18: Physics card

**User Story:** As a physics learner, I want the question, my tries and my answer controls in one card, so that I can work through a step.

#### Acceptance Criteria

1. THE Physics_App Card SHALL show the problem position and step position in the form "Problem X of Y · Step A of B", with X derived in app code from the position of `state.problemId` in `lesson.problems`, and Y taken from the length of `lesson.problems`.
2. THE Physics_App Card SHALL show the try budget as the existing candles and as the existing text, with each candle larger than the earlier candle, and the text stating the number of tries left.
3. THE Physics_App Card SHALL show the question, an "Your answer" box, a "Unit" dropdown and a "Check answer" button, all from the existing `PractisePanel`.
4. THE Physics_App Card SHALL build the unit dropdown only from the unit strings in the problem config, as the existing panel does.
5. WHEN a wrong answer is submitted, THE Physics_App Card SHALL show a box that names the misconception and gives the reason, using the existing misconception messages.
6. WHEN a hint is shown, THE Physics_App Card SHALL show a hint box headed with the helper name and the text "Hint N of 3", with N taken from the engine hint level, and SHALL keep the existing stack that shows each earlier hint above the current one. Changed in group 9: the earlier hints sit outside the Hint_Box, below it, and the stack keeps its DOM order (Requirement 55).
7. THE Physics_App Card SHALL show, under the hint, a line that says the answer appears after the last candle goes out and that hints get clearer each try.
8. THE Physics_App Card SHALL keep the DOM order of the existing `PractisePanel`, and any other visual order SHALL come from CSS in the Physics stylesheet alone.
9. THE Physics_App Card SHALL pass the typed answer to the engine unchanged, as the existing UI rule requires.

### Requirement 19: Lantern helper

**User Story:** As a physics learner, I want a friendly lantern to give me hints, so that the helper is distinct from any other mascot.

#### Acceptance Criteria

1. THE Lantern_Helper SHALL be drawn as a lantern with a green flame and two small eyes, as an original flat-colour SVG data image on an empty element.
2. THE Lantern_Helper SHALL replace the artwork of the existing hint ghost in Theme_CSS, in every place where the ghost renders today (the current hint and each earlier hint), so that the Physics_App and the Trade_App learning mode both show it.
3. THE Redesign SHALL keep the class names `hh-ghost` and `hh-ghost--1` to `hh-ghost--3`, the file name of the helper and `boundGhostLevel`, SHALL change the artwork only, and SHALL leave no second helper in the shared UI.
4. THE Lantern_Helper SHALL be hidden from assistive technology and SHALL hold no text.
5. THE Lantern_Helper SHALL show the hint level by a shape or brightness change that does not use colour alone, at three levels.
6. WHILE Reduced_Motion is on, THE Lantern_Helper flame SHALL show no animation.
7. THE replacement SHALL change no ghost test, because the class names, the file name, `boundGhostLevel` and the three-level image rules stay as they are.

### Requirement 20: Physics clean-up

**User Story:** As a physics learner, I want no empty boxes on the screen, so that every box means something.

#### Acceptance Criteria

1. WHILE the feedback region of the `PractisePanel` is empty, THE Redesign SHALL draw no border, no background and no padding for it.
2. WHILE the result region of the `PractisePanel` is empty, THE Redesign SHALL draw no border, no background and no padding for it.
3. THE Redesign SHALL keep both regions in the document at all times, so that the live regions that announce results stay present.
4. WHEN a region receives content, THE Redesign SHALL show its box in the same render.
5. THE test suite SHALL check that no visible `hh-*` box in the Card has empty text content, except the live regions and decoration elements that are hidden from assistive technology.

### Requirement 21: Physics assumptions display

**User Story:** As a physics learner, I want the assumptions available on screen, so that I know the ideal battery is assumed.

#### Acceptance Criteria

1. THE Physics_App SHALL show the assumption texts of the current problem without a Details_Button. Changed in group 9: the ideal-battery statement is shown on screen at all times, and every other assumption text of the current problem is shown behind one Assumptions_Button (Requirement 56). For the energy problem, which has no ideal-battery statement, all its assumption texts sit behind the button.
2. THE Physics_App SHALL keep the ideal-battery statement on screen as the product rules require, and SHALL keep the existing rule that the assumption texts are never hidden by `display: none`, `visibility: hidden`, `opacity: 0` or generated content. Changed in group 9: the ideal-battery statement is never hidden. Each other assumption text stays in the document, and one press of the Assumptions_Button shows it (Requirement 56).
3. WHEN the "Assumptions" block is open, THE Physics_App SHALL show each assumption text with the contrast of Requirement 5.
4. THE Physics_App SHALL show the assumption texts on the Predict, Observe and Practise steps, always visible. Changed in group 9: on those steps the ideal-battery statement stays always visible, and on Practise every other assumption text is reachable with one press of the Assumptions_Button instead of always visible. On Predict and Observe both notes stay always visible (Requirement 56).

### Requirement 22: Trade views and toggles

**User Story:** As a trade checker user, I want three views and two toggles in the header, so that I can move between the tools and switch currency and language.

#### Acceptance Criteria

1. THE Trade_App Header SHALL show three tabs: "Check", "Learn" and "Simulate streaks".
2. THE tabs SHALL use native buttons in a labelled tablist, each a tab button, with `aria-selected` on the active tab, and SHALL mark the active tab by a shape or weight change as well as colour. Changed in 5.4: valid ARIA for buttons that switch views.
3. WHEN the learner activates a tab, THE Trade_App SHALL show that tab's content and SHALL keep every input value.
4. THE Trade_App SHALL reuse the existing panels (position inputs, outputs, charges, break-even, warnings, edge, simulator, learning panel, notes, assumptions) as the content of the tabs, and SHALL build no second copy of any of them.
5. THE Trade_App Header SHALL show a market toggle "India ₹ / US $" and the existing language toggle.
6. WHEN the learner selects "US $", THE Trade_App SHALL select the market `us-stock-etf`. WHEN the learner selects "India ₹", THE Trade_App SHALL show two chips, "Stock" and "ETF", that select `india-stock-delivery` and `india-etf-delivery`.
7. WHILE a lesson runs, THE Trade_App SHALL keep every tab selectable, SHALL keep the panels outside the lesson disabled, and SHALL keep their numbers hidden, exactly as today.
8. THE Trade_App SHALL keep the learning-mode behaviour unchanged: the hint ladder, the hiding of unresolved answers, and the disabled state of every position input, slider and simulator control while a learning problem is running.
9. IF the tab layout would remove a panel from the document in a state where an Existing_Test looks for that panel, THEN THE Implementer SHALL follow Requirement 2 criterion 1.

### Requirement 23: Check tab inputs

**User Story:** As a trade checker user, I want my position inputs in one place on the left, so that I can try numbers and see the result.

#### Acceptance Criteria

1. THE Check_Tab Stage SHALL show the instrument chips of Requirement 22 criterion 6 where the India market is chosen, and SHALL show "Delivery (CNC)" and "Zerodha" as plain footer text and not as chips. Changed in group 11: both also show as pills in the chip row (Requirement 135).
2. THE Check_Tab Stage SHALL show the existing inputs Account size, Buy price, Stop-loss, Target and Risk per trade, each with the control that exists for it today, per Requirement 12.
3. THE Check_Tab Stage SHALL show under Stop-loss a hint with the percentage below the buy price, and under Target a hint with the reward in R above the buy price, each computed by the Trade_Logic.
4. THE Check_Tab Stage SHALL show the buttons "Warning limits (N)" and "Assumptions (M)", with N and M taken from the data, both closed on load.
5. WHEN the learner opens "Warning limits", THE Check_Tab Stage SHALL show the five existing warning thresholds as editable settings with their defaults.
6. WHEN the learner opens "Assumptions", THE Check_Tab Stage SHALL show the existing assumptions list with each rate status.
7. THE Check_Tab SHALL keep the existing input validation and the Rule_Error messages unchanged.

### Requirement 24: Check tab verdict card

**User Story:** As a trade checker user, I want the verdict first, so that I see the main problem before the details.

#### Acceptance Criteria

1. THE Check_Tab Card SHALL show first a verdict line with the count of fired warnings and the count of passed checks.
2. WHEN at least one warning fired, THE Check_Tab Card SHALL show the main warning as a Tombstone with the number that triggered it, the limit, and the existing explanation text.
3. WHEN more than one warning fired, THE Check_Tab Card SHALL show one Tombstone per fired warning, with the main warning first. THE main warning SHALL be the first fired warning in `WARNING_IDS` order.
4. WHILE a warning has not fired, THE Check_Tab Card SHALL show no Tombstone for the warning.
5. THE Check_Tab Card SHALL show no buy, sell or take-the-trade wording.
6. THE Tombstone SHALL state the warning with text and shape, not colour alone.
7. THE Redesign SHALL extend the existing Tombstone list in place and SHALL build no second Tombstone.

### Requirement 25: Check tab tiles

**User Story:** As a trade checker user, I want four key numbers in tiles, so that I can read size, risk, cost and break-even at a glance.

#### Acceptance Criteria

1. THE Check_Tab Card SHALL show four tiles: Shares to buy with the position value, Risk (1R) with the note "before costs", Round-trip cost with its share of 1R, and Break-even price with its distance over the buy price.
2. THE Check_Tab Card SHALL take each tile number from the Trade_Logic output and SHALL hard-code no number.
3. THE Round-trip cost tile SHALL show the cost if the position is sold at the stop and SHALL carry a label that says so, and the "% of 1R" figure SHALL equal that cost divided by 1R.
4. THE Check_Tab Card SHALL show money values with the currency symbol of the profile, rounded only for display, and with Western digits in both languages.
5. THE Check_Tab Card SHALL keep the existing rounding rules for each output unchanged.

### Requirement 26: Check tab ladder and checks

**User Story:** As a trade checker user, I want the price levels and the five checks in order, so that I can compare each value to its limit.

#### Acceptance Criteria

1. THE Check_Tab Card SHALL show a price-level ladder with the target, the break-even price, the buy price and the stop in price order, each with its profit or loss after costs.
2. THE Check_Tab Card SHALL show a Checks list with one row for each of the five existing warnings, each row showing a name, the value and the limit in the form "value / limit", and a pass or fail mark with text.
3. THE Check_Tab Card SHALL name the rows Position size, Loss at stop, Reward after costs, Costs vs 1R and Costs vs target profit.
4. THE Check_Tab Card SHALL take the "Reward after costs" row value from the engine's reward multiple after costs, and SHALL show the user's own threshold for that warning as the limit.
5. THE Check_Tab Card SHALL show a "Show every charge" button, closed on load, that opens the existing charges tables from the existing cost result. Changed in group 17: the button is already replaced by the charge summary (group 11 follow-up), and the two tables are replaced by the Charge_Card (Requirement 194).
6. THE Check_Tab Card SHALL show each charge exactly as the existing cost result gives it, with no change to the fee maths.

### Requirement 27: Check tab footer

**User Story:** As a trade checker user, I want the source of the rates and a reminder that this is not advice, so that I read the numbers correctly.

#### Acceptance Criteria

1. THE Check_Tab SHALL show a footer line that names the charge sources of the selected profile and the date the rates were checked, with the date taken from the rate data.
2. THE Check_Tab SHALL show the text "Not investment advice" in the footer.
3. THE Trade_App SHALL keep the existing statements of scope, the 1R definition and the assumptions on screen, either in the footer or behind a Details_Button. Changed in group 9: the statements sit in the Footer_Region under both columns (Requirements 57 and 59).

### Requirement 28: Simulate tab inputs

**User Story:** As a trade checker user, I want to set the simulator inputs, so that I can see how long a losing streak can get.

#### Acceptance Criteria

1. THE Simulate_Tab SHALL show a note that the win and loss sizes come from the Check_Tab, costs included.
2. THE Simulate_Tab SHALL show the existing inputs Trades per run and Check length, the win rate of the Edge check (Changed in group 17: the Simulate_Tab has its own win-rate box and value, Requirement 182), and the existing "Run again" button, and SHALL show the number of runs, 2000, as plain text with no input. Changed in group 13: the Simulate_Tab also shows the read-only "Risk per trade" row under Loss size (Requirement 152). The runs note stays plain text with no input.
3. THE Simulate_Tab SHALL show the Win size and the Loss size in money, as the engine uses them, and SHALL show no R conversion, because R figures stay on the Check_Tab behind the rule of Requirement 33. Changed in group 13: the Risk per trade row is a percent of the account and not an R figure, so this rule stays.
4. WHEN the learner activates "Run again", THE Simulate_Tab SHALL draw a new set of runs with a new seed.
5. THE Simulate_Tab SHALL keep the existing input validation, the seed rule and the compute-once rule of the simulator unchanged. Changed in group 13: the compute-once rule stays for `simulateStreaks`, which gets no extra call. The new Account_Simulator runs once for each change of its own arguments, which include the account, the win size and the loss size (Requirement 159).
6. WHILE a learning problem is running, THE Simulate_Tab SHALL keep its controls disabled, as the existing panel does.

### Requirement 29: Simulate tab verdict and tiles

**User Story:** As a trade checker user, I want a plain verdict and four tiles, so that I can judge whether I could stand a losing streak.

#### Acceptance Criteria

1. THE Simulate_Tab Card SHALL show a verdict line with the expected losing streak and the number of trades in each run.
2. THE Simulate_Tab Card SHALL show one Tombstone for each loss in the expected streak, built on the existing Tombstone, and SHALL draw at most 20 Tombstones. WHEN the expected streak is above 20, THE Card SHALL show how many more as text, and the verdict SHALL always state the full number. A streak of 0 SHALL show no Tombstone. WHILE the streak number is hidden in learning mode, THE Card SHALL draw no Tombstone and no "more" text. The Tombstones SHALL be hidden from screen readers, because the verdict states the number.
3. THE Simulate_Tab Card SHALL show the line "At least 1 run in 20 had a losing streak of N or more.", with N taken from the engine's 95th-percentile streak. The wording is exact because `high` is the smallest streak that at least 95% of runs do not exceed (nearest rank), so at least 5% of runs reach it.
4. THE Simulate_Tab Card SHALL show four tiles: Typical streak (the engine's median), Bad-luck streak (the engine's 95th percentile), Loss over a bad-luck streak (the existing `streakLoss`) and the same loss as a percent of the account (the existing `streakLossPercent`), each with its explanatory line. Changed in group 13: the third and fourth tiles are replaced by "Typical deepest drop" and "Bad-luck drop" (Requirement 151). The first two tiles stay.
5. THE Simulate_Tab Card SHALL take every verdict figure and tile figure from the engine and SHALL hard-code no figure. Changed in group 13: the two drop tile figures come from the new Account_Simulator, which is part of the engine in `apps/trade-checker/src`.
6. THE Simulate_Tab Card SHALL use the engine's median and 95th percentile only, and SHALL NOT show a "half the runs hit 8 or more" line.
7. THE Simulate_Tab SHALL need no engine change, and SHALL show no deepest-drop tile. Changed in group 13: the Simulate_Tab adds one new engine file (Requirement 150) and shows two deepest-drop tiles (Requirement 151). No existing engine file changes.

### Requirement 30: Simulate tab chart

**User Story:** As a trade checker user, I want a histogram, so that I can see the spread of results.

#### Acceptance Criteria

1. THE Simulate_Tab Card SHALL show a histogram titled "Longest losing streak per run".
2. THE Simulate_Tab Card SHALL build the histogram from the existing Streak_List and SHALL show no account-over-time chart. Changed in group 13: the histogram still comes from the Streak_List, and the Card also shows the account chart "Account over {trades} trades" (Requirement 154).
3. THE histogram SHALL be original inline SVG with `role="img"`, an accessible name and a text summary of the same data.
4. THE histogram SHALL show each value by position and label and not by colour alone.
5. THE histogram SHALL take its data from the Streak_List and SHALL hard-code no data point.
6. WHILE Reduced_Motion is on, THE histogram SHALL draw with no animation.

### Requirement 31: Simulate tab footer

**User Story:** As a trade checker user, I want the assumption stated, so that I do not read the result as a forecast.

#### Acceptance Criteria

1. THE Simulate_Tab SHALL show the statement that every trade is assumed independent and the win rate never changes, and that real losses can cluster so real streaks can be longer. Changed in group 9: the statements sit in the Footer_Region (Requirements 57 and 59). Changed in group 13: one more statement, "In this simulation, an account that reaches zero stops there.", sits on the Card and not in the Footer_Region (Requirement 153).
2. THE Simulate_Tab SHALL show the text "Not investment advice".
3. THE Simulate_Tab SHALL contain no forecast claim and no advice wording.

### Requirement 32: Text, Bengali and key rules

**User Story:** As a Bengali-speaking learner, I want every new text in my language with the right tone, so that nothing is English only.

#### Acceptance Criteria

1. THE Redesign SHALL route every user-facing text through the existing Catalogues, with no hard-coded text in JSX.
2. THE Redesign SHALL reuse an existing key wherever one carries the same text, including the language labels and the phase titles.
3. THE Redesign SHALL write each new English entry as a plain string.
4. THE Redesign SHALL write each new Bengali entry as a Needs_Review_Entry.
5. THE Redesign SHALL give the English and Bengali version of each key the same set of `{name}` placeholders.
6. THE Trade_App Bengali text SHALL address the reader as আপনি.
7. THE Physics_App Bengali text SHALL address the reader as তুমি.
8. THE Redesign SHALL keep unit symbols V, A, Ω and W the same in both languages, with Ω as U+03A9.
9. THE Redesign SHALL show numbers in the Catalogues and on screen with Western digits in both languages, and the answer input SHALL keep accepting Bengali digits.
10. THE Redesign SHALL keep the reserved `ui.` prefix for `/skeleton`, SHALL add no new `ui.` key, and SHALL place all new text in the app Catalogues (`physics.*` and `trade.*`), duplicating a shared string such as the mute label in both apps.
11. THE Redesign SHALL write each Bengali edit through the editor tool and not through a scripted regular expression, so that no byte-order mark enters the file.
12. THE Redesign SHALL keep the Catalogue key tests passing, with no new `ui.` key.
13. THE Redesign SHALL contain no advice phrase in any Trade_App text.

### Requirement 33: Bug A, stop too tight

**User Story:** As a trade checker user, I want a plain message when my stop is so tight that costs swallow the risk, so that I do not read meaningless huge numbers.

#### Acceptance Criteria

1. THE first task for Bug A SHALL add a failing test that sets buy 500 and stop 499.99 and checks that the Check_Tab shows the "stop too tight" verdict and no R_Figure, so that the test fails while the bug exists.
2. IF the Bug A test already passes, THEN THE Implementer SHALL mark Bug A "already fixed", SHALL change no code, and SHALL skip the fix task.
3. WHEN the Round_Trip_Cost is at least 1R, THE Check_Tab Card SHALL show the verdict "Stop too tight: costs eat the whole risk".
4. WHEN 1R is zero or below, THE Check_Tab Card SHALL show the verdict "Stop too tight: costs eat the whole risk".
5. WHILE the verdict of criterion 3 or 4 is shown, THE Check_Tab Card SHALL hide every R_Figure, including every R-multiple and every percent figure that has 1R as the divisor.
6. THE test of criterion 1 SHALL use the inputs buy 500 and stop 499.99 and SHALL check that no text of the form "33,715 R" or "23,907%" is shown.
7. THE test suite SHALL check the boundary where the Round_Trip_Cost equals 1R exactly, with the working in a comment.
8. THE Trade_Logic SHALL decide whether the stop is too tight and SHALL return a flag or a code with no sentence-like string.
9. THE Trade_UI SHALL choose which figures to hide and SHALL show the verdict text from a Catalogue key.
10. THE Redesign SHALL leave the fee maths and the existing warning thresholds unchanged by this fix.

### Requirement 34: Bug B, placeholder with a currency symbol

**User Story:** As a trade checker user in learning mode, I want the hidden-answer placeholder to show alone, so that I do not see a currency symbol glued to a sentence.

#### Acceptance Criteria

1. THE first task for Bug B SHALL add a failing test that renders learning mode with a hidden answer and checks that the placeholder text is not preceded by a currency symbol, so that the test fails while the bug exists.
2. IF the Bug B test already passes, THEN THE Implementer SHALL mark Bug B "already fixed", SHALL change no code, and SHALL skip the fix task.
3. WHILE an answer is hidden in learning mode, THE Trade_UI SHALL show the placeholder with no currency prefix.
4. THE fix for Bug B SHALL belong in the Trade_UI, where the currency symbol is added (the outputs panel and any other panel that writes a symbol before a formatted number), and SHALL change no Trade_Logic module.
5. THE test suite SHALL check each money output (tiles, ladder, charges) with a hidden answer and SHALL check that the visible text equals the placeholder text with no prefix.
6. WHILE an answer is not hidden, THE Trade_UI SHALL keep the currency symbol before the number as before.

### Requirement 35: Sound module

**User Story:** As a learner, I want soft sounds that confirm what happened, so that feedback is easy to notice without being harsh.

#### Acceptance Criteria

1. THE Sound_Module SHALL make every sound with the Web Audio API in TypeScript and SHALL load no audio file.
2. WHEN the learner submits a wrong answer, THE Sound_Module SHALL play a soft candle-snuff or low "whoo" sound that lasts under 0.6 seconds. Changed in group 12: the wrong sound is a soft wavering ghost "whoo" of 0.55 seconds (see Requirement 146).
3. WHEN a step is answered correctly, THE Sound_Module SHALL play a soft chime.
4. WHEN a problem is solved, THE Sound_Module SHALL play a short, brighter flourish.
5. WHEN a trade warning goes from not fired to fired after a user input event, THE Trade_App SHALL ask the Sound_Module to play a low bell once, and THE Trade_App SHALL play no warning sound on page load.
6. THE Sound_Module SHALL cap the overall volume at a fixed maximum so that no sound is loud or harsh.
7. THE Sound_Module SHALL start sound only in response to a user action.
8. THE Sound_Module SHALL create or resume the audio context only after a user action.
9. THE Sound_Module SHALL be independent of Reduced_Motion, and the Mute_Button SHALL be the only control of sound.
10. IF the browser has no Web Audio API, THEN THE Sound_Module SHALL stay silent and SHALL raise no error to the learner.
11. THE test suite SHALL check each sound's duration limit and the volume cap with a fake audio context.
12. THE Sound_Module SHALL sit in the folder of Requirement 3 criterion 8, because the scan of `skeleton/src/ui` forbids the substrings `sound`, `audio` and `volume`, the scans of `skeleton/src` forbid the browser globals, and the Physics scan forbids `AudioContext`.

### Requirement 36: Mute button and setting

**User Story:** As a learner, I want to mute the sounds, so that I am not surprised.

#### Acceptance Criteria

1. THE Header SHALL show the Mute_Button with a text label and an icon, and SHALL set `aria-pressed` to the muted state.
2. WHEN the learner activates the Mute_Button, THE Sound_Module SHALL switch between muted and unmuted in the same render.
3. WHILE the Sound_Module is muted, THE Sound_Module SHALL play no sound.
4. THE Sound_Module SHALL hold the muted state in memory for the session and SHALL start unmuted.
5. THE Sound_Module and THE Mute_Button SHALL use no storage, so that the Trade shell test that requires no storage use stays unchanged.
6. THE Mute_Button and every call to the Sound_Module SHALL live in app code, and THE `skeleton/src/ui` folder SHALL contain no sound code.
7. THE Mute_Button SHALL have a Tap_Target of at least 44px.

### Requirement 37: Accessibility of the new shell

**User Story:** As a learner who uses a keyboard or a screen reader, I want the new layout to work without a mouse, so that I can finish a lesson or a check.

#### Acceptance Criteria

1. THE Redesign SHALL keep every control a native `button`, `input`, `select` or `a`.
2. THE Redesign SHALL add no `tabindex` above 0 and no key handler beyond the native behaviour.
3. THE Redesign SHALL hide every decorative drawing from assistive technology.
4. THE Redesign SHALL keep every live region that announces a result.
5. THE Redesign SHALL show no information by colour alone.
6. THE Redesign SHALL keep the document language in step with the chosen language.
7. WHEN the language changes, THE keyboard focus SHALL stay on the language toggle, as the existing Trade checker rule requires.

### Requirement 38: Test and delivery rules

**User Story:** As a maintainer, I want small, checked steps, so that each change can be reviewed on its own.

#### Acceptance Criteria

1. THE task list SHALL split the work into small tasks, each with one concern.
2. THE task list SHALL end each task with the full test suite passing and the typecheck clean, stated in the task text.
3. THE task list SHALL give each new or changed formula a test with a hand-worked example in a comment.
4. THE task list SHALL list, in the task that changes it, each existing file that changes and the reason.
5. THE Implementer SHALL run tests in PowerShell with a single-run command and not in watch mode.
6. THE Implementer SHALL not commit, push, check out, reset, clean or stash.

### Requirement 39: Public-file wording

**User Story:** As a maintainer, I want shipped files free of planning notes, so that the public repository reads as finished work.

#### Acceptance Criteria

1. THE new source, style and catalogue files SHALL contain no planning or workflow wording, in code or in comments.
2. THE Redesign SHALL name no video or social channel in any file.
3. THE Redesign SHALL not copy the request text that started this work into any repository file.

### Requirement 40: Rules this plan overrides, and rules it keeps

**User Story:** As a maintainer, I want one list of the earlier rules this plan changes and why, so that I can see that everything else still holds.

#### Acceptance Criteria

1. THE Redesign SHALL override the "no new dependency" rule of Requirement 1 criterion 6 for fonts only, by adding the `@fontsource` packages for Space Grotesk and Inter, because the apps load no font from a network host.
2. THE Redesign SHALL grow the runtime export list of `skeleton/react` by the new Shell components only, and SHALL grow the `exports` map of `skeleton/package.json` from three entries to four by adding `./tones`. The earlier pin of three exports is overridden to four, because the Sound_Module must live outside `skeleton/src` and needs a package export to be imported. These are the two edits, both in one test file, that Requirement 41 allows.
3. THE Redesign SHALL replace the artwork of the hint ghost with the Lantern_Helper artwork, and SHALL keep the ghost class names, the file name and `boundGhostLevel`, so that no ghost rule of an earlier spec is overridden.
4. THE Redesign SHALL change the candle size in Theme_CSS (1.25rem by 2.25rem today) to a larger size, because the reference design shows larger candles. No requirement of an earlier spec states a candle size, so this changes a value and not a rule, and the other candle rules (one candle for each budget try, blown-out candles last, a different shape for a blown-out candle, hidden from assistive technology) SHALL be kept.
5. THE Redesign SHALL override the rule of the shared-theme spec (Requirement 3 criterion 2) that places every background decoration behind the content, for the bats only, because the reference design shows bats flying above the content. THE bats SHALL keep `pointer-events: none` and the opacity limit of 0.4 (text may fall below 4.5 to 1 only while a moving bat passes over it, Requirement 5 criterion 10). Changed in group 9: the bats fly above the Content on separate looping paths over the whole viewport, each with its own duration between 15 and 30 seconds, and sit behind the Content under Reduced_Motion (Requirement 48). The bats are Shell elements, and Theme_CSS no longer holds them. Changed in group 17: the override of this criterion is withdrawn, because the bats now sit behind the content like every other decoration (Requirement 180).
6. THE Redesign SHALL override the content-column width of the shared-theme spec (Requirement 2 criterion 3, at most 48rem) for the Shell Body, because the two-column layout needs more width.
7. THE Redesign SHALL keep every other rule of the shared-ui, shared-theme, physics-app, trade-checker-app and trade-simulator specs, including: the palette values and their tests; the backdrop moon and its contrast figures; the flat-colour, no-gradient and no-text rules for images; the rule that decorations carry the `hh-` prefix, hold no text and are hidden from assistive technology; the focus rule; the no-animation rule for `ui.css`; the single `@keyframes` of Theme_CSS and of `physics.css`; the rule that circuit labels stay between 16px and 24px; the rule that assumption texts are never hidden; the lights-out mapping; the hint ladder and budget rules; the no-storage and no-network rules; the "no new shared catalogue keys" rule; the ban on `order` and `-reverse` in Trade_UI stylesheets; and the no-advice wording rules. Changed in group 9: the following kept rules change as the named requirements state. The backdrop moon and its contrast figures (Requirement 44), the flat-colour rule for images (Requirement 47, moon and Scene_Strip only), the single `@keyframes` of Theme_CSS and the single 60-second bat drift (Requirements 15 and 47: the bats become separately moving bats, and the bat `@keyframes` move to `skeleton/shell.css`), the 16px to 24px circuit label band stays kept, the 26rem circuit width (Requirement 51), the never-hidden assumption texts (Requirement 56: the ideal-battery text stays never hidden, and the other assumption texts sit behind the Assumptions_Button), and the hint-stack position (Requirement 55: the earlier hints sit outside the Hint_Box, below it). Changed in group 9: the contrast of text under a bat is relaxed only while a moving bat passes over it, and the palette and every static contrast rule stay kept (Requirement 5 criterion 10).
8. THE Redesign SHALL be a separate spec and SHALL NOT amend the shared-ui or shared-theme specs.

### Requirement 41: Existing tests at risk

**User Story:** As a maintainer, I want the allowed test edits named in advance, so that the stop rule is applied to everything else.

#### Acceptance Criteria

1. THE Implementer SHALL edit exactly one Existing_Test file, `tests/ui-entry.test.ts`, with exactly two edits, both made in task 1.3 and in no other task: (a) add the new Shell components to the runtime export list of `skeleton/react`, and (b) change the exports assertion from three mappings to four, the three existing plus `./tones`. THE Implementer SHALL verify, against the code, that no other test pins the exports of `skeleton/package.json`, and IF another test pins them, THEN THE Implementer SHALL follow Requirement 2 criterion 1. Changed in group 9: this criterion covers the two edits of task 1.3 only; group 9 test changes follow Requirement 69.
2. THE Redesign SHALL change no other Existing_Test, including the palette, contrast, moon, ghost, candle, key-count, Physics theme, label fit, Trade_UI stylesheet, Trade shell storage and Physics source scan tests, because the decisions of this spec keep each of them passing. Changed in 5.4: the market select became a toggle and chips. Changed in group 9: the Theme_CSS contrast, Theme_CSS static, Physics label fit, Physics theme CSS and Physics visual theme tests, and the Trade example accessibility and simulator tests, may change as appearance-only tests under Requirement 69, and no other test in this list changes.
3. THE task list SHALL name, before the work that could affect them, the tests that read Theme_CSS (the static test and the contrast test), the ghost tests, the candle tests, the shared key test, the Physics theme CSS test, the Trade_UI stylesheet test, the Trade shell test and the Physics source scan, so that each task states that these tests stay green. Changed in group 9: a task of group 9 states which of these tests change as appearance-only tests and which stay green.
4. IF any task would change an Existing_Test other than the one named in criterion 1, THEN THE Implementer SHALL follow Requirement 2 criterion 1. Changed in group 9: the exception is the appearance-only tests that Requirement 69 names.

### Group 9 introduction note: polish

Group 9 (Requirements 42 to 69) tidies the look and layout of both apps against the three Reference_Images. Group 9 runs after group 6 and before group 7. It changes appearance, layout and a few display details only.

**Evidence limit.** The criteria below come from reading the code and the CSS against the Reference_Images at 1440px wide. No one has viewed the running apps, so the 1440px and 360px comparison is not a visual check. Each criterion that depends on how the page looks carries a CSS-text test or a hand check item, and the hand check stays with the user.

**Where the Reference_Images and earlier requirements differ.** The Trade simulate image shows an account-over-time chart, deepest-drop tiles, a Runs input, a "Half the runs hit 8 or more" line and R figures for win and loss size. Requirements 28.2, 28.3, 29.6, 29.7 and 30.2 keep those out, and Requirement 42 keeps that rule. The written requirements win over the image for those items. Changed in group 13: the account-over-time chart, the deepest-drop tiles and a risk row are now built (Requirements 151, 152 and 154). The Runs input, the "Half the runs" line and the R figures stay out.

**Decisions (settled; each is stated as a firm rule in the named requirement).**

- **Bats (Requirements 5, 7, 15, 47, 48).** The bats fly around the whole screen, above the Content. Each bat has its own looping path that covers the width and height of the viewport and its own duration between 15 and 30 seconds. This replaces the single 60-second drift of three bats in one box. Under Reduced_Motion the bats do not move and sit behind the Content. Changed in group 9: the stacking order is set on the bats container only, and the reduced-motion block lowers the container. Each bat is at most 4rem wide and always moves. The bat opacity stays at most 0.4, and text may fall below 4.5 to 1 only while a moving bat passes over it. The palette and every static contrast rule are unchanged, and no test proves text contrast under a bat (the finding is in Requirement 48 criterion 7).
- **Earlier hints (Requirements 18, 55).** The earlier hints sit outside the Hint_Box, below it.
- **Long Trade statements (Requirements 27, 31, 57, 59).** The scope statement, the 1R definition, the assumption statements and the Simulate independence statements go in the Footer_Region.
- **Physics assumptions (Requirements 11, 21, 56).** The ideal-battery statement stays visible on Predict, Observe and Practise. On Practise, every other assumption text sits behind the one Assumptions_Button, still in the document and reachable in one press. On Predict and Observe both notes stay visible. For the energy problem, which has no ideal-battery statement, all its assumption texts sit behind the button. This keeps the product rule that the ideal-battery assumption is stated on screen.
- **Market keys (Requirement 66).** The keys `trade.field.market` and `trade.market.*` stay. Only the unused `SelectField` component is removed. No `src` file and no key test change.
- **Old Simulate sentences (Requirement 64).** The median, 95th-percentile and loss sentences are removed. The longest-streak sentence, the chance sentence and the runs note stay.
- **Circuit label tests (Requirements 51, 69).** The Physics label fit test and the Physics theme CSS test may change, and still prove circuit labels of 16px to 24px at every window width from 360px to 1400px.
- **Physics header and Trade headings (Requirements 43, 61).** The default render of `PhysicsHeader` stays as today. The price ladder and Checks headings are the existing `h3` headings promoted to `h2`, reusing their keys. Only the tiles heading gets a new key.
- **Bengali wording (Requirements 67, 68).** The chosen texts are fixed in those requirements and stay Needs_Review_Entries.

### Group 9, shared shell and scenery

### Requirement 42: Limits of group 9

**User Story:** As a maintainer, I want group 9 kept to appearance, so that the maths and the engine stay trustworthy.

#### Acceptance Criteria

1. THE Group_9 work SHALL change no engine logic, no formula, no file under `apps/trade-checker/src` and no Physics formula module under `apps/physics/src/physics`. Changed in group 13: this limit holds for group 9 only. Group 13 adds the new file `apps/trade-checker/src/simulator/accounts.ts` and changes no existing file under `apps/trade-checker/src` (Requirement 150).
2. THE Group_9 work SHALL add no buy, sell or take-the-trade wording.
3. THE Group_9 work SHALL add no account-over-time chart, no deepest-drop tile, no Runs input, no "half the runs" line and no R figure on the Simulate_Tab. Changed in group 13: group 13 adds the account-over-time chart and two deepest-drop tiles (Requirements 151 and 154). The ban on a Runs input, a "half the runs" line and R figures stays (Requirement 159).
4. THE Group_9 work SHALL leave the tiles, the price ladder, the Checks list and the Round-trip cost tile of the earlier groups as they are, except where a Group_9 requirement names a change.
5. THE Group_9 work SHALL place every new text in the app Catalogues, SHALL add no `ui.` key, and SHALL write each new Bengali entry as a Needs_Review_Entry through the editor tool.
6. THE Group_9 work SHALL add no new dependency.
7. THE Group_9 work SHALL run in this order: the shared-shell and scenery work first, then every Physics task (including the Physics tasks that do not depend on the bats, which are the larger circuit, the earlier-hints place and the Assumptions_Button), then every Trade task. The execution order of the whole spec is groups 1 to 4, then 5, 6, 9, 7, 8, and the optional checks 1.5 and 3.5 run after group 9.

### Requirement 43: One-row header

**User Story:** As a learner, I want the top of the page on one row, so that the name, the steps and the switches are easy to find.

#### Acceptance Criteria

1. THE Header SHALL show, in one row at a window width of 1440px, the logo and app name with a one-line subtitle, then the progress strip or the tabs, then the toggles.
2. THE Physics_App SHALL show the app name once, as the Shell `h1`, and SHALL remove the second "Haunted Hints" name from `apps/physics/src/header/physics-header.tsx`.
3. THE Physics_App SHALL place the subtitle (topic, lesson number and lesson title) under the app name on one line.
4. THE Physics_App SHALL move the "Problem X of Y" counter out of the Header navigation slot and into the Card (Requirement 53).
5. THE Trade_App SHALL show a one-line subtitle under the app name, taken from a new `trade.*` key.
6. WHILE the window is narrower than the one-row width, THE Header SHALL wrap by the rules of Requirement 49.
7. THE Shell test SHALL check that the Physics Header holds one element with the app name.
8. THE default render of `PhysicsHeader` SHALL stay as it is today (name, subtitle and progress strip), and the one-name result of criterion 2 SHALL come from an optional prop that is off by default, so that `tests/physics/header.test.tsx` passes unchanged.

### Requirement 44: Header moon

**User Story:** As a learner, I want the moon in the top row without covering any control, so that the scene looks right and every button stays clear.

#### Acceptance Criteria

1. THE Header SHALL show the Header_Moon as its own cell of the Header row, between the app name and the navigation.
2. THE Header_Moon SHALL be drawn as a crescent tilted about 20 degrees to the left, filled `#57516a` (Requirement 89 criterion 3). THE Header_Moon is decoration and carries no information, so no contrast floor applies to it.
3. THE Header_Moon cell SHALL occupy its own place in the row, so that the Header_Moon never overlaps the app name, a tab, a toggle or the Mute_Button.
4. THE Header_Moon SHALL be an empty element drawn as an SVG data image, hidden from assistive technology, holding no text, and ignoring pointer events.
5. THE Redesign SHALL remove the backdrop moon, the first image of the `.hh-root::before` rule of Theme_CSS, so that the Header_Moon is the only moon.
6. WHEN the backdrop moon leaves Theme_CSS, THE Theme_CSS contrast test SHALL change as an Appearance_Only_Test, for the image count and the moon figures, under Requirement 69 criterion 4. THE Theme_CSS static test has no image-count assertion, so it does not change for the moon. Changed in group 9: the bat change adds further edits to both tests, which Requirement 69 criterion 4 names.
7. THE hand check SHALL confirm at 360px, 768px and a laptop width that the Header_Moon covers no control, in English and in Bengali.

### Requirement 45: Full-height background

**User Story:** As a learner, I want the dark background to fill the window, so that no light band shows below the page.

#### Acceptance Criteria

1. THE page background SHALL fill the full window height at every window size, including a window taller than the page content.
2. THE `.hh-root` rule of Theme_CSS sets `min-height` to `100vh` and `100dvh` today, and THE Redesign SHALL keep that minimum.
3. THE test suite SHALL read the CSS text and check that the background colour applies to the whole window (the `body` or `html` background, or an equivalent rule), not only to the `.hh-root` column.
4. THE hand check SHALL confirm at 360px, 768px and a laptop width, with a short page and a tall window, that no band of a different colour shows. Whether the background outside the `.hh-root` column fills the window is not verified in this pass.

### Requirement 46: Bottom scenery

**User Story:** As a learner, I want the Halloween scene along the bottom of the window without gaps, so that the page feels finished.

#### Acceptance Criteria

1. THE Scene_Strip SHALL sit along the bottom edge of the window, with no empty band of page background between the Scene_Strip and the bottom edge.
2. WHEN the page content is shorter than the window, THE Scene_Strip SHALL stay at the bottom edge of the window and not follow the content.
3. WHEN the page content is taller than the window, THE Scene_Strip SHALL sit at the end of the page and THE Redesign SHALL keep the last Content clear of the scenery, as Requirement 14.4 requires.
4. THE Scene_Strip SHALL replace the fixed bottom padding of the Shell (18.5rem in `skeleton/shell.css`) with a rule that adds no empty band under the Scene_Strip.
5. THE Scene_Strip SHALL draw dead trees on both sides, tilted gravestones that carry the letters RIP, an iron fence, several glowing pumpkins and drifting fog.
6. WHERE the app is the Physics_App, THE Scene_Strip SHALL also draw the haunted house with lit windows.
7. THE letters RIP SHALL be drawn as shapes in the image, with no `<text>` element, so that the existing rule of no text in any image stays kept. IF that cannot hold, THEN THE Implementer SHALL follow Requirement 2 criterion 1.
8. THE Scene_Strip SHALL be cut off by no window width from 360px to 1400px, so that every part that carries the scene stays whole or fades out softly at an edge.
9. THE Scene_Strip SHALL keep the rules of Requirements 13.6 and 14.3: hidden from assistive technology, no text node, pointer events off, behind the Body.
10. THE test suite SHALL read the CSS text of `skeleton/shell.css` and check that the Scene_Strip sets `pointer-events: none` and that no fixed bottom padding remains on the Shell.

### Requirement 47: Relaxed image rules and keyframes

**User Story:** As a learner, I want fuller scenery and a glowing moon, so that the scene looks like the reference.

#### Acceptance Criteria

1. THE moon and the Scene_Strip images MAY use soft glows and fuller colour than the flat fills of Requirement 4.8, because the moon and the Scene_Strip never sit behind text.
2. THE bats SHALL keep flat fills and a fill opacity of at most 0.4. Changed in group 9: text may fall below 4.5 to 1 only while a moving bat passes over it (Requirement 5 criterion 10).
3. THE moon and the Scene_Strip images SHALL stay original, hold no text node, and sit on empty elements hidden from assistive technology.
4. THE bats SHALL be separately moving bats, one decorative Shell element for each bat with one `@keyframes` rule for each bat in `skeleton/shell.css`, and THE Theme_CSS SHALL hold no bat rule and no `@keyframes` rule. THE case "has exactly one @keyframes rule" of `tests/theme-static.test.tsx` SHALL change as an Appearance_Only_Test under Requirement 69, because the `@keyframes` count in Theme_CSS drops from one to zero when the bat drift moves to `skeleton/shell.css`.
5. THE Redesign SHALL keep no single moving layer of three bats, and SHALL keep no 60-second drift. Each bat SHALL keep a duration between 15 and 30 seconds.
6. THE Redesign SHALL write every other new `@keyframes` rule in `skeleton/shell.css`, each with an off rule inside a `prefers-reduced-motion` block, as Requirement 7.7 and 7.8 state, and the `@keyframes` rule of each bat SHALL have the same off rule.
7. THE Redesign SHALL keep the rule that `ui.css` holds no animation and that `physics.css` holds one `@keyframes` rule (the flicker).

### Requirement 48: Bats fly around the whole screen, above the Content

**User Story:** As a learner, I want the bats to fly around the whole screen without hiding text or blocking clicks, so that the page feels alive and stays readable.

#### Acceptance Criteria

1. THE Bats_Layer SHALL draw every bat above the Content, the Header and the Scene_Strip, with a positive stacking order. Changed in group 9: this is the settled layering and replaces the earlier choice between behind, above and between. Changed in group 9: the bats container is `position: fixed` and so forms its own stacking context, therefore the stacking order is set on the container only, and no criterion gives a single bat its own `z-index`. Changed in group 17: the container now draws behind the Header, the Body and the footer region (Requirement 180), and no longer above them.
2. THE Bats_Layer SHALL give each bat its own looping path that covers the width and the height of the viewport, and its own duration between 15 and 30 seconds, with no two bats sharing a duration.
3. THE Bats_Layer SHALL ignore pointer events, so that every control stays pressable.
4. THE Bats_Layer SHALL be hidden from assistive technology and SHALL hold no text.
5. THE bats SHALL keep flat fills and a fill opacity of at most 0.4.
6. WHILE Reduced_Motion is on, THE bats SHALL not move and SHALL sit behind the Content, with a stacking order below the Body. Changed in group 9: the reduced-motion block lowers the `z-index` of the bats container below the Body, and sets no `z-index` on any single bat, because one bat cannot leave the stacking context of its container. Changed in group 17: the bats sit behind the Content in both modes, so this rule no longer differs from the normal layering (Requirement 180 criterion 4).
7. Removed in group 9: no bat opacity can both keep text under a bat at 4.5 to 1 and keep the bat visible. With bat `#8a63c7` blended over both the text colour and the background `#1a1423`, orange text `#ff9a3c` keeps 4.5 to 1 only while the bat opacity is at most 0.317 (0.3178 before rounding down), and the bat keeps 1.5 to 1 against `#1a1423` only at an opacity of at least 0.332 (0.3319 before rounding up). At 0.4 the orange text under a bat is 3.74 to 1. THE bats SHALL stay above the Content at an opacity of at most 0.4, and text MAY fall below 4.5 to 1 only while a moving bat passes over it. THE palette and every static contrast rule SHALL stay unchanged. THE text-under-a-bat contrast test, which this criterion once required, is removed. Changed in group 17: the bats no longer stay above the Content, so the sentence "THE bats SHALL stay above the Content" no longer holds (Requirement 180). The opacity limit of 0.4 and the unchanged palette stay.
8. Removed in group 9: the rule that lowered the bat opacity when the criterion 7 test failed, because the criterion 7 test is removed and the bat opacity is never lowered to fix text contrast.
9. THE bats SHALL keep at least 1.5 to 1 against the page background, so that they stay visible, as the existing bat visibility case requires.
10. THE following Appearance_Only_Tests change because of the bat change, each with its reason, under Requirement 69: in `tests/theme-static.test.tsx`, the case "has exactly one @keyframes rule", because the bat `@keyframes` leave Theme_CSS and the count there becomes zero; in the same file, the case "has a prefers-reduced-motion block", only if no reduced-motion block remains in Theme_CSS, because the block that stops the bats moves to `skeleton/shell.css`; in `tests/theme-contrast.test.ts`, the suite "bat images contrast", whose cases "finds the .hh-root::after rule and its images" and the three image cases look up the `.hh-root::after` rule of Theme_CSS, which leaves, so they read the bat rules in `skeleton/shell.css` instead. THE worked bat figures (blend 70.8, 51.6, 100.6; text 9.56; orange 5.13; page 1.66) SHALL stay as they are while the bat opacity stays at 0.4. Changed in group 9: criterion 8 no longer lowers the opacity, so no recomputation applies.
11. THE bats container SHALL carry the stacking order of criteria 1 and 6, and THE bats SHALL each be at most 4rem wide.
12. THE keyframes of each bat SHALL move the bat at every step: no step SHALL pause the bat, and no two consecutive steps SHALL hold equal positions.
13. THE test suite SHALL read the CSS text of `skeleton/shell.css` and check that the bats container sets a positive `z-index` above the Body, that the reduced-motion block sets a `z-index` on the container below the Body, and that no single bat rule sets a `z-index`. Changed in group 17: the container `z-index` is now below the Body in both modes, and the test changes as Requirement 180 criterion 8 states.

### Requirement 49: Narrow windows and Bengali

**User Story:** As a learner on a phone, I want the tabs and toggles to wrap without cut-off labels, so that every control stays readable in English and in Bengali.

#### Acceptance Criteria

1. WHEN the window is 360px wide, THE Header SHALL wrap the tabs, the market toggle, the chips, the language toggle and the Mute_Button onto further rows, with no label clipped and no sideways scrolling, in English and in Bengali.
2. THE Header controls SHALL let a label grow to the full text of the label, with no fixed width and no `overflow: hidden` that cuts text.
3. THE test suite SHALL read the CSS text of `skeleton/shell.css` and of each app stylesheet and check that each Header control class allows wrapping and sets no fixed width and no clipping.
4. THE hand check SHALL confirm at 360px, in English and in Bengali, that no label is cut and that the page does not scroll sideways. This check is not verifiable without running the app.

### Group 9, Physics

### Requirement 50: Balanced Predict and Observe layout

**User Story:** As a physics learner, I want Predict and Observe to fill the page evenly, so that half the page is not empty.

#### Acceptance Criteria

1. WHILE the step is Predict or Observe, THE Physics_App SHALL fill both columns of the Body with Content, so that neither column is empty.
2. WHILE the step is Predict or Observe, THE Physics_App SHALL place the empty practise wrapper in neither column.
3. THE Physics_App SHALL place the circuit and the explore controls so that the Stage and the Card differ in height by no more than the height of one explore control group. The hand check confirms this at a laptop width. The balance is not verifiable without running the app.
4. THE Physics_App SHALL keep the DOM order of the explore slots and the existing prediction and observation behaviour.

### Requirement 51: Larger circuit

**User Story:** As a physics learner, I want a large circuit, so that I can read every label and see the bulbs.

#### Acceptance Criteria

1. THE circuit SHALL fill the width of the Stage, as the Physics Reference_Image shows, in place of the 26rem maximum width of `.hh-circuit`.
2. THE Stage SHALL grow with the circuit so that no part of the circuit is clipped.
3. THE circuit labels SHALL stay at least 16px and at most 24px tall on screen at widths from 360px to 1400px, as Requirement 17.8 requires.
4. THE Physics label fit test (`tests/physics/label-fit.test.ts`) MAY change as an Appearance_Only_Test under Requirement 69, because its layout model assumes the 26rem circuit width. THE changed test SHALL still prove that every circuit label is at least 16px and at most 24px tall on screen at every window width from 360px to 1400px, SHALL check the two ends and every width where the label size or the column layout changes, and SHALL carry the new hand-worked figures in a comment. Changed in group 9: this replaces the earlier limit of changing only the 26rem figure, because width-dependent label sizes keep the band with a larger circuit.
5. THE Physics theme CSS test (`tests/physics/theme-css.test.ts`) MAY change under Requirement 69 in its 26rem and label-size assertions only, and SHALL keep its palette, `@keyframes` and `transition` assertions. THE changed assertions SHALL still require labels of 16px to 24px at every width from 360px to 1400px.
6. THE circuit SHALL keep its accessible name and the `role="img"` of every Physics `<svg>`.

### Requirement 52: Larger lantern

**User Story:** As a physics learner, I want a clearly visible lantern helper, so that I notice the hints.

#### Acceptance Criteria

1. THE Lantern_Helper SHALL be clearly larger than the 1.25rem of `.hh-ghost` today, and SHALL sit inside the Hint_Box at its start, as the Physics Reference_Image shows.
2. THE Lantern_Helper SHALL keep the class names `hh-ghost` and `hh-ghost--1` to `hh-ghost--3`, `boundGhostLevel` and the three levels of Requirement 19.5.
3. THE ghost tests SHALL stay green without change.

### Requirement 53: Card layout

**User Story:** As a physics learner, I want the card to read top to bottom like the reference, so that I always know where to look.

#### Acceptance Criteria

1. THE Card SHALL show "Problem X of Y · Step A of B" at its top left, with the Problem part taken from the app counter of Requirement 18.1 and the Step part taken from the `PractisePanel` step counter.
2. THE Card SHALL show the candles at the right of the same line, with the text "N tries left" beside them.
3. THE Card SHALL show the question in large type, then one row with "Your answer", "Unit" and "Check answer", then the misconception box, then the Hint_Box, then the line that the answer appears after the last candle goes out.
4. THE Card SHALL keep the DOM order of `PractisePanel` (Requirement 18.8), and SHALL reach the visual order by CSS in `apps/physics/src/physics.css` alone.
5. THE shared `PractisePanel` SHALL stay unchanged for this requirement, so that the Trade learning mode does not change.
6. IF the visual order needs a change to `PractisePanel`, THEN THE Implementer SHALL follow Requirement 2 criterion 2 and criterion 1, naming the file and the reason.
7. THE Physics_App SHALL keep the existing live regions, the unit dropdown built from the problem config, and the typed answer passed unchanged.

### Requirement 54: Hint heading inside the Hint_Box

**User Story:** As a physics learner, I want the hint heading and the hint text in one box, so that I read them together.

#### Acceptance Criteria

1. THE Hint_Box SHALL hold the Lantern_Helper, the heading with the helper name and "Hint N of 3", and the hint text, in one bordered box, as the Physics Reference_Image shows.
2. THE timing line (the answer appears after the last candle goes out, and hints get clearer each try) SHALL sit under the Hint_Box.
3. THE heading SHALL stop sitting in the separate block that `apps/physics/src/stage/hint-note.tsx` renders after `PractisePanel` today.
4. THE heading text SHALL come from the existing `physics.*` keys, with N taken from the engine hint level.
5. THE hint-stack tests and the `PractisePanel` DOM order of Requirement 18.8 SHALL stay unchanged.
6. IF the heading cannot sit inside the box without a change to `PractisePanel`, THEN THE Implementer SHALL follow Requirement 2 criterion 2 and criterion 1, and the change SHALL leave the Trade learning mode unchanged.

### Requirement 55: Earlier hints sit below the hint box

**User Story:** As a physics learner, I want my earlier hints still available, so that I can reread them.

#### Acceptance Criteria

1. THE Physics_App SHALL show each earlier hint outside the Hint_Box, below it and above the timing line of Requirement 54 criterion 2. Changed in group 9: this is the settled place and replaces the earlier choice between four places.
2. THE Physics_App SHALL keep every earlier hint in the document and reachable, and SHALL show the current hint inside the Hint_Box with its heading.
3. THE Physics_App SHALL reach this place by CSS in `apps/physics/src/physics.css` alone, and the DOM order of the hint stack SHALL stay as it is (earlier hints, then the current hint), so that `PractisePanel`, the hint-stack tests and the ghost tests stay unchanged for this requirement.
4. THE Physics_App SHALL add no "Show earlier hints" button and no wrapper around the earlier hints.
5. THE Trade learning mode SHALL show its hint stack as today.

### Requirement 56: Ideal-battery statement on screen, other assumptions behind one button

**User Story:** As a physics learner, I want the ideal-battery statement always on screen and the other assumptions one press away, so that the circuit and the question have room and the product rule on the ideal battery holds.

#### Acceptance Criteria

1. THE Physics_App SHALL show the ideal-battery statement on screen, with no button press, on the Predict, Observe and Practise steps. On Predict and Observe the constant-resistance note is also visible. THE ideal-battery statement SHALL never be hidden by `display: none`, `visibility: hidden`, `opacity: 0`, the `hidden` attribute, a hiding class or generated content. This keeps the product rule that the ideal-battery assumption is stated on screen.
2. THE Physics_App SHALL show one Assumptions_Button in the Stage, at the top right, on the Practise step only, as the Physics Reference_Image shows. On Predict and Observe there is no Assumptions_Button.
3. THE Assumptions_Button SHALL be built on the existing `Button` in Physics app code, SHALL be closed on load, and SHALL set `aria-expanded` and name the block it controls through `aria-controls`.
4. WHEN the learner activates the Assumptions_Button, THE Physics_App SHALL show every assumption text of the current problem except the ideal-battery statement, in the same render, in one press.
5. WHILE the block is closed, THE Physics_App SHALL keep every assumption text in the document, out of the visible page, so that `tests/physics/content-assumptions.test.tsx` passes unchanged. FOR the energy problem, which has no ideal-battery statement, all its assumption texts SHALL sit behind the button, and no bare "Assumptions" heading SHALL show while the block is closed.
6. WHEN the block is open, THE Physics_App SHALL show each assumption text at the contrast of Requirement 5.
7. THE shared `PractisePanel` SHALL gain one optional prop, off by default, through which the Physics_App passes the open or closed state of the block and the key of the assumption that stays on screen. WHEN the prop is absent, THE `PractisePanel` render SHALL be identical to today, so that the Trade learning mode shows its assumptions as today and no existing test of the shared panel changes. WHEN the prop is present, THE `PractisePanel` SHALL render the assumption that stays on screen in its normal place and the other assumption texts in one block that carries its own `id` for `aria-controls`. THE Physics_App SHALL stamp no `id` on shared markup from a layout effect or from any other code outside the `PractisePanel`.
8. THE files `skeleton/src/ui/practise-panel.tsx` and, if needed, `skeleton/src/ui/practise-parts.tsx` SHALL change only for the prop of criterion 7. THE prop name, its type names and every comment that the change adds SHALL avoid the substrings that the scan of `skeleton/src/ui` bans: `bulb`, `light`, `dim`, `sound`, `audio`, `voltage`, `resistance`, `lamp`, `flicker`, `glow`, `color`, `colour`, `volume` and `ohm`. THE task that changes these files SHALL list each file and the reason, as Requirement 2 criterion 2 requires.
9. On the explore steps (Predict and Observe), THE Physics_App SHALL keep both assumption notes (ideal battery and constant resistance) visible as today, with no Assumptions_Button. THE explore slots, THE shared phase screen and every explore test SHALL NOT change for this requirement. THE reason is that the shared phase screen renders every Phase_Content key as its own paragraph before the slot, so a slot cannot fold one of them.
10. THE test `tests/physics/visual-theme.test.tsx` SHALL NOT change. THE group "Assumption note [fixture]" keeps passing as it is, because both notes stay visible on Predict and Observe.
11. THE test `tests/physics/content-assumptions.test.tsx` (the cases "shows both shared texts for the four circuit problems" and "shows only its own text for energy-1 and neither shared text") SHALL NOT change, because it renders the shared `PractisePanel` with the prop absent. THE note-selector blocks of `tests/physics/theme-css.test.ts` SHALL stay green, so the hiding of the non-battery texts SHALL use selectors other than the two note selectors that test pins.
12. THE Assumptions_Button SHALL keep its state in memory and SHALL use no storage.

### Group 9, Trade checker

### Requirement 57: Full-width footer region

**User Story:** As a trade checker user, I want one footer line under both columns, so that the sources and the not-advice notice are easy to find.

#### Acceptance Criteria

1. THE Trade_App SHALL show a Footer_Region under both columns of the Body on the Check_Tab and on the Simulate_Tab, as the Trade Reference_Images show.
2. THE Footer_Region SHALL show the charge sources and the date checked at its start, and the text "Not investment advice" at its end, on one line where the window is wide enough.
3. THE Footer_Region SHALL replace the footers that `apps/trade-checker/ui/trade-footer.tsx` and `apps/trade-checker/ui/sim-footer.tsx` render inside the Card column today.
4. THE Footer_Region SHALL be a region of the Shell or of the app layout. IF the Footer_Region needs a change to the runtime export list of `skeleton/react`, THEN THE Implementer SHALL follow Requirement 2 criterion 1.
5. THE Footer_Region SHALL hold the existing statements of Requirement 27 and Requirement 31, as Requirement 59 states.

### Requirement 58: US footer lists real sources only

**User Story:** As a US trade checker user, I want the footer to name only real sources, so that no model note looks like a source.

#### Acceptance Criteria

1. WHILE the profile is `us-stock-etf`, THE footer SHALL list the SEC and FINRA sources and no assumed model.
2. THE footer SHALL show "Generic commission-free broker model" as a note, apart from the sources.
3. THE footer SHALL list a rate entry as a source only where the entry has a source URL, and SHALL show an entry with no source URL as a note.
4. THE fix SHALL change only files under `apps/trade-checker/ui`, and THE fee data files SHALL stay as they are.
5. THE test suite SHALL check the footer for each of the three profiles, with the working in a comment.

### Requirement 59: Long statements sit in the Footer_Region

**User Story:** As a trade checker user, I want long statements kept from unbalancing the columns, so that the page stays tidy.

#### Acceptance Criteria

1. THE Trade_App SHALL place the scope statement, the 1R definition and the assumption statements of Requirement 27 criterion 3, and the Simulate independence statements of Requirement 31 criterion 1, in the Footer_Region under both columns. Changed in group 9: this is the settled place and replaces the earlier choice between four places. Changed in group 13: the zero-account statement "In this simulation, an account that reaches zero stops there." is the one Simulate statement that sits on the Card and not in the Footer_Region (Requirement 153).
2. THE Trade_App SHALL keep every one of these statements in the document, on screen with no button press.
3. THE Footer_Region SHALL keep the charge sources and the date checked at its start and "Not investment advice" at its end on the first line, as Requirement 57 criterion 2 states, and SHALL show the long statements on the lines that follow.
4. THE Check_Tab Card and THE Check_Tab Stage SHALL no longer hold these statements, and THE Stage "Assumptions (M)" Details_Button and its list of rate assumptions SHALL stay as Requirement 23 criterion 6 states. Changed in group 9: "stay" means stay in the Stage, and the list of rate assumptions sits directly under its button (Requirement 70).
5. THE Card and THE Stage SHALL differ in height by no more than the height of one tile row at a laptop width. This is a hand check item and is not verifiable without running the app.
6. THE tests `tests/trade-checker/ui-charges-footer.test.tsx` and `tests/trade-checker/ui-sim-footer.test.tsx` SHALL pass, with an edit only where a test reads a statement by its old parent element, and each such edit SHALL be named in its task with the assertion and the reason as an Appearance_Only_Test under Requirement 69.

### Requirement 60: Decorative glyphs are not read (Trade and Physics)

**User Story:** As a screen reader user, I want decorative marks skipped and each state announced once as a word, so that I hear only the words.

#### Acceptance Criteria

1. THE Decorative_Glyph of `.trade-tombstone::before` (the dagger), of each `.trade-shape-*::before` shape mark and of `.trade-details-button::after` (the arrows) SHALL NOT be read aloud by a screen reader.
2. THE Trade_UI SHALL achieve criterion 1 by drawing each Decorative_Glyph in an element with `aria-hidden="true"` or by giving the generated content an empty alternative text.
3. THE check mark in the market toggle button label (the literal "✓ " in `apps/trade-checker/ui/market-toggle.tsx`) SHALL sit in an element with `aria-hidden="true"`.
4. THE visible `textContent` of the market toggle button SHALL stay the same, for example "✓ India ₹", because `textContent` keeps text inside an `aria-hidden` element.
5. THE tests `tests/trade-checker/ui-market-toggle.test.tsx` and `tests/trade-checker/ui-inputs.test.tsx` SHALL pass unchanged. Changed in group 10: `ui-market-toggle.test.tsx` changes one assertion, the weight check from bold to 600 (Requirement 119 criterion 4); `ui-inputs.test.tsx` stays unchanged.
6. THE shape or text that marks a state SHALL stay, so that no state shows by colour alone (Requirement 5.7).
7. THE test suite SHALL check that the accessible name of the market toggle button holds no check mark character.
8. THE Physics progress strip in `apps/physics/src/header/physics-header.tsx` puts a literal check mark in a `span` with `role="img"` and an `aria-label` that holds the text of the key `physics.header.step-done` ("Done"). THE Physics_App SHALL announce each finished step as a "done" state exactly once, by the text of that key, and SHALL NEVER announce the glyph name (for example "check mark" or "heavy check mark"). THE check mark character SHALL NOT be part of any accessible name in the strip, in English or in Bengali.
9. THE Physics_App SHALL keep the text of each step name, the `aria-current="step"` mark of the current step and the existing key `physics.header.step-done` unchanged, and SHALL add no new key for criterion 8.
10. THE `tests/physics/header.test.tsx` SHALL pass unchanged: it pins the app name, the lesson subtitle, four `.hh-physics-steps__item` elements, one `aria-current="step"` item and no counter before practise, and it does not read the text or the name of the check mark. THE test suite SHALL add a new test that renders a strip with at least one done step and checks, for each done step, that the strip holds one element whose accessible name equals the text of `physics.header.step-done` in English and in Bengali, and that no accessible name in the strip holds a check mark character.
11. THE shared UI `skeleton/src/ui/icon.tsx` holds the glyph constants `ICON_CHECK` and `ICON_CORRECT` and draws each glyph inside a `span` with `aria-hidden="true"`, next to a text that carries the state (the language toggle, the correct-step result and the revealed-step marker). THE Redesign SHALL keep that `Icon` as it is and SHALL add no glyph to `skeleton/src/ui` that lacks an `aria-hidden` wrapper or a neighbouring text.
12. THE search of `skeleton/` and `apps/physics/` for a literal or escaped check mark, cross mark, arrow or triangle character, and for generated content, found these places only: `skeleton/src/ui/icon.tsx` (criterion 11), the progress-strip mark (criterion 8), and the empty-string generated content of `.hh-pumpkin::before` in `skeleton/theme.css`, `.hh-root::before` and `.hh-root::after` in `skeleton/theme.css` and `.hh-scene--house::before` in `skeleton/shell.css`, which draw images and hold no character. THE multiplication and division signs (`×`, `÷`) in Physics catalogue text are formula content and are read as text, and are out of scope. IF a later change adds any other glyph, THEN THE Implementer SHALL apply criteria 1, 2 and 6 to it. Changed in group 9: Requirement 74 adds two glyph places in the Checks list, the pass shape and the fail shape, each drawn by CSS in an empty `aria-hidden` span, and criteria 1, 2 and 6 apply to both.

### Requirement 61: Headings for tiles, ladder and checks

**User Story:** As a screen reader user, I want each block to have its own heading, so that I can move through the Check tab by headings.

#### Acceptance Criteria

1. THE Check_Tab SHALL give the tiles block, the price ladder block and the Checks list block each its own `h2`, above the block.
2. THE heading order SHALL stay sound: the `h3` titles of the four tiles SHALL sit under the tiles `h2`, with no skipped level.
3. THE price ladder `h2` and the Checks `h2` SHALL be the existing `h3` headings ("Price levels" and "Checks") promoted to `h2`, in the same elements and with their existing keys and classes, so that the page holds no duplicate heading text. THE tiles `h2` SHALL be the only new heading and SHALL take its text from one new `trade.tiles.title` key, in English and a Bengali Needs_Review_Entry.
4. THE test suite SHALL check the heading order of the Check_Tab.

### Requirement 62: Tombstone fits its text

**User Story:** As a trade checker user, I want a short warning to take a small stone, so that the page is not full of empty space.

#### Acceptance Criteria

1. THE Tombstone SHALL fit its text, with a sensible minimum height, in place of the `min-height` of 16rem and the 4.5rem top padding of `.trade-tombstone`.
2. WHEN a warning text is short, THE Tombstone SHALL show no large empty area below the text.
3. WHEN a warning text is long, THE Tombstone SHALL grow to show the whole text.
4. THE Tombstone SHALL keep its state mark and its text, as Requirement 24.6 requires.
5. THE test suite SHALL read `apps/trade-checker/ui/trade-checker.css` and check that `.trade-tombstone` no longer sets a `min-height` of 16rem.

### Requirement 63: Streak loss above the whole account

**User Story:** As a trade checker user, I want a plain line when a bad streak would lose more than my account, so that I notice the size of the number.

#### Acceptance Criteria

1. WHEN the engine `streakLossPercent` is above 100, THE Simulate_Tab Card SHALL show the Streak_Loss_Line under the tiles.
2. THE Streak_Loss_Line SHALL state the fact that the loss over a bad-luck streak is more than the whole account, and SHALL show the percent figure that `streakLossPercent` gives for the existing `streakLoss` and the account, written with 2 decimals through the formatter. Changed in group 13: the earlier wording named the fourth Simulate tile, which group 13 removes (Requirement 151). The line keeps its text, its condition and its place under the tiles, and takes its figure from `streakLossPercent` and not from a tile.
3. THE Streak_Loss_Line SHALL use no advice wording and no forecast claim.
4. WHEN `streakLossPercent` is exactly 100, THE Simulate_Tab Card SHALL show no Streak_Loss_Line.
5. WHILE the streak loss figure is hidden in learning mode, THE Simulate_Tab Card SHALL show no Streak_Loss_Line, and the number SHALL appear nowhere in the document.
6. THE test suite SHALL check the boundary with a hand-worked example in a comment: a loss equal to the account (100%) shows no line, a loss just above the account (for example 100.5%) shows the line, and a hidden figure shows no line and no number.
7. THE text of the line SHALL come from a new `trade.*` key, with a Bengali Needs_Review_Entry that addresses the reader as আপনি where it addresses the reader.

### Requirement 64: Old Simulate sentences

**User Story:** As a trade checker user, I want no sentence that repeats a tile, so that each number appears once.

#### Acceptance Criteria

1. THE Simulate_Tab SHALL remove the median sentence, the 95th-percentile sentence and the loss sentence from the `.trade-sim-results` block of `apps/trade-checker/ui/simulator-panel.tsx`, because the tiles show the same numbers.
2. THE Simulate_Tab SHALL keep the "longest streak" sentence, the "chance of a streak of the check length" sentence and the runs note, because the tiles do not show them and the Check length input has no other visible effect.
3. THE catalogue keys `trade.sim.result.*` SHALL stay in both Catalogues and in `apps/trade-checker/src/sim-keys.ts`, and THE placeholders pinned by `tests/trade-checker/sim-keys.test.ts` SHALL stay.
4. THE tests that read the three removed sentences through `.trade-sim-results` (`tests/trade-checker/ui-simulator.test.tsx`, `ui-sim-stage.test.tsx` and `ui-sim-streak-figures.test.tsx`) SHALL keep every number assertion, and SHALL change only where they look, so that each number is read from its tile.
5. THE removal is a settled decision: the median, 95th-percentile and loss sentences leave, and the longest-streak sentence, the chance sentence and the runs note stay. Changed in group 13: criteria 1 and 4 name the loss and percent tiles, which group 13 replaces with the drop tiles (Requirement 151). The loss sentence stays removed, and the tests that read the loss and percent tiles change as Requirement 160 states.

### Requirement 65: Histogram hides what it reveals

**User Story:** As a learner in learning mode, I want the histogram to leak no hidden answer, so that I cannot read the answer from the bars.

#### Acceptance Criteria

1. WHILE the median, the 95th percentile or the longest streak is hidden in learning mode, THE histogram in `apps/trade-checker/ui/streak-histogram.tsx` SHALL hide its bars, its counts and its text summary. Changed in group 13: the bad-luck label of Requirement 156 hides together with the bars, so the hidden histogram still shows only its title and the hidden-answer text.
2. WHILE no figure that the histogram reveals is hidden, THE histogram SHALL show its bars, its counts and its text summary as Requirement 30 states.
3. THE test suite SHALL check each of the three hidden cases on its own, with the working in a comment.

### Requirement 66: Unused select field

**User Story:** As a maintainer, I want unused code removed, so that the repository holds only what the apps use.

#### Acceptance Criteria

1. THE Trade_UI SHALL remove the unused `SelectField` from `apps/trade-checker/ui/fields.tsx`.
2. THE Redesign SHALL keep the keys `trade.field.market` and `trade.market.*` in both Catalogues and in `apps/trade-checker/src/trade-keys.ts`, because that file lists them (`MARKET_KEYS` and the field list) and `tests/trade-checker/trade-keys.test.ts` pins the `trade.market.` count at 3, and both are outside the limits of Requirement 42.
3. THE Redesign SHALL change no `src` file and no key test for this requirement. The removal of `SelectField` is the only change.

### Group 9, Bengali wording for review

### Requirement 67: One term for the Simulate view

**User Story:** As a Bengali-speaking trade checker user, I want one name for the Simulate view, so that the tab and the panel title match.

#### Acceptance Criteria

1. THE Trade_App Bengali text SHALL use one shared term for the Simulate view in the tab text (`trade.tabs.simulate`, today "টানা লোকসানের অনুকরণ") and in the panel title (`trade.app.section.simulator`, today "টানা ক্ষতির সিমুলেটর"). Changed in group 9: after task 9.33 both keys read "টানা লোকসানের সিমুলেশন"; after task 9.55 the tab key reads the shorter "টানা লোকসান" and the panel title keeps "টানা লোকসানের সিমুলেশন" (Requirement 81 criterion 3).
2. THE text of both keys SHALL be "টানা লোকসানের সিমুলেশন". This is the chosen wording, and it needs review by a fluent speaker. Changed in group 9: this holds for the panel title `trade.app.section.simulator` only. The tab key `trade.tabs.simulate` now reads "টানা লোকসান" (Requirement 81 criterion 3).
3. THE entry for each key SHALL be a Needs_Review_Entry until a fluent speaker checks it, and SHALL address the reader as আপনি where the text addresses the reader.
4. THE Implementer SHALL write the two entries in `apps/trade-checker/i18n/bn.json` through the editor tool only, in UTF-8 with no byte-order mark and with no scripted or regular-expression rewrite. THIS requirement text writes no Catalogue entry.

### Requirement 68: "Can cluster" wording

**User Story:** As a Bengali-speaking trade checker user, I want the statement about clustered losses to read naturally, so that I understand it.

#### Acceptance Criteria

1. THE Bengali text of `trade.sim.footer.assumption` SHALL replace the phrase "জমে যেতে পারে" (for "can cluster"), which reads oddly.
2. THE replacement phrase SHALL be "কাছাকাছি সময়ে বারবার আসতে পারে". This is the chosen wording, and it needs review by a fluent speaker.
3. THE entry SHALL be a Needs_Review_Entry until a fluent speaker checks it, and the sentence SHALL keep the meaning that real losses can come together so that real streaks can be longer.
4. THE Implementer SHALL write the entry in `apps/trade-checker/i18n/bn.json` through the editor tool only, in UTF-8 with no byte-order mark and with no scripted or regular-expression rewrite. THIS requirement text writes no Catalogue entry.

### Group 9, test handling

### Requirement 69: Test handling for group 9

**User Story:** As a maintainer, I want a clear rule for which tests may change, so that group 9 never weakens a logic test.

#### Acceptance Criteria

1. THE Group_9 work MAY change an Appearance_Only_Test, and THE task SHALL name the test, the assertion and the reason for each change.
2. THE Group_9 work SHALL NOT change a logic test, a key-coverage test, an accessible-name test or a Protected_File.
3. IF a logic test, a key-coverage test, an accessible-name test or a Protected_File fails, THEN THE task SHALL stop and report the test and the assertion.
4. THE following Appearance_Only_Tests are expected to change, each with its reason:
   - `tests/theme-contrast.test.ts`, the case "finds the .hh-root::before rule and its images" (it expects 4 images, and the moon leaves, so it expects 3) and the case "gives the worked moon figures" (the moon is gone), because the moon moved to the Header (Requirement 44).
   - `tests/theme-contrast.test.ts`, the suite "bat images contrast" (the cases "finds the .hh-root::after rule and its images", "uses no gradient, opacity= or style= in any image", "reads at least one paint from every image", "keeps every opacity at most 0.4 and both text colours at 4.5 to 1 or more", "keeps every bat at least 1.5 to 1 against the page" and "gives the worked bat figures"): they look up the `.hh-root::after` rule of Theme_CSS, which leaves, so they read the bat rules in `skeleton/shell.css`, because each bat is now its own Shell element (Requirements 15 and 48). Their assertions and the worked figures stay while the opacity stays at 0.4. Changed in group 9: group 9 adds no text-under-a-bat contrast test (Requirement 48 criterion 7).
   - `tests/theme-static.test.tsx`, the case "has exactly one @keyframes rule": the count in Theme_CSS becomes zero, because the bat `@keyframes` move to `skeleton/shell.css` (Requirement 47).
   - `tests/theme-static.test.tsx`, the case "has a prefers-reduced-motion block": it changes only if no reduced-motion block remains in Theme_CSS, because the block that stops the bats moves to `skeleton/shell.css`.
   - `tests/physics/label-fit.test.ts` and, in `tests/physics/theme-css.test.ts`, the 26rem and label-size assertions: they change because the 26rem circuit width goes, and they SHALL still prove circuit labels of 16px to 24px at every window width from 360px to 1400px (Requirement 51).
   - `tests/physics/visual-theme.test.tsx`: no change (Requirement 56.10), because both notes stay visible on Predict and Observe.
   - `tests/trade-checker/ui-example-a11y.test.tsx`, the test title only (Requirement 69 criterion 5).
   - `tests/trade-checker/ui-example-a11y.test.tsx`, the DOM-order test, one assertion in two places: the `.trade-assumptions` entry moves from last to directly after `fieldset.trade-form`, because the assumptions list moves into the Stage under its button (Requirement 70); and `.trade-learn-section` comes before `.trade-outputs`, because the Results, Charges, Break-even and Edge sections move into the Below_Region, after the Body that holds the Learn panel (Requirement 71).
   - `tests/trade-checker/ui-simulator.test.tsx`, `ui-sim-stage.test.tsx` and `ui-sim-streak-figures.test.tsx`, where they read the removed sentences (Requirement 64).
   - `tests/trade-checker/ui-charges-footer.test.tsx` and `ui-sim-footer.test.tsx`, only where a test reads a statement by its old parent element, because the long statements moved to the Footer_Region (Requirement 59).
   - Exception for task 9.56: `tests/ui-shell-css.test.ts`, the test "narrow-window and Bengali wrapping > .trade-tabs … wraps, has no fixed size and no clipping" (about line 38), one assertion in the property loop. Before: `width` and `max-width` of `.trade-tabs` must be `undefined`. After: for `.trade-tabs` only, `width` must be exactly `fit-content` and `max-width` exactly `100%`; every other property and selector stays `undefined`. Reason: Requirement 82 sets those two values, and they size the bar to its content instead of fixing it.
5. THE title "lays the nine sections out in DOM order, with the learn panel before the notes" in `tests/trade-checker/ui-example-a11y.test.tsx` SHALL be renamed to match the real section count. THE selector list of that test SHALL change only if the count of sections changes. Changed in group 9: the selector list of that test SHALL also change in exactly two places, and no other: the `.trade-assumptions` entry moves from last to directly after `fieldset.trade-form` (Requirement 70), and `.trade-learn-section` moves before `.trade-outputs` (Requirement 71). Each change is an Appearance_Only_Test change under criterion 1, and the task SHALL name the assertion and the reason.
6. THE tests `tests/trade-checker/ui-market-toggle.test.tsx` and `tests/trade-checker/ui-inputs.test.tsx` SHALL pass unchanged, including the "✓ India ₹" `textContent` check. Changed in group 10: `ui-market-toggle.test.tsx` changes one assertion, the weight check from bold to 600 (Requirement 119 criterion 4); `ui-inputs.test.tsx` stays unchanged.
7. THE tests `tests/ui-keys.test.ts`, `tests/trade-checker/trade-keys.test.ts`, `tests/trade-checker/sim-keys.test.ts`, `tests/physics/content-assumptions.test.tsx`, the ghost tests, the candle tests, the hint-stack tests and the Trade shell storage test SHALL pass unchanged.
8. THE Group_9 work SHALL add a CSS-text test for the wrapping rules of Requirement 49, a CSS-text test for the Scene_Strip rules of Requirement 46, and a test for each formula or boundary that Requirement 63 names, each with a hand-worked example in a comment.
9. THE task list SHALL end each group 9 task with the full test suite passing and the typecheck clean, stated in the task text.

### Group 9, Trade Check tab layout

The findings of this part come from reading the code at a laptop width of 1440px. The running app was not viewed, so each statement about how the page looks is from the code and not observed.

### Requirement 70: Assumptions list under its button

**User Story:** As a trade checker user, I want the assumptions list to open directly under its button, so that I see it where I pressed.

#### Acceptance Criteria

1. THE Check_Tab Stage SHALL render the assumptions list directly after the "Assumptions (M)" Details_Button block, inside the Stage, and not at the end of the Card.
2. WHEN a screen first loads, THE assumptions block SHALL be closed.
3. WHEN the learner activates the "Assumptions (M)" button, THE Check_Tab SHALL open or close the block and SHALL set `aria-expanded` to match.
4. THE "Assumptions (M)" button SHALL keep `aria-controls` naming the `id` of the block.
5. WHILE the active tab is not the Check_Tab, THE Trade_App SHALL hide the button and the block, as it does today.
6. THE assumptions list SHALL keep its content, its rate statuses and its source links unchanged.
7. THE test suite SHALL check that the block follows its button in the Stage, that `aria-controls` names the block `id`, and that the block is closed on load.

### Requirement 71: Full-width details area

**User Story:** As a trade checker user, I want the detail sections under both columns, so that the Card does not run far below the Stage.

#### Acceptance Criteria

1. THE Shell SHALL accept one optional slot that fills the Below_Region, and SHALL render the Below_Region between the Body and the footer region.
2. WHEN the app gives no content for the slot, THE Shell SHALL render no Below_Region.
3. THE Below_Region SHALL hold no app text from the Shell.
4. WHILE the active tab is the Check_Tab, THE Trade_App SHALL place the Results, Charges, Break-even and Edge check sections in the Below_Region, in that order, with each section keeping its existing heading, content and `aria-labelledby`.
5. WHILE the active tab is not the Check_Tab, THE Trade_App SHALL hide those four sections, as it does today.
6. THE Check_Tab Card SHALL keep the warnings, the tiles, the price ladder and the Checks list.
7. THE Card and THE Stage SHALL differ in height by no more than the height of one tile row at a laptop width. This is a hand check item and is not verifiable without running the app.
8. WHEN the window is 360px wide, THE Below_Region SHALL stay in one column with no sideways scrolling.
9. THE Below_Region SHALL reach its layout by CSS with no `order` rule and no `-reverse` direction, and SHALL keep the Learn panel before the four sections in document order.
10. IF the Shell change needs a change to the runtime export list of `skeleton/react`, THEN THE Implementer SHALL follow Requirement 2 criterion 1.

### Requirement 72: Tombstone grid

**User Story:** As a trade checker user, I want fired warnings in an even grid, so that no stone sits alone on a row.

#### Acceptance Criteria

1. THE `.trade-tombstones` list SHALL lay out its stones as a grid.
2. WHERE the Card is wide enough for three stones, THE grid SHALL use three columns, chosen by a container query on the Card or an equivalent rule.
3. WHILE the Card is narrower than the three-column width and wider than the narrow width, THE grid SHALL use two columns, and WHEN the number of stones is odd, THE last stone SHALL sit alone on its row at the width of one column, centred in the row, and SHALL NOT span both columns. Changed in task 9.51: this replaces the span rule of task 9.45 (the last stone spanning both columns).
4. WHILE the Card is at the narrow width, THE grid SHALL use one column.
5. WHEN more than one warning has fired, THE grid SHALL leave no single stone alone on a row at a laptop width, apart from a last stone that sits alone on its row at the width of one column and centred, in the two-column and in the three-column layout, and SHALL NOT span the row. Changed in task 9.51: this replaces "apart from a last stone that spans the row".
6. THE grid SHALL use no `order` rule and no `-reverse` direction.
7. THE stone text, the state mark, the shape marks and the Tombstone class names SHALL stay as they are.
8. THE test suite SHALL read `apps/trade-checker/ui/trade-checker.css` and check the grid display, the column counts and the width and centring of a last stone that is alone on its row, with a worked example in a comment. Changed in task 9.51: the worked example replaces "five stones in two columns fill two rows of two and one spanning row". The new example reads: in two columns, five stones fill two rows of two, and the fifth sits alone in the third row at the width of one column, centred. In three columns, four stones fill one row of three, and the fourth sits alone in the second row, one column wide and centred. In three columns, five stones leave two stones on the second row, so no stone is alone and no rule applies.
9. THE only Existing_Test that SHALL change for task 9.51 is `tests/trade-checker/ui-tombstone-grid.test.ts`: the case "uses container queries for two and three columns and spans the odd last stone" asserts `:last-child:nth-child(odd) { grid-column: 1 / -1 }`, which the new rule replaces, and its comment about the spanning fifth stone changes to the worked example of criterion 8. The cases "lays the list out as a grid with one column as the base", "keeps no fixed flex or 13rem width on .trade-tombstone", "makes the Card a size container" and "uses no order rule and no -reverse direction in the grid rules" SHALL stay unchanged. This is an Appearance_Only_Test change under Requirement 69 criterion 1, and the task SHALL name the assertion and the reason.

### Requirement 73: Price ladder columns

**User Story:** As a trade checker user, I want the price levels in aligned columns, so that I can compare them at a glance.

#### Acceptance Criteria

1. THE price ladder SHALL show each rung in three columns: name, price, and result after costs.
2. THE price ladder SHALL use the same column template on every rung.
3. THE price column and THE result column SHALL be right-aligned and SHALL use tabular digits. In the narrow layout (criterion 9), WHEN the result sits on its own line, THE result SHALL instead be left-aligned and SHALL start at the same left edge as the rung name, with no padding or margin offset; THE price SHALL stay right-aligned. The wide layout is unchanged.
4. THE price ladder SHALL add no glyph.
5. THE price ladder SHALL keep every number, the rung order and every text unchanged. Changed in group 11: the ladder list moves behind a Details button under the Price_Chart (Requirement 138), and criterion 7 (ladder above the Checks list) is overridden by Requirement 139.
6. THE test suite SHALL check in the CSS text that each rung sets the shared column template, the right alignment and tabular digits.
7. THE Check_Tab Card SHALL place the price ladder above the Checks list, each using the full Card width, one under the other. This replaces the earlier side-by-side placement of the ladder next to the Checks list (Requirement 26). The DOM order stays the same, and the placement SHALL use no `order` and no `-reverse`.
8. THE ladder columns SHALL have no fixed track widths. The columns SHALL be sized by content and shared by all rungs (for example by CSS subgrid), so that they line up on every rung and grow to fit large values.
9. THE ladder SHALL keep every value (currency symbol and number) on one line, and WHEN the Card is too narrow for the result beside the price (for example at 360px), THE result SHALL move to its own line under the price by grid placement, left-aligned with the rung name (criterion 3). No value SHALL split, overflow or overlap another element, for amounts up to 10000000.00.
10. THE test suite SHALL check in the CSS text the stacked placement, the absence of fixed track widths, the shared alignment, the no-wrap values, the narrow-width rule, and the absence of `order` and `-reverse`.

### Requirement 74: Checks list columns and marks

**User Story:** As a trade checker user, I want the five checks in aligned columns with a clear pass or fail mark, so that I see which checks failed.

#### Acceptance Criteria

1. THE Checks list SHALL show each row in three columns: name, "value / limit", and the pass or fail mark, with the same column template on every row.
2. THE "value / limit" column SHALL be right-aligned and SHALL use tabular digits.
3. THE pass or fail mark SHALL keep its existing text and SHALL add a decorative shape glyph, drawn by CSS in an empty span with `aria-hidden="true"`.
4. THE pass shape and THE fail shape SHALL differ in form, so that the state does not show by colour alone.
5. THE glyph span SHALL follow Requirement 60 criteria 1, 2 and 6.
6. THE `textContent` of each row and the class string `trade-check trade-check-<id>` SHALL stay exactly as they are today. Changed in group 17: the row has two labelled columns and a sentence, so the combined "value / limit" `textContent` changes (Requirement 192); the class string, the glyph and the Pass and Fail words stay.
7. THE accessible name of each row SHALL hold no glyph character.
8. THE test suite SHALL check that each row has one empty `aria-hidden` glyph span, that the row `textContent` and class string are unchanged, and that the CSS draws a different shape for pass and for fail.
9. THE three columns (name, "value / limit", mark) SHALL stay on one line in every row at every width, including 360px. Only the name column takes the free width (`minmax(0, 1fr)`) and MAY wrap its text; the other two columns are `max-content`. No narrow-width rule or container query SHALL move the mark to another line, and the Checks list SHALL have no second track template.
10. THE mark text and its glyph SHALL be coloured with `var(--hh-color-wrong)` for Fail and `var(--hh-color-correct)` for Pass, and the glyph SHALL draw with `currentColor` taken from that variable. The Checks list block SHALL add no new colour value. The name and "value / limit" text colour SHALL stay as it is. Colour only adds to the shape and the text (criterion 4).
11. THE test suite SHALL check in the CSS text that no narrow-width rule moves the mark, the three tracks, the mark colour variables, and that the Checks list block holds no colour literal.

### Requirement 75: Assumptions button width

**User Story:** As a trade checker user, I want the Assumptions button to line up with the "Your trade" box, so that the Stage looks tidy.

#### Acceptance Criteria

1. THE "Assumptions (M)" button SHALL have the same outer width as the "Your trade" fieldset box at every window width from 360px to 1400px.
2. THE first task for this requirement SHALL find the cause of the width difference, which is not verified from the code (the button is `display: block; width: 100%` in a wrapper outside the fieldset), and SHALL state the cause in the task text.
3. THE fix SHALL change CSS only, and SHALL change no number, text or palette value.
4. THE test suite SHALL read the CSS text and check the rules that give the button and the fieldset the same box model and the same outer width.
5. THE hand check SHALL confirm at 360px, 768px and a laptop width that the two edges line up. This is not verifiable without running the app.

### Requirement 76: Values never split across lines

**User Story:** As a trade checker user on a phone, I want a sign, a currency symbol, a number and a unit to stay together on one line, so that I never read "-" on one line and "₹18.01" on the next.

#### Acceptance Criteria

1. THE first task for this requirement (task 9.49) SHALL reproduce the break at a window width of 360px for the Edge check average (`.trade-edge-value` in `apps/trade-checker/ui/edge-panel.tsx`, where the sign, the currency symbol and the number are separate elements), and SHALL state in the task text the cause found in the code.
2. THE Trade_UI SHALL keep every money value, percent value and R value on one line, so that the sign, the currency symbol, the number and the unit of one value never fall on two lines. THIS applies to every such value that the Trade_UI shows, including the Edge check average, the tiles, the price ladder, the Checks list, the charges tables, the warning texts and the Simulate tiles and figures.
3. THE allowed approach SHALL be CSS in the Trade_UI stylesheets: `white-space: nowrap` on the element that holds the whole value, or an inline-flex or inline-block wrapper that keeps the parts together. THE Trade_UI MAY add a wrapper element around the parts of a value only where no existing element holds the whole value, and the wrapper SHALL keep every existing class name on the elements it wraps.
4. THE fix SHALL NOT change any `textContent`, any accessible name, any Catalogue key or any Catalogue text. THE fix SHALL NOT insert a non-breaking space or any other character into the text, because existing tests read the `textContent` of these values.
5. THE fix SHALL change no value, no rounding, no formula, no sign rule and no file under `apps/trade-checker/src`.
6. THE value group SHALL still let a long sentence around the value wrap normally, so that only the value is kept together and no label or sentence is forced onto one line.
7. THE test suite SHALL add a CSS-text test that reads `apps/trade-checker/ui/trade-checker.css` and checks that the rule for the element holding each value kind (money, percent, R) sets the no-break rule. THE test suite SHALL also add a render test of the Edge check at the 360px case. THE render test SHALL check that the sign, the symbol and the number sit in one element that carries the no-break rule, with a hand-worked example in a comment: with an average result of -18.01 in the India profile, the parts are the sign "-", the symbol "₹" and the number "18.01", and the three parts must stay on one line as "-₹18.01", so that the wrap point falls before the whole value and never inside it.
8. THE tests `tests/trade-checker/ui-edge.test.tsx`, `tests/trade-checker/ui-market-toggle.test.tsx` and `tests/trade-checker/ui-inputs.test.tsx` SHALL pass unchanged. Changed in group 10: `ui-market-toggle.test.tsx` changes one assertion, the weight check from bold to 600 (Requirement 119 criterion 4); `ui-edge.test.tsx` and `ui-inputs.test.tsx` stay unchanged. IF another Existing_Test fails because of the new wrapper, THEN THE task SHALL follow Requirement 2 criterion 1 and Requirement 69 criterion 2, naming the test and the assertion.
9. THE hand check SHALL confirm at 360px, in English and in Bengali, that no value splits. This is not verifiable without running the app.

### Requirement 77: Each charge source named once in the footer

**User Story:** As an India trade checker user, I want each organisation named once in the footer, so that the line reads "Charge sources: Zerodha, NSE." and not "Zerodha, NSE and Zerodha, NSE."

#### Acceptance Criteria

0. APPROVED DECISION (user). The cause is in the rate data: the `source` strings in `apps/trade-checker/fees/rates` include "NSE and Zerodha" next to "Zerodha" and "NSE" (and "NSE (equity delivery stamp duty)" for the India ETF stamp duty), and `sourcesFor` compares whole strings, so the line reads like "Zerodha, NSE and Zerodha, NSE". THE user approved a display-only fix in `sourcesFor` (`apps/trade-checker/ui/trade-footer.tsx`): turn each `source` string into organisation names by splitting on " and ", dropping a trailing bracketed note, trimming, removing repeats, and keeping the order of first appearance. No fee data file changes. `notesFor` keeps its behaviour.
1. THE first task for this requirement (task 9.50) found the cause of the repeated names (see criterion 0) before any fix was made. THE places that were checked are: `sourcesFor` in `apps/trade-checker/ui/trade-footer.tsx` (it claims each name once); the key `trade.footer.sources` ("Charge sources: {sources}.") in `apps/trade-checker/i18n/en.json` and `apps/trade-checker/i18n/bn.json`; the way the list is joined (a list formatter, or a join that yields "A, B and A, B"); whether the sources string is built twice or the placeholder is filled with an already-joined value; the code that renders `TradeFooter` and its `statements` slot in `apps/trade-checker/ui`; and the `source` names of the entries in the rate data (`apps/trade-checker/fees/rates`), which are read and never changed.
2. THE Trade_UI SHALL show each organisation of the sources line once, in English and in Bengali, for each of the three profiles.
3. THE fix SHALL change only `apps/trade-checker/ui/trade-footer.tsx` (and new test files) and, only if the cause is a wrong placeholder or wording in a Catalogue entry, the matching key in `apps/trade-checker/i18n`. THE fix SHALL change no fee data file, no engine logic and no file under `apps/trade-checker/src`.
4. THE cause sits in the fee data (criterion 0), but the user approved a display-only fix in the Trade_UI, so the fee data stays unchanged and Requirement 42 criterion 1 and Requirement 58 criterion 4 are kept. IF a change to a fee data file or to engine logic would be needed, THEN THE Implementer SHALL stop and report, following Requirement 2 criterion 1. THE test checks that each organisation name appears once and that the old repeated line and the new line differ as stated (India: "Zerodha, NSE and Zerodha, NSE (equity delivery stamp duty)" style repeats become "Zerodha, NSE").
5. THE fix SHALL keep the SEC and FINRA sources of the US profile, the model note of Requirement 58 criterion 2, the date checked and "Not investment advice" as they are, and SHALL keep `tests/trade-checker/ui-charges-footer.test.tsx`, `tests/trade-checker/ui-sim-footer.test.tsx` and the footer tests of Requirement 58 criterion 5 passing without change.
6. IF a Bengali entry is changed, THEN THE entry SHALL stay a Needs_Review_Entry and SHALL be written through the editor tool only, in UTF-8 with no byte-order mark.
7. THE test suite SHALL add a test that renders the footer for each India profile, in English and in Bengali, and checks that each organisation name of the sources line appears exactly once in the footer text, with a hand-worked example in a comment: for an India profile whose linked sources are Zerodha and NSE, the sources line is "Charge sources: Zerodha, NSE." and the count of "Zerodha" in that line is 1 and the count of "NSE" is 1.

### Requirement 78: Assumptions list height in two columns

**User Story:** As a trade checker user on a laptop, I want the open assumptions list to scroll inside its own box when the two columns sit side by side, so that the Stage does not grow far taller than the Card and leave a large empty space on the right.

#### Acceptance Criteria

1. THE first task for this requirement (task 9.52) SHALL read `skeleton/shell.css`, SHALL state in the task text the width at which the Shell puts the Stage and the Card side by side, and SHALL confirm from the code that the open assumptions block adds its full height to the Stage while the Card stays shorter.
2. WHILE the Stage and the Card sit side by side, THE open assumptions list SHALL have a maximum height of 24rem and SHALL scroll vertically inside its own box (`overflow-y: auto`).
3. WHILE the Stage and the Card are stacked in one column, THE open assumptions list SHALL keep its full height, with no maximum height and no overflow rule.
4. THE two-column rule SHALL use the same width as the one at which the Shell puts the columns side by side, as stated by task 9.52 from `skeleton/shell.css`, and SHALL NOT use a width that was guessed.
5. THE scrolling block SHALL have `tabindex="0"`, so that a keyboard user can focus it and scroll it with the arrow keys.
6. THE scrolling block SHALL have an accessible name taken from an existing Catalogue key (`aria-labelledby` or `aria-label`), and THE fix SHALL add no new Catalogue key and no new text.
7. THE scrolling block SHALL look scrollable, through a visible border together with an inset shadow, or a thin visible scrollbar, built only from existing `--hh-*` tokens. THE fix SHALL add no new palette value.
8. THE open assumptions list SHALL stay directly under its "Assumptions (M)" button inside the Stage, at the position set by task 9.43.
9. THE fix SHALL change CSS in `apps/trade-checker/ui/trade-checker.css` and the block element in `apps/trade-checker/ui/trade-app.tsx` only, and SHALL change no text, no Catalogue entry, no rate data and no palette value.
10. THE fix SHALL use no `order` rule and no `-reverse` direction.
11. THE test suite SHALL add a CSS-text test over `apps/trade-checker/ui/trade-checker.css` that checks the maximum height of 24rem and `overflow-y: auto` sit inside the side-by-side rule only, and sit in no rule outside it.
12. THE test suite SHALL add a render test that checks the scrolling block has `tabindex` 0 and an accessible name, that the `aria-controls` of the Assumptions button still equals the block id, and that the block is closed on load.
13. THE tests SHALL change no Existing_Test, except an Appearance_Only_Test under Requirement 69. IF any other Existing_Test must change, THEN THE task SHALL stop and report the test, the assertion and the reason, following Requirement 2 criterion 1 and Requirement 69 criterion 2.
14. THE hand check SHALL confirm at 360px, 768px, a laptop width and 1440px that the open list scrolls inside a box of about 24rem in the side-by-side layout, that the Stage and the Card end at nearly the same height, and that the stacked layouts show the full list. This is not verifiable without running the app.

### Requirement 79: Narrow-screen tab bar and Trade footer alignment

**User Story:** As a trade checker user on a phone, I want every tab to stay inside the tab bar and the footer text to line up on the left, so that the "Check" tab does not stick out and "Not investment advice" does not sit alone at the right.

#### Acceptance Criteria

1. WHEN the viewport is 360px wide, in English and in Bengali, THE Trade tab bar SHALL keep every tab, including "Check", fully inside the border of the bar, also when the tabs wrap onto two lines.
2. WHEN the tabs fit on one line, THE tab bar SHALL look the same as before this change. Changed in group 10: Requirement 90 sets the bar radius to 0.875rem (the 1.75rem radius is replaced) and the selected-tab weight to 600. Changed in group 9: Requirement 82 adds width rules to `.trade-tabs` in the same file. The bar is now only as wide as its tabs, so the empty gap after the last tab goes. The left edge and the tabs do not change.
3. THE task SHALL verify the cause before the fix. The suspected cause: a fully rounded corner (a very large `border-radius`, such as 999px or 9999px, or a pill radius) on the bar grows with the bar's height, so when the bar wraps to two lines the rounded top-left corner cuts into the first tab. THE task SHALL state the verified cause, or the corrected one, in its report before changing CSS.
4. IF the tab bar CSS is shared (in skeleton CSS used by Physics), THEN THE Physics tab bar or equivalent SHALL be checked, SHALL also be correct at 360px in English and in Bengali, and SHALL keep its one-line look.
5. WHILE the viewport is narrower than 40rem, THE "Not investment advice" text of the Trade footer SHALL start at the same left edge as the other footer lines, and SHALL NOT sit alone at the right. Changed in group 9: this now holds at every width, with no 40rem limit (Requirement 81 criterion 1).
6. WHILE the viewport is 40rem or wider, THE Trade footer layout SHALL stay unchanged. Changed in group 9: replaced by Requirement 81 criterion 1. At 40rem and wider the "Not investment advice" text no longer sits at the right either.
7. THE change SHALL touch CSS only, SHALL add new tests only, and SHALL change no existing test, no text, no Catalogue entry, no palette value, no `order` rule and no `-reverse` direction. IF an existing test must change, THEN THE Implementer SHALL stop and report it (Requirement 2 criterion 1). Changed in group 9: this covers the tab bar corner only. Task 9.55 changes the footer CSS and one Catalogue entry under Requirement 81.
8. THE test suite SHALL add tests that read the CSS text and check the corner rule (the radius no longer grows with height, and the wrapped bar keeps the tabs inside) and the footer rule (inside a `max-width: 40rem` media query and nowhere outside it), with hand-worked comments. Changed in group 9: the footer rule is no longer checked inside a `max-width: 40rem` media query. Task 9.55 deletes the right-push rule and its 40rem reset (Requirement 81 criterion 1), and the new-test-only rule of criterion 7 does not stop it.
9. THE hand check SHALL confirm at 360px, 768px and a laptop width, in English and in Bengali, the tab bar on one line and on two lines, and the footer alignment. This is not verifiable without running the app.

### Requirement 80: Trade tab bar on one line and tabs that look like buttons

**User Story:** As a trade checker user on a phone, I want the three tabs on one line and each tab to look like a button, so that the bar is shorter and I can see that every tab can be pressed.

#### Acceptance Criteria

1. WHEN the viewport is 360px wide, in English, THE Trade tab bar SHALL show the three tabs "Check", "Learn" and "Simulate streaks" on one line, so that the bar is shorter. THE change SHALL reduce the side padding and the gaps first, and SHALL reduce the font size only if the tabs still do not fit.
2. THE tab text SHALL stay at least 14px, and each tab SHALL stay at least 44px tall.
3. WHEN the viewport is 360px wide, in Bengali, THE Trade tab bar SHALL also be checked. IF the Bengali labels cannot fit on one line within the limits of criterion 2, THEN THE labels MAY wrap onto more lines with every tab inside the bar (the Requirement 79 rule stays), and THE report SHALL say so.
4. Changed in group 11: the unselected tab has no border and a transparent background (Requirement 134). THE unselected Trade tab SHALL look like a separate button, with a visible outline and a background taken from theme colours (`--hh-*` tokens), following the Physics progress steps (`.hh-physics-steps__item`) where that fits. THE selected tab SHALL stay filled orange and SHALL look clearly different from the unselected tabs. Changed in group 10: Requirement 90 sets the selected-tab weight to 600 (it was bold) and the bar radius to 0.875rem. THE change SHALL add no numbers, arrows or ticks and SHALL change no label.
5. THE change SHALL touch only `apps/trade-checker/ui/trade-checker.css`, SHALL add new tests, and SHALL change no existing test, no Catalogue entry and no Catalogue text. IF an existing test must change, THEN THE Implementer SHALL stop and report it (Requirement 2 criterion 1). Changed in group 9: Requirement 82 adds width rules to `.trade-tabs` in the same file. This criterion still holds for that change.
6. THE test suite SHALL add CSS-text tests that check: a font size of at least 14px and a `min-height` of at least 44px on the tabs at 360px; a border and a background written as `var(--hh-...)` on the unselected tab; the selected tab rule kept; no `order` and no `-reverse`; and no colour literal in the new rules.
7. THE hand check SHALL confirm at 360px, in English and in Bengali, the one-line bar (or, for Bengali, the wrap inside the bar) and the button look. This is not verifiable without running the app.

### Requirement 81: Footer line without right push and a shorter Bengali Simulate tab label

**User Story:** As a trade checker user, I want "Not investment advice" to follow the other footer lines with the same gap, and I want the Bengali Simulate tab to fit on one line, so that the footer reads evenly and the three Bengali tabs sit on one line on a phone.

#### Acceptance Criteria

1. THE "Not investment advice" line of the Check_Tab footer (`.trade-footer-line`) and of the Simulate_Tab footer (`.trade-sim-footer-line`) in `apps/trade-checker/ui/trade-checker.css` SHALL, at every viewport width, follow the other footer lines with the same gap as the gap between those other lines. WHEN the line wraps, THE line SHALL start at the left edge. Changed in group 11: at 1440px "Not investment advice" sits at the right end of the first footer line (Requirement 142).
2. THE right-push rule (`margin-inline-start: auto` on `p:last-child` of the footer line) and the `max-width: 40rem` reset that undoes it SHALL be removed from `apps/trade-checker/ui/trade-checker.css`. THE existing flex gap SHALL space the lines.
3. THE Bengali text of `trade.tabs.simulate` SHALL change from "টানা লোকসানের সিমুলেশন" to "টানা লোকসান". THE entry SHALL stay a Needs_Review_Entry with the review flag "needs-review". THE text of `trade.app.section.simulator` SHALL stay "টানা লোকসানের সিমুলেশন". THE change SHALL alter the text of `trade.tabs.simulate` only and no other key, flag or file.
4. IF `trade.tabs.simulate` is used anywhere other than as the tab text, THEN THE Implementer SHALL stop part (b) of task 9.55 and report where.
5. THE three Bengali tabs SHALL be checked to fit on one line at 360px, reasoned from the CSS and measured where a measurement is possible. THE change SHALL alter no font size and SHALL keep the limits of Requirement 80 criterion 2.
6. THE Implementer SHALL write `apps/trade-checker/i18n/bn.json` through the editor tool only, in UTF-8 with no byte-order mark and with no scripted or regular-expression rewrite.
7. WHERE an existing test must change for criteria 1 and 2, THE change SHALL be limited to assertions that require the right-push rule or the `max-width: 40rem` footer reset, or that find a CSS block through that reset (Requirement 69, Appearance_Only_Test). WHERE an existing test must change for criterion 3, THE change SHALL be limited to assertions that spell out the old Bengali label. THE task report SHALL list each changed assertion before and after. IF any other existing test must change, THEN THE Implementer SHALL stop and report it (Requirement 2 criterion 1).
8. THE test suite SHALL add new test files that check the footer lines carry no `margin-inline-start: auto` and no `max-width: 40rem` footer reset, and that `trade.tabs.simulate` reads "টানা লোকসান" with the flag "needs-review" while `trade.app.section.simulator` still reads "টানা লোকসানের সিমুলেশন", with hand-worked comments.
9. THE hand check SHALL confirm at 360px, 768px and a laptop width, in English and in Bengali, the footer spacing and the Bengali tab bar on one line. This is not verifiable without running the app.

### Requirement 82: Trade tab bar is only as wide as its tabs

**User Story:** As a trade checker user, I want the tab bar to be only as wide as its three tabs, so that no empty gap sits after the last tab.

#### Acceptance Criteria

1. THE `.trade-tabs` bar SHALL, at every viewport width, be only as wide as its tabs plus its own padding and border (border-box), and SHALL NOT be wider than the screen or its container (`max-width: 100%`).
2. THE bar SHALL NOT move. Below 90rem its left edge SHALL stay where it is. At 90rem and wider the centred position of the nav SHALL stay.
3. IF the tabs wrap on a very narrow screen, THEN THE bar SHALL keep every tab inside it (Requirement 79 criterion 1 stays).
4. THE change SHALL alter no label, no font size and no tab padding. THE tab `min-height` of 44px and the 14px floor SHALL stay.
5. THE task report SHALL state the verified cause, read from code. `.hh-shell__nav` in `skeleton/shell.css` has `flex: 1 1 auto`, so in the wrapping header the nav grows to the full free width of its row. Below 90rem the nav sits on a row of its own at 360px in English and in Bengali, and at tablet width in Bengali. `.trade-tabs` is `display: flex` (block-level) with auto width and no `box-sizing`, so the bar fills the nav. The bar is then wider than its three tabs and leaves an empty gap after the last tab.
6. THE change SHALL edit only `apps/trade-checker/ui/trade-checker.css`, on the `.trade-tabs` rule: `width: fit-content; max-width: 100%; box-sizing: border-box;`. `skeleton/shell.css` SHALL NOT be edited. THE change SHALL add new test files, and SHALL change no existing test except the one Appearance_Only_Test exception named in Requirement 69 criterion 4 (`tests/ui-shell-css.test.ts`, `.trade-tabs` `width` and `max-width` in the wrapping test), no Catalogue entry, no palette value, no `order` rule and no `-reverse` direction. IF an existing test must change, THEN THE Implementer SHALL stop and report it (Requirement 2 criterion 1).
7. THE test suite SHALL add CSS-text tests with hand-worked comments that check the three declarations on `.trade-tabs`, and that `skeleton/shell.css` is unchanged in `.hh-shell__nav`. Example: three tabs 6rem, 5rem and 9rem wide, two gaps of 0.5rem, padding 0.25rem on two sides, border 1px on two sides. The bar is 20rem + 1rem + 0.5rem + 2px, not the 40rem of the nav.
8. THE hand check SHALL confirm at 360px and at tablet width, in English and in Bengali, and at 1440px, that the bar ends at its last tab. This is not verifiable without running the app.

### Group 10 introduction note: visual match to the mockups

Group 10 (Requirements 83 to 121) brings the look of the shared Shell and of three screens (Physics Practise, Trade Check, Trade Simulate) close to the Mockup_Sources. It changes layout and look only. Each requirement holds one concern, in this order: shared look (83 to 91), shared scenery (92 to 97), Physics Practise (98 to 107), Trade Check (108 to 113), Trade Simulate (114 to 117). Requirement 118 is withdrawn and is not built. A task for one requirement can stop after that requirement and leave a working app.

**Evidence limit.** The criteria come from reading the Mockup_Sources, the code and the Current_Screenshots. The running apps were not compared pixel by pixel, so every criterion that depends on how the page looks carries a CSS-text or markup test or a hand check item.

**Settled decisions that override the Mockup_Sources.**

- Group 10 adds no feature, no number, no text and no logic. The Mockup_Sources show an account-over-time chart, deepest-drop tiles, a Runs input, R figures for win and loss size, a "Half the runs" line, an advice sentence in the verdict body, a right-pushed "Not investment advice" and the Level_Chart price drawing. None of these is built. Requirements 28, 29, 30, 42 and 81 stay in force. Changed in group 13: the account-over-time chart, the deepest-drop tiles and a risk row are built (Requirements 151, 152 and 154), and Requirements 28, 29, 30 and 42 carry a note of the change. The Runs input, the "Half the runs" line and the R figures stay unbuilt.
- Every current control keeps its element and its type. Unselected tabs stay outlined. The words Pass and Fail stay.
- "Not investment advice" follows the other footer lines (Requirement 81).
- The current four bats stay (Requirements 15 and 48). The Mockup_Sources show five bats that flap.
- Both languages, the 360px layout, Reduced_Motion and the contrast rules of Requirement 5 stay.
- Text in the Mockup_Sources that the apps do not show today is not added.
- The user decided to skip the price level chart. The current price ladder (Requirement 73) and its tests stay as they are.
- Panel borders and stage borders keep the mockup values and are decoration, not information (see Requirement 5 criterion 6 and Requirement 85 criterion 4).

**Open items.** Criteria that override an earlier requirement say so in their own text, so that each can be removed on its own: Requirement 85 criterion 5, Requirement 86 criterion 3 (the page glow only), Requirement 96 criterion 5 and Requirement 103 criterion 5 (the Physics Practise Card only). Changed in group 10: Requirement 4 criteria 1, 8 and 10, Requirement 5 criterion 6, Requirement 13 criteria 4 and 5, Requirement 18 criterion 2, Requirement 40 criterion 4 and Requirement 46 criterion 5 are altered only by the criteria named here.

### Group 10, shared look

### Requirement 83: Limits of group 10

**User Story:** As a maintainer, I want group 10 limited to look and layout, so that the maths, the text and the controls stay as they are.

#### Acceptance Criteria

1. THE Group_10 work SHALL change layout and look only, and SHALL add no feature, no number, no sentence and no logic.
2. THE Group_10 work SHALL keep every current control as the same element with the same type.
3. THE Group_10 work SHALL write every size in rem, em or a Theme_Token, using 16px to the rem for each Mockup_Value given in px.
4. THE Group_10 work SHALL write every colour as a `var(--hh-...)` reference outside the rule that defines the Theme_Tokens, and SHALL add no inline `style` attribute.
5. THE Group_10 work SHALL treat the Current_Screenshots as a record of today and never as a target.
6. THE Group_10 work SHALL change no file under `apps/trade-checker/src`, no Physics formula module and no Protected_File. Changed in group 13: this limit holds for group 10 only (Requirement 150).
7. WHEN a task of Group_10 is complete, THE full test suite SHALL pass with only the changes that Requirement 119 lists, THE typecheck SHALL report no error, and the task text SHALL say so.
8. THE Group_10 work SHALL add no dependency.

### Requirement 84: Self-hosted fonts

**User Story:** As a learner, I want the two fonts of the mockups served from the app itself, so that the page loads no font from a network host.

#### Acceptance Criteria

1. THE apps SHALL load Inter at the weights 400, 500 and 600 and Space Grotesk at the weights 500, 600 and 700 from the existing `@fontsource` packages, imported in each app entry file.
2. THE apps SHALL make no network request for a font, and the page SHALL carry no `<link>` to a font host and no `@import` of a font host.
3. THE heading font variable SHALL name Space Grotesk and THE body font variable SHALL name Inter, each with the existing fallback stack that has a Bengali-capable family and a generic family.
4. THE Space Grotesk face SHALL apply to the app name, the tile figures, the verdict headline and the question, and THE Inter face SHALL apply to every other text.
5. THE test suite SHALL read each app entry file and `index.html` and check the weights of criterion 1 and the absence of a font host address.

### Requirement 85: Mockup colour tokens

**User Story:** As a learner, I want the colours of the mockups, so that the apps look like the design.

#### Acceptance Criteria

1. THE Theme_Tokens SHALL carry these Mockup_Values: page background `#120e1c`, page glow `#221a35`, text `#ece6f5`, muted text `#b6a9cc`, faint text `#8f83a8`, panel `#1c1530`, panel border `#2f2547`, stage panel `#0b0813`, stage border `#2a2140`, control border `#706390`, control text `#cfc4e2`, field background `#120e1c`, chip background `#2a2140`, button text `#1a1208`, selected tint `rgba(255,154,60,.15)` with text `#ffd0a0`, wrong text `#ff8f7a`, warm text `#ffb066`, wrong box `#2a1414` with border `#5a2620` and text `#ffb3a6`.
2. THE Theme_Tokens SHALL keep the primary orange `#ff9a3c`, the correct colour `#7ee0b5` and the wrong colour `#ff6b5b` as they are.
3. THE token values SHALL live in the places that define the palette today, with no further copy.
4. THE Redesign SHALL keep every contrast ratio of Requirement 5 for each text pair and each information-carrying border that the new values form, and IF a Mockup_Value fails a ratio, THEN THE Implementer SHALL follow Requirement 2 criterion 1. THE control border SHALL be checked at 3 to 1 against the field, the panel, `#17112a` and the stage panel. THE panel border and THE stage border are decoration (Requirement 5 criterion 6) and SHALL NOT be checked at 3 to 1, and THE new contrast test SHALL state their ratios without failing on them.
5. THIS requirement overrides Requirement 4 criteria 1 and 10 for the values of criterion 1.
6. THE contrast tests SHALL compute each ratio of criterion 4 from the six-digit hexadecimal values with the WCAG 2.x formula and include one hand-worked example in a comment.

### Requirement 86: Page background

**User Story:** As a learner, I want the dark page with a soft glow, so that the page matches the mockups.

#### Acceptance Criteria

1. THE page background SHALL fill the window at every size and SHALL use the page background token.
2. THE page SHALL show a soft glow of the page glow token, centred at 30% across and 20% down on the Physics_App and at 70% across and 10% down on the Trade_App, fading out by 60% of the radius.
3. THE glow SHALL be an elliptical radial gradient on the page background, and THIS criterion overrides Requirement 4 criterion 8 for the page background only.
4. THE page text colour SHALL be the text token.
5. THE test suite SHALL read the CSS text and check the background token, the glow positions and that the background covers the window.

### Requirement 87: Page width and spacing

**User Story:** As a learner, I want the same page width and gaps as the mockups, so that the layout has the same rhythm.

#### Acceptance Criteria

1. THE Shell content column SHALL be at most 86rem (1376px) wide and centred.
2. THE page SHALL have a block padding of 1.5rem and a side padding of 2rem at 1440px, and THE side padding SHALL shrink to the existing small-screen value below 40rem.
3. THE Shell SHALL put a gap of 1.25rem between the Header, the Body and the footer.
4. THE Body SHALL put a gap of 1.5rem between the Stage and the Card, and the two columns SHALL stretch to the same height.
5. THE Stage SHALL take the flex basis of 35rem on the Physics_App and 23.75rem on the Trade_App Check_Tab and Simulate_Tab, and THE Card SHALL take about twice the Trade Stage share on the Trade_App, as the Mockup_Sources show.
6. WHEN the window is 360px wide, THE Shell SHALL show every region without sideways scrolling.
7. THE test suite SHALL read the CSS text of `skeleton/shell.css` and check the column width, the gaps and the flex bases.

### Requirement 88: Panels, borders and corner radius

**User Story:** As a learner, I want panels with the corners and borders of the mockups, so that the boxes look the same.

#### Acceptance Criteria

1. THE Stage panel and THE Card panel SHALL have a corner radius of 1.25rem (20px), a 1px border, a padding of 1.5rem (1.75rem for the Physics Card) and an inner gap of 1.125rem to 1.25rem.
2. THE Tile, THE checks panel and THE histogram panel SHALL have a corner radius of 1rem (16px).
3. THE inner boxes (misconception box, hint box, status box) SHALL have a corner radius of 0.875rem (14px).
4. THE fields, the buttons and the toggle buttons SHALL have a corner radius of 0.625rem (10px), and THE large buttons and answer fields SHALL have 0.75rem (12px).
5. THE Physics Stage panel SHALL use the stage panel token and stage border token, and every other panel SHALL use the panel token and panel border token.
6. THE Physics Stage panel SHALL carry an inner shadow of 140px blur and 40px spread at 85% black, drawn on a decoration element that ignores pointer events and is hidden from assistive technology.
7. THE thin border width SHALL be a new Theme_Token, `--hh-border-thin` of 1px, that the group 10 panels, tiles and fields read, and `--hh-border-width` SHALL stay 2px, so that the existing border-width tests and the pinned unselected tab and hint-box borders stay unchanged.
8. THE test suite SHALL read the CSS text and check each radius, border width and padding.

### Requirement 89: Header

**User Story:** As a learner, I want the header of the mockups, so that the name, the moon and the controls sit in one row.

#### Acceptance Criteria

1. THE Header SHALL show the pumpkin icon at 2.25rem (36px), then the app name in the heading font at 1.375rem (22px) and weight 700, then the subtitle at 0.8125rem (13px) in the muted token.
2. THE Header SHALL keep one `h1`, the existing subtitle text and the existing Header_Moon cell.
3. THE Header_Moon SHALL be 5.5rem (88px) square and its crescent SHALL be `#57516a`, tilted 20 degrees to the left.
4. THE Header SHALL sit in one row from 90rem and wrap by Requirement 49 below that width.
5. THE Header SHALL leave a gap of 1rem between its cells.
6. THE test suite SHALL read the CSS text and check the sizes, the weight and the gap.

### Requirement 90: Tabs

**User Story:** As a trade checker user, I want the tab bar of the mockups, so that the three views look like one control.

#### Acceptance Criteria

1. THE `.trade-tabs` bar SHALL have a padding of 0.25rem, a corner radius of 0.875rem (14px), the panel token as background and the panel border token as a 1px border.
2. THE selected tab SHALL be filled with the primary orange, SHALL use the button text token, weight 600 and size 0.9375rem (15px), and SHALL have a corner radius of 0.625rem. Changed in group 10: the selected tab keeps `--hh-color-on-primary` as its text colour.
3. THE unselected tab SHALL stay outlined with a border and a background from tokens, weight 500, the control text token, and the same radius, and SHALL NOT be borderless.
4. FROM 40rem, THE tab padding SHALL be 0 1.375rem (22px), and BELOW 40rem THE existing padding of Requirement 80 SHALL stay.
5. THE tab height SHALL stay at least 44px and the tab text SHALL stay at least 14px.
6. THE test suite SHALL read the CSS text and check the values, with a hand-worked fit example in a comment.

### Requirement 91: Language and market buttons

**User Story:** As a learner, I want the toggle buttons of the mockups, so that the active choice is clear.

#### Acceptance Criteria

1. THE language buttons and the market buttons SHALL be 44px tall, with a padding of 0 1rem, a corner radius of 0.625rem and a gap of 0.375rem between buttons.
2. THE selected button SHALL have a 1px primary border, the selected tint as background, the selected text token, weight 600 and size 0.875rem (14px).
3. THE unselected button SHALL have a 1px control border, a transparent background, the control text token and weight 500.
4. THE selected state SHALL keep its mark and its `aria-pressed` or `aria-current` value as today.
5. THE test suite SHALL read the CSS text and check the values. Changed in group 10: the weight check in `tests/trade-checker/ui-market-toggle.test.tsx` changes from bold to 600 (Requirement 119 criterion 4).

### Group 10, shared scenery

**Group 10 correction (scenery from the mockup SVG).** The scenery of both apps is now the artwork of the mockups: one `<svg>` with viewBox "0 0 1440 300" for Physics and one for Trade, stored as two committed asset files and shown on the Scene_Strip (Requirement 92 criteria 8 to 14). THE drawing of every part in Requirements 92 to 97 (hills, ground, mist, trees, gravestones, fence, pumpkins, house) therefore comes from that file, and the old per-part drawing criteria are superseded. THE superseded criteria keep their text below so that the history stays readable, each marked "Superseded (group 10 correction)". THE moon, the cobwebs and the bats do not change.

### Requirement 92: Scene base and ground mist

**User Story:** As a learner, I want the hills, the ground and the mist of the mockups along the bottom, so that the scene looks the same.

#### Acceptance Criteria

1. Superseded (group 10 correction) in its height: the height now follows the 1440:300 ratio (criterion 11). THE Scene_Strip SHALL be 18.75rem (300px) tall and pinned to the bottom edge, as Requirement 46 states.
2. Superseded (group 10 correction). THE Scene_Strip SHALL draw a far hill `#1a1329`, a near hill `#0f0a1a` and a ground band `#07050c`, over a faint orange sky tint that fades in from the top of the strip.
3. Superseded (group 10 correction) for the mist layers and their removal from the backdrop (criterion 12); the cobweb sentence stays in force (criterion 14). THE Scene_Strip SHALL draw ground mist in two layers: one between the far and near hill and one near the ground, each a blurred pale ellipse. THESE two layers SHALL replace the old wave mist, which leaves `skeleton/theme.css` together with its drift on the backdrop. THE backdrop in `skeleton/theme.css` SHALL keep two cobweb images, and each app SHALL show one: top left on the Physics_App and top right on the Trade_App.
4. Superseded (group 10 correction): the fog drift now lives inside the asset files (criterion 9). THE two mist layers SHALL drift sideways with the existing drift animation, SHALL differ in duration and direction, and SHALL stop under Reduced_Motion.
5. Superseded (group 10 correction): the asset files replace the part images (criteria 8 and 11 to 13). THE parts SHALL be original SVG data images on empty elements, with no text node, hidden from assistive technology, ignoring pointer events and behind the Body.
6. Superseded (group 10 correction). THE soft glow and gradient of the parts SHALL follow Requirement 47 criterion 1.
7. Superseded (group 10 correction) except its cobweb check, which stays (criterion 14); the new test is in criterion 15. THE test suite SHALL read the CSS text and check the part colours, the drift and its reduced-motion off rule. THE test SHALL also read `skeleton/theme.css` and check that the backdrop rule holds no mist image and no `repeat-x`, and that each app sheet shows one cobweb.

8. THE files `skeleton/assets/scene-physics.svg` and `skeleton/assets/scene-trade.svg` SHALL be the committed source assets of the scenery, each the one `<svg>` drawing with viewBox "0 0 1440 300". THE repo SHALL NOT depend on the `design-ref` folder or on any build script for them.
9. THE two asset files SHALL each hold: the `xmlns` attribute, no outer `style` attribute, the two RIP elements as paths and not as `<text>`, and the fog drift CSS inside the SVG with a `prefers-reduced-motion` off rule.
10. THE two asset files SHALL be UTF-8 with no byte-order mark.
11. THE Scene_Strip (`.hh-scene` in `skeleton/shell.css`; the house modifier selects the Physics file) SHALL show the asset file at the full width of the window, pinned to the bottom edge, with a height set by the 1440:300 ratio at every window width, so that the drawing is neither cropped nor stretched.
12. THE Redesign SHALL remove the old scenery images, layers and mist rules from `skeleton/shell.css` and from `skeleton/theme.css` (the part images, the narrow-window shorter image list, the mist layers and their drift).
13. THE Scene_Strip SHALL stay behind the Body, hidden from assistive technology and ignoring pointer events, and SHALL keep `pointer-events: none`, `z-index: 0`, `margin-top: auto` and `flex: none` in its base rule.
14. THE moon, the cobwebs and the bats SHALL stay unchanged, including the two cobweb images in the `.hh-root::before` rule of `skeleton/theme.css` and the Trade and Physics cobweb size custom properties.
15. THE test suite SHALL add one new test file that replaces the six `tests/scene-*.test.ts` files and checks criteria 8 to 14, including the "Backdrop cobwebs" cases that `tests/scene-base.test.ts` holds today, with a hand-worked example in a comment: at a window width of 1000px the strip is 1000 × 300 / 1440 = 208.33px tall.

### Requirement 93: Dead trees

**User Story:** As a learner, I want the bare trees of the mockups, so that the scene has a silhouette on both sides.

**Group 10 correction:** every criterion below is superseded. The trees now come from the mockup SVG file (Requirement 92 criteria 8 to 15).

#### Acceptance Criteria

1. THE Scene_Strip SHALL draw a large dead tree at the left edge in `#07050c`, with a thick trunk and branches that thin out to twigs.
2. THE Trade_App Scene_Strip SHALL draw a second dead tree on the right in `#0f0a1a`, standing at about 86% across.
3. THE Physics_App Scene_Strip SHALL draw a second dead tree at about 70% across, beside the house.
4. THE trees SHALL be flat shapes with rounded line ends and SHALL be cut off by no window width from 360px to 1400px, as Requirement 46 criterion 8 states.
5. THE test suite SHALL read the image and check that the tree parts exist and hold no text.

### Requirement 94: Gravestones

**User Story:** As a learner, I want the tilted gravestones of the mockups, so that the graveyard reads clearly.

**Group 10 correction:** every criterion below is superseded. The gravestones, with RIP drawn as paths, now come from the mockup SVG file (Requirement 92 criteria 8 to 15).

#### Acceptance Criteria

1. THE Scene_Strip SHALL draw tilted gravestones of five shapes: arched, cross, rounded, spire and jagged, filled `#0a0712` on the Physics_App and `#0f0a1a` on the Trade_App, with a 1.5px outline of `rgba(185,165,225,.28)`.
2. THE Physics_App and THE Trade_App SHALL each draw a main group of six to seven stones from about 17% to 43% across the strip, and THE Trade_App SHALL also draw three smaller stones higher on the right hill, at about 74%, 76% and 93% across. THE Physics_App SHALL NOT draw those three. Changed in group 10: below 40rem each app shows one gravestone. Changed in group 10: the placement now matches the mockups. The main group is on both apps, and the three smaller stones are on Trade only.
3. EACH stone SHALL tilt by its own angle between -8 and 6 degrees.
4. THE arched stones MAY carry the letters RIP drawn as shapes, and the image SHALL hold no `<text>` element, as Requirement 46 criterion 7 states.
5. THE test suite SHALL read the image and check the stone count, the outline and the absence of text.

### Requirement 95: Iron gate

**User Story:** As a learner, I want the iron fence of the mockups, so that the graveyard has a gate.

**Group 10 correction:** every criterion below is superseded. The fence now comes from the mockup SVG file (Requirement 92 criteria 8 to 15).

#### Acceptance Criteria

1. THE Scene_Strip SHALL draw an iron fence of about 240 units wide: two horizontal rails, 17 pointed pickets at alternating heights, and two end pillars topped with a ball, in `#07050c`.
2. THE Physics_App and THE Trade_App fence SHALL sit from about 45% to 63% across the strip, to the right of the main group of gravestones, and SHALL NOT overlap that group at 1400px and 1024px. Changed in group 10: the fence position now matches the mockups and is the same on both apps.
3. THE fence SHALL be part of the Scene_Strip image rules of Requirement 92 criterion 5.
4. THE test suite SHALL read the image and check the rails, the picket count and the pillar balls.

### Requirement 96: Scene pumpkins

**User Story:** As a learner, I want the glowing pumpkins of the mockups, so that the scene has warm light.

**Group 10 correction:** every criterion below is superseded. The scene pumpkins now come from the mockup SVG file (Requirement 92 criteria 8 to 15). Criterion 6 (the header pumpkin keeps the `hh-pumpkin` class) stays in force.

#### Acceptance Criteria

1. THE Trade_App Scene_Strip SHALL draw four pumpkins, at about 36%, 40%, 67% and 97% across, and THE Physics_App Scene_Strip SHALL draw two, at about 41% and 67% across.
2. EACH pumpkin SHALL have two outer lobes `#d9641a`, a body in an orange radial gradient from `#ffa64d` to `#d9641a`, ribs `#9c400c`, a green stem `#4d6b2a`, and a carved face `#ffe27a` with a soft glow, over an orange radial glow on the ground.
3. THE pumpkins SHALL differ in size, between 1.5 and 2.75 times the size of the header pumpkin.
4. THE pumpkin parts SHALL follow Requirement 92 criterion 5 and 6.
5. THE scene pumpkins SHALL use this drawing and not the `hh-pumpkin` class, and THIS criterion overrides Requirement 13 criterion 4 and Requirement 46 criterion 5 for the Scene_Strip pumpkins only.
6. THE header pumpkin SHALL keep the `hh-pumpkin` class.
7. THE test suite SHALL read the image and check the pumpkin count of each app.

### Requirement 97: Physics house

**User Story:** As a physics learner, I want the haunted house of the mockup, so that the Physics scene stays distinct.

**Group 10 correction:** every criterion below is superseded. The house now comes from the Physics mockup SVG file only (Requirement 92 criteria 8 to 15).

#### Acceptance Criteria

1. THE Physics_App Scene_Strip SHALL draw the haunted house at about 77% to 94% across, tilted 1.2 degrees to the left, in `#0e0918`.
2. THE house SHALL have a main block, a roof, a tall tower with a spire and cross, a side wing with a gable, and a chimney.
3. THE house SHALL have five windows in `#ffb347` with a soft glow, one of them dimmer, and one dark window, with window bars in the house colour.
4. THE house SHALL have an arched door, and THE Trade_App Scene_Strip SHALL NOT draw the house.
5. THE house SHALL follow Requirement 92 criterion 5.
6. THE test suite SHALL read the Physics image and check the window count and that the Trade image has none.

### Group 10, Physics Practise

### Requirement 98: Physics Stage panel

**User Story:** As a physics learner, I want the Stage panel of the mockup, so that the circuit sits in a dark framed room.

#### Acceptance Criteria

1. THE Stage panel SHALL follow Requirement 88 criteria 1, 5 and 6.
2. THE Stage caption SHALL use the heading font at 0.9375rem (15px) in the muted token, at the top left.
3. THE Assumptions_Button SHALL sit at the top right as a pill: radius 999px, 1px control border, background `#17112a`, control text token, weight 500, size 0.8125rem, and 44px tall.
4. THE glyph before the button label SHALL be a decorative mark that follows Requirement 60 criteria 1, 2 and 6, and the label text SHALL stay as it is.
5. THE Stage SHALL keep the DOM order and the behaviour of Requirement 56.
6. THE test suite SHALL read the CSS text and check the values.

### Requirement 99: Physics status chip

**User Story:** As a physics learner, I want the bulb status as a chip under the circuit, so that I see at a glance what the bulbs are doing.

#### Acceptance Criteria

1. THE existing given values (battery and each bulb) SHALL stay in the Card where the Practise panel shows them today, and THE Group_10 work SHALL NOT move them into the Stage or restyle them as chips, because they sit in the Card and CSS order cannot move an element from one container to another.
2. THE existing Stage status line (class `hh-physics-stage__status`) SHALL show as one chip under the circuit, with the background `#17112a`, a radius of 0.625rem, a padding of 0.5rem 0.75rem and a size of 0.875rem, as wide as its text.
3. WHILE the answer state is wrong (the bulbs flicker and the line carries `data-state` "wrong"), THE chip SHALL use the wrong box background and the wrong box text token.
4. THE chips SHALL add no text and no number.
5. THE chips SHALL keep the colour contrast of Requirement 5.
6. THE test suite SHALL read the CSS text and check the values.

### Requirement 100: Physics circuit wires, battery and ammeter

**User Story:** As a physics learner, I want the wires, the battery and the ammeter drawn as in the mockup, so that the circuit reads clearly.

#### Acceptance Criteria

1. THE circuit SHALL fill the width of the Stage with a 640 by 420 viewBox, as Requirement 51 states, and THE circuit drawing SHALL have no border and no background of its own, so that the Stage panel is the only box.
2. THE wires SHALL be 3 units wide in `#8d80a8`, in a closed rectangle with a middle branch for a parallel circuit.
3. THE battery SHALL show two long and two short plates in the text token, a plus and a minus mark, and the battery label in the control text token.
4. THE ammeter SHALL be a circle of 24 units radius with a 3-unit text-token ring and the letter A in the heading font, with the answer label below it. THE answer label SHALL be in the wrong text token only where the circuit model carries the "?" placeholder for it. The current CircuitModel does not: `ammeterText` is a number string or null, and the "?" `unknownMarker` belongs only to bulb labels. So the answer label below the ammeter keeps the normal text colour, and no model or state-mapping change is made. THE wire colour `#8d80a8` SHALL be a new token in the `.hh-root` block of `apps/physics/src/physics.css`, used through `var()`.
5. THE circuit labels SHALL stay at least 16px and at most 24px tall on screen from 360px to 1400px, and THE circuit SHALL keep its accessible name and `role="img"`.
6. THE circuit SHALL keep the current series and parallel layouts of the circuit types that exist today, drawn in this style.
7. THE test suite SHALL read the markup and the CSS text and check the wire width, the plate count and the label size band.

### Requirement 101: Physics bulbs

**User Story:** As a physics learner, I want the bulbs of the mockup, so that lit and dark bulbs look like real glass bulbs.

#### Acceptance Criteria

1. EACH bulb SHALL be a glass globe of 30 units radius with a short neck, a highlight arc, two support wires, a coiled filament in `#ffb066`, a screw base `#a59a74` with two ridges and a dark tip.
2. THE glass and neck SHALL be opaque, flat and drawn with fill opacity 1, with an outline of `#a79bc0`: `#2d2840` when dark or flickering, `#ffd98a` when lit and `#fff0b8` when bright. THE filament of a lit or bright bulb SHALL be dark enough to read on that glass, with a contrast ratio of at least 3 to 1 against both `#ffd98a` and `#fff0b8`.
3. THE glow circle SHALL be flat `#ffc861` and SHALL be drawn behind the whole bulb, as the first children of the bulb group, so it never tints the glass. THE lit state SHALL use radius 46 at opacity 0.2, and THE bright state SHALL use radius 56 at opacity 0.4. THE base `.hh-bulb__glow` rule SHALL keep opacity 0. A lit or bright bulb SHALL also draw two flat halo circles with their own class `hh-bulb__halo`, larger and fainter than the glow, behind the bulb and not responding to the pointer. THE halos SHALL be shown only when the bulb is lit, and SHALL be stronger for bright than for lit. THE base halo opacity SHALL be 0.
4. THE existing mapping from answer state to dark, flickering, lit and bright SHALL stay, and each state SHALL keep its existing class name.
5. THE flicker SHALL use the one existing flicker `@keyframes` rule of `physics.css`, SHALL flash no more than 3 times per second, and SHALL stop under Reduced_Motion with a steady look.
6. THE bulb drawing SHALL use flat fills only, with no gradient and no `defs` block, and THIS criterion keeps Requirement 4 criterion 8 for the circuit drawing.
7. THE test suite SHALL read the markup and check the parts and the state classes.

### Requirement 102: Physics spider

**User Story:** As a physics learner, I want the spider of the mockup, so that the Stage has its small scare.

#### Acceptance Criteria

1. THE spider SHALL hang at the top right of the circuit on a thread of 42 units that is `rgba(236,230,245,.45)`.
2. THE spider SHALL have eight bent legs in `#6b5f85`, a body and head in `#1a1428` with a `#5e5378` outline, red eyes `#ff6b5b`, and an hourglass mark.
3. THE spider SHALL be hidden from assistive technology and SHALL hold no text.
4. THE spider SHALL not move.
5. THE test suite SHALL read the markup and check the leg count and `aria-hidden`.

### Requirement 103: Physics candle row and counter line

**User Story:** As a physics learner, I want the counter and the candles on one line, so that I see my tries at once.

#### Acceptance Criteria

1. THE Card SHALL show the existing counter text at the left in 0.8125rem, uppercase, letter-spaced 0.4px, in the muted token.
2. THE candles and the existing tries text SHALL sit at the right of the same line, with a gap of 0.625rem, aligned at the candle base.
3. EACH lit candle SHALL be a 22 by 44 unit image: a flame `#ffc861` over a body `#f1e7d0`, and EACH out candle SHALL show a `#8a8299` body with a `#7d7396` smoke curve.
4. THE candle row SHALL keep one candle for each budget try, the out candles after the lit candles, and the hidden-from-assistive-technology rule.
5. WITHIN the Physics Practise Card (`.hh-physics-practise`), all candles SHALL be the same size, 1.375rem by 2.75rem, set in `physics.css` by a selector that out-ranks the growing sizes of `theme.css`. THE growing sizes in `skeleton/theme.css` SHALL stay unchanged and keep applying to the Trade learning mode. THIS criterion overrides Requirement 18 criterion 2 and Requirement 40 criterion 4 for the Physics Practise Card only.
6. THE candle tests SHALL stay green and the line SHALL wrap by Requirement 49 below the one-row width.
7. THE test suite SHALL read the CSS text and check the candle size and the line layout, and SHALL check that the growing `:nth-child` rules are still present in `theme.css`.

### Requirement 104: Physics question

**User Story:** As a physics learner, I want the question in large type, so that it is the first thing I read in the Card.

#### Acceptance Criteria

1. THE question SHALL use the heading font at 1.75rem (28px), weight 600 and line height 1.25.
2. THE question SHALL keep its current element and heading level, so that the page keeps one `h1`.
3. THE gap between the counter line and the question SHALL be 1.25rem.
4. THE question text SHALL wrap inside the Card at 360px.
5. THE test suite SHALL read the CSS text and check the values.

Note: deferred and not built in task 10.28, because it needs a panel markup change and edits to existing layout tests.

### Requirement 105: Physics answer row

**User Story:** As a physics learner, I want the answer row of the mockup, so that the three controls line up.

#### Acceptance Criteria

1. THE answer row SHALL hold the answer box, the unit dropdown and the Check answer button in one wrapping row with a gap of 0.75rem, aligned at the bottom.
2. THE labels SHALL be 0.8125rem in the muted token, with 0.375rem between a label and its control.
3. THE answer box SHALL be 8.75rem wide and 48px tall, with a radius of 0.75rem, the field background, the text token at weight 600 and size 1.25rem, and a 2px border.
4. WHILE the last answer was wrong, THE answer box border SHALL use the wrong colour, and the wrong state SHALL keep its text mark.
5. THE unit dropdown SHALL be 48px tall with a 1px control border, a radius of 0.75rem, weight 500 and size 1rem, built from the problem config units.
6. THE Check answer button SHALL be 48px tall, with a padding of 0 1.375rem, a radius of 0.75rem, the primary orange fill, the button text token, weight 600 and size 1rem.
7. THE controls SHALL keep their element and type, their accessible names and the typed answer handling.
8. THE test suite SHALL read the CSS text and check the values.

Note: deferred and not built in task 10.28, because it needs a panel markup change and edits to existing layout tests.

### Requirement 106: Physics misconception box

**User Story:** As a physics learner, I want the misconception box of the mockup, so that the named mistake is easy to read.

#### Acceptance Criteria

1. THE misconception box SHALL have the wrong box background, a 1px wrong box border, a radius of 0.875rem and a padding of 1rem 1.125rem, with a gap of 0.375rem. Changed in group 22: the Physics box in `.hh-physics-practise` also has a thick bar (4 x `--hh-border-width`, `--hh-color-wrong`) on its start edge and `padding-inline-start: 1.25rem` (task 22.7).
2. THE misconception title SHALL be weight 600 in the wrong box text token. Changed in group 22: in the Physics box the label is a small uppercase line in `--hh-color-wrong-text` and the mistake name is its own line, bold (700), 1.125rem, in `--hh-color-text` (task 22.7).
3. THE misconception body SHALL be 0.9375rem with line height 1.5 in `#f0d9d4`.
4. THE box SHALL show no border, no background and no padding while it is empty, as Requirement 20 states.
5. THE text pairs SHALL keep the contrast of Requirement 5.
6. THE test suite SHALL read the CSS text and check the values and the empty state.

### Requirement 107: Physics lantern hint box

**User Story:** As a physics learner, I want the lantern hint box of the mockup, so that the hint looks like a friendly helper.

#### Acceptance Criteria

1. THE Hint_Box SHALL have a 1px dashed border of `rgba(126,224,181,.4)`, a background of `rgba(126,224,181,.07)`, a radius of 0.875rem, a padding of 1rem 1.125rem and a gap of 1rem between the lantern and the text.
2. THE Lantern_Helper SHALL be 3.5rem by 4.75rem (56 by 76 units): a soft green glow circle, a hook line, a cap, a glass body with a `#5e5378` outline, a flame `#7ee0b5` with an inner `#dcfff1`, two small eyes `#120e1c`, and a base.
3. THE hint heading SHALL be 0.75rem, uppercase, letter-spaced 0.4px, in the correct colour, and THE hint text SHALL be 1rem with line height 1.5.
4. THE Lantern_Helper SHALL keep its three levels shown by shape or brightness, its class names, `boundGhostLevel` and its hidden-from-assistive-technology rule.
5. THE earlier hints SHALL stay below the Hint_Box (Requirement 55) and THE timing line SHALL be 0.8125rem in the faint token, at the bottom of the Card.
6. THE lantern flame SHALL not move under Reduced_Motion.
7. THE test suite SHALL read the CSS text and the markup and check the values, the levels and the eyes.

### Group 10, Trade Check

### Requirement 108: Trade Check input rows

**User Story:** As a trade checker user, I want the input rows of the mockup, so that each label sits left of its box.

#### Acceptance Criteria

1. EACH input row SHALL put the label at the left in 0.875rem in the control text token, and the box at the right, 130px wide and 44px tall, with the field background, a 1px control border, a radius of 0.625rem, weight 600, size 1rem, right-aligned text and tabular digits.
2. EACH helper line under Stop-loss and Target SHALL be 0.75rem in the faint token.
3. THE risk row SHALL show the label and the value at the two ends and the slider below it, with the orange accent colour and a gap of 0.5rem.
4. THE rows SHALL keep their element and type, their parsing and their helper texts.
5. THE rows SHALL wrap by the small-screen rules without sideways scrolling at 360px.
6. THE test suite SHALL read the CSS text and check the values.

### Requirement 109: Trade Check chips and Details buttons

**User Story:** As a trade checker user, I want the chips and the two buttons of the mockup, so that the Stage reads the same.

#### Acceptance Criteria

1. THE instrument chips and the footer chips SHALL be pills with the chip background, a radius of 999px, a padding of 0.5rem 0.75rem and a size of 0.8125rem, in one wrapping row with a gap of 0.5rem.
2. THE selected instrument chip SHALL keep its mark and its `aria-pressed` value.
3. THE "Warning limits" and "Assumptions" buttons SHALL be 44px tall, left-aligned, with a 1px control border, a transparent background, the control text token, weight 500, size 0.875rem and a radius of 0.625rem, at the bottom of the Stage with a gap of 0.5rem.
4. THE button glyphs SHALL be decorative marks that follow Requirement 60 criteria 1, 2 and 6, and the labels SHALL stay as they are.
5. THE Assumptions button SHALL keep the equal width of Requirement 75.
6. THE test suite SHALL read the CSS text and check the values.

### Requirement 110: Trade Check verdict card

**User Story:** As a trade checker user, I want the verdict card of the mockup, so that the main warning stands out.

#### Acceptance Criteria

Verified in the code: the verdict line is the paragraph `.trade-verdict`, above the warnings list. The warnings are one list `ul.trade-tombstones`. The first item of that list is the main warning (it holds the "main" marker). There is no separate card element.

1. THE verdict card SHALL be the first tombstone of the existing warnings list, styled by CSS only to the full width of the Card, with a radius of 1.25rem, a padding of 1.5rem, a 1px border `#6b3a14`, a gap of 1.25rem, a flat background `#2b1a10` and the tombstone drawing at the left. THE Group_10 work SHALL add no element, no class, no text and no markup for the card.
2. THE tombstone drawing SHALL be 4rem by 4.75rem (64 by 76 units): a `#4a4060` stone with a `#6b5f85` edge and a green ground strip `#2e6b3a`, with no letters. THE drawing SHALL be a CSS data image on the existing `aria-hidden` mark span of the first tombstone, replacing the dagger there, and SHALL hold no text element (Requirements 4.8 and 46.7 stay).
3. THE verdict line (the existing `.trade-verdict` paragraph, kept above the card) SHALL be 0.8125rem, uppercase, letter-spaced 0.4px, in the warm text token. IN the card, THE explanation text SHALL be the card headline, in the heading font at 1.375rem, weight 600 and line height 1.25, in `#d8cde6`, and THE warning name and the main marker SHALL be 0.9375rem with line height 1.5. THE explanation, the name and the main marker SHALL keep their DOM order (explanation, then name, then the main marker; Changed in group 22: the "Main warning:" label now comes before the name, in the DOM, with no CSS `order`), because CSS `order` is banned in Trade_UI stylesheets and the explanation is an unwrapped text node.
4. THE card SHALL show only the existing explanation, warning name and main marker, THE verdict line SHALL stay above it, and THE Group_10 work SHALL add no sentence and no advice wording.
5. THE other tombstones SHALL stay in the same list below the card, in the existing grid. BECAUSE the card spans every column, THE lone last tombstone SHALL still be centred at one column width, counted from the tombstones after the card. Hand-worked: with a Card row of 600px and a 16px gap, two columns give (600 - 16) / 2 = 292px, so the card plus one stone leaves that stone alone, 292px wide, at left (600 - 292) / 2 = 154px. Three columns give (600 - 32) / 3 = 189.33px, so the card plus one stone leaves that stone alone, centred at left (600 - 189.33) / 2 = 205.33px. A list of N tombstones (card included) has a lone last stone in two columns when N is even, and in three columns when N = 3k + 2. The existing rules centre for odd N and for N = 3k + 1, which is wrong once the card spans the row, so the CSS SHALL add rules for the new counts and cancel the old ones for this list. THE rules SHALL use no `order`, no `-reverse` and no span in a `grid-column` value.
6. THE card background SHALL stay flat, and THE Group_10 work SHALL use no gradient on it (user decision). Changed in group 11: the Verdict_Card uses the mockup gradient, and its stone has RIP_Shapes (Requirements 136 and 140); criterion 2 "no letters" is overridden for the stone.
7. THE test suite SHALL read the CSS text and the markup and check the values and that no sentence was added, and SHALL check with jsdom `matches()` on lists of 1 to 7 tombstones which stone each lone-last rule selects.

### Requirement 111: Tiles

**User Story:** As a trade checker user, I want the tiles of the mockup, so that the key numbers are large and aligned.

#### Acceptance Criteria

1. THE Tile grid SHALL use as many columns as fit with a minimum of 10.625rem (170px) and a gap of 0.75rem.
2. EACH Tile SHALL have the panel token, a 1px panel border, a radius of 1rem and a padding of 1rem.
3. THE Tile label SHALL be 0.8125rem in the muted token, THE Tile figure SHALL use the heading font at 1.875rem (30px), weight 600 and tabular digits, and THE Tile note SHALL be 0.8125rem in the faint token.
4. THE Tile figures SHALL keep every value on one line, as Requirement 76 states. Changed in group 17: the hidden label is not a value and wraps in small text (Requirement 179).
5. THE Tile label, figure and note SHALL keep their existing text, order and numbers.
6. THE test suite SHALL read the CSS text and check the values.

### Requirement 112: Trade Check checks panel

**User Story:** As a trade checker user, I want the checks panel of the mockup, so that the five checks read as one list.

#### Acceptance Criteria

1. THE checks panel SHALL have the panel token, a 1px panel border, a radius of 1rem, a padding of 1.125rem and a gap of 0.625rem.
2. THE panel title SHALL be 0.8125rem in the muted token, and EACH row SHALL be 0.875rem with tabular digits in the value column.
3. EACH row SHALL keep the words Pass and Fail, the pass and fail shapes and the mark colours of Requirement 74 criteria 4 and 10. Changed in group 11: the words become visually hidden text and the row is two columns with a glyph before the name (Requirement 139).
4. THE Show every charge button SHALL sit at the bottom of the panel, 44px tall, with the style of Requirement 109 criterion 3.
5. THE rows SHALL keep their three columns on one line at every width, as Requirement 74 criterion 9 states.
6. THE test suite SHALL read the CSS text and check the values.

### Requirement 113: Trade footer look

**User Story:** As a trade checker user, I want the footer of the mockup, so that the notes are small and quiet.

#### Acceptance Criteria

1. THE Footer_Region text SHALL be 0.75rem in the faint token.
2. THE footer lines SHALL wrap with a gap of 0.5rem, and "Not investment advice" SHALL follow the other lines with the same gap, as Requirement 81 states.
3. THE footer SHALL keep every statement of Requirements 57 and 59.
4. THE test suite SHALL read the CSS text and check the values and that no right push exists.

### Group 10, Trade Simulate

### Requirement 114: Simulate input panel

**User Story:** As a trade checker user, I want the Simulate inputs in the style of the mockup, so that they match the Check inputs.

#### Acceptance Criteria

1. THE note about win and loss sizes SHALL be 0.8125rem in the muted token.
2. THE win rate, Trades per run and Check length controls SHALL use the input rows of Requirement 108 and SHALL keep their element and type.
3. THE Win size and Loss size SHALL show as boxes with the field background, a radius of 0.625rem, a padding of 0.625rem 0.75rem, weight 600 and tabular digits, in the correct colour for the win and the wrong text token for the loss, with money figures only.
4. THE runs note SHALL stay plain text, and THE panel SHALL show no Runs input and no risk row. Changed in group 13: the panel shows the read-only "Risk per trade" row under Loss size (Requirement 152). The panel still shows no Runs input.
5. THE Run again button SHALL be 48px tall with a radius of 0.75rem, the primary orange fill, the button text token, weight 600 and size 1rem, at the bottom of the panel.
6. THE test suite SHALL read the CSS text and check the values.

### Requirement 115: Simulate verdict card with small tombstones

**User Story:** As a trade checker user, I want the verdict card and the row of small tombstones of the mockup, so that I see the streak as a graveyard.

#### Acceptance Criteria

1. THE verdict card SHALL have a radius of 1.25rem, a padding of 1.5rem, a 1px border `#5a2640` and a gap of 0.875rem.
2. THE card background SHALL be the flat `#2a1420`, and THE Group_10 work SHALL use no gradient on it (user decision).
3. THE headline SHALL use the heading font at 1.625rem, weight 600 and line height 1.25, and SHALL be the existing verdict line.
4. THE tombstone row SHALL show the existing small tombstones at 1.875rem by 2.375rem (30 by 38 units), each a `#4a4060` stone with a cross `#8d80a8`, with a gap of 0.375rem, aligned at the base and wrapping. Changed in group 17: the stones are about twice the size, upright, with an outline and a number on each (Requirement 193).
5. THE row SHALL keep the rules of Requirement 29 criterion 2: at most 20 stones, a "more" text above 20, no stone while the number is hidden, and hidden from screen readers.
6. THE card SHALL add no eyebrow, no "half the runs" line and no further sentence.
7. THE test suite SHALL read the CSS text and the markup and check the stone size and the gap.

### Requirement 116: Simulate tiles

**User Story:** As a trade checker user, I want the Simulate tiles in the same style as the Check tiles, so that the numbers read the same way.

#### Acceptance Criteria

1. THE four Simulate tiles SHALL use the Tile style of Requirement 111.
2. THE Bad-luck streak figure and THE loss figures SHALL use the wrong text token, and the tile text SHALL name the state, so that colour is not the only signal. Changed in group 13: the figures that use the wrong text token are the Bad-luck streak figure and the Bad-luck drop figure. The two loss tiles leave.
3. THE tiles SHALL stay the existing four (typical streak, bad-luck streak, loss over a bad-luck streak, loss as a percent of the account), with no deepest-drop tile. Changed in group 13: the tiles stay four, and they are typical streak, bad-luck streak, typical deepest drop and bad-luck drop (Requirement 151).
4. THE Streak_Loss_Line of Requirement 63 SHALL keep its place under the tiles.
5. THE test suite SHALL read the CSS text and check the values.

### Requirement 117: Simulate histogram

**User Story:** As a trade checker user, I want the histogram of the mockup, so that the spread of streaks is easy to see.

#### Acceptance Criteria

1. THE histogram panel SHALL have the stage panel token, a 1px stage border, a radius of 1rem and a padding of 1.125rem, with its title 0.8125rem in the muted token.
2. THE axis line SHALL be `#3a2f52` and THE bars SHALL be filled `#8d80a8`. THE current bar width, bar spacing, drawing box and tick labels SHALL stay. Changed in group 13: the drawing box grows upward for the bad-luck label (Requirement 156). The `viewBox` width, every existing coordinate, the bar width, the bar spacing and the tick labels stay. The 16-unit bar width, the 6-unit spacing, the radius of 2 units and the every-third tick label are deferred and not built.
3. THE bar of the most common streak SHALL be filled with the primary orange.
4. THE bars at and above the bad-luck streak SHALL be filled with the wrong colour.
5. THE histogram SHALL keep a text summary and the position and label of each bar, so that no value shows by colour alone.
6. THE histogram SHALL fill the width of the Card, with no account-over-time panel beside it. Changed in group 13: where the Card content is at least 49rem wide, the histogram and the account chart sit side by side and each takes half the row. Below that width the histogram fills the width of the Card, as before (Requirement 155).
7. THE histogram SHALL keep Requirement 65: it hides its bars, counts and summary while a revealed figure is hidden.
8. THE histogram SHALL add no annotation text, and THE existing `trade-histogram-note` SHALL stay. Changed in group 13: the histogram adds one annotation, the bad-luck label of Requirement 156, with its own class. The `trade-histogram-note` stays.
9. THE test suite SHALL read the markup and the CSS text and check the three fills and that no animation exists. The bar size is not tested.

### Group 10, last

### Requirement 118: Withdrawn

**User Story:** Withdrawn.

#### Acceptance Criteria

1. THE user decided not to build the price level chart, and THE Group_10 work SHALL build and test nothing from this requirement. Changed in group 11: the chart is built (Requirement 138); the Q8 decision and tasks 10.48 and 10.49 are overridden.
2. THE current price ladder of Requirement 73 and its tests SHALL stay as they are.

### Requirement 119: Test handling for group 10

**User Story:** As a maintainer, I want one list of the tests that Group_10 may change, so that no logic test is weakened.

#### Acceptance Criteria

1. THE Group_10 work MAY change an Appearance_Only_Test, and THE task SHALL name the test, the assertion and the reason for each change.
2. THE Group_10 work SHALL NOT change a logic test, a key-coverage test, an accessible-name test or a Protected_File.
3. IF a logic test, a key-coverage test, an accessible-name test or a Protected_File fails, THEN THE task SHALL stop and report the test and the assertion.
4. THE following Appearance_Only_Tests MAY change, each with its reason:
   - `tests/ui-css.test.ts`, the case "the .hh-root block defines the fifteen Theme_Properties", only where it pins a palette value, because Requirement 85 changes those values.
   - `tests/physics/theme-css.test.ts`, the cases "one .hh-root block defines the fifteen shared and five extra properties", "colour properties are six-digit hex" and "contrast: text pairs at least 4.5, border, focus ring and outline at least 3", only where they pin a palette value (Requirement 85). In the suite "physics.css assumption note emphasis [static]", the case "note text on the tinted background is at least 4.5" also changes, only its pinned figure, because Requirement 85 changes the text colour; the at-least-4.5 assertion stays. The case "border width is at least 2px" stays unchanged, because Requirement 88 criterion 7 adds a separate thin token. The case "circuit labels step their size by container query and stay 16px to 24px from 360px to 1400px" also changes, in task 10.7 and only in its label unit sizes, its container-query thresholds and its layout model (Requirement 87); it still proves 16px to 24px at every width from 360px to 1400px, with hand-worked figures in a comment. The cases "no px in any font-size" and "sizes outside .hh-root use rem, em or the space unit" stay unchanged.
   - `tests/theme-contrast.test.ts`, `tests/theme-new-colours.test.ts` and `tests/header-moon-contrast.test.ts`, only where an assertion pins a worked figure for a value that Requirement 85 or 89 changes.
   - `tests/header-moon-contrast.test.ts`, also the case "draws every paint at full opacity in a grey at least 3 to 1 against the page", because the Header_Moon is decoration and carries no information (Requirement 44 criterion 2). The full-opacity check stays. The grey check becomes a check that the crescent fill is `#57516a`. The 3:1 floor becomes the hand-worked ratio of `#57516a` over the page, and the case is renamed to match.
   - `tests/theme-contrast.test.ts`, also the case "finds the .hh-root::before rule and its images", only the image count (3 becomes 2) and its comment, and the case "gives the worked mist blend", only its title and comment, because the wave mist leaves `theme.css` (Requirement 92). The blend arithmetic stays as a worked example. The other cases of that file stay unchanged.
   - `tests/shell-svg.test.tsx`, the case "every expected image is found", because Requirements 92 to 97 change the list of scenery images.
   - `tests/ui-shell-css.test.ts`, the Scene_Strip cases, only where an assertion reads a scenery class that Requirements 92 to 97 rename or add. The cases on `pointer-events`, `z-index` order, the flex column, the pinned strip and the bottom margin stay.
   - `tests/header-card-fit-css.test.ts`, the cases "from 90rem (1440px) the header is one row, and the moon and toggles keep their size" and "counter, step position, tries text and candles read in that order, all before the givens", only where an assertion pins a size that Requirements 89 and 103 change.
   - `tests/theme-ghost-eyes.test.ts` and `tests/theme-ghost-svg.test.tsx`, only where an assertion reads a path or colour of the lantern artwork (Requirement 107). The case "exactly three Ghost images are found" and the class names stay.
   - `tests/physics/hint-box-style-css.test.ts`, the cases "dashed teal border and faint teal background" and "small uppercase teal heading", only where they pin a value that Requirement 107 changes.
   - `tests/physics/hint-box-css.test.ts`, the case "is 4.5rem wide and high, under the exact selector", renamed "is 3.5rem wide and 4.75rem high, under the exact selector", only its expected width and height (4.5rem becomes 3.5rem by 4.75rem, Requirement 107.2). The user approved this change.
   - `tests/trade-checker/ui-tombstone-fit.test.ts`, the case "sets no min-height of 16rem on .trade-tombstone and keeps the Simulate stone size", only where it pins the stone size (Requirement 115).
   - `tests/physics/label-fit.test.ts`, the layout model (Stage basis, Card basis, gap, Shell width) and the three container-query label sizes, only where they pin the widths that Requirements 87 and 100 change. It still proves that every circuit label is 16px to 24px tall at every window width from 360px to 1400px, with new hand-worked figures in a comment.
   - Changed in group 10 (user approved), task 10.22: `tests/physics/label-fit.test.ts`, the layout model (the 4px border allowance is dropped, so the drawn width is the Stage width), the label sizes and container-query thresholds for the 640 by 420 view box and the Stage width, and the "label overlap" Property 16 assertions, only the numbers that depend on the 640 by 420 geometry (the hand-worked sample label box and the tall-layout height). The overlap logic stays and it must still prove that labels do not overlap. It still proves 16px to 24px at every width from 360px to 1400px, with hand-worked figures in a comment.
   - Changed in group 10 (user approved), task 10.22: `tests/physics/theme-css.test.ts`, the case "circuit labels step their size by container query and stay 16px to 24px from 360px to 1400px". Task 10.22 changes the container-query label size assertions only (the label unit sizes and thresholds for the 640 by 420 view box and the Stage width).
   - Changed in group 10 (user approved), task 10.23, appearance only: `tests/physics/visual-theme.test.tsx`, the assertions that pin bulb or glow sizes, shapes or colours that Requirement 101 changes, including the case "draws a larger glow circle for a bright bulb" (radii 28 and 36 become 46 and 56). The state mapping, the bulb class names and the accessible-name assertions never change.
   - Changed in group 10 (user approved), task 10.23, appearance only: `tests/physics/theme-css.test.ts`, the case "the bright glow opacity is higher than the lit glow opacity, and both are above 0": `toBe(0.3)` becomes `toBe(0.2)` and `toBe(0.85)` becomes `toBe(0.4)`. The check that bright is greater than lit stays.
   - Changed in group 10 (user approved), task 10.23, appearance only: `tests/physics/label-fit.test.ts`, only the geometry numbers that move if the glass size in `layout.ts` changes. The overlap logic stays and must pass.
   - `tests/physics/stage-shade-panel.test.ts`, the case "no inner box: inside the Stage the circuit drawing is transparent, with no visible border or radius", changed in task 10.20 as an appearance-only change. Its checks on the `.hh-physics-stage .hh-circuit` rule (background transparent, border-color transparent, border-radius 0, no border-width, no border) are replaced by a check that `.hh-circuit` declares no border and no background, and that no rule gives `.hh-circuit` either inside the Stage. Reason: task 10.20 removes the circuit's own box, so the Stage-only override rule is removed as a duplicate. The case on the battery and ammeter body fill stays unchanged.
   - `tests/ui-panels-radius-css.test.ts`, the case "inner boxes use the box radius", changed in task 10.21 as an appearance-only change: the selector `.hh-physics-stage__status` is removed from the box-radius list and asserted separately to have `border-radius` `var(--hh-radius-control)` (0.625rem, Requirement 99.2). The other three selectors and every other assertion stay. Reason: Requirement 99.2 sets the chip radius to 0.625rem, so the chip leaves the box-radius group.
   - `tests/trade-checker/ui-assumptions-scroll-css.test.ts`, the `@media (min-width: 51.5rem)` figure and its derivation, recomputed from the new column bases (Requirement 87): it becomes `@media (min-width: 68rem)`, from 23.75rem + 38.75rem + 1.5rem + 4rem. It still proves that the Assumptions scroll box applies only in the side-by-side layout.
   - `tests/trade-checker/ui-streak-histogram.test.tsx`, only where an assertion reads a bar class or fill (Requirement 117).
   - `tests/trade-checker/ui-tab-bar-one-line-css.test.ts`, the case "keeps the selected tab filled with the primary colour and bold" (renamed "... and weight 600"): `expect(get(active, "font-weight")).toBe("bold")` becomes `toBe("600")`, because Requirement 90 changes the selected-tab weight to 600 (task 10.10).
   - `tests/trade-checker/ui-tabs.test.tsx`, the case "marks the active tab by a class that carries weight and a filled background": `toMatch(/font-weight\s*:\s*bold/)` becomes `toMatch(/font-weight\s*:\s*600/)`, because Requirement 90 changes the selected-tab weight to 600 (task 10.10).
   - `tests/trade-checker/ui-narrow-tabs-footer-css.test.ts`, the case "uses a fixed rem radius that does not depend on the bar height": the expected radius `"1.75rem"` becomes `"0.875rem"`, and the worked comment is redone, because Requirement 90 changes the bar radius to 0.875rem (task 10.10). The checks for no 999, 9999 or 50%, and for no `order` or `-reverse`, stay.
   - `tests/trade-checker/ui-market-toggle.test.tsx`, line 104, the case that checks the selection mark, bold and 44px: the `font-weight` match on the `.trade-market-active` rule, `toMatch(/font-weight\s*:\s*bold/)`, becomes `toMatch(/font-weight\s*:\s*600/)`, and the case name changes from bold to weight 600, because Requirement 91.2 sets the selected button weight to 600 (task 10.11). The `min-height: 44px` and `min-width: 44px` checks on `.trade-market-button` stay.
5. THE following tests SHALL pass unchanged: `tests/theme-static.test.tsx`, `tests/theme-candles.test.tsx`, `tests/theme-bounds.test.ts`, `tests/trade-checker/ui-css.test.ts`, `tests/trade-checker/ui-streak-histogram-css.test.ts`, `tests/trade-checker/ui-tiles.test.tsx`, `tests/trade-checker/ui-footer-no-push-css.test.ts`, `tests/trade-checker/ui-values-nowrap-css.test.ts`, `tests/trade-checker/ui-price-ladder-columns.test.ts`, `tests/trade-checker/ui-price-ladder.test.tsx`, every key test, every accessible-name test, the Trade shell storage test and the Physics source scan.
6. THE Group_10 work SHALL add a CSS-text or markup test for each requirement that names one, each with a hand-worked example in a comment where a formula or a fit is checked.
7. THE task list SHALL end each Group_10 task with the full test suite passing and the typecheck clean, stated in the task text.
8. FOR the scenery correction of Requirement 92 criteria 8 to 15, THE following test changes SHALL be allowed, and the task result SHALL report each changed or removed assertion:
   - `tests/scene-base.test.ts`, `scene-fence.test.ts`, `scene-house.test.ts`, `scene-pumpkins.test.ts`, `scene-stones.test.ts` and `scene-trees.test.ts` were all added in group 10 and MAY be deleted, replaced by one new test file that keeps the "Backdrop cobwebs" cases of `scene-base.test.ts` (the two cobweb images in the `.hh-root::before` rule of `skeleton/theme.css`, and the Trade and Physics cobweb size custom properties).
   - `tests/shell-svg.test.tsx`, the scenery cases only: in "every expected image is found" the expected list drops every `--hh-scene-*` name (trees, stones, fence, pumpkin, hill-far, hill-near, ground, mist-2, house), and `.hh-physics-spider` stays. The case "every image parses as XML" stays unchanged.
   - `tests/ui-shell-css.test.ts`, the case "a narrow-window rule gives the strip a shorter image list" only, because the narrow image list goes away. The cases for `pointer-events: none`, `z-index` below the Body, the flex column, `margin-top: auto`, `flex: none`, no 18.5rem padding and the 1rem body margin stay unchanged.
   - IF any other Existing_Test must change, THEN THE task SHALL stop and report the test and the assertion. The survey found none.
   - Baseline before this correction: 198 test files and 2249 tests, all passing, typecheck clean.

### Requirement 120: Physics spider below the Assumptions button

**User Story:** As a physics learner, I want the whole spider to hang just below the Assumptions button, so that the button does not cover its thread or head.

#### Acceptance Criteria

1. WHILE the Physics Practise screen shows the Assumptions_Button, THE whole spider image, thread included, SHALL hang just below the Assumptions_Button and SHALL NOT be covered by it.
2. THE spider SHALL NOT cover the Stage caption, the circuit or any control.
3. THE rules of criteria 1 and 2 SHALL hold at wide windows and at a window width of 400px, in English and in Bengali.
4. THE top edge of `.hh-physics-spider` SHALL lie at the bottom edge of the Assumptions_Button, that is the panel padding plus 2.75rem from the top of the Stage panel, measured from the top of the `.hh-physics-stage` element.
5. THE right edge of `.hh-physics-spider` SHALL align with the right edge of the Assumptions_Button.
6. THE change SHALL be to the position declarations of `.hh-physics-spider` in `skeleton/shell.css` only. The Assumptions_Button, the spider image, the `width` and `height` of the spider and `apps/physics/src/stage/stage.tsx` SHALL stay as they are.
7. THE change SHALL alter no existing test. IF an existing test would need to change, THEN THE Implementer SHALL stop and follow Requirement 2 criterion 1.
8. THE test suite SHALL add a CSS-text test that reads `skeleton/shell.css` and checks that the `top` of `.hh-physics-spider` is below the bottom edge of the Assumptions_Button and that its `right` aligns with the right edge of the Assumptions_Button, with a hand-worked example in a comment.
9. THE hand check SHALL confirm at wide windows and at 400px, in English and in Bengali, that the whole spider is visible and that no caption, circuit or control is covered. This check is for the user, because jsdom has no layout and the test of criterion 8 reads CSS text only.

### Requirement 121: Physics Practise caption and spider at 40rem or less

**User Story:** As a physics learner on a narrow window, I want the Stage caption to start below the Assumptions button and no spider to cover the caption or the circuit, so that I can read the caption and see the whole circuit.

#### Acceptance Criteria

1. WHILE the window width is 40rem or less on the Physics Practise screen, THE `.hh-physics-stage__caption` SHALL start fully below the bottom edge of the Assumptions_Button, so that its top edge is at or below 68px from the top of the Stage panel.
2. THE top offset of the caption from the Stage panel top SHALL be 36px or more, because the button bottom is 24px panel padding plus 44px button height = 68px, and the `.hh-physics-stage` top is 24px plus 8px = 32px, so 68 - 32 = 36px. The design uses `margin-top: 2.75rem` (44px), which puts the caption top at 32 + 44 = 76px, an 8px gap.
3. WHILE the window width is 40rem or less on the Physics Practise screen, THE `.hh-physics-spider` SHALL have `visibility: hidden`, so that the spider covers neither the caption nor the circuit.
4. THE rules of criteria 1 and 3 SHALL sit inside the `@media (max-width: 40rem)` block of `skeleton/shell.css` and nowhere else.
5. THE styles outside that media query SHALL stay as they are, so that the wide layout, the base rules of the caption and the base rules of `.hh-physics-spider` do not change.
6. THE Assumptions_Button, the markup in `apps/physics/src/stage/stage.tsx` and the spider image SHALL stay as they are.
7. THE spider SHALL keep `aria-hidden` and its element SHALL stay in the markup.
8. THE change SHALL alter no existing test. IF an existing test would need to change, THEN THE Implementer SHALL stop and follow Requirement 2 criterion 1.
9. THE test suite SHALL add a CSS-text test that reads the `@media (max-width: 40rem)` block of `skeleton/shell.css` and checks the caption rule and the spider rule, with a hand-worked example in a comment.
10. THE hand check SHALL confirm at a window width of 400px in Bengali and in English, and at wide width, that the caption is fully visible below the button at 400px and that the wide layout is unchanged. This check is for the user, because jsdom has no layout and the test of criterion 9 reads CSS text only.

### Requirement 122: Trade Learn tab hint lantern size

**User Story:** As a Trade checker learner on the Learn tab, I want the hint lantern to be big enough to see, so that I notice each hint and its level.

#### Acceptance Criteria

1. THE size rule SHALL live in `apps/trade-checker/ui/trade-checker.css` only, with the selector `.trade-learn-section .hh-feedback__hint .hh-ghost`, a `width` of 3.5rem and a `height` of 4.75rem, the same size that the Physics current hint already uses.
2. THE lanterns of the earlier hints (`.hh-feedback__earlier-hint .hh-ghost`) SHALL keep the 1.25rem size of `skeleton/theme.css`, and THE Physics lanterns SHALL stay as they are.
3. THE lantern images, their three `fill-opacity` levels, the class names, the markup (`HintGhost`, `PractisePanel` and `learn-panel.tsx`) and every file under `skeleton` and `apps/physics` SHALL stay as they are.
4. THE hint label, the hint text and the level label SHALL stay readable and unclipped at a window width of 400px and at wide widths, in English and in Bengali. To keep them so, THE hint paragraph SHALL contain the lantern with a float so that the text wraps beside it, SHALL let long Bengali words break with `overflow-wrap: anywhere`, and SHALL set no fixed `width`, no fixed `height` and no `overflow` on the paragraph or on its text spans.
5. THE Trade_UI stylesheet change SHALL add no `order`, no `-reverse`, no motion and no inline style, and SHALL use no word from the private word list.
6. THE test suite SHALL add one new test file, and no existing test SHALL change. THE new test SHALL read the CSS text and check the rule of criterion 1, the unchanged earlier-hint size and the unchanged 1.25rem box in `skeleton/theme.css`, with a hand-worked example in a comment: at 400px the Card is about 400 - 2 x 16 (shell side) - 2 x 24 (Card padding) = 320px wide, and the lantern of 3.5rem = 56px plus a margin of 0.5rem = 8px leaves 320 - 56 - 8 = 256px for the text.
7. THE hand check SHALL confirm at a window width of 400px and at a wide window, in English and in Bengali, that the lantern is easy to see and that the hint text is fully visible beside it. This check is for the user, because jsdom has no layout and the test of criterion 6 reads CSS text only.

### Requirement 123: Risk-of-account check label counts price risk only

**User Story:** As a trade checker user, I want the check's name to say that it ignores costs, so that I do not read it as a loss after costs.

#### Acceptance Criteria

1. THE catalogue key `trade.verdict.name.risk-of-account` SHALL read "Loss at stop, before costs" in English.
2. THE same key SHALL read "স্টপে ক্ষতি (খরচের আগে)" in Bengali (the existing Bengali label, then a space and "(খরচের আগে)"), and SHALL keep the review status `needs-review`.
3. THE Checks list row and the Tombstone for the risk-of-account warning SHALL show this label, because both read that key. No key name and no other text SHALL change.
4. THE two other texts that contain "Loss at stop" (`trade.output.net-stop-loss`, "Loss at stop, after costs", and the Bengali learn and simulator sentences) SHALL stay as they are.
5. No calculation and no warning limit SHALL change.
6. Existing test change, named here (Requirement 2 criterion 1): in `tests/trade-checker/ui-checks-list.test.tsx` line 41 the expected row text changes from "Loss at stop 3.00% / 2.00% Fail" to "Loss at stop, before costs 3.00% / 2.00% Fail", and line 100 changes from `toBe("Loss at stop")` to `toBe("Loss at stop, before costs")`. No other assertion changes.

### Requirement 124: Price ladder result rows sit in the ladder columns

**User Story:** As a trade checker user, I want "Profit after costs" under Target and "Loss after costs" under Stop, lined up with the other rows, so that I can compare the numbers.

#### Acceptance Criteria

1. THE ladder SHALL show "Profit after costs" directly under the Target row and "Loss after costs" directly under the Stop row, each on its own row inside the same rung.
2. THE result text SHALL start in the same left column as Target, Break-even, Buy price and Stop (track 1), and the result amount SHALL line up with the prices: its symbol in the price symbol track (track 2) and its number in the price number track (track 3), right-aligned, at wide width and at 400px, in English and in Bengali.
3. THE ladder SHALL have three tracks, `minmax(0, 1fr) max-content max-content`, at every width. The container query at 40rem SHALL no longer change the tracks or move the result.
4. THE change SHALL be CSS only in `apps/trade-checker/ui/trade-checker.css`, plus one allowed markup change in `apps/trade-checker/ui/price-ladder.tsx`: the result's `Money` gets `grouped={false}`, so its symbol and number become separate cells. Shown amounts, reading order and hidden-answer behaviour SHALL stay the same. No text SHALL change. The CSS `order` property and `-reverse` SHALL NOT be used.
5. Existing test changes, named here (Requirement 2 criterion 1), all in `tests/trade-checker/ui-price-ladder-columns.test.ts`, none deleted or loosened, each old value replaced by the new exact value with a hand-worked comment: (a) the wide track template changes from four tracks to three tracks; (b) the narrow template assertion changes to: the narrow block no longer sets `--hh-ladder-columns` and no longer has a `.trade-ladder-result` rule; (c) the `tracks.length toBe(2)` count changes to 1; (d) the result placement `grid-column 4` changes to `1 / -1`, with `grid-row 2` and `grid-template-columns` `subgrid`; (e) the right-align and tabular-digits check moves from the result cell to the result's number cell; (f) the narrow "result under the price" and "left-aligns the result in the narrow layout only" cases and the "wide layout unchanged" cases change to: the result is start-aligned in track 1 with margin 0 and padding 0 at every width, and its number cell is right-aligned; (g) the header comment is rewritten for the three-track layout. `tests/trade-checker/ui-price-ladder.test.tsx` stays unchanged and green.
6. THE hand check SHALL confirm at a wide window and at 400px, in English and in Bengali, that the layout matches. This check is for the user, because jsdom has no layout.

### Requirement 125: Checks list rows at narrow width

**User Story:** As a trade checker user on a phone, I want each check to show its label on its own full-width line with the value and mark below it, so that the label does not wrap one word per line and "Position size" does not overlap its value.

#### Acceptance Criteria

1. WHEN the viewport is 40rem or narrower, THE Checks list SHALL show the label of each check on its own line, spanning the full row width.
2. WHEN the viewport is 40rem or narrower, THE Checks list SHALL show the "value / limit" text and the pass or fail mark together on the line below the label, with the value at the start of that line and the mark at the end of that line.
3. WHEN the viewport is 40rem or narrower, THE Checks list SHALL show no label, value or mark overlapping another, in English and in Bengali, and long Bengali labels SHALL wrap inside the full-width line.
4. WHEN the viewport is wider than 40rem, THE Checks list SHALL keep the current look: the three-track template, one line per check, and the base rules unchanged.
5. THE change SHALL be CSS only, in `apps/trade-checker/ui/trade-checker.css`, inside one `@media (max-width: 40rem)` block, SHALL use neither the `order` property nor any `-reverse` direction, and SHALL change no markup, text, translation key or calculation.
6. WHILE the viewport is 40rem or narrower, THE Checks list SHALL keep each "value / limit" text on one line, and THE pass and fail marks SHALL keep their glyphs and colours.
7. Existing requirement change, named here (Requirement 2 criterion 1): Requirement 74 criteria 9 and 11 (no narrow-width rule moves the mark, one track template) no longer hold at 40rem or narrower, and their tests change as Appearance_Only_Tests under Requirement 69.

### Requirement 126: Run-again button fits its text

**User Story:** As a trade checker user on a phone, I want the Run again button on the Simulate streaks tab to grow to hold its label, so that a Bengali label that wraps to two lines stays inside the button.

#### Acceptance Criteria

1. WHEN the Run again label needs more than one line, THE Run again button SHALL grow in height to hold every line of the label.
2. THE Run again button SHALL keep equal space above and below the label text at every number of lines.
3. THE Run again button SHALL meet criteria 1 and 2 in English and in Bengali, including at a viewport width of 400px.
4. WHEN the Run again label fits on one line, THE Run again button SHALL be 48px tall, as before.
5. THE change SHALL be appearance only, in `apps/trade-checker/ui/trade-checker.css`, SHALL use neither the `order` property nor any `-reverse` direction, and SHALL change no markup, text, translation key or logic.
6. THE change SHALL be covered by a CSS-text test that checks a 48px minimum height, no fixed height, symmetric block padding and a one-line height of 48px.
7. Existing requirement change, named here (Requirement 2 criterion 1): the check in `tests/trade-checker/ui-sim-input-panel-css.test.ts` that the Run again height is exactly 48px (Requirement 114 criterion 5) changes to a 48px minimum height with no fixed height, as an Appearance_Only_Test under Requirement 69.

### Requirement 127: Simulate Run again button sits at the bottom of the left panel

**User Story:** As a trade checker user on a wide window, I want the Run again button at the bottom of the left Simulate panel, so that it lines up with the panel and does not float in the middle.

#### Acceptance Criteria

1. WHILE the two Simulate panels sit side by side, THE Run again button SHALL sit at the bottom of the left panel, inside the panel padding, so that its bottom edge lies one panel padding above the bottom edge of the left panel. This is the intent of Requirement 114 criterion 5, which is not met today.
2. WHILE the two Simulate panels are stacked, THE Run again button SHALL stay where it is now.
3. THE first step of the task SHALL be to find why the current rule and its passing test did not achieve criterion 1. THE task SHALL read the CSS in `apps/trade-checker/ui/trade-checker.css` and the test `tests/trade-checker/ui-sim-input-panel-css.test.ts`, SHALL report the cause in plain words (for example which parent rule does not stretch or lay out the panel, or what the test checks instead of the result), and SHALL record the cause in the task notes before any code change.
4. THE task SHALL take into account that task 10.58 already changed the same rule (Requirement 126: `min-height` 48px and symmetric block padding), and THE change SHALL keep those declarations, so that Requirement 126 still holds.
5. THE change SHALL be appearance only, in `apps/trade-checker/ui/trade-checker.css`, SHALL use neither the `order` property nor any `-reverse` direction, and SHALL change no markup, text, translation key or logic.
6. THE change SHALL work in English and in Bengali at 400px and at 1440px.
7. THE test suite SHALL add a CSS-text test that checks the parent layout rules the result depends on, not only the button rule. THE test SHALL check the side-by-side container rule, the left panel rule (its display, its direction and that it fills the row height) and the rule that pushes the button to the bottom, plus the stacked case, with a hand-worked example in a comment.
8. THE hand check SHALL confirm at 1440px and at 400px, in English and in Bengali, that the button sits at the bottom of the left panel when the panels are side by side and is unchanged when they stack. This check is for the user, because jsdom has no layout and the test of criterion 7 reads CSS text only.
9. BINDING RULES for the task and every sub-agent: do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never `Set-Content`, `Out-File` or shell redirection. Before editing any code, check every existing test that reads the files the task changes, including generic tests that scan every CSS rule for banned properties or values, and check each planned declaration against them. IF a task would need an existing test changed, THEN THE Implementer SHALL NOT change the test or that task's code, SHALL report all its conflicts, SHALL skip the task and SHALL go on to the next task. After the task, THE Implementer SHALL run the full tests and the typecheck.

### Requirement 128: Tile labels in normal case

**User Story:** As a trade checker user, I want the labels on the Check and Simulate tiles in normal case with normal spacing, so that they read like the mockup.

#### Acceptance Criteria

1. THE labels on the Check tiles and on the Simulate tiles SHALL show in normal case, so that the tile label rules have no `text-transform` declaration (or `text-transform: none`).
2. THE tile label rules SHALL have `letter-spacing` of `normal` or `0`, or no `letter-spacing` declaration, as the design-ref (`design-ref/trade-check.html`, `design-ref/trade-simulate.html`) shows: 13px label text with no extra spacing and no uppercase.
3. THE change SHALL be appearance only, SHALL change no markup, text, number, translation key or logic, and SHALL use neither the `order` property nor any `-reverse` direction.
4. THE change SHALL work in English and in Bengali at 400px and at 1440px.
5. THE test suite SHALL add a CSS-text test that checks the tile label rule and the parent rules its result depends on. THE test SHALL check that no rule that applies to the tile label (the tile rule, the tile group rule and any inherited rule on a parent) sets `text-transform: uppercase` or a non-zero `letter-spacing` that reaches the label, with a hand-worked example in a comment.
6. Existing requirement change, named here (Requirement 2 criterion 1): where an existing requirement or test of Requirement 111 or Requirement 116 requires uppercase or letter spacing on the tile labels, that requirement no longer holds and the task SHALL report the test instead of changing it, under the binding rules of Requirement 127 criterion 9.
7. THE hand check SHALL confirm at 1440px and at 400px, in English and in Bengali, that the tile labels show in normal case with normal spacing. This check is for the user, because jsdom has no layout and the test of criterion 5 reads CSS text only.
8. THE binding rules of Requirement 127 criterion 9 SHALL apply to this task.

### Requirement 129: Simulate histogram text size

**User Story:** As a trade checker user on a wide window, I want the histogram's peak label, tick numbers and axis title to be no larger than 14px on screen, so that the chart text matches the other text.

#### Acceptance Criteria

1. THE histogram is an SVG scaled to its container, so THE on-screen text size SHALL equal the `font-size` in the SVG multiplied by the container width and divided by the `viewBox` width. THE requirement and the test SHALL use this relationship.
2. WHEN the window is 1440px wide, THE peak label, the tick numbers and the axis title SHALL look no larger than 14px on screen.
3. WHEN the window is 400px wide, THE peak label, the tick numbers and the axis title SHALL look no smaller on screen than they do now.
4. THE change SHALL keep the bar width, the bar spacing, the drawing box (`viewBox`), the chosen tick labels and the full width of the Card. Changed in group 13: the `viewBox` keeps its width of 320 and grows upward (Requirement 156), and the histogram takes half the Card row where the account chart sits beside it (Requirement 155). Criteria 2 and 3 keep their limits (at most 14px at 1440px, and at least 9.6px at 400px), and criterion 5 reads the new panel width (Requirement 155 criterion 6).
5. THE width arithmetic SHALL be shown in the task and in the test comment. THE test SHALL work out the on-screen size at 1440px and at 400px from the font size, the container width and the `viewBox` width, for example: container width W, `viewBox` width 400, font size F, on-screen size = F x W / 400, and SHALL show that the result is at most 14px at 1440px and at least the current size at 400px. THE container width at each window width SHALL be worked out from the shell and Card rules (shell side padding, Card padding, any maximum width), with each step written out.
6. THE change SHALL be appearance only, SHALL change no markup, text, number, translation key or logic, and SHALL use neither the `order` property nor any `-reverse` direction. IF the font size must change in the SVG markup to meet criterion 2, THEN THE task SHALL prefer CSS, and SHALL stop and report under criterion 8 when CSS cannot do it.
7. THE change SHALL work in English and in Bengali at 400px and at 1440px.
8. THE test suite SHALL add a CSS-text test that checks the chart text rule and the parent layout rules its result depends on (the Card width rule, the container rule of the SVG and the shell width rule), not only the text rule. THE binding rules of Requirement 127 criterion 9 SHALL apply to this task.
9. THE hand check SHALL confirm at 1440px and at 400px, in English and in Bengali, that the chart text looks no larger than 14px at 1440px, is no smaller than now at 400px, and that the bars, ticks and Card width are unchanged. This check is for the user, because jsdom has no layout and the test of criterion 8 reads CSS text only.

### Requirement 130: Physics counter line at wide width

**User Story:** As a physics learner on a wide window, I want the counter and step position at the left and the tries text and candles at the right of one line, so that the line reads as a status bar (Requirement 103).

#### Acceptance Criteria

1. WHEN the window is 1440px wide, THE counter and the step position SHALL sit at the left, and THE tries text and the candles SHALL sit at the right, of the same line.
2. WHILE the window is narrow, THE line SHALL wrap with no overflow, so that no part of the line is wider than its container at 400px, in English and in Bengali.
3. THE change SHALL be appearance only, in the Physics stylesheet, SHALL change no markup, text, number, translation key or logic, and SHALL use neither the `order` property nor any `-reverse` direction. THE DOM order SHALL stay as it is.
4. THE change SHALL work in English and in Bengali at 400px and at 1440px.
5. THE test suite SHALL add a CSS-text test that checks the line rule (its display, wrapping, `justify-content` and gap) and the parent layout rules its result depends on (the width of the parent container and the rule that lets the line fill it), not only the line's own rule, with a hand-worked example in a comment.
6. THE binding rules of Requirement 127 criterion 9 SHALL apply to this task.
7. THE hand check SHALL confirm at 1440px and at 400px, in English and in Bengali, that the counter and step position sit at the left and the tries text and candles at the right at 1440px, and that the line wraps without overflow at 400px. This check is for the user, because jsdom has no layout and the test of criterion 5 reads CSS text only.

### Requirement 131: Check tombstone beside the headline

**User Story:** As a trade checker user on a wide window, I want the first card's tombstone drawing to the left of the headline, warning name and main marker, so that the card matches the mockup (Requirement 110 criterion 1).

#### Acceptance Criteria

1. WHILE the window is 40rem wide or wider, THE tombstone drawing of the first Check card SHALL sit to the left of the headline, the warning name and the main marker.
2. WHILE the window is narrower than 40rem, THE first Check card SHALL stay as it is now.
3. THE DOM order SHALL stay as it is. THE change SHALL use no CSS `order` property and no `-reverse` direction.
4. THE change SHALL be appearance only, in `apps/trade-checker/ui/trade-checker.css`, SHALL change no markup, text, number, translation key or logic, and SHALL put the new rules inside a `@media (min-width: 40rem)` block (or the container query that the file already uses for 40rem, if the card sits in a container).
5. THE change SHALL work in English and in Bengali at 400px and at 1440px.
6. THE test suite SHALL add a CSS-text test that checks the card layout rule (display, columns or flex direction, and the placement of the drawing) and the parent layout rules its result depends on (the media or container query, the card container and the grid or flex rule that places the drawing), not only the drawing's own rule, with a hand-worked example in a comment.
7. THE binding rules of Requirement 127 criterion 9 SHALL apply to this task.
8. THE hand check SHALL confirm at 1440px and at 400px, in English and in Bengali, that the drawing sits left of the headline, warning name and main marker at 1440px and that the card is unchanged at 400px. This check is for the user, because jsdom has no layout and the test of criterion 6 reads CSS text only.

### Group 11 introduction note: the Check tab matches the mockup at 1440px

Group 11 (Requirements 132 to 145) makes the Trade checker Check tab at a window width of 1440px look like `design-ref/trade-check.html` and `design-ref/trade-check.png` (1440 by 1080): same layout, order, sizes, spacing, colours, shapes and controls, except where this note or a requirement says otherwise. Group 11 runs after group 10 and changes layout, look and markup only. It builds the price level chart and every control the mockup shows, using numbers the app already calculates.

**Evidence limit.** The criteria come from reading the mockup HTML (header, inputs panel, verdict card, tiles, Price levels chart, Checks list, footer), the mockup PNG, and the current `apps/trade-checker/ui` sources and `trade-checker.css`. The running app was not compared pixel by pixel, so each look criterion carries a CSS-text or markup test and a hand check item.

**Terms.**
- **Mockup_Check**: the Check tab at 1440px as `trade-check.html` draws it.
- **Verdict_Card**: the full-width card at the top of the Card column that holds the stone drawing, the eyebrow line, the headline and the body line of the main warning.
- **Price_Chart**: the inline SVG "Price levels" chart of Requirement 138.
- **Checks_Panel**: the "Checks" panel of Requirement 139.
- **Stone_Area**: the grid of warning stones under the Price_Chart and the Checks_Panel (Requirement 141).
- **Haunted_Stone**: a gravestone drawn as in Requirement 140.
- **RIP_Shapes**: the letters R, I, P engraved on a Haunted_Stone, drawn as paths and never as a text element.
- **Mockup_Area**: everything the mockup shows, from the Header to the first footer line.
- **More_Inputs_Block**: the new Details block of Requirement 135 that holds the inputs the mockup does not show.

**Settled decisions.**
- The app's example numbers are kept. Where the mockup shows other numbers (28 shares, 75%, ₹7,508, ₹80.36 and so on), the app's numbers show.
- The app's current sentences are kept. The mockup sentences "Check one trade before you place it", "Widen the stop or lower the risk to shrink the position." and similar are NOT copied, because they read as advice.
- No calculation changes. No file under `apps/trade-checker/src` changes. No logic test, key-coverage test, accessible-name test or Protected_File changes.
- The control border stays `#706390` (Requirement 5 criterion 6, Requirement 85). The mockup's `#3a2f52` control border gives under 3 to 1, so contrast wins over the mockup for that one value.
- The bottom scenery (Scene_Strip, bats, moon, cobwebs) does not change.
- The Learn tab and the Simulate tab keep their layout from groups 9 and 10, except that the small Simulate stones get the Haunted_Stone look (Requirement 140).

**Items that group 11 overrides (each also carries a "Changed in group 11" note at the earlier requirement where the text is short enough to note).**
1. Requirement 118 and the group 10 decision "The user decided to skip the price level chart" (Q8, tasks 10.48 and 10.49 closed with no change): the chart is built (Requirement 138).
2. Requirement 73 criterion 7 and Requirements 73, 124: the ladder no longer sits above the Checks list in three tracks. The Price_Chart sits left and the Checks_Panel right (wrapping below 1440px). The old ladder list stays behind a Details button as the text form of the chart.
3. Requirement 74 criteria 1 and 9, Requirement 112 criterion 3, Requirement 125 and the group 10 decision "The words Pass and Fail stay": a check row is two columns with a glyph before the name. The words Pass and Fail stay in the document for screen readers and leave the visible text.
4. Requirement 110 criteria 1, 2 and 6 and the group 10 decision that the verdict card has no gradient: the Verdict_Card background is the mockup's 135 degree gradient, and the stone has RIP_Shapes. Requirement 110 criteria 3 to 5 are replaced by Requirement 136 and Requirement 141.
5. Requirement 24 criteria 2 and 3, Requirement 62, Requirement 72 and Requirement 110 criterion 5: the main warning is the Verdict_Card, and the other fired warnings are Haunted_Stones in the Stone_Area under the chart and the checks. The grid rules of Requirement 72 apply to the Stone_Area.
6. Requirement 60 criterion 1 (the dagger glyph): the dagger is removed and the RIP_Shapes replace it.
7. Requirement 4 criterion 8, Requirement 46 criterion 7 and Requirement 110 criterion 2 (flat colour, no letters): they stay for the scenery. They do not apply to the Haunted_Stone art, which may use gradients and engraved letter shapes.
8. Requirement 23 criterion 1 and Requirement 109 criterion 1: "Delivery (CNC)" and "Zerodha" show as pills in the chip row, not only as footer text. They stay in the footer too.
9. Requirement 80 criterion 4, Requirement 90 criterion 3 and the group 10 decision "Unselected tabs stay outlined": unselected tabs have no border and a transparent background.
10. Requirement 81 criterion 1, Requirement 113 criterion 2 and Requirement 79 criterion 5: "Not investment advice" sits at the right end of the first footer line (space between) at 1440px. When the line wraps it starts at the left edge.
11. Requirements 57, 59 and 71 (placement of the Results, Charges, Break-even and Edge sections and of the long statements): they move below the first footer line (Requirement 142).
12. Requirement 12 and Requirement 23 criterion 2 (stop and target sliders and the Risk number box in the main panel) and Requirement 108 criterion 3: the Stage shows one Risk per trade slider. The stop slider, target slider, Risk number box, shares override, example reset and other settings move into the More_Inputs_Block.
13. Requirement 26 criterion 1 (the price-level ladder as the way to show the rungs): the rungs show in the Price_Chart. The list stays behind a Details button.
14. Requirement 69 and Requirement 119: group 11 adds Requirement 145 for test handling.

**Group 11 difference table (Check tab, 1440px).** Action: change = change in place; build = new piece; move = move behind a Details button; below = place below the Mockup_Area; keep = already matches, covered by a test.

| # | Element | Mockup value | Current value | Action |
|---|---|---|---|---|
| 1 | Page background | radial ellipse at 70% 10%, `#221a35` to `#120e1c` at 60% | same (Requirement 86) | keep |
| 2 | Page padding | 24px 32px 290px, column max 1376px, gap 20px | same (Requirement 87) | keep |
| 3 | Header row | one row, space between, gap 16px, wraps | same (Requirement 89) | keep |
| 4 | Logo and title | pumpkin 36px, Space Grotesk 700 22px "Haunted Hints · Trade checker" | pumpkin 36px, title from key `trade.app.title` | keep, verify text |
| 5 | Subtitle | 13px `#b6a9cc`, one line | 13px muted, keyed `trade.subtitle.check` | keep (text stays, not copied) |
| 6 | Moon | 88px square, `#57516a`, tilt 20 degrees left, between title and tabs | same | keep |
| 7 | Tab bar | padding 4px, radius 14px, bg `#1c1530`, border 1px `#2f2547`, gap 4px | same, fit-content width | keep |
| 8 | Selected tab | fill `#ff9a3c`, text `#1a1208`, 600 15px, radius 10px, min-height 44px, padding 0 22px, no border | same | keep |
| 9 | Unselected tab | no border, transparent bg, `#cfc4e2`, 500 15px | 1px border and a token background (outlined) | change: remove border and background |
| 10 | Market buttons | gap 6px; selected border 1px `#ff9a3c`, bg rgba(255,154,60,.15), text `#ffd0a0`, 600 14px; unselected border 1px, transparent, `#cfc4e2`, 500 | same, plus a "✓ " mark in the selected button | keep (the mark stays for Requirement 5 criterion 7) |
| 11 | Language buttons | same style as market buttons; gap 16px between the two groups | same | keep |
| 12 | Inputs panel | flex 1 1 380px, radius 20px, bg `#1c1530`, border 1px `#2f2547`, padding 24px, gap 18px | same shell; contents differ (rows 13 to 25) | keep shell |
| 13 | Panel heading and example label | none | fieldset legend and "example" label above the fields | move into More_Inputs_Block; legend kept as a visually hidden legend |
| 14 | Chip row | pills "ETF", "Delivery (CNC)", "Zerodha": padding 8px 12px, radius 999px, bg `#2a2140`, 13px, gap 8px | Stock and ETF as outlined buttons under India only; "Delivery (CNC)" and "Zerodha" only in the footer | change: pill style; build: the two extra pills in the row; Stock and ETF stay selectable (selected pill has 1px `#ff9a3c` border and the existing mark) |
| 15 | Chip row under US | not shown (India example) | none | keep: no instrument pills under US; show "Generic commission-free broker" pill only if that key exists, else none |
| 16 | Field rows | label 14px `#cfc4e2` left, box right: 130px wide, min-height 44px, padding 0 12px, radius 10px, border 1px, bg `#120e1c`, text `#ece6f5` 600 16px right-aligned, tabular | group 10 field rows (Requirement 108) | keep, verify |
| 17 | Currency symbol in the box | "₹10,000" shows inside the box | number only | build: an aria-hidden symbol before the text inside the box frame; typed text, parsing and the value passed on stay unchanged |
| 18 | Rows shown | Account size, Buy price, Stop-loss, Target (four) | six rows plus two sliders | change: Account, Buy price, Stop-loss, Target stay; Shares override and the Risk number box move |
| 19 | Stop and Target hints | 12px `#8f83a8` under the box ("1.07% below buy", "3.0R above buy") | same | keep |
| 20 | Risk row | label 14px `#cfc4e2` and value "1.0%" 600 tabular on one line; range slider 0.25 to 3, step 0.25, accent `#ff9a3c`, full width, gap 8px | Risk number box | build: slider on the same Risk value; the box moves to More_Inputs_Block |
| 21 | Stop slider, Target slider | not shown | two live sliders in the main panel | move into More_Inputs_Block |
| 22 | Shares override, settings, example reset | not shown | in the main panel | move into More_Inputs_Block |
| 23 | More_Inputs_Block button | not shown | none | build: a Details button of the same style as the two bottom buttons, closed on load, placed above them |
| 24 | Bottom buttons | "⚙ Warning limits (5) ▸" and "ⓘ Assumptions (3) ▸": min-height 44px, left-aligned, padding 0 14px, radius 10px, border 1px, transparent, `#cfc4e2` 500 14px, gap 8px, pinned to the panel bottom | Warning limits button inside the fieldset; Assumptions button below; decorative glyphs from group 10 | change: both last in the panel, in this order; glyphs stay aria-hidden |
| 25 | Assumptions block | not shown (closed) | scroll box under the button | keep, closed on load |
| 26 | Verdict card box | flex column in the right column; radius 20px; bg linear-gradient(135deg, `#2b1a10`, `#1c1530`); border 1px `#6b3a14`; padding 24px; gap 20px; align center | first tombstone, flat `#2b1a10` | change: gradient |
| 27 | Verdict stone | 64 by 76px, left of the text, grey with "RIP" as a text element | 64 by 76px, grey, no letters | change: Haunted_Stone with RIP_Shapes |
| 28 | Verdict eyebrow | 13px `#ffb066`, uppercase, letter-spacing .4px, "N warning · M checks passed" | `.trade-verdict` paragraph above the card, same style | move into the card, above the headline; text stays from key `trade.verdict.line` |
| 29 | Verdict headline | Space Grotesk 600 26px, line-height 1.25, one sentence with the number and the limit | the same sentence at 22px | change: 26px |
| 30 | Verdict body | 15px `#d8cde6`, line-height 1.5 | the warning name and the "main" marker | change: name and main marker form the body line; no new sentence, no advice wording |
| 31 | "Which exit" line | not shown | `.trade-warning-exits` under the stones | below: first statement in the footer statements |
| 32 | Tiles grid | auto-fit, min 170px, gap 12px | same | keep |
| 33 | Tile box | radius 16px, bg `#1c1530`, border 1px `#2f2547`, padding 16px | same | keep |
| 34 | Tile text | label 13px `#b6a9cc` normal case; figure Space Grotesk 600 30px tabular; note 13px `#8f83a8` | same (Requirements 111 and 128) | keep |
| 35 | Price levels panel | flex 1 1 300px, radius 16px, bg `#0b0813`, border 1px `#2a2140`, padding 18px; title 13px `#b6a9cc`, 8px below | ladder list in a plain section | build: Price_Chart |
| 36 | Price chart drawing | SVG viewBox 360 by 220; bar x 60, width 40, y 20 to 186, rx 6, `#1c1530`; green part rgba(126,224,181,.18) above the buy line; red part rgba(255,107,91,.2) from the buy line to the stop; lines from x 50 to x 350: target `#7ee0b5` 2px, break-even `#ffc861` 1.5px dashed 5 4, buy `#ece6f5` 2px, stop `#ff6b5b` 2px; labels at x 112, 14px Inter, same colours (stop label `#ff8f7a`) | none | build |
| 37 | Price chart labels | "Target ₹276.76 · +₹223.98 after costs (2.79R)", "Break-even ₹268.76", "Buy ₹268.15", "Stop ₹265.28 · −₹97.46 after costs" | ladder rows with the same facts in a table | build: same facts, the app's numbers |
| 38 | Ladder list | not shown | three-track ladder list | move behind a Details button "Price levels as a list" in the panel |
| 39 | Chart and checks placement | side by side, gap 20px, wrap, checks flex 1 1 260px | stacked (ladder above checks) | change: side by side |
| 40 | Checks panel box | radius 16px, bg `#1c1530`, border 1px `#2f2547`, padding 18px, gap 10px | same box | keep |
| 41 | Checks title | 13px `#b6a9cc` | same | keep |
| 42 | Check row | 14px; name left, "value / limit" right tabular; name coloured, glyph "✕" `#ff9a3c` for a failed check and "✓" `#7ee0b5` for a passed one, before the name | three columns: name, value, mark with the words Pass or Fail | change: two columns; glyph before the name; the words stay as visually hidden text |
| 43 | Failed-check colour | `#ff9a3c` | `--hh-color-wrong` | change to the primary orange `--hh-color-primary` (contrast 4.5 to 1 on `#1c1530` holds) |
| 44 | Show every charge button | pinned to the panel bottom, 44px, left, padding 0 12px, radius 10px, border 1px, transparent, `#cfc4e2` 500 14px, "▸" | button in the panel | change: pinned bottom, glyph aria-hidden |
| 45 | Warning stones | not in the mockup (1 warning) | grid in the Card above the tiles | below: Stone_Area under the chart and checks (Requirement 141) |
| 46 | Stone look | grey stone with RIP text on the verdict card | grey outline with a dagger | change: Haunted_Stone (Requirement 140) |
| 47 | Footer line 1 | 12px `#8f83a8`, space between, gap 8px, wraps: sources and date left, "Not investment advice" right | lines follow each other, advice line at the start when it wraps | change: space between |
| 48 | Scope, 1R, assumption and independence statements | not shown | in the footer | below: after the Results, Charges, Break-even and Edge sections |
| 49 | Results, Charges, Break-even, Edge sections | not shown | Below_Region between the Body and the footer | below: after the first footer line |
| 50 | Scenery, bats, moon, cobwebs | bottom strip 300px tall, bats above content | same | keep (must not change) |
| 51 | Page height at 1440 by 1080 | content ends above the strip | n/a | keep |

### Requirement 132: Limits of group 11

**User Story:** As a maintainer, I want group 11 limited to layout, look and markup of the Check tab, so that the maths and the text stay trustworthy.

#### Acceptance Criteria

1. THE Group_11 work SHALL change markup, CSS and UI components in `apps/trade-checker/ui` and, only where Requirement 142 needs it, the way the app fills the Shell slots.
2. THE Group_11 work SHALL change no calculation, no formula, no rounding and no file under `apps/trade-checker/src`. Changed in group 13: this limit holds for group 11 only (Requirement 150).
3. THE Group_11 work SHALL build the Price_Chart and every control the mockup shows from numbers that the app already calculates.
4. THE Group_11 work SHALL change no logic test, no key-coverage test, no accessible-name test and no Protected_File (the scan helpers `scan.ts` and `app-scan.ts`, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, every `tsconfig` file and the Vitest config).
5. THE Group_11 work SHALL delete no statement and no input that the app has today. WHERE the mockup does not show an item, THE item SHALL move into a Details block or below the Mockup_Area.
6. THE Group_11 work SHALL keep the app's example numbers where they differ from the mockup's numbers.
7. THE Group_11 work SHALL add no buy, sell or take-the-trade wording and SHALL copy no mockup sentence that reads as advice.
8. THE Group_11 work SHALL use no CSS `order` property and no `-reverse` direction, and SHALL use no inline `style` attribute and no colour literal outside the rules that define a Theme_Token or a stone drawing.
9. THE Group_11 work SHALL add no dependency and SHALL load no external image or font.
10. THE Group_11 work SHALL leave the bottom scenery unchanged.
11. THE task list SHALL end each group 11 task with the full test suite passing and the typecheck clean, stated in the task text.

### Requirement 133: The difference table is the source of truth

**User Story:** As a maintainer, I want one table of every visible difference, so that each difference is built or moved on purpose.

#### Acceptance Criteria

1. THE Check_Tab SHALL implement every row of the group 11 difference table whose action is change, build, move or below.
2. WHERE a table row has the action keep, THE test suite SHALL hold a CSS-text or markup assertion for the row's mockup value, so that the match cannot drift.
3. THE test suite SHALL add one test file whose cases are named by table row number and mockup element, each with the mockup value in a comment.
4. WHEN a table value conflicts with a contrast rule of Requirement 5, THE contrast rule SHALL win and the task SHALL state the kept value.
5. THE hand check SHALL compare `design-ref/trade-check.png` with the running Check tab at 1440px, row by row, in English and in Bengali. This check is for the user, because jsdom has no layout.

### Requirement 134: Header, tabs and toggles match the mockup

**User Story:** As a trade checker user, I want the top row of the mockup, so that the name, the tabs and the switches sit as designed.

#### Acceptance Criteria

1. THE Header SHALL keep the group 10 values of rows 3 to 8, 10 and 11 of the difference table, and the test suite SHALL assert each.
2. THE unselected tab SHALL have no border, a transparent background, the control text colour, weight 500 and size 15px (0.9375rem), and the same radius and padding as the selected tab.
3. THE selected tab SHALL keep the primary fill, the button text colour, weight 600 and a shape difference from the unselected tabs.
4. THE tab height SHALL stay at least 44px and the tab text at least 14px.
5. THE Check tab Header SHALL keep the "✓ " mark in the selected market and language button as an aria-hidden element.
6. THE Header SHALL keep its wrapping rules of Requirements 49, 79 and 80 at 360px and 400px, in English and in Bengali.
7. THE tests `tests/trade-checker/ui-tab-bar-one-line-css.test.ts` and `tests/trade-checker/ui-narrow-tabs-footer-css.test.ts` MAY change only in the assertions that require an outlined unselected tab, as Appearance_Only_Tests under Requirement 145.

### Requirement 135: Inputs panel matches the mockup

**User Story:** As a trade checker user, I want the inputs panel of the mockup, so that I set the four prices and the risk the way the design shows.

#### Acceptance Criteria

1. THE Stage panel SHALL show, in this order: the chip row, the Account size row, the Buy price row, the Stop-loss row with its hint, the Target row with its hint, the Risk per trade row, the More_Inputs_Block button, the "Warning limits (N)" button and the "Assumptions (M)" button, with the last two pinned to the panel bottom.
2. THE chip row SHALL show pills of the style in row 14 of the difference table. WHILE the profile is an India profile, THE row SHALL show the Stock pill and the ETF pill, each a native `button` with `aria-pressed`, then a "Delivery (CNC)" pill and a "Zerodha" pill as plain elements, all from existing keys.
3. WHILE the profile is the US profile, THE chip row SHALL show no Stock pill and no ETF pill.
4. THE selected instrument pill SHALL have a 1px primary border and keep the existing selection mark, so that the state does not show by colour alone.
5. EACH price row SHALL show the label at the left and a box at the right as in row 16 of the difference table, and SHALL show the currency symbol of the profile before the typed text as an aria-hidden element inside the box frame.
6. THE typed text, the parsing, the validation, the error texts and the value passed to the analysis SHALL stay unchanged by the symbol.
7. THE Risk per trade row SHALL show the label, the current Risk value with a percent sign in weight 600, and a native range input from 0.25 to 3 in steps of 0.25 with the primary accent colour.
8. WHEN the learner moves the Risk slider, THE Stage SHALL write the new value to the same Risk value as the Risk number box in the same render, and WHEN the Risk value is outside 0.25 to 3, THE slider SHALL sit at the nearest end.
9. THE More_Inputs_Block SHALL be a Details block, closed on load, that holds the Stop slider, the Target slider, the Risk number box, the Shares override row, the settings panel, the example reset button and the example label, with `aria-expanded` and `aria-controls` as Requirement 11 states.
10. THE fieldset legend SHALL stay in the document as a visually hidden legend.
11. WHILE a lesson runs, THE More_Inputs_Block button SHALL stay usable, every input in the panel SHALL stay disabled and the Risk slider SHALL be disabled, as Requirement 22 criterion 8 states.
12. THE Warning limits block and the Assumptions block SHALL stay closed on load and SHALL keep their content, their `aria-controls` and the scroll rule of Requirement 78.
13. THE panel SHALL keep its radius, background, border, padding and gap of row 12 of the difference table.
14. THE tests that look for the sliders, the Risk box, the Shares override or the legend in the main panel MAY change as Appearance_Only_Tests under Requirement 145, and every number and value assertion SHALL stay.

### Requirement 136: Verdict_Card matches the mockup

**User Story:** As a trade checker user, I want the verdict first in a card, so that I read the main warning before the numbers.

#### Acceptance Criteria

1. THE Card column SHALL show the Verdict_Card first.
2. THE Verdict_Card SHALL have a radius of 1.25rem, a 1px border `#6b3a14`, a padding of 1.5rem, a gap of 1.25rem and a background of `linear-gradient(135deg, #2b1a10, #1c1530)`, with items centred on the cross axis.
3. THE Verdict_Card SHALL show, in this order: the Haunted_Stone drawing at 4rem by 4.75rem, then a text column that holds the eyebrow, the headline and the body line.
4. THE eyebrow SHALL read "{fired} · {passed}" from the existing key `trade.verdict.line` in 0.8125rem, uppercase, letter-spacing 0.4px, colour `#ffb066`. Changed in group 17: the eyebrow shows two lines, "Warnings fired: {fired}." and "Checks passed: {passed}.", from two keys (Requirement 188). The Catalogue never read "{fired} · {passed}". Changed in group 22: the first line now reads "Warnings: {fired}" with no "fired" and no final mark (Requirement 198).
5. THE headline SHALL be the existing text of the main warning (the first fired warning in `WARNING_IDS` order, with the observed value and the threshold) in the heading font, weight 600, 1.625rem and line height 1.25.
6. THE body line SHALL hold the warning name and the "main" marker, in 0.9375rem, line height 1.5, colour `#d8cde6`. Changed in group 22: the marker is now the label "Main warning:" (colon included, key `trade.verdict.main`), placed before the name, in 0.8125rem uppercase in the warm text token; the headline is two lines (task 22.4).
7. THE Verdict_Card SHALL add no sentence and no advice wording.
8. WHEN no warning fired, THE Verdict_Card SHALL show the eyebrow with the count and no stone and no headline, and the Card SHALL show the existing "no warnings" text if the app has one today.
9. WHEN the window is under 40rem, THE Verdict_Card SHALL stack the stone above the text column with no overflow at 400px.
10. THE Verdict_Card SHALL be a live region (`role="status"`) as the mockup marks it, and the stone drawing SHALL be aria-hidden.
11. WHILE the stop is too tight, THE Verdict_Card SHALL show the existing "Stop too tight" verdict and no R figure, as Requirement 33 states.
12. THE test suite SHALL check each value of this requirement in the CSS text and the DOM order of the Verdict_Card children.

### Requirement 137: Tiles and page rhythm stay as in the mockup

**User Story:** As a trade checker user, I want the four tiles under the verdict, so that I read size, risk, cost and break-even at a glance.

#### Acceptance Criteria

1. THE four tiles SHALL follow the Verdict_Card in the Card column and keep the values of rows 32 to 34 of the difference table.
2. THE tiles SHALL show the app's numbers and the existing notes, with every value on one line, as Requirement 76 states.
3. THE Card column SHALL space the Verdict_Card, the tiles, the chart row and the Stone_Area with a gap of 1.25rem.
4. WHEN the stop is too tight, THE tiles SHALL hide every R figure, as Requirement 33 states.
5. THE tests `tests/trade-checker/ui-tiles.test.tsx` and `tests/trade-checker/ui-tiles-css.test.ts` SHALL pass unchanged.

### Requirement 138: Price_Chart

**User Story:** As a trade checker user, I want a chart of the four price levels, so that I see where the stop, buy price, break-even and target sit.

#### Acceptance Criteria

1. THE Check_Tab SHALL build the Price_Chart in a panel with the box of row 35 of the difference table (radius 1rem, background `#0b0813`, border 1px `#2a2140`, padding 1.125rem) and a title of 0.8125rem in `#b6a9cc`.
2. THE Price_Chart SHALL be one inline `<svg>` with viewBox "0 0 360 220", `role="img"`, an accessible name that lists the four levels with their prices, and a width of 100% with automatic height.
3. THE Price_Chart SHALL draw the bar of row 36 of the difference table: x 60, width 40, from y 20 to y 186, radius 6, fill `#1c1530`, a green part above the buy line and a red part from the buy line to the stop line.
4. THE Price_Chart SHALL draw four lines from x 50 to x 350: the target line in `#7ee0b5` at 2px, the break-even line in `#ffc861` at 1.5px with the dash "5 4", the buy line in `#ece6f5` at 2px, and the stop line in `#ff6b5b` at 2px.
5. THE Price_Chart SHALL place the target line at y 20 and the stop line at y 186, and SHALL place the buy line and the break-even line by the linear rule y = 20 + (target − price) ÷ (target − stop) × 166, computed in a pure function in `apps/trade-checker/ui` (not in `src`) with a test that has a hand-worked example in a comment.
6. WHERE two label positions are closer than 18 units, THE function SHALL move the label (not the line) down by the least amount that keeps each label at least 18 units from the label above, in price order, and SHALL keep every label inside the viewBox.
7. THE labels SHALL be `<text>` elements at x 112 in 14px Inter, coloured as their lines (the stop label in `#ff8f7a`), and SHALL read: "Target {price} · {profit} after costs ({R}R)", "Break-even {price}", "Buy {price}", "Stop {price} · {loss} after costs", from new keys with English text and Bengali Needs_Review_Entries.
8. THE prices, the profit after costs, the loss after costs and the R figure SHALL come from the existing analysis (`position.netTargetProfit`, `position.netStopLoss`, the existing reward multiple after costs and the break-even result) and SHALL go through the existing formatter.
9. WHILE the stop is too tight, THE label of the target line SHALL leave out the R figure.
10. WHILE any figure of the chart is hidden in learning mode, THE chart SHALL hide its lines, bars and labels, and SHALL show the hidden-answer placeholder, as Requirement 65 does for the histogram.
11. WHEN the break-even result is not found, THE chart SHALL draw three lines and no break-even line.
12. WHEN the target is not above the buy price or the stop is not below it, THE chart SHALL not draw and SHALL show no figure.
13. THE chart SHALL show each level by position, line style and label, and not by colour alone.
14. THE panel SHALL hold a Details button "Price levels as a list", closed on load, whose block is the existing price ladder list with its numbers unchanged.
15. THE chart SHALL hold no animation and no `<defs>` gradient.
16. THE labels SHALL stay readable and unclipped at 400px, in English and in Bengali, by the SVG scaling to the panel width and by labels no longer than the viewBox allows (a long Bengali label SHALL wrap onto a second `<tspan>` line below the first, 16 units lower, with the label spacing of criterion 6 applied to both lines).
17. THE Requirement 138 text SHALL replace the Requirement 118 text that withdrew the chart.
18. THE test suite SHALL check the geometry function, each stroke and fill value, the accessible name, the hidden and too-tight cases and the three-line case.

### Requirement 139: Checks_Panel

**User Story:** As a trade checker user, I want the five checks in a panel beside the chart, so that I compare each value to its limit.

#### Acceptance Criteria

1. THE Check_Tab SHALL place the Price_Chart panel and the Checks_Panel side by side in one row with a gap of 1.25rem, the chart panel at flex 1 1 18.75rem and the Checks_Panel at flex 1 1 16.25rem, wrapping below 1440px, with no `order` rule.
2. THE Checks_Panel SHALL keep the box of row 40 of the difference table and a title of 0.8125rem in `#b6a9cc`.
3. EACH check row SHALL show a glyph and the name at the left, and the "value / limit" text at the right in tabular digits, at 0.875rem, in two columns.
4. THE glyph SHALL be a decorative element with `aria-hidden="true"`: a cross for a failed check and a tick for a passed one, so that the state shows by shape.
5. THE failed row name and glyph SHALL use the primary orange and the passed row name and glyph SHALL use the correct colour, each at 4.5 to 1 or more on `#1c1530`.
6. THE words Pass and Fail SHALL stay in each row as visually hidden text, and the `textContent` of the row's name and value SHALL stay as today.
7. THE row names and limits SHALL stay the existing texts (including "Loss at stop, before costs" and "Reward after costs") and the numbers SHALL stay the app's numbers.
8. THE "Show every charge" button SHALL sit at the bottom of the panel, 44px tall, with the style of row 44 of the difference table, and SHALL open the existing charges tables, closed on load.
9. THE row SHALL keep each value on one line, and the name MAY wrap onto a second line, at 400px.
10. WHILE the stop is too tight, THE rows that divide by 1R SHALL hide their R figures, as Requirement 33 states.
11. THE tests that read the Pass and Fail words visually or the three-column template MAY change as Appearance_Only_Tests under Requirement 145, and the `textContent` and class-string assertions of Requirement 74 criterion 6 SHALL stay.

### Requirement 140: Haunted_Stone drawing

**User Story:** As a trade checker user, I want the warning stones to look like old haunted gravestones, so that a warning is easy to spot and fits the theme.

#### Acceptance Criteria

1. EVERY Haunted_Stone SHALL be a stone with a vertical grey gradient from about `#6e7176` at the top to about `#43464b` at the bottom, a dark edge (about `#2a2c30`, 1px or 2px), deep cracks drawn as dark strokes, moss at the base, a soft green glow behind it, a low static mist at the base and a dark soil base.
2. A Haunted_Stone SHALL tilt by at most 2 degrees when it is a large stone (the Verdict_Card stone and the stones with text), and by at most 4 degrees when it is a small Simulate stone.
3. SOME stones (every third stone, and the Verdict_Card stone) SHALL have a chipped corner drawn as a cut in the outline.
4. EVERY Haunted_Stone SHALL have the RIP_Shapes engraved: the letters R, I and P drawn as paths (a dark engraved fill with a one-unit lighter offset on the lower right), with no `<text>` element and no font.
5. THE RIP_Shapes SHALL be decorative and SHALL sit in an element with `aria-hidden="true"` that replaces the dagger mark of the warning stone; THE dagger content (`\2020`) SHALL be removed from the Check tab and from the Simulate stones.
6. THE RIP_Shapes SHALL be centred horizontally on the stone: the horizontal centre of the RIP paths SHALL equal the horizontal centre of the stone art within 0.5 units of the art width, on every stone size.
7. THE RIP_Shapes SHALL sit in the upper part of the stone, clear of any text: the bottom of the RIP paths SHALL be above 45% of the stone art height, and the stone text SHALL start below the RIP_Shapes.
8. THE RIP_Shapes SHALL tilt together with the stone, by being a child of the stone element that carries the tilt.
9. THE stone art SHALL be original SVG data images on CSS backgrounds or empty elements, with no external image, no font file and no animation, and gradients and soft glows MAY be used.
10. THE glow, the mist, the soil and the moss SHALL be static and SHALL stay in the outer 12% margins and the base of the stone art, painted behind the text.
11. THE decorative layers SHALL ignore pointer events and SHALL be hidden from assistive technology, and THE stone text SHALL sit in an element above them in stacking order.
12. THE Haunted_Stone art SHALL work at three sizes: the Verdict_Card stone (4rem by 4.75rem), the warning stones with text (width from the grid column, height from the text), and the small Simulate stone (1.875rem by 2.375rem, Requirement 115 criterion 4), with the RIP_Shapes still readable as three shapes at the smallest size.
13. THE bottom scenery SHALL NOT change, and THE Requirement 4 criterion 8 and Requirement 46 criterion 7 limits SHALL stay in force for the scenery.
14. THE test suite SHALL read the stone art and CSS text and check: the gradient stops, the absence of a `<text>` element, the absence of external URLs, the RIP centre and vertical bounds from the path coordinates (with a hand-worked example in a comment), the tilt limits, the `aria-hidden` mark, the removal of the dagger, and `pointer-events: none` on the layers.

### Requirement 141: Stone_Area and stone text

**User Story:** As a trade checker user, I want every fired warning visible as a stone under the chart and the checks, so that I miss none of them.

#### Acceptance Criteria

1. THE Card column SHALL show the Stone_Area after the chart row and the Checks_Panel, and before the footer.
2. THE Stone_Area SHALL hold, under a small heading from the existing key `trade.app.section.warnings`, one Haunted_Stone for each fired warning after the main warning, in `WARNING_IDS` order, so that every fired warning shows once, the main one in the Verdict_Card.
3. WHEN only one warning fired or none, THE Stone_Area SHALL show no stone and no empty box, and the heading SHALL stay hidden.
4. THE Stone_Area SHALL keep the grid rules of Requirement 72 (one, two and three columns by container query, a lone last stone one column wide and centred), without the first-child card rules of Requirement 110.
5. EACH stone SHALL show, in this order: the RIP_Shapes, the warning text with the observed value and the threshold, the warning name with its shape mark, all from the existing keys.
6. THE stone text SHALL be white (`#ffffff` or the text token if it is white) and SHALL have a contrast ratio of at least 4.5 to 1 against the lightest colour of the stone behind it (about `#6e7176`, ratio 5.05 to 1).
7. NOTHING (RIP_Shapes, cracks, moss, glow, mist or soil) SHALL cover the stone text, and the stone height SHALL grow to hold the whole text, so that no text is clipped or overflows.
8. AT 400px, THE Stone_Area SHALL use one column, SHALL cause no sideways scrolling, and a stone tilted by 2 degrees SHALL not extend outside the Card, by a margin of at least 0.5rem on each side.
9. THE Stone_Area SHALL be in the document after the Checks_Panel in DOM order, with no `order` rule.
10. THE stones SHALL keep their state mark and text so that no state shows by colour alone.
11. THE test suite SHALL check the contrast figure with a hand-worked example in a comment, the stacking order of text over layers, the DOM order, the single-warning case and the 400px one-column rule.

### Requirement 142: Footer and the content below the Mockup_Area

**User Story:** As a trade checker user, I want the footer line of the mockup and the extra detail under it, so that the screen matches the design and no statement is lost.

#### Acceptance Criteria

1. THE first footer line SHALL hold the charge sources and the date checked at the left and "Not investment advice" at the right, in 0.75rem `#8f83a8`, with a gap of 0.5rem, wrapping, with `justify-content: space-between`.
2. WHEN the first footer line wraps, THE "Not investment advice" text SHALL start at the left edge of the line.
3. THE Results, Charges, Break-even and Edge check sections SHALL show after the first footer line, in that order, each keeping its heading, content and `aria-labelledby`.
4. THE scope statement, the 1R definition, the assumption statements, the "which exit" line and the Simulate independence statements SHALL show after those sections, on screen with no button press.
5. THE Mockup_Area SHALL end with the first footer line, so that at 1440px the area above it matches the mockup.
6. THE app SHALL fill the Shell footer slot with the first footer line, then the sections of criterion 3, then the statements of criterion 4, and the Shell SHALL render no empty Below_Region on the Check tab.
7. THE other tabs SHALL keep their group 9 and group 10 footers.
8. THE tests `tests/trade-checker/ui-footer-no-push-css.test.ts` and the Below_Region cases of `tests/trade-checker/ui-example-a11y.test.tsx` MAY change as Appearance_Only_Tests under Requirement 145, each with the reason stated in the task, and no number or text assertion SHALL change.

### Requirement 143: Bengali, 400px, keyboard and tap targets

**User Story:** As a Bengali-speaking learner on a phone or with a keyboard, I want the new Check tab to work in my language, at a small width and without a mouse.

#### Acceptance Criteria

1. AT 400px, in English and in Bengali, THE Check tab SHALL cause no sideways scrolling, SHALL clip no label and SHALL overlap no element.
2. EVERY button, tab, pill button, range input, number box and Details button SHALL have a Tap_Target of at least 44px by 44px and at least 8px between adjacent targets.
3. THE keyboard reading order SHALL follow the DOM order: Header, Stage panel controls, Verdict_Card, tiles, Price_Chart panel, Checks_Panel, Stone_Area, footer, and every control SHALL show the focus ring of at least 3px.
4. EVERY decorative glyph, stone and chart ornament SHALL be hidden from assistive technology, and the chart SHALL have an accessible name and the list alternative of Requirement 138 criterion 14.
5. THE heading order SHALL stay sound: one `h1`, then an `h2` for each block (the verdict as a status region, the tiles, the price levels, the checks, the warnings and the footer sections), with the existing keys.
6. THE Check tab SHALL keep the `lang` attribute and the focus on the language toggle when the language changes.
7. THE contrast rules of Requirement 5 SHALL hold for every new text and glyph colour.
8. THE test suite SHALL check the CSS and the markup for criteria 1 to 5, and the hand check SHALL confirm criterion 1 at 400px in both languages. This check is for the user.

### Requirement 144: New text and Bengali entries

**User Story:** As a Bengali-speaking trade checker user, I want every new text in my language, so that nothing ships in one language only.

#### Acceptance Criteria

1. EVERY new user-facing text (the More_Inputs_Block button label, the Price_Chart title, labels and accessible name, the "Price levels as a list" button, the visually hidden legend if it needs a new key) SHALL go through the Trade checker Catalogue as a `trade.*` key.
2. EACH new English entry SHALL be a plain string, and EACH new Bengali entry SHALL be a Needs_Review_Entry that addresses the reader as আপনি where it addresses the reader.
3. THE group 11 work SHALL reuse an existing key wherever one carries the same text, and SHALL add no `ui.` key.
4. THE English and the Bengali version of each key SHALL have the same `{name}` placeholders.
5. THE group 11 work SHALL write each Bengali edit through the editor tool only, in UTF-8 with no byte-order mark.
6. THE Bengali text SHALL use Western digits and the symbols ₹ and $ as the existing text does.
7. THE keys test, the placeholder test and the trade keys test SHALL pass unchanged.

### Requirement 145: Test handling for group 11

**User Story:** As a maintainer, I want one list of the tests that group 11 may change, so that no logic test is weakened.

#### Acceptance Criteria

1. THE Group_11 work MAY change an Appearance_Only_Test (a test that checks layout, appearance, markup structure or DOM order), and THE task SHALL name the test, the assertion and the reason for each change.
2. THE Group_11 work SHALL NOT change a logic test, a key-coverage test, an accessible-name test or a Protected_File.
3. IF a logic test, a key-coverage test, an accessible-name test or a Protected_File fails, THEN THE task SHALL stop and report the test and the assertion.
4. THE following tests MAY change under criterion 1, only in the assertions named: the tab bar border and background assertions (Requirement 134); the tests that look for sliders, the Risk box, the Shares override or the legend in the main panel (Requirement 135); the tombstone grid, tombstone fit and verdict card CSS tests that read the first-child card rules or the old stone colours, drawing or dagger (Requirements 136, 140 and 141); the ladder and checks column tests, the Pass and Fail visible-text assertions and the narrow checks rule tests (Requirements 138 and 139); the footer and Below_Region placement tests (Requirement 142); and the DOM-order test of `tests/trade-checker/ui-example-a11y.test.tsx`.
5. THE tests that check the numbers on screen, the `textContent` of values and names, the hidden-answer behaviour and the too-tight verdict SHALL pass unchanged.
6. THE Group_11 work SHALL add a CSS-text or markup test for each requirement of this group, each with a hand-worked example in a comment where a formula, a fit or a contrast figure is checked.
7. THE hand check SHALL confirm at 1440px and at 400px, in English and in Bengali, the whole Check tab against `design-ref/trade-check.png`. This check is for the user.

**Changed in group 11 (follow-up): six Trade Check changes.** These override the earlier group 11 requirements and the mockup where they differ. They apply in English and in Bengali; each new Bengali entry is a Needs_Review_Entry. No calculation, no file under `apps/trade-checker/src` and no Protected_File changes.

1. Checks panel: the "Show every charge" button is replaced at the bottom of the panel by a compact summary table with the columns "At target" and "At stop" and the rows buy-side total, sell-side total and round-trip total. The table uses only the existing `atTarget` and `atStop` values, the same formatter, currency symbol and hidden-answer handling as ChargesTable, and its own class (not `trade-charges`). Under it, a link "See below for more details" goes to the Charges heading and is at least 44px tall. The two full charge tables are always visible in the Charges section. Changed in group 17: the Charge_Card replaces the two tables (Requirement 194), and the summary table is headed "Charges (fees and taxes)" (Requirement 192).
2. Warning stones are thin and tall, about 10rem wide, in a centred wrapping row with equal height per row and two per row at 400px. Stone text is at least 0.875rem and wraps. Soil and moss have a fixed height, and bottom padding keeps the text clear of them. RIP is centred above the text, the tilt is kept and nothing overflows. The Verdict_Card and the Simulate stones do not change.
3. Price chart labels: the target and break-even labels sit above their lines, and the buy and stop labels sit below them, as in `design-ref/trade-check.png`. No line passes through any label, including a two-line label, and labels never overlap or leave the drawing, including when prices are very close. `price-chart-layout.ts`, the viewBox and the layout test positions may change.
4. The sentence that says the two cost warnings use different sale prices is 0.8125rem and in the muted colour.
5. The "Trade figures" heading is hidden visually only and stays available to screen readers.
6. The first footer line groups the sources, the date checked, the product and the broker at the left, and "Not investment advice" at the right, and wraps on narrow screens.

### Requirement 146: Haunted sounds

**User Story:** As a learner, I want the sounds to feel haunted but stay soft, so that the Halloween mood is stronger and nothing is harsh.

#### Acceptance Criteria

1. THE Sound_Module SHALL play, as the wrong sound, a soft wavering ghost "whoo" that lasts 0.55 seconds, which is under the 0.6 second limit of Requirement 35 criterion 2.
2. WHEN a submit shows a step because the hints or the tries ran out, THE Sound_Module SHALL play one ghost wail of 1.6 seconds instead of the wrong sound.
3. WHEN a submit shows several steps, THE Sound_Module SHALL play the ghost wail once, and THE Sound_Module SHALL play the wrong sound and the ghost wail never together for the same submit.
4. WHEN the learner makes the first click on the page, THE Sound_Module SHALL play one opening sound of 2.4 seconds, once for each page load.
5. IF the Mute_Button has muted sound by the action of the first click itself, THEN THE Sound_Module SHALL skip the opening sound for the rest of the page load.
6. WHEN the learner makes the first click on the page, THE Sound_Module SHALL start a very quiet eerie drone that fades in over 3 seconds and then keeps playing.
7. IF sound is muted at the first click, THEN THE Sound_Module SHALL start the drone when the learner unmutes.
8. WHEN the learner activates the Mute_Button to mute, THE Sound_Module SHALL silence every sound at once, including sounds that are already playing.
9. WHILE the browser tab is hidden, THE Sound_Module SHALL be silent.
10. WHEN the browser tab becomes visible again, THE Sound_Module SHALL bring sound back unless the Mute_Button has muted it.
11. THE Sound_Module SHALL keep every rule of Requirements 35 and 36 that this requirement does not change, namely: no audio file, no storage, a volume cap of 0.25, no sound before a user action, and silence with no error to the learner when the browser has no Web Audio API.
12. THE test suite SHALL check criteria 1 to 11 with a fake audio context, including each duration, the once-only rules, the mute and hidden-tab behaviour and the volume cap.

### Group 13 introduction note: Simulate account figures

Group 13 (Requirements 147 to 161) adds account figures to the Simulate tab of the Trade app. It adds a pure calculation of the account balance after each trade of each simulated run, two deepest-drop tiles in place of the two loss tiles, a read-only "Risk per trade" row, a zero-account sentence, a chart "Account over {trades} trades", and a bad-luck label on the histogram. It runs after group 12 and before task 8.

**Product-rule conflict.** The product rules list the Monte Carlo losing-streak simulator and say that no feature is added that they do not list. They do not list deepest-drop tiles, an account chart or a risk row. The user asked for these in this group, so this group builds them, and the product rules file is not changed here. The user should confirm that the product rule is read as widened for these items. Every other product rule stays: stocks and ETFs only, no advice wording, and the statement that trades are independent.

**Evidence limit.** The criteria come from reading the Simulate sources under `apps/trade-checker/src/simulator` and `apps/trade-checker/ui`, the catalogues, and the tests under `tests/trade-checker` and `tests`. No one has viewed the running app, so each criterion that depends on how the page looks carries a CSS-text or markup test and a hand check item for the user.

**Terms.**
- **Win_Size**: the net target profit after costs, `position.netTargetProfit`. It may be zero or negative.
- **Loss_Size**: the net stop loss after costs, `position.netStopLoss`. It is a positive amount.
- **Outcome_List**: a list with one entry for each trade of one run, each entry a win or a loss.
- **Balances_Function**: the function `balancesFor(account, winSize, lossSize, outcomes)` in `apps/trade-checker/src/simulator/accounts.ts`.
- **Drop_Function**: the function `deepestDropPercent(balances)` in the same file.
- **Account_Simulator**: the function `simulateAccounts` in the same file. Its name is fixed here so that the tests and the design agree.
- **Balance_List**: the list of n + 1 balances that the Balances_Function returns for a run of n trades.
- **Drop_List**: the list of the deepest drop of every run, in run order.
- **Sample_Trades**: the trade numbers at which the Account_Simulator records the balance percentiles.
- **Account_Band**: for each sampled trade, the 5th, the 50th and the 95th nearest-rank percentile of the balances of all runs at that trade.
- **Drop_Tile**: one of the two tiles "Typical deepest drop" and "Bad-luck drop".
- **Risk_Row**: the read-only row "Risk per trade" in the Simulate Stage.
- **Account_Chart**: the inline SVG chart "Account over {trades} trades" with its caption and text summary.
- **Histogram_Panel**: the panel of the existing histogram `apps/trade-checker/ui/streak-histogram.tsx`.
- **Account_Panel**: the panel that holds the Account_Chart, its caption and its text summary.
- **Bad_Luck_Label**: the histogram label "{streak}+: at least 1 run in 20".
- **Hidden_Figure**: a figure for which the formatter returns the hidden-answer label in place of its text, as Requirement 65 reads it.

**Settled decisions.**
- `simulateStreaks`, the existing figures (`summarise`, `hitShare`, `streakLoss`, `streakLossPercent`) and the 2000 runs stay as they are. The Account_Simulator reads the same random stream in the same order, so the streak figures and the account figures describe the same runs.
- Account balances use fixed amounts for each win and each loss. They do not compound. A balance that reaches zero stays zero.
- The Risk_Row, while the Loss_Size is a Hidden_Figure, stays in the Stage and shows the hidden-answer label in place of its value. This is the reading of "hidden whenever the loss size is hidden" that Requirement 152 uses, and the user should confirm it.
- The catalogue keys of the two removed loss tiles stay in both Catalogues. The key `trade.sim.tile.percent.value` ("{percent}%") is reused by the Drop_Tiles (Requirement 158).
- The old Simulate result sentences stay removed (Requirement 64). The loss amount over a bad-luck streak no longer shows on a tile, and the Streak_Loss_Line shows the percent figure only while it is above 100.

### Group 13, Simulate account figures

### Requirement 147: Account balances of one run

**User Story:** As a trade checker user, I want the account value after each trade of a simulated run, so that the simulator can show how the account moves.

#### Acceptance Criteria

1. WHEN the Balances_Function receives an account, a Win_Size, a Loss_Size and an Outcome_List of n trades, THE Balances_Function SHALL return a Balance_List of n + 1 balances whose first value equals the account.
2. WHILE no balance of the run has reached zero or less, THE Balances_Function SHALL give the balance after trade i as account + wins × Win_Size − losses × Loss_Size, with wins and losses counted in the first i outcomes.
3. WHEN a balance is zero or less, THE Balances_Function SHALL give that balance as 0, and SHALL give 0 for every later balance of the run, including after a later win.
4. WHERE the Win_Size is zero or negative, THE Balances_Function SHALL apply the same formula, because the Win_Size is the net target profit after costs and costs can equal or exceed the gain.
5. THE Balances_Function SHALL round no value.
6. IF the account is not a finite number above zero, or the Loss_Size is not a finite number above zero, or the Win_Size is not a finite number, THEN THE Balances_Function SHALL throw a `RangeError`.
7. THE test suite SHALL check three hand-worked examples, each with its working in a comment:
   - Account 1000, Win_Size 200, Loss_Size 100, outcomes win, loss, loss, win, loss: the balances are 1000, 1200, 1100, 1000, 1200, 1100, from 1000 + 200 = 1200, 1200 − 100 = 1100, 1100 − 100 = 1000, 1000 + 200 = 1200, 1200 − 100 = 1100.
   - Account 250, Win_Size 200, Loss_Size 100, outcomes loss, loss, loss, win: the balances are 250, 150, 50, 0, 0, because 50 − 100 = −50 is zero or less and so is 0, and the later win leaves 0.
   - Account 1000, Win_Size −10, Loss_Size 100, outcomes win, loss: the balances are 1000, 990, 890, from 1000 − 10 = 990 and 990 − 100 = 890.

### Requirement 148: Deepest drop of one run

**User Story:** As a trade checker user, I want the deepest fall from a high point in each simulated run, so that I see how bad the worst stretch of a run was.

#### Acceptance Criteria

1. WHEN the Drop_Function receives a Balance_List, THE Drop_Function SHALL return the largest value of (peak − balance) ÷ peak × 100 over all balances of the list, with peak the highest balance up to and including that balance, starting at trade 0.
2. WHEN no balance of the list falls below the highest balance before it, THE Drop_Function SHALL return 0.
3. IF the Balance_List is empty or its first balance is not above zero, THEN THE Drop_Function SHALL throw a `RangeError`.
4. THE Drop_Function SHALL round no value.
5. THE test suite SHALL check three hand-worked examples, each with its working in a comment, and SHALL compare each result with a tolerance of 1e-9, because the formula divides before it multiplies:
   - Balances 1000, 1200, 1100, 1000, 1200, 1100: the peak is 1200 from trade 1, the lowest balance after it is 1000, and the drop is (1200 − 1000) ÷ 1200 × 100 = 16.666…. The drop at the last trade is (1200 − 1100) ÷ 1200 × 100 = 8.33…, which is smaller.
   - Balances 250, 150, 50, 0, 0: the peak is 250 and the drop to 0 is (250 − 0) ÷ 250 × 100 = 100.
   - Balances 1000, 990, 890: the peak is 1000 and the drop is (1000 − 890) ÷ 1000 × 100 = 11.

### Requirement 149: Account simulation of many runs

**User Story:** As a trade checker user, I want the account figures to come from the same simulated runs as the streak figures, so that the tiles, the histogram and the chart agree.

#### Acceptance Criteria

1. THE Account_Simulator SHALL take the win basis points, the trades per run, the run count, the seed, the account, the Win_Size and the Loss_Size.
2. THE Account_Simulator SHALL read one random stream, run by run and trade by trade, with `seedToState`, `nextState` and `isWin`, and SHALL never restart the stream between runs, so that for the same win basis points, trades per run, run count and seed, its runs are the runs of `simulateStreaks`.
3. THE Account_Simulator SHALL return the Drop_List, with one deepest drop for each run, in run order.
4. THE Account_Simulator SHALL record the balances at the Sample_Trades, where k is the smaller of the trades per run and 100, and the Sample_Trades are floor(j × trades per run ÷ k) for j = 0 to k, worked out with whole-number arithmetic.
5. THE Account_Simulator SHALL return, for each sampled trade, the 5th, the 50th and the 95th nearest-rank percentile of the balances of all runs at that trade, by the nearest-rank rule of `rankFor`, giving the same values as `valueAtPercent`.
6. IF the win basis points are not a whole number from 0 to 10000, or the trades per run are not a whole number of at least 1, or the run count is not a whole number of at least 1, or the seed is not a whole number of at least 0, or the account is not a finite number above zero, or the Win_Size is not a finite number, or the Loss_Size is not a finite number above zero, THEN THE Account_Simulator SHALL throw a `RangeError`, as `simulateStreaks` does for its arguments.
7. THE test suite SHALL check these hand-worked examples, each with its working in a comment:
   - Win rate 0, account 1000, Win_Size 200, Loss_Size 100, 5 trades: every trade loses, so the balances are 1000, 900, 800, 700, 600, 500 in every run, every run ends at 500, every deepest drop is (1000 − 500) ÷ 1000 × 100 = 50, and the 5th, 50th and 95th percentiles are equal at every sampled trade because all runs are the same.
   - 250 trades: k is the smaller of 250 and 100, which is 100. For j = 1 the trade is floor(1 × 250 ÷ 100) = floor(2.5) = 2, and for j = 100 the trade is floor(100 × 250 ÷ 100) = 250.
   - 100 trades or fewer: k equals the trades per run, so every trade from 0 to the last is sampled.
8. THE test suite SHALL add one test that rebuilds a small run set (for example 3 runs of 4 trades) from `seedToState`, `nextState` and `isWin`, works out each run's Balance_List and deepest drop with the Balances_Function and the Drop_Function, takes the percentiles with `valueAtPercent`, and compares the result with the Account_Simulator.

### Requirement 150: Calculation file rules

**User Story:** As a maintainer, I want the new calculation in one pure file that leaves the existing simulator untouched, so that the streak figures stay trustworthy.

#### Acceptance Criteria

1. THE Balances_Function, THE Drop_Function and THE Account_Simulator SHALL live in the new file `apps/trade-checker/src/simulator/accounts.ts`.
2. THE file SHALL import only from `generator`, `constants` and `percentile` of the same folder, and SHALL NOT import `simulate.ts`, because two existing tests replace the module `simulate.ts` with a stand-in that holds `simulateStreaks` only.
3. THE file SHALL be Engine_Core code: no React, no DOM type, no browser global, no `Math.` call, no `toFixed`, `toPrecision` or `toLocaleString`, and no string that reads as a sentence, as the app source scan requires.
4. THE file SHALL leave `simulateStreaks`, `summarise`, `hitShare`, `streakLoss`, `streakLossPercent` and every other existing file under `apps/trade-checker/src` unchanged, except that `apps/trade-checker/src/simulator/index.ts` MAY gain one export line.
5. THE file SHALL hold named constants for the 5th percentile, and SHALL reuse the existing named constants for the 50th and the 95th percentile.
6. THE file SHALL hold no comment that reads as a planning note, as Requirement 39 states.
7. THE test suite SHALL cover each function of the file in a new test file under `tests/trade-checker`, with the hand-worked examples of Requirements 147 to 149, as Requirement 38 criterion 3 requires.

### Requirement 151: Drop tiles

**User Story:** As a trade checker user, I want tiles for the typical and the bad-luck deepest drop, so that I see how far the account can fall from a high point.

#### Acceptance Criteria

1. THE Simulate_Tab Card SHALL show four tiles in one list, in this order: Typical streak, Bad-luck streak, Typical deepest drop, Bad-luck drop. THE third and fourth tiles SHALL replace the tiles "Loss over a bad-luck streak" and "Same loss as a share of the account".
2. THE tile "Typical deepest drop" SHALL show the median of the Drop_List, taken with `valueAtPercent` at the 50th percentile, with the note "At least half of the runs fell no further than this, measured from a high point."
3. THE tile "Bad-luck drop" SHALL show the 95th nearest-rank percentile of the Drop_List, taken with `valueAtPercent`, in the wrong text token, with the note "At least 95 in every 100 runs fell no further than this."
4. THE Drop_Tile figure SHALL go through the formatter with 1 decimal and SHALL be followed by the percent sign, from the existing key `trade.sim.tile.percent.value`.
5. WHILE a Drop_Tile figure is a Hidden_Figure, THE Drop_Tile SHALL show the hidden-answer label alone, with no percent sign.
6. THE tiles "Typical streak" and "Bad-luck streak" SHALL keep their title, figure, note and colours.
7. THE Drop_Tiles SHALL use the shared Simulate tile rules of Requirements 111 and 116, with labels in normal case (Requirement 128) and the figure on one line, and the Bad-luck drop title SHALL name the state so that colour is not the only signal.
8. THE Streak_Loss_Line of Requirement 63 SHALL keep its text, its condition (`streakLossPercent` above 100) and its place under the tiles.
9. THE test suite SHALL check both Drop_Tiles against a recomputation from the Drop_List, with a hand-worked example in a comment, and SHALL check that the two loss tiles are gone and that the Streak_Loss_Line is unchanged.

### Requirement 152: Risk per trade row

**User Story:** As a trade checker user, I want to see the risk of one trade as a share of my account next to the loss size, so that I read the loss in context.

#### Acceptance Criteria

1. WHILE the Simulate Stage shows the Loss_Size, THE Simulate Stage SHALL show the read-only row "Risk per trade" directly under the Loss_Size row.
2. THE Risk_Row SHALL show `streakLossPercent(Loss_Size, account)` through the formatter with 2 decimals, in the text "{percent}% of account, costs included".
3. THE Risk_Row SHALL be plain text and SHALL hold no input, no button and no tab stop.
4. WHILE the Loss_Size is a Hidden_Figure, THE Risk_Row SHALL show the hidden-answer label in place of its value, with no percent sign, no "of account" text and no number.
5. THE Risk_Row SHALL use its own class and its own rule, and SHALL leave the rules of `.trade-sim-win-size`, `.trade-sim-loss-size` and `.trade-sim-fact-value` as they are.
6. THE Risk_Row text SHALL wrap inside the Stage at 400px with no sideways scroll, and the percent figure itself SHALL stay on one line.
7. THE test suite SHALL check the value with a hand-worked example in a comment (for example Loss_Size 50 and account 1000 give 50 ÷ 1000 × 100 = 5.00, so the text reads "5.00% of account, costs included"), the position under Loss size, the hidden case and the read-only markup.

### Requirement 153: Zero-account sentence

**User Story:** As a trade checker user, I want the rule for an empty account stated, so that I read the chart and the drops correctly.

#### Acceptance Criteria

1. WHILE the Simulate_Tab Card shows its results, THE Card SHALL show the sentence "In this simulation, an account that reaches zero stops there."
2. THE sentence SHALL sit in the Card with the existing assumption sentences, outside the verdict box and outside `.trade-sim-results`.
3. THE sentence SHALL stay visible in learning mode, because it holds no number.
4. THE sentence SHALL hold no advice wording and no forecast claim.
5. THE test suite SHALL check that the sentence shows in English and in Bengali and sits outside the verdict box.

### Requirement 154: Account chart

**User Story:** As a trade checker user, I want a chart of how the account moves over the trades of the simulated runs, so that I see the spread of results and not only the streaks.

#### Acceptance Criteria

1. THE Account_Panel SHALL show the title "Account over {trades} trades", with the trades per run through the formatter, in the box style of Requirement 117 criterion 1.
2. THE Account_Chart SHALL be one original inline `<svg>` with `role="img"`, an accessible name, and a text summary that the SVG points to with `aria-describedby`.
3. THE Account_Chart SHALL draw a shaded band from the 5th to the 95th percentile of the Account_Band at each sampled trade, a line for the 50th percentile, and a dashed line at the starting account value.
4. THE Account_Chart SHALL place each sampled trade at x proportional to the trade number divided by the trades per run, and SHALL scale the vertical axis over the smallest and the largest plotted value, including the starting account value.
5. WHEN the smallest and the largest plotted value are equal, THE chart geometry SHALL place every line and the band at the vertical middle, and SHALL perform no division by zero.
6. THE Account_Chart SHALL write the labels "start" (for the dashed line), "trade 0", "trade {trades}" and "middle value" (for the median line), and no other label inside the SVG.
7. THE Account_Panel SHALL show the caption "Shaded band: at each trade, at least 90 in every 100 runs are inside it. Line: the middle value at each trade."
8. THE text summary SHALL read "After {trades} trades, the middle account value is {middle}. At least 90 in every 100 runs are between {low} and {high}.", with the middle, low and high values taken from the 50th, 5th and 95th percentile at the last sampled trade.
9. THE chart SHALL write each money value with the currency symbol and 2 decimals through the formatter, and SHALL write each number through the formatter.
10. THE chart SHALL show each part by position, line style and label, and not by colour alone: the median is a solid line, the start is a dashed line, and the band is a filled area.
11. THE chart SHALL hold no animation, no inline `style` attribute, no inline colour value and no gradient, and SHALL take every colour from theme tokens through the stylesheet.
12. THE chart text SHALL keep the contrast of Requirement 5 criterion 1, and the band and the lines SHALL keep the 3 to 1 contrast of Requirement 5 criterion 6 against the panel colour.
13. THE chart drawing parts SHALL be hidden from assistive technology, because the text summary states the figures.
14. THE chart SHALL use class names of its own and none of the `trade-chart-*` class names of the Price_Chart.
15. THE chart geometry SHALL be a pure function in `apps/trade-checker/ui` that uses no `Math.` call, as the Trade_UI source scan requires, and that rounds no coordinate.
16. WHEN the simulator inputs are invalid and the Card shows no results, THE Card SHALL show no Account_Chart.
17. THE test suite SHALL check the geometry with a hand-worked example in a comment (for example account 1000, a low of 800 and a high of 1200 put the start line at the vertical middle), the flat-range case (account 1000, Win_Size 0 and a win rate of 100, so every balance is 1000), the labels, the caption, the summary text, the accessible name and the markup rules of criteria 11, 13 and 14.

### Requirement 155: Chart placement and chart text size

**User Story:** As a trade checker user, I want the chart beside the histogram when the Card is wide and below it when the Card is narrow, so that both stay readable at every width.

#### Acceptance Criteria

1. WHERE the Card content is at least 49rem wide, which is two panels of at least 24rem and a gap of 1rem, THE Simulate_Tab Card SHALL show the Histogram_Panel and the Account_Panel side by side, each taking half the row.
2. WHERE the Card content is less than 49rem wide, THE Simulate_Tab Card SHALL show the Account_Panel below the Histogram_Panel, each at the full width of the Card.
3. AT 400px and at 360px, in English and in Bengali, THE Simulate_Tab Card SHALL cause no sideways scrolling, SHALL clip no label and SHALL overlap no element.
4. THE DOM order SHALL be the Histogram_Panel and then the Account_Panel, so that the keyboard reading order follows the visual order.
5. THE rules of this requirement SHALL use neither the `order` property nor any `-reverse` direction.
6. THE text of the histogram (the most-common note, the tick numbers, the axis title and the Bad_Luck_Label) and the text of the Account_Chart SHALL look at least 9.6px and at most 14px on screen at 1440px, at 400px and at a Card content width of 49rem. THE on-screen size SHALL be worked out as the font size in the SVG × the SVG width ÷ the `viewBox` width, as Requirement 129 criterion 1 states, with each step of the width arithmetic written in the test comment. For example, at 1440px the Card content is 804.67px, each panel is (804.67 − 16) ÷ 2 = 394.33px, the SVG is 394.33 − 2 − 36 = 356.33px, and a font size of 10 in a `viewBox` of 320 gives 10 × 356.33 ÷ 320 = 11.1px.
7. THE test suite SHALL check the layout rules and the parent rules the result depends on in the CSS text, and the hand check SHALL confirm at 1440px, at 400px and at 360px, in English and in Bengali, the placement and the text size. This check is for the user, because jsdom has no layout.

### Requirement 156: Histogram bad-luck label

**User Story:** As a trade checker user, I want the histogram to mark where the worst one in twenty runs begin, so that I read the bad-luck streak on the chart.

#### Acceptance Criteria

1. THE histogram SHALL show the label "{streak}+: at least 1 run in 20", with the streak taken from the 95th-percentile streak (`summarise(list).high`) through the formatter with 0 decimals.
2. THE Bad_Luck_Label SHALL be an SVG `<text>` element in the wrong text token, with a class of its own that is not `trade-histogram-note`, `trade-histogram-tick` or `trade-histogram-axis`.
3. THE histogram `viewBox` SHALL extend upward, with a smaller minimum y, a width of 320 and a larger height, and SHALL keep every existing coordinate of the bars, the base line, the note, the ticks and the axis title.
4. THE Bad_Luck_Label SHALL sit in the new band above the existing note line, so that it overlaps neither the most-common note nor any bar.
5. THE Bad_Luck_Label SHALL sit at the first bar that is at or above the bad-luck streak, and SHALL use the same start, middle or end anchor rule as the most-common note, so that the label stays inside the `viewBox` width in English and in Bengali.
6. WHILE the histogram is hidden in learning mode (Requirement 65), THE Bad_Luck_Label SHALL be hidden with the bars.
7. THE test suite SHALL check the label text, its class and colour, the `viewBox` values, that every existing coordinate is unchanged, the band position with a hand-worked example in a comment, the anchor rule and the hidden case.

### Requirement 157: Learning mode hides the account figures

**User Story:** As a learner in learning mode, I want the account figures to leak no hidden answer, so that I cannot read the answer from a tile or the chart.

#### Acceptance Criteria

1. WHILE the Win_Size or the Loss_Size is a Hidden_Figure, tested on the money figure as the Simulate Stage shows it, THE two Drop_Tiles SHALL show the hidden-answer label alone, with no percent sign.
2. WHILE the Win_Size or the Loss_Size is a Hidden_Figure, THE Account_Panel SHALL keep its title and show the hidden-answer label in place of the band, the lines, the labels, the caption and the text summary, as Requirement 65 does for the histogram.
3. WHILE the Win_Size or the Loss_Size is a Hidden_Figure, no drop percent, no balance, no middle, low or high value and no Risk_Row percent SHALL appear anywhere in the document.
4. THE trades per run in the Account_Panel title SHALL stay visible while the Win_Size or the Loss_Size is a Hidden_Figure, because it is an input and not a related number.
5. WHILE a hidden value is shown as the hidden-answer label, THE value SHALL carry no currency symbol and no percent sign.
6. WHILE the Win_Size and the Loss_Size are not Hidden_Figures, THE Drop_Tiles and the Account_Chart SHALL show their figures.
7. THE test suite SHALL check each case on its own (only the Win_Size hidden, only the Loss_Size hidden, and both), and SHALL scan the whole document text for every figure text of the Drop_Tiles, the Account_Chart and the Risk_Row, with a hand-worked example in a comment.

### Requirement 158: New text and Bengali entries

**User Story:** As a Bengali-speaking trade checker user, I want every new text of this group in my language, so that nothing ships in one language only.

#### Acceptance Criteria

1. EVERY new user-facing text of this group SHALL go through the Trade checker Catalogue as a `trade.*` key, with no hard-coded text in JSX and no hard-coded `aria-label`. THE new texts are: the two Drop_Tile titles and notes, the Risk_Row label and value text, the zero-account sentence, the Account_Panel title, the accessible name of the chart, the labels "start", "trade {trade}" and "middle value", the caption, the text summary, and the Bad_Luck_Label.
2. THE accessible name of the Account_Chart SHALL name the chart, the trades per run and the number of simulated runs, and SHALL tell the reader that the text below summarises the data, with no figure that learning mode hides.
3. THE Drop_Tiles SHALL reuse the key `trade.sim.tile.percent.value`, and the hidden-answer text SHALL reuse the key `trade.learn.hidden`.
4. EACH new English entry SHALL be a plain string, and EACH new Bengali entry SHALL be a Needs_Review_Entry that addresses the reader as আপনি where it addresses the reader.
5. THE English and the Bengali version of each key SHALL have the same `{name}` placeholders, and the text of both versions SHALL use Western digits.
6. THE Trade_App text of this group SHALL hold no advice wording and no forecast claim, and each statement SHALL describe simulated runs.
7. THE Implementer SHALL write each Bengali entry in `apps/trade-checker/i18n/bn.json` through the editor tool only, in UTF-8 with no byte-order mark. THIS requirement text writes no Catalogue entry.
8. THE group 13 work SHALL add no `ui.` key, and THE catalogue tests, the key tests and the placeholder tests SHALL pass unchanged.

### Requirement 159: Limits of group 13

**User Story:** As a maintainer, I want group 13 limited to the account figures, so that the streak figures and the rest of the app stay as they are.

#### Acceptance Criteria

1. THE Simulate_Tab SHALL keep the number of runs at 2000, shown as plain text with no input.
2. THE Simulate_Tab SHALL show no R figure, no "half the runs" line and no win-rate slider.
3. THE group 13 work SHALL leave `simulateStreaks`, `summarise`, `hitShare`, `streakLoss` and `streakLossPercent` unchanged, and SHALL leave the verdict, the stones, the "1 in 20" line, the longest-streak sentence, the chance sentence and the runs note unchanged.
4. THE Simulate_Tab SHALL call `simulateStreaks` with the same arguments and under the same conditions as before group 13, and SHALL add no call.
5. THE Simulate_Tab SHALL run the Account_Simulator once for each change of its arguments (win rate, trades per run, seed, account, Win_Size, Loss_Size), and SHALL NOT run it again for a language change, a tab change or a change of the Check length.
6. THE Simulate_Tab SHALL keep the verdict box markup and the `StreakTiles` element in `apps/trade-checker/ui/simulator-panel.tsx`, because the tests of Requirement 115 read them.
7. THE group 13 work SHALL change only files under `apps/trade-checker` and `tests`, and SHALL change no file under `skeleton` and no Protected_File.
8. THE group 13 work SHALL add no dependency to any `package.json`.
9. THE group 13 work SHALL add no buy, sell or take-the-trade wording, and no forecast claim.
10. THE group 13 work SHALL keep Requirements 5, 7 and 143 for every new element, including the `prefers-reduced-motion` rule and the ban on `order` and `-reverse` in the Trade_UI stylesheet.

### Requirement 160: Test handling for group 13

**User Story:** As a maintainer, I want one list of the tests that group 13 may change, so that no logic test is weakened.

#### Acceptance Criteria

1. THE group 13 work MAY change an existing test only in the three ways of criteria 2 to 4, and THE task SHALL name the test, the assertion and the reason for each change.
2. THE group 13 work MAY replace the assertions about the two removed tiles ("Loss over a bad-luck streak" and "Same loss as a share of the account") in these tests: `tests/trade-checker/ui-simulator.test.tsx` (the loss and percent tile checks of `figuresShown`, of the win-rate 100 and win-rate 0 cases and of the learning-mode case), `tests/trade-checker/ui-sim-stage.test.tsx` (the loss and percent figures of `cardFigures` and `allFiguresShown`), `tests/trade-checker/ui-sim-streak-figures.test.tsx` (the four-tile case, the title and note case, the hidden loss and percent case and the case that works the tiles from the analysis), `tests/trade-checker/ui-sim-streak-loss-line.test.tsx` (the check that the percent tile holds "105.00%") and `tests/trade-checker/ui-sim-tiles-css.test.ts` (the `.trade-sim-tile-loss` and `.trade-sim-tile-percent` entries).
3. THE group 13 work MAY add the new input values to the fixtures of the tests of criterion 2 and of the tests that build a partial analysis, for example the `netTargetProfit` of the analysis in `tests/trade-checker/ui-sim-streak-loss-line.test.tsx` and the Drop_Tile inputs of the `StreakTiles` call in `tests/trade-checker/ui-sim-streak-figures.test.tsx`. THE new fixture values SHALL be chosen so that no new figure holds the text "105" in the case that checks the document for "105".
4. THE group 13 work MAY change the layout, markup and CSS assertions that this group makes wrong, namely: in `tests/trade-checker/ui-histogram-text-size-css.test.ts` the literal `viewBox` assertion, the full-Card-width model and the band values (the limits of at most 14px and at least 9.6px stay); in `tests/trade-checker/ui-sim-streak-figures.test.tsx` the check that the histogram is a direct child of the Card, because the histogram and the chart MAY share one wrapper element (Requirement 155).
5. THE group 13 work SHALL NOT change any other calculation test, logic test, shown number, shown text, accessible-name test or hidden-answer test.
6. THE following tests SHALL pass unchanged, and the group 13 design SHALL respect what they read: `tests/trade-checker/source-scan.test.ts` and `tests/trade-checker/ui-source-scan.test.ts` (no `Math.` in `src` and in `ui`, no JSX text, no `aria-label` literal, no inline colour, no `style`); `tests/trade-checker/ui-css.test.ts` (no `order`, no `-reverse`, a reduced-motion block); `tests/trade-checker/ui-values-nowrap-css.test.ts` (`.trade-sim-fact-value` and `.trade-sim-tile-value` stay on one line and `.trade-sim-tile-note` wraps); `tests/trade-checker/ui-sim-verdict-card-css.test.ts` (the verdict box markup, two paragraphs in it, and the `<StreakTiles` element); `tests/trade-checker/ui-sim-input-panel-css.test.ts` and `tests/trade-checker/ui-sim-run-again-bottom-css.test.ts` (the selector lists of the Win size and Loss size rule and of the Simulate column rule); `tests/trade-checker/ui-streak-histogram.test.tsx`, `ui-streak-histogram-hidden.test.tsx`, `ui-streak-histogram-css.test.ts` and `ui-streak-histogram-fills-css.test.ts` (the classes `trade-histogram-note`, `trade-histogram-tick` and `trade-histogram-bar`, and no animation word in the CSS block between the "Streak histogram" comment and `.trade-sim-stones-more`); `tests/trade-checker/ui-group11-a11y-order.test.tsx` (the `trade-chart-*` class names stay with the Price_Chart); `tests/trade-checker/ui-simulator.test.tsx` and `ui-sim-stage.test.tsx` (the `simulateStreaks` call counts); `tests/trade-checker/sim-keys.test.ts` and `tests/trade-checker/catalogues.test.ts`; and `tests/ui-panels-radius-css.test.ts`.
7. BINDING RULES for every group 13 task and every sub-agent: do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never `Set-Content`, `Out-File` or shell redirection. Before editing any code, read every existing test that reads the files the task changes, including generic tests that scan every CSS rule, catalogue or source file, and check each planned change against them. IF a task would need an existing test changed outside criteria 2 to 4, THEN THE Implementer SHALL NOT change that test or that task's code, SHALL report every conflict, SHALL skip the task and SHALL go on to the next task. After the task, THE Implementer SHALL run the full tests and the typecheck.
8. THE group 13 work SHALL add a test for each requirement of this group, each with a hand-worked example in a comment where a formula, a boundary or a layout figure is checked.

### Requirement 161: Task list for group 13

**User Story:** As a maintainer, I want group 13 split into four small tasks that end with a checkpoint, so that each step can be reviewed on its own.

#### Acceptance Criteria

1. THE task list SHALL add group 13 after group 12 with four tasks: 13.1 the calculation and its tests (Requirements 147 to 150); 13.2 the Drop_Tiles, the Risk_Row, the zero-account sentence and the learning-mode hiding of the tiles and the row (Requirements 151 to 153, 157 and 158 for those items); 13.3 the Account_Chart, its placement and text size, and the Bad_Luck_Label (Requirements 154 to 156, 157 and 158 for those items); 13.4 the checkpoint, which runs the full tests and the typecheck.
2. THE tasks SHALL run in the order 13.1, 13.2, 13.3, 13.4, and task 8 (the final hand check for the user) SHALL stay last.
3. THE task list SHALL end each group 13 task with the full test suite passing and the typecheck clean, stated in the task text.
4. THE task list SHALL list, in each task that changes it, each existing file and test that changes and the reason, as Requirement 38 criterion 4 and Requirement 160 criterion 1 require.
5. THE hand check of Requirement 155 criterion 7 SHALL be an item for the user in task 8.

### Requirement 162: Physics prediction radio look and tap target

**User Story:** As a Class 10 learner on a phone, I want the Predict choices to show small round radio buttons and a large tap area, so that I can see which choice I picked and select it easily.

#### Acceptance Criteria

1. THE Physics_App SHALL draw each radio button of the prediction group (`fieldset.hh-physics-prediction`, rows `.hh-physics-prediction__option`, built in `apps/physics/src/explore/prediction-group.tsx`) as a circle of 1.25rem by 1.25rem (20px at a 16px root).
2. WHILE a prediction radio button is unchecked, THE Physics_App SHALL draw the circle with a dark fill and a dark border, both read from `--hh-*` custom properties.
3. WHILE a prediction radio button is checked, THE Physics_App SHALL draw the circle in the orange of `--hh-color-primary`.
4. WHEN a prediction radio button receives keyboard focus, THE Physics_App SHALL show the existing focus ring of the `.hh-root input[type="radio"]:focus-visible` rule in `apps/physics/src/physics.css`.
5. THE Physics_App SHALL give each option row a minimum height of 2.75rem (44px at a 16px root).
6. WHEN the learner taps any point of an option row, including the empty space beside the label, THE Physics_App SHALL select that option.
7. THE override SHALL be written in `apps/physics/src/physics.css`, with selectors scoped to `.hh-physics-prediction` and with higher specificity than the shared shell rule `.hh-shell :is(input[type="checkbox"], input[type="radio"], input[type="range"])` (specificity (0,2,1)), so that the override wins whatever the load order.
8. THE `skeleton/shell.css` file SHALL stay unchanged, so that the checkboxes, the sliders and the Trade_App keep the 2.75rem rule.
9. THE override SHALL use plain CSS and `--hh-*` custom properties only, with no inline style, no `transition`, no new `@keyframes`, no `order` and no `-reverse`.
10. THE Physics_App SHALL leave the bats unchanged: no bat rule, element or `@keyframes` changes.

### Requirement 163: No break inside a formula or between a number and its unit

**User Story:** As a learner on a narrow screen, I want a formula such as "V = I × R" to stay on one line, so that I can read it without it splitting before "R".

#### Acceptance Criteria

1. THE Physics catalogues `apps/physics/i18n/en.json` and `apps/physics/i18n/bn.json` SHALL write a non-breaking space as the six-character escape `\u00a0` and never as the raw character, for every space between a number and its unit and for the spaces of a symbol formula as set out in criteria 2 and 3.
2. WHERE a formula is a Symbol_Formula (letters, numbers and operators, such as "V = I × R") of 15 characters or fewer, counted as written with normal spaces, THE catalogues SHALL write every space of the formula as `\u00a0`, so that the formula never breaks. Hand-worked count: "V = I × R" is 9 characters (V, space, =, space, I, space, ×, space, R), 9 is not more than 15, so no break.
3. WHERE a Symbol_Formula is longer than 15 characters, counted as written with normal spaces, THE catalogues SHALL keep the space before each "=" sign as a normal space, so that a line break may happen only just before an "=" sign, even when the formula has only one "=" sign, and SHALL write every other space as `\u00a0`. Hand-worked count: "1 ÷ R = 1 ÷ R1 + 1 ÷ R2" is 23 characters (1, space, ÷, space, R, space, =, space, 1, space, ÷, space, R1 is 2, space, +, space, 1, space, ÷, space, R2 is 2: 23), 23 is more than 15, so it keeps a normal space only before "=" and may break there. In a chain with several "=" signs, the space before each "=" stays normal and every other space is `\u00a0`.
4. WHERE a formula is a Word_Formula (written mostly in words, such as "Cost = energy in kWh × price per kWh" or "Total energy = energy for one day × number of days"), THE catalogues SHALL keep its normal spaces so that it may wrap, and SHALL write the space between a number and its unit inside it as `\u00a0`. THE task report SHALL list every Word_Formula left breakable, each with its key, its language and its text.
5. THE rule that a number and its unit never break SHALL stay for every text.
6. THE catalogue change SHALL change no word, number, symbol, key or review mark, and SHALL keep the `{ text, review }` shape of each Bengali entry.
7. THE two JSON files SHALL be edited with the editor tool only, SHALL stay UTF-8 without a byte-order mark, and SHALL NOT be changed by a PowerShell regular expression.
8. THE task SHALL work out, for every Symbol_Formula piece that can no longer break (from one "=" sign to the next, or from the start or end of the formula to the nearest "=" sign) and for every number-and-unit piece, its estimated width, and SHALL compare each width with the 160px Practise hint text column and with the 270px card text width at 360px (360 minus 2 × 16 shell side space, minus 2 × 28 Card padding, minus 2 × 1 border = 270), with the working written in a comment and in the report.
9. THE widths SHALL be estimates, because the font cannot be measured: the model is 0.7em per non-space glyph and 0.3em per space at 16px, and THE report SHALL write the model out. Hand-worked example: "V = I × R" with all spaces non-breaking has 5 non-space glyphs and 4 spaces, so 5 × 0.7 + 4 × 0.3 = 4.7em = 75.2px.
10. IF a piece is wider than the 160px Practise hint text column but fits the 270px card, THEN THE task SHALL accept the existing `overflow-wrap` fallback on `.hh-physics-practise`, SHALL list that piece in the report, and SHALL continue.
11. IF a Symbol_Formula piece is wider than 270px, THEN THE task SHALL report that piece and its width and SHALL stop, and SHALL NOT invent a fix. THE task SHALL NOT stop on a Word_Formula, because a Word_Formula wraps.
12. THE Physics_App SHALL cause no sideways scroll at 360px from any formula.

### Requirement 164: Limits and test handling for group 14

**User Story:** As a maintainer, I want one list of limits and test rules for group 14, so that no logic test is weakened and nothing outside the two fixes changes.

#### Acceptance Criteria

1. BINDING RULES for task 14.1 and every sub-agent: do not commit, push, check out, restore, reset, clean or stash. Edit files with the editor tool only, never `Set-Content`, `Out-File` or shell redirection.
2. BEFORE editing any code, THE Implementer SHALL read every existing test that reads the files the task changes, including the generic tests that scan every CSS rule, catalogue or source file, and SHALL check each planned change and each CSS declaration against them. THE Implementer SHALL name at least: the shared UI CSS test, the Physics theme CSS test, the `ui-css` and tap-size checks that read `skeleton/shell.css`, the catalogue, key and placeholder-parity tests, the Physics content tests that compare displayed text with catalogue text, the source and planning-word scans, and any test that searches strings for a normal space.
3. THE test exception SHALL be exactly one edit: in `tests/physics/catalogue.test.ts`, in the solution texts test (about line 308), the regex `(?<![0-9.])${escapeRegExp(shown)} ${escapeRegExp(unit)}` SHALL get `\u00a0` in place of the single normal space, and that character only. THE task SHALL change no other existing test.
4. IF a planned change conflicts with an existing test in any other way, THEN THE Implementer SHALL report all such conflicts at once and SHALL stop before editing anything.
5. THE Implementer SHALL report each changed assertion before and after.
6. THE group 14 work SHALL change no Protected_File: `scan.ts`, `app-scan.ts`, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` file and the Vitest config.
7. THE group 14 work SHALL change no file under `skeleton`.
8. THE group 14 work SHALL leave the Trade_App, the checkboxes, the sliders and the bats unchanged.
9. THE group 14 work SHALL add no key and no `ui.` key.
10. THE group 14 work SHALL add a CSS-text test, in a new test file, for each new CSS rule, with a hand-worked example in a comment where a size is checked (1.25rem = 20px at a 16px root; row minimum height 2.75rem = 44px).
11. THE group 14 work SHALL add a catalogue test, in a new test file, that proves only spaces changed: for each key, the English text and the Bengali text, with every `\u00a0` (U+00A0) read as a normal space, SHALL equal the old text, with the same keys and the same review marks. THE same test file SHALL also check that no Word_Formula has `\u00a0` anywhere except between a number and its unit, and that every Symbol_Formula longer than 15 characters (counted with normal spaces) has a normal space only before each "=" sign.
12. WHEN the task has finished, THE Implementer SHALL run the full tests and the typecheck, SHALL report the files changed, the changed assertion before and after, every Word_Formula left breakable (key, language, text), every piece accepted on the `overflow-wrap` fallback, the width model and the results, and SHALL stop.
13. THE radio plan of Requirement 162 SHALL stay as approved: selector `.hh-root .hh-physics-prediction .hh-physics-prediction__option input[type="radio"]` with specificity (0,4,1); `1.25rem`, `appearance: none`, `margin: 0`, `box-sizing: border-box`; unchecked uses the `--hh-color-field` fill and the `--hh-color-control-border` border; checked uses `--hh-color-primary`; the row has `min-height: 2.75rem`; the label fills the row, with an empty `::after` covering it.

### Requirement 165: Task list for group 14

**User Story:** As a maintainer, I want group 14 as one task placed before the final hand check, so that task 8 stays last.

#### Acceptance Criteria

1. THE task list SHALL add group 14 after group 13 (after task 13.4) with one task, 14.1, which carries out Requirements 162 to 164.
2. THE task list SHALL keep task 8 (the final hand check for the user) last, after task 14.1.
3. THE task list SHALL end task 14.1 with the full test suite passing and the typecheck clean, stated in the task text.
4. THE task list SHALL list in task 14.1 each file that changes (`apps/physics/src/physics.css`, `apps/physics/i18n/en.json`, `apps/physics/i18n/bn.json`, the new test files and, only where a normal-space-to-non-breaking-space assertion requires it, the existing test named at that point) and the reason.
5. THE hand check of the radio look, the tap target and the formula line breaks at 360px SHALL be an item for the user in task 8.

### Group 15 introduction note: five look fixes on the Physics Practise screen

Group 15 (Requirements 166 to 175) makes five look fixes on the Physics Practise screen (task 15.1, Requirements 166 to 172), against `design-ref/physics-practise.png` and `design-ref/physics-practise.html`, and two follow-up fixes found by measuring the running app (task 15.2, Requirements 173 to 175: Fix A, the circuit that moves on Practise, and Fix B, the circuit labels below 16px at 360px). It runs after group 14 and before task 8. It changes appearance only.

**Measured findings behind task 15.2.**
- Fix A. `.hh-shell__body` in `skeleton/shell.css` has `align-items: stretch`, so the Stage panel is as tall as the Card. The circuit is centred in the Stage, so it slides down when hints make the Card taller. Measured at 1536x730 after one wrong answer: circuit bottom 752px and status chip top 871px, both below the screen.
- Fix B. At 360px the circuit labels are 13.9px tall, below the 16px floor of Requirement 17.8. The label container is the panel content box: the panel width less 48px of padding and 2px of border, so 50px less. At a window of 360px that is 278px.
- The two-column layout in `skeleton/shell.css` is not made by a media query. `.hh-shell__body` wraps, and the columns sit side by side only while the Stage basis (35rem), the gap (1.5rem) and the Card basis (26.25rem) fit in the Shell width. That is 35 + 1.5 + 26.25 = 62.75rem = 1004px of Shell width. Requirement 173 states how to reach this from CSS.

**Evidence limit.** The criteria come from reading `apps/physics/src/physics.css`, `skeleton/shell.css`, the shared practise markup in `skeleton/src/ui/practise-parts.tsx`, `skeleton/src/update.ts`, the Physics circuit markup `apps/physics/src/circuit/circuit.tsx` and the mockup HTML. The running app was not viewed, so each criterion that depends on how the page looks carries a CSS-text or markup test and a hand check item for the user.

**Findings that shape the requirements.**
- The faint inner rectangle (Requirement 167) has a known cause. In `skeleton/shell.css`, `.hh-physics-stage { position: relative; }` makes that element the containing block of `.hh-physics-stage__shade`, so the inset shadow covers only that box instead of the whole panel, and the edge of that box shows. `tests/physics/stage-shade-panel.test.ts` misses this because it reads only `physics.css`. The fix is in `physics.css` only; `skeleton/shell.css` is not edited.
- The wires in `apps/physics/src/circuit/layout.ts` stop at the edges of the battery and ammeter bodies, so those bodies may become `fill: none`.
- In `skeleton/src/update.ts`, `feedback.messageKey` is null for an ordinary wrong value, even when a misconception matches. It is set only for a unit mismatch or a rejected input. So `aria-describedby` and `.hh-feedback__message` are not a wrong-try hook. The hook is the presence of `.hh-feedback__hint` or `.hh-feedback__misconception` inside the same `.hh-practise`. These classes are rendered by `practise-parts.tsx` when `feedback.hintKey` or `feedback.misconception` is set. By `update.ts`: a wrong value that leaves budget and ladder sets the hint (levels 1 to 3) and any matched misconception; a wrong value that reveals the step (ladder end or budget out) sets no hint and keeps any matched misconception; a rejected input keeps the hint of the current level (none at level 0) and no misconception; a correct answer and an advance set feedback to null. Requirement 170 states the rule.
- The earlier hints are `p.hh-feedback__earlier-hint` elements inside `div.hh-feedback__earlier`, each with the spans `hh-feedback__earlier-label`, `hh-feedback__earlier-text` and `hh-feedback__earlier-level`.
- The progress strip is `.hh-physics-steps` with `.hh-physics-steps__item`, `--current` and `--upcoming`, and `.hh-physics-steps__check` for the tick.
- The assumption list on Practise is the first `ul` after the first `h3` of `.hh-practise`, as `physics.css` selects it today (`.hh-physics-practise .hh-practise > h3:nth-of-type(1) + ul`).

### Requirement 166: Limits and test handling for group 15

**User Story:** As a maintainer, I want group 15 limited to Physics appearance, so that no logic, text or shared file changes.

#### Acceptance Criteria

1. THE group 15 work SHALL change only `apps/physics/src/physics.css` and, only where a class hook is truly needed and no existing selector can reach the element, one file under `apps/physics/src`, with the file and the reason named in the task.
2. THE group 15 work SHALL change no file under `skeleton`, no catalogue file (`en.json`, `bn.json`), no catalogue key and no logic, and SHALL change no shown text, no accessible name and no hidden answer.
3. THE bats SHALL stay exactly as they are: no bat rule, element or `@keyframes` SHALL change.
4. THE group 15 work SHALL change no Protected_File: `scan.ts`, `app-scan.ts`, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, any `tsconfig` file and the Vitest config.
5. BEFORE editing any code, THE Implementer SHALL read every existing test that reads the files the task changes, including the generic tests that scan every CSS rule, catalogue or source file, and SHALL check each planned change and each CSS declaration against them. THE Implementer SHALL name at least: the Physics theme CSS test, the label fit test, the stage and spider CSS tests, the hint-box and hint-stack tests, the header test, the shared UI CSS and tap-size checks that read CSS, the content-assumptions test, the visual-theme test, and the source and planning-word scans.
6. AN existing test that pins an appearance or layout style that one of the five fixes must change MAY be updated for that style only, and SHALL NOT be updated beyond it.
7. THE group 15 work SHALL NOT change a test of calculations, logic, key coverage, accessible names, shown text or hidden answers, and SHALL NOT change a Protected_File.
8. IF any other conflict with an existing test exists, THEN THE Implementer SHALL report every such conflict at once and SHALL stop before editing anything.
9. THE Implementer SHALL report each changed assertion before and after.
10. THE Implementer SHALL NOT commit, push, check out, restore, reset, clean or stash, and SHALL edit files with the editor tool only, never `Set-Content`, `Out-File` or shell redirection.
11. THE group 15 CSS SHALL keep the rules already in force: no `transition`, no new `@keyframes` in `physics.css` beyond the existing flicker, no inline style, no `order` or `-reverse` where already banned, `--hh-*` tokens only, no new palette value, the contrast rules of Requirement 5 (4.5 to 1 for text), and the 44px Tap_Target of Requirement 6 for controls. THE progress steps are not controls, so Requirement 6 does not apply to them.
12. THE group 15 work SHALL add a CSS-text or markup test in a new test file for each of Requirements 167 to 171, each with a hand-worked example in a comment where a size or a fit is checked.
13. WHEN the task has finished, THE full test suite SHALL pass and the typecheck SHALL report no error, and THE Implementer SHALL report the files changed, each changed assertion before and after, the fix applied for the faint rectangle in Requirement 167 criterion 1, and how the answer box looks after the answer is revealed (Requirement 170 criterion 8).

### Requirement 167: Larger, centred circuit with no inner rectangle

**User Story:** As a physics learner on a laptop, I want a large circuit centred in the dark stage, so that I can read every label and the panel looks like one clean box.

#### Acceptance Criteria

1. THE known cause of the faint inner rectangle SHALL be fixed in `apps/physics/src/physics.css` only: `skeleton/shell.css` sets `.hh-physics-stage { position: relative; }`, which makes that element the containing block of `.hh-physics-stage__shade`, so the inset shadow covers only that box instead of the whole panel and its edge shows. THE `skeleton/shell.css` file SHALL NOT be edited. THE task report SHALL state the fix applied.
2. THE fix SHALL make the shade reach every edge of the panel, so that the panel colour and the existing shade show evenly behind the circuit with no visible edge, and SHALL change no other look of the Stage. THE spider and the Assumptions button SHALL stay where they are, and nothing SHALL scroll sideways at 360px. THE battery and ammeter bodies MAY become `fill: none`, because the wires in `apps/physics/src/circuit/layout.ts` stop at their edges; WHERE a fill is kept, THE fix SHALL use the existing `--hh-color-stage` token and SHALL add no palette value. AN existing assertion about the shade placement (in `tests/physics/stage-shade-panel.test.ts` or another test) MAY change for this fix, as an Appearance_Only_Test under Requirement 166 criterion 6, and each such assertion SHALL be reported before and after.
3. WHILE the window is at a laptop width (1024px to 1440px) on the Practise step, THE circuit drawing SHALL be clearly larger than today and SHALL fill the width of the Stage panel inside its padding, as `design-ref/physics-practise.png` shows. Changed in group 15: this extends Requirements 17.3 and 51.1 for the laptop width.
4. WHILE the window is at a laptop width on the Practise step, THE Stage content SHALL be a vertical stack with the caption at the top, the circuit drawing centred vertically in the free space between the caption and the status chip, and the status chip below the drawing, reached by CSS in `physics.css` with no `order` rule and no change to the DOM order of Requirement 56.
5. THE circuit labels SHALL stay at least 16px and at most 24px tall on screen at every window width from 360px to 1400px, as Requirements 17.8 and 51.3 require, and THE label fit test MAY change only in the numbers that depend on the new drawing size, as an Appearance_Only_Test under Requirement 166 criterion 6, and SHALL still prove 16px to 24px at every width from 360px to 1400px with new hand-worked figures in a comment.
6. THE enlarged circuit SHALL overlap neither the spider nor the Assumptions button, and SHALL keep the spider position of Requirements 120 and 121 and the Assumptions button position of Requirement 98.3.
7. AT 360px, THE Stage SHALL cause no sideways scrolling, in English and in Bengali.
8. THE circuit SHALL keep its accessible name and `role="img"`, and THE status chip SHALL keep its text and its wrong-state look of Requirement 99.
9. THE test suite SHALL add a new test that reads both `skeleton/shell.css` and `apps/physics/src/physics.css` and checks the shade placement against both stylesheets, so that a containing-block issue such as `position: relative` on `.hh-physics-stage` is caught and the shade reaches every edge of the panel. THE test suite SHALL also check the stack layout of criterion 4, the absence of `order` and `-reverse`, and the absence of any new `transition`.
10. THE hand check SHALL confirm at a laptop width, at 360px, in English and in Bengali, that the circuit is large and centred, that no faint inner rectangle shows, that nothing overlaps the spider or the button, and that the page does not scroll sideways. This check is for the user, because jsdom has no layout.

### Requirement 168: Earlier hints as small quiet boxes

**User Story:** As a physics learner, I want my earlier hints shown as small quiet boxes below the current hint, so that I can reread them without them competing with the current hint.

#### Acceptance Criteria

1. THE Physics_App SHALL style each `.hh-feedback__earlier-hint` below the current Hint_Box as a small box with the muted text colour, a thin border (`--hh-border-thin` with a `--hh-*` border colour) and the box radius of Requirement 88 criterion 3.
2. EACH earlier hint SHALL align its label (`hh-feedback__earlier-label`), its text (`hh-feedback__earlier-text`) and its level (`hh-feedback__earlier-level`) on one consistent grid or flex row that wraps, with the Lantern_Helper at the start, so that the three parts read in order and never overlap.
3. THE text of every earlier hint SHALL stay fully visible: no `display: none`, no `visibility: hidden`, no `opacity: 0`, no clipping, no `overflow: hidden` that cuts text and no line clamp, in English and in Bengali, at 360px and at a laptop width.
4. THE earlier hint text and level SHALL keep a contrast ratio of at least 4.5 to 1 against the box background, as Requirement 5 criterion 2 requires.
5. THE DOM order of the hint stack, the class names, the Lantern_Helper levels and the position of Requirement 55 (outside the Hint_Box, below it, above the timing line) SHALL stay as they are, and the earlier hints SHALL stay smaller than the current hint.
6. THE test suite SHALL read the CSS text and check the border, the radius, the muted colour token, the alignment rule and the absence of any hiding or clipping declaration on the earlier hint rules. THE hint-stack tests and the ghost tests SHALL stay green.

### Requirement 169: Progress steps as joined pills

**User Story:** As a physics learner, I want the four steps drawn as pills joined by short lines, so that I see at a glance which steps are done, which is current and which are next.

#### Acceptance Criteria

1. THE Physics_App progress strip SHALL draw each `.hh-physics-steps__item` as a pill (radius 999px) and SHALL join consecutive pills with a short thin line drawn by CSS (a decorative `::before` or `::after` with empty generated content, hidden from assistive technology as Requirement 60 criteria 1, 2 and 6 require, with no character in it).
2. A done step SHALL show a green tick and green text in the existing correct colour token, `--hh-color-correct`. THE current step SHALL show an orange fill from `--hh-color-primary` with the dark button text token and bold weight. AN upcoming step SHALL show a muted outline and the muted text token.
3. EACH state SHALL show by a shape, weight or text change as well as colour: the tick and the word for a done step, bold weight for the current step, and an outline for an upcoming step. Requirement 5 criterion 7 SHALL hold.
4. THE strip SHALL keep `aria-current="step"` on the current item, the existing step texts, and the tick as `span` with `role="img"` and the accessible name from `physics.header.step-done`, as Requirement 60 criteria 8 to 10 require. THE strip SHALL add no new key and no markup beyond a class hook if one is truly needed.
5. WHERE the steps can wrap onto more than one row (below the one-row Header width of Requirement 89 criterion 4), THE joining lines SHALL be hidden, so that no line hangs at the end of a row. THE rule that hides them SHALL sit in a media or container query at the width where the Header wraps, and SHALL be stated with that width in the test comment.
6. THE text of each state SHALL keep a contrast ratio of at least 4.5 to 1 against its fill or the Header background, and the muted outline SHALL keep the 3 to 1 of Requirement 5 criterion 6 only where it carries information beyond the text.
7. THE strip SHALL cause no sideways scrolling at 360px and SHALL keep the label clip rules of Requirement 49 criterion 2.
8. Changed in group 15: this replaces the double and dashed border look of the current and upcoming steps (Requirement 16 criterion 4 stays: the current step is still marked by a shape or weight change as well as colour). THE `tests/physics/header.test.tsx` SHALL pass unchanged, and a CSS test that pins the double or dashed border of `.hh-physics-steps__item--current` or `--upcoming` MAY change for that style only.
9. THE test suite SHALL read the CSS text and check the pill radius, the three state looks, the joining line, its `aria-hidden`-safe construction and the wrap rule that hides it, with a hand-worked example in a comment.

### Requirement 170: Red border on the answer box after a wrong try

**User Story:** As a physics learner, I want the answer box to show a red border after a wrong try, so that I see which box to fix.

#### Acceptance Criteria

1. WHEN the last try of the current step was wrong, THE Physics_App SHALL draw the answer input with a border colour of `--hh-color-wrong` and the existing 2px border width of Requirement 105 criterion 3.
2. THE Physics_App SHALL detect the wrong state by CSS in `apps/physics/src/physics.css` only, from the presence of `.hh-feedback__hint` or `.hh-feedback__misconception` inside the same `.hh-practise` (for example with `:has()`). THE selector SHALL be scoped to `.hh-physics-practise`, SHALL NOT use `aria-describedby` or `.hh-feedback__message` as the hook (see the group 15 findings), and SHALL NOT match the answer input while neither class is present.
3. WHEN the step is answered correctly or the next step starts, THE red border SHALL be gone, because the engine sets the feedback to null for both. THE Implementer SHALL confirm from `skeleton/src/update.ts` and the practise UI (read only) that the two classes are rendered exactly in the wrong-try states, and SHALL state the result in the task report.
4. IF a rejected input (empty, not a number, out of range, unit missing) arrives before any wrong try, THEN THE answer box SHALL NOT turn red, because the hint level is 0 and the engine sets no hint and no misconception. IF a rejected input arrives after an earlier wrong try, THEN THE hint of that earlier wrong try is still shown, so THE border SHALL stay red.
5. THE existing hint and misconception messages SHALL stay, so that the wrong state is never shown by colour alone (Requirement 5 criterion 7).
6. THE red border SHALL keep a contrast ratio of at least 3 to 1 against the Card panel colour, from the existing `--hh-color-wrong` value (`#ff6b5b`), and THE focus ring of the shared focus rule SHALL stay visible when the input has focus.
7. THE test suite SHALL read the CSS text and check the selector, the token and the width, and SHALL render the Practise panel in five states: a wrong value with a misconception, a wrong value without one, a rejected input before any wrong try, a correct answer, and the next step. THE test SHALL check which states match the selector, with a hand-worked example in a comment. IF jsdom cannot match `:has()`, THEN THE test SHALL check the presence or absence of `.hh-feedback__hint` and `.hh-feedback__misconception` inside `.hh-practise` for each state, and THE CSS-text check SHALL cover the selector.
8. THE Implementer SHALL report how the answer box looks after the answer is revealed (budget out or ladder end, step shown): by `update.ts` the revealed feedback has no hint, so the border is red only where a misconception matched and is plain where none matched. THE Implementer SHALL check this against the markup and state what it actually does.
9. IF no hook exists in the existing DOM that tells a wrong try from a correct step or a new step without a change to `skeleton`, THEN THE Implementer SHALL stop and report, and SHALL NOT change any file under `skeleton`.

### Requirement 171: Ideal-battery note as one quiet line on Practise

**User Story:** As a physics learner, I want the ideal-battery note as one small quiet line, so that it stays on screen without looking like a warning.

#### Acceptance Criteria

1. THE Physics_App SHALL keep the ideal-battery statement on screen on the Practise step with no button press, as Requirement 56 criterion 1 states. THE statement SHALL stay in the document, in the accessibility tree and never hidden by `display: none`, `visibility: hidden`, `opacity: 0`, the `hidden` attribute, a hiding class or generated content.
2. THE statement SHALL show as one small muted line: the muted text token, a small size (0.8125rem), no list bullet (`list-style: none`, no marker) and no orange bar (no left border, no tinted note background that draws a bar), on the Practise step only.
3. THE "Assumptions" heading that precedes the list SHALL be hidden visually with a visually-hidden technique (for example a one-pixel clip, absolute position and no margin) and SHALL stay in the document and in the accessibility tree. THE heading SHALL NOT use `display: none`, `visibility: hidden` or `hidden`.
4. THE Assumptions button SHALL still open and close the other assumption texts, SHALL keep `aria-expanded` and `aria-controls`, and SHALL keep its position (Requirement 98.3). THE folded texts SHALL keep their look of the folded block as it is today.
5. ON the Predict and Observe steps, THE two assumption notes SHALL stay visible as Requirement 56 criterion 9 states, and THE group 15 rules SHALL be scoped to `.hh-physics-practise` so that they do not reach the explore steps.
6. FOR the energy problem, which has no ideal-battery statement, THE rule SHALL leave no bare "Assumptions" heading visible while the block is closed, as Requirement 56 criterion 5 states.
7. Changed in group 15: Requirement 21.4 and Requirement 56 criterion 1 keep their meaning (the statement is on screen) and the look of the Practise statement changes to the one line of criterion 2. THE tests `tests/physics/content-assumptions.test.tsx` and `tests/physics/visual-theme.test.tsx` SHALL pass unchanged, and THE note-selector blocks of `tests/physics/theme-css.test.ts` MAY change only where they pin the Practise note look (bullet, orange bar, background) that this requirement changes, as an Appearance_Only_Test under Requirement 166 criterion 6.
8. THE statement SHALL keep a contrast ratio of at least 4.5 to 1 against the Card panel colour.
9. THE test suite SHALL read the CSS text and check the muted colour, the size, the absence of bullet and bar, the visually-hidden technique on the heading and the absence of any hiding declaration on the statement, and SHALL render the Practise panel and check that the statement and the heading are both in the document.

### Requirement 172: Task list for group 15

**User Story:** As a maintainer, I want group 15 as two tasks placed before the final hand check, so that task 8 stays last.

#### Acceptance Criteria

1. THE task list SHALL add group 15 after group 14 (after task 14.1) with two tasks: 15.1, which carries out Requirements 166 to 171, and 15.2, which comes after task 15.1 and carries out Requirements 173 to 175. Requirement 175 governs task 15.2.
2. THE task list SHALL keep task 8 (the final hand check for the user) last, after task 15.2.
3. THE task list SHALL end task 15.1 with the full test suite passing and the typecheck clean, stated in the task text.
4. THE task list SHALL list in task 15.1 each file that changes (`apps/physics/src/physics.css`, the new test files, any one `apps/physics/src` file with its reason, and only the existing tests that Requirement 166 criterion 6 allows, each with the assertion and the reason) and the fix applied for the faint rectangle in Requirement 167 criterion 1.
5. THE hand check of task 8 SHALL gain the group 15 items for the user: at a laptop width, the circuit is large and centred in the Stage with the caption at the top and the status chip below; no faint inner rectangle shows; at 360px the page does not scroll sideways; the earlier hints, the progress steps, the red answer border after a wrong try and the one-line ideal-battery note look right; all in English and in Bengali. Task 15.2 adds the items of Requirement 175 criterion 5.

### Requirement 173: Fix A, a steady circuit on Practise in the two-column layout

**User Story:** As a physics learner on a laptop, I want the circuit to stay in place while hints appear, so that I can see the circuit and the status chip on the screen without scrolling.

#### Acceptance Criteria

1. THE cause SHALL be stated in the task report: `.hh-shell__body` in `skeleton/shell.css` has `align-items: stretch`, so the Stage panel is as tall as the Card, and the circuit, which is centred in the Stage, moves down when the hints make the Card taller. THE `skeleton/shell.css` file SHALL be read and SHALL NOT be edited.
2. WHILE the Physics_App shows the Practise phase in the two-column layout, THE Stage panel SHALL have `align-self: flex-start` and `min-height: 36.875rem` (590px), set in `apps/physics/src/physics.css` only.
3. THE two-column layout SHALL be taken from `skeleton/shell.css`, and the Implementer SHALL read it before editing. THE file has no media query for the two columns: `.hh-shell__body` wraps, and the Stage (basis 35rem) and the Card (basis 26.25rem) sit side by side only while 35rem + 1.5rem gap + 26.25rem = 62.75rem (1004px) fits in the Shell width. THE Shell width is the window width less 64px above 640px (Requirement 100 and `tests/physics/label-fit.test.ts`), so the two columns start at a window width of 1004px + 64px = 1068px = 66.75rem. THE new rule SHALL therefore sit in `@media (min-width: 66.75rem)`, and a comment SHALL show this working. IF reading `skeleton/shell.css` and `physics.css` shows a different basis or gap, THEN THE Implementer SHALL use the values found, SHALL redo the working in the comment and SHALL state the difference in the task report.
4. THE selector SHALL reach the Stage panel from `.hh-shell__body`, because `.hh-physics-practise` is inside the Card, which comes after the Stage in the DOM. THE selector MAY use `:has()`, for example `.hh-shell__body:has(.hh-physics-practise) > .hh-shell__stage`, and SHALL be checked against the real class names in `apps/physics/src/stage` and `apps/physics/src/app.tsx`.
5. THE circuit SHALL stay centred in the Stage panel, as Requirement 167 criterion 4 states, and THE Stage SHALL keep the DOM order, the caption at the top and the status chip below the circuit.
6. THE Predict and Observe phases and the stacked layout (below 66.75rem) SHALL stay as they are: no rule of this requirement SHALL match them.
7. THE rule SHALL add no `order`, no `-reverse`, no `transition`, no inline style and no new palette value, and SHALL cause no sideways scrolling at 360px.
8. IF a wrong answer makes the Card taller than 590px, THEN THE Stage panel SHALL keep the height of its own content (at least 590px) and SHALL NOT grow with the Card, so that the circuit stays where it was before the hint appeared.
9. THE test suite SHALL add a new test file that reads `skeleton/shell.css` and `apps/physics/src/physics.css` and checks: that `skeleton/shell.css` still has `align-items: stretch` (the cause), that the new rule declares `align-self: flex-start` and `min-height: 36.875rem`, that the rule sits inside `@media (min-width: 66.75rem)`, that the selector reaches the Stage from `.hh-shell__body` and is scoped to Practise, that no rule matches Predict or Observe, and that no new `order`, `-reverse` or `transition` appears. THE test SHALL carry a hand-worked comment: 36.875rem x 16 = 590px; 35rem + 1.5rem + 26.25rem = 62.75rem = 1004px; 1004px + 64px = 1068px = 66.75rem.
10. THE hand check SHALL confirm at 1536x730, after one wrong answer, that the circuit and the status chip stay on the screen and do not move when the hint appears.

### Requirement 174: Fix B, circuit labels of at least 16px at 360px

**User Story:** As a physics learner on a phone, I want every circuit label to be at least 16px tall, so that I can read it at 360px.

#### Acceptance Criteria

1. THE cause SHALL be stated in the task report: at a window of 360px the circuit labels are 13.9px tall, below the 16px floor of Requirement 17.8, because the circuit is drawn only as wide as the content box of the Stage panel, which is narrow at 360px.
2. THE label container width SHALL be the content box of the Stage panel: the panel width less 48px of padding and 2px of border, that is 50px less than the panel width. AT a window of 360px the Shell is 360px - 32px = 328px wide, so the container is 328px - 50px = 278px.
3. THE Physics_App SHALL make the circuit use the 24px side padding of the Stage panel in the narrow band, in `apps/physics/src/physics.css` only: inside `@container (width < 20rem)` (a content box below 320px), THE rule `.hh-physics-stage > .hh-circuit` SHALL set `margin-inline: calc(var(--hh-panel-padding) * -1)` and `width: calc(100% + var(--hh-panel-padding) * 2)` and SHALL keep `margin-block: auto`. THE circuit is then drawn the content box plus 48px wide (the panel width less the 2px of border). THE rule SHALL add no `font-size`, no `order`, no `-reverse`, no `transition`, no `!important`, no inline style and no new palette value.
4. THE hand check SHALL be: drawn width = content + 48 when the content box is below 320px, otherwise the content box. AT a window of 360px the panel is 328px, the content box is 278px, the circuit is drawn 278 + 48 = 326px wide and a label is 32 x 326 / 640 = 16.3px tall. AT 401px the content box is 319px, the circuit is drawn 367px and a label is 32 x 367 / 640 = 18.35px. AT 402px the content box is 320px, the circuit is drawn 320px and a label is 32 x 320 / 640 = 16px. ALL values are between 16px and 24px.
5. THE three label sizes (32, 22 and 15 units) SHALL keep their sizes and thresholds, there SHALL be no fourth size and no `font-size` in a `(width < 20rem)` block, and THE labels SHALL stay at least 16px and at most 24px tall at every window width from 360px to 1400px, as Requirement 17.8 requires.
6. THE labels SHALL NOT overlap at 32 units. IF the label overlap check of `tests/physics/label-fit.test.ts` finds an overlap at 32 units, THEN THE Implementer SHALL stop, SHALL report the labels and the widths, and SHALL NOT change the circuit layout, the label text or any other size to hide it.
7. Changed in task 15.2: `tests/physics/label-fit.test.ts` is the one explicit exception to Requirement 166 criterion 7 and to the task 15.1 text, which name the label fit test as a test that does not change in group 15. IN task 15.2 THE test MAY change in two places only: the width model, which SHALL subtract the 50px of padding and border from the panel width and SHALL add 48px when the content box is below 320px, and the numbers and assertions that depend on the new rule (the hand-worked figures in its comments and the widths where the size or the column layout changes). THE test SHALL still prove 16px to 24px for every label from 360px to 1400px, SHALL still prove that labels do not overlap, and SHALL check the CSS text of the `(width < 20rem)` block, which its existing `(width > ...)` pattern does not match.
8. THE other tests that read the label sizes (`tests/physics/theme-css.test.ts` and any other found by reading) MAY change only in a label-size or layout assertion that the narrow rule makes wrong, as an Appearance_Only_Test under Requirement 166 criterion 6, and each change SHALL be reported before and after.
9. THE test suite SHALL check the narrow rule in the CSS text (the selector, `margin-inline: calc(var(--hh-panel-padding) * -1)`, `width: calc(100% + var(--hh-panel-padding) * 2)` and `margin-block: auto`, inside `@container (width < 20rem)`), SHALL check that no `(width < 20rem)` block sets `font-size`, and SHALL compute the label size at 360px, 401px and 402px with the hand-worked figures of criterion 4.
10. THE hand check SHALL confirm at 360px, in English and in Bengali, that every circuit label is readable and that no two labels overlap.

### Requirement 175: Limits, test handling and task list for task 15.2

**User Story:** As a maintainer, I want task 15.2 held to the same limits as task 15.1, so that Fix A and Fix B change appearance only.

#### Acceptance Criteria

1. THE limits of Requirement 166 SHALL apply to task 15.2: THE work SHALL change only `apps/physics/src/physics.css` and the tests this requirement allows, SHALL change no file under `skeleton`, no catalogue text, no key and no logic, SHALL leave the bats exactly as they are, SHALL change no Protected_File, SHALL NOT commit, push, check out, restore, reset, clean or stash, and SHALL edit files with the editor tool only, never `Set-Content`, `Out-File` or shell redirection. THE task text SHALL pass these rules to every sub-agent.
2. BEFORE editing any code, THE Implementer SHALL read every existing test that reads `apps/physics/src/physics.css` or `skeleton/shell.css`, including the generic tests that scan every CSS rule, catalogue or source file, and SHALL check each planned declaration against them.
3. THE only existing tests that task 15.2 MAY change are layout or label-size assertions that Fix A or Fix B makes wrong, including `tests/physics/label-fit.test.ts` as Requirement 174 criterion 7 states. THE task SHALL NOT change a test of calculations, logic, key coverage, accessible names, shown text or hidden answers, and SHALL NOT change a Protected_File.
4. IF any other conflict with an existing test exists, THEN THE Implementer SHALL report every such conflict at once and SHALL stop before editing anything. THE Implementer SHALL report each changed assertion before and after.
5. THE hand check of task 8 SHALL gain the task 15.2 items for the user: at 1536x730 after one wrong answer, the circuit and the status chip stay on the screen and do not move when the hint appears; at 360px, in English and in Bengali, every circuit label is readable and no two labels overlap.
6. THE task list SHALL add task 15.2 after task 15.1 and before task 8, and SHALL carry out Requirements 173 to 175. THE task list SHALL end task 15.2 with the full test suite passing and the typecheck clean, stated in the task text. WHEN the task has finished, THE Implementer SHALL report the files changed, the result of the tests and of the typecheck, and each changed assertion before and after, and SHALL then stop.
7. THE task list SHALL list in task 15.2 each file that changes (`apps/physics/src/physics.css`, `tests/physics/label-fit.test.ts`, the new test file of Requirement 173 criterion 9 and only the existing tests that criterion 3 allows, each with the assertion and the reason).

### Requirement 176: Hint number first in every hint box, and a Note box that stands out

**User Story:** As a learner in either app, I want the hint number at the top of each hint box and the Note box to stand out, so that I see which hint I am reading and I do not miss a note.

#### Acceptance Criteria

1. IN `skeleton/src/ui/practise-parts.tsx` THE current hint SHALL render its children in this order: the lantern, the heading (current hint only, and only when one is given), the level span ("Hint level n", class `hh-feedback__level`), the label span ("Hint", class `hh-feedback__label`), then the hint text. EACH earlier hint SHALL render the lantern, the level span (`hh-feedback__earlier-level`), the label span (`hh-feedback__earlier-label`), then the text (`hh-feedback__earlier-text`). Class names, keys and the text of every part SHALL stay as they are.
2. THE label span "Hint" SHALL stay in the markup and SHALL be hidden by CSS in the hint boxes, because "Hint level n" already says it.
3. THE level SHALL show in bold beside the lantern, and the hint text SHALL start on the line below it, for the earlier hints in the Physics_App and for the current and earlier hints in the Trade_App Learn tab. THE Physics_App current hint SHALL look as it does now: the "Lantern: Hint N of 3" heading with the label and level hidden.
4. THE `.hh-feedback__message` box (the "Note" box) SHALL keep its markup and words in both apps. THE CSS SHALL give it a thick solid bar on the start side in `--hh-color-primary` (8px, twice the 4px bar of `.hh-feedback__part`), the label "Note" on its own line, larger (1.125rem), bold and in `--hh-color-primary`, with a small round "!" mark before it made with `::before` (a plain `content: "!"` first, then `content: "!" / ""` so the mark has an empty alternative text), and the message text on the line below in normal weight and `--hh-color-text`.
5. THE Note box SHALL NOT look like a button (no fill in the accent colour, no shadow, no pointer cursor). IT SHALL differ from the hint box and the Common mistake box by more than colour: a solid thick bar, the "!" mark and the label on its own line, where the other boxes use dashed lines. Changed in group 22: the Physics Common mistake box now has a thick red bar too (task 22.7), so the Note box differs from it by the "!" mark and the label on its own line, not by the bar.
6. THE rules SHALL use existing colour tokens only, no new hex value, and no `letter-spacing`, because the label also shows in Bengali.
7. THE `--hh-color-primary` orange SHALL give at least 4.5 to 1 against `--hh-color-background` (the note background in both apps) in each app. THE test suite SHALL compute the ratio from the stylesheets: #ff9a3c on #120e1c is 8.99 to 1.
8. THE change SHALL touch display only: no engine logic, no calculation, no i18n file and no key.
9. THE change SHALL replace Requirement 168 criterion 2 (the part order label, text, level in the earlier hint row, now level, label, text, with the label hidden) and the order part of Requirement 168 criterion 5 (the DOM order of the hint stack and the position of the earlier hints stay as they are). Requirement 168 criterion 3 stays in force for the earlier hint text and level, which stay visible. Requirement 107 and Requirement 55 are unchanged.
10. THE tests that a new order or layout makes wrong MAY change in that assertion only, each reported before and after: `tests/theme-ghost.test.tsx` (hint paragraph text), `tests/ui-practise.test.tsx` (the hint sibling check) and `tests/physics/practise-earlier-hints-css.test.ts` (the text flex value and the part order). THE new tests SHALL be `tests/practise-feedback-order.test.tsx` and `tests/practise-feedback-css.test.ts`. No Protected_File SHALL change.

### Requirement 177: The current answer stands out on the Practise screen

**User Story:** As a learner in either app, I want the "Correct." line and the worked step to stand out in one box each, so that I see the answer at once.

#### Acceptance Criteria

1. THE `.hh-result` wrapper SHALL draw no border, no background and no padding, whether empty or not. An empty wrapper stays hidden as before and stays in the document as a live region.
2. THE worked step (`.hh-revealed` inside `.hh-result`) SHALL be one box: a thin solid border, a bar on the start side as wide as the Note bar (4 x `--hh-border-width`) in `--hh-color-correct`, and a background that is a `color-mix` tint of `--hh-color-correct` over `--hh-color-surface`. The dashed inner box SHALL be gone.
3. THE words "Here is the worked step." SHALL be larger (1.25rem), bold and in `--hh-color-correct`, with the existing tick in a round outlined mark. THE solution line SHALL stay on its own line in normal weight.
4. THE final answer SHALL have its own row. THE label SHALL stay small (0.875rem). THE value and unit SHALL be 1.5rem, bold, in one filled `--hh-color-correct` chip with `--hh-color-background` text. THE chip SHALL have no shadow and a default cursor.
5. THE "Correct." line (`.hh-result__correct`) SHALL use the same box, bar and tint, with larger bold text and a round filled tick mark. IT SHALL differ from the worked step by its words and its layout (one compact row, no solution line, no answer chip), since the colour is the same.
6. THE worked steps list (`.hh-worked`) SHALL draw no outer box (no border, background or padding) and SHALL keep its heading, so no box sits inside a box. EACH earlier step in it SHALL be its own box with the same thin border, start bar, tint, outlined round tick mark, correct-colour heading and answer chip as the current worked step, slightly smaller: the heading 1.125rem and the answer chip 1.25rem (the current answer keeps 1.25rem and 1.5rem). THE question text SHALL stay inside its step box in `--hh-color-text`. THE step boxes SHALL have clear space between them (two space units) and no separator line. THE current "Correct." box and the current worked step SHALL look as before. This criterion replaces the earlier rule of one quiet outer box with thin lines between plain steps.
7. THE rules SHALL use existing colour tokens and `color-mix` only, no new hex value and no `letter-spacing`. Every text SHALL have at least 4.5 to 1 contrast in both apps (both apps share the same background, surface, text and correct tokens). Long Bengali text and long solutions SHALL wrap at 360px with nothing clipped and no sideways scroll.
8. THE change SHALL be CSS only: no markup, no words, no i18n, no key and no engine logic.
9. THE change SHALL replace the "Empty boxes" note of this document's context ("`ui.css` gives each a border, padding and background") for the result region, and the dashed `.hh-revealed` and `.hh-worked` boxes of `physics.css`. Requirement 20 criteria 2 to 4 stay in force.
10. THE test that reads the `.hh-result` rule of `ui.css` for a border, padding and background (`tests/ui-practise-empty-boxes.test.tsx`, "ui.css gives both boxes a border, padding and background (the cause)") MAY change, in the result box assertion only. THE new tests SHALL be in `tests/practise-answer-css.test.ts`. No Protected_File SHALL change.


### Group 17 introduction note: Trade Learn, Check and Simulate display fixes

Group 17 (Requirements 178 to 195) fixes display and wording problems found in the running apps. It covers: the hidden-value label in Learn mode (A), the bats layer (B), the Learn finish screen (C), separate win rates (D), the Learn givens and money input (E, F), the Bengali wording of the profit word, the 1R name and the share tile (G, H, I), the verdict line (J), the assumptions list (K), the price list under the price ladder (L), the common-mistake box (M), the Checks panel (N), the Simulate tombstones (O) and the charges display (P). It runs after group 15 and the Requirement 176 and 177 work, and before the final hand check (task 8).

**Evidence limit.** The criteria come from reading the code named in each requirement and the existing tests. The running apps were not viewed, so each look criterion carries a CSS-text or markup test and a hand check item for the user. The example numbers of Requirement 190 were checked by hand against `apps/trade-checker/fees/rates.ts` and `position.ts`, and against the hand-worked comments of `tests/trade-checker/analyse.test.ts` and `position.test.ts` (18.06, 17.96, 29.94 and 65.96). The break-even price 101.51 is not in any existing test and is a hand-worked figure.

**Terms.**
- **Hidden_Spot**: any place where a number would show and the formatter returns the hidden label instead (`createFormatter` in `apps/trade-checker/ui/display.ts`, key `trade.learn.hidden`).
- **Hidden_Note**: the one full sentence "Hidden until you answer this step.", moved to the new key `trade.learn.hidden-note`.
- **Finish_Box**: the box of Requirement 181.
- **Sim_Win_Rate**: the win rate that belongs to the Simulate tab only (Requirement 182).
- **Price_List**: the list under the price ladder drawing (Requirement 190).
- **Charge_Card**: the display of Requirement 194.
- **Learn_Given**: a given value of the learning problem (`problem.givens` built in `apps/trade-checker/src/learn/plan.ts`).

**Settled decisions.**
- No engine logic, no hint ladder rule and no fee maths change. Changes under `skeleton/src/ui` are presentation options that are off for the Physics_App, and each task names the file and the reason (Requirement 178).
- The English wording of the user's request is used as written. The Bengali is a draft: a sentence changes only where it does not match the calculation, and every changed Bengali string is reported. The Bengali texts written in this group are Needs_Review_Entries.
- Where a requirement replaces an older line, the older line stays and carries a "Changed in group 17" note.
- The Physics_App looks and behaves as before, except the bats (Requirement 180).

### Requirement 178: Limits and test handling for group 17

**User Story:** As a maintainer, I want group 17 limited to display and wording, so that the maths, the hint ladder and the Physics_App stay as they are.

#### Acceptance Criteria

1. THE group 17 work SHALL change no engine logic, no hint ladder rule, no budget rule and no fee maths, and SHALL change no formula in `apps/trade-checker/src`. IF an item cannot be done without such a change, THEN THE Implementer SHALL stop that item and report it as a question.
2. THE Physics_App SHALL look and behave as before, except the bats (Requirement 180). A change under `skeleton/src/ui` SHALL be presentation only, SHALL be an optional prop or option that is off for the Physics_App, SHALL leave the markup of the Physics_App unchanged when the option is absent, and THE task SHALL name each such file and the reason (Requirement 2 criterion 2). The option names, type names and comments SHALL avoid the substrings that the scan of `skeleton/src/ui` bans (`bulb`, `light`, `dim`, `sound`, `audio`, `voltage`, `resistance`, `lamp`, `flicker`, `glow`, `color`, `colour`, `volume`, `ohm`).
3. THE group 17 work SHALL put every user-facing text in a Catalogue key (`trade.*` in `apps/trade-checker/i18n`), with no hard-coded JSX text, no hard-coded `aria-label`, no inline `style` attribute, no inline colour, and no `toFixed`, `Math.round` or other rounding call in `.ts` or `.tsx` UI code. A new Trade_UI class SHALL follow the existing `trade-` naming and a new shared class SHALL start with `hh-`.
4. THE English entry of each new key SHALL be a plain string and THE Bengali entry SHALL be `{ text, review: "needs-review" }`, with the same `{name}` placeholders in both languages, Western digits, and the reader addressed as আপনি. THE Implementer SHALL edit `apps/trade-checker/i18n/bn.json` with the editor tool only, in UTF-8 with no byte-order mark, and never with a scripted or regular-expression rewrite.
5. WHILE a learning problem is running, THE group 17 work SHALL show no new value that equals the answer text of an unanswered step. Every new number SHALL go through the existing formatter (`fmt`), so that the Hidden_Spot rule of Requirement 179 applies to it.
6. THE group 17 work SHALL change no Protected_File: `scan.ts`, `app-scan.ts`, `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts`, `planning-words.test.ts`, every `tsconfig` file and the Vitest config. THE group 17 work SHALL add no dependency, no `order` rule and no `-reverse` direction in a Trade_UI stylesheet, and no sentence-like string in a file under `apps/trade-checker/src`.
7. THE group 17 work SHALL add no new Trade_Logic formula. A figure that Trade_Logic does not return today SHALL be computed by a pure function that returns a number only, and THE task that needs it SHALL stop and report it as a question (Requirements 190 and 194).
8. THE group 17 work MAY change an existing test only where one of its requirements names the test, the assertion before and after, and the reason. No logic test, key-coverage test, accessible-name test or Protected_File SHALL change. IF another existing test fails, THEN THE task SHALL stop, report the test and the assertion, and not change the test.
9. THE new texts that Requirements 179 to 194 name SHALL be listed in `apps/trade-checker/src/trade-keys.ts` or `apps/trade-checker/src/learn/keys.ts` only where those files list the keys of their group, and THE task SHALL check `tests/trade-checker/trade-keys.test.ts`, `catalogues.test.ts` and `sim-keys.test.ts` before it edits a key list.
10. WHEN a group 17 task is complete, THE full test suite SHALL pass and THE typecheck SHALL report no error, and the task text SHALL say so.
11. BINDING RULES for every group 17 task and sub-agent: do not commit, push, check out, reset, clean or stash; edit files with the editor tool only; read every existing test that reads a file the task changes, including the generic scans, before editing; and do not save the text of the request that started this group in any repository file.

### Requirement 179: Hidden values show a short label that wraps (item A)

**User Story:** As a learner in Learn mode, I want a hidden number to show only a short word that fits its place, so that no hidden text overlaps another.

#### Acceptance Criteria

1. THE value of `trade.learn.hidden` SHALL change to "Hidden" in English and to "লুকানো" in Bengali, and THE sentence "Hidden until you answer this step." (Bengali: "এই ধাপের উত্তর না দেওয়া পর্যন্ত লুকানো।") SHALL move to the new key `trade.learn.hidden-note`.
2. EVERY Hidden_Spot SHALL show the short label in small text (at most 0.875rem) that can wrap (`white-space: normal`, `overflow-wrap: anywhere`), through one shared class (for example `trade-hidden`) set on the element that holds the label. THE hook SHALL be the existing `isHiddenAnswer` guard of `apps/trade-checker/ui/hidden-answer.ts`.
3. THE Hidden_Spots SHALL include every place that writes `fmt` output, in both languages: the Check tiles, the Simulate tiles, the Simulate Stage money rows and the Risk per trade row, the Checks list values (the check sentences of Requirement 192 are left out instead), the Verdict_Card headline and the stone text (which hold `{observed}` inside a sentence), the Price_Chart hidden line and the Price_List, the Outputs, Charges, Break-even and Edge sections, the charge summary and the Charge_Card, the Streak_Loss_Line, the histogram and the Account_Panel. THE task SHALL list every place it finds by searching `apps/trade-checker/ui` for `fmt(`, `isHiddenAnswer` and `symbolFor`.
4. WHERE the label stands inside a sentence, THE sentence SHALL stay readable with the one word in place of the number, and no currency symbol, percent sign or unit SHALL follow or precede it (Requirements 34 and 65 stay in force). THIS holds for the Verdict_Card headline and the stone text. The one exception is the check sentences of the Checks panel, where a hidden number leaves out the whole sentence (Requirement 192 criterion 4).
5. WHILE at least one Hidden_Spot is on the active tab, THE Hidden_Note SHALL show once, above the tiles of that tab, and SHALL show nowhere else. WHILE no Hidden_Spot is on the active tab, THE Hidden_Note SHALL NOT show.
6. THE Hidden_Spot rule SHALL replace the `white-space: nowrap` and the 1.875rem figure size only for the hidden label. A visible number SHALL keep every rule of Requirements 76 and 111. THE hidden label is exempt from the one-line rule of Requirements 76 and 111 criterion 4, because it is a word and not a value.
7. AT 360px, in English and in Bengali, no Hidden_Spot SHALL overlap another element, clip or cause sideways scrolling.
8. THE existing tests that read the old text of `trade.learn.hidden` MAY change in that text only, each reported before and after: `tests/trade-checker/ui-account-chart.test.tsx` (`HIDDEN_PANEL` and the case that expects "Hidden until you answer this step."), and any other test that spells the sentence. THE tests that count the label (`ui-learn-hiding.test.tsx`, `hiddenLabelCount`) SHALL change only if the new Hidden_Note changes the count, and THE task SHALL say how.
9. THE test suite SHALL add a render test for each Hidden_Spot group, a CSS-text test for the wrap rule, and a test that the Hidden_Note shows once per tab, with a hand-worked count in a comment.

### Requirement 180: Bats behind panels (item B)

**User Story:** As a learner, I want the bats to fly behind every panel, the header and the content, so that they never cover text and show only over empty background.

#### Acceptance Criteria

1. THE Bats_Layer SHALL draw every bat behind the Header, the Body (the Stage and the Card), the footer region and every panel, and above the page background. THE stacking order of the bats container SHALL be below the stacking order of the Header and the Body, in `skeleton/shell.css` only.
2. THE bats SHALL show only over empty background: wherever a panel has an opaque background (the Stage panel and the Card panel in both apps), no bat SHALL show through it.
3. THE bats SHALL pass in front of the Scene_Strip and behind everything else. This is settled: the bats container SHALL come after the Scene_Strip in the document and SHALL share its stacking order.
4. WHILE Reduced_Motion is on, THE bats SHALL not move and SHALL sit in the same layer as in criterion 1.
5. THE bats SHALL keep every other rule: at least three bats, flat fills, an opacity of at most 0.4, each at most 4rem wide, each with its own path and its own duration from 15 to 30 seconds, `pointer-events: none`, `aria-hidden`, no text, and no `z-index` on a single bat rule.
6. THE DOM position of the bats container (directly after the Scene_Strip, outside it) SHALL stay as `tests/ui-shell.test.tsx` requires.
7. THE hand check SHALL confirm at 360px, 768px and a laptop width that a bat never covers text or a control, and that a bat shows over the empty background only.
8. THE tests that read the stacking order of the bats MAY change in that assertion only, each reported before and after (Requirement 69 criterion 1): in `tests/shell-bats-css.test.ts` the case "the bats container sits above the Body and no bat rule sets a z-index" (the `z-index` greater than `BODY_Z` becomes a value below `BODY_Z`) and the case "under reduced motion the container drops below the Body ..." (the reduced-motion value stays below `BODY_Z`, and the rule no longer changes the layer). `tests/shell-bats-bands-css.test.ts`, `tests/theme-contrast.test.ts` and `tests/shell-svg.test.tsx` SHALL stay unchanged.
9. THE new test SHALL read `skeleton/shell.css` and check the container `z-index` against the Header and Body values, with the working in a comment.

### Requirement 181: Learn finish screen (item C)

**User Story:** As a learner who finished the last step, I want to see the feedback of the last step, then one clear finish box with one button to practise again, so that I am not confused by a Start button and a new round with no message.

#### Acceptance Criteria

1. THE first task SHALL add a failing test that runs the learning problem to its end and checks that no Start button shows while `learning` is true and that the Finish_Box shows once the phase is completed. The test SHALL fail while the bug exists. The cause read from the code: in `apps/trade-checker/ui/trade-app.tsx` `started` is `learning && !isEnded(engineState)`, and `isEnded` in `apps/trade-checker/ui/session.ts` is true when the phase is completed or when the phase is practise and no step is unresolved, so when the last step is resolved `LearnPanel` shows the Start button again, and a press starts a new round (`restart(true)`) with no message.
2. WHILE `learning` is true, THE Learn tab SHALL show no "Start learning mode" button and no other start button, including when every practise step is resolved and the phase is not yet completed. THE Learn tab SHALL show no Leave button once every step is resolved. THE existing Continue button (`ui.practise.advance`) SHALL stay on the last step, THE Practise panel SHALL stay on screen with the feedback or the revealed solution of the last step, and THE inputs SHALL unlock when every step is resolved, as `isEnded` does today.
3. WHEN the phase is completed, THE Finish_Box SHALL show in place of the Completed screen, with the heading "You have finished all the lessons!" (Bengali "আপনি সব পাঠ শেষ করেছেন!"), the final answers, and one button "Practise again" (Bengali "আবার অনুশীলন করুন"). THE final answers SHALL list every step of the learning problem: the prompt, the correct answer and its unit. A step that was revealed SHALL be included. THE values SHALL come from the learning plan (`plan.steps`, `answerText` and `unit`) and SHALL NOT be rounded in UI code.
4. WHILE the Finish_Box shows, THE Finish_Box SHALL hold exactly one button, "Practise again", and no Start button and no Leave button SHALL show.
5. WHEN the learner activates "Practise again", THE app SHALL build a fresh engine from the current analysis in the current language and SHALL start the learning problem, as the Start button does today (`restart(true)`).
6. THE Finish_Box SHALL replace the Completed screen only. THE Practise panel and its "Advance" button SHALL stay as the shared `PractisePanel` renders them before the phase is completed, and no "All done" message of the Completed screen SHALL show together with the Finish_Box.
7. THE Finish_Box SHALL be a labelled region with a heading (`h2`), SHALL receive keyboard focus on its heading when it appears, and SHALL keep the existing live-region behaviour of the practise result.
8. THE new Catalogue keys SHALL be `trade.learn.finished-title`, `trade.learn.practise-again` and `trade.learn.final-answers` (heading of the list: "Final answers", Bengali "চূড়ান্ত উত্তর").
9. THE Finish_Box SHALL be a Trade_UI component in `apps/trade-checker/ui`, with no change under `skeleton`.
10. THE existing test `tests/trade-checker/ui-learn.test.tsx` MAY change in two cases, each reported before and after. (a) "enables the controls at the end of the problem without rebuilding the engine": the last line `expect(mustButton(text("trade.learn.start")).disabled).toBe(false)` becomes `expect(buttonWith(text("trade.learn.start"))).toBeNull()`, with one added check that the Continue button (`ui.practise.advance`) is on screen and that the Finish_Box is not; the checks that the win-rate box and the reset button are enabled and that `.hh-practise` and `.hh-worked` are on screen stay. (b) "rebuilds the engine on Start after the problem ended": the call `start()` (a press of the Start button) after `runToEnd()` becomes a press of the Continue button, then checks that the Finish_Box shows with the final answers and that no Start button shows, then a press of "Practise again"; the checks that follow (the Predict heading is shown, `.hh-practise` is null, the fieldset is disabled) stay. THE case "rebuilds the engine when a learning input changes after the problem ended" stays unchanged, because the edit rebuilds the engine and clears `learning`, so the Start button shows again, and the task SHALL confirm this by running it. `tests/trade-checker/ui-learn-hiding.test.tsx`, `sound-warning-bell.test.tsx`, `ui-sim-stage.test.tsx`, `ui-simulator.test.tsx`, `ui-sliders.test.tsx` and `ui-risk-more-inputs.test.tsx` press Start only before a problem and SHALL stay unchanged unless the task reports a conflict.
11. THE test suite SHALL cover a run with every step correct and a run where one step is revealed, in both languages.

### Requirement 182: Separate win rates (item D)

**User Story:** As a trade checker user, I want the Simulate tab to have its own win rate box, so that changing the Check tab win rate never changes the simulation and the other way round.

#### Acceptance Criteria

1. THE Check tab win-rate box SHALL be used only for the Edge check (the average result per trade).
2. THE Simulate tab SHALL have its own win-rate box and its own value (Sim_Win_Rate), held in the form state beside the existing `winRate` text (a new text field, for example `simWinRate`), and THE Sim_Win_Rate SHALL start empty.
3. WHEN the learner changes one win rate, THE other win rate SHALL NOT change in the same render or in a later render, including after a tab change, a language change and "Run again".
4. THE account, the win amount and the loss amount of the simulation SHALL still come from the Check tab (`analysis.trade.account`, `analysis.position.netTargetProfit`, `analysis.position.netStopLoss`).
5. THE Simulate tab SHALL read and validate the Sim_Win_Rate with the same rules as the Edge win rate (a number from 0 to 100, error key `trade.rule.win-rate-invalid`), by an existing function of Trade_Logic (for example `analyseTrade` called with the Sim_Win_Rate as `winRate`), and SHALL add no new validation rule.
6. THE reset action (`reset`) SHALL clear the Sim_Win_Rate. THE learning lock (`disabled` while a learning problem has started) SHALL apply to both boxes.
7. THE Simulate tab SHALL show the prompt "Enter a win rate to run the simulator." while the Sim_Win_Rate is empty, whatever the Check tab win rate is.
8. THE Check tab SHALL hold exactly one win-rate box and THE Simulate tab SHALL hold exactly one win-rate box, each with a label of its own (the Check tab key stays `trade.edge.win-rate`, the Simulate tab key is new, for example `trade.sim.field.win-rate`).
9. THE existing tests that type into the shared win-rate box and expect the simulator figures MAY change where they read the win rate, each reported before and after: `tests/trade-checker/ui-simulator.test.tsx`, `ui-sim-stage.test.tsx` (including the case that edits the win rate before a lesson), `ui-sim-verdict.test.tsx`, `ui-sim-streak-figures.test.tsx` and `ui-form-state.test.tsx` (the initial form). `ui-edge.test.tsx` and `ui-inputs.test.tsx` SHALL stay unchanged.
10. THE test suite SHALL add a test that changing one box leaves the other unchanged in both directions, with a hand-worked example in a comment.

### Requirement 183: Learn givens for the profit and break-even questions (item E)

**User Story:** As a learner, I want the numbers that the hint uses to be given with the question, so that I do not need to open hint 3 to find them.

#### Acceptance Criteria

1. THE profit question (step `net-target-profit`) SHALL give "Cost if sold at target" (Bengali "টার্গেটে বিক্রি করলে খরচ"), taken from `position.atTarget.roundTripTotal`.
2. THE break-even question (step `break-even`) SHALL give every charge value that its hint 3 uses (`trade.learn.template.break-even.hint3`; Changed in group 22: the sell-rate part and the buy-side part of that hint now drop out when the amount shows as zero, so the givens may be shorter, task 22.1): the sell rate (`position.sellRate` as a percent, as the template shows it), the flat sell cost (`position.sellFlat`) and the buy-side cost (`position.atTarget.buySideTotal`), each with a label from a new `trade.learn.given.*` key. THE proposed labels are "Sell rate" / "বিক্রয়ের হার", "Flat sell cost" / "বিক্রয়ে নির্দিষ্ট খরচ" and "Buy-side cost" / "ক্রয়ের দিকের খরচ".
3. THE givens of a step SHALL show only on that step. THE other steps SHALL keep their givens as today (account, buy price, stop, target and, when set, shares).
4. THE per-step givens SHALL be built in `apps/trade-checker/src/learn/plan.ts` as data (ids, label keys, values, unit) and SHALL be shown through an optional presentation option of `PractisePanel` in `skeleton/src/ui/practise-panel.tsx` that is off for the Physics_App (Requirement 178 criterion 2). THE option SHALL NOT change the engine, the step order or the hint ladder. IF the shared type `GivenValue` or `StepConfig` would have to change, THEN THE task SHALL stop and report it as a question.
5. THE values SHALL use the same decimals as the hint text (`decimalsFor`: 2 for money, and the sell rate with 6 decimals as in `runValues`), and SHALL NOT be rounded in UI code.
6. WHILE the text of a Learn_Given equals the answer text of an unanswered step, THE given SHALL show the Hidden_Spot label instead of the number (Requirement 178 criterion 5).
7. THE new keys SHALL be added to `LEARN_STATIC_KEYS` in `apps/trade-checker/src/learn/keys.ts` and to both Catalogues, with the same placeholders.
8. THE hint 3 texts SHALL stay as they are.
9. THE share-count question (step `shares`) cannot be answered without the risk per trade, which shows only in hint 3 today. THE shares step SHALL give "Risk per trade" (Bengali "প্রতি ট্রেডে ঝুঁকি") through a new `trade.learn.given.*` key, with the value followed by a percent sign (the percent after the number, for example "1%"), taken from the same risk value that hint 3 uses as `{risk-percent}`. THE currency-symbol-first option of Requirement 184 applies to currency values only and SHALL NOT move this percent sign. THE shares step SHALL NOT give the loss per share (`{loss-per-share}`), because the learner works it out.
10. THE shared option and the optional per-step givens SHALL be accepted as written in criterion 4, and the task SHALL still stop and report a question if `GivenValue` or `StepConfig` would have to change.

### Requirement 184: Learn money input (item F, Trade only)

**User Story:** As a learner, I want money to show the currency symbol first and the unit box to start on that symbol, so that I do not pick the unit again on every try.

#### Acceptance Criteria

1. IN the givens of the learning problem, THE currency symbol SHALL come before the number (₹2000.00, and $ for the US profile), through an optional presentation option of `PractisePanel` that is off for the Physics_App. WHEN the option is absent, THE markup (number, no-break space, unit) SHALL be unchanged.
2. ON a question whose answer has a currency unit (`price-risk`, `net-target-profit`, `break-even`), THE unit box SHALL start on the currency symbol (₹ or $) on every step and on every try, so that a wrong try does not leave the box on the placeholder. THE learner MAY still choose another option.
3. ON the share-count question (answer unit `null`), THE unit box SHALL NOT show, and the submitted unit SHALL be `null`.
4. THE option SHALL live in `skeleton/src/ui/practise-panel.tsx` and `practise-parts.tsx` (`AnswerForm`), SHALL be off for the Physics_App, and SHALL use no new `ui.` key. THE unit options SHALL still be built from the problem config (`unitOptions`), as Requirement 18 criterion 4 requires.
5. THE typed answer SHALL reach the engine unchanged, and the engine rules (unit missing, unit mismatch) SHALL stay as they are.
6. THE tests of the shared panel (`tests/ui-practise.test.tsx` and the Physics Practise tests) SHALL stay unchanged because the option is absent there. THE Trade learning tests that look for the unit placeholder MAY change in that assertion only, each reported before and after.
7. THE test suite SHALL cover the three money steps, the shares step, a wrong try, and the US profile ($).

### Requirement 185: The word "profit" in the Trade Bengali text (item G)

**User Story:** As a Bengali-speaking trade checker user, I want the plain word "লাভ" for profit everywhere, so that the text uses one familiar word.

#### Acceptance Criteria

1. IN `apps/trade-checker/i18n/bn.json`, every use of "মুনাফা" SHALL become "লাভ", with the grammar fixed ("মুনাফার" becomes "লাভের"). THE count found by searching the file is 17 entries, one use each (the user counted 17). AFTER the change, a search for "মুনাফা" SHALL find none. THE task SHALL verify the count before it edits.
2. THE entries are: `trade.scope-note`, `trade.output.gross-target-profit`, `trade.output.net-target-profit`, `trade.break-even-win-rate.unreachable`, `trade.warning.cost-of-target-profit`, `trade.threshold.cost-of-target-profit`, `trade.warning.which-exit`, `trade.verdict.name.cost-of-target-profit`, `trade.learn.predict`, `trade.learn.net-target-profit.prompt`, `trade.learn.net-target-profit.hint1`, `trade.learn.net-target-profit.hint2`, `trade.learn.net-target-profit.misc.forgot-costs.name`, `trade.learn.template.net-target-profit.hint3`, `trade.learn.template.net-target-profit.solution`, `trade.learn.template.net-target-profit.misc.forgot-costs.reason` and `trade.learn.break-even.prompt`.
3. THE English text, every key, every `{name}` placeholder and every review flag SHALL stay unchanged.
4. THE test suite SHALL add a test that reads `bn.json` and checks that no "মুনাফা" is left and that the placeholder sets of the changed entries match the English entries.

### Requirement 186: The name of 1R in the Trade Bengali text (item H)

**User Story:** As a Bengali-speaking trade checker user, I want 1R named "খরচের আগে স্টপে ক্ষতি (1R)", so that the name says what 1R is.

#### Acceptance Criteria

1. IN `apps/trade-checker/i18n/bn.json`, every use of "দামের ঝুঁকি" and of the short "ঝুঁকি (1R)" SHALL become "খরচের আগে স্টপে ক্ষতি (1R)", with the grammar adjusted, except two entries that SHALL read exactly: `trade.warning.cost-of-risk` "স্টপে বিক্রি করলে যে খরচ হয়, তা 1R-এর {observed}%। সতর্কতার সীমা: {threshold}%।" and `trade.threshold.cost-of-risk` "খরচ 1R-এর এই %-এর বেশি হলে সতর্ক করুন". `trade.learn.price-risk.hint2` SHALL read exactly "খরচের আগে স্টপে ক্ষতি = শেয়ার × (ক্রয়মূল্য − স্টপ মূল্য)।", without "(1R)", because hints 1 and 2 hold no digit. THE keys are: `trade.output.price-risk`, `trade.note.one-r`, `trade.warning.cost-of-risk`, `trade.threshold.cost-of-risk`, `trade.tile.risk`, `trade.learn.price-risk.prompt`, `trade.learn.price-risk.hint2`, `trade.learn.price-risk.misc.costs-in-1r.name`, `trade.learn.template.price-risk.hint3`, `trade.learn.template.price-risk.solution` and `trade.learn.template.price-risk.misc.costs-in-1r.reason`. THE task SHALL search the whole file for "দামের ঝুঁকি", "ঝুঁকি (1R)" and "ঝুঁকির (1R)" and SHALL list any other key it finds.
2. THE prompt SHALL read "এই পজিশনে খরচের আগে স্টপে ক্ষতি (1R) কত?".
3. A long label SHALL wrap cleanly at 360px: the tile title, the output row label and the warning texts SHALL not clip or overflow, and the tile title SHALL use `overflow-wrap: anywhere`.
4. THE English text and every placeholder SHALL stay unchanged.
5. THE new texts SHALL be Needs_Review_Entries, written with the editor tool only.
6. THE test suite SHALL add a test that no "দামের ঝুঁকি" is left, and a CSS-text test for the tile title wrap rule.

### Requirement 187: The share tile name (item I)

**User Story:** As a Bengali-speaking trade checker user, I want the first tile to say "শেয়ারের সংখ্যা", so that the tile names the number it shows.

#### Acceptance Criteria

1. THE Bengali text of `trade.tile.shares` SHALL change from "কেনার শেয়ার" to "শেয়ারের সংখ্যা".
2. THE English text "Shares to buy" SHALL stay.
3. THE entry SHALL stay a Needs_Review_Entry, written with the editor tool only.

### Requirement 188: Verdict line on two lines (item J)

**User Story:** As a trade checker user, I want "Warnings fired" and "checks passed" on two separate lines, so that I read each count on its own.

#### Acceptance Criteria

1. THE verdict line of the Verdict_Card (`p.trade-verdict`, key `trade.verdict.line`) SHALL show "Warnings fired: {fired}." and "Checks passed: {passed}." on two separate lines, in English and in Bengali.
2. THE two lines SHALL come from two keys, `trade.verdict.fired` and `trade.verdict.passed` (English "Warnings fired: {fired}." and "Checks passed: {passed}."; Bengali "সতর্কতা এসেছে: {fired}।" and "পরীক্ষা পাস করেছে: {passed}।", which are the two sentences of the existing Bengali entry). THE old key `trade.verdict.line` SHALL stay in both Catalogues until no file uses it, and THE task SHALL report where it is used.
3. THE two lines SHALL be two block elements (not one text with a line break character), SHALL keep the eyebrow style (0.8125rem, uppercase, letter-spacing 0.4px, warm colour), and SHALL cause no overflow at 360px.
4. THE counts SHALL stay as the code gives them (`shownWarnings`). WHILE the stop is too tight, the count of passed checks SHALL stay the count of the three shown checks (Requirement 33).
5. THE tests that read the verdict line text (`ui-verdict.test.tsx`, `ui-warnings.test.tsx`, `ui-group11-a11y-order.test.tsx`) MAY change in the text assertion only, each reported before and after.
6. NOTE for the report: Requirement 136 criterion 4 says the eyebrow reads "{fired} · {passed}", but the Catalogue text is "Warnings fired: {fired}. Checks passed: {passed}." The code and the Catalogue agree with each other, and Requirement 136 criterion 4 is out of date.

### Requirement 189: Assumptions list as labelled lines (item K)

**User Story:** As a trade checker user, I want each rate in the assumptions list on separate labelled lines, so that I can read the rate, its status, its source, its date and its page.

#### Acceptance Criteria

1. EACH rate item of the assumptions list (`apps/trade-checker/ui/assumptions-list.tsx`, `RateDetails`) SHALL show separate labelled lines: "Rate used" (Bengali "ব্যবহৃত হার"), "Status" ("অবস্থা"), "Source" ("উৎস"), "Date checked" ("যাচাইয়ের তারিখ") and "Web page" ("ওয়েব পেজ"). THE value SHALL keep its number and unit; THE status SHALL keep the existing status text; THE source SHALL be `entry.source`; THE date SHALL be `entry.verifiedOn`; THE page SHALL be the link or links of `entry.sourceUrl`, and WHERE there is none, the existing "no source page" text (`trade.assumption.no-source`).
2. WHERE the rate's own note says the value did not come from the linked page, THE link SHALL be labelled "Related page, not the source of this value" (Bengali "সম্পর্কিত পেজ, এই মানের উৎস নয়") in place of "Web page".
3. THE rates for which this applies, read from `apps/trade-checker/fees/rates.ts` and the notes in `apps/trade-checker/i18n/en.json`, are: `us-stock-etf.sell.sec-fee-min` (the note says the minimum comes from one broker's help page, not from the SEC), `india-etf-delivery.buy.stamp-duty` (the note says no source page names an ETF rate, and the linked NSE page is the equity delivery rate) and `us-stock-etf.sell.finra-taf-min` (the note says only third-party pages were seen, and the linked page is the FINRA schedule). THE other non-confirmed rates (`finra-taf`, `finra-taf-max`, the two commission rates) SHALL NOT use the related-page label: the FINRA entries are partly checked from the linked filing, and the commission rates have no link.
 4. THE relation of a link to its rate (source, or related page) SHALL be data and not a search in the note text. THE task SHALL store it as a list of rate ids in a new file `apps/trade-checker/fees/related-links.ts`, SHALL leave `RateEntry` in `fees/types.ts`, `fees/rates.ts` and `tests/trade-checker/rate-file.test.ts` unchanged, SHALL change no rate value, unit, status, source, link or date, and SHALL check `tests/trade-checker/rate-literals.test.ts` and the fee data tests first. IF a protected test fails, THEN THE task SHALL stop and report it.
5. EACH line SHALL be its own element with its label, so that the list reads as label and value pairs at 360px with long links wrapping (`overflow-wrap: anywhere`).
6. THE order, the number of items and the rule items (no rate details) SHALL stay as today.
7. THE existing tests of the assumptions list (`ui-assumptions.test.tsx`, the details tests, the scroll tests) MAY change where they read the old single paragraph, each reported before and after.
8. THE test suite SHALL check the three related-page rates, a source-page rate (`finra-taf`), a rate with no link, and both languages.

### Requirement 190: Price list under the price ladder (item L)

**User Story:** As a trade checker user, I want the list under the price drawing to show the prices and the working of each result, so that I can check every number by hand.

#### Acceptance Criteria

1. THE price ladder drawing (the Price_Chart SVG) SHALL keep its short labels.
2. THE Price_List (the content of the "Price levels as a list" block, now `PriceLadder`) SHALL hold these groups, shown here for 12 shares, buy 100, stop 96 and target 104 in the India stock profile:
   - "Prices (per share)" (Bengali "দাম (প্রতি শেয়ার)"): Target price ₹104.00 ("টার্গেট মূল্য"), Break-even price ₹101.51 ("ব্রেক-ইভেন মূল্য"), Buy price ₹100.00 ("ক্রয়মূল্য"), Stop price ₹96.00 ("স্টপ মূল্য").
   - "Profit after costs if sold at target" (Bengali "টার্গেটে বিক্রি করলে, খরচের পরে লাভ"): ₹29.94, with the working "Price profit (104 − 100) × 12 = 48.00. Take off costs: 48.00 − 18.06 = 29.94." (Bengali "দামের লাভ (104−100)×12 = 48.00; খরচ বাদ 48.00−18.06 = 29.94").
   - "Loss after costs if sold at stop" (Bengali "স্টপে বিক্রি করলে, খরচের পরে ক্ষতি"): ₹65.96, with the working "Price loss (100 − 96) × 12 = 48.00. Add costs: 48.00 + 17.96 = 65.96." (Bengali "দামের ক্ষতি (100−96)×12 = 48.00; খরচ যোগ 48.00+17.96 = 65.96").
   - Break-even: its own working, in the same style: the sale money at the break-even price, minus the sale charges, covers the buy value plus the buy charges. Changed in group 22: the working shows as three numbered lines ("Money from the sale", "Left after sale charges", "Total spent to buy (price + charges)") and one closing line, and every amount in the three workings starts with the currency symbol and ends on the number with no final full stop (task 22.2). The sample texts in the two bullets above show the earlier form.
3. WHEN the result after costs at the target is negative, THE heading SHALL say loss ("Loss after costs if sold at target") and not profit. THE same rule SHALL apply to the stop group if its result is not a loss.
4. THE numbers SHALL come from Trade_Logic: the prices from the trade, the price profit and price loss from `position.grossTargetProfit` and `position.priceRisk`, the costs from `position.atTarget.roundTripTotal` and `position.atStop.roundTripTotal`, and the results from `position.netTargetProfit` and `position.netStopLoss`. Every figure SHALL go through `fmt`.
5. FOR the break-even working, THE figures SHALL be: the sale money (`shares × break-even price`), the sale charges (the `sellSideTotal` of `calculateCosts` at the break-even price), the buy value (`shares × buy price`) and the buy charges (`position.atTarget.buySideTotal`). `calculateCosts` is an existing function and the break-even price is `breakEven.price`, but no function returns the sale charges at the break-even price today. THE task MAY add one thin pure function in `apps/trade-checker/src` that returns numbers only and reuses the existing functions with no new formula, and SHALL stop and report it as a question if it needs a new formula (Requirement 178 criterion 7). WHEN no break-even price was found, THE group SHALL show the existing "not found" text and no working.
6. WHILE a learning problem is running, THE working of each result SHALL stay hidden until its step is answered: the price profit working until the `net-target-profit` step is answered, the price loss working and the break-even working until their steps are answered, through `fmt` and the hidden set of `hiddenTexts`.
7. WHERE the rounded parts do not add to the rounded result (for example 48.00 − 18.06 would not equal the shown result), THE group SHALL show a short note, "Amounts are rounded, so the parts may differ from the result by {amount}." (Bengali "প্রতিটি অঙ্ক আসন্ন মান, তাই অংশগুলো ও ফলের মধ্যে {amount} তফাত হতে পারে।"), under the working. THE difference SHALL be computed without rounding in UI code, by the thin pure function of Requirement 194 criterion 8, which the first task that needs it builds and the later tasks reuse.
8. WHILE the stop is too tight, THE group SHALL show no R figure (Requirement 33), and the working of a loss SHALL stay.
9. THE example numbers are confirmed. 29.94, 65.96, 18.06 and 17.96 are in the hand-worked comments of `tests/trade-checker/analyse.test.ts` and `position.test.ts`. THE break-even was confirmed by running the existing Trade_Logic functions for 12 shares, buy 100, stop 96 and target 104 in the India stock profile: the break-even price is 101.51; at that price the sale money is 1218.12 and the sale charges are 16.60, which leaves 1201.52; the buy value plus the buy charges is 1201.42, so the price covers all costs; at 101.50 the price does not cover them. THE tests SHALL use these figures as the hand-worked example.
10. THE list SHALL keep the three-track columns of Requirements 73 and 124 for the prices, and the working lines SHALL wrap at 360px with each number on one line.
11. THE existing ladder tests (`ui-price-ladder.test.tsx`, `ui-price-ladder-columns.test.ts`) MAY change where the new groups change the markup, each reported before and after. The price chart tests SHALL stay unchanged.
12. THE test suite SHALL check each working with the numbers above, the loss heading for a negative result, the hidden case in learning mode, and both languages.

### Requirement 191: The common-mistake box in Trade Learn (item M)

**User Story:** As a learner in Trade Learn mode, I want the common-mistake box to look like the Physics misconception box, so that I notice it and read the explanation.

#### Acceptance Criteria

1. THE Trade Learn "সাধারণ ভুল" box (`.hh-feedback__misconception` inside `.trade-learn-section`) SHALL have a thin red border, a dark red background, padding, a gap from the hint above it, and a light red heading above the explanation, in the same values as the Physics misconception box (`--hh-border-thin`, `--hh-color-wrong-box-border`, `--hh-color-wrong-box`, `--hh-color-wrong-box-text`, `--hh-radius-box`, padding `1rem 1.125rem`, gap 0.375rem).
2. THE heading (the label and the name) SHALL be in `--hh-color-wrong-box-text` at weight 600, and THE explanation SHALL be at 0.9375rem.
3. THE rules SHALL be scoped to `.trade-learn-section` in `apps/trade-checker/ui/trade-checker.css`, SHALL change no markup, no file under `skeleton` and no Physics rule, and SHALL show no border, background or padding while the box is empty (Requirement 20).
4. THE state SHALL still show by text as well as colour (the label and the misconception name).
5. EVERY text pair SHALL keep the contrast of Requirement 5, and the box SHALL wrap at 360px.
6. THE test suite SHALL read the CSS text and check the values, with the Physics values quoted in a comment.

### Requirement 192: Checks panel with two labelled columns and a sentence for each check (item N)

**User Story:** As a trade checker user, I want each check to show my value and the limit in two labelled columns with one plain sentence, so that I understand what the number means.

#### Acceptance Criteria

1. THE Checks panel SHALL show two columns, "Yours" (Bengali "আপনার") and "Limit" (Bengali "সীমা"), with their labels above the rows.
2. EACH limit SHALL say "at most" (Bengali "সর্বোচ্চ") or "at least" (Bengali "কমপক্ষে") before the number. THE rows Position size, Loss at stop, Costs vs 1R and Costs vs target profit SHALL say "at most", because each fires when the value is above the limit. THE row Reward after costs SHALL say "at least", because it fires when the value is below the limit (`warnings.ts`).
3. EACH check SHALL have one plain sentence under it, with the money values written with the currency symbol:
   - Position size: "This trade uses {position} of your {account} account." (Bengali "এই ট্রেডে আপনার {account} অ্যাকাউন্টের {position} লাগছে।"). `{position}` is `position.positionValue` and `{account}` is `trade.account`.
   - Loss at stop: "At the stop you lose {loss} before costs, from an account of {account}." (Bengali "স্টপে বিক্রি করলে {account} অ্যাকাউন্টে খরচের আগে {loss} ক্ষতি হয়।"). `{loss}` is `position.priceRisk`.
   - Reward: "Profit after costs at the target is {reward} times your 1R." (Bengali "টার্গেটে খরচের পরে লাভ আপনার 1R-এর {reward} গুণ।"). `{reward}` is `position.rMultiple`.
   - Costs vs 1R: "Costs at the stop are {cost}. Your 1R is {risk}." (Bengali "স্টপে বিক্রি করলে খরচ {cost}। আপনার 1R হলো {risk}।"). `{cost}` is `position.atStop.roundTripTotal` and `{risk}` is `position.priceRisk`.
   - Costs vs target profit: "Costs take {cost} of your {profit} price profit." (Bengali "{profit} দামের লাভ থেকে {cost} খরচে চলে যায়।"). `{cost}` is `position.atTarget.roundTripTotal` and `{profit}` is `position.grossTargetProfit`.
   Each draft was checked against `warnings.ts`: the five observed values are `priceRisk ÷ account`, `atTarget.roundTripTotal ÷ grossTargetProfit`, `rMultiple`, `positionValue ÷ account` and `atStop.roundTripTotal ÷ priceRisk`. No Bengali sentence needed a change.
4. EVERY number in a sentence SHALL go through `fmt`. WHEN any number of a check sentence is hidden (a Hidden_Spot), THE Checks panel SHALL leave out the whole sentence, because the "Yours" column of that row already shows the hidden label, and no money value SHALL show a number that equals an unanswered step. WHILE the stop is too tight, THE rows and sentences that use 1R (Reward and Costs vs 1R) SHALL not show (Requirement 33).
5. THE table below the rows (the charge summary) SHALL be headed "Charges (fees and taxes)" (Bengali "চার্জ (ফি ও কর)"), through a new key `trade.checks.charges-title`, in place of the label `trade.app.section.charges` used as its accessible name today. THE link to the Charges section SHALL stay. THE heading is the `<caption>` of the summary table, so the test `ui-outputs.test.tsx` MAY change in its caption list only, which gains "Charges (fees and taxes)" as its first item, reported before and after.
6. THE value and limit of a row SHALL stay on one line each (Requirement 76), and the sentence SHALL wrap at 360px.
7. THE `textContent` pins of Requirement 74 criterion 6 (the row text "Position size 30.00% / 50.00% Pass" and the class string) SHALL change: THE tests `ui-checks-list.test.tsx`, `ui-checks-list-glyph.test.tsx`, `ui-checks-narrow-css.test.ts`, `ui-footer-no-push-css.test.ts`, `ui-checks-panel-css.test.ts` and `ui-checks-panel-row-css.test.tsx` MAY change where they read the old combined value text, the three tracks or the narrow block, each reported before and after. THE row class string `trade-check trade-check-<id>`, the Pass and Fail words (visually hidden) and the glyph SHALL stay.
8. THE keys `trade.checks.value-percent`, `trade.checks.value-r`, `trade.checks.value-percent-hidden` and `trade.checks.value-r-hidden` SHALL stay until no file uses them. THE new keys SHALL be listed in the task.
9. THE test suite SHALL check each sentence with the example numbers (for the position of Requirement 190: position 1200.00 of account 2000.00; loss 48.00; reward 0.62; cost 17.96 and risk 48.00; cost 18.06 of price profit 48.00), the hidden case, the too-tight case and both languages.

### Requirement 193: Simulate tombstones (item O)

**User Story:** As a trade checker user, I want larger, clearer tombstones on the Simulate tab, so that I can count the losses at a glance.

#### Acceptance Criteria

1. EACH Simulate tombstone SHALL be about twice the current size (1.875rem by 2.375rem, so about 3.75rem by 4.75rem), upright (no tilt), with a clear outline and a number on it (1, 2, 3 ... up to the number of stones shown).
2. THE number SHALL be written by the stone's own element (not inside an image), through the shared number formatter, and SHALL be readable at the stone size.
3. THE caption "Each tombstone = one loss" (Bengali "প্রতিটি সমাধিফলক = একটি ক্ষতি") SHALL show with the stones, through a new key `trade.sim.stones-caption`.
4. THE number of stones SHALL stay at most 20, with "+N more" above 20 (`trade.sim.stones-more`), no stone while the streak is hidden, and no stone for a streak of 0 (Requirement 29 criterion 2).
5. THE stones SHALL wrap at 360px with no sideways scrolling, and the stone row SHALL not clip a stone at the edge.
6. THE stone list SHALL stay hidden from screen readers (the verdict states the number), so the number on a stone is decorative and SHALL NOT be read twice.
7. THE rules SHALL be in `apps/trade-checker/ui/trade-checker.css` and `simulator-panel.tsx` only, with no `order` or `-reverse`.
8. THE tests that pin the old stone size, the tilt and the empty `li` (`ui-tombstone-fit.test.ts`, `ui-sim-stones-art-css.test.ts`, `ui-sim-verdict.test.tsx`, `ui-simulator.test.tsx`, `ui-sim-stage.test.tsx`) `ui-sim-verdict-card-css.test.ts` (the stone size assertion of 115.4 and its title or comments about size only) and `ui-warning-stones-css.test.ts` (the Simulate stone width and height only; every verdict card assertion stays) MAY change in those assertions only, each reported before and after. THE caption is a `<span>` shown as a block on its own line under the stones, so the card keeps its three `<p>` elements.
9. THE test suite SHALL check the size, the upright rule, the number on each stone (1 to 20), the caption, the "+N more" case and both languages, with a hand-worked size in a comment (2 × 1.875rem = 3.75rem = 60px, 2 × 2.375rem = 4.75rem = 76px).

### Requirement 194: Charges display for the target and the stop (item P) (deferred)
**Status: Deferred.** The Charge_Card was removed, so tasks 17.32 to 17.35 are not built. The two charge tables stay. The criteria below are kept for the record and are not tested.


**User Story:** As a trade checker user, I want the charges of a sale at the target and at the stop shown as a total, a bar and two cards, so that I see which charge costs the most.

#### Acceptance Criteria

1. FOR each of the two exits (target and stop), THE Charge_Card SHALL show, in this order: the round-trip total on top, a stacked bar as inline SVG, a buy card and a sell card.
2. THE stacked bar SHALL show the share of three parts: the buy-side charges (`buySideTotal`), the DP charge (the line with charge id `dp-charge`) and the other sell-side charges (the sell lines except the DP charge). WHERE the market has no DP charge (the US profile), THE bar SHALL have no DP segment.
3. EACH segment SHALL have a text label with its name and amount, so that colour is not the only signal. A segment of zero SHALL not be drawn and SHALL be named in the zero row (criterion 6).
4. THE buy card SHALL list the buy-side charge lines and the buy-side total. THE sell card SHALL list the sell-side charge lines and the sell-side total. THE lines SHALL be the existing `side.lines` of the cost result, with no new sum and no new fee maths.
5. THE largest single charge SHALL be highlighted, chosen by comparing the amounts of the lines of both cards, never hard-coded, with a text label ("Largest charge", Bengali "সবচেয়ে বড় চার্জ") and a shape or weight change as well as colour. WHERE two lines tie, every tied line SHALL be highlighted. WHERE every line is zero, no line SHALL be highlighted.
6. ZERO charges SHALL be muted and MAY share one row, written "Zero charges: {names}" (Bengali "শূন্য চার্জ: {names}"), with the charge names from `chargeKey`.
7. THE note "Amounts are rounded, so a total can differ by {amount}." (Bengali "প্রতিটি অঙ্ক আসন্ন মান, তাই যোগফলে {amount} তফাত হতে পারে।") SHALL show where the displayed total differs from the sum of the displayed lines. THE Bengali words "আসন্ন মান" are used as the user wrote them, as the existing Catalogue also uses them for "rounded".
8. THE amount SHALL be computed without rounding in UI code: THE first task that needs the difference (Requirement 190 or this requirement, whichever runs first) SHALL build one thin pure function in `apps/trade-checker/src` that reuses existing functions, returns the difference as a number (from the unrounded values and the displayed decimals) and adds no new formula, with a hand-worked test. THE later task SHALL reuse that function. IF a new formula would be needed, THEN THE task SHALL stop and report it as a question (Requirement 178 criterion 7).
9. EVERY amount SHALL go through `fmt` and `chargeMoney` (the hidden-answer rule and the currency symbol of Requirement 34), and a hidden amount SHALL show the short label (Requirement 179). THE bar segments SHALL be drawn from the numbers, with no value text of a hidden amount.
10. THE bar SHALL be inline SVG with `role="img"`, an accessible name from a key, and a text summary of the same data, and SHALL use no inline `style`, no inline colour and no animation. THE colours SHALL come from classes that read `--hh-*` tokens.
11. THE Charge_Card SHALL replace the two `ChargesTable` tables in the Charges section (`trade-charges-section`). THE section heading `trade.app.section.charges` and its `id` (the target of the summary link) SHALL stay.
12. THE cards SHALL wrap at 360px with each amount on one line (Requirement 76).
13. THE tests that read `ChargesTable` (`ui-charges*.test.tsx`, `ui-hidden-no-currency.test.tsx`, `ui-charge-summary.test.tsx` where it reads the table) MAY change where they read the old table, each reported before and after. The fee maths tests SHALL stay unchanged.
14. THE test suite SHALL check both exits for the three profiles, the segment shares with a hand-worked example in a comment (India stock at 104: buy 1.4248872 shown 1.42, DP 15.34, other sell 1.2946827 shown 1.29, total 18.059569888 shown 18.06; the shown parts add to 18.05, so the rounding note shows a difference of 0.01), the largest charge (DP 15.34), the zero row, the no-DP case (US), the rounding note and the hidden case.

### Requirement 195: Task list and hand check for group 17

**User Story:** As a maintainer, I want group 17 split into small tasks that end with a checkpoint, so that each step can be reviewed on its own.

#### Acceptance Criteria

1. THE task list SHALL add group 17 after group 15 and the Requirement 176 and 177 tasks, and before task 8. IT SHALL split the work into small tasks, each with one concern, and each starting with a failing test where Requirement 181 or another requirement asks for it.
2. THE tasks SHALL run in the order of the items A, B, C, D, E, F, G, H, I, J, M, K, N, O, L, P, with the task numbers unchanged, and last the checkpoint, task 17.36. THE items are: A the hidden label (Requirement 179), B the bats (Requirement 180), C the Learn finish screen (Requirement 181), D the separate win rates (Requirement 182), E the Learn givens (Requirement 183), F the Learn money input (Requirement 184), G the word profit (Requirement 185), H the name of 1R (Requirement 186), I the share tile (Requirement 187), J the verdict lines (Requirement 188), M the common-mistake box (Requirement 191), K the assumptions lines (Requirement 189), N the Checks panel (Requirement 192), O the Simulate tombstones (Requirement 193), L the Price_List (Requirement 190) and P the Charge_Card (Requirement 194). THE run SHALL NOT stop between tasks 17.5 and 17.7, between 17.18 and 17.19, between 17.23 and 17.25, between 17.27 and 17.29, or between 17.32 and 17.35. IF the user stops the run early, THEN task 17.36 SHALL run after the last finished item.
3. EACH task SHALL end with the full suite passing and the typecheck clean, stated in the task text, and SHALL list each existing file and test that changes and the reason.
4. THE hand check of task 8 SHALL gain the group 17 items for the user, at 360px, 768px and a laptop width, in English and in Bengali: no Hidden_Spot overlaps; the bats show only over empty background; the Finish_Box and its button; the two win rate boxes; the new givens; the unit box; the Bengali words; the verdict lines; the assumptions lines; the Price_List; the common-mistake box; the Checks panel; the tombstones; and the Charge_Card.

## Group 18: Trade checker display fixes (Requirements 196 to 200)

Group 18 runs after group 17 and before task 8. It covers the Trade checker only. It changes no engine logic, hint ladder, budget rule or fee maths, and it edits no Protected_File. Items: Q the assumptions table (Requirement 196), R the price ladder chart labels (Requirement 197), S the verdict lines (Requirement 198), T the shares source line (Requirement 199). Requirement 200 holds the task rules.

### Requirement 196: Assumptions list as a two-column table (item Q)

**User Story:** As a trade checker user, I want each rate's five lines in a table with a border, so that I read the label and the value of each line side by side, also on a phone.

#### Acceptance Criteria

1. EACH rate item of the assumptions list (`RateDetails` in `apps/trade-checker/ui/assumptions-list.tsx`) SHALL show its five lines "Rate used", "Status", "Source", "Date checked" and "Web page" as a table of two columns: the label on the left and the value on the right.
2. THE table SHALL have a border around it and a line between each two rows. THE first row SHALL have no line above it and the last row no line below it besides the border.
3. THE two columns SHALL show at every width, including 360px. THE single-column rule below 40rem (Requirement 189 criterion 5, and the `min-width: 40rem` block in `trade-checker.css`) SHALL be removed, so there is one rule for all widths. THE label column and the value column SHALL be the same width in every row of one table.
4. A long link SHALL wrap inside the value column (`overflow-wrap: anywhere`) and SHALL NOT widen the table or the page at 360px. A long label SHALL wrap inside the label column.
5. THE text, the links, the order of the rows, the status text, the date, the "No source page. This is an assumption." text and the related-page label ("Related page, not the source of this value", used for the three rates of Requirement 189 criterion 3) SHALL stay as they are. THE `data-link-kind` attribute and the link `target` and `rel` SHALL stay.
6. THE markup SHALL keep the label and value pairing readable by a screen reader: the rows stay `dt` and `dd` pairs in a `dl`, with no `role` that removes that meaning.
7. THE order, the number of items and the rule items (no rate details) SHALL stay as today. NO rate value, unit, status, source, link or date SHALL change, and no file under `apps/trade-checker/fees` SHALL change.
8. THE change SHALL be CSS in `trade-checker.css`, with no new catalogue key, no inline `style` and no `order` or `-reverse`.
9. THE existing tests that pin the old layout (`ui-assumptions-lines.test.tsx` and any other test that reads the single-column rule or the 40rem block) MAY change in the layout assertion only, each reported before and after. THE new test SHALL read the CSS text and check the two columns at all widths (no width condition), the border on the table, the line between rows, the wrapping rule on the value, and the removal of the 40rem block, with the working in a comment.

### Requirement 197: Price ladder chart labels on two lines (item R)

**User Story:** As a trade checker user, I want the target and stop labels of the price ladder to say what is sold and what the result is, on two lines, so that I read the price and the profit or loss without a separator.

#### Acceptance Criteria

1. THE Price_Chart (`apps/trade-checker/ui/price-chart.tsx`) SHALL write the target label and the stop label as always two lines, with no "·" separator in either language.
2. LINE 1 SHALL read "Sell at target {price}" for the target and "Sell at stop {price}" for the stop. IN Bengali it SHALL read "টার্গেটে বিক্রির দাম {price}" and "স্টপে বিক্রির দাম {price}".
3. LINE 2 SHALL read "Profit after costs {amount}" or "Loss after costs {amount}". IN Bengali it SHALL read "খরচের পরে লাভ {amount}" or "খরচের পরে ক্ষতি {amount}". THE word is chosen by the sign of the result after costs (`position.netTargetProfit` for the target, `position.netStopLoss` for the stop, read through the existing `splitSign` of the `fmt` text): a result with no sign reads Profit and a result with a minus sign reads Loss. The target result is `netTargetProfit`; the stop result is the negative of `netStopLoss`, which is a loss when it has no sign (Requirement 190), so an unsigned `netStopLoss` reads Loss. THE amount SHALL be written with no "+" and no "−" sign, with the currency symbol, as the digits of `fmt`. THE target line 2 SHALL keep " ({r}R)" after the amount when the R figure is shown, and SHALL leave it out when the stop is too tight (Requirement 33), as today.
4. THE five new keys SHALL be `trade.chart.sell-target`, `trade.chart.sell-stop`, `trade.chart.profit`, `trade.chart.loss` and `trade.chart.with-r` ("{result} ({r}R)" in both languages). THE old keys `trade.chart.target`, `trade.chart.target-no-r` and `trade.chart.stop` SHALL be removed from both Catalogues and from every key list, because no file uses them after the change, and the task SHALL report where each was used. THE new Bengali entries SHALL be Needs_Review_Entries with the same `{name}` set as the English ones and Western digits, written with the editor tool only, in UTF-8 with no byte-order mark.
5. A LOSS line (line 2 when the word is Loss) SHALL be red. THE colour SHALL come from a new custom property `--hh-chart-loss: #ff4d4d` declared in `trade-checker.css` on `.trade-chart-panel`, beside `--hh-chart-breakeven`, and used by a class on the line 2 element. A PROFIT line SHALL keep the green of `--hh-color-correct`. LINE 1 SHALL keep the colour of its level as today. THERE SHALL be no inline `style` and no inline colour.
6. THE labels SHALL NOT overlap each other, the lines of the drawing or the edge of the drawing, and SHALL NOT be cut off. THIS SHALL hold for a large amount (for example "Profit after costs ₹2,994,000.00 (2.10R)") and for Bengali, at 360px. THE layout function SHALL be told that both labels have two lines (the `lines` field is 2 for the target and the stop). THE width of the longest line of a label SHALL stay within `MAX_LABEL_WIDTH` (248 units, the room from `LABEL_X` 112 to the right edge 360). WHERE the estimated width of a line (`estimateWidth`) is above that room, the line SHALL be set in a smaller text size chosen from a fixed list of CSS classes, and WHERE even the smallest size is too wide, the line SHALL be fitted to the room with `textLength` and `lengthAdjust="spacingAndGlyphs"`. A line that fits SHALL use the normal size and no `textLength`. NO rounding call SHALL be used in the UI code for this.
7. THE hidden behaviour SHALL stay: WHILE any shown figure is hidden in learning mode, nothing is drawn and the one hidden label shows, as today. THE accessible name of the drawing (`trade.chart.aria` and `trade.chart.aria-no-break-even`), the "Price levels as a list" button, its text and its content (the Price_List) SHALL stay unchanged. THE break-even label and the buy label SHALL stay as they are.
8. THE `splitLabel` function MAY stay for the break-even and the buy labels. IT SHALL NOT be used for the target and the stop labels.
9. THE existing tests that pin the old label text or keys (`ui-price-chart.test.tsx`, `ui-price-chart-layout.test.ts`, `ui-group11-bengali-keys.test.ts` and any test found by searching `tests/` for the three old keys or the old label text) MAY change there only, each reported before and after. `tests/physics/label-fit.test.ts` SHALL stay unchanged unless it reads a Trade chart key, and the task says which.
10. THE new tests SHALL check, in both languages, the two lines of the target and the stop, the Profit and Loss words by sign, no "+" or "−" in line 2, the " ({r}R)" suffix and its absence when the stop is too tight, the red class on a loss line and the green on a profit line, the CSS token value, the absence of "·" in any label, the fit rule with a hand-worked width (for example "Profit after costs ₹2,994,000.00 (2.10R)" is 40 characters, 40 x 7.5 = 300, above 248, so a smaller size is chosen), and the hidden case.

### Requirement 198: Verdict lines without the final full stop (item S)

**User Story:** As a trade checker user, I want the two verdict lines to end on the number, so that they read as figures and not as sentences.

#### Acceptance Criteria

1. THE two verdict lines of the Verdict_Card SHALL read "Warnings fired: {fired}" and "Checks passed: {passed}" with no "." after the number. Changed in group 22: the English text of `trade.verdict.fired` is now "Warnings: {fired}" (task 22.4); "Checks passed: {passed}" is unchanged. IN Bengali they SHALL read "সতর্কতা এসেছে: {fired}" and "পরীক্ষা পাস করেছে: {passed}" with no "।" after the number.
2. THE two lines SHALL stay two block elements (Requirement 188 criterion 3). THE keys `trade.verdict.fired` and `trade.verdict.passed` SHALL stay and change text only. THE Bengali entries SHALL stay Needs_Review_Entries and SHALL be edited with the editor tool only.
3. THE old key `trade.verdict.line` SHALL NOT change. THE task SHALL report that it is not used by any component and that it still ends with its full stops.
4. THE tests that spell the verdict text (`ui-verdict-two-lines.test.tsx`, `ui-verdict.test.tsx`, `ui-warnings.test.tsx`, `ui-group11-a11y-order.test.tsx`) MAY change in the text assertion only, each reported before and after.

### Requirement 199: Shares source line (item T)

**User Story:** As a trade checker user, I want the line under the outputs to appear only when it says something I did not type, so that I do not read my own entry back.

#### Acceptance Criteria

1. WHEN the share count is entered by the user (`position.sharesSource` is `"override"`), THE Outputs panel (`apps/trade-checker/ui/outputs-panel.tsx`) SHALL NOT show the line "Entered by you." and SHALL NOT render an empty element in its place.
2. WHEN the share count comes from the formula, THE panel SHALL keep showing the existing `trade.shares.source-formula` line ("Calculated from your risk limit...") as it is.
3. THE keys `trade.shares.source-override` and `trade.shares.source-formula` SHALL stay in both Catalogues and in the key list, so no key test changes. THE task SHALL report that `trade.shares.source-override` is no longer used by a component.
4. THE tests that read the "Entered by you" line (found by searching `tests/` for `source-override` and the text) MAY change there only, each reported before and after. THE new test SHALL check both cases, in both languages: no line and no empty element for an override, the formula line for the formula.

### Requirement 200: Task rules and hand check for group 18

**User Story:** As a maintainer, I want group 18 split into small tasks, each checked on its own, so that a change in one item cannot hide a failure in another.

#### Acceptance Criteria

1. THE task list SHALL add group 18 after group 17 and before task 8, one task for each concern, each starting with its failing or pinning test where the item changes behaviour. THE items run Q, R, S, T, then a checkpoint.
2. AFTER each task, THE agent SHALL run the tests of the files that task changed and the typecheck, and SHALL state both results in the task report. AT the end, in the checkpoint, THE agent SHALL run the full suite (`npm test`, single run, PowerShell) and the typecheck once, and SHALL state both results. THIS replaces, for group 18 only, the rule of group 17 that each task ends with the full suite.
3. NEW Bengali entries SHALL be Needs_Review_Entries. `apps/trade-checker/i18n/bn.json` SHALL be edited with the editor tool only, never with a scripted or regular-expression rewrite. English entries are plain strings.
4. OLDER tests MAY change only where they pin the old chart label text or keys, the verdict full stops, the "Entered by you" line, or the old assumptions layout. EACH change SHALL be reported with the assertion before and after. IF any other older test fails, THEN the agent SHALL stop and report the test and the assertion, and SHALL NOT change it.
5. THE agent SHALL NOT commit, push, check out, reset, clean or stash. THE agent SHALL NOT edit a Protected_File, the engine (`skeleton/src` and `apps/trade-checker/src` logic), the hint ladder, the budget rules or the fee maths and fee data. THESE rules SHALL be passed, in full, to every sub-agent.
6. NO planning or workflow wording SHALL appear in any repository file, comments included, and the text of the request that started this group SHALL NOT be saved in any file.
7. THE hand check of task 8 SHALL gain the group 18 items for the user, at 360px, in English and in Bengali: the assumptions table; the chart labels with a large amount and a loss; the two verdict lines; and the outputs with an entered share count.

## Group 19: Trade Simulate headline and stone image (Requirements 201 to 204)

Group 19 runs after group 18 and before task 8. It covers the Trade Simulate tab only. It changes no engine logic, hint ladder, budget rule or fee maths, and it edits no Protected_File. Items: U the headline (Requirement 201), V the Simulate stone image (Requirement 202), W the fit check (Requirement 203). Requirement 204 holds the task rules.

### Requirement 201: Simulate headline on two lines (item U)

**User Story:** As a trade checker user, I want the Simulate headline to give the streak on one line and the number of trades on a smaller line below it, so that I read the main figure first.

#### Acceptance Criteria

1. THE headline of the Simulate verdict card (`p.trade-sim-verdict` in `apps/trade-checker/ui/simulator-panel.tsx`) SHALL show two lines with no final "." in English and no final "।" in Bengali. LINE 1 SHALL read "Longest losing streak in a typical run: {streak}". LINE 2 SHALL read "Trades in each run: {trades}". IN Bengali the two lines SHALL use the words of the old entry: "সাধারণ রানে সবচেয়ে লম্বা টানা ক্ষতি: {streak}" and "প্রতি রানে ট্রেড: {trades}".
2. THE headline SHALL stay one `<p>` holding two block `<span>` elements, one for each line, with no line break character.
3. THE key `trade.sim.verdict` SHALL hold line 1 and a new key `trade.sim.verdict-trades` SHALL hold line 2. THE old text of `trade.sim.verdict` has no other user, and the task SHALL report that. THE Bengali entries SHALL be Needs_Review_Entries, with the same `{name}` set as the English ones and Western digits, written with the editor tool only.
4. LINE 2 SHALL be in smaller text and normal weight (not bold or semi-bold), in the same colour family as the headline. LINE 1 SHALL keep the heading font, 1.625rem and weight 600 of the headline today.
5. THE figures SHALL stay as the code gives them (`fmt` of the median streak and of the trades), and the hidden behaviour of learning mode SHALL stay: a hidden streak shows the one Hidden label as today.
6. THE two lines SHALL wrap at 360px with no clipping and no sideways scroll, in English and in Bengali.
7. THE tests that read the old headline text (`ui-sim-verdict.test.tsx` and any test found by searching `tests/` for the old text or key) MAY change there only, each reported before and after.

### Requirement 202: Simulate stone without the side cracks, moss, glow and RIP (item V)

**User Story:** As a trade checker user, I want the numbered stones on the Simulate tab to be plain, so that the number is the only mark on each stone.

#### Acceptance Criteria

1. THE Simulate stone image (the custom property `--trade-stone-sprite-sim` in `trade-checker.css`) SHALL NOT draw the two side crack marks, the green moss, the green glow or the engraved "RIP" letters (both the light copy and the dark copy). Changed in group 22: the image still has none of these, but each stone now shows a small "RIP" as text (key `trade.sim.stone-rip`, class `trade-sim-stone-rip`, `aria-hidden`) above its number, and the stone has a round top (task 22.5). The RIP is not in the image.
2. THE image SHALL keep the grey stone shape with its gradient and outline, the mist line and the dark soil base, with the same viewBox (`0 0 30 38`).
3. THE size of each stone (3.75rem by 4.75rem), the upright rule, the outline drop shadow, the numbers 1 to the number shown, the "+N more" line and the caption SHALL stay as they are.
4. THE number SHALL sit at the centre of the stone: the stone is a flex box with `align-items: center` and `justify-content: center`, and the padding that pushed the number below the RIP (top 2.25rem, bottom 0.5rem) SHALL be replaced by equal vertical padding (Changed in group 22: the number still sits at the centre, and the "RIP" text sits above it, from 1.125rem to 1.75rem of the 4.75rem stone, clear of the number). THE centre of the stone body is at y (3 + 35) / 2 = 19 of 38, which is the middle of the element.
5. THE other stones of the app (the Check tab Verdict_Card sprite `--trade-stone-sprite-card`, the large warning stones, `.trade-stone-rip`, the Physics apps) SHALL NOT change.
6. THE image SHALL stay shapes and paths only: no text element, no font, no link, no external URL, no script and no animation.
7. THE tests that pin the removed art or the number position (`ui-sim-stones-art-css.test.ts`, `ui-stone-art-css.test.ts` for the Simulate sprite only, `ui-sim-stones-numbered.test.tsx`, `ui-tombstone-fit.test.ts`, `ui-sim-verdict-card-css.test.ts`) MAY change there only, each reported before and after. THE new test SHALL check that the Simulate sprite has no crack path, no moss colour (`#3f6b3a`), no glow ellipse (`#7ee0b5`) and no RIP group (Changed in group 22: the RIP is now a text span, not an image group), and keeps the stone path, the outline colour, the soil base and the viewBox, and SHALL check that the card sprite is unchanged.

### Requirement 203: Fit of the Simulate card at 360px and a laptop width (item W)

**User Story:** As a trade checker user, I want the Simulate headline and stones to fit on a phone and on a laptop, in both languages.

#### Acceptance Criteria

1. AT 360px and at a laptop width, in English and in Bengali, nothing in the Simulate verdict card SHALL be clipped and the page SHALL NOT scroll sideways. THIS is a hand check for the user (task 8), and the tests SHALL check it as far as the CSS text allows: `overflow-wrap: anywhere` on the headline lines, `flex-wrap: wrap` on the stones, the stone width within the card, and no `overflow: hidden` on the card.
2. HAND-WORKED at 360px: the card padding is 2 x 1.5rem = 48px, so the content is about 360 - 2 x 16 (page padding) - 48 = 280px. A stone is 60px and the gap is 6px, so 4 stones take 4 x 60 + 3 x 6 = 258px and a fifth wraps to the next row. A line 1 of 41 characters at 1.625rem (26px) is wider than 280px and wraps inside the span.

### Requirement 204: Task rules for group 19

**User Story:** As a maintainer, I want group 19 split into small tasks that end with one full run, so that each change is small to review.

#### Acceptance Criteria

1. THE task list SHALL add group 19 after group 18 and before task 8. THE items run U, V, then a checkpoint.
2. AFTER each task, THE agent SHALL run the tests of the files that task changed and the typecheck. AT the end, in the checkpoint, THE agent SHALL run the full suite (`npm test`, single run, PowerShell) and the typecheck once.
3. NEW and changed Bengali entries SHALL be Needs_Review_Entries. `apps/trade-checker/i18n/bn.json` SHALL be edited with the editor tool only, never with a scripted or regular-expression rewrite.
4. OLDER tests MAY change only where they pin the old headline, the removed stone art, or the number position. EACH change SHALL be reported with the assertion before and after. IF any other older test fails, THEN the agent SHALL stop and report the test and the assertion, and SHALL NOT change it.
5. THE agent SHALL NOT commit, push, check out, reset, clean or stash. THE agent SHALL NOT edit a Protected_File, the engine, the hint ladder, the budget rules or the fee maths and fee data. THESE rules SHALL be passed, in full, to every sub-agent.
6. NO planning or workflow wording SHALL appear in any repository file, comments included, and the text of the request that started this group SHALL NOT be saved in any file.
7. THE hand check of task 8 SHALL gain the group 19 items: at 360px and a laptop width, in English and in Bengali, the two-line headline, the plain numbered stones, no clipping and no sideways scroll.