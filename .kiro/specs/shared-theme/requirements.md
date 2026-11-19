# Requirements Document

## Introduction

This spec adds a shared Halloween look and two teaching decorations to `/skeleton`. Both apps use them. The apps only import them.

The look is one new stylesheet, `skeleton/theme.css`. It draws a page background, a centred content column, a pale moon, two cobwebs, a faint mist and a few slow bats. All artwork is original inline SVG used as CSS background images.

The two teaching decorations are small additions to the shared Practise_Panel. A row of candles shows the wrong tries used against the Budget. A ghost beside each shown hint becomes clearer as the Hint_Level rises. Both are decorative, hold no text and are hidden from assistive technology.

### What the inspection of the existing code found

These facts shape the requirements. They come from reading `skeleton/src/ui`, `ui.css`, `physics.css`, the Practise_Panel and the tests.

- **Hint level.** The Practise_Panel already reads the Hint_Level itself. `ActivePanel` in `practise-panel.tsx` holds it as `s.hintLevel` and passes it to `FeedbackPanel` in `practise-parts.tsx` as the prop `hintLevel`. The Feedback_Panel already uses it for the visible "level" text. The Ghost needs no new exposure and no new prop. The smallest change is to render the Ghost inside the existing hint paragraph of `FeedbackPanel`, using the `hintLevel` prop it already has. App code does not read the Hint_Level.
- **Budget.** `ActivePanel` also holds `s.budget` and `s.budgetRemaining`. The Candle_Row needs no new data. Wrong_Tries_Used equals `s.budget - s.budgetRemaining`.
- **Budget text node.** An existing test requires the `.hh-budget` paragraph to have exactly one child node. The Candle_Row is therefore a sibling after the Budget_Display, never a child of it.
- **No svg elements.** Existing physics tests require every `<svg>` in the app to have `role="img"` and an accessible name, and the practise area already holds the circuit `<svg>`. The Candles and the Ghost are therefore drawn as CSS background SVG on empty elements, never as `<svg>` elements. An existing accessibility test also requires every `.hh-icon` to have a text sibling, so the new elements do not use the class `hh-icon`.
- **Exports are pinned.** `tests/ui-entry.test.ts` requires `skeleton/package.json` `exports` to hold exactly three mappings, and requires `skeleton/react` to export exactly eleven runtime names. So the new code adds no package export and no `index.ts` export. The Candle_Row and the Ghost are internal components.
- **The theme file cannot be a package export.** Because exports are pinned, `skeleton/theme.css` cannot be added to `exports`. `tests/physics/app-source.test.ts` reports any import in the physics app that leaves the app folder, so a relative import of `../../../skeleton/theme.css` would also fail. The only route that changes no existing test is to import the specifier `skeleton/theme.css` in `apps/physics/src/main.tsx` and resolve it with an alias in `apps/physics/vite.config.ts`. Requirement 8 stops the work if the alias fails.
- **Phase headings.** The phase headings carry no phase-specific class or attribute, so this spec adds no per-phase heading decoration.
- **Trade checker.** `apps/trade-checker` does not exist yet. Only the Physics_App is wired in this spec.
- **Forbidden_Terms.** `scanForbiddenTerms` runs on every `.ts` and `.tsx` file under `skeleton/src/ui`, comments and strings included. New `.tsx` code, including comments and class names, must avoid the terms as substrings. Examples to avoid: `highlight`, `dimension`, `colour`. `theme.css` is outside the scanned folder, but it follows the same rule for class names and comments, except that CSS property names such as `color` and `background-color` are unavoidable.
- **Practise layout today.** `physics.css` sets `.hh-physics-practise` to `display: block`, and `.hh-circuit` has `width: 100%` and `max-width: 30rem`. `ui.css` sets no width on the Practise_Panel. The circuit and the panel currently stack, and this spec does not change that.

### Assumptions

- The palette properties are the `--hh-color-*` properties that `ui.css` and the app stylesheet define on `.hh-root`. `theme.css` reads them with `var(--name, fallback)`. The fallback values match the physics dark palette (see Fallback_Palette).
- The palette properties are defined on `.hh-root`, which is inside `body`. So `html` and `body` cannot read them and always use the fallback values.
- The specifier `skeleton/theme.css` is resolved by an alias in the app's Vite config.
- There are three bats. They cross the top of the window in 60 seconds and repeat.
- Ghost level 1 is drawn at about one third opacity, level 2 at about two thirds, and level 3 at full opacity.

