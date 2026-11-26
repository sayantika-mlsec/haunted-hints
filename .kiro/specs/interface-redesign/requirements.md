# Requirements Document

## Introduction

This spec gives both Haunted Hints apps (Physics and Trade checker) a new look, a new layout and a small set of sounds. The two apps share one shell: a header row, a two-column body (a large "stage" on the left, a "card" on the right), a scenery strip along the bottom, and bats flying above the content.

Most of the look already exists in `/skeleton` and in the two apps. This spec extends or replaces those existing pieces in place. It adds new files only for pieces that have no counterpart today: the header shell, the scene strip, the sound module, and any further shared piece that nothing existing can grow into. It builds no parallel copy of an existing item.

The spec covers three screens of the reference design: Physics Practise, Trade checker Check, and Trade checker Simulate streaks. It also fixes two display bugs in the Trade checker (Bug A and Bug B). Each bug is reproduced by a failing test first, and a bug that does not reproduce is marked "already fixed" and left alone.

This spec changes layout, look and sound only. Engine logic, the hint ladder, the fee maths and every existing test stay as they are, with two allowed edits in one test file, both named in Requirement 41. Every rule of the earlier shared-ui, shared-theme, physics-app, trade-checker-app and trade-simulator specs stays in force unless Requirement 40 names it as overridden. This is a separate spec and amends none of them.

### Facts found in the existing code

