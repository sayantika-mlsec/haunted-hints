import { describe, expect, it } from "vitest";
import {
  ENGINE_MESSAGE_KEYS,
  MESSAGE_KEY_EMPTY_INPUT,
  MESSAGE_KEY_NOT_A_NUMBER,
  MESSAGE_KEY_OUT_OF_RANGE,
  MESSAGE_KEY_UNIT_MISMATCH,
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

// ---------------------------------------------------------------------------
// Wrong_Try feedback (task 4.3)
// ---------------------------------------------------------------------------

describe("Wrong_Try feedback hintKey per level", () => {
  // Input: "1" kg on s1, Budget 5, repeated.
  // Try 1: level 1 -> hint1Key. Try 2: level 2 -> hint2Key. Try 3: level 3 -> hint3Key.
  // Try 4: revealed -> hintKey null. messageKey null for incorrect-value.
  it("shows the key of the new level and null once revealed", () => {
    const steps = makeSteps();
    const expected = [steps[0].hint1Key, steps[0].hint2Key, steps[0].hint3Key, null];
    let state = start;
    for (const hintKey of expected) {
      state = update(state, { type: "submit", text: "1", unit: "kg" }, lesson).state;
      expect(state.feedback).toEqual({ hintKey, misconception: null, messageKey: null });
    }
    expect(state.answerState).toBe("revealed");
  });

  it("hintKey is null on budget exhaustion even below level 3", () => {
    // Budget 1: first wrong try -> B 0, revealed, hintKey null.
    const one = makeLesson({ budget: 1 });
    const out = update(
      practiseStateAt(one, "en"),
      { type: "submit", text: "1", unit: "kg" },
      one,
    );
    expect(out.state.budgetRemaining).toBe(0);
    expect(out.state.hintLevel).toBe(0);
    expect(out.state.feedback).toEqual({ hintKey: null, misconception: null, messageKey: null });
  });
});

describe("unit-mismatch feedback", () => {
  // Input: 7777.25 with "g" (expected kg). Expected feedback.messageKey = unit-mismatch key,
  // hintKey = hint 1, outcome.messageKey the same key; a later incorrect-value try clears it.
  it("carries the unit-mismatch key, and the next wrong value replaces it with null", () => {
    const first = update(start, { type: "submit", text: "7777.25", unit: "g" }, lesson);
    expect(first.state.feedback).toEqual({
      hintKey: "fx.s1.hint1",
      misconception: null,
      messageKey: MESSAGE_KEY_UNIT_MISMATCH,
    });
    expect(ENGINE_MESSAGE_KEYS).toContain(MESSAGE_KEY_UNIT_MISMATCH);
    const second = update(first.state, { type: "submit", text: "1", unit: "kg" }, lesson);
    expect(second.state.feedback).toEqual({
      hintKey: "fx.s1.hint2",
      misconception: null,
      messageKey: null,
    });
  });
});

// ---------------------------------------------------------------------------
// Misconception feedback (task 4.4)
// ---------------------------------------------------------------------------

describe("misconception feedback", () => {
  it("a matched check sets { nameKey, reasonKey } only (no id)", () => {
    // Input: "100" kg matches s1-m1 (wrongAnswer 100). Budget 5: B 4, level 1.
    // Expected feedback: hint 1 key, misconception { nameKey, reasonKey }, messageKey null.
    const out = update(start, { type: "submit", text: "100", unit: "kg" }, lesson);
    expect(out.state.feedback).toEqual({
      hintKey: "fx.s1.hint1",
      misconception: { nameKey: "fx.s1.m1.name", reasonKey: "fx.s1.m1.reason" },
      messageKey: null,
    });
  });

  it("the next wrong try with no match resets misconception to null", () => {
    // Try 1 "100" matches m1. Try 2 "1" matches nothing. Expected misconception null.
    const first = update(start, { type: "submit", text: "100", unit: "kg" }, lesson).state;
    expect(first.feedback?.misconception).not.toBeNull();
    const second = update(first, { type: "submit", text: "1", unit: "kg" }, lesson).state;
    expect(second.feedback).toEqual({
      hintKey: "fx.s1.hint2",
      misconception: null,
      messageKey: null,
    });
  });

  it("a matched check on a reveal keeps misconception with hintKey null", () => {
    // Budget 1, "200" matches m2: B 0, revealed. Expected hintKey null, misconception m2 keys.
    const one = makeLesson({ budget: 1 });
    const out = update(
      practiseStateAt(one, "en"),
      { type: "submit", text: "200", unit: "kg" },
      one,
    );
    expect(out.state.feedback).toEqual({
      hintKey: null,
      misconception: { nameKey: "fx.s1.m2.name", reasonKey: "fx.s1.m2.reason" },
      messageKey: null,
    });
  });

  it("unit-mismatch gives misconception null even when the value matches a check", () => {
    // 100 with "g": unit-mismatch, so checks are skipped.
    const out = update(start, { type: "submit", text: "100", unit: "g" }, lesson);
    expect(out.state.feedback).toEqual({
      hintKey: "fx.s1.hint1",
      misconception: null,
      messageKey: MESSAGE_KEY_UNIT_MISMATCH,
    });
  });
});
