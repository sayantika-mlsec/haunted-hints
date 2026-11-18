# Design Document

## Overview

This design adds one stylesheet, `skeleton/theme.css`, and two small internal components in `skeleton/src/ui`. Both apps get the look by importing the stylesheet. The Physics app is the only app wired now.

- **Theme_CSS** draws the page background, the centred column (`.hh-root`), a moon, two cobwebs, a mist and three bats, plus the `hh-pumpkin` icon class and the Candle and Ghost drawings. Every drawing is an original inline SVG used as a CSS background image through a `data:image/svg+xml` URL.
- **CandleRow** is a `div.hh-candles` of empty `span.hh-candle` elements. It shows the wrong tries used against the Budget.
- **HintGhost** is an empty `span.hh-ghost` placed in the existing hint paragraph. Its level class follows the `hintLevel` prop that `FeedbackPanel` already receives.

Nothing is added to `UI_KEYS`, the catalogues, `skeleton/package.json` `exports`, `index.ts` or any `package.json`. `ui.css`, the Engine_Core and every Existing_Test stay unchanged.

### Findings from reading the existing files

| File | What it contains | Effect on this design |
|---|---|---|
| `skeleton/src/ui/ui.css` | `.hh-root` block with fifteen palette properties (light values), `background`, `color`, `font-family`, `font-size`. One focus rule `.hh-root :is(button, input, select, [tabindex="-1"]):focus-visible`. No `max-width`, `padding`, `overflow`, `isolation`, `position`, `z-index`. No `html`, `body`, `::before`, `::after`, `@media` or animation rule. | No conflict. Theme_CSS may set the column, the stacking and the pseudo-elements on `.hh-root` without overriding anything. |
| `apps/physics/src/physics.css` | `.hh-root` block that redefines the palette with dark values (`#1a1423` background, `#f5f0e8` text, `#ff9a3c` primary, `#ffd23f` focus ring), then `background`, `color`, `font-family`, `font-size`. A radio-button focus rule. `max-width: 30rem` only on `.hh-circuit`. `padding` only on inner boxes. One `@media (prefers-reduced-motion: reduce)` block and one keyframes animation, both for the flicker. No `.hh-root::before`, `.hh-root::after`, `overflow`, `isolation`, `position` or `z-index`. | No conflict. `.hh-root` has no pseudo-element rule yet, so both are free. The app stylesheet loads after Theme_CSS and sets `background` on `.hh-root`. That background is opaque, which drives the stacking rule below. |
| `apps/physics/index.html` | `body` contains only `#root`. No inline style. | Theme_CSS sets `html`/`body` background and `body` margin, so no white shows. |
| `skeleton/src/ui/app-root.tsx` | `AppRoot` renders one `div.hh-root` around all children. | `.hh-root` is the column. |
| `practise-parts.tsx` | `BudgetDisplay` is a `p.hh-budget` with one text node. `FeedbackPanel` renders `p.hh-feedback__hint` with label span, text span and level span, with a `" "` between them. It already receives `hintLevel`. | The Ghost goes first inside that paragraph. The Candle_Row goes after `BudgetDisplay`. |
| `practise-panel.tsx` | `ActivePanel` holds `s.budget`, `s.budgetRemaining`, `s.hintLevel`. `BudgetDisplay` is the first child after the `h2`. | Wrong_Tries_Used is `s.budget - s.budgetRemaining`. No new state. |
| `apps/physics/vite.config.ts` | `export default defineConfig({ base: "./" });` | Gets an alias, see the Vite section. |
| `tests/ui-source-rules.test.ts` | Walks every file under `skeleton/src/ui` (so new files are scanned automatically) for banned calls, Forbidden_Terms, `style=` and `ui.` string literals that are not in `UI_KEYS`. | New `.tsx` files must pass all four with no change to the test. |

Conflicts found: none in `ui.css` or `physics.css`. The one watch point is that `physics.css` paints an opaque background on `.hh-root`, which would hide a negative-`z-index` pseudo-element unless `.hh-root` forms its own stacking context. Theme_CSS does that with `isolation: isolate`.

## Architecture

