# Design Document

## Overview

The Shared_UI is a small set of React components in `skeleton/src/ui/`. It shows the engine's `State` snapshot and calls the four engine commands. It holds no lesson rule, parses no answer, and formats every number through `displayNumber`. Both apps import it from `skeleton/react`, and import the CSS from `skeleton/ui.css`.

This spec also changes one source rule. Today only `skeleton/src/react.ts` may import React, and the Skeleton_Package has no DOM types. After this spec, React and DOM types are allowed in `react.ts` and `skeleton/src/ui/` only. The Engine_Core keeps both bans, and the source-scan test and the TypeScript configs enforce that.

Scope is exactly Requirements 1 to 18. The items under "Decisions" and "Where the real API differs from the requirements" are the only places where the design makes a choice the requirements leave open.

### Decisions

| # | Decision |
| --- | --- |
| a | The snapshot type is `State` (the requirements say State_Snapshot). Components get it from `useLessonEngine(engine).state`. They take the `engine` as a prop and call `useLessonEngine` and `useTranslate` themselves, so no React context is added. |
| b | Phase_Content is read with `engine.getPhaseContent()`. It lives on the engine, not on the binding or the snapshot. The component re-renders on every state change, so the call is current. |
| c | Every component that shows something in one Phase has two layers. The outer layer calls the hooks and returns `null` if the Phase is wrong (R4.8, R8.3). The inner layer is mounted only while the Phase is right, and holds the ids and the heading element. The outer layer stays mounted in every Phase, so it can remember the previous Phase and run the focus effect (see Phase screens). This keeps hook order fixed. |
| d | `AnswerForm` is mounted with `key={problemId + "/" + stepId}`. Its text and unit are plain `useState`. A new Step remounts it, so the text clears and the unit returns to the empty option (R10.7, R10.13). A Wrong_Try keeps the same key, so text and unit stay. |
| e | Sub-parts of the Practise_Panel (`BudgetDisplay`, `FeedbackPanel`, `RevealedStepDisplay`, `AnswerForm`) are internal. `ui/index.ts` exports only Button, LanguageToggle, AppRoot, the four screens, PractisePanel, `UI_KEYS`, and the hooks. |
| f | Pure helpers that need no React live in `ui/practise-config.ts` (`findProblem`, `findStep`, `readPractise`, `unitOptions`). They are tested in Node by a relative import from `/tests`. |
| g | All strings the UI shows come from `t(key)`. The only characters written in source are icon glyphs (always `aria-hidden`). Numbers are never placed in JSX directly. Every number is built by `displayNumber` into one string first. |
| h | Combined texts are built as one string, `` `${a} ${n} ${b} ${m}` ``, in one element. This gives one text node for the budget and step position (R12.4) and needs no catalogue interpolation (Assumption A4). |
| i | There is no CSS-in-JS and no inline `style`. Class names are fixed strings starting with `hh-`. Theme_Properties are defined on `.hh-root`. |
| j | `ui/tsconfig.json` sets `"exclude": []` explicitly. `exclude` is inherited from the base config and is resolved against the base config's folder, so without it the UI config would exclude its own files (see Data Models). |

### Where the real API differs from the requirements

The requirements were written against the engine spec. These points differ in the code as it exists. The design follows the code and says so here.

| # | Requirement wording | Real API | Design response |
| --- | --- | --- | --- |
| 1 | State_Snapshot | Type `State` in `skeleton/src/types.ts`. | Use `State`. |
| 2 | `getPhaseContent` among the binding's functions (R4.1) | `getPhaseContent()` is on `LessonEngine`. The binding is `{ state, submit, advance, nextPhase, setLanguage }`. | Call `engine.getPhaseContent()`. |
| 3 | Slot_Context holds the Phase_Content `data` value (R8.4) | `PhaseContent.data` is optional (`data?: unknown`), and `getPhaseContent()` is `null` in `practise` and `completed`. | `SlotContext.data` is `unknown` and is `undefined` when absent. The Completed_Screen has no Phase_Content, so its Slot_Context is `{ state, keys: [], data: undefined }`. |
| 4 | `setLanguage` receives exactly `en` or `bn` (R7.3) | `setLanguage(language: string)`. | Pass the literal `"en"` or `"bn"`. |
| 5 | R1.13: add `DOM` to `lib` in `tests/tsconfig.json` | `tests/tsconfig.json` already has `"lib": ["ES2022", "DOM"]` and `jsx: react-jsx`. | No change to that file. |
| 6 | R18.19: merge shared catalogues with a neutral fixture catalogue | `testCatalogues(lesson)` in `tests/fixtures/arithmetic.ts` includes the five `engine.message.*` keys, so merging it with `sharedCatalogues` gives `key-collision`. Its own comment says "Never merged with the shared catalogues". | Add `uiCatalogues(lesson)` in a new `tests/fixtures/ui.ts`. It drops every `engine.` key from `testCatalogues(lesson)` and merges the rest with `sharedCatalogues` through `mergeCatalogues`. `arithmetic.ts` is not changed. |
| 7 | R5.8, R18.19: shared catalogues stay valid | `tests/i18n.test.ts` line 152 asserts `needsReviewKeys(sharedCatalogues, "bn")` equals the five engine keys only. Adding `ui.` keys breaks it. | Update that assertion to the five engine keys plus every `ui.` key in `sharedCatalogues.en`, sorted. |
| 8 | R1.9: the UI config extends `skeleton/tsconfig.json` | `skeleton/tsconfig.json` has `"include": ["src", "i18n/*.json"]`. It needs `"exclude": ["src/ui"]`. A child config that sets `include` still inherits `exclude`. | The UI config sets its own `include` and `"exclude": []`. |
| 9 | R1.5 bans the global `document` in UI files | Focus control needs DOM elements. | Use `useRef` and `ref.current?.focus()`. No global is read. |
| 10 | R13.6: show the heading when at least one entry is `revealed` | The current Step is excluded from the list, so one revealed current Step gives an empty list. | Render the heading and list only when the list is not empty. |
| 11 | R13.6 and R9.7 together | `stepStatus` keeps `revealed` for past Steps. Those Steps appear in the worked list while the Learner is on a later `pending` Step. | Follow R13.6 literally. A past Step was already revealed, so nothing hidden is shown. The current Step's solution is never shown before its own reveal. |
| 12 | R9.4 order has no heading for the panel, but R5.6 requires `ui.phase.practise.title` | No other place uses that key. | Add an `<h2>` with that key as the first element of the panel section, and label the section with it. It also makes the `<h3>` prompt a valid sub-heading. |
| 13 | R10.14: `aria-describedby` refers to the message element | The message element exists only when `messageKey` is not `null`. A dangling id is useless. | Set `aria-describedby` to the message element id only while the message is shown, and omit it otherwise. |
| 14 | R11.8: a rejected input leaves the Hint_Level unchanged | The engine sets `feedback.hintKey` to the hint of the current level on a rejected input, and `null` at level 0. | The Feedback_Panel shows the current hint again with the message. No special case. |
| 15 | R14.6 (outline at least 2px) and R15.3 (every border width from `var(--hh-...)`) | A `var()` width cannot be checked by a text test. | The focus outline width and offset are literal `3px`. They are an accessibility minimum, are not a border, and are not themeable. |
| 16 | R16.1: `displayNumber` "from the Core_Entry" | The Core_Entry file is `skeleton/src/index.ts`. | `ui` files import it as `import { displayNumber } from "../index"`. The scan treats `../index` and `../parse` alike (both are Engine_Core). |

## Architecture

```mermaid
flowchart LR
  App[App] -->|"engine, catalogues, lesson, decimalsFor, slot"| UI["skeleton/react (Shared_UI)"]
  UI -->|"useLessonEngine(engine)"| H["react.ts hooks"]
  UI -->|"useTranslate(engine, catalogues)"| H
  H -->|"useSyncExternalStore"| E[LessonEngine]
  UI -->|"submit / advance / nextPhase / setLanguage"| E
  UI -->|"getPhaseContent()"| E
  UI -->|"displayNumber(value, decimals)"| C["Engine_Core: parse.ts"]
  CSS["skeleton/ui.css (--hh-* properties)"] -.->|"class names hh-*"| UI
```

Component tree for one Practise_Panel:

```mermaid
flowchart TD
  AR[AppRoot lang=state.language] --> LT[LanguageToggle]
  AR --> PS[Predict / Observe / Explain / Completed screens]
  AR --> PP[PractisePanel]
  PP --> BD[BudgetDisplay]
  PP --> AL[Assumptions list + Givens list]
  PP --> PH["Step prompt h3 tabIndex -1"]
  PP --> AF["AnswerForm key=problemId/stepId"]
  PP --> FP["FeedbackPanel live region"]
  PP --> SR["Step result live region: correct text or RevealedStepDisplay"]
  PP --> WL[Worked steps list]
  PP --> AB[Advance Button]
```

The App should mount all four screens at once, because each one renders nothing outside its own Phase and each one needs to stay mounted to see the Phase change that moves focus (R8.12). An App that mounts only the active screen with a `switch` on `state.phase` still works, but a screen that mounts fresh after a Phase change does not move focus (see Known gaps).