- **Shared theme file.** `skeleton/theme.css` draws, on two pseudo-elements of `.hh-root`, one moon, two cobwebs and one strip of mist (`::before`, fixed, behind the content), and one box that holds three bats (`::after`, fixed, behind the content, drifting across in 60 seconds). The bat drift is the only `@keyframes` in the file, and a `prefers-reduced-motion` block stops it. The file also defines the class `hh-pumpkin` (a small pumpkin before a title), the candle classes `hh-candles`, `hh-candle`, `hh-candle--lit`, `hh-candle--out` (each candle 1.25rem by 2.25rem), and the ghost classes `hh-ghost`, `hh-ghost--1`, `hh-ghost--2`, `hh-ghost--3`. All images are flat-colour SVG data URIs on empty elements. Its fallback palette is background `#1a1423`, text `#f5f0e8`, orange `#ff9a3c`, focus ring `#ffd23f`. The `.hh-root` rule fixes a centred column of at most 48rem.
- **Shared UI.** `skeleton/src/ui` holds `AppRoot` (a `div` with class `hh-root` and the `lang` attribute), the four phase screens (`PredictScreen`, `ObserveScreen`, `ExplainScreen`, `CompletedScreen`), `PractisePanel`, `Button`, `LanguageToggle`, the internal `CandleRow` (with `boundBlownOut`) and the internal `HintGhost` (with `boundGhostLevel`). `PractisePanel` renders the budget text, then the candle row, then the assumptions, the given values, the prompt, the answer form, the feedback region, and the result region. The hint stack already exists: each earlier hint and the current hint each carry a ghost at their own level. The language labels "English" and "বাংলা" and the phase titles Predict, Observe, Explain and Practise already exist as `ui.` keys.
- **Theme variables.** `skeleton/src/ui/ui.css` defines fifteen `--hh-*` variables on `.hh-root` with light default values, plus the focus rule (3px outline, 3px offset) for buttons, inputs, selects and `tabindex="-1"` elements. Each app then redefines the variables with a dark palette in its own stylesheet (`physics.css` and `trade-checker.css`), so the palette is written in three places today. No variable exists for a "correct" colour or a "wrong" colour. `ui.css` holds no animation, and a test requires that.
- **Imports and exports.** `skeleton/package.json` holds exactly three `exports` today (`.`, `./react`, `./ui.css`), and one test in `tests/ui-entry.test.ts` pins that map; no other test pins it. The Redesign adds a fourth entry, `./tones`, as Requirement 3 criterion 8 states. And `skeleton/react` exports exactly eleven runtime names. `theme.css` is not an export. Each app imports it as `skeleton/theme.css` through an alias in its Vite config, after `skeleton/ui.css` and before its own stylesheet. A new shared stylesheet can use the same alias route, because only the app entry file imports CSS. A new shared TypeScript module needs a package export, because the tests resolve `skeleton/...` through package exports and the type-check settings are protected.
- **Tests that pin the shared pieces.** One test pins exactly one `@keyframes` in `theme.css`, and others pin its image rules (flat fills, no gradient, opacity at most 0.4, worked contrast figures for the moon and the bats over `#1a1423`, no text in any image). Tests pin the candle and ghost classes, `boundBlownOut`, `boundGhostLevel`, the three ghost images with opacity rising 0.33, 0.66 and 1, and the ghost class names on each hint in the hint stack. One test pins exactly 30 `ui.` keys and the exact "needs review" key list. Physics tests pin exactly one `@keyframes` (the flicker) and no `transition` in `physics.css`, a circuit `max-width` of 26rem, and label sizes between 16px and 24px. The Trade checker style test rejects a stylesheet that uses `order` or a `-reverse` direction and requires a reduced-motion block in every stylesheet of its UI folder.
- **Source scans.** The scans of `skeleton/src` forbid the browser globals `window`, `document`, `navigator`, `localStorage`, `sessionStorage`, `fetch` and a few more. A further scan of the `.ts` and `.tsx` files under `skeleton/src/ui` forbids the substrings `bulb`, `light`, `dim`, `sound`, `audio`, `voltage`, `resistance`, `lamp`, `flicker`, `glow`, `color`, `colour`, `volume` and `ohm`, comments included. The Physics scan forbids `Audio(`, `<audio` and `AudioContext`, any storage name, and `window`, `document` and `location` outside one browser file. The Trade UI scan forbids storage and network names. A Trade shell test requires that the app reads and writes no `localStorage` while it renders and the language switches. Physics tests require every `<svg>` in the Physics app to have `role="img"` and an accessible name.
- **Physics visual group.** The Physics app already draws the circuit with a battery plus and minus mark, an ammeter circle, bulb states (dark, flicker, lit with a warm glow, bright), a battery voltage label, and a Circuit_Note that holds the assumption texts. The Physics rules state that the assumption texts are never hidden, that circuit labels stay between 16px and 24px on screen, and that the title carries `hh-pumpkin`. The Physics app lays out the explore steps with a CSS `order` rule, which the Trade checker style test would reject in its own sheets.
- **Trade checker page.** The Trade checker is one page. The sections run in a stack: position inputs (with sliders for stop and target, in one `fieldset` that learning mode disables), outputs, charges, break-even, warnings, edge, simulator, learning panel, notes, assumptions. The warnings appear as a list of Tombstones, one for each fired warning, and nothing lists the passed checks. There are no tabs, no market toggle and no header. The learning panel reuses the shared `PractisePanel`, so the candles and hints appear there too.
- **Trade simulator today.** The simulator panel takes Trades per run and Check length, has a "Run again" button, and shows median streak, 95th-percentile streak, longest streak, a chance figure, and a streak-loss figure. The number of runs is a fixed constant (2000). The single win-rate box is the typed input of the Edge check on the Check tab, and it appears in the Simulate Stage on the Simulate tab, one box at a time. There is no histogram, no account-over-time band, no deepest-drop figure, and no win-size or loss-size input.
- **Hidden-answer placeholder.** In learning mode the formatter in `apps/trade-checker/ui/display.ts` returns the label of the key `trade.learn.hidden` in place of a formatted number. `OutputsPanel` then writes the currency symbol in front of the number text for every money row.
- **Empty boxes.** The two empty bordered boxes on the Physics Practise screen are the feedback region and the result region. Both are live regions that existing requirements and tests keep in the document at all times, and `ui.css` gives each a border, padding and background.

### Resolved decisions

These decisions are settled. The requirements below state each one as a firm rule.

1. Physics assumption statements stay always visible on Predict, Observe and Practise. Physics has no Details_Button for them.
2. The Round-trip cost tile shows the cost if sold at the stop, and "% of 1R" is that cost divided by 1R.
3. The Simulate tab needs no engine work. The histogram comes from the existing Streak_List. The account-band chart and the deepest-drop tiles are dropped.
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
16. Exactly one test file may change, with two edits, both in the Shell task (task 1.3): the entry test adds the new Shell components to the runtime export list, and its exports assertion changes from three mappings to four (the three existing plus `./tones`).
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
- **Bats_Layer**: The existing layer of three bats in Theme_CSS, extended in place.
- **Scenery**: The Scene_Strip, the backdrop moon and the Bats_Layer together.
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
- **Existing_Tests**: Every test file that exists before this spec starts. The two allowed edits, both in one test file, are named in Requirement 41.
- **Protected_Files**: The scan helpers `scan.ts` and `app-scan.ts`, the tests `keys.test.ts`, `rate-literals.test.ts`, `rounding-scan.test.ts` and `planning-words.test.ts`, every `tsconfig` file, and the Vitest config.
- **Overridden_Rule**: A rule of an earlier spec that Requirement 40 names as changed by this spec.
- **Kept_Rule**: Every rule of an earlier spec that Requirement 40 does not name as overridden.
- **Catalogue**: An i18n file pair (`en.json`, `bn.json`) in `/skeleton/i18n` or in an app.
- **Needs_Review_Entry**: A Bengali Catalogue entry written as `{ text, review: "needs-review" }`.
- **Implementer**: The developer or agent who carries out the work of this spec.

