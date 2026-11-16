# Design Document

## Overview

The engine is one pure function, `update(state, command, config) -> { state, events, result }`. It holds every rule: phases, hint ladder, budget, answer checking, feedback, events. A thin wrapper, `createLessonEngine`, holds the current state, calls `update`, commits the result, and delivers events to listeners. A React hook reads the wrapper through `useSyncExternalStore`.

The split keeps the rules testable without listeners, timers, or a DOM. Wrapper tests only cover holding, ordering, and delivery.

Scope is exactly Requirements 1 to 18. Nothing is added beyond them except the small items listed under "Decisions".

### Decisions

| # | Decision |
| --- | --- |
| a | State is immutable. `update` never mutates its input. The wrapper deep-freezes each state it commits, and that frozen object is the snapshot (R12.3, R12.4). |
| b | Phase_Content, with its App data value (may not be JSON), is exposed by `getPhaseContent()`, not by the snapshot (R4.7, R12.2). |
| c | `update` returns `result: { ok: true, answer? } \| { ok: false, code, command, phase }` with stable codes. When `ok` is false, `state` is the same object as the input and `events` is empty. |
| d | Event common fields are computed from the new state after the whole command is applied (R11.3, R11.4). |
| e | Budget exhaustion runs inside one `update` call: reveal current Step, reveal later Steps, then events in the R11.14 order. |
| f | i18n is separate. The engine returns keys only. `translate(catalogues, key, lang)` throws `MissingTranslationError`. The factory takes the merged catalogues only to validate keys (R3.16). |
| g | `useLessonEngine(engine)` returns `{ state, submit, advance, nextPhase, setLanguage }`. `useTranslate(engine, catalogues)` returns a translate function bound to the engine language. It re-renders on `language-changed` because it reads the same snapshot. |
| h | A command sent from inside a listener is processed normally. Requirements define no rule for nested delivery order (see Known gaps). |
| i | The state has no hidden fields. `State` is exactly the R12.1 snapshot. "Problem ended" is derived: no entry of `stepStatus` is `unresolved`. Wrong_Tries used is `budget - budgetRemaining`. The current Problem index is found by `problemId` (ids are unique per lesson, R3.15). |
| j | `step-revealed` carries an extra `revealedStepId`. Common `stepId` is the current Step (R11.4), so without it the events for later Steps on budget exhaustion cannot be told apart. |
| k | Rejected input is `ok: true` with `answer.kind = "rejected"`, not an error. It changes only `feedback` (R12.9) and emits no event (R11.15). It commits a new State (new `feedback`) and notifies state subscribers. |
| l | After the last Problem ends, the Phase stays `practise` and the final state (`answerState`, `feedback`, `stepStatus`, `hintLevel`, `budgetRemaining`, `budget`, ids) stays in the snapshot. The next `advance` moves the Phase to `completed`, nulls the snapshot (R12.5), and publishes `phase-changed` (R4.5, R5.4). The App can therefore show the final Step and its feedback until the learner presses advance. |
| m | `displayNumber` rounds the exact double value half away from zero using `toFixed` on the magnitude. A decimal tie such as 1.005 is not a tie in binary and rounds down. `-0.00` becomes `0.00`. For magnitude ≥ 1e21 it uses `BigInt(x).toString()` plus zeros. Invalid `decimals` or non-finite input throws `RangeError`. |
| n | Whitespace trimming uses space, tab, CR, LF only (A15), through one `trimWs` helper in `parse.ts`. Key-text emptiness (R13.5) uses `/\S/`. |
| o | `skeleton` exports `.ts` source with no build step. Vite compiles it for apps, Vitest for tests. |
| p | Engine-owned message keys are `engine.message.<reason>` for the five reasons. |
| q | `npm test` runs `typecheck` first, then `vitest --run`. R1.7 and R2.11 are compiler checks, and Vitest does not type-check. |

## Architecture

```mermaid
flowchart LR
  App[App / React component] -->|"submit / advance / nextPhase / setLanguage"| W[createLessonEngine wrapper]
  W -->|"state, command, config"| U["update() pure"]
  U -->|"{ state, events, result }"| W
  W -->|commit frozen state| S[(current snapshot)]
  W -->|"events, in order (subscribe)"| L[Listeners]
  W -->|"once per committed state, after events"| SS[State subscribers]
  S -->|getState| H[useLessonEngine via useSyncExternalStore]
  SS -->|"subscribeState (stable fn)"| H
  H --> App
```