Source zones after this spec:

| Zone | Files | May import `react` | May use DOM globals | Value imports from Engine_Core |
| --- | --- | --- | --- | --- |
| Engine_Core | every file in `skeleton/src/` except `react.ts` and `ui/` | no | no | not applicable |
| Hooks_File | `skeleton/src/react.ts` | yes | no | as today |
| UI_Folder | `skeleton/src/ui/**/*.ts`, `*.tsx` | yes | no | `displayNumber` only; all else `import type` |

No zone imports from `/apps`. The Engine_Core never imports the Hooks_File or the UI_Folder.

## Components and Interfaces

### Files in `/skeleton`

| File | Holds |
| --- | --- |
| `package.json` | `exports`: `"."` → `./src/index.ts` (unchanged), `"./react"` → `./src/ui/index.ts`, `"./ui.css"` → `./src/ui/ui.css`. No dependency is added (`react` stays an optional peer). |
| `tsconfig.json` | Adds `"exclude": ["src/ui"]`. `lib` stays `["ES2022"]`. |
| `i18n/en.json`, `i18n/bn.json` | Add the `ui.*` entries (see Data Models). |
| `src/ui/tsconfig.json` | Config for the UI_Folder (see Data Models). |
| `src/ui/index.ts` | The exports listed below. |
| `src/ui/ui-keys.ts` | `UI_KEYS` (readonly array) and `type UiKey`. No other code. |
| `src/ui/ui.css` | Theme_Properties and the `hh-` rules. |
| `src/ui/button.tsx` | `Button`, `ButtonProps`, `ButtonVariant`. |
| `src/ui/icon.tsx` | `Icon` (an `aria-hidden` span) and the glyph constants. Internal. |
| `src/ui/language-toggle.tsx` | `LanguageToggle`. |
| `src/ui/app-root.tsx` | `AppRoot`. |
| `src/ui/slot.ts` | `SlotContext`, `SlotContent`, `resolveSlot`. |
| `src/ui/phase-screen.tsx` | Internal `PhaseScreen` shared by the four screens. |
| `src/ui/screens.tsx` | `PredictScreen`, `ObserveScreen`, `ExplainScreen`, `CompletedScreen` and their props types. |
| `src/ui/practise-config.ts` | `findProblem`, `findStep`, `readPractise`, `unitOptions`. Pure, no React. |
| `src/ui/practise-parts.tsx` | Internal `BudgetDisplay`, `FeedbackPanel`, `RevealedStepDisplay`, `AnswerForm`. |
| `src/ui/practise-panel.tsx` | `PractisePanel`, `PractisePanelProps`, `DecimalsFor`. |

No Engine_Core file changes. `src/index.ts` and `src/react.ts` stay as they are.

`src/ui/index.ts`:

```ts
export { useLessonEngine, useTranslate } from "../react";
export type { LessonEngineBinding } from "../react";
export { Button } from "./button";
export type { ButtonProps, ButtonVariant } from "./button";
export { LanguageToggle } from "./language-toggle";
export { AppRoot } from "./app-root";
export type { SlotContext, SlotContent } from "./slot";
export { PredictScreen, ObserveScreen, ExplainScreen, CompletedScreen } from "./screens";
export type { PhaseScreenProps, CompletedScreenProps } from "./screens";
export { PractisePanel } from "./practise-panel";
export type { PractisePanelProps, DecimalsFor } from "./practise-panel";
export { UI_KEYS } from "./ui-keys";
export type { UiKey } from "./ui-keys";
```

`index.ts` re-exports a value from the Hooks_File. The scan treats the Hooks_File as its own zone, not as Engine_Core, so this is allowed.

### Files in `/tests`

| File | Holds |
| --- | --- |
| `helpers/scan.ts` (new) | `strip`, `specifiers`, `scanSource`, `scanBannedCalls`, `scanForbiddenTerms`, `uiKeyLiterals`, `walkFiles`. Moved out of `source-scan.test.ts` so several test files share them. Not a test file (no `.test.`), so Vitest does not run it. |
| `source-scan.test.ts` (changed) | Imports the helpers. Keeps its current in-memory cases. Adds the four cases of R2.10 and the zone rules. Scans `skeleton/src/` recursively. |
| `ui-source-rules.test.ts` (new, node) | Banned calls (R4.5), Forbidden_Terms (R17), `UI_KEYS` literal check (R5.7), real-file scan of the UI_Folder. Properties 1 and 2. |
| `ui-keys.test.ts` (new, node) | Catalogue checks of R5 on `sharedCatalogues`, `mergeCatalogues` without collision (R18.19). Property 1. |
| `ui-css.test.ts` (new, node) | Four `ui.css` text checks: the fifteen Theme_Properties are defined in the `.hh-root` block (R18.15), a `:focus-visible` rule has outline width and `outline-offset` of at least 2px (R14.6, R18.15), no literal colour appears outside `.hh-root` (R15), and the file has no outline removal, `animation`, `transition`, `@keyframes` or inline style (R15, R14.6). |
| `ui-entry.test.ts` (new, node) | `skeleton/package.json` exports, Core_Entry has no UI export, engine test files stay on Node (R2.1, R2.3, R18.20, R18.21). |
| `ui-config.test.ts` (new, node) | `unitOptions`, `findProblem`, `findStep`, `readPractise`. Property 3. |
| `ui-button.test.tsx` (new, jsdom) | Button (R6, R18.3). |
| `ui-language.test.tsx` (new, jsdom) | LanguageToggle and AppRoot (R7, R18.4). Property 8. |
| `ui-screens.test.tsx` (new, jsdom) | Four screens, Slot, `nextDisabled`, focus (R8, R18.5). Property 7. |
| `ui-practise.test.tsx` (new, jsdom) | Panel content, form, feedback, budget, result, advance, focus (R9 to R13, R18.6 to R18.13, R18.17). Properties 4 and 5. |
| `ui-a11y.test.tsx` (new, jsdom) | R14 and R18.14. Property 6 sits in `ui-practise.test.tsx`. |
| `fixtures/ui.ts` (new) | `makeUiEngine`, `uiCatalogues`, `toPractise`, `uiAlphabet`, `decimalsFor` for fixtures, `makeUnitLesson` (a Problem whose config order differs from the sorted order and that has a unit written `\u03A9`). |
| `i18n.test.ts` (changed) | One assertion (see differences, row 7). |

Every file that renders a component has `// @vitest-environment jsdom` as its first line. Files that do not render stay on the default `node` environment and never import `skeleton/react` for rendering. `ui-entry.test.ts` and `ui-source-rules.test.ts` read files with `node:fs`, as `source-scan.test.ts` does.

Root changes: `package.json` script `typecheck` becomes `tsc --noEmit -p skeleton && tsc --noEmit -p skeleton/src/ui && tsc --noEmit -p tests`. No other root change. `vitest.config.ts` is unchanged.

### Public API

```ts
// slot.ts
export interface SlotContext {
  state: State;
  keys: readonly string[];   // Phase_Content keys; [] on the Completed_Screen
  data: unknown;             // PhaseContent.data, same reference; undefined if absent
}
export type SlotContent = ReactNode | ((context: SlotContext) => ReactNode);

// button.tsx
export type ButtonVariant = "primary" | "secondary";
export interface ButtonProps
  extends Omit<ComponentPropsWithRef<"button">, "type" | "style"> {
  variant?: ButtonVariant;           // default "primary" (the only default, R6.2)
  type?: "button" | "submit";        // default "button"
}
export function Button(props: ButtonProps): JSX.Element;

// language-toggle.tsx, app-root.tsx
export function LanguageToggle(props: { engine: LessonEngine; catalogues: Catalogues }): JSX.Element;
export function AppRoot(props: { engine: LessonEngine; children?: ReactNode }): JSX.Element;

// screens.tsx
export interface PhaseScreenProps {
  engine: LessonEngine;
  catalogues: Catalogues;
  nextDisabled?: boolean;            // default false (R8.8)
  children?: SlotContent;
}
export type CompletedScreenProps = Omit<PhaseScreenProps, "nextDisabled">;
export function PredictScreen(props: PhaseScreenProps): JSX.Element | null;
export function ObserveScreen(props: PhaseScreenProps): JSX.Element | null;
export function ExplainScreen(props: PhaseScreenProps): JSX.Element | null;
export function CompletedScreen(props: CompletedScreenProps): JSX.Element | null;

// practise-panel.tsx
export type DecimalsFor = (id: string) => number;   // integer 0..20, no default (A3)
export interface PractisePanelProps {
  engine: LessonEngine;
  catalogues: Catalogues;
  lesson: LessonConfig;              // the same object given to createLessonEngine (A1)
  decimalsFor: DecimalsFor;
}
export function PractisePanel(props: PractisePanelProps): JSX.Element | null;

// practise-config.ts
export interface PractiseState extends State {
  problemId: string; stepId: string; stepIndex: number; hintLevel: number;
  budgetRemaining: number; budget: number; answerState: AnswerState;
}
export function readPractise(state: State, expectedStepCount?: number): PractiseState;
// throws Error if a field is null, or if expectedStepCount is given and differs from stepStatus.length
// (the message names both counts)
export function findProblem(lesson: LessonConfig, id: string): ProblemConfig; // throws Error naming id
export function findStep(problem: ProblemConfig, id: string): StepConfig;     // throws Error naming id
export function unitOptions(problem: ProblemConfig): string[];
```