```mermaid
flowchart LR
  main["apps/physics/src/main.tsx"] -->|"import skeleton/ui.css"| ui["ui.css"]
  main -->|"import skeleton/theme.css (alias)"| theme["skeleton/theme.css"]
  main -->|"import ./physics.css"| phys["physics.css"]
  panel["practise-panel.tsx"] --> candles["candle-row.tsx"]
  parts["practise-parts.tsx"] --> ghost["hint-ghost.tsx"]
  candles -. "classes hh-candle*" .-> theme
  ghost -. "classes hh-ghost*" .-> theme
```

Import order is `ui.css`, then `theme.css`, then `physics.css`. Theme_CSS only adds properties that neither of the others sets, so order does not change any existing value. Because `physics.css` loads last, its `.hh-root` background and palette win, as they do today.

### Layer map of `.hh-root`

```
.hh-root            isolation: isolate  (own stacking context, paints its own background first)
 ├─ ::before        fixed, z-index -1, layered backgrounds: moon, web left, web right, mist
 ├─ ::after         fixed, z-index -1, bats, moved with transform
 └─ content         in-flow blocks, painted above both pseudo-elements
```

`.hh-root` has only two pseudo-elements, so four decorations share `::before` as layered backgrounds and the bats use `::after`.

### Stacking rule (no edit to `ui.css`)

`.hh-root` gets `isolation: isolate`. Inside that stacking context the paint order is: the root's own background, then children with a negative `z-index`, then in-flow content. Both pseudo-elements use `z-index: -1`, so they paint above the opaque root background and below every block of content. Without `isolation`, a negative `z-index` would fall behind the root background and disappear. Isolation sets no layout property and does not clip, so it cannot conflict with any existing rule. `position: fixed` boxes do not add to the scrollable overflow of the page, so a bat that moves outside the window never creates a scrollbar and no `overflow` rule is needed. Each pseudo-element also gets `pointer-events: none`.

## Components and Interfaces

### Theme_CSS (`skeleton/theme.css`)

Illustrative shape. SVG payloads are shortened and shown unencoded. In the file they are percent-encoded in each `url("data:image/svg+xml,...")`.

```css
html,
body {
  margin: 0;
  background: var(--hh-color-background, #1a1423);
}

.hh-root {
  box-sizing: border-box;
  min-height: 100vh;
  min-height: 100dvh;
  max-width: 48rem;
  margin-inline: auto;
  padding-inline: calc(var(--hh-space-unit, 0.5rem) * 2);
  isolation: isolate;
}

.hh-root input[type="radio"],
.hh-root input[type="checkbox"] {
  accent-color: var(--hh-color-primary, #ff9a3c);
}
.hh-root input[type="checkbox"]:focus-visible {
  outline: 3px solid var(--hh-color-focus-ring, #ffd23f);
  outline-offset: 3px;
}

.hh-root::before {
  content: "";
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background-image: url("data:image/svg+xml,...moon..."),
    url("data:image/svg+xml,...web-left..."),
    url("data:image/svg+xml,...web-right..."),
    url("data:image/svg+xml,...mist...");
  background-repeat: no-repeat, no-repeat, no-repeat, repeat-x;
  background-position: right 8% top 5%, left top, right top, left bottom;
  background-size: 6rem 6rem, 9rem 9rem, 9rem 9rem, 24rem 8rem;
}

.hh-root::after {
  content: "";
  position: fixed;
  top: 1.5rem;
  left: 0;
  width: 14rem;
  height: 3rem;
  z-index: -1;
  pointer-events: none;
  background-image: url("data:image/svg+xml,...bat..."),
    url("data:image/svg+xml,...bat..."),
    url("data:image/svg+xml,...bat...");
  background-repeat: no-repeat;
  background-position: left center, center top, right bottom;
  background-size: 3rem 1.5rem;
  animation: hh-bats-drift 60s linear infinite;
}

@keyframes hh-bats-drift {
  from { transform: translateX(-14rem); }
  to { transform: translateX(100vw); }
}

@media (prefers-reduced-motion: reduce) {
  .hh-root::after {
    animation: none;
    transform: translateX(calc(50vw - 7rem));
  }
}
```

Notes on the choices:

- The colour fallbacks are written as `var(--hh-color-text, #f5f0e8)` and so on. `html` and `body` sit outside `.hh-root`, so they cannot read the palette and always use the fallback. This is why the fallback background is the physics dark value.
- The bats move with `transform` on the `::after` box. The three bat images keep fixed `background-position` values inside the box, so the three bats travel together. `background-position` is never animated, which keeps the drift on the compositor and out of layout.
- The cobwebs stay in the top corners and the mist stays on the bottom edge on resize because the `::before` box is `fixed` with `inset: 0` and the layers use corner positions.
- The only animation is `hh-bats-drift`. The reduced-motion block removes it and parks the bats near the middle of the top edge.
- No `outline: none`, no `@import`, no `@font-face`, and every `url()` is a `data:image/svg+xml` URL.