The wrapper does only five things: hold state, call `update`, commit, deliver events to Listeners, notify state subscribers. If `result.state` is the same object as before, it commits nothing and notifies nobody. Otherwise it commits, delivers the events to Listeners (none for rejected input), then notifies the state subscribers once.

`skeleton` (Engine_Core) never imports `react`. Only `react.ts` and files under `skeleton/src/ui/` import `react`, and `skeleton/react` is the UI entry.

## Components and Interfaces

### Files in `/skeleton`

| File | Holds |
| --- | --- |
| `package.json` | name `skeleton`, `type: module`, `exports` `"."` → `src/index.ts` and `"./react"` → `src/ui/index.ts` and `"./ui.css"` → `src/ui/ui.css`, `react` peer dependency (optional, used only by `skeleton/react`) |
| `tsconfig.json` | `strict`, ES2022, `moduleResolution: Bundler`, `resolveJsonModule`, includes `src` and `i18n/*.json`, `exclude: ["src/ui"]` |
| `i18n/en.json` | five engine-owned messages, English plain strings |
| `i18n/bn.json` | same five keys in Bengali, each `{ text, review: "needs-review" }` |
| `src/types.ts` | config types, `Tolerance`, `Catalogue`, `Language`, `Phase`, `AnswerState`, `State`, `Feedback`, `Command`, `CommandResult`, `ErrorCode`, `EngineEvent` union |
| `src/constants.ts` | `DEMO_BUDGET = 5`, `REAL_BUDGET = 8`, the five engine-owned message keys |
| `src/parse.ts` | `parseAnswer` (Bengali-digit conversion), `displayNumber`, `trimWs` |
| `src/check.ts` | `checkAnswer` (tolerance, unit equality, first-match misconception), `withinTolerance` |
| `src/validate.ts` | `validateLesson` (all errors in one pass, fixed traversal order) |
| `src/i18n.ts` | `mergeCatalogues`, `translate`, `MissingTranslationError`, `needsReviewKeys`, `sharedCatalogues` |
| `src/catalogue-checks.ts` | `checkParity` (parity, `review-status-missing`, `non-western-digit`), `checkMisconceptionKeys` |
| `src/update.ts` | `initialState`, `practiseStateAt`, the pure `update` |
| `src/engine.ts` | `createLessonEngine` wrapper |
| `src/testing.ts` | `assertMisconceptionsMatch` helper (R10.9). No test-framework import; it throws `Error`. |
| `src/index.ts` | Engine_Core exports (everything above except `react.ts`) |
| `src/react.ts` | `useLessonEngine`, `useTranslate`. |
| `src/ui/`, `src/ui/ui.css` | shared React UI (entry `src/ui/index.ts`, exported as `skeleton/react`) and its plain CSS (exported as `skeleton/ui.css`) |

### Files in `/tests` (and root)