`ReactNode`, `ComponentPropsWithRef`, and `JSX` are type imports from `react`.

### Button (R6)

```tsx
export function Button({ variant = "primary", type = "button", className, ...rest }: ButtonProps) {
  const classes = ["hh-button", `hh-button--${variant}`, className].filter(Boolean).join(" ");
  return <button type={type} className={classes} {...rest} />;
}
```

- A native `<button>`. Enter and Space activation, Tab order, and "disabled skips Tab and blocks click" come from the browser. There is no key handler and no `tabIndex`.
- `style` is removed from the props type, so an inline style cannot be passed.
- `ref` is an ordinary prop in React 19, so the Practise_Panel passes a ref to the Advance_Button through `ButtonProps`.
- Disabled look: CSS gives `.hh-button:disabled` a dashed border and `opacity: 0.6` as well as muted colours (R6.5).

### LanguageToggle and AppRoot (R7)

```tsx
const LANGUAGES = [
  { code: "en", labelKey: "ui.language.en" },
  { code: "bn", labelKey: "ui.language.bn" },
] as const;

<div role="group" aria-label={t("ui.language.group")} className="hh-language">
  {LANGUAGES.map(({ code, labelKey }) => {
    const active = state.language === code;
    return (
      <Button key={code} lang={code} variant={active ? "primary" : "secondary"}
        aria-pressed={active}
        className={active ? "hh-language__button hh-language__button--active" : "hh-language__button"}
        onClick={() => setLanguage(code)}>
        {active ? <Icon glyph={ICON_CHECK} /> : null}
        <span>{t(labelKey)}</span>
      </Button>
    );
  })}
</div>
```

- `aria-pressed={active}` renders `"true"` or `"false"`.
- The active button shows a check icon and a heavier border (`--active` modifier), so colour is not the only signal (R7.5).
- Pressing the active button still calls `setLanguage` once. The engine answers `ok: true` with no state change. The UI does not guard against it.
- The text of `ui.language.en` is "English" and of `ui.language.bn` is the Bengali word for Bengali, in both catalogues. Each name reads in its own language, and `lang` on the button matches.
- `AppRoot` renders `<div className="hh-root" lang={state.language}>{children}</div>`. The attribute is a rendered prop, so the Language change and the attribute change happen in the same commit (R7.6 to R7.8).

### Phase screens (R8)

One internal component serves all four screens.

```tsx
const PHASE_TITLE_KEYS = {
  predict: "ui.phase.predict.title",
  observe: "ui.phase.observe.title",
  explain: "ui.phase.explain.title",
  completed: "ui.phase.completed.title",
} as const;
const NEXT_LABEL_KEYS = {
  predict: "ui.phase.next",
  observe: "ui.phase.next",
  explain: "ui.phase.start-practise",
} as const;
```

The titles come from a literal table, not from a built string such as `` `ui.phase.${phase}.title` ``. The `UI_KEYS` check reads string literals in source, so every key must be written out.

```tsx
function PhaseScreen(props: { phase: "predict"|"observe"|"explain"|"completed" } & PhaseScreenProps) {
  const { state, nextPhase } = useLessonEngine(props.engine);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const seenPhase = useRef(state.phase);                   // the Phase at the first render
  useEffect(() => {
    if (seenPhase.current === state.phase) return;         // first mount, or no change
    seenPhase.current = state.phase;
    if (state.phase === props.phase) headingRef.current?.focus();   // R8.12
  }, [state.phase, props.phase]);
  if (state.phase !== props.phase) return null;            // R8.3
  return <ActiveScreen {...props} state={state} nextPhase={nextPhase} headingRef={headingRef} />;
}
```

The outer layer stays mounted in every Phase, so it sees the Phase change. `seenPhase` starts as the Phase at the first render. The effect does nothing while the Phase equals `seenPhase`, so nothing is focused on mount (R8.12). When the Phase changes, the effect stores the new Phase and focuses the heading only in the screen whose own Phase is now active. The other screens store the new Phase and do nothing. The `ActiveScreen` is rendered in the same commit, and React sets its `headingRef` before the parent's effect runs, so the heading exists when `focus()` is called.

React 19 StrictMode runs each mount effect twice in development (mount, cleanup, mount again) and keeps refs between the two runs. This design is safe under that because the effect holds no "first render" flag that the first run flips. On mount, both runs see `seenPhase.current === state.phase` and return, so neither focuses. The effect has no cleanup, so the simulated unmount undoes nothing. A flag such as `isFirstRender.current = false` set inside the effect would break here: the second run would see `false` and move focus on mount. On a later Phase change the effect runs once. A repeat run would also be harmless, because the first run already stored the new Phase and the second returns early.

`ActiveScreen` (mounted only in its own Phase, receives `headingRef`):

1. `const t = useTranslate(engine, catalogues)`, `const titleId = useId()`. It holds no focus effect.
2. It sets `ref={headingRef}` on its `<h2>`.
3. `const content = phase === "completed" ? null : engine.getPhaseContent()`.
4. Renders:

```tsx
<section aria-labelledby={titleId} className="hh-screen">
  <h2 id={titleId} ref={props.headingRef} tabIndex={-1} className="hh-screen__heading">{t(TITLE[phase])}</h2>
  {phase === "completed"
    ? <p className="hh-screen__text">{t("ui.phase.completed.message")}</p>
    : (content?.keys ?? []).map((key) => <p key={key} className="hh-screen__text">{t(key)}</p>)}
  <div className="hh-slot">{resolveSlot(children, { state, keys: content?.keys ?? [], data: content?.data })}</div>
  {phase !== "completed"
    ? <Button variant="primary" disabled={nextDisabled} onClick={() => { nextPhase(); }}>{t(NEXT_LABEL_KEYS[phase])}</Button>
    : null}
</section>
```

- `resolveSlot(slot, context)` is `typeof slot === "function" ? slot(context) : slot`. A function child is never a valid `ReactNode`, so the check is exact.
- The result of `nextPhase()` is dropped (R8.10, R4.6). On an error result the state does not change, so the screen stays.
- Paragraph keys use `key={key}` and assume Phase_Content keys are unique within a Phase. A duplicate key would only give a React warning. Order is the configured order.
- The `hh-slot` div is a plain wrapper. The Shared_UI does not read or style its content (R8.6).
- The prediction is not stored or checked. `nextDisabled` is the only link between the App's own prediction logic and the screen (R8.8).

### PractisePanel (R9 to R13)

```tsx
export function PractisePanel({ engine, catalogues, lesson, decimalsFor }: PractisePanelProps) {
  const binding = useLessonEngine(engine);
  const t = useTranslate(engine, catalogues);
  if (binding.state.phase !== "practise") return null;                // R4.8
  return <ActivePanel binding={binding} t={t} lesson={lesson} decimalsFor={decimalsFor} />;
}
```

`ActivePanel`:

1. `const problem = findProblem(lesson, readPractise(binding.state).problemId)`; `const s = readPractise(binding.state, problem.steps.length)`; `const step = findStep(problem, s.stepId)`. Missing id throws `Error` naming the id (R9.3). The second `readPractise` call is the step-count check and is never skipped: it throws an `Error` naming both counts when `s.stepStatus.length !== problem.steps.length` (R9.3).
2. `const locked = s.answerState === "correct" || s.answerState === "revealed"`.
3. `const stepKey = s.problemId + "/" + s.stepId`.
4. Focus effects:

```tsx
useEffect(() => { promptRef.current?.focus(); }, [stepKey]);                    // R9.8
useEffect(() => { if (locked) advanceRef.current?.focus(); }, [locked, stepKey]); // R13.10
```

The first effect runs when the panel mounts and whenever the Step changes. The second runs when the Step becomes `correct` or `revealed`. They never fire together, because a new Step is always `pending`. The Advance_Button is in the same commit as `locked`, so its ref is set when the effect runs (R14.8, R13.10).

5. Render order (top to bottom, R9.4 plus the heading of differences row 12):