## Glossary

- **Theme_CSS**: The new file `skeleton/theme.css`.
- **Shared_UI**: The React components and CSS in `skeleton/src/ui/`.
- **Engine_Core**: All files in `skeleton/src/` except `react.ts` and the files under `skeleton/src/ui/`.
- **Practise_Panel**: The existing shared component `PractisePanel` exported from `skeleton/react`.
- **Feedback_Panel**: The existing `FeedbackPanel` component in `skeleton/src/ui/practise-parts.tsx`. It renders the shown hint.
- **Budget_Display**: The existing `.hh-budget` paragraph that shows the "tries left" text.
- **Budget**: The Budget setting of the current problem config, as in the `skeleton-engine` spec.
- **Budget_Remaining**: The wrong tries still available in the current problem.
- **Wrong_Tries_Used**: Budget minus Budget_Remaining.
- **Hint_Level**: The number 0 to 3 held in the engine state field `hintLevel`.
- **Candle_Row**: The new decorative row of candles in the Practise_Panel. It is a `div` with the class `hh-candles`.
- **Candle**: One element of the Candle_Row. It is an empty `span` with the class `hh-candle` and exactly one state class: `hh-candle--lit` (flame) or `hh-candle--out` (blown out, smoke wisp, no flame).
- **Ghost**: The new decorative element beside a shown hint. It is an empty `span` with the class `hh-ghost` and exactly one level class: `hh-ghost--1`, `hh-ghost--2` or `hh-ghost--3`.
- **Decoration**: Any element or pseudo-element added by this spec that carries no text: the moon, cobwebs, mist, bats, pumpkin icon, Candle_Row and Ghost.
- **Palette_Properties**: The `--hh-color-*` custom properties.
- **Fallback_Palette**: The fallback values used by Theme_CSS: background `#1a1423`, text `#f5f0e8`, primary orange `#ff9a3c`, focus ring `#ffd23f`.
- **App_Entry**: `apps/physics/src/main.tsx`.
- **Existing_Tests**: Every test file under `tests/` that exists before this spec starts, and `tests/fixtures/ui.ts` and `tests/fixtures/arithmetic.ts`.
- **Protected_Files**: `skeleton/src/ui/ui.css`, the Engine_Core, every Existing_Test, `tests/fixtures/ui.ts` and `tests/fixtures/arithmetic.ts`, and the shared catalogues `skeleton/i18n/en.json` and `skeleton/i18n/bn.json`.
- **Forbidden_Terms**: The case-insensitive regular expression `bulb|light|dim|sound|audio|voltage|resistance|lamp|flicker|glow|colou?r|volume|ohm`, used by the existing scan of `skeleton/src/ui`.
- **Clamp_Test**: The one new unit test that imports the internal Candle_Row and Ghost files by relative path.
- **New_Files**: `skeleton/theme.css`, every new `.tsx` file under `skeleton/src/ui`, and every new test file added by this spec.
- **Implementer**: The developer or agent who carries out the tasks of this spec.

## Requirements

### Requirement 1: Scope limits

**User Story:** As a maintainer, I want the theme work kept inside strict limits, so that nothing built before this spec changes.

#### Acceptance Criteria

1. THE Implementer SHALL leave every Protected_File byte-for-byte unchanged.
2. THE Shared_UI SHALL add no key to the shared catalogues and no entry to `UI_KEYS`.
3. THE Decorations SHALL hold no text: no text node, no `alt`, no `title`, no `aria-label` and no CSS `content` string other than the empty string.
4. THE class name of every Decoration and of every new selector in Theme_CSS SHALL start with `hh-`.
5. THE Decorations SHALL use only original artwork drawn as inline SVG, with no third-party image, font, logo or trademarked character.
6. THE Theme_CSS SHALL contain no `@import`, no `@font-face` and no `url()` that points outside the file, so the stylesheet loads nothing from the network.
7. THE new `.tsx` code in `skeleton/src/ui` SHALL contain no Forbidden_Terms as a substring, in code, comments or strings.
8. THE new `.tsx` code in `skeleton/src/ui` SHALL contain no `style` attribute, no `<svg>` element and no import from React other than the hooks it needs.
9. THE new code SHALL add no dependency to any `package.json`.
10. THE new components SHALL be internal to `skeleton/src/ui` and SHALL add no export to `skeleton/src/ui/index.ts` or to `skeleton/package.json`.
11. THE Theme_CSS SHALL draw every shape in its images with a flat `fill` and/or a flat `stroke`, with `fill-opacity` and `stroke-opacity` for any transparency, and SHALL use no gradient, no `opacity` attribute and no `style` attribute in any image.