| File | Holds |
| --- | --- |
| `fixtures/arithmetic.ts` | neutral arithmetic lesson builder `makeLesson({ budget, steps, problems })`, `testCatalogues(lesson)` (en and bn entries for every key it uses), `walkSequences(start, config, alphabet, maxDepth, visit)` (a depth-first walker over the command tree; it calls `visit(parent, command, child, events, path, result)` once per node, computing each child state with one `update` call from its parent; `alphabet` may be a function of the parent state, because each Step has its own correct answer and unit; the property tests call it with `start` from `practiseStateAt(...)` and `maxDepth` at most 5) |
| `parse.test.ts` | `parseAnswer` cases and `displayNumber` (R6, R18.6) |
| `check.test.ts` | tolerance, units, misconception matching. Worked examples in comments: absolute 4±0.5, relative 8 with 0.25, 4.5004 vs 4.50 (R18.2, R18.3, R18.5) |
| `validate.test.ts` | one broken config per error code, order, one pass, config unmodified, `unit-empty` (empty and whitespace-only unit on a Correct_Answer and on a Given_Value, and `null` accepted), `@ts-expect-error` type cases |
| `update.ladder-budget.test.ts` | Budget 3, 4, 5, 8, hand-worked in comments (R18.4) |
| `update.events.test.ts` | event order on the ladder-reveal and budget-reveal paths, with and without a misconception; common fields; event names (R18.7) |
| `update.phases.test.ts` | phase machine, Practise flow, `advance`, multi-Problem, Phase stays `practise` when the last Problem ends and the next `advance` completes the Lesson, error codes (R4, R5) |
| `update.feedback.test.ts` | R12 feedback rules, rejected input, unit-missing, engine-owned message keys |
| `properties.test.ts` | the six properties below, checked at every node of the depth-first command tree (depth at most 5) walked from `practiseStateAt(...)`, on fixture Budgets 3, 4, 5, and 8. Each `test(...)` passes `{ timeout: 120_000 }` as its second argument, because the Vitest default of 5 seconds is too short for about 150,000 `update` calls |
| `engine.test.ts` | wrapper: factory results, subscribe, `subscribeState` (order, once per commit, after events, throwing state subscriber), rejected input notifies once and publishes no event, same-language switch notifies nobody, order, throwing listener, snapshot immutability, `getPhaseContent`, language switch mid-problem (R18.10) |
| `i18n.test.ts` | merge, collision, `translate`, `needsReviewKeys` |
| `catalogue-parity.test.ts` | `checkParity` on the shared catalogues (R18.8), `checkMisconceptionKeys`, crafted failing catalogues |
| `misconception.test.ts` | `assertMisconceptionsMatch` on the fixture, and on a broken copy that must fail |
| `source-scan.test.ts` | forbidden imports and globals in `/skeleton/src`, scanned recursively with three zones (R18.9). A `scanSource(path, text)` function is tested on in-memory bad strings. |
| `react.test.tsx` | first line `// @vitest-environment jsdom`. `@testing-library/react`. Covers R17, including: two components on the same engine both re-render after a rejected submit. |
| `tsconfig.json` | extends `/skeleton/tsconfig.json`, adds `jsx: react-jsx`, includes the tests |

Root files this spec relies on: `/vitest.config.ts` (include `tests/**/*.test.{ts,tsx}`, default environment `node`, `globals: false`) and root `/package.json` scripts `typecheck` (`tsc --noEmit -p skeleton` and `-p tests`) and `test` (`npm run typecheck && vitest --run`).

DevDependencies (root): `typescript`, `vitest`, `react`, `react-dom`, `@types/react`, `@types/react-dom`, `jsdom`, `@testing-library/react`, `@testing-library/dom` (peer of `@testing-library/react`). No fast-check or other new libraries.

### Public API

```ts
// update.ts
export function initialState(config: LessonConfig, language: Language): State;
export function update(state: State, command: Command, config: LessonConfig): UpdateOutput;
export interface UpdateOutput { state: State; events: EngineEvent[]; result: CommandResult }

// engine.ts
export function createLessonEngine(
  config: LessonConfig, catalogues: Catalogues, language: string,
): CreateResult;
export type CreateResult =
  | { ok: true; engine: LessonEngine }
  | { ok: false; code: "language-unsupported" }
  | { ok: false; code: "config-invalid"; errors: ValidationError[] }; // errors unchanged from validateLesson
export interface LessonEngine {
  getState(): State;                       // frozen; same object until state changes
  getPhaseContent(): PhaseContent | null;  // null in practise and completed
  subscribe(listener: Listener): () => void; // Engine_Events only; stable function, not `this`-bound
  subscribeState(subscriber: () => void): () => void; // stable, not `this`-bound; see rules below
  submit(text: string, unit: string | null): CommandResult;
  advance(): CommandResult;
  nextPhase(): CommandResult;
  setLanguage(language: string): CommandResult; // string so bad values reach the runtime check
}
export type Listener = (event: EngineEvent) => void;
```

`subscribeState` rules (R11.11):
- Every state subscriber is called once, synchronously, in subscription order, after the new state is committed and after all Engine_Events of that command are delivered to Listeners.
- It is called whenever a command commits a new State object. That includes rejected input (only `feedback` changes) and commands with events.
- It is not called when `update` returns the same State object (error results, same-language switch).
- `subscribe` and `subscribeState` each iterate over a copy of their list. A throwing Listener or state subscriber is logged with `console.error` and skipped (R11.10, R11.11).

