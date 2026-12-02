# Design Document

## Overview

The Physics_App is a small static React app in `apps/physics`. It imports the Skeleton_Package by name and adds only physics content, pure physics functions, an SVG circuit, two explore steps, a theme, and the wiring that joins them. It adds no engine logic, no network code, and no feature that `product.md` does not list.

What the App adds, by folder:

| Folder | Holds |
| --- | --- |
| `apps/physics/problems/` | The two Lesson_Configs, the Explore_Data, the Circuit_Table, the Decimals_Table, the demo misconception reference, the content bundle `PHYSICS_CONTENT`. Content values arrive from the developer later. This design fixes shapes only. |
| `apps/physics/i18n/` | `en.json` and `bn.json`, every key prefixed `physics.`. |
| `apps/physics/src/physics/` | Pure functions: Ohm's law, series and parallel resistance, power, energy, cost. |
| `apps/physics/src/circuit/` | The `Circuit` component family, the Lights_Out_Map, the accessible-name builder. No engine access. |
| `apps/physics/src/explore/` | Explore_Data types and checks, the explore formulas, the Outcome_Function, the predict and observe slot components, the Result_Line. |
| `apps/physics/src/practise/` | The practise circuit model (pure) and its component. |
| `apps/physics/src/` | `app.tsx` (the one stateful component), `main.tsx`, `browser.ts` (the only file that touches `window` and `document`), `start-hash.ts`, `catalogues.ts`, `keys.ts`, `physics.css`. |

The App renders all four phase screens and the `PractisePanel` at once, as the shared-ui design requires. When Lesson_1 completes, the App creates a second engine and passes it to the same mounted components. It never remounts them with a changed `key`.

### Decisions

Every point the requirements leave open is decided here, with a reason. A guess is marked "guess".

| # | Decision | Reason |
| --- | --- | --- |
| a | One component, `PhysicsApp`, holds three pieces of React state: the `Session` (slot id, Lesson_Config, engine), the Prediction (option id or `null`), and the pressed flag. The engine holds everything else. | A11 of the requirements. One owner makes the Lesson switch one batched update. |
| b | `PhysicsApp` takes required props `content`, `readStartHash`, and `applyTitle`. `main.tsx` passes the real content and the two functions from `browser.ts`. Tests pass fixtures and spies. | No browser global in `app.tsx`. Component tests run on fixture content and need no developer content (R1.7). |
| c | The Session and the first engine are made in lazy `useState` initialisers. The hash is read inside the first initialiser. Creating an engine registers nothing global, so a second call under StrictMode is harmless. | StrictMode runs initialisers twice in development. |
| d | The document title is set by a `useLayoutEffect` that depends on the translated title string. It only assigns `document.title` through `applyTitle`, so running twice gives the same result. | Layout effects run in the same commit as the Language change (R9.8). The assignment is idempotent. |
| e | Explore_Data holds plain JSON only: numbers, strings, booleans, `null`, arrays, plain objects. No function. The formulas live in `explore/compute.ts` and are chosen by the slot id `l1` or `l2`. Each prediction option carries a plain `expect` value that the Outcome_Function reads. | Design rule 1. Finding on the engine's JSON rule is in the Differences table. |
| f | A check function `validateExploreData(data, slot)` returns a list of error paths. The App calls it through `readExploreData`, which throws when the list is not empty. It also checks that the value is plain JSON. | The engine does not look at `data`, so the App must. |
| g | The explore result is a table of rows. Each row is one entry of `data.outputs`: label key, before value, after value, unit. The Result_Line reads one of them, named by `data.summaryOutputId`. | One generic renderer serves both Lessons. Every displayed number has an id for the Decimals_Table. |
| h | The Outcome_Function compares before and after of the summary output. For `ratio` options it matches when after ÷ before equals `value` within a relative 1e-12. For `compare` options it matches `same`, `less`, or `greater` with the same tolerance. Lesson_2 uses the power of the first bulb (R15.2 allows power or current). | R15.2. Power is the quantity that sets brightness. |
| i | The voltage factor of the Lesson_1 action is the constant `2` in `explore/compute.ts`, named `VOLTAGE_FACTOR`. | The action is defined as "double the voltage". It is not a content value. |
| j | The Circuit takes a finished `CircuitModel` and a `t` function. A pure builder makes the model for the practise circuit (`practise/practise-circuit-model.ts`) and for the explore circuits (`explore/circuits.ts`). | R6.2. The builders can be tested without a DOM, so Properties 7 and 14 stay fast. |
| k | Replay mechanism (A18): the bulb element has the React `key` `<bulb id>:<replayToken>`. For the practise circuit the token is `String(budgetRemaining)`. A new key remounts the bulb element, and a new element starts its CSS animation from the beginning. | Shown in detail under "Replay". |
| l | The Settled_Look is the base style of the flicker bulb. The animation only moves the opacity of a `glow` layer, and the layer's base opacity is 0, so no `animation-fill-mode` is needed. The reduced-motion block sets `animation: none` and the bulb shows the same settled drawing. | Resolves the guess in A6 with no dependency on fill mode. |
| m | Flicker numbers (guess): one cycle 0.4 s, 6 cycles, delay 0 s. Total 2.4 s. That is 2.5 flashes per second. | Inside the limits of R7.8 (at least 0.34 s, finite count, total at most 3 s). The developer may change them within those limits. |
| n | The circuit accessible name is joined from keys and labels with single spaces, in the order of R6.3. A circuit with one bulb uses the key `physics.circuit.bulb`. A circuit with two or three bulbs uses `physics.circuit.bulb-first`, `physics.circuit.bulb-second`, `physics.circuit.bulb-third` in place of `physics.circuit.bulb`, by position in the `bulbs` list. | The catalogue has no interpolation. An ordinal is a translated word chosen by a key, not a displayed number, so it needs no formula (R3.9). Equal labels no longer read alike. |
| o | The finite-number check in `src/physics/` is `typeof x === "number" && Math.abs(x) < Infinity`. | The banned-call scan flags `Number.isFinite` (Differences, item 3). |
| p | `browser.ts` exports three functions: `readStartHash`, `applyDocumentTitle`, `getRootElement`. | `main.tsx` needs the root element, and R12.4 allows `document` in one file only (Differences, item 4). |
| q | Only `main.tsx` imports CSS. `app.tsx` and every component import none. | Tests render `PhysicsApp` in jsdom with no CSS handling. |
| r | `vite.config.ts` sets `base: "./"` (guess). | Relative asset paths work under any static-host sub-path. The hash link needs no server rewrite. |
| s | The Observe_Region is rendered inside the observe slot at all times. It is a `div` with `aria-live="polite"` and `aria-atomic="true"`. The explore circuit sits before it, outside it. | R5.7, R7.15. |
| t | The practise circuit and the `PractisePanel` sit in one wrapper `div` with the class `hh-physics-practise`. The wrapper is not a `section`. | R4.5 counts `<section>` elements to prove that one screen shows at a time. |
| u | Every App-only class is prefixed `hh-physics-`. The bulb and circuit classes use `hh-bulb` and `hh-circuit`, as R6.6 names them. | Matches the shared `hh-` convention. No clash with `ui.css`. |
| v | Message keys are written out as string literals in `keys.ts`, `problems/keys.ts`, and the content files. No key is built from parts. | The scan of R9.11 collects `physics.*` literals. |
| w | Walk sizes are small and stated per property. Properties 7 and 14 render at most the practise circuit and never the whole App. | Design rule 2. Estimate under "Testing Strategy". |
| x | Tests that need developer content are tagged `[content]`. Tests on fixtures are `[fixture]`. Tests on source text are `[static]`. A `[content]` file is added with the content that completes the set. | R1.7. |
| y | New fixtures and helpers declare every parameter as required, with no default value and no `?`. They pass every field of an options object to the older fixtures. | Design rule 8. A scan in `package-wiring.test.ts` checks the new files. |
| z | The demo reference lists the id of the Problem, Step, and check, and the ids of the Given_Values that are resistances. | R13.3 needs the series-sum of those resistances. |
| aa | The circuit shows no battery voltage label. The battery carries only the ideal-battery label (R6.9). The voltage of a Problem appears in the Given_Values list of the PractisePanel, and the explore voltage appears in the result table. | Settled by the developer. One label less to keep in step with the Given_Values. |
| ab | Component signatures use `ReactNode` imported with `import type { ReactNode } from "react"`, or an inferred return type. The global `JSX.Element` is never written. `React.JSX.Element` is used only where a precise element type is needed (none is needed now). Optional returns are `ReactNode`. | Checked: `@types/react` 19.3.0 declares `namespace JSX` only inside `declare namespace React` (line 4226 of `index.d.ts`) and has no `declare global`. `skeleton/src/ui/app-root.tsx` imports `ReactNode` the same way. |
| ac | Hand checks (not automated): `npm run build` in `apps/physics`, an open of the built `index.html` through `npm run preview`, and `npm ls vite`. `main.tsx` and `index.html` get text checks only (PW), with no jsdom test of `main.tsx`. | Settled by the developer. A jsdom test of `main.tsx` would need a root element and a CSS import handler. |
| ad | Explore circuits keep an ammeter where the requirements ask for one. Lesson_1 explore: `ammeterOutputId` is `l1-out-current`, so the reading shows (R5.11). Lesson_2 explore: `ammeterOutputId` is `null`, because R5.12 and R5.15 ask for no ammeter there and the total current is a row of the result table. The practise circuit has no ammeter: `buildPractiseCircuitModel` always sets `ammeterText` to `null`, the Circuit_Table has no ammeter field, and no Problem content mentions one. | R5.11 names the Ammeter_Reading for Lesson_1 only. A reading in the practise circuit could show a Step answer. |
| ae | The Result_Line names the quantity. After the `line-observed` part it shows one more span: the translated label of the summary output, read from `labelKey` of the entry of `data.outputs` named by `summaryOutputId`. | R15.1 and R15.9 allow any Physics_Key text in the line. Without the name the line reads "2.4 W to 2.4 W". |
| ag | `energy-1` is a house bulb on mains, so the battery assumption does not apply to it. Its `assumptionKeys` is exactly `["physics.assumption.energy-1.1"]`. The other four Problems list both shared keys and may add their own per-Problem key of key group 2. The predict and observe steps of both Lessons keep both shared texts (R5.2). | R2.12 and A23. The ideal-battery text is still on screen in the explore steps and in four of the five Practise steps. |
| ah | The planning-word scan reads its word list from `tests/private/banned-words.txt`. The list is never written into a spec, task, test, hook or code file. The scan test holds only made-up words in its in-memory cases. | R14.10 and A21. The developer creates the file and keeps it out of git (`.gitignore` already holds `tests/private/`). |
| af | Where a Circuit_Table bulb shows a Given_Value, the label is that Given_Value's value and unit, whatever the quantity. It is a resistance for `series-1` and `parallel-1` and the 100 W power for `energy-1`. The design never assumes the label is a resistance. | The Bulb_Label is defined as the value and unit of a Given_Value (R6.13). |
| ai | The `<h1>` gets `className="hh-pumpkin"` and nothing else. Its text stays `t(KEYS.app.title)`. The unused class `hh-physics-title` stays in `physics.css` and is not applied. | R16.3. `hh-pumpkin` is defined in `skeleton/theme.css`, which `main.tsx` already imports. The icon is drawn by `::before` with an empty `content`, so no text is added. Applying `hh-physics-title` as well would change the title size and colour, which R16.3 does not ask for. |
| aj | The answer row is aligned by one rule in `physics.css`: `.hh-root .hh-form { align-items: flex-end; }`. | R16.4. `ui.css` sets `.hh-form` to `display: flex; flex-wrap: wrap; align-items: center`. Its direct children are two `.hh-field` columns (a label above a control) and the button. Centring puts the button level with the middle of a column, so it sits higher than the control row. `flex-end` puts the bottom of the button level with the bottom of the controls. The selector has two classes, so it wins over `.hh-form` whatever the load order. A grep of `tests/` for `hh-form` and `align-items` finds no match, so no existing test reads it. |
| ak | The circuit viewBox becomes 320 by 228 (was 400 by 220). The battery moves from the left wire to the bottom wire. Its two labels sit in a column below it. Bulb labels sit below a series bulb and above the top wire of a parallel circuit. | R16.14 and R16.15. A smaller viewBox width is what makes a 16 px label affordable (see "Label size"). The old battery label ran across the loop. The old parallel branch wire ran through the bulb label. Both are removed by the placement rules, not by a patch on the old numbers. |
| al | The battery marks are SVG `line` elements inside `hh-circuit__battery`: a plus mark `g.hh-circuit__battery-plus` with two lines and a minus mark `line.hh-circuit__battery-minus` with one. `Layout.battery` gets `plus`, `minus`, `voltage` and `ideal` fields. | R16.5. Shapes, not text, so no `+` or `-` character is in JSX and the App_Scan stays clean. Both are inside the existing `aria-hidden` group. |
| am | The ammeter is a circle on the wire with the letter A inside. The letter is the constant `AMMETER_SYMBOL` exported from `src/circuit/symbols.ts` (a `.ts` file, not JSX) and rendered as `{AMMETER_SYMBOL}` in `text.hh-circuit__ammeter-symbol`. The reading stays in `text.hh-circuit__ammeter-text`. No ammeter group is rendered when `ammeterText` is `null`. | R16.6. A is the ampere symbol, a unit symbol that is the same in both Languages (`content.md`), so it needs no catalogue key. Proof that the App_Scan passes unchanged is under "Ammeter". Drawing the letter as paths was rejected: more geometry, no gain. |
| an | The Bulb gets a warm glow when `lit` through a `glow` circle added to the lit branch of `bulb.tsx`, styled by the static rule `.hh-bulb--lit .hh-bulb__glow`. A `dark` bulb is dimmed by rules on `.hh-bulb--dark`. Three new `--hh-physics-*` colours (glass off, dim outline, lit glow) are added to `.hh-root` as six-digit hex. The flicker rules, the keyframes and the Lights_Out_Map are not touched. | R16.7, R16.8, R16.18. No `@keyframes`, no `animation`, no `transition` is added. Reduced motion is unchanged because the only motion is the existing flicker, which already has its reduced-motion block. |
| ao | The Circuit_Label size is 18 drawing units (`1.125rem`). `.hh-circuit` gets `box-sizing: border-box` and `max-width: 26rem` (was `30rem`), so the largest label on screen is 23.2px. The size comes from one formula (see "Label size"): `ceil(16 × viewBoxWidth ÷ smallestDrawnWidth) = ceil(16 × 320 ÷ 288) = 18`. | R16.14. One font-size declaration is shared by all five label classes, so the test reads one number. |
| ap | A pure text model in `src/circuit/text-model.ts` gives the width of a string in em (Latin 0.6, space 0.3, Bengali base letter 0.75, Bengali vowel sign 0.3, Bengali virama and marks 0). `splitLabel(text, maxEm)` splits a label at one space into at most two lines. Text anchors are set by classes (`hh-anchor--start`, `--middle`, `--end`), not by attributes. | R16.15. The model is used by the Battery part (to decide whether to split) and by the overlap test, so both use the same numbers. The model is conservative. It is not a measurement (see "Not verified"). |
| aq | The assumption note is moved by CSS only. `app.tsx` wraps `PredictScreen` and `ObserveScreen` in one `div.hh-physics-explore`. Inside it `.hh-screen` becomes a flex column, `.hh-slot` becomes `display: contents`, and `order` places the two assumption paragraphs directly below the circuit. In Practise, only the size of the assumption list is reduced. | R16.9. Compared with two alternatives under "Assumption note". The DOM order, the lesson `keys`, and every existing test stay as they are. |
| ar | Explore circuits get the Battery_Voltage_Label from a new data field `batteryOutputId` on each `ExploreCircuit` (`l1-out-voltage` for Lesson_1, `l2-out-bulb-voltage` for Lesson_2), read through `values[batteryOutputId][side]`. | R16.10. The label comes from numbers already in the Explore_Data. Under the ideal-battery assumption the voltage across the first bulb of Lesson_2 equals the battery voltage, which is why that output serves. |
| as | Practise circuits get the Battery_Voltage_Label from the data object `BATTERY_GIVEN_MAP` (Step id to Given_Value id or `null`) in `problems/battery-map.ts`. `circuit-table.ts` copies the slice of each Problem into its table entry as `batteryGivenByStep`. The builder reads `state.stepId`. | R16.11 and R16.13. Putting the slice in the table entry means `PractiseCircuit`, `PhysicsContent` and `app.tsx` need no new prop. |
| at | The voltage label is its own element, `text.hh-circuit__battery-voltage`, inside the battery group. The ideal-battery label keeps `hh-circuit__battery-label`. Neither uses `hh-bulb__label`. The accessible name is not changed. | Tests that read `.hh-bulb__label` and the `aria-label` (practise-wiring, circuit-render) keep their meaning. R16.10 and R16.12. |
| au | `layoutFor` takes a third argument, `{ idealLines, ammeter }`, both required. `Layout` gains `wireSegments` (axis-aligned segments), label spots with an anchor, and the ammeter circle. `wires` (path strings) stays and is built from the segments. | The overlap test needs the segments, not path text. When an ammeter is drawn the wire is cut around its circle, so a wire never runs behind a label. |
| av | The overlap test builds a box for every label, wire segment and symbol from `layoutFor` and the text model, and checks that none overlap. jsdom has no layout, so this is a model check. The real look is a hand check. | R16.15. Stated plainly in the test file comment and under "Hand checks". |
| aw | Implementation order: title, button, battery marks, ammeter, bulb, assumption note, explore voltage (7a), label size and overlap, practise voltage (7b) last, hand check. | R16.20. 7b is the only cuttable item. |
| ax | No catalogue key, no catalogue text, no Bengali text and no `/skeleton` file is added or changed by the Visual theme. | R16.1 and R16.2. |

### Differences

Where the code or the steering files differ from `requirements.md`, the code wins. Each difference says what the design does.