Candle, Ghost and pumpkin rules in the same file:

```css
.hh-candles { display: flex; gap: var(--hh-space-unit, 0.5rem); margin: var(--hh-space-unit, 0.5rem) 0; }
.hh-candle { display: block; width: 1.25rem; height: 2.25rem; background-repeat: no-repeat; background-size: contain; }
.hh-candle--lit { background-image: url("data:image/svg+xml,...body and flame..."); }
.hh-candle--out { background-image: url("data:image/svg+xml,...body and smoke wisp, no flame..."); }

.hh-ghost { display: inline-block; width: 1.25rem; height: 1.25rem; margin-inline-end: var(--hh-space-unit, 0.5rem);
  vertical-align: middle; background-repeat: no-repeat; background-size: contain; }
.hh-ghost--1 { background-image: url("data:image/svg+xml,...fill-opacity 0.33..."); }
.hh-ghost--2 { background-image: url("data:image/svg+xml,...fill-opacity 0.66..."); }
.hh-ghost--3 { background-image: url("data:image/svg+xml,...fill-opacity 1..."); }

.hh-pumpkin::before { content: ""; display: inline-block; width: 1.1em; height: 1.1em;
  margin-inline-end: 0.3em; vertical-align: -0.15em; pointer-events: none;
  background: url("data:image/svg+xml,...pumpkin...") no-repeat center / contain; }
```

A lit candle and a blown-out candle differ in shape: the lit image has a flame path, the blown-out image has a wavy wisp path and no flame. The Ghost steps differ only in `fill-opacity` inside the SVG.

### Artwork rule

Every shape in the Theme_CSS images uses a flat `fill` and/or a flat `stroke`, with `fill-opacity` and `stroke-opacity` for transparency. There is no gradient, no `opacity` attribute and no `style` attribute in any image. A shape that is only a line (the cobwebs) uses `stroke` with `fill="none"`.

### Per-decoration opacity

Opacity is set as `fill-opacity` or `stroke-opacity` on the shapes inside each SVG, never as `opacity` on the pseudo-element. Each layer therefore keeps its own maximum, which the four maxima require: moon 0.2, cobwebs 0.2, mist 0.2, bats 0.4. An `opacity` on `::before` would apply one value to all four layers.

### Contrast of each decoration

Fallback values used (equal to the Fallback_Palette): background `#1a1423` = (26, 20, 35), text `#f5f0e8` = (245, 240, 232), primary orange `#ff9a3c` = (255, 154, 60). Both text colours are checked on every decoration.

Method for each decoration: blend in sRGB, `result = bg × (1 − a) + fill × a` per channel, where `a` is the decoration's maximum `fill-opacity`. Convert each channel `c` to `c/255`, then to linear light: `c/12.92` when `c/255` is 0.04045 or less, otherwise `((c/255 + 0.055) / 1.055)^2.4`. Luminance `L = 0.2126 R + 0.7152 G + 0.0722 B`. Contrast `= (L1 + 0.05) / (L2 + 0.05)`, with L1 the lighter luminance (the text, in every row below).

Text luminances:

- Fallback text `#f5f0e8`: linear channels 0.91310, 0.87137, 0.80695, so `L = 0.2126 × 0.91310 + 0.7152 × 0.87137 + 0.0722 × 0.80695 = 0.19411 + 0.62320 + 0.05826 = 0.87559`. L1 + 0.05 = **0.92559**.
- Primary orange `#ff9a3c`: linear channels 1.00000, 0.32314, 0.04519, so `L = 0.2126 × 1.00000 + 0.7152 × 0.32314 + 0.0722 × 0.04519 = 0.21260 + 0.23111 + 0.00326 = 0.44697`. L1 + 0.05 = **0.49697**.

Background alone (for reference): linear 0.010329, 0.006995, 0.016807 give `L = 0.008413`. Text contrast 15.85, orange contrast 8.51.

Blends (lightest fill at its maximum fill-opacity over `#1a1423`):