```ts
// parse.ts
export function parseAnswer(text: string):
  | { ok: true; value: number }
  | { ok: false; reason: "empty-input" | "not-a-number" | "out-of-range" };
export function displayNumber(value: number, decimals: number): string;

// check.ts
export function checkAnswer(step: StepConfig, value: number, unit: string | null):
  | { kind: "correct" }
  | { kind: "rejected"; reason: "unit-missing" }
  | { kind: "wrong"; reason: "incorrect-value" | "unit-mismatch";
      misconception: { id: string; nameKey: string; reasonKey: string } | null };

// validate.ts   (config is unknown: runtime shape faults are errors, not crashes)
export function validateLesson(config: unknown, catalogues: Catalogues): ValidationError[]; // [] = valid
export interface ValidationError { code: ValidationCode; path: string; key?: string; language?: Language }

// i18n.ts
export function mergeCatalogues(parts: Catalogues[]):
  | { ok: true; catalogues: Catalogues }
  | { ok: false; errors: { code: "key-collision"; key: string; language: Language }[] };
export function translate(catalogues: Catalogues, key: string, language: string): string; // throws MissingTranslationError
export function needsReviewKeys(catalogues: Catalogues, language: Language): string[];
export const sharedCatalogues: Catalogues;

// catalogue-checks.ts
export function checkParity(catalogues: Catalogues): ParityResult;
export function checkMisconceptionKeys(problem: ProblemConfig, catalogues: Catalogues): CatalogueError[];

// testing.ts
export function assertMisconceptionsMatch(problem: ProblemConfig): void; // throws on first failure

// react.ts
export function useLessonEngine(engine: LessonEngine): {
  state: State;
  submit: LessonEngine["submit"]; advance: LessonEngine["advance"];
  nextPhase: LessonEngine["nextPhase"]; setLanguage: LessonEngine["setLanguage"];
};
export function useTranslate(engine: LessonEngine, catalogues: Catalogues): (key: string) => string;
```

React hook notes:
- `useSyncExternalStore(engine.subscribeState, engine.getState)`. The wrapper returns the same frozen object until the state changes, so `getSnapshot` is stable. React handles R17.7 (state change between render and subscribe) and R17.9 (new engine gives new `subscribeState`, so React unsubscribes and resubscribes).
- Command functions call the engine and return its result unchanged (R17.8).
- `useTranslate` reads `state.language` from the same store and calls `translate(catalogues, key, state.language)`. It adds no fallback.

## Data Models

### Config types (`types.ts`)

```ts
type Language = "en" | "bn";
type Phase = "predict" | "observe" | "explain" | "practise" | "completed";
type AnswerState = "pending" | "wrong" | "correct" | "revealed";
type Tolerance = { kind: "absolute"; value: number } | { kind: "relative"; fraction: number };

interface PhaseContent { keys: string[]; data?: unknown }
interface LessonConfig { id: string; predict: PhaseContent; observe: PhaseContent; explain: PhaseContent; problems: ProblemConfig[] }
interface ProblemConfig { id: string; problemType: string; givens: GivenValue[]; assumptionKeys: string[]; budget: number; steps: StepConfig[] }
interface GivenValue { id: string; labelKey: string; value: number; unit: string | null }
interface StepConfig {
  id: string; promptKey: string; answer: { value: number; unit: string | null }; tolerance: Tolerance;
  hint1Key: string; hint2Key: string; hint3Key: string;
  misconceptions: MisconceptionCheck[]; solutionKey: string;
}
interface MisconceptionCheck { id: string; wrongAnswer: number; nameKey: string; reasonKey: string }

type CatalogueEntry = string | { text: string; review: "needs-review" | "reviewed" };
type Catalogue = Record<string, CatalogueEntry>;
type Catalogues = Record<Language, Catalogue>;
```

### State and snapshot

`State` is the snapshot. Plain JSON data only.

```ts
interface State {
  language: Language;
  phase: Phase;
  problemId: string | null;
  stepId: string | null;
  stepIndex: number | null;
  hintLevel: number | null;        // 0..3
  budgetRemaining: number | null;  // 0..budget
  budget: number | null;
  answerState: AnswerState | null;
  feedback: Feedback | null;
  stepStatus: ("unresolved" | "solved" | "revealed")[]; // [] outside practise
}
interface Feedback {
  hintKey: string | null;
  misconception: { nameKey: string; reasonKey: string } | null;
  messageKey: string | null;
}
```

Outside `practise`, every Problem and Step field and `feedback` is `null` and `stepStatus` is `[]` (R12.5).

### Command, result, events