| # | requirements.md says | Code or steering | Design response |
| --- | --- | --- | --- |
| 1 | Differences item 14: `product.md` does not list the hash start. | `.kiro/steering/product.md`, section "Shared behaviour", now has the line "Deep link: opening the app with #lesson-2 starts Lesson 2 directly." | The hash start is a listed feature. No steering change is needed. Requirements item 14 is out of date. |
| 2 | A5: Explore_Data is passed as `data` in the Phase_Content. The engine returns it unchanged. | `validate.ts` reads only `keys` of each phase and never reads `data`. `engine.ts` deep-freezes each committed `State` but not the config, so `data` is returned by reference and is not frozen. The engine design says `data` "may not be JSON". No JSON rule exists in the engine. | Confirmed: nothing blocks a function in `data`, and nothing checks it. The JSON-only rule is an App rule. `readExploreData` and a test enforce it (Decision f). |
| 3 | R3.3: a non-finite argument throws `RangeError`. R5.13: the banned-call scan runs on `apps/physics/src/**`. | `scanBannedCalls` flags `isFinite` as a bare word. The pattern `(?<![\w$])isFinite(?![\w$])` also matches `Number.isFinite`, and `Number(` is flagged too. | The finite check uses `typeof x === "number" && Math.abs(x) < Infinity` (Decision o). The scan is not changed. |
| 4 | R12.4: the Browser_File exports the Hash_Reader and the title setter. | `main.tsx` must find the root element with `document.getElementById`. | `browser.ts` exports a third function, `getRootElement` (Decision p). |
| 5 | R1.5: `apps/physics/tsconfig.json` extends `skeleton/tsconfig.json` and includes only the App folders. | `skeleton/tsconfig.json` has `include: ["src", "i18n/*.json"]` and `exclude: ["src/ui"]`, both resolved against `skeleton/`. | The App config sets its own `include` (`src`, `problems`, `i18n/*.json`). The inherited `exclude` matches no App file and is left as is. UI files that the App imports through `skeleton/react` are pulled in by the import and checked with the App's `jsx` and `DOM` settings. `vite.config.ts` is not included, because its types need `@types/node`, which is not installed. |
| 6 | R4.19: a spy on the Hash_Reader is called once. | A lazy initialiser runs twice under `React.StrictMode` in development. | The one-call assertion is made in a plain render. The StrictMode test asserts the same start result and at least one call. |
| 7 | A6: the animation may need `animation-fill-mode: forwards`. | Not needed with the design of Decision l. | No fill mode is used. |
| 8 | R7.16: replay when `budgetRemaining` changes while the Answer_State is `wrong`. | `update.ts` lowers `budgetRemaining` on every wrong try, including a unit mismatch, the try that reveals by ladder, and the try that reveals by budget end. | Replay is keyed on `budgetRemaining` only. A unit mismatch replays like any wrong try. The two revealing tries also swap the bulb element, but the new bulb is `dark`, so nothing is seen (A18 notes this). |
| 9 | R14.5: helpers take required arguments. | `tests/fixtures/arithmetic.ts` and `tests/fixtures/ui.ts` have helpers with `opts = {}`. | They are not edited. New physics fixtures and helpers use required parameters only (Decision y). |
| 10 | R12.7: the Forbidden_Terms scan stays as it is. | `scanForbiddenTerms` reads files under `skeleton/src/ui/` only. | Unchanged. The physics words (`bulb`, `ohm`, and so on) are free in `apps/physics`. |
| 11 | R4.13: focus moves to the Predict heading when the Lesson_2 engine replaces the Lesson_1 engine. | `PhaseScreen` keeps `seenPhase` in a ref. The Predict screen last saw `completed`, then gets a `predict` engine, so the effect focuses its heading. | Confirmed from `phase-screen.tsx`. No App code is needed for this. |
| 12 | R1.9 and A1: React and TypeScript versions stay as they are. | Root `package.json`: `react ^19.3.1`, `react-dom ^19.3.1`, `typescript ^5.6.3`, `vitest ^5.1.0`. | `apps/physics/package.json` lists `react` and `react-dom` with the same ranges as the root, and no `typescript` or `vitest` entry. |
| 13 | The earlier draft of this design wrote `JSX.Element` as a return type. | `@types/react` 19.3.0 has `namespace JSX` only inside `declare namespace React` and no `declare global`, so the global `JSX.Element` does not exist. `skeleton/src/ui` imports `ReactNode` from `react`. The belief that the global type is missing was right. | Every signature uses `ReactNode` (Decision ab). |
| 14 | The Introduction says every load is a bulb "with its resistance beside it". R6.10 says a bulb is either a Given_Value or the Unknown_Marker. | The `energy-1` bulb label is the 100 W power Given_Value (`energy-1-g1`), not a resistance. The Glossary already defines the Bulb_Label as the value and unit of a Given_Value. | The design says "the Given_Value shown beside the bulb" (Decision af). The Introduction wording is not changed. |
| 15 | R6.3 lists "the translated bulb name" for each bulb. | With two or three bulbs the same word for each bulb reads alike. | R6.3 gets one sentence: ordinal words replace the plain bulb word when there is more than one bulb. The keys are `physics.circuit.bulb-first`, `-second`, `-third` (Decision n). |
| 16 | `content.md` says every Problem states its assumptions, including the ideal battery. The product brief says the ideal-battery assumption is stated on screen. | R2.12 and A23 now exempt `energy-1` from the two shared assumption keys in Practise, because it is a house bulb on mains. | Deliberate exception (Decision ag). The ideal-battery text stays on screen in the predict and observe steps of both Lessons and in the Practise step of the other four Problems. `content.md` is not edited. |
| 17 | The planning-word scan must not trip on the private word file. | `tests/private/banned-words.txt` exists, and `.gitignore` already ends with `tests/private/`. `walkFiles` in `tests/helpers/scan.ts` keeps only `.ts` and `.tsx` files and its callers read `skeleton/src` only. `tests/tsconfig.json` includes `.ts` and `.tsx` only and Vitest includes `tests/**/*.test.{ts,tsx}`. | No existing scan reads the file. The new scan reads `apps/physics` and `tests/physics` only and skips `banned-words.txt` and `.gitignore` if a walk reaches them (Decision ah). |
| 18 | The Bengali review field. | `skeleton/src/types.ts` types `review` as `"needs-review" \| "reviewed"`. `checkParity` in `skeleton/src/catalogue-checks.ts` reports `review-status-missing` for any other value, and `skeleton/src/i18n.ts` lists the keys that are `needs-review`. | Every Bengali entry of this App is written as `needs-review`. A value changes to `reviewed` only after the developer says so. No review value is changed by this work. |
| 19 | R6.9 draws the ideal-battery label on every circuit. | `energy-1` is a house bulb on mains, and its Practise step shows no ideal-battery text (R2.12, A23, Decision ag). | Known limitation, accepted by the developer. One `Circuit` serves all five Problems, so the `energy-1` practise circuit still draws a battery with the ideal-battery label. The drawing, `CircuitTableEntry`, `CircuitModel` and `parts.tsx` are unchanged. |
| 20 | Row 19 says `CircuitTableEntry`, `CircuitModel` and `parts.tsx` are unchanged. | R16 changes all three: `CircuitModel` gets `batteryLabel`, `CircuitTableEntry` gets `batteryGivenByStep`, `parts.tsx` gets new drawing parts. | Row 19 still holds for what is drawn: a battery with the ideal-battery label on the `energy-1` circuit. It no longer holds for the file contents. Row 19 is not edited. `energy-1` shows no Battery_Voltage_Label (R16.11). |
| 21 | R16.9 moves the note directly below the circuit in the Predict and Observe steps only, and in the Practise step changes only its size. | In the Predict and Observe steps the CSS `order` design places it directly below the circuit. In Practise the circuit is a sibling above `PractisePanel`, and the panel prints the assumptions after its heading, budget and candle row. Moving them to sit under the circuit would put them above the panel heading, inside the panel border, by CSS alone, which CSS cannot do. | The design now matches R16.9, and no conflict remains. In Practise the note stays where the panel prints it, and only its size is reduced, by CSS scoped to the practise container. It is the first list in the panel, below the circuit in document order, but not directly below it, and R16.9 does not ask for that. |
| 22 | R16.9 and the "Visual theme" design show the note below the circuit on screen. | With `order`, the screen reader order (DOM order) differs from the visual order: the note is read before the circuit. The note is not focusable, so the Tab order is unchanged. | Accepted. The note is the first text a screen reader reaches in either order. |
| 23 | R14.4 lists Properties 1 to 14. | The Visual theme adds Properties 15 to 18 (label size, no overlap, split round trip, battery label map). | The four are added by this design only. The `package-wiring.test.ts` tag loop runs `n = 1..14`, so it still passes. It is extended to 18 in the same task that adds the tests. |
| 24 | R16.14 and R16.15 describe the labels as `font-size: 0.75rem` and start-anchored. | Verified in `physics.css` and `layout.ts`: the three label classes use `0.75rem`, no class sets `text-anchor`, so every bulb label is start-anchored at the bulb centre and runs to its right. The parallel branch wire (`M x TOP V BOTTOM`) runs through the bulb label. `.hh-circuit` has no `box-sizing`, so its 2px border adds 4px outside `width: 100%` and overflows a 292px slot by 4px. | The design fixes all three: anchors by class, branch wires and labels placed apart, `box-sizing: border-box`. |
| 25 | R16.11 says `ohm-1` and `power-1` switch to a new battery in a later Step and asks the design to confirm which Step. | Confirmed from `problems.ts` and `en.json`. `ohm-1-s2` says "The first battery is replaced by the new battery" and its solution uses 12 V. `power-1-s3` says "The same bulb is now connected to the new battery" and its solution uses 6 V. `ohm-1` has two Steps, not three. | The confirmed map is in "Voltage labels". |
| 26 | R16.12 says the practise-wiring test (labels equal given-bulb labels) must change. | That test reads `.hh-bulb__label` and the `aria-label` only. The battery label is a separate class and is not in the name, so the test does not break. | The test is extended with the battery assertion (R16.12 is met) but nothing in it fails first. The `circuit-render` pending test does break (see "Tests that change"). |
| 27 | R16.1 allows only `apps/physics` and `tests/physics` to change. | The new typed fields force type-only edits in `tests/fixtures/physics.ts` (outside `tests/physics`). | Allowed: `tests/` is the test tree. Each edit is listed under "Tests that change". |

## Architecture

Data flow at run time:

```mermaid
flowchart LR
  Main["main.tsx"] -->|"content, readStartHash, applyTitle"| App["PhysicsApp (app.tsx)"]
  Browser["browser.ts (window, document)"] --> Main
  Content["problems/content.ts: PHYSICS_CONTENT"] --> Main
  App -->|"createEngineOrThrow(lesson, catalogues, language)"| Engine["LessonEngine (skeleton)"]
  App -->|"engine, catalogues, nextDisabled, slot function"| Screens["Shared_UI screens and PractisePanel"]
  Screens -->|"Slot context: data (Explore_Data, same reference)"| Slots["predict-slot, observe-slot"]
  Slots --> Explore["explore: compute, outcome, circuits"]
  Explore --> Physics["physics functions"]
  Slots --> Circuit["circuit: Circuit, Bulb, name builder"]
  App --> PC["PractiseCircuit"]
  PC -->|"useLessonEngine: answerState, budgetRemaining, problemId"| Engine
  PC -->|"Circuit_Table, Given_Values"| Model["practise circuit model (pure)"]
  Model --> Circuit
```

Component tree, with all screens mounted at once:

```mermaid
flowchart TD
  A[PhysicsApp] --> R["AppRoot (engine)"]
  R --> H1["h1: physics.app.title"]
  R --> LT[LanguageToggle]
  R --> P1["PredictScreen: nextDisabled = no Prediction"]
  P1 --> PS["PredictSlot: Circuit + PredictionGroup"]
  R --> P2["ObserveScreen: nextDisabled = not pressed"]
  P2 --> OS["ObserveSlot: Circuit, Explore_Action Button, Observe_Region"]
  OS --> RR["Observe_Region: ResultTable + Result_Line"]
  R --> P3[ExplainScreen]
  R --> W["div.hh-physics-practise"]
  W --> PCI["PractiseCircuit (sibling)"]
  W --> PP[PractisePanel]
  R --> P4["CompletedScreen: slot holds the Lesson_2 Button in Lesson_1 only"]
```

Lesson switch (Changed in group 22: the handler is now `startLesson(next)`, called by the Completed screen button with `"l2"` and by the header `LessonSwitch` with either lesson; it also calls `setAssumptionsOpen(false)`): `goToLesson2` calls `createSession(content, "l2", engine.getState().language)`, then `setSession`, `setPrediction(null)`, `setPressed(false)` in one event handler. React batches the three updates into one render. The next render passes the new engine to every mounted component. `AppRoot`, the screens, and the panel keep their DOM nodes.

Source zones inside `apps/physics/src/`:

| Zone | Files | May use `window`, `document`, `location` | May import `skeleton` |
| --- | --- | --- | --- |
| Browser_File | `browser.ts` | yes | no |
| Pure logic | `physics/`, `start-hash.ts`, `explore/compute.ts`, `explore/outcome.ts`, `explore/plain-json.ts` | no | no |
| Circuit | `circuit/` | no | type imports only |
| Other App code | everything else | no | yes, by package name only |

No file imports a path that leaves `apps/physics`.

## Components and Interfaces

### File layout (A2)

```
apps/physics/
  package.json  vite.config.ts  tsconfig.json  index.html
  i18n/    en.json  bn.json
  problems/
    keys.ts            ASSUMPTION_KEYS (idealBattery, constantResistance, energy1)
    lesson-1.ts        LESSON_1: LessonConfig
    lesson-2.ts        LESSON_2: LessonConfig
    problems.ts        the five ProblemConfig constants
    explore-data.ts    EXPLORE_L1, EXPLORE_L2 (plain JSON)
    circuit-table.ts   CIRCUIT_TABLE
    decimals-table.ts  DECIMALS_TABLE
    demo-reference.ts  DEMO_MISCONCEPTION
    content.ts         PHYSICS_CONTENT
  src/
    main.tsx  app.tsx  browser.ts  start-hash.ts  catalogues.ts  keys.ts
    content-types.ts  decimals.ts  physics.css
    physics/   guards.ts  ohm.ts  resistance.ts  power.ts  energy.ts  index.ts
    circuit/   types.ts  layout.ts  lights-out.ts  circuit-name.ts
               bulb.tsx  parts.tsx  circuit.tsx
    explore/   types.ts  plain-json.ts  read-data.ts  compute.ts  outcome.ts
               circuits.ts  prediction-group.tsx  predict-slot.tsx
               observe-slot.tsx  result-table.tsx  result-line.tsx
    practise/  practise-circuit-model.ts  practise-circuit.tsx
```

Added tests and helpers:

```
tests/physics/   (20 test files, listed under "Testing Strategy")
tests/fixtures/physics.ts
tests/helpers/physics-app.tsx   tests/helpers/css.ts   tests/helpers/app-scan.ts
```

Root changes: the `typecheck` script gains `&& tsc --noEmit -p apps/physics`. `vitest.config.ts` and every `/skeleton` file stay as they are.

### Package files

| File | Content |
| --- | --- |
| `package.json` | `name: "physics"`, `private: true`, `type: "module"`, scripts `dev`, `build`, `preview` (plain `vite` commands). `dependencies`: `skeleton` (`*`), `react`, `react-dom` (same ranges as the root). `devDependencies`: `vite` with a caret range on the installed major. No other entry. |
| `vite.config.ts` | `defineConfig({ base: "./" })`. No plugin, no `server.proxy`, no SSR option. |
| `tsconfig.json` | `extends: "../../skeleton/tsconfig.json"`, `compilerOptions: { jsx: "react-jsx", lib: ["ES2022", "DOM"] }`, `include: ["src", "problems", "i18n/*.json"]`. `strict` comes from the base. |
| `index.html` | One root element `<div id="root">`, one `<script type="module" src="/src/main.tsx">`, `<title>Haunted Hints</title>`, `<html lang="en">`. No external `src` or `href`. |

The default JSX transform of Vite is used with `jsx: "react-jsx"` (A1). This is checked by one `npm run build` in `apps/physics` (Decision ac). If the build or a Vitest run shows `React is not defined`, the fallback is `esbuild: { jsx: "automatic" }` in `vite.config.ts`.

### `src/start-hash.ts`

```ts
export type LessonId = "l1" | "l2";
export function startLessonId(hash: string): LessonId;   // "l2" only for the exact string "#lesson-2"
```

Pure. It imports nothing and reads no global.

### `src/browser.ts` (Browser_File)

```ts
export function readStartHash(): string;          // window.location.hash
export function applyDocumentTitle(title: string): void;   // document.title = title
export function getRootElement(): HTMLElement;    // document.getElementById("root"); throws Error if absent
```

It is the only file in `apps/physics/src/` that names `window`, `location`, or `document`.

### `src/content-types.ts`

```ts
export interface PhysicsContent {
  lessons: Readonly<Record<LessonId, LessonConfig>>;  // keys are slots; real ids equal the slots
  catalogues: Catalogues;                              // merged: shared + physics
  circuitTable: CircuitTable;
  decimalsFor: DecimalsFor;                            // from skeleton/react
}
export interface Session { slot: LessonId; lesson: LessonConfig; engine: LessonEngine }
```

### `src/catalogues.ts`

```ts
export const PHYSICS_CATALOGUES: Catalogues;   // static import of i18n/en.json and bn.json, cast as in skeleton/src/i18n.ts
export function mergeOrThrow(parts: Catalogues[]): Catalogues;
//   throws Error naming each key-collision key and Language
export function createEngineOrThrow(lesson: LessonConfig, catalogues: Catalogues, language: Language): LessonEngine;
//   throws Error with the result code, and for config-invalid the list of error paths
```

### `src/decimals.ts`

```ts
export type DecimalsTable = Readonly<Record<string, number>>;
export function makeDecimalsFor(table: DecimalsTable): DecimalsFor;   // throws Error naming an unknown id
```

`problems/content.ts` builds `decimalsFor = makeDecimalsFor(DECIMALS_TABLE)`.

### `src/keys.ts`

One `as const` object `KEYS` with the literal keys that components use (groups 1, 5, 6, 10 of the key list). Components import `KEYS` and call `t(KEYS.circuit.bulb)`. `problems/keys.ts` holds `ASSUMPTION_KEYS` (the two shared assumption keys and the `energy-1` key), used by the Lesson and Problem configs.

