import { describe, expect, it } from "vitest";
import { practiseStateAt, update } from "skeleton";
import type { Command, LessonConfig, State } from "skeleton";
import { makeLesson, walkSequences } from "./fixtures/arithmetic";

// Shared harness for the property tests (design: Correctness Properties).
// Each property test passes { timeout: 120_000 } as its third argument and is
// tagged "Feature: skeleton-engine, Property N: <title>".
export const PROPERTY_TIMEOUT = { timeout: 120_000 } as const;
export const MAX_DEPTH = 5;
export const BUDGETS = [3, 4, 5, 8] as const;

// Fixture answers: s1 7777.25 kg, s2 12 (no unit), s3 40 kg.
const CORRECT: Record<string, { text: string; unit: string | null }> = {
  s1: { text: "7777.25", unit: "kg" },
  s2: { text: "12", unit: null },
  s3: { text: "40", unit: "kg" },
};

// The eight-command alphabet. The correct answer and the wrong value depend on
// the current Step, so the alphabet is a function of the parent state.
export function alphabet(state: State): Command[] {
  const right = CORRECT[state.stepId ?? "s1"] ?? CORRECT.s1;
  return [
    { type: "submit", text: right.text, unit: right.unit }, // correct answer
    { type: "submit", text: "1", unit: right.unit }, // wrong value (far from every answer)
    { type: "submit", text: right.text, unit: "xx" }, // wrong unit
    { type: "submit", text: "abc", unit: right.unit }, // rejected text
    { type: "advance" },
    { type: "nextPhase" },
    { type: "setLanguage", language: "en" },
    { type: "setLanguage", language: "bn" },
  ];
}

export interface Fixture {
  budget: number;
  lesson: LessonConfig;
  start: State;
}

// One fixture per Budget. The walk starts in `practise` at the first Step.
export function fixtures(): Fixture[] {
  return BUDGETS.map((budget) => {
    const lesson = makeLesson({ budget });
    return { budget, lesson, start: practiseStateAt(lesson, "en") };
  });
}

describe("walkSequences harness", () => {
  it("visits 8 + 64 = 72 nodes at depth 2 with 8 commands", () => {
    // Depth 1: 8 commands from the start state          = 8 visits.
    // Depth 2: each of those 8 children takes 8 commands = 8 * 8 = 64 visits.
    // Total: 8 + 64 = 72.
    const lesson = makeLesson({ budget: 5 });
    const start = practiseStateAt(lesson, "en");
    expect(alphabet(start)).toHaveLength(8);
    let visits = 0;
    walkSequences(start, alphabet, 2, () => { visits += 1; }, lesson);
    expect(visits).toBe(72);
  });

  it("passes parent, command, child, events and path to visit", () => {
    // Depth 1 with the correct answer first: s1 correct -> answerState "correct",
    // one answer-correct event, path of length 1 holding that command.
    const lesson = makeLesson({ budget: 5 });
    const start = practiseStateAt(lesson, "en");
    let first = true;
    walkSequences(start, alphabet, 1, (parent, command, child, events, path) => {
      if (!first) return;
      first = false;
      expect(parent).toBe(start);
      expect(command).toEqual({ type: "submit", text: "7777.25", unit: "kg" });
      expect(child.answerState).toBe("correct");
      expect(events.map((e) => e.type)).toContain("answer-correct");
      expect(path).toEqual([command]);
    }, lesson);
    expect(first).toBe(false);
  });

  it("starts in practise at the first Step with the full Budget for each fixture", () => {
    for (const f of fixtures()) {
      expect(f.start.phase).toBe("practise");
      expect(f.start.stepId).toBe("s1");
      expect(f.start.budgetRemaining).toBe(f.budget);
    }
  });
});