```ts
type Command =
  | { type: "submit"; text: string; unit: string | null }
  | { type: "advance" } | { type: "nextPhase" }
  | { type: "setLanguage"; language: string };

type CommandResult =
  | { ok: true; answer?: AnswerOutcome }   // answer only for submit
  | { ok: false; code: ErrorCode; command: Command["type"]; phase: Phase };
type AnswerOutcome =
  | { kind: "correct" }
  | { kind: "rejected"; reason: "empty-input" | "not-a-number" | "out-of-range" | "unit-missing"; messageKey: string }
  | { kind: "wrong"; reason: "incorrect-value" | "unit-mismatch"; messageKey: string | null;
      misconception: { id: string; nameKey: string; reasonKey: string } | null };

type ErrorCode = "wrong-phase" | "not-allowed" | "problem-ended" | "step-resolved" | "language-unsupported";

interface EventCommon {  // from the new state; all null outside practise (R11.3)
  lessonId: string; phase: Phase; problemId: string | null; stepId: string | null; stepIndex: number | null;
  hintLevel: number | null; budgetRemaining: number | null; budget: number | null; answerState: AnswerState | null;
}
type EngineEvent = EventCommon & (
  | { type: "answer-correct" }
  | { type: "answer-wrong"; reason: "incorrect-value" | "unit-mismatch" }
  | { type: "misconception-matched"; id: string; nameKey: string; reasonKey: string }
  | { type: "hint-shown"; hintKey: string }   // level is common hintLevel
  | { type: "step-revealed"; reason: "budget" | "ladder"; revealedStepId: string; solutionKey: string;
      correctAnswer: { value: number; unit: string | null } }
  | { type: "budget-exhausted" }
  | { type: "step-advanced"; previousStepId: string; newStepId: string }
  | { type: "problem-ended"; endReason: "completed" | "budget-exhausted"; stepsSolved: number; stepsRevealed: number; wrongTries: number }
  | { type: "phase-changed"; from: Phase; to: Phase }
  | { type: "language-changed"; from: Language; to: Language });
```

`update` builds each event's own fields in the R11.14 order, then adds the common fields from the final state.

`ValidationCode` is the R3 code set: `hint-missing`, `hint-key-reused`, `budget-invalid`, `steps-missing`, `assumptions-missing`, `problems-missing`, `phase-content-empty`, `value-not-finite`, `unit-empty`, `tolerance-invalid`, `misconception-overlaps-correct`, `id-duplicate`, `key-missing`.

`validateLesson` walks the config depth-first in the declared field order of the types above (`predict`, `observe`, `explain`, then each Problem and its Steps). It pushes errors as it finds them, and `key-missing` for the five engine-owned keys comes last, with the key as its path. `key-missing` is checked for `en` then `bn` per key. A Correct_Answer `unit` or Given_Value `unit` that is a string empty after trimming (space, tab, CR, LF, via `trimWs`) gives `unit-empty` with the path of that unit. `null` is valid. Paths start at `$`, e.g. `$.problems[0].steps[1].answer.value`. Lesson-level errors use `$`, Problem-level errors use `$.problems[i]`. The one exception is `key-missing` for the five engine-owned keys, whose path is the key itself.

### Rule table: one Wrong_Try in `update` (A1, A2)

A Wrong_Try is a `checkAnswer` result of `kind: "wrong"`. Steps run in this order.

| # | Rule | State change | Events |
| --- | --- | --- | --- |
| 1 | Decrement the budget | `budgetRemaining -= 1` | `answer-wrong` (reason) |
| 2 | Misconception matched (never for `unit-mismatch`) | `feedback.misconception` set | `misconception-matched` |
| 3 | `budgetRemaining === 0` | current Step `revealed` (reason `budget`), every later Step `revealed`, Problem ended; hint level unchanged | `step-revealed` per Step, `budget-exhausted`, `problem-ended` |
| 4 | Else `hintLevel < 3` | `hintLevel += 1`, `answerState = wrong` | `hint-shown` |
| 5 | Else (`hintLevel === 3`) | current Step `revealed` (reason `ladder`); if last Step, Problem ends `completed` | `step-revealed`, then `problem-ended` if last Step |
| 6 | Problem ended (rule 3 or rule 5 on the last Step) | Phase stays `practise` | none (no `phase-changed`) |