### `src/physics/`

All functions are pure and return unrounded doubles. They import nothing from `skeleton` or React.

| Function | Formula | Throws `RangeError` (names the function and the argument) when |
| --- | --- | --- |
| `ohmCurrent(voltage, resistance)` | V ÷ R | an argument is not finite, or `resistance <= 0` |
| `ohmVoltage(current, resistance)` | I × R | an argument is not finite, or `resistance <= 0` |
| `ohmResistance(voltage, current)` | V ÷ I | an argument is not finite, or `current === 0` |
| `seriesResistance(resistances)` | sum | the list is empty, or an item is not finite or is `<= 0` |
| `parallelResistance(resistances)` | 1 ÷ (sum of 1 ÷ Rᵢ) | the list is empty, or an item is not finite or is `<= 0` |
| `powerFromVoltageCurrent(voltage, current)` | V × I | an argument is not finite |
| `powerFromCurrentResistance(current, resistance)` | I² × R | an argument is not finite, or `resistance <= 0` |
| `powerFromVoltageResistance(voltage, resistance)` | V² ÷ R | an argument is not finite, or `resistance <= 0` |
| `energyKwh(powerWatts, hours)` | P × t ÷ 1000 | an argument is not finite |
| `costOfEnergy(kwh, tariffPerKwh)` | kWh × tariff | an argument is not finite |

`guards.ts` holds `isFiniteNumber(x)` (Decision o) and two helpers that throw the `RangeError`. The files contain no `toFixed`, `Math.round`, `Math.floor`, `Math.ceil`, and no formatting.

### `src/circuit/`

```ts
// types.ts
export type BulbState = "dark" | "flicker" | "lit";
export type Brightness = "normal" | "bright";
export type Arrangement = "single" | "series" | "parallel";
export type BulbLabel = { kind: "text"; text: string } | { kind: "unknown" };
export interface BulbModel { id: string; state: BulbState; brightness: Brightness; label: BulbLabel }
export interface CircuitModel {
  arrangement: Arrangement;
  bulbs: BulbModel[];            // 1 to 3
  ammeterText: string | null;
  replayToken: string;           // part of each bulb's React key
}
// lights-out.ts
export function lightsOut(answerState: AnswerState): BulbState;   // total, no default branch
// circuit-name.ts
export function circuitAccessibleName(model: CircuitModel, t: (key: string) => string): string;
// circuit.tsx (every .tsx file here starts with: import type { ReactNode } from "react";)
export function Circuit(props: { model: CircuitModel; t: (key: string) => string }): ReactNode;
// bulb.tsx (internal)
export function Bulb(props: { model: BulbModel; replayToken: string; geometry: BulbGeometry; t: ... }): ReactNode;
// layout.ts: pure geometry
export function layoutFor(arrangement: Arrangement, bulbCount: number): Layout;
```

`Circuit` imports types from `skeleton` only. It reads no engine, computes no state, and formats no number. Every drawn text is a key, a Bulb_Label, or an ammeter text that the caller built.

#### Bulb drawing

Each bulb is one `<g>` with the class `hh-bulb hh-bulb--<state>` and, for a `lit` bulb at `bright`, the extra class `hh-bulb--bright`. The element has `aria-hidden="true"`. All coordinates are absolute (from `layout.ts`), so no `transform` attribute is needed. The parts, by look:

| Look | Child elements, in order (class names) |
| --- | --- |
| `dark` | `hh-bulb__glass`, `hh-bulb__filament`, `hh-bulb__base`, `hh-bulb__label` |
| `flicker` (Settled_Look) | `hh-bulb__glass`, `hh-bulb__glow`, `hh-bulb__filament-half`, `hh-bulb__filament-half`, `hh-bulb__base`, `hh-bulb__label` |
| `lit`, `normal` | `hh-bulb__glass`, `hh-bulb__filament`, `hh-bulb__ray` ×4, `hh-bulb__base`, `hh-bulb__label` |
| `lit`, `bright` | `hh-bulb__glass`, `hh-bulb__filament`, `hh-bulb__ray` ×4, `hh-bulb__ray hh-bulb__ray--outer` ×4, `hh-bulb__base`, `hh-bulb__label` |

The four child lists differ pairwise, so state is never carried by colour alone (R6.7). The `flicker` look has a broken filament (two halves with a gap) and, from CSS, a dashed glass outline. That is the Settled_Look. It is drawn from the first frame and stays after the animation ends.

#### Accessible name (R6.3)

`circuitAccessibleName` builds an array of strings and joins it with one space:

```
parts = [ t(circuit.name.<arrangement>) ]
for each bulb in order, at position i (0 for the first):
  if bulbs.length === 1: parts.push(t(circuit.bulb))
  else: parts.push(t(ordinal[i]))     // circuit.bulb-first, circuit.bulb-second, circuit.bulb-third
  parts.push(label.kind === "text" ? label.text : t(circuit.unknown-value))
  parts.push(t(circuit.state.<state>))
  if state === "lit": parts.push(t(circuit.brightness.<brightness>))
if ammeterText !== null:
  parts.push(t(circuit.ammeter)); parts.push(ammeterText)
return parts.join(" ")
```

The visible `?` of an unknown bulb is `t(circuit.unknown-marker)`. The name never holds that marker or a number for an unknown bulb (R6.3). The key for each branch is written out as a literal in `keys.ts`, so the name builder indexes a literal table, for example `KEYS.circuit.state[model.state]`. The `<svg>` has `role="img"` and `aria-label` set to this string. Every child has `aria-hidden="true"`. A name changes in the same render as the state because both come from the same model. The four names for one bulb (`dark`, `flicker`, `lit` normal, `lit` bright) differ because the state key and the brightness key differ.

Ordinals (Decision n): with one bulb the name uses `physics.circuit.bulb`. With two or three bulbs it uses `physics.circuit.bulb-first`, `physics.circuit.bulb-second`, and `physics.circuit.bulb-third` in place of the plain word, by position in the model's `bulbs` list. The ordinal is a translated word chosen by a key. It is not a displayed number, so it has no formula to trace (R3.9). The three keys are written out as literals in `keys.ts` (`KEYS.circuit.ordinal`, a tuple of three literals), and the builder throws an `Error` if a model has more than three bulbs. The wording is supplied with the content. Two bulbs with equal labels now read differently, because the ordinal differs.

#### Replay (A18)

The bulb element is rendered as `<g key={bulb.id + ":" + model.replayToken} ...>`.

- The practise model sets `replayToken = String(state.budgetRemaining)`.
- One wrong try lowers `budgetRemaining` by 1 (`update.ts`, rule 1). The token changes, so React unmounts the old `<g>` and mounts a new one. The new element enters the document with the class `hh-bulb--flicker`, so the browser starts the keyframes at 0%. The flicker plays again, also on a second wrong try, where the class did not change but the element did.
- A rejected input only changes `feedback` (`update.ts`, `submit`). `budgetRemaining` is the same, so the key is the same, React reuses the element, and a CSS animation that is already running or finished does not restart when the class list is unchanged.
- A Language change changes `state.language` only. The token does not read the Language, so the `<g>` is reused. Only the `aria-label` of the `<svg>` and the label text change.
- Explore circuits use the constant token `"static"`, so they never replay.

#### Lights_Out_Map (A3)

| Answer_State | Bulb_State |
| --- | --- |
| `pending` | `dark` |
| `wrong` | `flicker` |
| `correct` | `lit` |
| `revealed` | `dark` |

`lightsOut` is a `switch` over the four values with no default branch. TypeScript's exhaustiveness check keeps it total.

### `src/practise/`

```ts
// practise-circuit-model.ts (pure, no React)
export interface CircuitTableEntry {
  arrangement: Arrangement;
  bulbs: ({ kind: "given"; givenId: string } | { kind: "unknown" })[];
}
export type CircuitTable = Readonly<Record<string, CircuitTableEntry>>;
export function buildPractiseCircuitModel(input: {
  state: State; lesson: LessonConfig; table: CircuitTable; decimalsFor: DecimalsFor;
}): CircuitModel | null;
//   null when state.phase !== "practise"
//   throws Error naming the id when state.problemId is not in the table
//   throws Error naming the id when a givenId is not a Given_Value of the Problem
// practise-circuit.tsx
export function PractiseCircuit(props: {
  engine: LessonEngine; catalogues: Catalogues; lesson: LessonConfig;
  table: CircuitTable; decimalsFor: DecimalsFor;
}): ReactNode;
```

The builder reads `state.phase`, `state.problemId`, `state.answerState`, and `state.budgetRemaining`. It never reads `feedback` or `hintLevel`. For each `given` bulb the label text is the Given_Value shown beside the bulb: `displayNumber(given.value, decimalsFor(given.id))`, a space, and `given.unit` (or only the number when the unit is `null`). The Given_Value may be a resistance or a power (Decision af). For each `unknown` bulb the label is `{ kind: "unknown" }`, so the circuit shows `?` and no number. The `ammeterText` is always `null` (Decision ad). The bulb ids are `<problem id>-b1`, `-b2`, `-b3`. Every bulb gets the one Bulb_State `lightsOut(state.answerState)` and the Brightness_Level `normal`. `PractiseCircuit` calls `useLessonEngine` and `useTranslate`, builds the model, and returns `<Circuit>` or `null`.

### `src/explore/`

```ts
// types.ts: see Data Models
// plain-json.ts
export function isPlainJson(value: unknown): boolean;
// read-data.ts
export function validateExploreData(data: unknown, slot: LessonId): string[];   // error paths, "$.options[1].expect"
export function readExploreData(data: unknown, slot: LessonId): ExploreData;     // throws Error listing the paths
export function exploreKeys(data: ExploreData): string[];                         // every catalogue key the data names
// compute.ts
export type ExploreValues = Readonly<Record<string, { before: number; after: number }>>;
export const VOLTAGE_FACTOR = 2;
export function expectedOutputIds(slot: LessonId): string[];
export function computeExplore(slot: LessonId, data: ExploreData): ExploreValues;
// outcome.ts
export function selectOutcome(slot: LessonId, data: ExploreData, values: ExploreValues): string;   // option id
// circuits.ts (pure)
export function exploreCircuitModel(input: {
  data: ExploreData; values: ExploreValues; side: "before" | "after"; decimalsFor: DecimalsFor;
}): CircuitModel;
// components
export function PredictionGroup(props: { legend: string; options: { id: string; label: string }[];
  value: string | null; onChange: (id: string) => void }): ReactNode;
export function PredictSlot(props: { slot: LessonId; data: unknown; t; decimalsFor; prediction: string | null;
  onPredict: (id: string) => void }): ReactNode;
export function ObserveSlot(props: { slot: LessonId; data: unknown; t; decimalsFor; prediction: string | null;
  pressed: boolean; onPress: () => void }): ReactNode;
export function ResultTable(props: { data: ExploreData; values: ExploreValues; t; decimalsFor }): ReactNode;
export function ResultLine(props: { slot: LessonId; data: ExploreData; values: ExploreValues; prediction: string;
  t; decimalsFor }): ReactNode;
```

`compute.ts` formulas, chosen by the slot id (A4):

| Slot | Before | After |
| --- | --- | --- |
| `l1` | voltage V, current `ohmCurrent(V, R)` | voltage `VOLTAGE_FACTOR × V`, current `ohmCurrent(VOLTAGE_FACTOR × V, R)` |
| `l2` | bulb voltage V, bulb current `ohmCurrent(V, R1)`, bulb power `powerFromVoltageResistance(V, R1)`, total current `ohmCurrent(V, R1)` | bulb voltage V (ideal battery), bulb current `ohmCurrent(V, R1)`, bulb power `powerFromVoltageResistance(V, R1)`, total current `ohmCurrent(V, parallelResistance([R1, R2]))` |

The inputs are read from `data.quantities` by the fixed ids of `EXPLORE_IDS`. `computeExplore` returns one entry for each id in `expectedOutputIds(slot)`.

`selectOutcome` reads `values[data.summaryOutputId]`. It tests every option and collects the ones that match. If the count is not exactly 1 it throws an `Error` that names the slot and the count (R15.3). Matching:

- `{ kind: "ratio", value }`: matches when `|after ÷ before − value| <= 1e-12 × |value|`.
- `{ kind: "compare", relation }`: with `tol = 1e-12 × |before|`, `same` when `|after − before| <= tol`, `less` when `after < before − tol`, `greater` when `after > before + tol`.

`ObserveSlot` renders, in this order: the explore `Circuit` for `side = pressed ? "after" : "before"`, the Explore_Action `Button`, and the Observe_Region. Inside the region, only while `pressed`, it renders `ResultTable` and `ResultLine`. A `null` Prediction while `pressed` throws an `Error` (the Next button of the predict step stays disabled until a choice, so this is a build defect). `PredictSlot` renders the `before` circuit and the `PredictionGroup`.

`PredictionGroup` renders `<fieldset className="hh-physics-prediction"><legend>…</legend>` and, for each option, `<div className="hh-physics-prediction__option"><input type="radio" name={groupId} id={…} checked={value === id} onChange={…}/><label htmlFor={…}>…</label></div>`. `groupId` comes from `useId` and is the shared radio `name`. Each input `id` is `groupId` + `"-"` + the option id. No option is checked while `value` is `null`.

`ResultTable` renders a `<table>` with a header row (keys `result.column-quantity`, `result.column-before`, `result.column-after`) and one row per entry of `data.outputs`. Each value cell is `displayNumber(value, decimalsFor(output.id))`, a space, and the output unit.

`ResultLine` renders one `<p className="hh-physics-result-line">` with these spans, in this order, each text from a key or from `displayNumber`:

```
t(result.line-predicted)  t(option.labelKey)  t(result.line-observed)
t(summaryOutput.labelKey)
displayNumber(before, d) unit  t(result.line-to)  displayNumber(after, d) unit
t(matched ? result.line-match : result.line-no-match)
```

`summaryOutput` is the entry of `data.outputs` whose id equals `data.summaryOutputId`. Its label key is the same key the `ResultTable` row uses, so the line names the quantity (for example the power of the first bulb) before the two numbers (Decision ae). R15.1 and R15.9 allow this: the line holds Physics_Key text and displayed numbers only. The label key is a Physics_Key that the Result_Line uses, so the banned-word test of R15.4 also reads it in both Languages. `d` is `decimalsFor(data.summaryOutputId)` and `matched` is `option.id === selectOutcome(...)`. The sentence is a row of parts because the catalogue has no interpolation (A4).

### `src/app.tsx`

```ts
export interface PhysicsAppProps {
  content: PhysicsContent;
  readStartHash: () => string;
  applyTitle: (title: string) => void;
}
export function PhysicsApp(props: PhysicsAppProps): ReactNode;
function createSession(content: PhysicsContent, slot: LessonId, language: Language): Session;
```

```tsx
export function PhysicsApp({ content, readStartHash, applyTitle }: PhysicsAppProps) {
  const [session, setSession] = useState<Session>(
    () => createSession(content, startLessonId(readStartHash()), "en"),
  );
  const [prediction, setPrediction] = useState<string | null>(null);
  const [pressed, setPressed] = useState(false);
  const { slot, lesson, engine } = session;
  const t = useTranslate(engine, content.catalogues);
  const title = t(KEYS.app.title);
  useLayoutEffect(() => { applyTitle(title); }, [applyTitle, title]);
  const startLesson2 = () => {
    setSession(createSession(content, "l2", engine.getState().language));
    setPrediction(null);
    setPressed(false);
  };
  return (
    <AppRoot engine={engine}>
      <h1>{title}</h1>
      <LanguageToggle engine={engine} catalogues={content.catalogues} />
      <PredictScreen engine={engine} catalogues={content.catalogues} nextDisabled={prediction === null}>
        {(ctx) => <PredictSlot slot={slot} data={ctx.data} t={t} decimalsFor={content.decimalsFor}
                    prediction={prediction} onPredict={setPrediction} />}
      </PredictScreen>
      <ObserveScreen engine={engine} catalogues={content.catalogues} nextDisabled={!pressed}>
        {(ctx) => <ObserveSlot slot={slot} data={ctx.data} t={t} decimalsFor={content.decimalsFor}
                    prediction={prediction} pressed={pressed} onPress={() => setPressed(true)} />}
      </ObserveScreen>
      <ExplainScreen engine={engine} catalogues={content.catalogues} />
      <div className="hh-physics-practise">
        <PractiseCircuit engine={engine} catalogues={content.catalogues} lesson={lesson}
          table={content.circuitTable} decimalsFor={content.decimalsFor} />
        <PractisePanel engine={engine} catalogues={content.catalogues} lesson={lesson}
          decimalsFor={content.decimalsFor} />
      </div>
      <CompletedScreen engine={engine} catalogues={content.catalogues}>
        {slot === "l1" ? <Button onClick={startLesson2}>{t(KEYS.completed.startLesson2)}</Button> : null}
      </CompletedScreen>
    </AppRoot>
  );
}
```

How each StrictMode rule holds:

- The initialiser reads the hash and builds an engine. It writes nothing global. React may call it twice and keep one result. The engine is not subscribed until a component mounts, and subscription happens in `useSyncExternalStore`'s effect.
- The title effect assigns the same string twice with no cleanup. The second run changes nothing.
- No effect in the App moves focus. Focus is moved by the shared screens, which are written to be safe under StrictMode (shared-ui design, "Phase screens").
- The event handler `startLesson2` runs once per click.

`readStartHash` is not called again, and the App adds no `hashchange` listener (A13).

The problems that the App must not remount: the same `AppRoot`, `LanguageToggle`, screens, and `PractisePanel` elements are returned from every render, and none has a `key` that depends on the session.

### `src/main.tsx`

```tsx
import "skeleton/ui.css";
import "./physics.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { PhysicsApp } from "./app";
import { applyDocumentTitle, getRootElement, readStartHash } from "./browser";
import { PHYSICS_CONTENT } from "../problems/content";

createRoot(getRootElement()).render(
  <StrictMode>
    <PhysicsApp content={PHYSICS_CONTENT} readStartHash={readStartHash} applyTitle={applyDocumentTitle} />
  </StrictMode>,
);
```