## Requirements

### Requirement 1: Scope of the Redesign

**User Story:** As a maintainer, I want the Redesign limited to layout, look and sound, so that the engine and the maths stay trustworthy.

#### Acceptance Criteria

1. THE Redesign SHALL change layout, look and sound, and the two display fixes of Requirements 33 and 34.
2. THE Redesign SHALL leave the engine logic, the Hint_Ladder, the budget rules and the fee maths unchanged in behaviour.
3. THE Redesign SHALL leave every Existing_Test unchanged, except the two edits in one test file that Requirement 41 allows.
4. THE Implementer SHALL leave every Protected_File unchanged.
5. THE Redesign SHALL add no feature that the product rules do not list, and SHALL add no buy or sell advice wording.
6. THE Redesign SHALL add no dependency to any `package.json`, except the `@fontsource` font packages of Requirement 4 criterion 4.
7. THE Redesign SHALL keep every number on screen traceable to a formula and its inputs, as the product rules require.

### Requirement 2: Conflict with an existing test

**User Story:** As a maintainer, I want any clash with an existing test reported and not hidden, so that I decide how to settle it.

#### Acceptance Criteria

1. IF an Existing_Test would have to change for the work to pass, THEN THE Implementer SHALL leave that test unchanged, SHALL name the test and the assertion and the reason in the task text, and SHALL stop for the user's answer. Changed in 5.4: the market select became a toggle and chips.
2. IF a change to an existing `/skeleton` file is needed, THEN THE task that makes the change SHALL list the file and the reason.
3. WHEN a task is complete, THE full test suite SHALL pass and THE typecheck SHALL report no error, and the task text SHALL say so.

### Requirement 3: Extend in place, add new files only for new pieces

**User Story:** As a maintainer, I want the new look built on what already exists, so that the repository holds one copy of each piece.

#### Acceptance Criteria

1. THE Redesign SHALL extend or replace each Existing_Piece in place, in the file where the piece lives today.
2. THE Redesign SHALL add no second copy of any Existing_Piece, including a second pumpkin drawing, a second set of bats, a second candle row, a second language toggle, a second button component, a second app root, or a second Tombstone.
3. THE Redesign SHALL add new files only for the Shell (Header and layout), the Scene_Strip, the Sound_Module, and any other shared piece that no Existing_Piece can grow into.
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
8. THE Redesign SHALL draw all artwork as original flat-colour SVG data images on empty elements, with no `<svg>` element in new shared React files, no gradient, no third-party image, font file, logo or trademarked character, as the shared-theme rules require.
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
6. THE Redesign SHALL keep a contrast ratio of at least 3 to 1 for borders, focus rings and graphic parts that carry information, against the colour behind them.
7. THE Redesign SHALL show every state that colour marks (correct, wrong, lit, dark, open, closed, active tab, active language) with a text, a shape or an icon change as well as a colour change.
8. THE Redesign SHALL add a new contrast test file for the correct colour and the wrong colour, which computes each ratio of criterion 5 from the six-digit hexadecimal values with the WCAG 2.x formula and includes one hand-worked example in a comment.
9. THE existing contrast tests for the existing palette SHALL stay unchanged and SHALL keep covering criteria 1 to 4.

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