### Requirement 2: Page background, content column and form controls

**User Story:** As a learner, I want a dark page that fills my window with a readable centred column, so that the app looks finished on any screen.

#### Acceptance Criteria

1. THE Theme_CSS SHALL give `html` and `body` a background that fills the whole window, using the Fallback_Palette background value, so that no white area shows at any window size.
2. THE Theme_CSS SHALL give `.hh-root` a `min-height` of `100dvh`, declared after a `min-height` of `100vh` as the fallback for browsers without `dvh`.
3. THE Theme_CSS SHALL make the `.hh-root` element the content column: centred, with a maximum width of 48rem and side padding of twice the `--hh-space-unit` value. The `.hh-root` element is the only element with a class that wraps all app content, because the `AppRoot` component renders it and every app screen is its child.
4. THE Theme_CSS SHALL read each Palette_Property with a Fallback_Palette fallback value.
5. THE Theme_CSS SHALL set `accent-color` to the primary palette property, with its fallback, on radio buttons and checkboxes inside `.hh-root`.
6. THE Theme_CSS SHALL give checkboxes inside `.hh-root` a `:focus-visible` outline of at least 3px with an offset of at least 3px, using the focus-ring palette property with its fallback.
7. THE Theme_CSS SHALL contain no rule that removes an outline (`outline: none` or `outline: 0`), so that every focus ring defined by `ui.css` or by an app stays visible.
8. THE Theme_CSS SHALL draw each background Decoration at an opacity no higher than its maximum: moon 0.2, cobwebs 0.2, mist 0.2 and bats 0.4.
9. FOR EACH background Decoration (moon, cobwebs, mist and bats), THE Fallback_Palette text value (`#f5f0e8`) and the Fallback_Palette primary orange value (`#ff9a3c`), each used as text colour, SHALL keep a contrast ratio of at least 4.5 to 1 against the Fallback_Palette background value blended with the lightest fill of that Decoration at its maximum opacity from criterion 8.
10. THE Theme_CSS SHALL draw the bats with the fill `#8a63c7` at a `fill-opacity` of 0.4, so that the bats are visible against the page. A dark fill would be invisible. The bat fill is the lightest bat fill for criterion 9, and every ratio in criterion 9 SHALL stay at least 4.5 to 1 with it.
11. IF reading a Decoration's lightest fill and its opacity from Theme_CSS is too fragile for a test, THEN THE Implementer SHALL replace the automatic check of criterion 9 and criterion 12 with a named line, "Decoration contrast", in the hand check of Requirement 11, and SHALL record that choice in the task. This fallback applies to the whole check of criterion 9, for every background Decoration and for both text colours (the Fallback_Palette text value and `#ff9a3c`).
12. THE bat blend, which is `#8a63c7` at 0.4 over the Fallback_Palette background value `#1a1423`, SHALL keep a contrast ratio of at least 1.5 to 1 against the Fallback_Palette background value, so that the bats are visible against the page. The ratio is (L1 + 0.05) / (L2 + 0.05), where L1 is the relative luminance of the bat blend and L2 is the relative luminance of the background value.

### Requirement 3: Background decorations

**User Story:** As a learner, I want a moon, cobwebs, mist and drifting bats behind the content, so that the app feels like Halloween without getting in the way.

#### Acceptance Criteria

1. THE Theme_CSS SHALL draw the following Decorations as inline SVG background images on pseudo-elements of `.hh-root`: one pale moon, two cobwebs in the top-left and top-right corners, one faint purple mist along the bottom edge, and three bats.
2. THE Theme_CSS SHALL position every background Decoration behind the content of `.hh-root`, so that no Decoration covers any text or control.
3. THE Theme_CSS SHALL set `pointer-events: none` on every pseudo-element that holds a background Decoration.
4. THE Theme_CSS SHALL keep the stacking of `.hh-root` self-contained, so that the Decorations sit above the `.hh-root` background and below its content without a change to `ui.css`.
5. WHERE the window is resized, THE Theme_CSS SHALL keep the cobwebs in the top corners and the mist along the bottom edge of the window.
6. WHILE the Learner has not asked for reduced motion, THE bats SHALL drift slowly across the top of the window, crossing in 60 seconds and repeating.
7. WHILE the media feature `prefers-reduced-motion: reduce` matches, THE Theme_CSS SHALL show the bats with no animation.
8. THE Theme_CSS SHALL use no other animation than the bat drift.