Rule 3 wins over rule 5 when both end on the same try (Budget 4). Feedback after the try: `hintKey` for the new level (`null` if revealed), `misconception` from rule 2 or `null`, `messageKey` = the `unit-mismatch` key or `null`.

Other command rules, in one place:

| Command | Allowed when | Otherwise |
| --- | --- | --- |
| `submit` | phase `practise`, Problem not ended, `answerState` is `pending` or `wrong` | `wrong-phase`, `problem-ended`, `step-resolved` (checked in that order) |
| `advance` | `practise`, and either (Step `correct`/`revealed` and not last Step) or (Problem ended and a later Problem exists) or (Problem ended on the last Problem, which moves the Phase to `completed` and publishes only `phase-changed`) | `not-allowed` when the Step is `pending`/`wrong`; `wrong-phase` outside `practise` |
| `nextPhase` | `predict`, `observe`, `explain` | `wrong-phase` |
| `setLanguage` | `en` or `bn` (same language is `ok: true`, no event, same state object) | `language-unsupported` |

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Each property is one plain Vitest test in `properties.test.ts`. The tests walk the command sequences as a tree, depth first, with `walkSequences` (alphabet: correct answer, wrong value, wrong unit, rejected text, `advance`, `nextPhase`, `setLanguage` en, `setLanguage` bn) on fixture lessons with Budgets 3, 4, 5, and 8. The walk STARTS from `practiseStateAt(...)` (a state already in the `practise` Phase at the first Step of the first Problem), not from `initialState`. At each node the state is computed once, from its parent's state with one `update` call, and the walk branches from that state. Sequences are not replayed from the start. Every property is checked at every node of the tree, up to depth 5 (sequences of length at most 5). Each check may use the parent state, the command, the child state, and the events of that one `update` call. Because `nextPhase` is always an error once in `practise`, it stays in the alphabet only as the error case. The walk is exhaustive for the bound, so no property-testing library is needed. Each test is tagged `Feature: skeleton-engine, Property N: <title>`.

The alphabet has 8 commands, so the tree has about 8 + 8^2 + ... + 8^5 = 37,448 nodes per Budget. That is about 150,000 `update` calls over four Budgets, which is the cost of the walk. Depth 5 was chosen over 6 for run time; the Budget 5 path that needs 6 commands is covered by the worked example in update.ladder-budget.test.ts. Replaying each sequence from the start would cost about five times more. If the run is too slow, the walk may skip repeated states, as long as the bounds above stay.

The Vitest default timeout of 5 seconds is too short for about 150,000 `update` calls. Every property test therefore passes an explicit timeout as the second argument of `test(...)`: `{ timeout: 120_000 }` (120 seconds, a chosen value that can be changed).

### Property 1: Budget is bounded and never rises within a Problem

For any command sequence and any Problem, `budgetRemaining` within that Problem never increases and always stays between 0 and `budget`. It drops by exactly 1 on each Wrong_Try and is unchanged by correct answers, rejected input, `advance`, and language changes.

**Validates: Requirements 9.1, 9.2, 9.3, 9.10, 9.11**

### Property 2: Hint level only rises within a Step and resets on advance

For any command sequence, within one Step `hintLevel` never decreases, never exceeds 3, rises only by 1 and only with a `hint-shown` event, and is 0 on the first state of every Step after `advance`.

**Validates: Requirements 8.1, 8.2, 8.4, 8.6, 9.4**

### Property 3: Rejected input and errors change no counters

For any state and any command that returns `ok: false`, `update` returns the same state object and no events. For any `submit` that is rejected input, `budgetRemaining`, `hintLevel`, `answerState` are unchanged and no events are returned.

**Validates: Requirements 4.3, 4.4, 5.4, 5.8, 5.10, 6.9, 9.12, 11.15, 12.6**

### Property 4: `update` is pure

For any state, command, and config, calling `update` twice returns deep-equal outputs, and the input state and config are deep-equal to their pre-call deep clones.

**Validates: Requirements 2.12, 12.3, 12.4**

### Property 5: Language switch changes only the language

For any state, `setLanguage` to the other language returns a state that differs only in `language` and exactly one `language-changed` event. For any sequence, comparing it with the same sequence with its `setLanguage` commands removed shows the same non-language fields and the same events for every other command.