1. WHILE Reduced_Motion is on, THE Bats_Layer SHALL show no animation, as the existing reduced-motion rule of Theme_CSS already requires.
2. WHILE Reduced_Motion is on, THE drifting fog SHALL show no animation.
3. WHILE Reduced_Motion is on, THE flicker of the Physics_App bulbs and of the Lantern_Helper flame SHALL show no animation and SHALL show a steady settled look.
4. WHILE Reduced_Motion is on, THE Redesign SHALL show no other animation, no transition that moves an element, and no auto-playing movement.
5. THE Redesign SHALL write every new animation inside a rule that Reduced_Motion switches off, or SHALL list an off rule for it inside a `prefers-reduced-motion` block.
6. THE flicker of any element SHALL flash no more than 3 times per second and SHALL end on its own within 3 seconds.
7. WHERE the Redesign adds a `@keyframes` rule, THE rule SHALL live in a new stylesheet and not in Theme_CSS, `ui.css` or `physics.css`, because existing tests pin the number of `@keyframes` in Theme_CSS and in `physics.css` and forbid animation in `ui.css`.
8. THE test suite SHALL read the CSS text of each new stylesheet and check that every `@keyframes` name is switched off inside a `prefers-reduced-motion` block.

### Requirement 8: Shared shell

**User Story:** As an app author, I want one shell with fixed regions, so that both apps use the same frame.

#### Acceptance Criteria

1. THE Shell SHALL render, in order, the Header, the Body and the Scene_Strip as separate regions inside the existing `AppRoot` element, and the Bats_Layer SHALL stay the existing layer of Theme_CSS.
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
2. THE Header SHALL draw no moon, because the backdrop moon of Theme_CSS stays as the only moon.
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

1. THE Trade_App SHALL place the assumptions, every charge, and the warning limits behind a Details_Button each, and THE Physics_App SHALL have no Details_Button for its assumptions.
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
4. THE Scene_Strip SHALL draw its parts as original flat-colour SVG data images on empty elements, and SHALL draw each pumpkin with the existing `hh-pumpkin` class at a larger size and not with a second pumpkin drawing.
5. THE Scene_Strip SHALL keep the existing mist as its static fog base, and THE drifting fog SHALL be an added moving layer.
6. THE Scene_Strip SHALL be hidden from assistive technology, SHALL hold no text and SHALL ignore pointer events.
7. WHEN the window is resized, THE Scene_Strip SHALL stay along the bottom edge.

### Requirement 14: Scenery never covers content

**User Story:** As a learner, I want the decorations to stay behind what I read and press, so that nothing important is hidden.

#### Acceptance Criteria

1. THE Scene_Strip SHALL sit behind the Content in stacking order.
2. THE backdrop moon SHALL stay behind the Content and SHALL change no existing moon contrast figure.
3. THE Scenery SHALL ignore pointer events so that every control stays pressable.
4. WHEN the page is taller than the window, THE Redesign SHALL reserve space or layer the Scene_Strip so that the last Content is not covered by the scenery at any scroll position.
5. THE Redesign SHALL keep every text drawn over a scenery part at the contrast of Requirement 5, using the same blend method that the existing contrast tests of Theme_CSS use.
6. THE test suite SHALL check in the CSS text that each scenery class sets `pointer-events: none` and a lower stacking order than the Body.
7. THE hand check SHALL confirm, at 360px, 768px and a laptop width, in English and in Bengali, that no scenery covers any text or control.

### Requirement 15: Bats

**User Story:** As a learner, I want bats to fly across the screen, so that the scene feels alive.

#### Acceptance Criteria

1. THE Bats_Layer SHALL keep the three bats and the 60-second drift of Theme_CSS, and SHALL draw them above the Content, as Requirement 40 lists.
2. THE Bats_Layer SHALL ignore pointer events.
3. THE Bats_Layer SHALL be hidden from assistive technology and SHALL hold no text.
4. WHILE Reduced_Motion is on, THE Bats_Layer SHALL follow Requirement 7 criterion 1.
5. THE bats SHALL keep a fill opacity of at most 0.4, so that the text under them stays at the contrast of Requirement 5 and the existing bat contrast figures still hold.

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
9. IF the larger Stage would need a change to the existing circuit `max-width` of 26rem, THEN THE Implementer SHALL follow Requirement 2 criterion 1.

### Requirement 18: Physics card

**User Story:** As a physics learner, I want the question, my tries and my answer controls in one card, so that I can work through a step.

#### Acceptance Criteria