```tsx
<section aria-labelledby={titleId} className="hh-practise">
  <h2 id={titleId}>{t("ui.phase.practise.title")}</h2>
  <BudgetDisplay t={t} remaining={s.budgetRemaining} budget={s.budget} />
  <h3 className="hh-subheading">{t("ui.practise.assumptions")}</h3>
  <ul>{problem.assumptionKeys.map((k) => <li key={k}>{t(k)}</li>)}</ul>
  <h3 className="hh-subheading">{t("ui.practise.givens")}</h3>
  <ul>{problem.givens.map((g) => (
    <li key={g.id}>
      <span className="hh-given__label">{t(g.labelKey)}</span>{" "}
      <span className="hh-given__value">{displayNumber(g.value, decimalsFor(g.id))}</span>
      {g.unit === null ? null : <>{" "}<span className="hh-given__unit">{g.unit}</span></>}
    </li>))}
  </ul>
  <p className="hh-step-position">{`${t("ui.practise.step-label")} ${displayNumber(s.stepIndex + 1, 0)} ${t("ui.practise.step-of")} ${displayNumber(s.stepStatus.length, 0)}`}</p>
  <h3 ref={promptRef} tabIndex={-1} className="hh-prompt">{t(step.promptKey)}</h3>
  <AnswerForm key={stepKey} ... />
  <FeedbackPanel ... />
  <div className="hh-result" aria-live="polite">...</div>
  {worked list}
  {locked ? <Button ref={advanceRef} variant="primary" onClick={() => { binding.advance(); }}>{t("ui.practise.advance")}</Button> : null}
</section>
```

The step position line sits just before the prompt, which is where R9.6 places it among the section's parts (R9.4 does not list it, R9.6 does).

The Given_Value `unit` is shown as written in the config, with no `t()`, as R9.5 requires. `decimalsFor` is called only with a Given_Value id for a Given_Value and a Step id for a revealed Correct_Answer. If the App uses the same id for both, the App must return what it wants for both. The UI does not disambiguate.

**BudgetDisplay.** One `<p className="hh-budget">` with one text node: `` `${t("ui.budget.label")} ${displayNumber(remaining, 0)} ${t("ui.budget.of")} ${displayNumber(budget, 0)}` ``. At 0 remaining the text is the same shape with `0`. A CSS class `hh-budget--empty` gives it a bold weight and an underline in addition to colour (R12.5). The class is chosen by `remaining === 0`, which is a read of a snapshot field and not a calculation.

**AnswerForm.** Internal state: `text: string` (initially `""`) and `unit: string` (initially `""`).

```tsx
<form className="hh-form" onSubmit={(e) => { e.preventDefault(); onSubmit(text, unit === "" ? null : unit); }}>
  <div className="hh-field">
    <label htmlFor={inputId}>{t("ui.practise.answer-label")}</label>
    <input id={inputId} className="hh-input" type="text" inputMode="decimal" autoComplete="off"
      spellCheck={false} value={text} disabled={locked}
      aria-describedby={messageShown ? messageId : undefined}
      onChange={(e) => setText(e.target.value)} />
  </div>
  <div className="hh-field">
    <label htmlFor={unitId}>{t("ui.practise.unit-label")}</label>
    <select id={unitId} className="hh-select" value={unit} disabled={locked}
      onChange={(e) => setUnit(e.target.value)}>
      <option value="">{t("ui.practise.unit-placeholder")}</option>
      {units.map((u) => <option key={u} value={u}>{u}</option>)}
    </select>
  </div>
  <Button type="submit" variant="primary" disabled={locked}>{t("ui.practise.submit")}</Button>
</form>
```

- `onSubmit` in `ActivePanel` is `(text, unit) => { binding.submit(text, unit); }`. The text is not trimmed, converted, or checked, and the result is dropped (R4.3, R4.6, R10.10, R10.11, R16.4).
- `unit === "" ? null : unit` maps the empty option to `null`. It is not a lesson rule. The config forbids empty unit strings (`unit-empty` in `validateLesson`), so no real unit collides with `""`.
- `units = unitOptions(problem)` is computed from the config only. Option text and value are the config string itself, so U+03A9 stays U+03A9.
- A Wrong_Try, a rejected input, and a language change do not change the `key` of the form, so text and unit stay (R10.7, R10.13).
- Enter in the text input submits the form once. The Submit_Button is a native `type="submit"` Button, so a click also submits it once.

**unitOptions.**

```ts
export function unitOptions(problem: ProblemConfig): string[] {
  const units = new Set<string>();
  const add = (unit: string | null) => { if (unit !== null) units.add(unit); };
  for (const step of problem.steps) add(step.answer.unit);
  for (const given of problem.givens) add(given.unit);
  return [...units].sort();   // default sort: no locale, no comparator (R10.5)
}
```

The helper returns the distinct non-null unit strings of the whole Problem (every Step answer and every Given_Value), sorted with the default `Array` sort on strings. That sort compares UTF-16 code units, so `A` comes before `kg`, and Ω (U+03A9) comes after every ASCII unit. The result does not depend on config order, so the option order cannot show which unit is the answer. Equality is exact string equality, with no normalisation, the same as the engine's unit check. Fixture result for `p1`: answers `kg`, `null`, `kg`, then givens `kg`, `null` give `["kg"]`. Example with config order that differs from sorted order: answers `Ω`, `m`, `kg`, givens `A`, `m` give `["A", "kg", "m", "Ω"]`.

**FeedbackPanel.** Props: `t`, `feedback: Feedback | null`, `hintLevel`, `messageId`, `step` (for `hint1Key` to `hint3Key`), `revealed`.

```tsx
<div className="hh-feedback" aria-live="polite" aria-atomic="true">
  {feedback?.messageKey ? (
    <p id={messageId} className="hh-feedback__part hh-feedback__message">
      <span className="hh-feedback__label">{t("ui.feedback.message-label")}</span>{" "}
      <span className="hh-feedback__text">{t(feedback.messageKey)}</span>
    </p>) : null}
  {feedback?.hintKey ? (
    <p className="hh-feedback__part hh-feedback__hint">
      <span className="hh-feedback__label">{t("ui.feedback.hint-label")}</span>{" "}
      <span className="hh-feedback__text">{t(feedback.hintKey)}</span>{" "}
      <span className="hh-feedback__level">{`${t("ui.feedback.hint-level-label")} ${displayNumber(hintLevel, 0)}`}</span>
    </p>) : null}
  {feedback?.misconception ? (
    <div className="hh-feedback__part hh-feedback__misconception">
      <p><span className="hh-feedback__label">{t("ui.feedback.misconception-label")}</span>{" "}
         <span className="hh-feedback__name">{t(feedback.misconception.nameKey)}</span></p>
      <p className="hh-feedback__reason">{t(feedback.misconception.reasonKey)}</p>
    </div>) : null}
</div>
```

The container is always rendered, so it is in the document before any content arrives (R11.1, R14.1). Each text is its own element, so a test finds each by text (R11.7). The panel shows no number from the Correct_Answer, because it only reads keys from `feedback`. The block shows the current hint. The earlier hints (hint 1 above hint 2, hints 1 and 2 above hint 3) are derived in `FeedbackPanel` from `hint1Key` to `hint3Key` of the Step and sit above it in `hh-feedback__earlier` and `hh-feedback__earlier-hint`. They stay beside a revealed Step and clear on a correct answer and when the Learner advances to the next Step. The engine is unchanged.

**Step result and Revealed_Step_Display.** The `hh-result` container is always rendered with `aria-live="polite"`. Content:

- `answerState === "correct"`: `<p className="hh-result__status"><Icon glyph={ICON_CORRECT} /> <span>{t("ui.practise.step-correct")}</span></p>`.
- `answerState === "revealed"`: `<RevealedStepDisplay step={step} .../>` for the current Step. Changed in group 22: with no tries left, there is no separate current-Step box; the current Step is in the one worked list (task 22.1).
- `pending` or `wrong`: empty.

`RevealedStepDisplay` takes a `showPrompt` flag. When it is true (worked list only), it first renders `<p className="hh-revealed__prompt">{t(step.promptKey)}</p>`, above everything else in the item (R13.6). The current Step's result passes `showPrompt={false}`, because the prompt `<h3>` of the panel already shows that prompt. It then renders: an icon and `t("ui.practise.step-revealed")`; `<p className="hh-revealed__solution">{t(step.solutionKey)}</p>`; and `<p className="hh-revealed__answer">` holding the label `t("ui.practise.answer-is")`, the value `displayNumber(step.answer.value, decimalsFor(step.id))`, and the unit string if not `null`, each in its own span. The component takes the Step and nothing else about why it was revealed (R13.3).

**Worked list.** `worked = problem.steps.filter((st, i) => s.stepStatus[i] === "revealed" && i !== s.stepIndex)`. When `worked.length > 0`, render `<h3 className="hh-subheading">{t("ui.practise.worked-steps")}</h3>` and `<ul>` with one `<li>` per Step holding a `RevealedStepDisplay` with `showPrompt={true}`, so each item reads prompt, then solution, then answer (Changed in group 22: with no tries left (`exhausted`), the panel does not use `worked`; it renders a separate list `allRevealed`, which has no `i !== s.stepIndex` filter, so it holds every revealed Step including the current one, and the separate current-Step box is not shown, task 22.1). This sits after the result container and before the Advance_Button, so reading order ends at the action.

**Advance.** Shown only while `locked`. One label for every case (A5). Activating it calls `binding.advance()` once and drops the result (R13.7, R13.8). After the last Problem, the engine keeps the Phase `practise` with the final state until the next `advance` (engine decision l), so the panel keeps showing the last Step and its result until then.

### Slot and focus summary