Implementation note: while walking, the test carries a second "shadow" state for each node, which is the state of the sequence with `setLanguage` commands removed. A `setLanguage` command leaves the shadow unchanged. Any other command applies the same `update` to the shadow. At every node it checks three things:
- The node state equals the shadow state except for `language`.
- For every non-`setLanguage` command, the events of the node's `update` call equal the events of the shadow's `update` call.
- A `setLanguage` command to the other language gives exactly one `language-changed` event and a state that differs only in `language`.

**Validates: Requirements 12.12, 15.2, 15.3, 15.6**

### Property 6: Snapshots hold only keys, and never the answer early

For any sequence, every snapshot and event survives `JSON.parse(JSON.stringify(x))` unchanged, `feedback` holds only strings and `null`, and while `answerState` is `pending` or `wrong` the serialised snapshot and all earlier events do not contain the Step's Correct_Answer value (fixture answer is a distinctive number, 7777.25).

**Validates: Requirements 8.7, 8.8, 12.2, 12.7, 13.7**

## Error Handling

| Case | Behaviour |
| --- | --- |
| Command not allowed | `update` returns `{ ok: false, code, command, phase }`, same state object, no events (R4.3, R4.4, R5.4, R5.8, R5.10, R9.12, R15.5). Codes are the same in both languages. |
| Rejected input | `ok: true`, `answer.kind = "rejected"` with one `messageKey`. Only `feedback` changes. The wrapper commits the new State, publishes no event, calls no Listener, and notifies state subscribers once. |
| Invalid config | Factory returns `{ ok: false, code: "config-invalid", errors }` with the validator's list unchanged. No engine is created. |
| Invalid initial language | Factory returns `{ ok: false, code: "language-unsupported" }`. Checked before validation. |
| Catalogue key collision | `mergeCatalogues` returns `key-collision` errors naming key and language. No merged set for that language is produced; nothing is overwritten. |
| Missing or empty translation, or language other than `en`/`bn` | `translate` throws `MissingTranslationError` naming key and language. No fallback to the key or to another language. |
| Listener or state subscriber throws | Wrapper catches it, calls `console.error`, skips that Listener for that event (or that state subscriber for that notification), keeps delivering, keeps the committed state. The command does not throw. The wrapper iterates over a copy of each list, so unsubscribing during delivery is safe. |
| `displayNumber` bad arguments | Throws `RangeError`. The Answer_Checker never calls it. |
| `update` called with an unvalidated config | Not supported. The factory validates; `update` trusts its input. |

## Testing Strategy

Property-based testing applies to the pure `update` function, but only as enumerated sequences, not as a library (see Correctness Properties). Parsing, checking, validation, i18n, and the wrapper use example tests with hand-worked comments (R18.12). React and the source scan use example tests.

- Runner: `npm test` from the root. Environment `node`. Only test files that render React switch to `jsdom` with a per-file docblock.
- Fixtures are neutral arithmetic only, all under `/tests` (R1.9, R18.11).
- The file list above and the map below are the coverage plan.

### Requirement map