The two CSS imports come first, in this order (R1.11).

## Data Models

### Lesson_Config shape

Both Lessons have the same shape. Values in angle brackets are supplied by the developer.

```ts
// problems/lesson-1.ts
export const LESSON_1: LessonConfig = {
  id: "l1",
  predict: { keys: [ASSUMPTION_KEYS.idealBattery, ASSUMPTION_KEYS.constantResistance, /* text keys */ "physics.l1.predict.1"],
             data: EXPLORE_L1 },
  observe: { keys: [ASSUMPTION_KEYS.idealBattery, ASSUMPTION_KEYS.constantResistance, "physics.l1.observe.1"],
             data: EXPLORE_L1 },
  explain: { keys: ["physics.l1.explain.1"] },
  problems: [OHM_1, SERIES_1],
};
// problems/lesson-2.ts: id "l2", problems [PARALLEL_1, POWER_1, ENERGY_1], data EXPLORE_L2
```

`predict.data` and `observe.data` point at the same object. `explain` has no `data`.

### Problem_Config shape

```ts
export const OHM_1: ProblemConfig = {
  id: "ohm-1",
  problemType: "ohm",
  givens: [{ id: "ohm-1-g1", labelKey: "physics.ohm-1-g1.label", value: <supplied>, unit: "V" }, /* … */],
  assumptionKeys: [ASSUMPTION_KEYS.idealBattery, ASSUMPTION_KEYS.constantResistance],
  budget: DEMO_BUDGET,
  steps: [{
    id: "ohm-1-s1",
    promptKey: "physics.ohm-1-s1.prompt",
    answer: { value: <supplied>, unit: "A" },
    tolerance: { kind: <supplied>, … },
    hint1Key: "physics.ohm-1-s1.hint1", hint2Key: "physics.ohm-1-s1.hint2", hint3Key: "physics.ohm-1-s1.hint3",
    misconceptions: [{ id: "ohm-1-s1-m1", wrongAnswer: <supplied>,
                       nameKey: "physics.ohm-1-s1-m1.name", reasonKey: "physics.ohm-1-s1-m1.reason" }],
    solutionKey: "physics.ohm-1-s1.solution",
  }],
};
```

`energy-1` is a house bulb on mains, so the battery assumption does not apply to it (A23). Its `assumptionKeys` is exactly `[ASSUMPTION_KEYS.energy1]`, where `ASSUMPTION_KEYS.energy1` is the literal `"physics.assumption.energy-1.1"` held in `problems/keys.ts`. It lists neither shared key. The other four Problems list `ASSUMPTION_KEYS.idealBattery` and `ASSUMPTION_KEYS.constantResistance`, and may add their own per-Problem key of key group 2 (Decision ag). The predict and observe `keys` of both Lessons still list both shared keys (R5.2), so the ideal-battery text stays on screen in the explore steps.

Id patterns (R2.11): Step `<problem id>-s<n>`, Given_Value `<problem id>-g<n>`, check `<step id>-m<n>`, option `<lesson id>-opt-<n>`. The design adds two more patterns for Explore_Data: quantity `<lesson id>-q-<name>` and output `<lesson id>-out-<name>`, so that the Decimals_Table keys stay unique across the App.

Unit strings: `V`, `A`, `Ω` (U+03A9), `W`, `kWh`, `₹` (U+20B9), `₹/kWh`. Each is written once as a literal in the problem files.

### Explore_Data

```ts
export type ExpectRelation =
  | { kind: "ratio"; value: number }                              // Lesson_1 options
  | { kind: "compare"; relation: "less" | "same" | "greater" };   // Lesson_2 options
export interface ExploreQuantity { id: string; value: number; unit: string }
export interface ExploreOption   { id: string; labelKey: string; expect: ExpectRelation }
export interface ExploreOutput   { id: string; labelKey: string; unit: string }
export interface ExploreBulb     { quantityId: string; brightness: "normal" | "bright" }
export interface ExploreCircuit  { arrangement: "single" | "parallel"; bulbs: ExploreBulb[]; ammeterOutputId: string | null }
export interface ExploreData {
  quantities: ExploreQuantity[];
  options: ExploreOption[];
  legendKey: string;
  actionKey: string;
  outputs: ExploreOutput[];
  summaryOutputId: string;
  circuits: { before: ExploreCircuit; after: ExploreCircuit };
}
```

Fixed ids that the formulas read (the code contract, `EXPLORE_IDS`):

| Slot | Quantity ids | Output ids (all required, in `outputs`) |
| --- | --- | --- |
| `l1` | `l1-q-voltage`, `l1-q-resistance` | `l1-out-voltage`, `l1-out-current` |
| `l2` | `l2-q-voltage`, `l2-q-bulb-1`, `l2-q-bulb-2` | `l2-out-bulb-voltage`, `l2-out-bulb-current`, `l2-out-bulb-power`, `l2-out-total-current` |

`summaryOutputId` is `l1-out-current` for Lesson_1 and `l2-out-bulb-power` for Lesson_2.

Ammeters (Decision ad). The Lesson_1 explore data sets `ammeterOutputId` to `l1-out-current` in both `before` and `after`, so the circuit shows the reading from R5.11 (before: the current at V; after: the current at 2 × V). The Lesson_2 explore data sets `ammeterOutputId` to `null` in both circuits, because R5.12 and R5.15 ask for no ammeter there. The total current of Lesson_2 shows as a row of the result table. `validateExploreData` checks that `ammeterOutputId` is `l1-out-current` for `l1` and `null` for `l2`.

The option counts are 4 (`ratio` values 0.5, 1, 2, 4, from the four options named in R5.3) and 3 (`compare` relations `less`, `same`, `greater`). The `ratio` and `relation` values follow from the option meanings in R5.3 (halves, same, doubles, four times; dimmer, same, brighter). The option wording is the developer's.

`validateExploreData` checks, and reports a path for each failure:

- the value is plain JSON (`isPlainJson`);
- all fields exist and have the right type;
- the ids in `quantities` and `outputs` equal the fixed sets of the slot, with no duplicate;
- every `quantityId` and `ammeterOutputId` names an existing id;
- the option ids match `^<slot>-opt-[1-9][0-9]*$`, there are 4 (`l1`) or 3 (`l2`) of them, and each option's `expect.kind` is `ratio` for `l1` and `compare` for `l2`;
- `summaryOutputId` is the fixed id of the slot and is in `outputs`;
- each circuit has 1 to 3 bulbs, and the `before` and `after` bulb counts are 1 and 1 (`l1`) or 1 and 2 (`l2`);
- every `unit` string is non-empty and has no U+2126.

### Circuit_Table and Decimals_Table

```ts
export const CIRCUIT_TABLE: CircuitTable = {
  "ohm-1": { arrangement: "single", bulbs: [{ kind: "unknown" }] },
  "series-1": { arrangement: "series",
    bulbs: [{ kind: "given", givenId: "series-1-g2" }, { kind: "given", givenId: "series-1-g3" }] },
  "parallel-1": { arrangement: "parallel",
    bulbs: [{ kind: "given", givenId: "parallel-1-g2" }, { kind: "given", givenId: "parallel-1-g3" }] },
  "power-1": { arrangement: "single", bulbs: [{ kind: "unknown" }] },
  "energy-1": { arrangement: "single", bulbs: [{ kind: "given", givenId: "energy-1-g1" }] },
};
export const DECIMALS_TABLE: DecimalsTable = {
  /* every Given_Value id, every Step id, every ExploreQuantity id, every ExploreOutput id → integer 0..20, supplied */
};
```

Each `bulbs` entry is `{ kind: "given", givenId }` when a Given_Value of the Problem is shown beside the bulb, else `{ kind: "unknown" }`. The entries above are fixed. Meaning of each entry:

| Problem | Bulbs | What is beside each bulb |
| --- | --- | --- |
| `ohm-1` | 1, unknown | `?` (the bulb's resistance is not given) |
| `series-1` | 2 | `series-1-g2` and `series-1-g3`, in that order (the two resistances) |
| `parallel-1` | 2 | `parallel-1-g2` and `parallel-1-g3`, in that order (the two resistances) |
| `power-1` | 1, unknown | `?` |
| `energy-1` | 1 | `energy-1-g1`, the 100 W power Given_Value. This label is a power, not a resistance and not a Step answer. |

Check on R8.9 for `energy-1`: the label is a Given_Value, so it is allowed before a Step is resolved. The test compares (value, unit) pairs, and the `energy-1` label pair is (100, `W`). The Step answers of `energy-1` are in `kWh` and `₹`, so no label pair equals a Step answer pair. The R6.13 label test reads each given bulb's Given_Value value and unit, so it holds for a power label. The unknown-bulb checks apply to `ohm-1` and `power-1` only: they show `?` and no number in the states `pending`, `wrong`, `correct`, and `revealed`.

Test (CS, structure, not content): the table keys equal the five Problem ids; the bulb counts are 1, 2, 2, 1, 1; the entries equal exactly the table above (kind and `givenId` of every bulb, so the unknown markers are on `ohm-1` and `power-1` only); every `givenId` is a Given_Value id of its own Problem; and the unit of `energy-1-g1` is `W`. The numeric values of the Given_Values stay the developer's.

### Demo reference

```ts
export interface DemoMisconceptionRef {
  problemId: string;               // "parallel-1"
  stepId: string;                  // supplied
  checkId: string;                 // supplied, the series-sum check
  resistanceGivenIds: string[];    // Given_Value ids whose values go into seriesResistance and parallelResistance
}
export const DEMO_MISCONCEPTION: DemoMisconceptionRef;
```

### Catalogue key groups (names only)

Every key starts with `physics.`. The wording of every entry comes from the developer. Every Bengali entry is `{ text, review: "needs-review" }` until a fluent speaker reviews it.

| # | Group | Key names | Used by |
| --- | --- | --- | --- |
| 1 | App | `physics.app.title` | `h1`, document title |
| 2 | Assumptions | `physics.assumption.ideal-battery`, `physics.assumption.constant-resistance`; per Problem `physics.assumption.<problem id>.<n>`, of which `physics.assumption.energy-1.1` is the only key in `assumptionKeys` of `energy-1` (the other four Problems list the two shared keys and may add their own) | Phase_Content `keys` (shared keys), `assumptionKeys` |
| 3 | Phase text | `physics.<lesson id>.predict.<n>`, `.observe.<n>`, `.explain.<n>` | Phase_Content `keys` |
| 4 | Explore | `physics.explore.<lesson id>.legend`, `.action`, `.option.<n>`, `.output.<name>` | Explore_Data |
| 5 | Result | `physics.result.column-quantity`, `.column-before`, `.column-after`, `.line-predicted`, `.line-observed`, `.line-to`, `.line-match`, `.line-no-match` | `ResultTable`, `ResultLine` |
| 6 | Circuit | `physics.circuit.name.single`, `.name.series`, `.name.parallel`, `.bulb`, `.bulb-first`, `.bulb-second`, `.bulb-third`, `.state.dark`, `.state.flicker`, `.state.lit`, `.brightness.normal`, `.brightness.bright`, `.ammeter`, `.unknown-marker`, `.unknown-value`, `.battery-ideal` | `Circuit`, name builder |
| 7 | Givens | `physics.<problem id>-g<n>.label` | `GivenValue.labelKey` |
| 8 | Steps | `physics.<step id>.prompt`, `.hint1`, `.hint2`, `.hint3`, `.solution` | `StepConfig` |
| 9 | Checks | `physics.<check id>.name`, `.reason` | `MisconceptionCheck` |
| 10 | Navigation | `physics.completed.start-lesson-2` | Lesson_2 Button |

The `<…>` parts show how a key is named. Each key is written out in full in source, never built (Decision v). The words "wrong", "incorrect", "mistake", "fail", and their Bengali equivalents may not appear in the texts of group 5 (R15.4).

### CSS custom properties and class names

`physics.css` defines on `.hh-root`:

- The fifteen shared properties (`--hh-color-background`, `--hh-color-surface`, `--hh-color-text`, `--hh-color-muted-text`, `--hh-color-primary`, `--hh-color-on-primary`, `--hh-color-secondary`, `--hh-color-on-secondary`, `--hh-color-border`, `--hh-color-focus-ring`, `--hh-font-family`, `--hh-font-size-base`, `--hh-space-unit`, `--hh-radius`, `--hh-border-width`). Colours are six-digit hex. The hex values are chosen when the file is written and must pass the contrast test of R10.4 and R10.5.
- Five extra properties: `--hh-physics-circuit-background`, `--hh-physics-bulb-outline`, `--hh-physics-bulb-glass-dark`, `--hh-physics-bulb-glass-lit`, `--hh-physics-bulb-glow`. All are six-digit hex. Wires, rays, filaments, the battery, and bulb outlines all use `--hh-physics-bulb-outline`, so one contrast check (outline on circuit background, at least 3) covers every drawn line.

Classes the file styles, in addition to the shared ones:

| Group | Classes |
| --- | --- |
| Circuit | `hh-circuit`, `hh-circuit__wire`, `hh-circuit__battery`, `hh-circuit__battery-label`, `hh-circuit__ammeter` |
| Bulb | `hh-bulb`, `hh-bulb--dark`, `hh-bulb--flicker`, `hh-bulb--lit`, `hh-bulb--bright`, `hh-bulb__glass`, `hh-bulb__glow`, `hh-bulb__filament`, `hh-bulb__filament-half`, `hh-bulb__ray`, `hh-bulb__ray--outer`, `hh-bulb__base`, `hh-bulb__label` |
| App layout | `hh-physics-title`, `hh-physics-practise`, `hh-physics-prediction`, `hh-physics-prediction__option`, `hh-physics-observe`, `hh-physics-observe__region`, `hh-physics-results`, `hh-physics-result-line`, `hh-physics-circuit-wrap` |
| Shared classes with no rule in `ui.css` (R10.7) | `hh-result__correct`, `hh-revealed__marker`, `hh-revealed__label`, `hh-revealed__answer-label`, `hh-revealed__answer-value`, `hh-revealed__answer-unit`, `hh-worked`, and rules for `hh-result`, `hh-revealed`, `hh-revealed__prompt`, `hh-revealed__solution`, `hh-revealed__answer` |

An explicit rule `.hh-root input[type="radio"]:focus-visible` with `outline: 3px solid var(--hh-color-focus-ring)` and `outline-offset: 3px` repeats the shared focus ring, so the physics CSS test can check the radio ring on its own file.

The flicker CSS (R7.8, R7.9, R7.10, R10.12):

```css
.hh-bulb__glow { fill: var(--hh-physics-bulb-glow); opacity: 0; }

.hh-bulb--flicker .hh-bulb__glow {
  animation-name: hh-flicker;
  animation-duration: 0.4s;
  animation-timing-function: steps(1, end);
  animation-delay: 0s;
  animation-iteration-count: 6;
}

@keyframes hh-flicker {
  0%   { opacity: 0; }
  50%  { opacity: 1; }
  100% { opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .hh-bulb--flicker .hh-bulb__glow { animation: none; }
}

.hh-bulb--flicker .hh-bulb__glass { stroke-dasharray: 4 3; }
```

Check against R7.8: duration 0.4 s is at least 0.34 s. The count 6 is finite. Duration × count + delay = 0.4 × 6 + 0 = 2.4 s, at most 3 s. One cycle holds one flash, so the rate is 1 ÷ 0.4 = 2.5 flashes per second, under 3. After the sixth cycle the glow returns to its base opacity 0, and the bulb shows the Settled_Look: broken filament, dashed glass outline, no glow. Under reduced motion the animation is off and the same drawing shows. No `transition` exists anywhere in the file, and `@keyframes hh-flicker` is the only keyframes block. The only `animation` declarations are on selectors that contain `hh-bulb--flicker`. `dark` and `lit` have no animation.

Theme rules outside `.hh-root` take colours from `var(--hh-…)` only. SVG fills and strokes are set by these classes, never by attributes. Font and spacing sizes use `rem`, `em`, or `var(--hh-space-unit)`. `--hh-font-family` is a system stack with at least one Bengali-capable family, ending in a generic family.

### Allowed SVG attributes

`Circuit` and its parts set geometry attributes only: `viewBox`, `width`, `height`, `x`, `y`, `x1`, `y1`, `x2`, `y2`, `cx`, `cy`, `r`, `d`, `points`, `stroke-width`. They also set `role`, `aria-label`, `aria-hidden`, and `className`. They set no `style`, `transform`, `fill`, or `stroke`.

## Visual theme

This section designs Requirement 16. It changes only `apps/physics` and the tests. It adds no catalogue key, no text, no motion, and no file in `/skeleton`. Decisions ai to ax are in the Decisions table and Differences rows 20 to 27 are in the Differences table.

### Findings from the code

Each line was read from the file named. Nothing was run, so on-screen sizes are computed, not measured.

| Finding | Source |
| --- | --- |
| The drawing is a fixed 400 by 220 viewBox. | `layout.ts` (`WIDTH`, `HEIGHT`) |
| `.hh-circuit` is `width: 100%; max-width: 30rem; height: auto` with a 2px border and no `box-sizing`. The border is therefore added outside the width. | `physics.css` |
| `.hh-bulb__label`, `.hh-circuit__battery-label`, `.hh-circuit__ammeter-text` use `font-size: 0.75rem`. Inside an `<svg>` a length in `rem` becomes a count of user units (12), so the label scales with the drawing. | `physics.css` |
| No label class sets `text-anchor`, so the default `start` applies. A bulb label starts at the bulb centre `cx` and runs right. | `physics.css`, `bulb.tsx` |
| The battery label is `text` at `x = LEFT + 32 = 92`, `y = 134`, start-anchored. It crosses the loop interior, and in the parallel layout the bulb branches at 150 and 250, and the bulbs. | `layout.ts`, `parts.tsx` |
| In the parallel layout the branch wire `M x 50 V 190` runs through the bulb label at `(x, 148)`. | `layout.ts` |
| The lit branch of `bulb.tsx` renders filament and rays only. No glow circle. The flicker branch renders glow and two filament halves. | `bulb.tsx` |
| `.hh-root` is `max-width: 48rem` with `padding-inline: calc(var(--hh-space-unit) * 2)` and `box-sizing: border-box`. `--hh-space-unit` is `0.5rem`, so the padding is 16px a side. | `skeleton/theme.css`, `physics.css` |
| `.hh-screen` has `padding: calc(var(--hh-space-unit) * 2)` (16px) and a 2px border, and holds `h2`, one `p.hh-screen__text` per Phase_Content key, `div.hh-slot`, then the Next button. `.hh-slot` has a margin only. | `skeleton/src/ui/ui.css`, `phase-screen.tsx` |
| The assumption keys are `keys[0]` and `keys[1]` of `predict` and `observe` in both Lesson_Configs. | `lesson-1.ts`, `lesson-2.ts` |
| `PractisePanel` prints, in order: `h2`, budget, candle row, `h3` assumptions, `ul`, `h3` givens, `ul`, step position, prompt `h3`, the form. `app.tsx` renders `PractiseCircuit` above it. | `practise-panel.tsx`, `app.tsx` |
| Real bulb counts are 1, 2, 2, 1, 1 for the five Problems, and 1 then 1 (Lesson_1) and 1 then 2 (Lesson_2) for the explore steps. The cap is 3. | `circuit-table.ts`, `explore-data.ts`, `read-data.ts` |
| The ammeter shows only in the Lesson_1 explore (`l1-out-current`). | `explore-data.ts` |
| `State` has `stepId`, `problemId`, `stepIndex`. | `skeleton/src/types.ts` |

### Title (R16.3, decision ai)

`app.tsx` renders `<h1 className="hh-pumpkin">{title}</h1>`. The text is unchanged. The class draws the icon through `::before` with `content: ""` in `skeleton/theme.css`, which is already imported. The `hh-pumpkin` rule is not in `physics.css`, so the existing no-`content` test on `physics.css` is not affected.

### Answer row (R16.4, decision aj)

```css
.hh-root .hh-form { align-items: flex-end; }
```

Cause: `ui.css` `.hh-form { align-items: center }` with children `.hh-field` (label over control) twice, then the button. Centring aligns the button with the middle of the taller column. `flex-end` aligns the bottoms. When the row wraps on a phone, each line is aligned the same way. No other `.hh-form` property is redefined. A grep of `tests/` for `hh-form` and `align-items` has no match, so no existing test changes. The new case in `theme-css.test.ts` finds the block `.hh-root .hh-form` and asserts `align-items` is `flex-end`.

### Circuit geometry (decisions ak, au)

The viewBox is 320 wide. Height is 228, plus 25 for each ideal-label line after the first. Constants: `LEFT 40`, `RIGHT 280`, `BOTTOM 144`, label size `F = 18` units, `LINE_STEP 25`. The new layout, all in drawing units:

| Part | Series and single | Parallel |
| --- | --- | --- |
| Top wire y | 44 | 36 |
| Bulb x for bulb i of n (i from 0) | `40 + (i + 1) × 240 ÷ (n + 1)`: n=1 gives 160; n=2 gives 120, 200; n=3 gives 100, 160, 220 | `160 + 60 × i`: 160; 160, 220; 160, 220, 280 |
| Bulb centre y | 44 (on the top wire) | 84 (on a branch between the wires) |
| Bulb label | below the bulb, baseline `cy + 58 = 102`, anchor `middle` | above the top wire, baseline `36 − 12 = 24`, anchor `middle` |
| Battery | on the bottom wire, centre x 160, body x 140 to 180, y 124 to 164 | on the bottom wire, centre x 100, body x 80 to 120, y 124 to 164 |
| Voltage label | below the body, baseline 188, anchor `middle`, at the battery centre | same |
| Ideal-battery label | baseline 213, anchor `middle`. A second line, if any, is 25 lower. | same |
| Ammeter circle | on the right wire, centre (280, 122), radius 13 | on the left wire, centre (40, 90), radius 13 |
| Ammeter reading | anchor `end` at x 260, baseline 128.5 | anchor `start` at x 59, baseline 96.5 |
| Ammeter letter | centre x 280, baseline 128.5, anchor `middle` | centre x 40, baseline 96.5 |
| Wires | one loop: battery left terminal, left wire, top wire to 280, right wire, bottom wire to the battery right terminal | left loop from the battery left terminal up to y 36 and across to the last branch, a bottom wire from the battery right terminal to the last branch, and one vertical wire per branch from y 36 to 144 |

Why these placements, in the order of the old faults:

- The battery label crossed the loop. Now the battery sits on the bottom wire and both its labels sit under it, where no wire, bulb or other label is. The two label rows end at about y 219, inside the 228 height.
- The parallel branch ran through the bulb label. Now the parallel label sits above the top wire, centred on its branch, so no branch crosses it.
- The series label sits below the bulb at `cy + 58`. The bulb ray tips reach `cy + 36` and the label box starts at about `cy + 41`, so a bright bulb does not touch it.
- Three bulbs: spacing is 60. The widest real label is "12 Ω" (37.8 units), and a neighbour bulb square starts 24 from its centre, so the labels clear. The label "100 W" (48.6) would not clear a neighbour at spacing 60. No real circuit has three bulbs, and the overlap test uses a four-character label for the three-bulb case. A three-bulb circuit with a longer label is a content change that the test would catch.
- The ammeter sits on a wire away from the bulb labels: right wire low in the series loop, left wire in the parallel loop. A series loop with two bulbs and an ammeter still clears (reading box y 111 to 135, bulb label boxes end at 108).

Layout types:

```ts
export interface Segment { x1: number; y1: number; x2: number; y2: number }       // axis-aligned
export interface LabelSpot { x: number; y: number; anchor: "start" | "middle" | "end" }
export interface LayoutOptions { idealLines: number; ammeter: boolean }            // both required
export interface Layout {
  width: number; height: number;
  wires: string[];                      // path text, built from wireSegments
  wireSegments: Segment[];
  battery: { x: number; y: number; width: number; height: number;
             plus: { h: Segment; v: Segment }; minus: Segment;
             voltage: LabelSpot; idealLines: LabelSpot[] };   // one spot per line
  ammeter: { cx: number; cy: number; r: number; symbol: LabelSpot; reading: LabelSpot };
  bulbs: BulbGeometry[];                // label: LabelSpot
}
export function layoutFor(arrangement: Arrangement, bulbCount: number, options: LayoutOptions): Layout;
```

When `options.ammeter` is true the wire is cut around the ammeter circle. When it is false the ammeter fields are still returned and are not drawn. `layoutFor` stays pure.

### Battery marks (R16.5, decision al)

Inside the battery body, left half is the plus terminal and right half the minus terminal:

| Mark | Element | Geometry (centre x `bx`, `y = BOTTOM`) |
| --- | --- | --- |
| Plus | `g.hh-circuit__battery-plus` with two `line` children | horizontal `bx − 15` to `bx − 5`, vertical `y − 5` to `y + 5` at `x = bx − 10` |
| Minus | `line.hh-circuit__battery-minus` | `bx + 5` to `bx + 15` |

Both are drawn after the body and inside `g.hh-circuit__battery`, which is `aria-hidden`. They carry no text. The plus has two strokes and the minus one, which is what the test counts. Stroke colour is the existing `--hh-physics-bulb-outline`, set by the class, so the contrast test of R10.5 already covers it.

### Ammeter (R16.6, decision am)

```ts
// src/circuit/symbols.ts (no JSX)
export const AMMETER_SYMBOL = "A";
```

```tsx
<g className="hh-circuit__ammeter" aria-hidden="true">
  <circle className="hh-circuit__ammeter-body" cx={a.cx} cy={a.cy} r={a.r} />
  <text className="hh-circuit__ammeter-symbol hh-anchor--middle" x={a.symbol.x} y={a.symbol.y}>{AMMETER_SYMBOL}</text>
  <text className={"hh-circuit__ammeter-text hh-anchor--" + a.reading.anchor} x={a.reading.x} y={a.reading.y}>{text}</text>
</g>
```

- The group is rendered only when `model.ammeterText !== null`, as now. Lesson_2 and every practise circuit have no `hh-circuit__ammeter` element.
- `.hh-circuit__ammeter-text` holds exactly the reading, for example `0.6 A`. The existing `explore-render` assertions on that class stay true.
- The accessible name is built by `circuitAccessibleName`, which reads `ammeterText` only. The letter is not in it. The `aria-label` is unchanged.
- App_Scan check, read from `tests/helpers/app-scan.ts`: the JSX text scan (`jsxTexts`) collects only text that sits between tags outside `{...}`, and `{AMMETER_SYMBOL}` is an expression, so it is skipped. The hard-coded-text rules (`aria-label`, `title`, `alt`, `placeholder`, JSX text) run on `.tsx` files only, and `symbols.ts` is a `.ts` file. The fill and stroke rule reads attributes the part does not set. The circuit zone rule only bans value imports from `skeleton`. The scan therefore passes unchanged. The letter is the ampere unit symbol, the same in both Languages, like V, Ω and W (`content.md`).

### Bulb looks (R16.7, R16.8, R16.18, decision an)

The Bulb stays a plain bulb. The class strings `hh-bulb hh-bulb--dark`, `hh-bulb hh-bulb--flicker`, `hh-bulb hh-bulb--lit` (and `hh-bulb--bright`) and every existing child class are kept.

Change in `bulb.tsx`: the `lit` branch gets one new first child, `<circle className="hh-bulb__glow" cx cy r={glowR} />`, before the filament and the rays. Child sets after the change:

| Look | Children |
| --- | --- |
| `dark` | glass, filament, base, label |
| `flicker` | glass, glow, filament-half ×2, base, label |
| `lit`, `normal` | glass, glow, filament, ray ×4, base, label |
| `lit`, `bright` | glass, glow, filament, ray ×4, ray--outer ×4, base, label |

The four sets still differ pairwise (the pair `flicker` and `lit` differ by the two filament halves against the filament and the rays), so state is not carried by colour alone (R6.7).

CSS, all static (no keyframes, animation or transition):

```css
.hh-bulb--lit .hh-bulb__glow { fill: var(--hh-physics-bulb-glow-lit); opacity: 0.45; }
.hh-bulb--dark .hh-bulb__glass { fill: var(--hh-physics-bulb-glass-off); stroke: var(--hh-physics-bulb-outline-dim); }
.hh-bulb--dark .hh-bulb__filament,
.hh-bulb--dark .hh-bulb__base { stroke: var(--hh-physics-bulb-outline-dim); }
.hh-bulb--dark .hh-bulb__base { fill: var(--hh-physics-bulb-glass-off); }
```

The base rule `.hh-bulb__glow { opacity: 0 }` is kept, so the existing test that reads it still passes, and so does the flicker rule (`0.4s`, `6`, `0s`) and the reduced-motion block. The Lights_Out_Map is untouched: `pending` and `revealed` are `dark`, `wrong` is `flicker`, `correct` is `lit`.

New colours on `.hh-root`, six-digit hex, with hand-worked contrast (sRGB relative luminance, ratio = (L1 + 0.05) ÷ (L2 + 0.05)):

| Property | Value | Pair that carries information | Ratio (hand, to 1 decimal) |
| --- | --- | --- | --- |
| `--hh-physics-bulb-outline-dim` | `#8a7aa3` | on `--hh-physics-circuit-background` `#0f0b16` | (0.220 + 0.05) ÷ (0.004 + 0.05) = 5.0 |
| `--hh-physics-bulb-glass-off` | `#231a33` | `--hh-physics-bulb-outline-dim` on it | (0.220 + 0.05) ÷ (0.013 + 0.05) = 4.3 |
| `--hh-physics-bulb-glow-lit` | `#ffb347` | on `--hh-physics-circuit-background` | (0.540 + 0.05) ÷ (0.004 + 0.05) = 10.9 |

The new contrast test asserts at least 3 for each of the three pairs (graphic objects). The hex values are chosen here and the test computes the ratios; the numbers above are a hand check, and the test is the authority.

### Label size (R16.14, decision ao)

Real cause, as verified above: the drawing is a 400-unit-wide viewBox scaled to the container width, and `0.75rem` inside the SVG is 12 units. So a label is `12 × drawnWidth ÷ 400` pixels high: about 9 px at a drawn width of 288 and about 14 px at 476.

Drawn width. `.hh-root` has `max-width: 768px` (48rem at 16px) and 16px of padding each side. A phase screen adds 16px of padding and 2px of border each side, so the slot is 36px narrower than the root content. The circuit is `width: 100%` of the slot, capped at `max-width: 26rem` (416px at a 16px root font size; it was `30rem`, 480px, which would show 18 units as 27px at 1366px). `.hh-circuit` gets `box-sizing: border-box` (new), so `max-width` applies to the border box: the 2px border is inside the 416px, and the drawn width (the content box that the viewBox fills) is 4px less, 412px.

```
slot(w)     = min(w, 768) − 32 − 36                      // Predict and Observe
drawnA(w)   = min(slot(w), 416) − 4 = min(min(w, 768) − 72, 412)
drawnB(w)   = min(min(w, 768) − 32, 416) − 4             // Practise: no screen around it
```

| Viewport w | drawnA | drawnB | Label px (F = 18, viewBox 320) A / B |
| --- | --- | --- | --- |
| 360 | 288 | 324 | 16.2 / 18.2 |
| 400 | 328 | 364 | 18.5 / 20.5 |
| 768 | 412 | 412 | 23.2 / 23.2 |
| 1366, 1400 | 412 | 412 | 23.2 / 23.2 |

`drawnA` is non-decreasing in `w` and reaches its cap at `w = 488` (`drawnB` at `w = 448`), so the smallest drawn width over 360 to 1400 is at `w = 360` in the Predict and Observe steps: 288 px. The cap does not touch the minimum: 18 × 288 ÷ 320 = 16.2 px stays true. Existing tests that read `30rem` or `max-width`: none (a search of `tests/` finds neither), so no existing test changes; only `physics.css` holds `max-width: 30rem`, and the new cases in `theme-css.test.ts` read `26rem`.

Largest drawn width and largest label (the 24 px ceiling, R16.14). The label on screen is `18 × W ÷ 320`. For at most 24 px, `W ≤ 24 × 320 ÷ 18 = 426.67px`. The chosen cap is `max-width: 26rem`, so the largest drawn width is `W = 416 − 4 = 412px` and the largest label is `18 × 412 ÷ 320 = 23.175px`, about 23.2px (even if the border were ignored, `18 × 416 ÷ 320 = 23.4px`). At 1366px wide the drawing is 412px wide (scale 1.2875) and the label is 23.2px, not the 27px that the old `30rem` cap gave (`18 × 480 ÷ 320`). Root font size: all of this assumes a 16px root. `26rem` is a rem cap, so a larger user root font size makes the cap, and the label bound, grow by the same ratio; the 24px ceiling is checked at the 16px root only.

Formula and worked number:

```
F_units = ceil(16 × viewBoxWidth ÷ smallestDrawnWidth) = ceil(16 × 320 ÷ 288) = ceil(17.78) = 18
font-size = 18 ÷ 16 rem = 1.125rem          // no px, as R10.11 requires
on-screen px at width d = F_units × d ÷ 320   // 18 × 288 ÷ 320 = 16.2
```

One rule sets it for all five label classes (`hh-bulb__label`, `hh-circuit__battery-label`, `hh-circuit__battery-voltage`, `hh-circuit__ammeter-text`, `hh-circuit__ammeter-symbol`). The largest label on a laptop is about 27px because the whole drawing scales together. Limits of this number: it assumes a 16px root font size and a viewport whose width is the layout width. A classic 15px scrollbar on a 360px window gives a drawn width of 273 and a label of 15.4px. That case is a hand check.

### Text model and overlap test (R16.15, decisions ap, av)

Pure module `src/circuit/text-model.ts`:

```ts
export function textEm(text: string): number;
//   space 0.3 em; Bengali base letter (U+0985-U+09B9, U+09CE, U+09DC-U+09E1) 0.75 em;
//   Bengali vowel sign (U+09BE-U+09CC) 0.3 em; Bengali virama U+09CD, nukta U+09BC, candrabindu, anusvara, visarga 0 em;
//   every other character 0.6 em (digits, Latin, Ω, ?, ., ₹)
export function splitLabel(text: string, maxEm: number): string[];
//   one line when textEm(text) <= maxEm or the text has no space.
//   Otherwise two lines, split at the one space that minimises the wider line.
//   Joining the lines with one space gives back the text (single spaces).
export const IDEAL_MAX_EM = 10;     // (2 × 100 − 16) ÷ 18 = 10.2, rounded down
```

Worked values, read from the catalogues without editing them:

| Text | Working | Em | Units at F = 18 |
| --- | --- | --- | --- |
| "Ideal battery" (`physics.circuit.battery-ideal`, en) | 12 letters × 0.6 + 0.3 | 7.5 | 135 |
| "আদর্শ ব্যাটারি" (bn) | আ দ র শ = 4 × 0.75 = 3.0, virama 0, space 0.3, ব য ট র = 4 × 0.75 = 3.0, া া ি = 3 × 0.3 = 0.9 | 7.2 | 130 |
| "12 Ω" | 3 × 0.6 + 0.3 | 2.1 | 37.8 |
| "100 W" | 4 × 0.6 + 0.3 | 2.7 | 48.6 |
| "0.6 A" | 4 × 0.6 + 0.3 | 2.7 | 48.6 |

Both ideal labels are under `IDEAL_MAX_EM`, so today they stay on one line and the viewBox height stays 228. The split exists so that a longer reviewed Bengali text does not break the layout. `Circuit` computes `idealLines = splitLabel(t(batteryIdeal), IDEAL_MAX_EM).length`, passes it to `layoutFor`, and `Battery` renders one `text.hh-circuit__battery-label` with one `tspan` per line, each `<tspan x={spot.x} y={spot.y}>{line}</tspan>`. The lines are slices of the same catalogue string, so no text is added. The lines are expressions, so no literal JSX text. `tspan` uses absolute `x` and `y` (both already in the allowed attribute list) and not `dy`. The anchor class is on the `text` element and the `tspan` inherits it.

The overlap test (`label-fit.test.ts`, tier `[content]` for the real strings, with an in-memory case for the split):

- Boxes. Text box: width `textEm × F`, left edge from the anchor, top `y − 0.95 F`, bottom `y + 0.35 F` (the 0.95 is tall enough for Bengali marks). Wire box: the segment widened by 1 unit each side (a 2-unit stroke). Symbol boxes: battery body and marks; ammeter circle as its bounding square; each bulb as the square `cx ± 36`, `cy − 36` to `cy + 36` (the outer-ray reach).
- Cases: arrangement `single`, `series`, `parallel` × bulb count 1 to 3 (single has 1) × ammeter on and off × language `en` and `bn` × the real label strings (every practise bulb label and unknown marker from `PHYSICS_CONTENT`, every explore label from both sides of both Lessons, and the battery voltage labels) plus one three-bulb case with the label "12 Ω".
- Checks. No label box overlaps any wire box, any symbol box except the one it sits inside, or any other label box (the ammeter letter must be contained in the ammeter circle instead). Every label box lies inside `[0, width] × [0, height]`. A pair of boxes overlap when their interiors share area (touching edges do not count).
- The four widths 360, 400, 768 and 1366. The drawing scales uniformly, so overlap in drawing units does not depend on the viewport width. The test makes this explicit with a comment, runs the overlap check once per case, and uses the four widths for the size check (Property 15): the label height in pixels is computed from the CSS font size, the viewBox width, and `drawnA` and `drawnB`.
- jsdom has no layout, so no test measures real text. The model is a conservative estimate and the true widths of "Nirmala UI" or "Noto Sans Bengali" are not checked. The real look is a hand check at 400px and at laptop width in both Languages.

### Assumption note (R16.9, decision aq)

Facts: `PhaseScreen` prints one `p.hh-screen__text` per key before `div.hh-slot` and cannot be changed. The assumptions are `keys[0]` and `keys[1]`.

| Option | How | Result | Cost |
| --- | --- | --- | --- |
| 1. CSS `order` on the screen only | `.hh-screen` as a flex column, move the first two `p` after the slot | DOM order kept, no test or requirement changes. The note lands below the whole slot (circuit, prediction group or button and result), not under the circuit. | Relies on the assumption keys being the first two keys. |
| 2. Remove the two keys from `predict` and `observe` and render a note component in the slot under the circuit | Note is directly under the circuit | Changes `lesson-1.ts`, `lesson-2.ts`, the test "lists both shared assumption keys in predict and observe of each lesson" in `content-structure.test.ts`, and the wording of R2.12 and R5.2 ("as two of the Phase_Content keys"). | Needs `requirements.md` edits. The `explore-render` and `content-assumptions` checks on the key lists would also change. |
| 3. Option 1 plus `display: contents` on the slot (chosen) | The slot's children join the screen's flex layout, so the order can interleave: circuit, note, then the rest of the slot | Note directly under the circuit. DOM order kept. No requirement and no existing test change. | The same first-two-keys reliance as option 1, guarded by a new test. Visual order differs from DOM order (Differences row 22). |

Option 3 works because `display: contents` removes the slot box and leaves its children as flex items of the screen. It is a plain `div` with no role, so no accessibility semantics are lost. A wrapper is needed to keep the rules away from the Explain and Completed screens, which also print `p.hh-screen__text`.

`app.tsx` markup: `PredictScreen` and `ObserveScreen` are wrapped in one `<div className="hh-physics-explore">`. The wrapper is stable across renders and holds no state, so the node-identity test of R4.4 is unaffected. Only one of its two children renders at a time.

```css
.hh-physics-explore .hh-screen { display: flex; flex-direction: column; align-items: stretch; }
.hh-physics-explore .hh-slot { display: contents; }
.hh-physics-explore .hh-slot > * { order: 3; margin: var(--hh-space-unit) 0; }
.hh-physics-explore .hh-slot > .hh-circuit { order: 1; }
.hh-physics-explore .hh-screen__text:nth-of-type(-n + 2) { order: 2; font-size: 0.875rem; }
.hh-physics-explore .hh-screen > .hh-button { order: 4; align-self: flex-start; }
.hh-physics-explore .hh-slot > .hh-button { align-self: flex-start; }
```

Order values: heading and the other paragraphs 0, circuit 1, note 2, prediction group or Explore_Action and result region 3, Next 4. `nth-of-type` counts `p` elements only, so the `h2` does not shift the count. Both paragraphs keep their colour (`var(--hh-color-text)` on the surface colour), so the existing contrast checks apply. `0.875rem` is 14px, a `rem` value (R10.11). Nothing sets `display: none`, `visibility`, `opacity` or generated content on the note.

Practise: the panel prints the assumptions as the first `h3` and the first `ul`. By CSS alone only the size can change:

```css
.hh-physics-practise .hh-practise > h3:nth-of-type(1) + ul { font-size: 0.875rem; }
```

The list is already the first list below the circuit in document order, after the panel heading, budget and candle row. A reorder inside the panel would put it above the panel heading, which is worse. This is Differences row 21. For `energy-1` the list holds its own text only and the same rule applies.

Tests that check assumption position or order: none. Read: `content-structure.test.ts` ("lists both shared assumption keys" on membership, on the four Problems and on both Phase_Contents), `content-assumptions.test.tsx` (text present in the Practise render), `practise-wiring.test.tsx` (text present), and `explore-render.test.tsx` (DOM order of svg, button and region, which is unchanged). None changes. New checks: (a) in `content-structure.test.ts`, `keys[0]` and `keys[1]` of `predict` and `observe` of both Lessons equal the two shared keys in that order; (b) in `theme-css.test.ts`, the rules above exist and the note has no hiding declaration.

### Voltage labels (R16.10 to R16.13, decisions ar, as, at)

`CircuitModel` gets `batteryLabel: string | null` (ready text, so `Circuit` formats no number). `Battery` draws it in `text.hh-circuit__battery-voltage` at `battery.voltage` when it is not `null`. It is not added to the accessible name (R16.10).

**7a, explore.** `ExploreCircuit` gets `batteryOutputId: string`. `exploreCircuitModel` computes `displayNumber(values[id][side], decimalsFor(id)) + " " + output.unit`, where `output` is the entry of `data.outputs` with that id.

| Lesson | `batteryOutputId` (both sides) | Before | After | Working |
| --- | --- | --- | --- | --- |
| Lesson_1 | `l1-out-voltage` | 3 V | 6 V | the quantity `l1-q-voltage` is 3, and the after value is `VOLTAGE_FACTOR × 3 = 6` |
| Lesson_2 | `l2-out-bulb-voltage` | 6 V | 6 V | `l2-q-voltage` is 6 and the ideal battery keeps the bulb voltage at 6 |

`validateExploreData` checks `batteryOutputId` is the fixed id of the slot and is in `outputs` (path `$.circuits.<side>.batteryOutputId`). The same `decimalsFor` ids already exist in the Decimals_Table (every output id is there), so no new id is added.

**7b, practise.** `problems/battery-map.ts` holds the one data object:

```ts
export const BATTERY_GIVEN_MAP: Readonly<Record<string, string | null>>;   // Step id -> Given_Value id, or null
```

Confirmed from the Step prompts and solutions in `problems.ts` and `en.json`:

| Step | Given_Value | Shown | Evidence |
| --- | --- | --- | --- |
| `ohm-1-s1` | `ohm-1-g1` | 9 V | "A bulb is connected to the first battery"; solution 9 V ÷ 1.5 A |
| `ohm-1-s2` | `ohm-1-g3` | 12 V | "replaced by the new battery"; solution 12 V ÷ 6 Ω |
| `series-1-s1`, `-s2`, `-s3` | `series-1-g1` | 12 V | solutions use 12 V (s2); s1 and s3 do not change the battery |
| `parallel-1-s1`, `-s2`, `-s3` | `parallel-1-g1` | 12 V | solutions use 12 V (s2, s3) |
| `power-1-s1`, `-s2` | `power-1-g1` | 12 V | solutions use 12 V |
| `power-1-s3` | `power-1-g3` | 6 V | "now connected to the new battery"; solution 6² ÷ 24 |
| `energy-1-s1`, `-s2`, `-s3` | `null` | none | mains supply (A23) |

That is 14 Steps. `circuit-table.ts` builds each entry's `batteryGivenByStep` from this object. `CircuitTableEntry` gets `batteryGivenByStep: Readonly<Record<string, string | null>>`. `buildPractiseCircuitModel` reads `state.stepId` (the engine's current Step id, also after a budget end), looks it up in the entry, and builds `displayNumber(given.value, decimalsFor(given.id)) + " " + given.unit`. Rules:

- A `stepId` missing from the entry throws an `Error` that names the Step id (R16.13).
- A mapped id that is not a Given_Value of the same Problem throws an `Error` naming both ids.
- The replay token is still `String(state.budgetRemaining)`. The label changes with the Step in the same render and does not touch the token, so it does not replay the flicker.
- The builder's header comment lists the fields it reads, now with `stepId`. The `feedback` and `hintLevel` ban of the App_Scan is unaffected.

Answer-pair rule (R8.9, R16.12), restated: while a Step is unresolved, no displayed (value, unit) pair of the practise circuit equals the pair of a Step answer of that Problem, except a pair that a Given_Value of the Problem already shows. A battery label is a Given_Value, so it is allowed by that exception. The test is stricter and checks for a collision anyway. Checked by hand over the 14 Steps: battery pairs are (9, V), (12, V), (6, V). Step answers are (6, Ω), (2, A) for `ohm-1`; (12, Ω), (1, A), (8, V) for `series-1`; (4, Ω), (3, A), (1, A) for `parallel-1`; (6, W), (24, Ω), (1.5, W) for `power-1`. No battery pair equals an answer pair. The nearest are (12, V) against (12, Ω) and (6, V) against (6, W), and the units differ. The explore battery pairs (3, V), (6, V) are not equal to any answer pair of the Lesson either.

Is 7b a small change? It touches `practise-circuit-model.ts` (read `stepId`, build the label), `circuit-table.ts` (one field per entry), one new data file, and one line in `circuit/types.ts`. `PractiseCircuit`, `PhysicsContent` and `app.tsx` are not touched. That is within the cut rule of R16.20, so no cut is proposed. The cut point stays: if the type change forces more than the fixture and helper edits listed below, 7b is dropped. Then `batteryLabel` is `null` for every practise circuit, and R16.12 and R16.13 apply to the explore circuits only.

### Tests that change

| Test file | Change | Reason |
| --- | --- | --- |
| `tests/physics/circuit-render.test.tsx` | The `model` helper adds `batteryLabel: null`. The test "while pending, the only numbers are given labels and no Step answer appears" removes the `.hh-circuit__battery-voltage` text before the digit check and also expects the battery label of the current Step. | `fx-series` gets a battery label (R16.12). |
| `tests/physics/practise-wiring.test.tsx` | Extended: the battery label equals the map for every Step, and no battery pair equals an answer pair. Nothing existing breaks, because it reads `.hh-bulb__label` and the `aria-label` only. | R16.12, Differences row 26. |
| `tests/physics/a11y.test.tsx` | The model literal near the `replayToken: "static"` line adds `batteryLabel: null`. | Required field (type only). |
| `tests/physics/circuit-name.test.ts` | The `model` helper adds `batteryLabel: null`. | Required field (type only). |
| `tests/physics/explore-model.test.ts` | New cases for `batteryOutputId` (valid, wrong id) and for the label text. | R16.10. |
| `tests/fixtures/physics.ts` | `makeExploreFixture` adds `batteryOutputId` on four circuits. The four circuit tables add `batteryGivenByStep`. `fx-series` gets one Given_Value for the battery voltage. | Required fields and R16.12. |
| `tests/physics/package-wiring.test.ts` | The tag loop runs to 18. | Properties 15 to 18. |
| `tests/physics/theme-css.test.ts` | New cases only (form row, label size including the 24 px ceiling and the `26rem` cap, glow and dim rules, new colours and contrast, note rules). | R16.4, R16.8, R16.9, R16.14. |
| `tests/physics/content-structure.test.ts` | New cases only (battery map, first two keys). | R16.9, R16.11. |

Tests that read label positions or sizes: none. `theme-css.test.ts` checks that the classes exist, that no `font-size` uses `px`, and that the label classes are never hidden. `circuit-render.test.tsx` reads label text only. Neither breaks. New files: `tests/physics/visual-theme.test.tsx` (VT: title class, marks, ammeter parts and absence, bulb child sets, battery label text per side and Step, note in the document) and `tests/physics/label-fit.test.ts` (LF: text model, split, size formula, overlap).

### Implementation order (decision aw)

1. Title class (`app.tsx`).
2. Answer-row rule (`physics.css`).
3. Battery marks (`layout.ts`, `parts.tsx`, `physics.css`). The new layout numbers go in here, with the new `layoutFor` signature.
4. Ammeter (`symbols.ts`, `parts.tsx`, `layout.ts`).
5. Bulb (`bulb.tsx`, `physics.css`, three colours).
6. Assumption note (`app.tsx` wrapper, `physics.css`).
7. Explore voltage, 7a (`types.ts`, `read-data.ts`, `explore-data.ts`, `circuits.ts`, fixtures).
8. Label size and overlap (`text-model.ts`, `physics.css` sizes and anchors, `box-sizing`, `label-fit.test.ts`).
9. Practise voltage, 7b, last and cuttable (`battery-map.ts`, `circuit-table.ts`, `practise-circuit-model.ts`, tests).
10. Hand check (see "Hand checks").

Each step keeps `npm test` green.

### Not verified

- No code was run. Drawn widths and label pixel sizes are computed from the CSS and the padding rules, not measured in a browser.
- The text model is an estimate. The widths of the real Bengali and Latin fonts were not measured.
- A 16px root font size is assumed. A larger browser default size makes labels larger in drawing units and can break the overlap margins.
- `display: contents` and `:nth-of-type` behaviour was not tried in a browser. Both are widely supported, but the focus and reading order were reasoned, not tested.
- The `decimalsFor` values of `l1-out-voltage` and `l2-out-bulb-voltage` were not read, so the text "3 V" assumes zero decimals. The test compares with `displayNumber`, not with a fixed string.
- Adding a Given_Value to the `fx-series` fixture may change tests that count givens or build pairs from givens. Not checked.
- Whether another test reads `layout.ammeter` fields or the old `battery.labelX`: a grep of `tests/` for `layoutFor`, `.battery`, `labelX` and `textX` found none.
- `tests/ui-css.test.ts` in `tests/` was not opened. A grep for `hh-form` found no match anywhere in `tests/`.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Testing by properties applies to the pure physics functions, the Start_Hash_Parser, the Outcome_Function, the Lights_Out_Map and its model builder, the engine outcomes for answers, and the replay rule. It does not apply to layout, CSS text, file wiring, or source scans, which use example tests (see "Testing Strategy").

No property-testing library is added (A1). Each property is one plain Vitest test over an enumerated grid or a fixed-seed generator. Each test is tagged `Feature: physics-app, Property N: <title>`, passes `{ timeout: 120_000 }`, and asserts that it checked at least one case. The grids below are chosen by the test author. They are not content values.

Reflection on overlap: the requirements already list fourteen properties. Properties 1 and 6 both state bounds on `parallelResistance`, but Property 1 bounds it by the smallest item for any list and Property 6 fixes the equal pair and the order rule, so neither implies the other. Properties 7 and 14 both read the practise circuit, but one fixes the Bulb_State for each Answer_State and the other fixes when the bulb node is replaced. Properties 9 and 10 both read Step answers, but one checks display decimals and the other checks digit conversion. No property is removed.

Shared grid: `GRID = [0.5, 1, 2, 3.3, 10, 47, 220, 1000]` (8 values). "Lists" means every list of length 1 to 3 over `GRID`: 8 + 64 + 512 = 584 lists.

### Property 1: Series is at least the largest, parallel is at most the smallest

For any list of resistances, `seriesResistance(list)` is greater than or equal to the largest item, and `parallelResistance(list)` is less than or equal to the smallest item, each within a relative tolerance of 1e-12. Enumeration: the 584 lists.

**Validates: Requirements 3.2, 3.7**

### Property 2: Parallel is at most series

For any list of resistances, `parallelResistance(list)` is less than or equal to `seriesResistance(list)`, within a relative tolerance of 1e-12. Enumeration: the 584 lists.

**Validates: Requirements 3.2, 3.7**

### Property 3: Ohm round trip

For any voltage `v` and resistance `r` in `GRID`, `ohmVoltage(ohmCurrent(v, r), r)` equals `v` within a relative error of 1e-12. Enumeration: 8 × 8 = 64 pairs.

**Validates: Requirements 3.2, 3.7**

### Property 4: The three power formulas agree

For any voltage `v` and resistance `r` in `GRID`, with `i = ohmCurrent(v, r)`, the values `powerFromVoltageCurrent(v, i)`, `powerFromCurrentResistance(i, r)`, and `powerFromVoltageResistance(v, r)` agree within a relative error of 1e-12. Enumeration: 64 pairs.

**Validates: Requirements 3.2, 3.7**

### Property 5: Cost equals the product and is zero when a factor is zero

For any power `p`, hours `h`, and tariff `t` in `GRID`, `costOfEnergy(energyKwh(p, h), t)` equals `p × h × t ÷ 1000` within a relative error of 1e-12. For any pair of values in `GRID`, the cost is exactly 0 when `p`, `h`, or `t` is replaced by 0. Enumeration: 512 triples plus 3 × 64 zero cases.

**Validates: Requirements 3.2, 3.7**

### Property 6: Equal pair is half, and order does not matter

For any `r` in `GRID`, `parallelResistance([r, r])` equals `r ÷ 2` within a relative error of 1e-12. For any list in the 584 lists and any permutation of it (up to 6), `seriesResistance` and `parallelResistance` return the same value within a relative error of 1e-12. Enumeration: 8 equal pairs and 584 lists with 3,208 permutations in total.

**Validates: Requirements 3.7**

### Property 7: Bulb state follows the Answer_State, for every Problem and every reachable state