| Event | Focus goes to | Where |
| --- | --- | --- |
| The Phase changes to a Phase_Screen's own Phase after the first render (not on first mount) | its `<h2>` | `PhaseScreen` effect on the Phase, compared with `seenPhase` (R8.12) |
| The panel mounts, or the Step changes | the prompt `<h3>` | `ActivePanel` effect on `stepKey` (R9.8) |
| `answerState` becomes `correct` or `revealed` | the Advance_Button | `ActivePanel` effect on `locked` (R13.10) |

### CSS (R15, R14.6)

`ui.css` has one `.hh-root` block that defines the fifteen required Theme_Properties with default values, and sets the base `background`, `color`, `font-family`, and `font-size` from them. All other rules read `var(--hh-...)` only.

```css
.hh-root {
  --hh-color-background: #ffffff;
  --hh-color-surface: #f4f1fa;
  --hh-color-text: #1b1b1f;
  --hh-color-muted-text: #4a4a55;
  --hh-color-primary: #4b2e83;
  --hh-color-on-primary: #ffffff;
  --hh-color-secondary: #e6e0f2;
  --hh-color-on-secondary: #1b1b1f;
  --hh-color-border: #5c5c6b;
  --hh-color-focus-ring: #0b57d0;
  --hh-font-family: system-ui, sans-serif;
  --hh-font-size-base: 1rem;
  --hh-space-unit: 0.5rem;
  --hh-radius: 0.375rem;
  --hh-border-width: 2px;
}
.hh-root :is(button, input, select, [tabindex="-1"]):focus-visible {
  outline: 3px solid var(--hh-color-focus-ring);
  outline-offset: 3px;
}
.hh-button { border: var(--hh-border-width) solid var(--hh-color-border); border-radius: var(--hh-radius);
  padding: var(--hh-space-unit); font: inherit; }
.hh-button--primary { background: var(--hh-color-primary); color: var(--hh-color-on-primary); }
.hh-button--secondary { background: var(--hh-color-secondary); color: var(--hh-color-on-secondary); }
.hh-button:disabled { border-style: dashed; opacity: 0.6; cursor: not-allowed; }
.hh-language__button--active { font-weight: bold; border-width: calc(var(--hh-border-width) * 2); }
```

The remaining rules (`hh-screen`, `hh-practise`, `hh-feedback__*`, `hh-field`, `hh-input`, `hh-select`, `hh-result`, `hh-revealed`, `hh-budget--empty`, and so on) follow the same pattern. The default values above are a starting point. Their contrast is checked by hand (A9), and apps replace them. There is no `animation`, `transition`, or `@keyframes`, and no `outline: none` or `outline: 0`.

The `.hh-root` default for colour is the only place a literal colour appears. Outline width and offset are literal `3px` on purpose (differences row 15).

## Data Models

### UI_KEYS and catalogue entries

`UI_KEYS` is a `readonly` tuple of strings, all starting with `ui.`. It holds the thirty keys of R5.6 and no others.

| Key | English | Bengali (needs-review) |
| --- | --- | --- |
| `ui.language.group` | Language | ভাষা |
| `ui.language.en` | English | English |
| `ui.language.bn` | বাংলা | বাংলা |
| `ui.phase.predict.title` | Predict | অনুমান করো |
| `ui.phase.observe.title` | Observe | পর্যবেক্ষণ করো |
| `ui.phase.explain.title` | Explain | ব্যাখ্যা |
| `ui.phase.practise.title` | Practise | অনুশীলন |
| `ui.phase.completed.title` | All done | সম্পূর্ণ |
| `ui.phase.completed.message` | You have finished this lesson. | তুমি এই পাঠ শেষ করেছ। |
| `ui.phase.next` | Next | পরবর্তী |
| `ui.phase.start-practise` | Start practising | অনুশীলন শুরু করো |
| `ui.practise.assumptions` | Assumptions | ধরে নেওয়া শর্ত |
| `ui.practise.givens` | Given values | প্রদত্ত মান |
| `ui.practise.step-label` | Step | ধাপ |
| `ui.practise.step-of` | / | / |
| `ui.practise.answer-label` | Your answer | তোমার উত্তর |
| `ui.practise.unit-label` | Unit | একক |
| `ui.practise.unit-placeholder` | No unit | একক নেই |
| `ui.practise.submit` | Check answer | উত্তর যাচাই করো |
| `ui.practise.advance` | Continue | এগিয়ে যাও |
| `ui.practise.step-correct` | Correct. | সঠিক উত্তর। |
| `ui.practise.step-revealed` | Here is the worked step. | ধাপটি সমাধান করে দেখানো হলো। |
| `ui.practise.answer-is` | The answer is | উত্তর হলো |
| `ui.practise.worked-steps` | Worked steps | সমাধান করা ধাপ |
| `ui.budget.label` | Wrong tries left | বাকি ভুল চেষ্টা |
| `ui.budget.of` | / | / |
| `ui.feedback.hint-label` | Hint | ইঙ্গিত |
| `ui.feedback.misconception-label` | Common mistake | সাধারণ ভুল |
| `ui.feedback.message-label` | Note | মন্তব্য |
| `ui.feedback.hint-level-label` | Hint level | ইঙ্গিতের স্তর |

Notes on the entries:

- English entries are plain strings. Every Bengali entry is `{ "text": "...", "review": "needs-review" }` (R5.4). The Bengali text is a draft for a fluent speaker, as the content rule requires.
- `ui.language.en` and `ui.language.bn` hold the same text in both catalogues (each name in its own script).
- The texts contain no digits (R5.5), and none of the Forbidden_Terms, and no subject word (R17.3). The text of `ui.practise.step-of` and `ui.budget.of` is the single character `/` in both Languages (Assumption A4), so both read "Step 2 / 3" and "Wrong tries left 2 / 3" in the same order. The Bengali entry is still `{ "text": "/", "review": "needs-review" }`. The slash needs no Bengali word order, so no interpolation is needed.
- Key names contain none of the Forbidden_Terms. "hint" and "practise" do not match the pattern.
- The new keys go into `skeleton/i18n/en.json` and `skeleton/i18n/bn.json`, after the five `engine.message.*` keys. The `sharedCatalogues` export in `i18n.ts` already imports both files, so no code change is needed there.

### ui/tsconfig.json

```json
{
  "extends": "../../tsconfig.json",
  "compilerOptions": { "jsx": "react-jsx", "lib": ["ES2022", "DOM"] },
  "include": ["./**/*.ts", "./**/*.tsx"],
  "exclude": []
}
```

`exclude` must be set. Without it the config inherits `["src/ui"]` from the base config, resolved against the base config's folder, and the UI config would check no file. This is the trap noted in differences row 8. Vite's esbuild step reads the nearest `tsconfig.json` for each file, so it also finds this file and compiles `.tsx` with the automatic JSX runtime. If a run shows `React is not defined`, the fallback is `esbuild: { jsx: "automatic" }` in `vitest.config.ts`. That would be the only change to that file.

### skeleton/tsconfig.json

```json
{
  "compilerOptions": { "...": "unchanged, lib stays [\"ES2022\"]" },
  "include": ["src", "i18n/*.json"],
  "exclude": ["src/ui"]
}
```

`react.ts` stays in this project and type-checks as today, because `@types/react` declares the few DOM names it needs without the DOM lib. A DOM type in any Engine_Core file is a compile error. `tests/tsconfig.json` extends this file and sets its own `include`. Its inherited `exclude` is resolved against `skeleton/` and matches no test file. Tests that import `skeleton/react` pull the UI files in through the import, and check them with the tests' `jsx` and `DOM` settings.

### Source scan model

`scanSource(path, text)` keeps its current signature and report form, one `"<path>: <name>"` per file and name. The zone comes from the normalised path.

```ts
type Zone = "hooks" | "ui" | "core";
function zoneOf(file: string): Zone;                    // ends "skeleton/src/react.ts" -> hooks; has "skeleton/src/ui/" -> ui; else core
function resolveSpecifier(file: string, spec: string): string | null;  // posix join + normalise for "./" and "../", null for packages; drops .ts and .tsx
```

| Rule | Applies to | Offence name |
| --- | --- | --- |
| Specifier matches `(^\|/)apps(/\|$)` | all zones | the specifier |
| Specifier is `react` or `react-dom` or under them | `core` only | the specifier |
| Relative specifier resolves to `skeleton/src/react` | `core` only | `react.ts` |
| Relative specifier resolves under `skeleton/src/ui/` | `core` only | `ui/<rest>` (for example `ui/index`) |
| A forbidden global, bare or via `globalThis`, `self`, `global` | all zones | the global |
| A value import, `export ... from`, dynamic import, or `require` of an Engine_Core module (relative specifier resolving outside `ui/` and not to `react`) with any name other than `displayNumber` | `ui` only | each other name, or `*` for a namespace or `export *`, or the specifier for a bare, dynamic, or `require` form |

A value import is one whose clause does not start with `type`. Within braces, entries that start with `type ` are skipped, and `a as b` counts as `a`. `import type { X } from "../types"` is always fine. The existing rule that flagged only `index.ts` importing `react.ts` becomes the `core` row, so it now covers every Engine_Core file.