1. THE Physics_App Card SHALL show the problem position and step position in the form "Problem X of Y · Step A of B", with X derived in app code from the position of `state.problemId` in `lesson.problems`, and Y taken from the length of `lesson.problems`.
2. THE Physics_App Card SHALL show the try budget as the existing candles and as the existing text, with each candle larger than the earlier candle, and the text stating the number of tries left.
3. THE Physics_App Card SHALL show the question, an "Your answer" box, a "Unit" dropdown and a "Check answer" button, all from the existing `PractisePanel`.
4. THE Physics_App Card SHALL build the unit dropdown only from the unit strings in the problem config, as the existing panel does.
5. WHEN a wrong answer is submitted, THE Physics_App Card SHALL show a box that names the misconception and gives the reason, using the existing misconception messages.
6. WHEN a hint is shown, THE Physics_App Card SHALL show a hint box headed with the helper name and the text "Hint N of 3", with N taken from the engine hint level, and SHALL keep the existing stack that shows each earlier hint above the current one.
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

1. THE Physics_App SHALL show the assumption texts of the current problem without a Details_Button.
2. THE Physics_App SHALL keep the ideal-battery statement on screen as the product rules require, and SHALL keep the existing rule that the assumption texts are never hidden by `display: none`, `visibility: hidden`, `opacity: 0` or generated content.
3. WHEN the "Assumptions" block is open, THE Physics_App SHALL show each assumption text with the contrast of Requirement 5.
4. THE Physics_App SHALL show the assumption texts on the Predict, Observe and Practise steps, always visible.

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

1. THE Check_Tab Stage SHALL show the instrument chips of Requirement 22 criterion 6 where the India market is chosen, and SHALL show "Delivery (CNC)" and "Zerodha" as plain footer text and not as chips.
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
5. THE Check_Tab Card SHALL show a "Show every charge" button, closed on load, that opens the existing charges tables from the existing cost result.
6. THE Check_Tab Card SHALL show each charge exactly as the existing cost result gives it, with no change to the fee maths.

### Requirement 27: Check tab footer

**User Story:** As a trade checker user, I want the source of the rates and a reminder that this is not advice, so that I read the numbers correctly.

#### Acceptance Criteria

1. THE Check_Tab SHALL show a footer line that names the charge sources of the selected profile and the date the rates were checked, with the date taken from the rate data.
2. THE Check_Tab SHALL show the text "Not investment advice" in the footer.
3. THE Trade_App SHALL keep the existing statements of scope, the 1R definition and the assumptions on screen, either in the footer or behind a Details_Button.

### Requirement 28: Simulate tab inputs

**User Story:** As a trade checker user, I want to set the simulator inputs, so that I can see how long a losing streak can get.

#### Acceptance Criteria

1. THE Simulate_Tab SHALL show a note that the win and loss sizes come from the Check_Tab, costs included.
2. THE Simulate_Tab SHALL show the existing inputs Trades per run and Check length, the win rate of the Edge check, and the existing "Run again" button, and SHALL show the number of runs, 2000, as plain text with no input.
3. THE Simulate_Tab SHALL show the Win size and the Loss size in money, as the engine uses them, and SHALL show no R conversion, because R figures stay on the Check_Tab behind the rule of Requirement 33.
4. WHEN the learner activates "Run again", THE Simulate_Tab SHALL draw a new set of runs with a new seed.
5. THE Simulate_Tab SHALL keep the existing input validation, the seed rule and the compute-once rule of the simulator unchanged.
6. WHILE a learning problem is running, THE Simulate_Tab SHALL keep its controls disabled, as the existing panel does.

### Requirement 29: Simulate tab verdict and tiles

**User Story:** As a trade checker user, I want a plain verdict and four tiles, so that I can judge whether I could stand a losing streak.

#### Acceptance Criteria

1. THE Simulate_Tab Card SHALL show a verdict line with the expected losing streak and the number of trades in each run.
2. THE Simulate_Tab Card SHALL show one Tombstone for each loss in the expected streak, built on the existing Tombstone, and SHALL draw at most 20 Tombstones. WHEN the expected streak is above 20, THE Card SHALL show how many more as text, and the verdict SHALL always state the full number. A streak of 0 SHALL show no Tombstone. WHILE the streak number is hidden in learning mode, THE Card SHALL draw no Tombstone and no "more" text. The Tombstones SHALL be hidden from screen readers, because the verdict states the number.
3. THE Simulate_Tab Card SHALL show the line "At least 1 run in 20 had a losing streak of N or more.", with N taken from the engine's 95th-percentile streak. The wording is exact because `high` is the smallest streak that at least 95% of runs do not exceed (nearest rank), so at least 5% of runs reach it.
4. THE Simulate_Tab Card SHALL show four tiles: Typical streak (the engine's median), Bad-luck streak (the engine's 95th percentile), Loss over a bad-luck streak (the existing `streakLoss`) and the same loss as a percent of the account (the existing `streakLossPercent`), each with its explanatory line.
5. THE Simulate_Tab Card SHALL take every verdict figure and tile figure from the engine and SHALL hard-code no figure.
6. THE Simulate_Tab Card SHALL use the engine's median and 95th percentile only, and SHALL NOT show a "half the runs hit 8 or more" line.
7. THE Simulate_Tab SHALL need no engine change, and SHALL show no deepest-drop tile.

