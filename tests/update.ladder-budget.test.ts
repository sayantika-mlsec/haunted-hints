import { describe, expect, it } from "vitest";
import { DEMO_BUDGET, REAL_BUDGET, practiseStateAt, update } from "skeleton";
import type { State, UpdateOutput } from "skeleton";
import { makeLesson, makeSteps } from "./fixtures/arithmetic";

// Fixture Steps: s1 = 7777.25 kg (abs tol 0.5), s2 = 12 (no unit), s3 = 40 kg.
// "1" kg is wrong on s1 and matches no misconception (those are 100 and 200).
// Every wrong try below submits "1" with unit "kg".

const steps = makeSteps();
const HINTS = [null, steps[0].hint1Key, steps[0].hint2Key, steps[0].hint3Key];

function lessonWith(budget: number) {
  return makeLesson({ budget });
}

function wrong(state: State, budget: number): UpdateOutput {
  return update(state, { type: "submit", text: "1", unit: "kg" }, lessonWith(budget));
}

function types(out: UpdateOutput): string[] {
  return out.events.map((e) => e.type);
}

describe("budget constants", () => {
  it("DEMO_BUDGET is 5 and REAL_BUDGET is 8", () => {
    expect(DEMO_BUDGET).toBe(5);
    expect(REAL_BUDGET).toBe(8);
  });
});

describe("Budget 3 (R18.4)", () => {
  // Start: B 3, level 0, s1.
  // Try 1: B = 3 - 1 = 2; level 0 < 3 so level 1; hint 1; answerState wrong.
  // Try 2: B = 2 - 1 = 1; level 2; hint 2.
  // Try 3: B = 1 - 1 = 0; budget rule wins; reveal s1 (reason budget), then s2, s3;
  //        events: answer-wrong, step-revealed x3, budget-exhausted, problem-ended.
  it("hint 1, hint 2, then budget reveal of the current and later Steps", () => {
    const lesson = lessonWith(3);
    const start = practiseStateAt(lesson, "en");

    const t1 = wrong(start, 3);
    expect(t1.result).toEqual({
      ok: true,
      answer: { kind: "wrong", reason: "incorrect-value", messageKey: null, misconception: null },
    });
    expect(t1.state).toMatchObject({
      budgetRemaining: 2,
      hintLevel: 1,
      answerState: "wrong",
      stepStatus: ["unresolved", "unresolved", "unresolved"],
      feedback: { hintKey: HINTS[1], misconception: null, messageKey: null },
    });
    expect(types(t1)).toEqual(["answer-wrong", "hint-shown"]);
    expect(t1.events[1]).toMatchObject({
      type: "hint-shown",
      hintKey: HINTS[1],
      hintLevel: 1,
      budgetRemaining: 2,
    });

    const t2 = wrong(t1.state, 3);
    expect(t2.state).toMatchObject({ budgetRemaining: 1, hintLevel: 2, answerState: "wrong" });
    expect(t2.state.feedback?.hintKey).toBe(HINTS[2]);
    expect(types(t2)).toEqual(["answer-wrong", "hint-shown"]);

    const t3 = wrong(t2.state, 3);
    expect(t3.state).toMatchObject({
      budgetRemaining: 0,
      hintLevel: 2, // unchanged by exhaustion
      answerState: "revealed",
      stepStatus: ["revealed", "revealed", "revealed"],
      feedback: { hintKey: null, misconception: null, messageKey: null },
    });
    expect(types(t3)).toEqual([
      "answer-wrong",
      "step-revealed",
      "step-revealed",
      "step-revealed",
      "budget-exhausted",
      "problem-ended",
    ]);
    const revealed = t3.events.filter((e) => e.type === "step-revealed");
    expect(revealed.map((e) => (e.type === "step-revealed" ? e.revealedStepId : ""))).toEqual([
      "s1",
      "s2",
      "s3",
    ]);
    for (const e of revealed) {
      expect(e).toMatchObject({ reason: "budget", stepId: "s1" }); // common stepId = current Step
    }
    expect(t3.events[1]).toMatchObject({
      solutionKey: steps[0].solutionKey,
      correctAnswer: { value: 7777.25, unit: "kg" },
    });
    expect(t3.events[5]).toMatchObject({
      type: "problem-ended",
      endReason: "budget-exhausted",
      stepsSolved: 0,
      stepsRevealed: 3,
      wrongTries: 3, // 3 - 0
      budgetRemaining: 0,
    });
  });

  it("after exhaustion the Problem is ended: submit is problem-ended", () => {
    let state = practiseStateAt(lessonWith(3), "en");
    for (let i = 0; i < 3; i++) state = wrong(state, 3).state;
    const out = wrong(state, 3);
    expect(out.state).toBe(state);
    expect(out.result).toMatchObject({ ok: false, code: "problem-ended" });
  });
});