Two more scans use the stripped code (comments removed, strings replaced by markers) of the UI files only:

- `scanBannedCalls(path, text)`: `parseFloat`, `parseInt`, `isNaN`, `isFinite`, `toFixed`, `toPrecision`, `toLocaleString` as bare words; `Number(`; `Intl.NumberFormat`; `Math.round`, `Math.floor`, `Math.ceil`. Report `"<path>: <name>"` (R4.5).
- `scanForbiddenTerms(path, text)`: runs on the raw text, line by line, with `/bulb|light|dim|sound|audio|voltage|resistance|lamp|flicker|glow|colou?r|volume|ohm/i`. It reports `"<path>:<line>: <term>"` (R17.1, R17.4). Comments and strings are included.

`uiKeyLiterals(text)` returns the strings from `strip(text).strings` that match `^ui\.[a-z0-9.-]+$`. The `UI_KEYS` test compares the union over all UI files except `ui-keys.ts` with `new Set(UI_KEYS)`.

Constraints this puts on UI source text, so that `strip` stays correct and the term scan stays clean:

- No literal text in JSX. A raw apostrophe or quote in JSX text would be read as a string start. All text comes from `t()`.
- No template literal that holds another template literal.
- No comment or identifier that contains a Forbidden_Term as a substring. Words such as "highlight", "dimension", "colour", "delight", and "ground-level light" are out. Prefer "active", "emphasis", "theme value".
- Never write `document`, `window`, or the other forbidden globals, even in a property name of the UI's own types.

### Test fixture additions (`tests/fixtures/ui.ts`)

```ts
export function uiCatalogues(lesson: LessonConfig): Catalogues;   // fixture keys without engine.* merged with sharedCatalogues; throws if mergeCatalogues reports a collision
export function makeUiEngine(opts?: { budget?: number; language?: string; lesson?: LessonConfig }):
  { engine: LessonEngine; lesson: LessonConfig; catalogues: Catalogues };
export function toPractise(engine: LessonEngine): void;           // three nextPhase calls
export const decimalsFor: (id: string) => number;                 // "s1" and "g1" -> 2, others -> 0
export function uiAlphabet(state: State, lesson: LessonConfig): Command[];  // correct, wrong value, wrong unit, rejected text, advance, setLanguage en, setLanguage bn
export function makeUnitLesson(): LessonConfig;                   // step answer units "\u03A9", "m", "kg"; given units "A", "m"
```

With `decimalsFor("s1") = 2`, the fixture answer 7777.25 is shown as `7777.25`. `decimalsFor("g1") = 2` shows the given 5 as `5.00`. These are the hand-worked numbers in the tests.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Testing by properties applies only to the parts below that have a meaningful "for all". Those are the pure helpers, the source scans, the catalogue checks, and the mirror of the snapshot in the DOM. Component structure, focus, CSS text, and package exports use example tests (see Testing Strategy).

As in the engine design, no property-testing library is added. Each property is one plain Vitest test over an enumerated set, tagged `Feature: shared-ui, Property N: <title>`:

- File and key properties (1, 2) enumerate the real files and keys.
- Property 3 enumerates every unit sequence over the alphabet `kg`, `m`, `s`, `\u03A9`, `null`, with 1 to 3 Step answers and 0 to 3 Given_Values. That is (5 + 25 + 125) × (1 + 5 + 25 + 125) = 24,180 problems, and each is a pure call. Each problem is also called with its Steps and Given_Values reversed.
- Property 4 enumerates a fixed list of typed texts crossed with unit choices.
- Properties 5, 6, and 8 walk every sequence of exactly 2 commands from `uiAlphabet` (7 commands, 7 × 7 = 49 sequences per Budget). Property 5 walks 98 sequences on fixture lessons with Budgets 3 and 5. Properties 6 and 8 walk 196 sequences on fixture lessons with Budgets 1, 2, 3, and 5, and assert that their revealed-Step check count is above 0. Longer paths, such as running the budget out, are covered by the two hand-worked ladder examples. Each sequence gets a fresh engine and one render. Commands are applied through the engine inside `act()`, and the DOM is checked after each command (every prefix). The alphabet is a function of the current state, because each Step has its own correct answer and unit.
- Property 7 enumerates a list of `data` values: `undefined`, `null`, `0`, `""`, `false`, a number, a string, an array, a plain object, a frozen object, a class instance, and an object with a cyclic reference.
- Each property test passes `{ timeout: 120_000 }`, as in the engine tests.

### Property 1: UI keys are complete, consistent, and collision-free

For any key `k` in `UI_KEYS`, `k` starts with `ui.`, does not start with `engine.`, exists in both `sharedCatalogues.en` and `sharedCatalogues.bn`, and has a non-empty trimmed text with Western digits only in both. For any `ui.` key in either shared catalogue, the key is in `UI_KEYS`. For any Bengali `ui.` entry, the entry is an object with `review` equal to `needs-review`. The set of string literals starting with `ui.` in the UI files (outside `ui-keys.ts`) equals `UI_KEYS`. `checkParity(sharedCatalogues)` has no errors. `uiCatalogues(lesson)` succeeds (it throws on any `key-collision`) and contains every `UI_KEYS` key. No `UI_KEYS` name or text matches the Forbidden_Terms.

**Validates: Requirements 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 17.2, 17.3, 18.19**

### Property 2: Every source file follows its zone's rules

For any `.ts` or `.tsx` file under `skeleton/src/`, `scanSource` reports no offence. In particular: no file outside the Hooks_File and the UI_Folder imports `react` or `react-dom`; no Engine_Core file imports the Hooks_File or any UI file; no file uses a forbidden global or imports from `/apps`; and no UI file has a value import from the Engine_Core other than `displayNumber`. For any UI file, `scanBannedCalls` reports nothing and `scanForbiddenTerms` reports nothing.

**Validates: Requirements 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 4.5, 4.7, 16.1, 17.1, 17.4, 18.18**

### Property 3: Unit options equal the config strings

For any Problem, `unitOptions(problem)` has no duplicate and no `null`. Each element equals, character for character, a unit string in the Problem's Step answers or Given_Values. The list holds every non-null unit string of the Problem exactly once, in the order of the default `Array` sort on strings. Compared with an independent reference `[...new Set(allNonNullUnits)].sort()`, the two lists are equal. For any permutation of the Steps and of the Given_Values (the enumeration includes the reversal of each), the list is identical, so config order does not show which unit is the answer. The same list, preceded by the empty option, is what the rendered `<select>` holds for a sample of these Problems.

**Validates: Requirements 10.4, 10.5, 18.11**

### Property 4: Submit receives the text exactly as typed

For any typed text (including the empty string, leading and trailing spaces, Bengali digits, mixed Bengali and Western digits, `1e3`, a lone minus sign, and a very long digit string) and any unit choice (the empty option or any option), submitting the form calls `engine.submit` exactly once, with a first argument strictly equal to the typed text and a second argument equal to the chosen option string, or `null` for the empty option.

**Validates: Requirements 4.3, 10.6, 10.10, 10.11, 16.4, 18.10**

### Property 5: The Practise_Panel mirrors the snapshot

For any sequence of commands and any point in it with Phase `practise`, the rendered panel satisfies all of these, with each number equal to `displayNumber(snapshot value, decimals)` and containing only Western digits in both Languages:

- The budget text equals `` `${label} ${displayNumber(budgetRemaining, 0)} ${of} ${displayNumber(budget, 0)}` ``.
- The step position text uses `stepIndex + 1` and `stepStatus.length`.
- The hint level text appears if and only if `feedback.hintKey` is not `null`, and uses `hintLevel`.
- The message element appears if and only if `feedback.messageKey` is not `null`, with the translated text of that key.
- The Answer_Input, Unit_Dropdown, and Submit_Button are disabled if and only if `answerState` is `correct` or `revealed`, and the Advance_Button is present under the same condition.
- The `lang` attribute of the App_Root equals `language`.
- After a rejected input, the budget text and hint level text equal those before the submit.

**Validates: Requirements 4.4, 9.6, 10.12, 11.2, 11.3, 11.8, 12.1, 12.2, 12.3, 13.4, 13.5, 16.2, 16.3**

### Property 6: Solution text is shown exactly when its Step is revealed

For any sequence of commands and any point in it with Phase `practise`, and for any Step `i` of the Problem, the translated solution text of Step `i` appears in the document exactly once if `stepStatus[i]` is `revealed`, and does not appear if it is `solved` or `unresolved`. For any Step `i` that is `revealed` and is not the current Step, the translated prompt of Step `i` appears in the same worked-list item as its solution text and before it, and for the current Step the prompt text appears once in the whole panel (the `<h3>`). The fixture catalogue gives each Step a distinct prompt text so these checks are exact. The revealed Correct_Answer number of Step 1 (7777.25 in the fixture) appears if and only if Step 1 is `revealed`. While `answerState` is `pending` or `wrong`, no solution text of the current Step appears.

**Validates: Requirements 9.7, 11.10, 13.2, 13.3, 13.6, 18.12**