### Requirement 30: Simulate tab chart

**User Story:** As a trade checker user, I want a histogram, so that I can see the spread of results.

#### Acceptance Criteria

1. THE Simulate_Tab Card SHALL show a histogram titled "Longest losing streak per run".
2. THE Simulate_Tab Card SHALL build the histogram from the existing Streak_List and SHALL show no account-over-time chart.
3. THE histogram SHALL be original inline SVG with `role="img"`, an accessible name and a text summary of the same data.
4. THE histogram SHALL show each value by position and label and not by colour alone.
5. THE histogram SHALL take its data from the Streak_List and SHALL hard-code no data point.
6. WHILE Reduced_Motion is on, THE histogram SHALL draw with no animation.

### Requirement 31: Simulate tab footer

**User Story:** As a trade checker user, I want the assumption stated, so that I do not read the result as a forecast.

#### Acceptance Criteria

1. THE Simulate_Tab SHALL show the statement that every trade is assumed independent and the win rate never changes, and that real losses can cluster so real streaks can be longer.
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
2. WHEN the learner submits a wrong answer, THE Sound_Module SHALL play a soft candle-snuff or low "whoo" sound that lasts under 0.6 seconds.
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
5. THE Redesign SHALL override the rule of the shared-theme spec (Requirement 3 criterion 2) that places every background decoration behind the content, for the bats only, because the reference design shows bats flying above the content. THE bats SHALL keep `pointer-events: none` and the opacity limit of 0.4.
6. THE Redesign SHALL override the content-column width of the shared-theme spec (Requirement 2 criterion 3, at most 48rem) for the Shell Body, because the two-column layout needs more width.
7. THE Redesign SHALL keep every other rule of the shared-ui, shared-theme, physics-app, trade-checker-app and trade-simulator specs, including: the palette values and their tests; the backdrop moon and its contrast figures; the flat-colour, no-gradient and no-text rules for images; the rule that decorations carry the `hh-` prefix, hold no text and are hidden from assistive technology; the focus rule; the no-animation rule for `ui.css`; the single `@keyframes` of Theme_CSS and of `physics.css`; the rule that circuit labels stay between 16px and 24px; the rule that assumption texts are never hidden; the lights-out mapping; the hint ladder and budget rules; the no-storage and no-network rules; the "no new shared catalogue keys" rule; the ban on `order` and `-reverse` in Trade_UI stylesheets; and the no-advice wording rules.
8. THE Redesign SHALL be a separate spec and SHALL NOT amend the shared-ui or shared-theme specs.

### Requirement 41: Existing tests at risk

**User Story:** As a maintainer, I want the allowed test edits named in advance, so that the stop rule is applied to everything else.

#### Acceptance Criteria

1. THE Implementer SHALL edit exactly one Existing_Test file, `tests/ui-entry.test.ts`, with exactly two edits, both made in task 1.3 and in no other task: (a) add the new Shell components to the runtime export list of `skeleton/react`, and (b) change the exports assertion from three mappings to four, the three existing plus `./tones`. THE Implementer SHALL verify, against the code, that no other test pins the exports of `skeleton/package.json`, and IF another test pins them, THEN THE Implementer SHALL follow Requirement 2 criterion 1.
2. THE Redesign SHALL change no other Existing_Test, including the palette, contrast, moon, ghost, candle, key-count, Physics theme, label fit, Trade_UI stylesheet, Trade shell storage and Physics source scan tests, because the decisions of this spec keep each of them passing. Changed in 5.4: the market select became a toggle and chips.
3. THE task list SHALL name, before the work that could affect them, the tests that read Theme_CSS (the static test and the contrast test), the ghost tests, the candle tests, the shared key test, the Physics theme CSS test, the Trade_UI stylesheet test, the Trade shell test and the Physics source scan, so that each task states that these tests stay green.
4. IF any task would change an Existing_Test other than the one named in criterion 1, THEN THE Implementer SHALL follow Requirement 2 criterion 1.