| Decoration | Lightest fill | Max fill-opacity | Blend, per channel (R, G, B) | Linear R, G, B | L of blend |
|---|---|---|---|---|---|
| Moon | `#f3e9c6` (243, 233, 198) | 0.2 | 26×0.8+243×0.2 = 69.4; 20×0.8+233×0.2 = 62.6; 35×0.8+198×0.2 = 67.6 | 0.06020, 0.04909, 0.05713 | 0.012799 + 0.035110 + 0.004125 = 0.05203 |
| Cobwebs (stroke) | stroke `#d8cce8` (216, 204, 232) | stroke-opacity 0.2 | 26×0.8+216×0.2 = 64.0; 20×0.8+204×0.2 = 56.8; 35×0.8+232×0.2 = 74.4 | 0.05127, 0.04064, 0.06923 | 0.010900 + 0.029064 + 0.004999 = 0.04496 |
| Mist | `#8a63c7` (138, 99, 199) | 0.2 | 26×0.8+138×0.2 = 48.4; 20×0.8+99×0.2 = 35.8; 35×0.8+199×0.2 = 67.8 | 0.03002, 0.01747, 0.05747 | 0.006382 + 0.012494 + 0.004149 = 0.02303 |
| Bats | `#8a63c7` (138, 99, 199) | 0.4 | 26×0.6+138×0.4 = 70.8; 20×0.6+99×0.4 = 51.6; 35×0.6+199×0.4 = 100.6 | 0.06266, 0.03384, 0.12905 | 0.013321 + 0.024203 + 0.009317 = 0.04684 |

Linearisation of the bat blend, channel by channel: R 70.8 / 255 = 0.27765, then ((0.27765 + 0.055) / 1.055)^2.4 = 0.31531^2.4 = 0.06266. G 51.6 / 255 = 0.20235, then (0.25735 / 1.055)^2.4 = 0.24394^2.4 = 0.03384. B 100.6 / 255 = 0.39451, then (0.44951 / 1.055)^2.4 = 0.42608^2.4 = 0.12905. All three channels are above 0.04045, so the power branch applies.

Contrast ratios, `(L1 + 0.05) / (L_blend + 0.05)`:

| Decoration | Text `#f5f0e8`: 0.92559 / (L + 0.05) | Ratio | Orange `#ff9a3c`: 0.49697 / (L + 0.05) | Ratio |
|---|---|---|---|---|
| Moon | 0.92559 / 0.10203 | **9.07** | 0.49697 / 0.10203 | **4.87** |
| Cobwebs (stroke) | 0.92559 / 0.09496 | **9.75** | 0.49697 / 0.09496 | **5.23** |
| Mist | 0.92559 / 0.07303 | **12.67** | 0.49697 / 0.07303 | **6.81** |
| Bats | 0.92559 / 0.09684 | **9.56** | 0.49697 / 0.09684 | **5.13** |

Every one of the eight ratios is at least 4.5 to 1.

#### Bat visibility against the page (criterion 12)

The bats must also be visible against the page itself. Here the pair is the bat blend and the background, and the threshold is 1.5 to 1, not 4.5 to 1. The bat blend is the lighter of the two, so L1 = 0.04684 and L2 = 0.008413 (the background luminance above).

Ratio = (0.04684 + 0.05) / (0.008413 + 0.05) = 0.09684 / 0.058413 = **1.66**. This is at least 1.5, so the bats pass, with a margin of 0.16.

A ratio of 4.5 to 1 is not reachable for this pair with this fill and opacity. A blend can never be lighter than its fill, so the best case is the fill at full opacity. `#8a63c7` has linear channels 0.25415, 0.12474, 0.57116 and `L = 0.05403 + 0.08921 + 0.04124 = 0.18448`, which against the background gives (0.18448 + 0.05) / 0.058413 = 4.01. Even a fully opaque bat is below 4.5, and at 0.4 the blend sits much closer to the background, which is why the figure is 1.66. The bats are meant to be faint, so 1.5 is the threshold used for this pair. No change to a fill or to a maximum opacity is needed. The tightest case is orange text on the moon blend at 4.87, a margin of 0.37. The moon is the lightest fill, so it is the one to watch: raising the moon's maximum opacity above 0.2 would reduce this margin. At the old moon maximum of 0.25 the same arithmetic gives L 0.0704 and an orange ratio of 4.13, below 4.5, so the lower cap of 0.2 is what keeps this pair passing. The requirement caps the moon at 0.2, so the cap stays safe. The bat fill is lighter than the background, so the bat blend lowers the text contrast below the plain background figures (text 15.85, orange 8.51), to 9.56 and 5.13. Real text usually sits on an opaque surface (`.hh-screen`, `.hh-practise`), which is darker than any of these blends, so these are worst cases. Rounding: figures are worked to four or five digits and shown to two decimals, and the smallest margin (0.37) is far larger than any rounding error.
### Column