### Requirement 4: Pumpkin icon class

**User Story:** As an app author, I want a small pumpkin icon class, so that I can put a pumpkin before a title.

#### Acceptance Criteria

1. THE Theme_CSS SHALL define a class `hh-pumpkin` that draws a small original pumpkin as an inline SVG background image on its `::before` pseudo-element.
2. THE `hh-pumpkin::before` pseudo-element SHALL have an empty `content`, a size in `em` units so that the icon follows the text size, and `pointer-events: none`.
3. THE class `hh-pumpkin` SHALL leave the text and the element it is applied to unchanged.

### Requirement 5: Try candles

**User Story:** As a learner, I want a row of candles that go out as I use wrong tries, so that I can see how many tries are left at a glance.

#### Acceptance Criteria

1. WHILE the Practise_Panel shows a problem, THE Practise_Panel SHALL render one Candle_Row as a sibling directly after the Budget_Display.
2. THE Candle_Row SHALL have the class `hh-candles` and SHALL contain a number of Candles equal to the Budget value read from the engine state, with no literal number in the source.
3. THE Candle_Row SHALL give the class `hh-candle--out` to a number of Candles equal to Wrong_Tries_Used and the class `hh-candle--lit` to the rest, so that each Candle has the class `hh-candle` and exactly one of the two state classes.
4. THE Candles with the class `hh-candle--out` SHALL be the last Candles of the row, so that the remaining lit Candles stay together at the start.
5. WHEN a new problem starts, THE Candle_Row SHALL show a number of Candles equal to the new problem's Budget, all with the class `hh-candle--lit`.
6. THE Theme_CSS SHALL draw a Candle with the class `hh-candle--out` with a different shape from a Candle with the class `hh-candle--lit`: a smoke wisp and no flame, not only a different colour. THE Theme_CSS SHALL select Candles by these same classes.
7. THE Candle_Row and every Candle SHALL have `aria-hidden="true"`.
8. THE Candle_Row SHALL be a `div` and each Candle SHALL be an empty `span`, with no `<svg>` element and no text.
9. THE Budget_Display text, its element and its single text node SHALL stay unchanged, so that the "tries left" text remains the accessible information.
10. THE Candle_Row code SHALL clamp the blown-out count to the range 0 to the Budget in a function that is exported from the Candle_Row's own file only, so that a Wrong_Tries_Used below 0 or above the Budget never gives a count outside that range.

### Requirement 6: Ghost hints

**User Story:** As a learner, I want a small ghost beside each hint that grows clearer as the hints get stronger, so that I can sense how close the hint is to the answer.

#### Acceptance Criteria

1. WHEN the Feedback_Panel shows a hint, THE Feedback_Panel SHALL render one Ghost inside the existing hint paragraph, before the existing label.
2. THE Feedback_Panel SHALL set the Ghost level from the `hintLevel` prop it already receives, so that no new prop, no new state and no new export is added.
3. THE Ghost SHALL have the class `hh-ghost` and exactly one level class: `hh-ghost--1`, `hh-ghost--2` or `hh-ghost--3`, matching the clamped level.
4. THE Theme_CSS SHALL select the Ghost by these same classes and draw it faintly for `hh-ghost--1`, more clearly for `hh-ghost--2` and fully clearly for `hh-ghost--3`.
5. THE Ghost SHALL have `aria-hidden="true"`, be an empty `span`, and hold no `<svg>` element and no text.
6. THE hint text, the hint label, the level text and every role and attribute of the Feedback_Panel SHALL stay unchanged.
7. THE Ghost SHALL be placed so that the text content of the hint paragraph is identical to its text content before this spec.
8. THE Ghost code SHALL clamp the Ghost level to the range 1 to 3 in a function that is exported from the Ghost's own file only, so that a Hint_Level below 1 or above 3 never gives a level outside that range.
9. THE app code SHALL never read the Hint_Level to draw the Ghost.
10. THE extra Ghost `span` SHALL keep these Existing_Tests passing, all without change except the first, which was edited for the earlier hints. None of them asserts on the children, `firstChild`, `innerHTML` or element count of the hint paragraph, so the stop rule of Requirement 8 does not apply to them:
    - `tests/ui-practise.test.tsx`, "hint texts for levels 1, 2, 3 appear in turn": this test was edited. It now checks that each hint appears in order while the earlier ones stay. It still reads the previous sibling (the label) and the next sibling (the level text) of the `.hh-feedback__text` span. The Ghost goes before the label, so both siblings are unchanged.
    - `tests/ui-practise.test.tsx`, the check that `.hh-feedback__hint` is absent when there is no hint, and the check that the empty `.hh-feedback` region has zero child nodes. The Ghost is rendered only with a hint.
    - `tests/ui-practise.test.tsx`, the property walk that reads `.hh-feedback__level` and `.hh-feedback__text` `textContent`. The Ghost sits in neither element.
    - `tests/ui-language.test.tsx`, the check on the `.hh-feedback` `textContent` after a language switch, and the structure comparison. The Ghost has no text and appears in both languages.
    - `tests/ui-a11y.test.tsx`, "native elements only": `span` is allowed and the Ghost has no role and no `onclick`. Also "no inline style attribute anywhere".
    - `tests/physics/a11y.test.tsx`, the role and `tabindex` scan of every element. The Ghost has neither.