describe("Budget 4: budget beats ladder on the same try", () => {
  // Tries 1-3: B 3, 2, 1 with hints 1, 2, 3.
  // Try 4: B = 1 - 1 = 0 AND level is 3 (ladder would also reveal). Budget wins:
  //        reveal reason "budget", later Steps revealed too, budget-exhausted emitted.
  it("tries 1-3 give hints 1-3, try 4 gives B 0 and reveal budget", () => {
    let state = practiseStateAt(lessonWith(4), "en");
    const expectedB = [3, 2, 1];
    for (let i = 0; i < 3; i++) {
      const out = wrong(state, 4);
      expect(out.state).toMatchObject({ budgetRemaining: expectedB[i], hintLevel: i + 1 });
      expect(out.state.feedback?.hintKey).toBe(HINTS[i + 1]);
      expect(types(out)).toEqual(["answer-wrong", "hint-shown"]);
      state = out.state;
    }
    const t4 = wrong(state, 4);
    expect(t4.state).toMatchObject({
      budgetRemaining: 0,
      hintLevel: 3,
      answerState: "revealed",
      stepStatus: ["revealed", "revealed", "revealed"],
    });
    expect(t4.state.feedback?.hintKey).toBeNull();
    expect(t4.events.filter((e) => e.type === "step-revealed")).toHaveLength(3);
    for (const e of t4.events) {
      if (e.type === "step-revealed") expect(e.reason).toBe("budget");
    }
    expect(types(t4).slice(-2)).toEqual(["budget-exhausted", "problem-ended"]);
    expect(t4.events.some((e) => e.type === "hint-shown")).toBe(false);
  });
});

describe("Budget 5 (demo): ladder reveal with budget left", () => {
  // Tries 1-3: B 4, 3, 2; hints 1-3. Try 4: B = 2 - 1 = 1, level 3 -> ladder reveal of s1 only.
  // advance -> s2, level 0, B stays 1. Try 5 on s2: B = 1 - 1 = 0 -> budget reveal of s2, s3.
  it("try 4 reveals s1 by ladder; advance keeps B; the next wrong try exhausts", () => {
    const lesson = lessonWith(5);
    let state = practiseStateAt(lesson, "en");
    for (let i = 0; i < 3; i++) state = wrong(state, 5).state;
    expect(state).toMatchObject({ budgetRemaining: 2, hintLevel: 3 });

    const t4 = wrong(state, 5);
    expect(t4.state).toMatchObject({
      budgetRemaining: 1,
      hintLevel: 3,
      answerState: "revealed",
      stepStatus: ["revealed", "unresolved", "unresolved"],
      feedback: { hintKey: null, misconception: null, messageKey: null },
    });
    expect(types(t4)).toEqual(["answer-wrong", "step-revealed"]);
    expect(t4.events[1]).toMatchObject({
      reason: "ladder",
      revealedStepId: "s1",
      stepId: "s1",
      answerState: "revealed",
    });

    const adv = update(t4.state, { type: "advance" }, lesson);
    expect(adv.state).toMatchObject({
      stepId: "s2",
      hintLevel: 0,
      budgetRemaining: 1,
      answerState: "pending",
      stepStatus: ["revealed", "unresolved", "unresolved"],
    });

    const t5 = update(adv.state, { type: "submit", text: "1", unit: null }, lesson);
    expect(t5.state).toMatchObject({
      budgetRemaining: 0,
      stepStatus: ["revealed", "revealed", "revealed"],
      answerState: "revealed",
    });
    expect(
      t5.events.filter((e) => e.type === "step-revealed").map((e) =>
        e.type === "step-revealed" ? e.revealedStepId : "",
      ),
    ).toEqual(["s2", "s3"]);
    expect(t5.events[t5.events.length - 1]).toMatchObject({
      type: "problem-ended",
      endReason: "budget-exhausted",
      stepsSolved: 0,
      stepsRevealed: 3,
      wrongTries: 5, // 5 - 0
    });
  });
});

