import { describe, expect, it } from "vitest";
import { initialState, practiseStateAt, update } from "skeleton";
import type { Command, State } from "skeleton";
import { makeLesson } from "./fixtures/arithmetic";

const lesson = makeLesson({ budget: 5 });

const NULLS = {
  problemId: null,
  stepId: null,
  stepIndex: null,
  hintLevel: null,
  budgetRemaining: null,
  budget: null,
  answerState: null,
  feedback: null,
  stepStatus: [],
};

function completedState(): State {
  return { ...initialState(lesson, "en"), phase: "completed" };
}

describe("initialState", () => {
  it("starts in predict with all problem/step fields null", () => {
    // Input: lesson, "en". Expected: phase predict, language en, nulls, stepStatus [].
    expect(initialState(lesson, "en")).toEqual({ language: "en", phase: "predict", ...NULLS });
  });
});

describe("practiseStateAt", () => {
  it("is first Step of first Problem, level 0, full budget, pending, all unresolved", () => {
    // Fixture: budget 5, 3 Steps (s1, s2, s3).
    // Expected: stepIndex 0, stepId s1, hintLevel 0, budgetRemaining 5 = budget, 3 x unresolved.
    expect(practiseStateAt(lesson, "bn")).toEqual({
      language: "bn",
      phase: "practise",
      problemId: "p1",
      stepId: "s1",
      stepIndex: 0,
      hintLevel: 0,
      budgetRemaining: 5,
      budget: 5,
      answerState: "pending",
      feedback: null,
      stepStatus: ["unresolved", "unresolved", "unresolved"],
    });
  });
});

describe("nextPhase", () => {
  it("walks predict -> observe -> explain -> practise, one phase-changed each", () => {
    // predict -nextPhase-> observe -> explain -> practise (3 calls, 3 events).
    let state = initialState(lesson, "en");
    const expected = [
      ["predict", "observe"],
      ["observe", "explain"],
      ["explain", "practise"],
    ] as const;
    for (const [from, to] of expected) {
      const out = update(state, { type: "nextPhase" }, lesson);
      expect(out.result).toEqual({ ok: true });
      expect(out.state.phase).toBe(to);
      expect(out.events).toHaveLength(1);
      expect(out.events[0]).toMatchObject({
        type: "phase-changed",
        from,
        to,
        lessonId: lesson.id,
        phase: to,
      });
      state = out.state;
    }
  });

  it("explain -> practise gives exactly practiseStateAt", () => {
    // Expected: deep equal to practiseStateAt(lesson, "en").
    const explain = { ...initialState(lesson, "en"), phase: "explain" as const };
    const out = update(explain, { type: "nextPhase" }, lesson);
    expect(out.state).toEqual(practiseStateAt(lesson, "en"));
    expect(out.events[0]).toMatchObject({
      type: "phase-changed",
      problemId: "p1",
      stepId: "s1",
      hintLevel: 0,
      budgetRemaining: 5,
      answerState: "pending",
    });
  });

  it("is wrong-phase in practise and completed, same state, no events", () => {
    // Input: practise / completed state + nextPhase. Expected: ok false, wrong-phase.
    for (const phase of ["practise", "completed"] as const) {
      const state = phase === "practise" ? practiseStateAt(lesson, "en") : completedState();
      const out = update(state, { type: "nextPhase" }, lesson);
      expect(out.state).toBe(state);
      expect(out.events).toEqual([]);
      expect(out.result).toEqual({ ok: false, code: "wrong-phase", command: "nextPhase", phase });
    }
  });
});

describe("submit and advance outside practise", () => {
  it("are wrong-phase", () => {
    // Input: submit "12" / advance in predict, observe, explain, completed.
    const commands: Command[] = [{ type: "submit", text: "12", unit: null }, { type: "advance" }];
    for (const phase of ["predict", "observe", "explain", "completed"] as const) {
      const state: State = { ...initialState(lesson, "en"), phase };
      for (const command of commands) {
        const out = update(state, command, lesson);
        expect(out.state).toBe(state);
        expect(out.events).toEqual([]);
        expect(out.result).toEqual({ ok: false, code: "wrong-phase", command: command.type, phase });
      }
    }
  });
});

describe("nulls outside practise", () => {
  it("holds in predict, observe, explain and after setLanguage", () => {
    let state = initialState(lesson, "en");
    for (let i = 0; i < 3; i++) {
      expect(state).toMatchObject(NULLS);
      const switched = update(state, { type: "setLanguage", language: "bn" }, lesson).state;
      expect(switched).toMatchObject(NULLS);
      state = update(state, { type: "nextPhase" }, lesson).state;
    }
  });
});

describe("setLanguage", () => {
  it("other valid language: one language-changed event, only language differs", () => {
    // en -> bn. Expected: state = { ...before, language: "bn" }, one event.
    const before = practiseStateAt(lesson, "en");
    const out = update(before, { type: "setLanguage", language: "bn" }, lesson);
    expect(out.result).toEqual({ ok: true });
    expect(out.state).toEqual({ ...before, language: "bn" });
    expect(out.events).toHaveLength(1);
    expect(out.events[0]).toMatchObject({
      type: "language-changed",
      from: "en",
      to: "bn",
      phase: "practise",
      stepId: "s1",
    });
  });

  it("same language: ok, no event, same state object", () => {
    const before = initialState(lesson, "bn");
    const out = update(before, { type: "setLanguage", language: "bn" }, lesson);
    expect(out.result).toEqual({ ok: true });
    expect(out.events).toEqual([]);
    expect(out.state).toBe(before);
  });

  it("other values: language-unsupported, same state, no events", () => {
    // Inputs: "EN", "en-US", "", "fr".
    const before = initialState(lesson, "en");
    for (const language of ["EN", "en-US", "", "fr"]) {
      const out = update(before, { type: "setLanguage", language }, lesson);
      expect(out.state).toBe(before);
      expect(out.events).toEqual([]);
      expect(out.result).toEqual({
        ok: false,
        code: "language-unsupported",
        command: "setLanguage",
        phase: "predict",
      });
    }
  });
});

describe("purity", () => {
  it("does not mutate the input state or config", () => {
    const commands: Command[] = [
      { type: "nextPhase" },
      { type: "setLanguage", language: "bn" },
      { type: "setLanguage", language: "xx" },
      { type: "submit", text: "1", unit: null },
      { type: "advance" },
    ];
    const states = [
      initialState(lesson, "en"),
      { ...initialState(lesson, "en"), phase: "explain" as const },
      practiseStateAt(lesson, "en"),
      completedState(),
    ];
    for (const state of states) {
      for (const command of commands) {
        const stateClone = structuredClone(state);
        const configClone = structuredClone(lesson);
        update(state, command, lesson);
        expect(state).toEqual(stateClone);
        expect(lesson).toEqual(configClone);
      }
    }
  });
});