### Requirement 7: Theme import by the apps

**User Story:** As an app author, I want to get the theme with one import line, so that both apps look the same.

#### Acceptance Criteria

1. THE App_Entry SHALL import `skeleton/theme.css` after `skeleton/ui.css` and before `./physics.css`.
2. THE `exports` field of `skeleton/package.json` SHALL stay exactly its three existing mappings.
3. THE import specifier `skeleton/theme.css` SHALL resolve to `skeleton/theme.css` through an alias in `apps/physics/vite.config.ts`.
4. THE Physics_App source files other than the App_Entry SHALL contain no CSS import.
5. WHEN the trade checker app is created, THE trade checker app SHALL use the same import. This spec does not create that app.
6. THE import change SHALL keep these Existing_Tests passing without change. The inspection found that none of them pins the exact list of imports in the App_Entry, so the stop rule of Requirement 8 does not apply to them:
    - `tests/physics/package-wiring.test.ts`, "imports skeleton/ui.css before ./physics.css": it compares the positions of `import "skeleton/ui.css"` and `import "./physics.css"` and still passes with `skeleton/theme.css` between them.
    - `tests/physics/package-wiring.test.ts`, "is the only source file that imports CSS": it skips the App_Entry and checks every other source file.
    - `tests/physics/package-wiring.test.ts`, the `vite.config.ts` checks: the file must contain `base: "./"` and must not contain the words `proxy` or `ssr`. The alias edit keeps `base: "./"` and adds neither word.
    - `tests/physics/app-source.test.ts`: it reports imports that leave the app folder or name `skeleton/src`. The specifier `skeleton/theme.css` does neither.
    - `tests/ui-entry.test.ts`: it pins the three `exports` mappings and the eleven runtime names. Neither changes.

### Requirement 8: Stop rule for existing tests

**User Story:** As a maintainer, I want any conflict with an existing test reported and not hidden, so that I decide how to resolve it.

#### Acceptance Criteria

1. IF any Existing_Test would have to change for the work to pass, THEN THE Implementer SHALL stop the task, change nothing in that test, and state in the task which test, which assertion and why.
2. IF the alias in Requirement 7 criterion 3 fails an Existing_Test or fails to resolve, THEN THE Implementer SHALL stop and report the failure in the task, and SHALL NOT edit `skeleton/package.json` `exports` or any Existing_Test.
3. WHEN the work is complete, THE full test suite SHALL pass with every Existing_Test unchanged, including the Forbidden_Terms scan of `skeleton/src/ui`.

### Requirement 9: Tests for the new pieces

**User Story:** As a maintainer, I want small tests for the new pieces, so that the decorations stay text-free and follow the engine state.

#### Acceptance Criteria

1. THE test suite SHALL include one static test, in a new file, that reads `skeleton/theme.css` and checks all of the following:
    - no `@import`;
    - no `@font-face`;
    - no outline removal (`outline: none` or `outline: 0`);
    - a `prefers-reduced-motion` block exists;
    - every `url()` starts with `data:image/svg+xml`;
    - every class selector starts with `hh-`;
    - no CSS `content` string other than the empty string;
    - no SVG `<text>`, `<title>` or `<desc>` element inside any data URI, checked after percent-decoding the data URI so that `%3Ctext` is caught;
    - no SVG `href`, `xlink:href`, `<script>` or `<foreignObject>` inside any data URI, checked after percent-decoding.