The element is `.hh-root`: `max-width: 48rem`, centred with `margin-inline: auto`, side padding `calc(var(--hh-space-unit, 0.5rem) * 2)`, `box-sizing: border-box` so the padding sits inside the `100dvh` minimum height. The circuit (`.hh-circuit`, `width: 100%`, `max-width: 30rem`) and the Practise_Panel keep stacking as today, because `physics.css` sets `.hh-physics-practise` to `display: block` and Theme_CSS adds no layout to either.

### CandleRow (`skeleton/src/ui/candle-row.tsx`)

```tsx
// Keeps the blown-out count between 0 and the budget.
export function boundBlownOut(used: number, budget: number): number {
  return Math.min(Math.max(used, 0), Math.max(budget, 0));
}

export function CandleRow({ budget, used }: { budget: number; used: number }) {
  const out = boundBlownOut(used, budget);
  const lit = Math.max(budget, 0) - out;
  return (
    <div className="hh-candles" aria-hidden="true">
      {Array.from({ length: lit + out }, (_, i) => (
        <span key={i} className={i < lit ? "hh-candle hh-candle--lit" : "hh-candle hh-candle--out"} />
      ))}
    </div>
  );
}
```

Placement in `practise-panel.tsx`, directly after the Budget_Display: `<CandleRow budget={s.budget} used={s.budget - s.budgetRemaining} />`. The count comes from `s.budget`, so no number is written in the source. The blown-out candles are the last ones because indexes from `lit` upward are `out`. The row is a sibling of the `p.hh-budget`, whose single text node is untouched. A new problem passes a new `budget` and `used = 0`, so every candle is lit.

### HintGhost (`skeleton/src/ui/hint-ghost.tsx`)

```tsx
// Keeps the ghost level between 1 and 3.
export function boundGhostLevel(hintLevel: number): number {
  return Math.min(Math.max(Math.trunc(hintLevel), 1), 3);
}

export function HintGhost({ hintLevel }: { hintLevel: number }) {
  return <span className={`hh-ghost hh-ghost--${boundGhostLevel(hintLevel)}`} aria-hidden="true" />;
}
```

In `FeedbackPanel` the span is the first child of `p.hh-feedback__hint`, before the label span: `<HintGhost hintLevel={hintLevel} />`. It adds no text and no whitespace, so the paragraph text is unchanged, and the label's previous-sibling and level text's next-sibling relationships that existing tests read are unchanged. Only the Shared_UI reads the hint level; app code never does.

Both component files import only from `react` where needed (neither needs it), and neither is re-exported from `index.ts`. The helper names `boundBlownOut` and `boundGhostLevel` are exported from their own files only.

### Wording that avoids Forbidden_Terms

The scan is a case-insensitive substring match on raw text, comments and strings included, on every `.ts` and `.tsx` file under `skeleton/src/ui`. The expression is `bulb|light|dim|sound|audio|voltage|resistance|lamp|flicker|glow|colou?r|volume|ohm`.

| Substring | Words that contain it (do not write) | Safe wording |
|---|---|---|
| `light` | highlight, slightly, flight, delight, lighter, lightly, enlighten, sunlight, plight | "a little", "somewhat", "pale", "lit" (the word `lit` is safe), "stands out", "marked" |
| `dim` | dimension, dimmed, dimmer, sediment, dimly | "size", "faded", "weaker", "fainter" |
| `lamp` | clamp, clamped, lamp | "bound", "limit", "keep between" (this is why the helpers are `boundBlownOut` and `boundGhostLevel`, not "clamp") |
| `glow` | glow, glowing | "shine", "halo" (check each word before use) |
| `colou?r` | color, colour, colorful | "hue", "shade", "fill" |
| `bulb`, `flicker`, `sound`, `audio`, `volume`, `voltage`, `resistance`, `ohm` | the words themselves, and "resound", "Ohm" | not needed in this feature; avoid |