### Property 7: The Slot receives the data value unchanged

For any `data` value in `PhaseContent.data`, a render-function Slot is called once per render with a `SlotContext` whose `data` is the same value (`Object.is`) and whose `keys` equal the Phase_Content keys, and whose `state` is the current snapshot. For any React node used as a Slot, the node is rendered inside the screen's region and the screen's other content is unchanged.

**Validates: Requirements 8.4, 8.5**

### Property 8: A Language switch changes text only

For any sequence of commands, and any point in it with Phase `practise`, calling `setLanguage` with the other Language produces a DOM in which every digit run in the text is the same, the element tag structure and the `disabled` and `aria-pressed` attributes are the same, the App_Root `lang` is the new Language, and `engine.submit` was called zero times by the switch. The shown parts of the Feedback_Panel and the Revealed_Step_Display are the translations of the same keys.

**Validates: Requirements 7.6, 11.9, 18.13**

## Error Handling

| Case | Behaviour |
| --- | --- |
| A UI key or an App key is missing from a catalogue | `translate` throws `MissingTranslationError`. The UI does not catch it and does not fall back (R5.9). The render fails loudly. The App may put an error boundary around the UI. |
| `state.problemId` or `state.stepId` not in the `lesson` prop | `findProblem` or `findStep` throws an `Error` that names the id (R9.3). |
| A required `State` field is `null` in `practise`, or `stepStatus.length` differs from the Problem's Step count | `readPractise` throws an `Error` that names the field. This cannot happen with a matching config. |
| `decimalsFor` returns a value that is not an integer from 0 to 20, or a value is not finite | `displayNumber` throws `RangeError`. Not caught. |
| A command returns `{ ok: false, ... }` | The result is dropped. The UI shows whatever the snapshot says (R4.6, R8.10, R13.8). Buttons are disabled or hidden in the cases where the engine would refuse, so the Learner normally cannot trigger it. |
| `submit` returns a rejected-input outcome | The result is dropped. The message comes from `state.feedback.messageKey` (R4.6, R11.2). |
| A component is rendered outside its Phase | It renders `null` (R4.8). |
| Phase_Content `data` is absent | `SlotContext.data` is `undefined`. |
| Component rendered with an engine from `createLessonEngine` only | Not checked. The prop type is `LessonEngine`. |

## Testing Strategy

Property-based testing applies to the pure helpers (`unitOptions`), the source scans, the catalogue checks, and the DOM mirror of the snapshot. It is done as enumerated tests with no library, as in `skeleton-engine`. It does not apply to layout, CSS, focus order, or the package map, which use example tests. Real browser focus rings and contrast are not checked in jsdom (A9). They are checked by hand.

- Runner: `npm test` from the root. This runs `typecheck` (Engine_Core, UI_Folder, tests) and then `vitest --run`.
- Environment: default `node`. Only the six `ui-*.test.tsx` files that render switch to `jsdom`, each with `// @vitest-environment jsdom` as the first line.
- Libraries: Vitest, jsdom, `@testing-library/react` and `@testing-library/dom` only. No dependency is added.
- Fixtures: neutral arithmetic from `tests/fixtures/arithmetic.ts` plus `tests/fixtures/ui.ts`. No Physics or Trade checker content.
- Every test with a number has a hand-worked example in a comment.
- A spy on `engine.submit`, `engine.setLanguage`, `engine.advance`, and `engine.nextPhase` is made with `vi.spyOn(engine, "submit")`. The hook's command functions call `engine.submit(...)` at call time, so the spy sees every call.

Hand-worked ladder example for Budget 3 (R18.6), on `p1` with Step 1 correct answer 7777.25 kg, in `ui-practise.test.tsx`:

```
Start: budget text "Wrong tries left 3 / 3", hint level 0, no feedback.
Wrong try 1 ("1", kg): budget 3 -> 2, hint level 0 -> 1. Shows hint1 text, "2 / 3".
Wrong try 2:           budget 2 -> 1, hint level 1 -> 2. Shows hint2 text, "1 / 3".
Wrong try 3:           budget 1 -> 0 (budget end). Step 1 revealed, Steps 2 and 3 revealed.
                       Shows "0 / 3", the solution text of s1 in the result area,
                       the prompt and solution of s2 and of s3 in the worked list
                       (prompt above solution), and the Advance_Button.
```

Hand-worked example for Budget 5 with three Steps (R18.7):

```
4 wrong tries on s1: budget 5 -> 1, hint levels 1, 2, 3, then the 4th wrong try (hint level 3) reveals s1 (ladder).
Text "1 / 5". Advance -> s2: budget still 1, hint level 0, no hint text.
1 more wrong try on s2: budget 1 -> 0 (budget end). s2 and s3 revealed. Text "0 / 5".
Worked list: s1 (revealed earlier), s3, each with its prompt above its solution. Current result area: s2 (solution only; the prompt is the panel heading).
```

### Requirement map

| Req | Implemented in | Covered by |
| --- | --- | --- |
| 1 | `skeleton/tsconfig.json`, `src/ui/tsconfig.json`, root `package.json` script, `src/ui/*` | Property 2 and `source-scan.test.ts` (1.2 to 1.7); `npm run typecheck` (1.8 to 1.10, 1.12, 1.13); `ui-entry.test.ts` reads `skeleton/package.json` only (not the root `package.json`) for no new dependency (1.11) |
| 2 | `skeleton/package.json`, `src/ui/index.ts` | `ui-entry.test.ts` (2.1 to 2.3); `source-scan.test.ts` (2.4 to 2.11, in-memory cases of 2.10) |
| 3 | steering and engine design edits (see below) | task list review (3.1 to 3.5); no runtime test |
| 4 | all `src/ui/*.tsx` | Properties 2, 4, 5; `ui-screens.test.tsx` and `ui-practise.test.tsx` (4.1, 4.2, 4.6, 4.8); `ui-source-rules.test.ts` (4.5); scan for globals (4.7) |
| 5 | `src/ui/ui-keys.ts`, `i18n/en.json`, `i18n/bn.json` | Property 1; `ui-keys.test.ts` (5.6, 5.8); a render with one missing key (5.9); a render check that all visible text comes from the catalogue (5.1) |
| 6 | `src/ui/button.tsx`, `ui.css` | `ui-button.test.tsx` (6.1 to 6.7); `ui-css.test.ts` (6.8 focus rule); the disabled look of 6.5 is checked by review of `ui.css`, with no CSS test |
| 7 | `src/ui/language-toggle.tsx`, `app-root.tsx` | `ui-language.test.tsx` (7.1 to 7.9); Property 8 |
| 8 | `src/ui/phase-screen.tsx`, `screens.tsx`, `slot.ts` | `ui-screens.test.tsx` (8.1 to 8.3, 8.5 to 8.12); Property 7 (8.4, 8.5) |
| 9 | `src/ui/practise-panel.tsx`, `practise-config.ts` | `ui-practise.test.tsx` (9.1 to 9.5, 9.8); `ui-config.test.ts` (9.3); Properties 5, 6 (9.6, 9.7) |
| 10 | `src/ui/practise-parts.tsx` (`AnswerForm`), `practise-config.ts` | `ui-practise.test.tsx` (10.1 to 10.3, 10.7 to 10.9, 10.13, 10.14); Properties 3, 4, 5 (10.4 to 10.6, 10.10 to 10.12) |
| 11 | `practise-parts.tsx` (`FeedbackPanel`) | `ui-practise.test.tsx` (one test per engine message, misconception, hint ladder: 11.1 to 11.7); Properties 5, 6, 8 (11.8 to 11.10) |
| 12 | `practise-parts.tsx` (`BudgetDisplay`) | Property 5 (12.1 to 12.3, 12.5); `ui-practise.test.tsx` (12.3 new Problem, 12.4 one text node) |
| 13 | `practise-panel.tsx`, `practise-parts.tsx` (`RevealedStepDisplay`) | `ui-practise.test.tsx` (13.1, 13.7 to 13.10); Property 6 (13.2, 13.3, 13.6); Property 5 (13.4, 13.5); focus tests (13.10, 18.17) |
| 14 | all components, `ui.css` | `ui-a11y.test.tsx` (14.1 to 14.5, 14.7, 14.8); `ui-css.test.ts` (14.6) |
| 15 | `ui.css` | `ui-css.test.ts` (the Theme_Properties defined on `.hh-root`, as in R18.15; no literal colour outside `.hh-root`; no `animation`, `transition` or `@keyframes`); the other criteria of R15 are checked by review of `ui.css`, with no CSS test |
| 16 | all components that show a number | Property 5 (16.2, 16.3); Property 4 (16.4); Property 2 (16.1) |
| 17 | `ui-keys.ts`, all `src/ui` files | Properties 1 and 2 (17.1 to 17.4) |
| 18 | `/tests` | this list; `ui-entry.test.ts` (18.20, 18.21); each file named above |

### Test plan by file

