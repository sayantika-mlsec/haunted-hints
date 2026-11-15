import { describe, expect, it } from "vitest";
import {
  ENGINE_MESSAGE_KEYS,
  MESSAGE_KEY_EMPTY_INPUT,
  MESSAGE_KEY_NOT_A_NUMBER,
  MESSAGE_KEY_OUT_OF_RANGE,
  MESSAGE_KEY_UNIT_MISSING,
  practiseStateAt,
  update,
} from "skeleton";
import type { State } from "skeleton";
import { makeLesson, makeSteps } from "./fixtures/arithmetic";

// Fixture: s1 answer 7777.25 kg (tolerance 0.5), s2 answer 12 (no unit), budget 5.
const lesson = makeLesson({ budget: 5 });
const start = practiseStateAt(lesson, "en");

describe("rejected input", () => {
  it("keeps hintKey for the unchanged level and sets misconception null", () => {
    // Level 0: hintKey null. Hand-built wrong state at level 2: hintKey = s1.hint2Key.
    // Input: "abc" (not a number). Expected feedback:
    //   { hintKey: <key for level>, misconception: null, messageKey: not-a-number key }.
    const steps = makeSteps();
    const cases: [State, string | null][] = [
      [start, null],
      [{ ...start, answerState: "wrong", hintLevel: 1 }, steps[0].hint1Key],
      [{ ...start, answerState: "wrong", hintLevel: 2 }, steps[0].hint2Key],
      [{ ...start, answerState: "wrong", hintLevel: 3 }, steps[0].hint3Key],
    ];
    for (const [state, hintKey] of cases) {
      const out = update(state, { type: "submit", text: "abc", unit: "kg" }, lesson);
      expect(out.state.feedback).toEqual({
        hintKey,
        misconception: null,
        messageKey: MESSAGE_KEY_NOT_A_NUMBER,
      });
    }
  });

  it("clears a previous misconception from feedback", () => {
    // Prior feedback carried a misconception; a rejected input sets it to null.
    const prior: State = {
      ...start,
      answerState: "wrong",
      hintLevel: 1,
      feedback: {
        hintKey: "fx.s1.hint1",
        misconception: { nameKey: "fx.s1.m1.name", reasonKey: "fx.s1.m1.reason" },
        messageKey: null,
      },
    };
    const out = update(prior, { type: "submit", text: "", unit: "kg" }, lesson);
    expect(out.state.feedback?.misconception).toBeNull();
    expect(out.state.feedback?.hintKey).toBe("fx.s1.hint1");
  });

  it("changes only feedback, makes a new State object, emits no event", () => {
    // Input: "" -> empty-input. Expected: state = { ...start, feedback }, new object.
    const out = update(start, { type: "submit", text: "", unit: "kg" }, lesson);
    expect(out.result).toEqual({
      ok: true,
      answer: { kind: "rejected", reason: "empty-input", messageKey: MESSAGE_KEY_EMPTY_INPUT },
    });
    expect(out.state).not.toBe(start);
    expect({ ...out.state, feedback: null }).toEqual(start);
    expect(out.events).toEqual([]);
  });

  it("unit-missing is a no-op on counters", () => {
    // Input: "7777.25", unit null, Step expects "kg". Even though the value is right,
    // expected: rejected unit-missing, budget 5, level 0, answerState pending, no events.
    const out = update(start, { type: "submit", text: "7777.25", unit: null }, lesson);
    expect(out.result).toEqual({
      ok: true,
      answer: { kind: "rejected", reason: "unit-missing", messageKey: MESSAGE_KEY_UNIT_MISSING },
    });
    expect(out.state).toMatchObject({
      budgetRemaining: 5,
      budget: 5,
      hintLevel: 0,
      answerState: "pending",
      stepStatus: ["unresolved", "unresolved", "unresolved"],
    });
    expect(out.state.feedback).toEqual({
      hintKey: null,
      misconception: null,
      messageKey: MESSAGE_KEY_UNIT_MISSING,
    });
    expect(out.events).toEqual([]);
  });

  it("uses the engine-owned message key for each reason", () => {
    // "" -> empty-input; "1,5" -> not-a-number; "1e999" -> out-of-range;
    // "7777.25" with no unit -> unit-missing.
    const inputs: [string, string | null, string][] = [
      ["", "kg", MESSAGE_KEY_EMPTY_INPUT],
      ["1,5", "kg", MESSAGE_KEY_NOT_A_NUMBER],
      ["1e999", "kg", MESSAGE_KEY_OUT_OF_RANGE],
      ["7777.25", null, MESSAGE_KEY_UNIT_MISSING],
    ];
    for (const [text, unit, key] of inputs) {
      const out = update(start, { type: "submit", text, unit }, lesson);
      expect(out.result).toMatchObject({ ok: true, answer: { kind: "rejected", messageKey: key } });
      expect(ENGINE_MESSAGE_KEYS).toContain(key);
      expect(out.state.feedback?.messageKey).toBe(key);
    }
  });

  it("setLanguage after a rejected input leaves feedback and budget unchanged", () => {
    // Reject "abc" in en, switch to bn. Expected: only language differs.
    const rejected = update(start, { type: "submit", text: "abc", unit: "kg" }, lesson).state;
    const out = update(rejected, { type: "setLanguage", language: "bn" }, lesson);
    expect(out.state.language).toBe("bn");
    expect(out.state.feedback).toEqual(rejected.feedback);
    expect(out.state.budgetRemaining).toBe(5);
    expect(out.state).toEqual({ ...rejected, language: "bn" });
  });
});

describe("feedback reset", () => {
  it("a correct answer resets feedback to null", () => {
    // Reject "abc" (feedback set), then submit correct 7777.25 kg. Expected feedback null.
    const rejected = update(start, { type: "submit", text: "abc", unit: "kg" }, lesson).state;
    expect(rejected.feedback).not.toBeNull();
    const out = update(rejected, { type: "submit", text: "7777.25", unit: "kg" }, lesson);
    expect(out.state.answerState).toBe("correct");
    expect(out.state.feedback).toBeNull();
  });

  it("advance resets feedback to null", () => {
    // Solved s1 with feedback null; hand-set feedback on the resolved state, advance.
    const solved = update(start, { type: "submit", text: "7777.25", unit: "kg" }, lesson).state;
    const withFeedback: State = {
      ...solved,
      feedback: { hintKey: "fx.s1.hint1", misconception: null, messageKey: null },
    };
    const out = update(withFeedback, { type: "advance" }, lesson);
    expect(out.state.feedback).toBeNull();
  });
});