Class names `hh-candles`, `hh-candle`, `hh-candle--lit`, `hh-candle--out`, `hh-ghost`, `hh-ghost--1` to `--3` contain none of the substrings. The same applies to prop names `budget`, `used`, `hintLevel`. Comments in the new `.tsx` files describe behaviour only (for example "Keeps the blown-out count between 0 and the budget."). They contain no `style` attribute, no `<svg>` element, no `ui.` string literal, no planning wording, no requirement or task numbers and no label such as a finding, assumption or cut-order tag.

`theme.css` is outside the scanned folder. Its class names and comments follow the same word rules. The property names `background-color`, `accent-color` and the `color` property are unavoidable and allowed there.

### Vite alias (`apps/physics/vite.config.ts`)

```ts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  resolve: {
    alias: {
      "skeleton/theme.css": fileURLToPath(new URL("../../skeleton/theme.css", import.meta.url)),
    },
  },
});
```

Why this route: `skeleton/package.json` `exports` is pinned to three mappings by `tests/ui-entry.test.ts`, and `tests/physics/app-source.test.ts` rejects a relative import that leaves the app folder. An alias keeps the import specifier `skeleton/theme.css` and changes neither test's subject. Consistency with `tests/physics/package-wiring.test.ts`: the file still contains `base: "./"`; it contains neither `proxy` nor the word `ssr` (the identifiers used are `fileURLToPath`, `resolve`, `alias`, which do not match `\bssr\b` or `proxy`). `vite.config.ts` is outside the `apps/physics/tsconfig.json` include list (`src`, `problems`, `i18n/*.json`), so the Node import needs no type change. `main.tsx` gains one line between the two existing CSS imports:

```ts
import "skeleton/ui.css";
import "skeleton/theme.css";
import "./physics.css";
```

The existing wiring test only compares the positions of the first and last of these lines, so it still passes. If the alias fails to resolve or fails an Existing_Test, the work stops and is reported, with no edit to `exports` or to any test.

The tests never bundle `main.tsx`, so a green `npm test` does not prove the alias. After `npm test` is green, task 1.1 runs `npm run build` in `apps/physics` (PowerShell), confirms it succeeds, and confirms the built CSS in the build output contains `hh-pumpkin`. Only the build proves the alias. If the build fails, the same stop rule applies.

## Data Models

There is no new engine data. The two components take plain numbers read from the existing engine state.

| Name | Type | Source |
|---|---|---|
| `budget` | integer 0 or more | `s.budget` in `ActivePanel` |
| `used` | integer, any | `s.budget - s.budgetRemaining`, bounded by `boundBlownOut` |
| `hintLevel` | integer, any | `s.hintLevel`, bounded by `boundGhostLevel` |

DOM hooks (the stable contract between the components and Theme_CSS):

| Element | Classes | Attributes |
|---|---|---|
| Candle_Row | `hh-candles` | `aria-hidden="true"` |
| Candle | `hh-candle` plus one of `hh-candle--lit`, `hh-candle--out` | none, no children |
| Ghost | `hh-ghost` plus one of `hh-ghost--1`, `hh-ghost--2`, `hh-ghost--3` | `aria-hidden="true"`, no children |

Both decorations carry no text, no `title`, no `alt` and no `aria-label`.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The repository has no generator library and no dependency may be added. Its existing practice is exhaustive grids and a small seeded generator in `tests/fixtures`. Each property below is implemented as one test that loops over a fixed grid (for example budgets 0 to 8 and used counts from -3 to budget + 3) with at least 100 cases where the domain allows it.

Reflection on the list: the prework listed separate items for candle counts, order and state classes (5.2 to 5.5). They are merged into Property 1. Text-free, hidden and unchanged-text checks for candles and ghost (5.7 to 5.9, 6.5, 6.7) are merged into Property 2. The two bounds stay separate because they are different functions with different ranges.

### Property 1: Candle row mirrors the budget and tries used

For any budget from 1 to 8 and any number of wrong tries used from 0 to the budget, the row has exactly `budget` elements with class `hh-candle`, exactly `used` of them have `hh-candle--out`, the rest have `hh-candle--lit`, each has exactly one of the two state classes, and every `hh-candle--out` element comes after every `hh-candle--lit` element.