For any Problem in the Circuit_Table (plus the fixture Problem) and any state reached from the Problem's first Step by a sequence of up to 3 commands from {submit-correct, submit-wrong, submit-rejected, advance, setLanguage}, `lightsOut(state.answerState)` equals the fixed table (`pending` to `dark`, `wrong` to `flicker`, `correct` to `lit`, `revealed` to `dark`, for both the ladder reveal and the budget end). WHILE the Phase is `practise`, `buildPractiseCircuitModel` returns a model whose bulbs all have that Bulb_State and whose bulb count equals the table entry. WHILE the Phase is not `practise`, it returns `null`. The three Bulb_States each occur at least once over the walk.

Enumeration: 5 commands, depth 3, so 5 + 25 + 125 = 155 states per Problem, using `walkSequences` on the engine's `update`. At most 6 Problems (5 content plus 1 fixture), so at most 930 states. No component is rendered.

**Validates: Requirements 6.10, 6.11, 7.1, 7.3, 7.5, 7.7, 7.12, 7.13**

### Property 8: Every key the App uses exists in both Languages

For any catalogue key named by a Lesson_Config (Phase_Content keys, assumption keys, Given_Value labels, Step prompt, hint, and solution keys, Misconception_Check name and reason keys), by Explore_Data (`exploreKeys`), or by `KEYS` (circuit, result, app, completed groups), `translate` returns a non-empty text in `en` and in `bn` against the Merged_Catalogue, and the merged catalogue has no `key-collision`. Enumeration: the union of those key sets (a few hundred keys) in both Languages. No component is rendered.

**Validates: Requirements 2.8, 2.9, 6.3, 9.2, 9.5, 9.6, 9.11, 15.9**

### Property 9: Decimals are valid and show each answer to its tolerance

For any Given_Value id, Step id, ExploreQuantity id, and ExploreOutput id, `decimalsFor(id)` returns an integer from 0 to 20 and `displayNumber(value, decimalsFor(id))` does not throw. For any Step, the text `displayNumber(answer.value, decimalsFor(step.id))`, read back as a number, is within the Step's Tolerance of `answer.value` (`withinTolerance` from `skeleton`). Enumeration: every id of the Problem_Set and Explore_Data (dozens). No component is rendered.

**Validates: Requirements 3.9, 5.13, 8.2, 8.3, 8.5, 8.6**

### Property 10: Bengali digits give the same outcome as Western digits

For any Step, the correct answer text submitted with Western digits, with every digit written as a Bengali digit (U+09E6 to U+09EF), and with digits alternating between the two, gives the same `CommandResult` and the same state as the Western-digit text, when the engine is at that Step with the Step's unit. Enumeration: every Step times 3 texts, through `update`. No component is rendered. Two end-to-end render examples (all Bengali digits, mixed digits) are in `practise-wiring.test.tsx`.

**Validates: Requirements 8.7, 8.8**

### Property 11: Each misconception check shows its own name and reason, and costs one try

For any Misconception_Check in the Problem_Set and each Language, when the engine is at the check's Step and the check's `wrongAnswer` is submitted with the Step's unit, the outcome is `wrong`, the matched check id is the check's id, `state.feedback.misconception` holds the check's `nameKey` and `reasonKey`, both keys translate to non-empty texts in that Language, and `budgetRemaining` is one lower than before. Enumeration: every check (about a dozen) times 2 Languages. No component is rendered. The rendered form of the same check is in the demo test.

**Validates: Requirements 2.6, 2.7, 13.4, 13.5, 14.7**

### Property 12: Only the exact hash `#lesson-2` starts Lesson_2

For any string `h`, `startLessonId(h)` is `"l2"` if `h` is exactly `#lesson-2` and `"l1"` otherwise. Enumeration: the fixed grid (empty, `#`, `#lesson-1`, `#Lesson-2`, `#lesson-2 `, `lesson-2`, `#lesson-2/`, `#lesson-22`, `#lesson-2?x=1`, `##lesson-2`, `#l2`, `#lesson-2`) plus 200 strings from a seeded generator (fixed seed) over the alphabet `#lesson-2/?x= LESON`.

**Validates: Requirements 4.14, 4.15, 4.16**

### Property 13: The Outcome_Function picks exactly one option

For any valid explore input (Lesson_1: voltage and resistance grids; Lesson_2: voltage and two resistance grids), `selectOutcome` returns the id of exactly one option, and that option is the one whose `expect` matches the computed result: the `ratio` 2 option for Lesson_1, and the `same` option for Lesson_2. For any options list in which two options match, or none matches, `selectOutcome` throws an `Error` that names the slot.

Enumeration: Lesson_1 6 voltages × 6 resistances = 36 inputs (`V` in 1, 3, 6, 9, 12, 230 and `R` in 1, 2, 3, 10, 100, 470); Lesson_2 4 × 4 × 4 = 64 inputs (`V` in 3, 6, 12, 230 and each resistance in 1, 6, 10, 100). Plus 2 broken options lists per Lesson. No component is rendered.

**Validates: Requirements 5.11, 5.12, 15.2, 15.3**

### Property 14: The bulb node is replaced exactly when the Budget_Remaining changes

For any sequence of 3 commands from {submit-correct, submit-wrong, submit-rejected, setLanguage to the other Language} within one Problem's first Step, after each command the practise bulb DOM node is a different node from the one before the command if and only if `state.budgetRemaining` changed, and the node is the same if `budgetRemaining` is the same (also when the Answer_State or the Language changed).

Enumeration: 4³ = 64 sequences, each with a fresh engine and one render of `PractiseCircuit` (not the App). Cases: the fixture Problem always (64 renders), and the content Problem `series-1` when content exists (64 more). At most 128 renders of a two-bulb SVG.

**Validates: Requirements 7.6, 7.16**

### Property 15: Every circuit label is between 16 px and 24 px tall on screen

For any integer viewport width `w` from 360 to 1400 and either placement (Predict and Observe with `drawnA`, Practise with `drawnB`), the label height `F × drawn(w) ÷ viewBoxWidth` is at least 16 and at most 24, where `F` is the `font-size` read from `physics.css` (in `rem`, times 16) and `viewBoxWidth` is `layoutFor(...).width`. Enumeration: 1,041 widths × 2 placements. Hand-worked: at `w = 360`, `drawnA = 288`, so 18 × 288 ÷ 320 = 16.2; at the largest drawn width, `drawnA = drawnB = 412` (`min(w, 768) − 72` reaches 416 − 4 at `w = 488`), so 18 × 412 ÷ 320 = 23.175, at most 24. The test also asserts that `max-width` read from `physics.css` is `26rem`. No component is rendered.

**Validates: Requirements 16.14**

### Property 16: No label touches a wire, a symbol or another label

For any arrangement (`single`, `series`, `parallel`), bulb count from 1 to 3, ammeter on or off, Language (`en`, `bn`) and set of real label strings, no label box overlaps a wire box, a symbol box (other than the ammeter circle that holds the letter) or another label box, and every label box lies inside the viewBox. The boxes come from `layoutFor` and the text model. Enumeration: about 3 × 3 × 2 × 2 cases times the real label sets. No component is rendered. The test states that jsdom has no layout, so this checks the model.

**Validates: Requirements 16.15**

### Property 17: Splitting a label keeps its text

For any text made of words separated by single spaces (a seeded generator over Latin, digits, Bengali letters and Bengali signs, 200 strings, fixed seed) and any `maxEm` from 1 to 12, `splitLabel` returns one or two lines, joining the lines with one space gives back the text, and WHEN it returns one line and the text has a space, `textEm(text) <= maxEm`. Hand-worked: "Ideal battery" at `maxEm = 5` gives ["Ideal", "battery"] (3.0 and 4.2 em, the wider line is 4.2); at `maxEm = 10` it gives one line (7.5 em).

**Validates: Requirements 16.15**

### Property 18: The battery label follows the map and never shows an answer

For any Step of the five Problems and either Language, `buildPractiseCircuitModel` gives `batteryLabel` equal to `displayNumber(given.value, decimalsFor(given.id)) + " " + given.unit` for the Given_Value that `BATTERY_GIVEN_MAP` names, or `null` for the three `energy-1` Steps. Every mapped id is a Given_Value of its own Problem, and no battery (value, unit) pair equals the pair of a Step answer of the same Problem. Enumeration: 14 Steps × 2 Languages. Hand-worked: `power-1-s3` maps to `power-1-g3`, so the label is "6 V", and the answers of `power-1` are 6 W, 24 Ω and 1.5 W, none equal to (6, V).

**Validates: Requirements 16.11, 16.12, 16.13**

## Error Handling

The App has no fallback screen for a build defect (R4.10). An error thrown while rendering reaches the browser console and shows a blank page. That is intended, because every case below is a content or wiring fault found by the tests.

| Case | Behaviour |
| --- | --- |
| `createLessonEngine` returns `ok: false` | `createEngineOrThrow` throws an `Error` whose message holds the `code` and, for `config-invalid`, each error path (R4.10). |
| `mergeCatalogues` returns `ok: false` | `mergeOrThrow` throws an `Error` that names each colliding key and Language (R4.11). |
| Explore_Data is not an object of the right shape, holds a non-JSON value, or breaks an id rule | `readExploreData` throws an `Error` that lists every failing path. |
| `selectOutcome` finds 0 or 2 or more matching options | Throws an `Error` that names the slot and the count (R15.3). |
| `state.problemId` is not a key of the Circuit_Table while the Phase is `practise` | `buildPractiseCircuitModel` throws an `Error` that names the id (R7.4). |
| A `givenId` in the table is not a Given_Value of the Problem | The builder throws an `Error` that names both ids. |
| A practise field of the State is `null` while the Phase is `practise` | The builder throws an `Error` that names the field. It does not use `readPractise`, which is not exported from `skeleton/react`. |
| `decimalsFor` gets an id that is not in the table | `makeDecimalsFor` throws an `Error` that names the id (R8.4). |
| A catalogue text is missing | `translate` throws `MissingTranslationError`. The App does not catch it and does not fall back (R9.10). |
| A physics function gets a non-finite number, a resistance of 0 or less, a current of 0 as divisor, or an empty list | The function throws a `RangeError` that names the function and the argument (R3.3). |
| `ObserveSlot` shows a result while the Prediction is `null` | Throws an `Error`. Next is disabled until a choice, so this is a wiring defect. |
| `getRootElement` finds no `#root` | Throws an `Error`. |
| A command result is `{ ok: false }` | The shared UI drops it. The App adds no handling. |
| The hash is anything other than `#lesson-2` | Not an error. Lesson_1 starts. |
| A later `hashchange` | Ignored (A13). |
| `state.stepId` is not a key of the table entry's `batteryGivenByStep` | `buildPractiseCircuitModel` throws an `Error` that names the Step id (R16.13). |
| A `batteryGivenByStep` value is not a Given_Value id of the same Problem | The builder throws an `Error` that names both ids. |
| `batteryOutputId` is missing, not in `outputs`, or not the fixed id of the slot | `validateExploreData` reports `$.circuits.<side>.batteryOutputId`, and `readExploreData` throws. |
| `exploreCircuitModel` finds no value for `batteryOutputId` | Throws an `Error` that names the id, as for the ammeter. |
| `Circuit` gets a model with more than three bulbs | Unchanged: `circuitAccessibleName` throws. `layoutFor` also throws for a bulb count outside 1 to 3. |

## Testing Strategy

Property-based testing is done as enumerated tests with no library (A1), as in the engine and shared-ui specs. Component structure, focus, CSS text, scans, and file wiring use example tests.

- Runner: `npm test` from the root runs `typecheck` (now also `apps/physics`) and then `vitest --run`. The Vitest config is unchanged. It includes `tests/**/*.test.{ts,tsx}`, so `tests/physics/` is covered.
- Environment: default `node`. The six files that render a component start with `// @vitest-environment jsdom`. Files that only read text or call pure functions stay on `node` and never import a React component.
- Libraries: Vitest, jsdom, `@testing-library/react`, `@testing-library/dom`. No dependency is added.
- Tiers (Decision x): `[static]` reads source text or config files and needs no content. `[fixture]` runs on fixture content from `tests/fixtures/physics.ts`. `[content]` needs the developer's content and is added with the content that completes the set.
- Hand-worked comments: every formula test and every displayed-number test has the working in a comment. Example: two resistances of 6 and 3 in parallel give 6 × 3 ÷ (6 + 3) = 18 ÷ 9 = 2, and in series give 6 + 3 = 9.
- Required arguments: every new fixture and helper takes all its parameters with no default and no `?`.
- Reading files: tests use only `readFileSync`, `readdirSync`, and `fileURLToPath`, because `tests/node-shims.d.ts` declares only those (and `posix`).
- Spies: `vi.spyOn(engine, "submit")` and the same for the other commands, as in shared-ui.

### Test plan

| Id | File in `tests/physics/` | Env | Tier | Holds |
| --- | --- | --- | --- | --- |
| PW | `package-wiring.test.ts` | node | static | `package.json` keys and versions, `tsconfig.json`, `vite.config.ts` text, `index.html` text, `main.tsx` import order, root `typecheck` script, vite major, no physics test writes under `skeleton/`, every `.test.tsx` starts with the jsdom line, new fixtures and helpers have no optional or defaulted parameter, the 14 property tags and `timeout: 120_000` are present, no `npm run build` in tests (the build is a hand check, see below). |
| PF | `physics-functions.test.ts` | node | static | Hand-worked example per function, `RangeError` cases, no rounding calls in `src/physics/`, Properties 1 to 6. |
| CS | `content-structure.test.ts` | node | content | Lesson and Problem structure, ids and patterns, units, budget, assumption keys, hint rule partial, misconception tolerance and separation, `assertMisconceptionsMatch`, `checkMisconceptionKeys`, `validateLesson`, Circuit_Table structure (the five exact entries of Data Models: keys, bulb counts 1, 2, 2, 1, 1, kind and `givenId` of every bulb, unknown markers on `ohm-1` and `power-1` only, each `givenId` a Given_Value of its own Problem, unit of `energy-1-g1` is `W`), assumption keys (both shared keys in the four Problems other than `energy-1`; for `energy-1`, `assumptionKeys` equals exactly [`physics.assumption.energy-1.1`]), Decimals_Table key set. |
| CF | `content-formulas.test.ts` | node | content | Table of formula calls for every Step answer and every misconception wrong answer. |
| CP | `content-properties.test.ts` | node | content | Properties 9, 10, 11. |
| CAT | `catalogue.test.ts` | node | content | Catalogue file rules, Property 8, dead-key check, no Ohm sign, no Bengali digits. |
| EM | `explore-model.test.ts` | node | fixture and content | `validateExploreData`, JSON-only rule, `computeExplore` hand-worked cases, `selectOutcome`, Property 13, explore id patterns, bulb limit. |
| SH | `start-hash.test.ts` | node | static | Property 12. |
| LO | `lights-out.test.ts` | node | fixture and content | `lightsOut` totality, `buildPractiseCircuitModel` reads and errors, `ammeterText` is `null` for every Problem and state, label text of a given bulb equals `displayNumber` and unit of its Given_Value (including the 100 W label of `energy-1`), Property 7. |
| CN | `circuit-name.test.ts` | node | static | `circuitAccessibleName` join, pairwise-different names for four looks in both Languages, unknown-bulb name. Ordinals, using a marker function `t(key) = "[" + key + "]"`: one bulb has `[physics.circuit.bulb]` and no ordinal; two bulbs have `[physics.circuit.bulb-first]` then `[physics.circuit.bulb-second]` in list order; three bulbs add `[physics.circuit.bulb-third]`; with two or three bulbs `[physics.circuit.bulb]` (with the closing bracket) is absent; two bulbs with equal labels give different names; the three ordinal keys exist, non-empty, in both Languages of the fixture catalogue and, in CAT, of the real catalogue; a model with four bulbs throws. |
| TC | `theme-css.test.ts` | node | static | Flicker limits, reduced-motion block, no stray animation or transition, fifteen properties, contrast, literal colours, font stack, focus rule, no hidden text, `rem` sizes, one keyframes block. |
| AS | `app-source.test.ts` | node | static | The App_Scan with in-memory bad and clean cases, then the scan of real files. |
| PWD | `planning-words.test.ts` | node | static | The scan of R14.10. It reads the words from `tests/private/banned-words.txt` (Decision ah), fails with a "create the file" message when the file is missing, and has in-memory cases with made-up words (a hit, a clean source, a comment line, a blank line, a leading byte order mark). |
| AW | `app-wiring.test.ts` | node | fixture | `createEngineOrThrow`, `mergeOrThrow`, `makeDecimalsFor`, and `readExploreData` error cases. |
| AF | `app-flow.test.tsx` | jsdom | fixture and content | Lesson flow, hash start, node identity, section count, focus, title, language, StrictMode. |
| ER | `explore-render.test.tsx` | jsdom | fixture | Predict and observe interactions, Result_Line, live region, language change. The Result_Line contains the translated label of the summary output (`labelKey` of the entry named by `summaryOutputId`), after the observed part and before the first number, in `en` and in `bn`, for every option of both Lessons. |
| CR | `circuit-render.test.tsx` | jsdom | fixture | Circuit structure, bulb looks, every Answer_State, replay examples, Property 14. |
| PWR | `practise-wiring.test.tsx` | jsdom | content | Practise props, unit options, Bengali-digit end-to-end, no early answer. |
| DM | `demo-moment.test.tsx` | jsdom | content | The scripted parallel step in `en` and `bn`. |
| AY | `a11y.test.tsx` | jsdom | fixture | Native controls, headings, live regions, `aria-hidden` children, no `a` element. |
| VT | `visual-theme.test.tsx` | jsdom | fixture and content | Title class and text, battery plus (two strokes) and minus (one), ammeter circle, letter and reading, no ammeter element without a reading, unchanged accessible name, bulb child sets, explore battery labels per side (3 V then 6 V, 6 V), practise battery label per Step, the assumption texts present. |
| LF | `label-fit.test.ts` | node | static and content | Text model, `splitLabel`, the size formula, the real catalogue strings, Properties 15, 16, 17, the battery map (Property 18, with `[content]`). |

Note on AW: `getRootElement` reads `document`, so it is covered in AY with a jsdom document (a missing root throws). AW itself stays on `node` and tests the other helpers.

### Hand checks

These are run by the developer and are not part of `npm test`. Commands are PowerShell.