describe("Budget 8 (real)", () => {
  // Tries 1-3: B 7, 6, 5. Try 4: B = 5 - 1 = 4, level 3 -> reveal reason ladder.
  it("try 4 gives B 4 and reveal ladder", () => {
    let state = practiseStateAt(lessonWith(8), "en");
    for (let i = 0; i < 3; i++) state = wrong(state, 8).state;
    expect(state.budgetRemaining).toBe(5);
    const t4 = wrong(state, 8);
    expect(t4.state).toMatchObject({
      budgetRemaining: 4,
      answerState: "revealed",
      stepStatus: ["revealed", "unresolved", "unresolved"],
    });
    expect(t4.events[1]).toMatchObject({ type: "step-revealed", reason: "ladder" });
  });
});

describe("ladder reveal on the last Step", () => {
  // Hand-built: Step s3 (last), s1 and s2 solved, level 3, B 4. One wrong try on 3 kg:
  // B = 4 - 1 = 3, level 3 -> ladder reveal; last Step so problem-ended completed:
  // solved 2, revealed 1, wrongTries = 5 - 3 = 2 (budget 5).
  it("ends the Problem as completed", () => {
    const lesson = lessonWith(5);
    const state: State = {
      ...practiseStateAt(lesson, "en"),
      stepId: "s3",
      stepIndex: 2,
      hintLevel: 3,
      budgetRemaining: 4,
      answerState: "wrong",
      stepStatus: ["solved", "solved", "unresolved"],
    };
    const out = update(state, { type: "submit", text: "1", unit: "kg" }, lesson);
    expect(out.state.stepStatus).toEqual(["solved", "solved", "revealed"]);
    expect(types(out)).toEqual(["answer-wrong", "step-revealed", "problem-ended"]);
    expect(out.events[2]).toMatchObject({
      endReason: "completed",
      stepsSolved: 2,
      stepsRevealed: 1,
      wrongTries: 2,
      phase: "practise",
    });
  });
});

describe("unit-mismatch is a Wrong_Try", () => {
  // Input: 7777.25 with unit "g" (expected "kg"). Value is right, unit is not.
  // B = 5 - 1 = 4; level 1; messageKey = unit-mismatch key; no misconception.
  it("costs budget, climbs the ladder, and carries the message key", () => {
    const lesson = lessonWith(5);
    const out = update(
      practiseStateAt(lesson, "en"),
      { type: "submit", text: "7777.25", unit: "g" },
      lesson,
    );
    expect(out.result).toEqual({
      ok: true,
      answer: {
        kind: "wrong",
        reason: "unit-mismatch",
        messageKey: "engine.message.unit-mismatch",
        misconception: null,
      },
    });
    expect(out.state).toMatchObject({ budgetRemaining: 4, hintLevel: 1, answerState: "wrong" });
    expect(out.state.feedback).toEqual({
      hintKey: HINTS[1],
      misconception: null,
      messageKey: "engine.message.unit-mismatch",
    });
    expect(out.events[0]).toMatchObject({ type: "answer-wrong", reason: "unit-mismatch" });
  });
});

describe("purity of the wrong-try path", () => {
  it("does not mutate the input state", () => {
    const lesson = lessonWith(3);
    const state = practiseStateAt(lesson, "en");
    const clone = structuredClone(state);
    wrong(state, 3);
    expect(state).toEqual(clone);
  });
});