describe("properties", () => {
  it("Feature: skeleton-engine, Property 1: Budget is bounded and never rises within a Problem", PROPERTY_TIMEOUT, () => {
    // Hand-worked (Budget 3, start budgetRemaining 3):
    //   wrong value: answer-wrong event -> 3 - 1 = 2
    //   wrong value again               -> 2 - 1 = 1
    //   correct answer / rejected text / advance / setLanguage -> unchanged
    // Every node is compared with its parent only when problemId is the same.
    // **Validates: Requirements 9.1, 9.2, 9.3, 9.10, 9.11**
    let compared = 0;
    for (const f of fixtures()) {
      walkSequences(f.start, alphabet, MAX_DEPTH, (parent, command, child, events) => {
        if (parent.problemId !== child.problemId) return;
        const before = parent.budgetRemaining;
        const after = child.budgetRemaining;
        if (before === null || after === null) return;
        compared += 1;
        const wrongs = events.filter((e) => e.type === "answer-wrong").length;
        const ctx = `budget ${f.budget}, command ${JSON.stringify(command)}`;
        expect(after, `never rises: ${ctx}`).toBeLessThanOrEqual(before);
        expect(after, `lower bound: ${ctx}`).toBeGreaterThanOrEqual(0);
        expect(after, `upper bound: ${ctx}`).toBeLessThanOrEqual(f.budget);
        expect(wrongs, `at most one Wrong_Try per command: ${ctx}`).toBeLessThanOrEqual(1);
        expect(before - after, `drop equals Wrong_Try count: ${ctx}`).toBe(wrongs);
      }, f.lesson);
    }
    expect(compared).toBeGreaterThan(0);
  });

  it("Feature: skeleton-engine, Property 2: Hint level only rises within a Step and resets on advance", PROPERTY_TIMEOUT, () => {
    // Hand-worked (Budget 5, Step s1, hintLevel 0):
    //   wrong value -> answer-wrong + hint-shown, level 0 -> 1 (rises by 1)
    //   wrong value -> level 1 -> 2; wrong value -> level 2 -> 3
    //   correct answer / rejected text / setLanguage -> level unchanged
    //   a 4th wrong try reveals the Step; the level stays at 3 (cap, never 4)
    //   advance to s2 -> new Step, so its first state has hintLevel 0
    // Same Step = same problemId and stepId; then 0 <= delta <= 1 and
    // delta = 1 exactly when a hint-shown event was emitted.
    let sameStep = 0;
    let advanced = 0;
    for (const f of fixtures()) {
      walkSequences(f.start, alphabet, MAX_DEPTH, (parent, command, child, events) => {
        const ctx = `budget ${f.budget}, command ${JSON.stringify(command)}`;
        const before = parent.hintLevel;
        const after = child.hintLevel;
        if (after !== null) {
          expect(after, `never exceeds 3: ${ctx}`).toBeLessThanOrEqual(3);
          expect(after, `never negative: ${ctx}`).toBeGreaterThanOrEqual(0);
        }
        const isSameStep =
          parent.problemId === child.problemId && parent.stepId === child.stepId;
        if (isSameStep) {
          if (before === null || after === null) return;
          sameStep += 1;
          const hints = events.filter((e) => e.type === "hint-shown").length;
          expect(after, `never falls: ${ctx}`).toBeGreaterThanOrEqual(before);
          expect(after - before, `rises by at most 1: ${ctx}`).toBeLessThanOrEqual(1);
          expect(after - before, `rise equals hint-shown count: ${ctx}`).toBe(hints);
        } else if (command.type === "advance" && child.stepId !== null && after !== null) {
          advanced += 1;
          expect(after, `first state of a new Step is 0: ${ctx}`).toBe(0);
        }
      }, f.lesson);
    }
    expect(sameStep).toBeGreaterThan(0);
    expect(advanced).toBeGreaterThan(0);
  });

  it("Feature: skeleton-engine, Property 3: Rejected input and errors change no counters", PROPERTY_TIMEOUT, () => {
    // Hand-worked (Budget 5, Step s1, budgetRemaining 5, hintLevel 0, answerState "unresolved"):
    //   submit "abc" -> parse fails, answer.kind "rejected" (not-a-number).
    //     Only `feedback` changes: budgetRemaining 5 -> 5, hintLevel 0 -> 0,
    //     answerState unchanged, events [] (a rejected input is not a Wrong_Try).
    //   nextPhase in practise -> ok:false "wrong-phase": the SAME state object
    //     comes back (toBe, not just deep-equal) and events [].
    //   submit after the Step is correct -> ok:false "step-resolved": same object, no events.
    // Both checks run at every node of every sequence.
    let errors = 0;
    let rejected = 0;
    for (const f of fixtures()) {
      walkSequences(f.start, alphabet, MAX_DEPTH, (parent, command, child, events, _path, result) => {
        const ctx = `budget ${f.budget}, command ${JSON.stringify(command)}`;
        if (!result.ok) {
          errors += 1;
          expect(child, `error returns the same state object: ${ctx}`).toBe(parent);
          expect(events, `error emits no event: ${ctx}`).toEqual([]);
        }
        if (result.ok && result.answer?.kind === "rejected") {
          rejected += 1;
          expect(child.budgetRemaining, `rejected keeps budget: ${ctx}`).toBe(parent.budgetRemaining);
          expect(child.hintLevel, `rejected keeps hint level: ${ctx}`).toBe(parent.hintLevel);
          expect(child.answerState, `rejected keeps answerState: ${ctx}`).toBe(parent.answerState);
          expect(events, `rejected emits no event: ${ctx}`).toEqual([]);
        }
      }, f.lesson);
    }
    expect(errors).toBeGreaterThan(0);
    expect(rejected).toBeGreaterThan(0);
  });

  it("Feature: skeleton-engine, Property 4: update is pure", PROPERTY_TIMEOUT, () => {
    // Hand-worked (Budget 5, start state S0, command C = wrong value "1" kg):
    //   before = JSON.stringify(S0), cfgBefore = JSON.stringify(config) (once per fixture)
    //   out1 = update(S0, C, config)  -> budget 5 -> 4, hint 0 -> 1, events [answer-wrong, hint-shown]
    //   out2 = update(S0, C, config)  -> the same values, so JSON.stringify(out1) === JSON.stringify(out2)
    //   JSON.stringify(S0) still equals `before` (no field was changed in place; budget is still 5)
    //   JSON.stringify(config) still equals `cfgBefore`
    // The same three string comparisons run at every node of every sequence.
    // Mismatches are counted per fixture and asserted to be 0 once per fixture.
    // **Validates: Requirements 2.12, 12.3, 12.4**
    let checked = 0;
    for (const f of fixtures()) {
      const configBefore = JSON.stringify(f.lesson);
      let mismatches = 0;
      let firstMismatch = "";
      walkSequences(f.start, alphabet, MAX_DEPTH, (parent, command) => {
        const stateBefore = JSON.stringify(parent);
        const first = update(parent, command, f.lesson);
        const second = update(parent, command, f.lesson);
        checked += 1;
        const bad =
          JSON.stringify(parent) !== stateBefore ||
          JSON.stringify(f.lesson) !== configBefore ||
          JSON.stringify(first) !== JSON.stringify(second);
        if (bad) {
          mismatches += 1;
          if (firstMismatch === "") {
            firstMismatch = `command ${JSON.stringify(command)}`;
          }
        }
      }, f.lesson);
      expect(mismatches, `budget ${f.budget}, first mismatch: ${firstMismatch}`).toBe(0);
    }
    expect(checked).toBeGreaterThan(0);
  });

  it("Feature: skeleton-engine, Property 5: Language switch changes only the language", PROPERTY_TIMEOUT, () => {
    // Shadow = the same sequence with every setLanguage command removed.
    //   setLanguage -> shadow unchanged; any other command -> the same update applied to the shadow.
    // Hand-worked (Budget 5, start language "en", Step s1, budgetRemaining 5):
    //   path [setLanguage bn, wrong value "1" kg]
    //   node 1: setLanguage bn  -> state = start with language "bn", events
    //           [{ language-changed, from "en", to "bn" }], shadow = start.
    //   node 2: wrong value     -> node: budget 5 -> 4, hint 0 -> 1, language "bn".
    //           shadow: same command from start -> budget 4, hint 1, language "en".
    //   The two states are equal once `language` is ignored (budget 4, hint 1),
    //   and node 2's events [answer-wrong, hint-shown] equal the shadow's events.
    //   setLanguage "en" while already "en" -> events [], the same state object.
    // Checked at every node: (1) node = shadow except language; (2) non-setLanguage
    // events equal the shadow's events; (3) a switch to the other language gives
    // exactly one language-changed event and a state differing only in language.
    // **Validates: Requirements 12.12, 15.2, 15.3, 15.6**
    let switched = 0;
    let sameLanguage = 0;
    let others = 0;
    const withoutLanguage = (s: State) => ({ ...s, language: null });
    for (const f of fixtures()) {
      // shadows[d] is the shadow of the node at depth d (depth 0 = start).
      const shadows: State[] = [f.start];
      walkSequences(f.start, alphabet, MAX_DEPTH, (parent, command, child, events, path) => {
        const depth = path.length;
        const shadowParent = shadows[depth - 1];
        const ctx = `budget ${f.budget}, path ${JSON.stringify(path)}`;
        if (command.type === "setLanguage") {
          shadows[depth] = shadowParent;
          if (command.language === parent.language) {
            sameLanguage += 1;
            expect(child, `same language returns the same object: ${ctx}`).toBe(parent);
            expect(events, `same language emits no event: ${ctx}`).toEqual([]);
          } else {
            switched += 1;
            // Events also carry common fields (lessonId, phase, ...), so match the
            // language-specific fields only.
            expect(events, `one language-changed event: ${ctx}`).toHaveLength(1);
            expect(events[0], `language-changed fields: ${ctx}`).toMatchObject({
              type: "language-changed",
              from: parent.language,
              to: command.language,
            });
            expect(child.language, `language set: ${ctx}`).toBe(command.language);
            expect(withoutLanguage(child), `only language differs: ${ctx}`).toEqual(
              withoutLanguage(parent),
            );
          }
        } else {
          others += 1;
          const shadow = update(shadowParent, command, f.lesson);
          shadows[depth] = shadow.state;
          expect(events, `events equal the shadow's: ${ctx}`).toEqual(shadow.events);
        }
        expect(withoutLanguage(child), `node equals shadow except language: ${ctx}`).toEqual(
          withoutLanguage(shadows[depth]),
        );
      }, f.lesson);
    }
    expect(switched).toBeGreaterThan(0);
    expect(sameLanguage).toBeGreaterThan(0);
    expect(others).toBeGreaterThan(0);
  });

  it("Feature: skeleton-engine, Property 6: Snapshots hold only keys, and never the answer early", PROPERTY_TIMEOUT, () => {
    // Hand-worked (Budget 5, Step s1, answer 7777.25 kg):
    //   start: answerState "pending", feedback null. JSON round trip is equal.
    //   wrong value "1" kg -> state answerState "wrong", feedback
    //     { hintKey: "<hint1 key>", misconception: null | { nameKey, reasonKey }, messageKey: null }.
    //     Every field is a string or null. The text "7777.25" appears nowhere in
    //     the snapshot, nor in the events of this node or any earlier node on the path.
    //   4th wrong try -> step-revealed event holds correctAnswer 7777.25. That is
    //     allowed: the Step is then "revealed", not pending or wrong.
    // The answer check applies to s1 (answer 7777.25) only while s1 is current and
    // pending or wrong. s1 cannot have been revealed earlier on that path, so a
    // match anywhere in the path's events is a leak. Answers of other Steps
    // (12, 40) are short and could match by chance, so they are not searched.
    // eventsAt[d] holds the events of the node at depth d (depth 0 = start, none).
    // **Validates: Requirements 8.7, 8.8, 12.2, 12.7, 13.7**
    const ANSWER = "7777.25";
    let roundTrips = 0;
    let guarded = 0;
    let feedbackSeen = 0;
    for (const f of fixtures()) {
      const eventsAt: string[] = [""];
      walkSequences(f.start, alphabet, MAX_DEPTH, (_parent, command, child, events, path) => {
        const depth = path.length;
        const ctx = `budget ${f.budget}, path ${JSON.stringify(path)}`;
        eventsAt.length = depth;
        eventsAt[depth] = JSON.stringify(events);

        // JSON round trip leaves the snapshot and every event unchanged.
        roundTrips += 1;
        expect(JSON.parse(JSON.stringify(child)), `snapshot round trip: ${ctx}`).toEqual(child);
        for (const event of events) {
          expect(JSON.parse(JSON.stringify(event)), `event round trip: ${ctx}`).toEqual(event);
        }

        // feedback holds only strings and null.
        const fb = child.feedback;
        if (fb !== null) {
          feedbackSeen += 1;
          const leaves = [
            fb.hintKey,
            fb.messageKey,
            ...(fb.misconception === null
              ? [null]
              : [fb.misconception.nameKey, fb.misconception.reasonKey]),
          ];
          for (const leaf of leaves) {
            expect(leaf === null || typeof leaf === "string", `feedback leaf type: ${ctx}`).toBe(true);
          }
        }

        // No answer value early.
        if (
          child.stepId === "s1" &&
          (child.answerState === "pending" || child.answerState === "wrong")
        ) {
          guarded += 1;
          expect(JSON.stringify(child), `snapshot hides the answer: ${ctx}`).not.toContain(ANSWER);
          expect(eventsAt.join("|"), `earlier events hide the answer: ${ctx}`).not.toContain(ANSWER);
        }
      }, f.lesson);
    }
    expect(roundTrips).toBeGreaterThan(0);
    expect(feedbackSeen).toBeGreaterThan(0);
    expect(guarded).toBeGreaterThan(0);
  });
});