- **`source-scan.test.ts`**: keeps its existing cases. New in-memory cases: React import in `skeleton/src/ui/a.tsx` (clean), in `skeleton/src/b.ts` (offence), `window` in `skeleton/src/ui/a.tsx` (offence), `skeleton/src/x.ts` importing `./ui/index` (offence `ui/index`), `skeleton/src/x.ts` importing `./react` (offence `react.ts`), a UI file with `import { createLessonEngine } from "../engine"` (offence `createLessonEngine`), with `import { displayNumber } from "../index"` (clean), and with `import type { State } from "../types"` (clean). The "real files" block uses `readdirSync(srcDir, { recursive: true })`, filters `.ts` and `.tsx`, and keeps the path with its sub-folder.
- **`ui-source-rules.test.ts`**: Property 2 for banned calls and terms on real files, and on in-memory strings for the scanners (`parseFloat(x)` offence, `Number(x)` offence, `Number.isFinite` offence through `isFinite`, `displayNumber(x, 2)` clean, `highlight` in a comment offence with the line number). `scanForbiddenTerms` flags Forbidden_Terms anywhere in a UI `.ts`/`.tsx` file, strings included; `--hh-*` names appear only in `ui.css`, which it does not scan. Property 1 literal check.
- **`ui-keys.test.ts`**: Property 1, the R5.6 list as a subset check, `checkParity`, `needsReviewKeys`.
- **`ui-css.test.ts`**: reads `ui.css`. Splits it into blocks by `}`. Four checks: (a) the fifteen Theme_Properties are defined in the `.hh-root` block (R18.15); (b) a block with `:focus-visible` exists and has `outline` width of at least 2px and `outline-offset` of at least 2px (R14.6, R18.15); (c) outside `.hh-root` no declaration holds a hex colour, `rgb(`, `hsl(` or a named colour from a fixed list of 38 names (`transparent` and `currentColor` are allowed); (d) the file has no `outline: none`, `outline: 0`, `animation`, `transition`, `@keyframes` or inline `style=`.
- **`ui-entry.test.ts`**: `skeleton/package.json` `exports` has exactly the three mappings of R2.1. `Object.keys(await import("skeleton"))` shares no name with `Object.keys(await import("skeleton/react"))` except none (the two sets are disjoint). `vitest.config.ts` text has `environment: "node"`. Every test file without a rendering test has no `@vitest-environment` docblock, and every `ui-*.test.tsx` has `// @vitest-environment jsdom` as its first line. Under `node`, `typeof globalThis.document` is `"undefined"`, which shows the engine tests run with no DOM.
- **`ui-config.test.ts`**: Property 3; `unitOptions` on the `makeUnitLesson` Problem returns `["A", "kg", "m", "\u03A9"]` while first-appearance order is `["\u03A9", "m", "kg", "A"]`, and `unitOptions` of the reversed Problem is equal; a `null` unit is never listed; `"\u03A9"` (U+03A9) is kept exactly and sorts after `"m"`; `findProblem` and `findStep` throw with the id in the message; `readPractise` throws on a `null` field.
- **`ui-button.test.tsx`**: both variants and their classes; default variant; `type` default and `type="submit"`; disabled does not call `onClick`; `fireEvent.click` on an enabled Button calls it once; no `style` attribute.
- **`ui-language.test.tsx`**: one `setLanguage("bn")` call, one `setLanguage("en")` call; `aria-pressed` pairs; `lang` on the group buttons and on `.hh-root` in the same render; labels change after the switch; the check icon is `aria-hidden`; Property 8.
- **`ui-screens.test.tsx`**: each screen's heading, paragraphs in order, Slot as nodes, Slot as a function, next button calls `nextPhase` once and shows the right label, `nextDisabled`, `null` in another Phase, no button on the Completed_Screen, Property 7. Focus (R8.12, R18.16), each run twice, once plainly and once inside `<StrictMode>`: (1) after the first render in `predict`, `document.activeElement` is not the heading and is `document.body`; (2) with all four screens mounted, after `nextPhase()` inside `act()` the Observe_Screen heading is the active element; (3) after the next two `nextPhase()` calls the Explain_Screen heading and then the Practise_Panel prompt (not a screen heading) hold focus, and each earlier heading is not focused; (4) a screen first rendered when the engine is already in its own Phase does not move focus; (5) under StrictMode, the focus spy on the heading (`vi.spyOn(HTMLElement.prototype, "focus")`) is called 0 times on mount and exactly once per Phase change.
- **`ui-practise.test.tsx`**: the two worked ladder examples above; misconception name and reason in separate elements; one test per engine message with the budget unchanged for the four rejections; Bengali-digit and mixed-digit texts through Property 4, and the engine accepting them (the Bengali digits for 40 give a `correct` result on Step 3); empty option submits `null`; with `makeUnitLesson` the `<select>` options after the empty one read `A`, `kg`, `m`, `Ω` (hand-worked: config first-appearance order is `Ω`, `m`, `kg`, `A`, which differs), the same on every Step so the order does not show the answer unit, and the last option's text equals `"\u03A9"` exactly (code point 0x3A9, not the Ohm sign U+2126) and submits that exact string; worked-list items show the Step's translated prompt above its solution, and the current Step's result shows no repeated prompt; the budget and step texts read `2 / 3` in English and in Bengali; focus on the prompt at start and after `advance`; `document.activeElement` is the Advance_Button after a correct answer and after a reveal (compared by element, read in the test file only); Properties 4, 5, 6; the 18.13 language checks.
- **`ui-a11y.test.tsx`**: Live_Region present with `aria-live="polite"` before and after feedback; labels linked by `for` and `id`; every icon has `aria-hidden="true"` and a text sibling; no `tabIndex` above 0 in the rendered DOM; the form has no key handler (the full keyboard sequence of R14.8 is covered by the native element types and `fireEvent.submit`).

## Steering and design-document updates

Requirement 3 asks for a list of changes. They are made by tasks, not by this design.

1. **`.kiro/steering/tech.md`**: add a section after "Stack":

   > ## Source rules for `/skeleton`
   > - The Engine_Core (`skeleton/src` except `react.ts` and `ui/`) has no React and no DOM types, and does not use browser globals.
   > - React and DOM types are allowed only in `skeleton/src/react.ts` and `skeleton/src/ui/`.
   > - The shared UI uses plain CSS with `--hh-*` custom properties. No UI framework, no CSS-in-JS, no inline styles.
   > - The Engine_Core is type-checked without the DOM lib. The UI folder has its own `tsconfig.json` with the DOM lib. Root `typecheck` runs both.

2. **`.kiro/steering/structure.md`**: replace the `/skeleton` bullet with:

   > - `/skeleton`: workspace package. Both apps import it by package name.
   >   - `skeleton/src/`: the engine (Engine_Core), i18n helpers, and checks. No React.
   >   - `skeleton/src/react.ts`: the two React hooks.
   >   - `skeleton/src/ui/`: shared React UI, exported as `skeleton/react`. `ui.css` is exported as `skeleton/ui.css`.
   >   - `skeleton/i18n/`: shared strings, including the `ui.` keys.
   >   - The key prefixes `engine.` and `ui.` are reserved for `/skeleton`.

   `product.md` and `content.md` need no change (R3.4).

3. **`.kiro/specs/skeleton-engine/design.md`**:
   - Line 50: replace "Only `react.ts` does, and it is reached only through `skeleton/react`." with the rule that only `react.ts` and files under `skeleton/src/ui/` import `react`, and `skeleton/react` is the UI entry.
   - Line 58 (`package.json` row): `"./react"` → `src/ui/index.ts`; add `"./ui.css"`.
   - Line 60 (`tsconfig.json` row): add `exclude: ["src/ui"]`.
   - Line 73 (`src/react.ts` row): drop "The only file that imports `react`"; add a row for `src/ui/` and `src/ui/ui.css`.
   - Line 93 (`source-scan.test.ts` row): the scan covers `skeleton/src/` recursively with three zones.
   - Line 371: "Only `react.test.tsx` switches to `jsdom`" becomes "Only test files that render React switch to `jsdom`".
   - Line 395 (Requirement 17 map row): "only `react.ts` imports `react`" becomes "only `react.ts` and `skeleton/src/ui/` import `react`; no Engine_Core file imports `react.ts` or `ui/`".
   - Line 98 (devDependencies) does not change.

4. **`tests/i18n.test.ts`** line 152: expected value becomes the five engine keys plus all `ui.` keys of `sharedCatalogues.en`, sorted (differences row 7).

## Known gaps

- A Phase_Screen that mounts fresh after a Phase change (an App that mounts only the active screen with a `switch`) does not move focus, because focus moves only on a Phase change seen after the first render (R8.12). Mounting all four screens avoids this.
- The Source_Scan reads text, not types. A number placed straight into JSX (for example `{state.budget}`) is not caught by the scan. Property 5 catches it, because the text then differs from the `displayNumber` form only when decimals are not 0, and the review rule in R16.1 covers the rest.
- The `decimalsFor` callback uses one id space for Given_Value ids and Step ids. If an App reuses an id, it must return the same decimals for both.
- Colour contrast and real focus rings are checked by hand, not in jsdom (A9).