2. THE static test SHALL also render the Candle_Row and the Ghost and check that each has an empty text content and no `<svg>` element.
3. THE test suite SHALL include one jsdom test, in a new file, for the Candle_Row. Using budgets of 3 and 5 with 0, 1 and 2 wrong answers, it SHALL check that the number of elements with the class `hh-candle` equals the Budget and the number with the class `hh-candle--out` equals Wrong_Tries_Used. Each case SHALL have a hand-worked example in a comment.
4. THE jsdom candle test SHALL check that the Candle_Row has `aria-hidden="true"` and that the `.hh-budget` text and its single child node are unchanged.
5. THE test suite SHALL include one jsdom test, in a new file, for the Ghost. Using a budget of 5, it SHALL check that after wrong answers 1, 2 and 3 the Ghost has the class `hh-ghost--1`, `hh-ghost--2` and `hh-ghost--3` in turn, and that the Ghost has `aria-hidden="true"`.
6. THE Clamp_Test SHALL be one small unit test, in a new file, that imports the internal Candle_Row file and the internal Ghost file by relative path from `skeleton/src/ui` and checks the two clamps. For the Candle_Row clamp with a Budget of 5, a Wrong_Tries_Used of -2 gives a count of 0, 3 gives 3 and 7 gives 5. For the Ghost clamp, a Hint_Level of 0 gives level 1, 2 gives 2 and 4 gives 3. Each case SHALL have a hand-worked example in a comment.
7. THE new test files other than the Clamp_Test SHALL import the Shared_UI from `skeleton/react` and the engine from `skeleton`. THE Clamp_Test SHALL be the only test allowed to import the internal files of `skeleton/src/ui`.
8. THE new test files that render SHALL start with the line `// @vitest-environment jsdom`.
9. THE new tests SHALL use the existing helpers in `tests/fixtures/ui.ts` and `tests/fixtures/arithmetic.ts` without editing them.
10. THE test suite SHALL include one contrast test, in a new file, that reads `skeleton/theme.css` with the existing helper `readTextFile` from `tests/helpers/css.ts`, and reads the two background pseudo-element rules. For every shape in their images, it SHALL read `fill` with `fill-opacity` and `stroke` with `stroke-opacity`, skipping a value of `none`. It SHALL check that every opacity is at most 0.4, and that every blend of a fill or stroke over the Fallback_Palette background value keeps a contrast ratio of at least 4.5 to 1 for both the Fallback_Palette text value and `#ff9a3c`. It SHALL also check the bat blend of Requirement 2 criterion 12. It SHALL fail if either pseudo-element rule contains a gradient, `opacity=` or `style=`. The test SHALL include a hand-worked example in a comment.

### Requirement 10: Public-file wording

**User Story:** As a maintainer, I want the shipped files free of planning notes, so that the public repository reads as finished work.

#### Acceptance Criteria

1. THE New_Files SHALL contain no cut-order wording, no finding label, no assumption label, no requirement or task number and no other planning wording, in code or in comments.
2. THE requirements text of this spec SHALL contain no cut-order number, no finding identifier and no assumption identifier. Cross-references to requirement numbers are allowed.

### Requirement 11: Hand check and task order

**User Story:** As the developer, I want a final manual check of the running preview, so that the things jsdom cannot see are confirmed.

#### Acceptance Criteria

1. THE task list SHALL end with one task, a hand check of the running preview, listed for the developer to carry out, with each check as its own line.
2. THE hand-check task SHALL include these checks: no white area at any window size; the content column is centred with side padding; radio buttons and checkboxes are orange; focus rings are visible by keyboard; the moon, cobwebs, mist and bats show and never cover text or controls; the bats are still when the operating system asks for reduced motion; text stays readable on the dark background; the candle count equals the Budget and a blown-out candle has a smoke wisp and no flame; the ghost is faint, clearer and fully clear for hints 1, 2 and 3; the pumpkin class shows before a title; and both English and Bengali show the same decorations.
3. THE task list SHALL order the work as: core theme first, then candles, then ghost fade, then bats, then the hand check.
4. THE Implementer SHALL run tests in PowerShell with `npm test`, which runs the typecheck and then the tests, and SHALL NOT use watch mode.