1. `npm run build` with `apps/physics` as the working directory (or `npm run build --workspace physics` from the root). It must finish without error and write a static folder with no server code (R1.8). A failure with `React is not defined` triggers the fallback in "Package files".
2. `npm run preview` in `apps/physics`, then open the page, and open it again with `#lesson-2` at the end of the address. This is a look at the page only.
3. `npm ls vite`, to confirm that one copy is installed (A19).
4. Visual theme (R16.21), in the preview from step 2, in English and in Bengali, at 400px wide and at laptop width, with and without a classic scrollbar at 360px. Check each line on its own: the title shows the pumpkin; the check button is level with the answer box and the unit box; the battery shows a plus and a minus; the Lesson_1 ammeter shows a circle with an A and the reading; a lit bulb glows, a dark bulb is dimmed, a wrong answer flickers and then settles, and the flicker is off with reduced motion on; the assumptions are a small note directly under the circuit in Predict and Observe and the small first list in Practise; the battery shows 3 V then 6 V in Lesson_1, 6 V in Lesson_2, the right voltage in each Step of the four Practise Problems and none in `energy-1`; every label is easy to read at 400px and no label touches a wire, a symbol or another label in the series and parallel circuits, with the longer Bengali ideal-battery label.

### Fixtures and helpers (all parameters required)

```ts
// tests/fixtures/physics.ts
export const GRID: readonly number[];                                   // [0.5, 1, 2, 3.3, 10, 47, 220, 1000]
export function lists(minLength: number, maxLength: number, values: readonly number[]): number[][];
export function permutations(list: readonly number[]): number[][];
export function seededStrings(seed: number, count: number, alphabet: string): string[];
export function makeExploreFixture(slot: LessonId): ExploreData;        // l1: 6 V, 3 Ω; l2: 6 V, 6 Ω, 6 Ω (hand-worked in R5.11, R5.12)
export function makeFixtureContent(): PhysicsContent;                   // two fixture Lessons, fixture catalogues, table, decimals
export function makeFixtureCircuitCase(): { lesson: LessonConfig; table: CircuitTable;
                                            decimalsFor: DecimalsFor; catalogues: Catalogues };
export function collectLessonKeys(lesson: LessonConfig): string[];
export function collectStructuralKeys(): string[];                      // every leaf of KEYS, the three ordinal keys included
export function markerT(key: string): string;                           // "[" + key + "]", for the circuit-name tests
export function physicsKeyCatalogue(keys: readonly string[]): Catalogues;
export function circuitCommands(state: State, lesson: LessonConfig, otherLanguage: Language): Command[];
export function walkCommands(state: State, lesson: LessonConfig): Command[];   // the five commands of Property 7

// tests/helpers/physics-app.tsx
export interface AppRenderOptions { content: PhysicsContent; startHash: string; strict: boolean }
export interface AppHandle { applyTitle: ReturnType<typeof vi.fn>; readStartHash: ReturnType<typeof vi.fn> }
export function renderPhysicsApp(options: AppRenderOptions): AppHandle;
export function answerStep(lesson: LessonConfig, problemId: string, stepId: string, language: Language): void;
export function driveLesson(content: PhysicsContent, slot: LessonId): void;

// tests/helpers/css.ts
export function readTextFile(relativeUrl: string, base: string): string;
export function cssBlocks(css: string): { selector: string; body: string; media: string | null }[];
export function declarationsOf(body: string): Record<string, string>;
export function contrastRatio(foregroundHex: string, backgroundHex: string): number;
//   hand-worked: black on white = (1 + 0.05) ÷ (0 + 0.05) = 21

// tests/helpers/app-scan.ts
export function scanAppSource(path: string, text: string, browserFilePath: string): string[];   // "<path>: <name>" or "<path>:<line>: <name>"
```

`app-scan.ts` imports `strip`, `specifiers`, `FORBIDDEN_GLOBALS`, and `scanBannedCalls` from `tests/helpers/scan.ts` without editing that file. It adds these rules, each with in-memory bad and clean sources in `app-source.test.ts`:

| Rule | Scope in `apps/physics` | Reports |
| --- | --- | --- |
| Import leaves the App folder, or names `skeleton/src` | every `.ts`, `.tsx` | the specifier |
| Hard-coded English text | `.tsx` under `src/`: JSX text with a letter, and `aria-label`, `title`, `alt`, `placeholder` string values that are not a `physics.` key | the text |
| `style=` or `.style.` | `src/` | `style` |
| `fill` or `stroke` attribute with hex, `rgb(`, `hsl(`, or a named colour (not `currentColor`) | `.tsx` under `src/` | the attribute and value |
| Network and storage names: `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`, `import(` of a URL, `localStorage`, `sessionStorage`, `indexedDB`, `document.cookie`, `serviceWorker`, and an `http://` or `https://` string in any file | `src/`, `problems/` | the name |
| `window`, `document`, `location` | every file of `src/` except `browser.ts` | the name |
| `location.hash =` and `history` | `src/` | the name |
| Key handlers `onKeyDown`, `onKeyUp`, `onKeyPress`, and `autoFocus` | `.tsx` | the name |
| Banned number calls (`scanBannedCalls`) | `src/` | the call |
| U+2126 | every file of `apps/physics` | `U+2126` |
| Circuit zone: any value import from `skeleton` or `skeleton/react` | `src/circuit/` | the name |
| Global `JSX.` type, unless written `React.JSX.` (Decision ab) | `.ts`, `.tsx` under `src/` | `JSX.Element` |
| Practise reads: `feedback`, `hintLevel` | `src/practise/` | the name |
| Audio: `Audio(`, `<audio`, `AudioContext` | `src/` | the name |
| Physics zone: any import from `skeleton`, `react`, or `react-dom` | `src/physics/` | the specifier |
| Rounding and formatting in `src/physics/` (`toFixed`, `Math.round`, `Math.floor`, `Math.ceil`) | `src/physics/` | the call |

The scan of CSS and JSON files for `http://`, `https://`, and U+2126 reads text directly.

### Requirement map

Each row lists the criteria, the component that implements them, and the test file ids (see "Test plan"). "review" means the criterion is a wording or realism rule that a person checks.

| Req | Criteria | Implemented in | Covered by |
| --- | --- | --- | --- |
| 1 | 1.1, 1.2, 1.5, 1.6, 1.10, 1.11 | `apps/physics/package.json`, `tsconfig.json`, `index.html`, `src/main.tsx`, root `package.json` script | PW |
| 1 | 1.3 | all App files | AS |
| 1 | 1.4 | `/skeleton` unchanged | the existing `source-scan.test.ts` (not edited) |
| 1 | 1.7 | tiers of Decision x | full `npm test` at each step |
| 1 | 1.8 | `vite.config.ts` | PW (text), `npm run build` by hand |
| 1 | 1.9, 1.12, 1.13 | `apps/physics/package.json` | PW |
| 1 | 1.14 | no `/skeleton` change | PW (no write in physics tests), full suite |
| 2 | 2.1 to 2.5 | `problems/lesson-1.ts`, `lesson-2.ts`, `problems.ts` | CS |
| 2 | 2.6, 2.7 | Problem configs | CS, CP (Property 11) |
| 2 | 2.8, 2.9 | Problem and Lesson configs, catalogues | CS, CAT (Property 8) |
| 2 | 2.10 | unit strings in `problems.ts` | CS |
| 2 | 2.11 | all ids | CS, EM (explore ids) |
| 2 | 2.12 | `ASSUMPTION_KEYS`, `problems.ts` | CS (four Problems list both shared keys; `energy-1` lists exactly its own key), PWR (rendered assumption texts match `assumptionKeys` for each Problem) |
| 2 | 2.13 | `problems/` | CAT (non-empty, review status), review |
| 2 | 2.14, 2.15 | content | review |
| 2 | 2.16 | hint keys | CS (partial rule), review |
| 3 | 3.1, 3.8 | `src/physics/` | PF, AS |
| 3 | 3.2, 3.3, 3.6 | `src/physics/` | PF |
| 3 | 3.4, 3.5 | Problem configs | CF |
| 3 | 3.7 | `src/physics/` | PF (Properties 1 to 6) |
| 3 | 3.9 | all display code | AS (banned calls), ER, CR, PWR (text equals `displayNumber` of the formula), CP (Property 9) |
| 4 | 4.1, 4.2, 4.3, 4.6, 4.7, 4.8, 4.9 | `app.tsx` | AF |
| 4 | 4.4, 4.5 | `app.tsx` | AF |
| 4 | 4.10, 4.11 | `catalogues.ts` | AW |
| 4 | 4.12 | `app.tsx`, content | AF |
| 4 | 4.13 | shared `PhaseScreen`, `app.tsx` | AF (plain and StrictMode) |
| 4 | 4.14, 4.15 | `start-hash.ts`, `app.tsx` | AF, SH |
| 4 | 4.16 | `start-hash.ts` | SH (Property 12) |
| 4 | 4.17 | `app.tsx` | AF, AY |
| 4 | 4.18 | `app.tsx`, `browser.ts` | AS, AF |
| 4 | 4.19 | `app.tsx` | AF |
| 5 | 5.1 | Explore_Data, `explore/` | EM, ER |
| 5 | 5.2 | Phase_Content keys | ER, EM |
| 5 | 5.3 | `prediction-group.tsx` | ER, EM (counts) |
| 5 | 5.4, 5.5, 5.6 | `app.tsx`, `prediction-group.tsx` | ER |
| 5 | 5.7, 5.8, 5.9, 5.10 | `observe-slot.tsx` | ER |
| 5 | 5.11, 5.12 | `explore/compute.ts` | EM (hand-worked), ER |
| 5 | 5.13 | `explore/` display code | AS (banned calls), ER |
| 5 | 5.14 | `result-line.tsx`, `result-table.tsx` | ER, AS (hard-coded text) |
| 5 | 5.15 | `explore/circuits.ts` | ER |
| 5 | 5.16 | `app.tsx` | ER |
| 6 | 6.1, 6.2, 6.8, 6.9, 6.12 | `circuit/` | CR, AS (circuit zone) |
| 6 | 6.3, 6.4 | `circuit-name.ts` | CN (including the ordinal cases), CAT (ordinal keys in both Languages) |
| 6 | 6.5 | `circuit.tsx` | CR |
| 6 | 6.6 | `circuit/`, `physics.css` | AS, TC |
| 6 | 6.7 | `bulb.tsx` | CR |
| 6 | 6.10, 6.11 | `problems/circuit-table.ts` | CS (exact entries), EM (explore bulb limit), LO (Property 7) |
| 6 | 6.13 | `practise-circuit-model.ts` | CR, LO |
| 7 | 7.1, 7.13 | `lights-out.ts` | LO (Property 7) |
| 7 | 7.2 | `practise/` | LO, AS (practise reads) |
| 7 | 7.3, 7.5 | `app.tsx`, `practise-circuit.tsx` | CR, LO |
| 7 | 7.4 | `practise-circuit-model.ts` | LO |
| 7 | 7.6, 7.16 | `bulb.tsx` key, `practise-circuit-model.ts` token | CR (two examples), Property 14 |
| 7 | 7.7, 7.12 | `practise-circuit.tsx` | CR (every Answer_State, both reveal reasons), LO |
| 7 | 7.8, 7.9, 7.10, 7.11 | `physics.css` | TC |
| 7 | 7.14 | no audio code | AS |
| 7 | 7.15 | `observe-slot.tsx`, `practise-circuit.tsx` | AY |
| 8 | 8.1 | `app.tsx` | PWR |
| 8 | 8.2, 8.4 | `decimals.ts` | AW, CS |
| 8 | 8.3, 8.5 | `decimals-table.ts` | CS |
| 8 | 8.6 | `decimals-table.ts` | CP (Property 9) |
| 8 | 8.7 | `app.tsx` | PWR, AS (banned calls) |
| 8 | 8.8 | shared parser | CP (Property 10), PWR (two end-to-end cases) |
| 8 | 8.9 | `practise-circuit-model.ts`, `explore/` | PWR |
| 9 | 9.1 to 9.6 | `i18n/*.json`, `catalogues.ts` | CAT |
| 9 | 9.7 | all `.tsx` | AS |
| 9 | 9.8 | `app.tsx`, `browser.ts` | AF |
| 9 | 9.9 | `app.tsx` | AF |
| 9 | 9.10 | shared `translate` | AF |
| 9 | 9.11 | `keys.ts`, content | CAT (Property 8 and dead-key check) |
| 9 | 9.12 | shared `AppRoot` | AF |
| 9 | 9.13 | Bengali text | review |
| 10 | 10.1 | `src/` | AS |
| 10 | 10.2 to 10.12 | `physics.css` | TC |
| 11 | 11.1 | all controls | AS (key handlers), AY |
| 11 | 11.2, 11.3 | `prediction-group.tsx`, `observe-slot.tsx` | AY |
| 11 | 11.4 | `physics.css` | TC |
| 11 | 11.5 | `app.tsx` | AY |
| 11 | 11.6 | `bulb.tsx`, `prediction-group.tsx` | CR (same as 6.7) |
| 11 | 11.7 | `circuit/` | CR, AY |
| 11 | 11.8 | all components | AS (`autoFocus`), AY |
| 11 | 11.9 | `physics.css` | TC |
| 11 | 11.10 | shared `AppRoot` | AF |
| 12 | 12.1, 12.2, 12.3, 12.4, 12.7 | all files, `browser.ts` | AS |
| 12 | 12.5 | static imports in `catalogues.ts`, `content.ts` | AS (no dynamic import) |
| 12 | 12.6 | package files | PW |
| 13 | 13.1 to 13.9 | `demo-reference.ts`, whole App | DM |
| 14 | 14.1, 14.2, 14.3, 14.5 | test files | PW |
| 14 | 14.4 | property tests | PW (tags and timeout), each property file |
| 14 | 14.6 | test comments | review |
| 14 | 14.7 | Problem configs | CP (Property 11), DM |
| 14 | 14.8, 14.9 | `tests/helpers/app-scan.ts` | AS |
| 14 | 14.10 | whole App and tests, `tests/private/banned-words.txt` (developer file) | PWD |
| 14 | 14.11 | skeleton tests untouched | full suite |
| 15 | 15.1, 15.5, 15.6, 15.7, 15.8, 15.9 | `result-line.tsx` (including the summary label span), `observe-slot.tsx` | ER |
| 15 | 15.2, 15.3 | `outcome.ts` | EM (Property 13) |
| 15 | 15.4 | `result.*` keys | ER (banned-word list in both Languages) |
| 16 | 16.1, 16.2, 16.17, 16.18 | all new files and rules | AS, TC, PW |
| 16 | 16.3 | `app.tsx` | VT |
| 16 | 16.4 | `physics.css` | TC |
| 16 | 16.5 | `layout.ts`, `parts.tsx` | VT |
| 16 | 16.6 | `symbols.ts`, `parts.tsx` | VT, AS (scan passes unchanged), ER (reading text) |
| 16 | 16.7, 16.8 | `bulb.tsx`, `physics.css` | CR (existing class strings), VT (child sets), TC (rules, colours, contrast) |
| 16 | 16.9 | `app.tsx` wrapper, `physics.css` | CS (first two keys), TC (rules), VT (texts present) |
| 16 | 16.10 | `explore/circuits.ts`, `read-data.ts`, `explore-data.ts` | EM, VT |
| 16 | 16.11, 16.12, 16.13 | `battery-map.ts`, `circuit-table.ts`, `practise-circuit-model.ts` | CS, LO, CR, PWR, LF (Property 18) |
| 16 | 16.14 | `physics.css`, `layout.ts` | LF (Property 15), hand check |
| 16 | 16.15 | `layout.ts`, `text-model.ts`, `parts.tsx` | LF (Properties 16 and 17), hand check |
| 16 | 16.16, 16.19, 16.20 | test list above, implementation order | review |
| 16 | 16.21 | hand check | hand |

### Estimated added run time (guess, to be measured)

No App code exists yet, so these numbers are estimates from the sizes above.

| Group | Work | Estimate |
| --- | --- | --- |
| Node files (14) | Startup of about 0.15 s each, plus pure work. The largest pure loops are Property 6 (3,208 permutations) and Property 7 (930 states), each far under 0.1 s. | about 3 s of CPU |
| jsdom startup (6 files) | about 0.6 s each | about 3.6 s of CPU |
| Property 14 | 64 to 128 renders of a two-bulb SVG with 3 commands each | about 1 to 2 s |
| Flow tests (AF) | 2 full routes (`en`, `bn`) of about 13 Steps each, about 8 App mounts for hash cases, 2 focus tests (plain and StrictMode), title, language, identity | about 2 to 3 s |
| Explore tests (ER) | 7 option renders (4 plus 3), plus about 6 smaller cases | about 1 s |
| Demo, practise wiring, accessibility | about 6 App mounts and 2 end-to-end typed answers | about 1.5 s |

Total: about 12 to 15 s of CPU. With the usual 4 or more workers the wall-clock time added is about 4 to 6 s. The measure to take after the code exists is `vitest --run --reporter=verbose` timings per file. A review rule: if any `tests/physics` file takes more than 5 s, shrink its walk depth or alphabet before adding more tests.

Counts of the heavy items, as a check for the budget above:

| Item | Sequences or cases | Renders |
| --- | --- | --- |
| Properties 1 to 6 | 584 lists, 64 pairs, 512 triples, 3,208 permutations | 0 |
| Property 7 | at most 930 states | 0 |
| Property 8 | a few hundred keys × 2 Languages | 0 |
| Properties 9, 10, 11 | dozens of ids, about 36 engine calls, about 24 engine calls | 0 |
| Property 12 | 12 listed strings plus 200 seeded strings | 0 |
| Property 13 | 36 + 64 inputs plus 4 broken lists | 0 |
| Property 14 | 64 or 128 sequences | 64 or 128 (practise circuit only) |

## Steering updates

None are needed.

- `product.md` already lists the deep link (Differences, item 1).
- `tech.md` and `structure.md` already name `apps/physics`, its content folders, and the `/tests` rule.
- The one root file change is the `typecheck` script in `package.json`: `tsc --noEmit -p skeleton && tsc --noEmit -p skeleton/src/ui && tsc --noEmit -p apps/physics && tsc --noEmit -p tests`. This is code, not a steering file.

## Open questions

None.