**Validates: Requirements 5.2, 5.3, 5.4, 5.5**

### Property 2: Decorations hold no text and are hidden, and the visible text is unchanged

For any rendered Candle_Row and any rendered hint paragraph, every `hh-candle`, `hh-candles` and `hh-ghost` element has empty text content, contains no `svg` element, and the row and the ghost have `aria-hidden="true"`. The `.hh-budget` paragraph still has exactly one child node, and the text content of the hint paragraph equals its label, hint text and level text joined by single spaces.

**Validates: Requirements 5.7, 5.8, 5.9, 6.5, 6.7**

### Property 3: Blown-out count is always within range

For any budget from 0 to 8 and any integer `used` from -3 to budget + 3, `boundBlownOut(used, budget)` is between 0 and the budget, and equals `used` whenever `used` is already between 0 and the budget.

**Validates: Requirements 5.10**

### Property 4: Ghost level is always 1 to 3 and matches the hint level

For any integer hint level from -2 to 6, `boundGhostLevel` returns 1, 2 or 3 and equals the hint level whenever the level is 1, 2 or 3. For any rendered hint at level 1, 2 or 3, the Ghost has exactly one level class and it matches.

**Validates: Requirements 6.2, 6.3, 6.8**

### Property 5: Every background fill and stroke keeps the text readable

For any `fill` with its `fill-opacity`, and any `stroke` with its `stroke-opacity`, found in the SVG images of the `.hh-root::before` and `.hh-root::after` rules (a value of `none` is skipped, and a missing opacity counts as 1), the opacity is at most 0.4, and blending the colour at that opacity over the fallback background `#1a1423` gives a contrast ratio of at least 4.5 to 1 against both the fallback text `#f5f0e8` and the primary orange `#ff9a3c`. Each bat blend, using the fill and opacity read from the `.hh-root::after` rule (currently `#8a63c7` at 0.4), also keeps a ratio of at least 1.5 to 1 against `#1a1423`. For any image in those two rules, there is no gradient, no `opacity=` and no `style=`.

**Validates: Requirements 1.11, 2.8, 2.9, 2.10, 2.12, 9.10**

### Property 6: Every image in Theme_CSS is self-contained and text-free

For any `url()` in `theme.css`, it starts with `data:image/svg+xml`. For any such image, after percent-decoding, it contains no `<text`, `<title`, `<desc`, `href`, `xlink:href`, `<script` or `<foreignObject`. For any class selector in the file, it starts with `hh-`. For any `content` declaration, the value is the empty string.

**Validates: Requirements 1.3, 1.4, 1.5, 1.6, 9.1**

## Error Handling

- **Used above the budget or below zero:** `boundBlownOut` returns a value inside 0 to budget, so the row never has a negative or surplus count.
- **Hint level outside 1 to 3:** `boundGhostLevel` returns the nearest valid level. A level of 0 never renders a Ghost because the Ghost is only rendered with a hint, but the bound still covers it.
- **Budget of 0 or negative:** the row renders no candles.
- **`dvh` not supported:** the earlier `min-height: 100vh` declaration applies.
- **CSS custom property missing:** every `var()` carries a fallback from the Fallback_Palette.
- **Reduced motion:** the bats stop and are parked. No other animation exists.
- **Alias does not resolve:** the build fails at import time. This is reported and the work stops, as the stop rule requires.
- **Existing test would need a change:** stop, change nothing in it, and report the test, assertion and reason.

## Testing Strategy

Property-based testing applies to the two bounds, the candle mapping and the contrast and data-URI checks, because they are pure functions or loops over parsed text with input that varies. It does not apply to layout, animation, stacking or rendering of pixels, so those get static text checks and a hand check. No library is added, so properties use fixed grids as described above. Each property test carries a comment naming its design property: `Feature: shared-theme, Property N: <text>`, with the hand-worked example in a comment where numbers are involved.

New test files, with the first line `// @vitest-environment jsdom` where they render:

| File (planned name) | Contents | Imports |
|---|---|---|
| `tests/theme-static.test.tsx` | Properties 2 (text-free part for a rendered row and a rendered ghost) and 6. Checks on `theme.css` text: no `@import`, no `@font-face`, no `outline: none` or `outline: 0`, a `prefers-reduced-motion` block exists, every `url()` is `data:image/svg+xml`, every class selector starts with `hh-`, empty `content` only, no `<text>`, `<title>`, `<desc>`, `href`, `xlink:href`, `<script>`, `<foreignObject>` after percent-decoding, one `@keyframes` rule, three distinct ghost images with rising `fill-opacity`, different candle images for lit and out. | `skeleton/react`, `skeleton` |
| `tests/theme-contrast.test.ts` | Property 5. Reads `theme.css` with the existing helper `readTextFile` from `tests/helpers/css.ts`, extracts the two pseudo-element rules, decodes each image, and fails if either rule contains a gradient, `opacity=` or `style=`. For every shape it reads `fill` with `fill-opacity` and `stroke` with `stroke-opacity`, skipping `none`. It asserts that every opacity is at most 0.4, blends each colour over `#1a1423`, and asserts a contrast of at least 4.5 to 1 for both `#f5f0e8` and `#ff9a3c`. It also reads the bat fills and opacities from the `.hh-root::after` rule and asserts each bat blend is at least 1.5 to 1 against `#1a1423`; the test holds no constant for the fill or opacity values, only the 1.5 threshold and the background. There is no per-decoration maximum check. The worked arithmetic from this design sits in a comment, for example moon at 0.2: blend (69.4, 62.6, 67.6), L 0.05203, text 9.07 and orange 4.87; bats at 0.4: blend (70.8, 51.6, 100.6), L 0.04684, text 9.56, orange 5.13, against the page 1.66. If reading fills from the file proves too fragile, the whole check (every decoration, both text colours) is replaced by a hand-check line named "Decoration contrast", and the choice is recorded in the task. | node file read only |
| `tests/theme-candles.test.tsx` | Property 1 and the budget-text part of Property 2. Budgets 3 and 5 with 0, 1, 2 wrong answers through the engine, using the wrong submission documented in `tests/fixtures/ui.ts`. Checks the candle counts, `aria-hidden="true"`, and that `.hh-budget` text and its single child node are unchanged. Hand-worked example per case, such as budget 5 with 2 wrong: 5 candles, 2 out, 3 lit. | `skeleton/react`, `skeleton`, fixtures |
| `tests/theme-ghost.test.tsx` | Property 4 (rendered part) and the hint-text part of Property 2. Budget 5, wrong answers 1, 2, 3, expecting `hh-ghost--1`, `--2`, `--3` in turn and `aria-hidden="true"`. | `skeleton/react`, `skeleton`, fixtures |
| `tests/theme-bounds.test.ts` | Properties 3 and 4 (function part). The only test that imports the internal files by relative path from `skeleton/src/ui`. Budget 5: used -2 gives 0, 3 gives 3, 7 gives 5. Hint level 0 gives 1, 2 gives 2, 4 gives 3. | `candle-row`, `hint-ghost` |

Unit tests cover the specific examples and the integration points (the sibling position of the row after `.hh-budget` and the ghost before the label). The existing suite is the guard for everything else: `npm test` (typecheck, then `vitest --run`, no watch mode) must pass with every Existing_Test unchanged, including the Forbidden_Terms scan, the `ui.` literal check, the exports pin, the package-wiring checks and the app-source scan. Two risks the run will confirm: an existing test that counts the children of `section.hh-practise` (none was found in the files read), and the `ui.` literal set check (the new files add no such literal).

### Hand check (last task, run by the developer in the preview)

The preview is started with `npm run build` and then `npm run preview` in `apps/physics`. Each line is its own check: no white area at any window size; the column is centred with side padding; radio buttons and checkboxes are orange; focus rings show by keyboard; the moon, cobwebs, mist and bats show and never cover text or controls; the bats are still when the system asks for reduced motion; text stays readable; the candle count equals the Budget and a blown-out candle has a wisp and no flame; the ghost is faint, clearer and fully clear for hints 1, 2 and 3; the `hh-pumpkin` class shows before a title (added by hand to the title heading in the dev tools, since nothing applies it); at about 400px width, whether the moon, cobwebs and mist are visible at all is noted; English and Bengali show the same decorations; and the contrast line "Decoration contrast" (both text colours, every decoration) if the automatic check was replaced.

### Sources

The contrast method follows the WCAG relative luminance and contrast ratio definitions. Stacking behaviour of `isolation: isolate` with a negative `z-index` child follows the CSS stacking context rules. Neither was fetched for this design. The figures above were worked by hand from the formulas.