| Req | Implemented in | Covered by |
| --- | --- | --- |
| 1 | `package.json`, `tsconfig.json`, `src/*` layout; root `package.json` workspaces | `source-scan.test.ts` (1.2 to 1.5, 1.8, 1.10); `npm run typecheck` (1.7); `vitest.config.ts` default env `node` (1.6); all tests import `skeleton` (1.1); file layout, fixtures only in `/tests` (1.9) |
| 2 | `types.ts`, `constants.ts`, `validate.ts` | `npm run typecheck` over fixtures plus `@ts-expect-error` cases in `validate.test.ts` (2.1 to 2.9, 2.11); `engine.test.ts` (2.3 passthrough); `update.ladder-budget.test.ts` (2.10); `validate.test.ts` and Property 4 (2.12) |
| 3 | `validate.ts`, `engine.ts` | `validate.test.ts` (3.1 to 3.16, key-missing incl. the five engine keys); `engine.test.ts` (3.17, 3.18) |
| 4 | `update.ts`, `engine.ts` (`getPhaseContent`) | `update.phases.test.ts` (4.1 to 4.5; 4.5 is `advance` after the last Problem: Phase stays `practise` with the final state in the snapshot until then, then `completed` with one `phase-changed`); `engine.test.ts` (4.7); 4.6 has no API to test; Property 3 |
| 5 | `update.ts` | `update.phases.test.ts` (5.1 to 5.10; 5.4 means `advance` errors only for `pending`/`wrong` or a non-`practise` Phase); `update.ladder-budget.test.ts` (5.7, 5.9); Property 3 |
| 6 | `parse.ts`, `check.ts`, `update.ts` | `parse.test.ts` (6.1 to 6.6, 6.8); `check.test.ts` (6.7); `update.feedback.test.ts` and Property 3 (6.9) |
| 7 | `check.ts`, `update.ts` | `check.test.ts` (7.1 to 7.10, incl. U+2126 vs U+03A9 as different strings); `update.feedback.test.ts` (7.4 no-op) |
| 8 | `update.ts` | `update.ladder-budget.test.ts` (8.1 to 8.5, 8.9); Property 2 (8.1, 8.2, 8.4, 8.6); Property 6 (8.7, 8.8) |
| 9 | `update.ts` | `update.ladder-budget.test.ts` (9.1 to 9.9, 9.12); Property 1 (9.10, 9.11) |
| 10 | `check.ts`, `update.ts`, `testing.ts`, `catalogue-checks.ts` | `check.test.ts` (10.1, 10.2, 10.8); `update.events.test.ts` (10.3 to 10.7); `misconception.test.ts` (10.9); `catalogue-parity.test.ts` (10.10) |
| 11 | `update.ts` (events), `engine.ts` (delivery) | `update.events.test.ts` (11.1 to 11.7, 11.12 to 11.14: state reporting, no visual terms, order, common fields); `engine.test.ts` (11.8 `subscribe`, 11.9 delivery, 11.10 throw handling, 11.11 `subscribeState`, 11.15 rejected input notifies once and publishes no event, same-language switch notifies nobody) |
| 12 | `update.ts`, `engine.ts` (freeze) | `update.feedback.test.ts` (12.7 to 12.12); `engine.test.ts` (12.1, 12.3); Properties 3, 4, 6 (12.2, 12.4 to 12.6) |
| 13 | `i18n.ts` | `i18n.test.ts` (13.1 to 13.6, 13.8); Property 6 (13.7) |
| 14 | `catalogue-checks.ts`, `i18n.ts` | `catalogue-parity.test.ts` (14.1 to 14.9); `i18n.test.ts` (14.8) |
| 15 | `update.ts`, `engine.ts` | `engine.test.ts` (15.1, 15.2, 15.4, 15.5, 15.7); Property 5 (15.2, 15.3, 15.6) |
| 16 | `constants.ts`, `i18n/en.json`, `i18n/bn.json`, `update.ts` | `catalogue-parity.test.ts` (16.1, 16.3: five keys present, bn is `needs-review`); `validate.test.ts` (16.4); `update.feedback.test.ts` (16.2) |
| 17 | `react.ts`, `package.json` exports | `react.test.tsx` (17.2 to 17.9, including two components on the same engine both re-rendering after a rejected submit); `source-scan.test.ts` (17.1: only `react.ts` and `skeleton/src/ui/` import `react`; no Engine_Core file imports `react.ts` or `ui/`) |
| 18 | root scripts, all test files | `npm test` (18.1); `check.test.ts` (18.2, 18.3, 18.5); `update.ladder-budget.test.ts` (18.4); `parse.test.ts` (18.6); `update.events.test.ts` (18.7); `catalogue-parity.test.ts` (18.8); `source-scan.test.ts` (18.9); `engine.test.ts` (18.10); `fixtures/arithmetic.ts` (18.11); comment convention in every test (18.12) |

## Steering notes

### Unit symbols (`content.md`)

`content.md` now has this rule: write ohm as Ω (Greek capital omega, U+03A9), never the Ohm sign (U+2126). Unit dropdowns must be built from the unit strings in the problem config, never typed by hand.

It matters here because R7.5 and R7.7 compare units by exact string equality with no Unicode normalisation. The engine treats U+2126 and U+03A9 as different strings. A learner who picks a typed-by-hand "Ω" with the wrong code point would get `unit-mismatch` on a right answer. The engine adds no check for this, because the requirements do not ask for one. Apps follow the content rule, and the app specs and tests enforce it.

### Known gaps (not fixed here, requirements are approved)

- Nested delivery order is undefined when a listener sends a command (decision h).
- An empty-string `id` has no R3 error code, so the validator does not report it.
- After the final `advance`, in phase `completed`, the snapshot and all event common fields are `null` (R12.5, R11.3). The final Step's state is visible in the snapshot before that `advance`.
