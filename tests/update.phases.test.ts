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

// ---------------------------------------------------------------------------
// Practise flow (task 4.2). Fixture answers: s1 = 7777.25 kg, s2 = 12 (no unit),
// s3 = 40 kg. Budget 5.
// ---------------------------------------------------------------------------

const ANSWERS: [string, string | null][] = [
  ["7777.25", "kg"],
  ["12", null],
  ["40", "kg"],
];

function correct(state: State, i: number, cfg = lesson) {
  const [text, unit] = ANSWERS[i];
  return update(state, { type: "submit", text, unit }, cfg);
}

describe("Practise flow", () => {
  it("correct answer on a non-last Step: correct, solved, no problem-ended", () => {
    // Input: s1 at level 0, submit "7777.25" kg. |7777.25 - 7777.25| = 0 <= 0.5, correct.
    // Expected: answerState correct, stepStatus [solved, unresolved, unresolved],
    // feedback null, budget 5 unchanged, one answer-correct event.
    const start = practiseStateAt(lesson, "en");
    const out = correct(start, 0);
    expect(out.result).toEqual({ ok: true, answer: { kind: "correct" } });
    expect(out.state).toEqual({
      ...start,
      answerState: "correct",
      stepStatus: ["solved", "unresolved", "unresolved"],
    });
    expect(out.state).not.toBe(start);
    expect(out.events).toHaveLength(1);
    expect(out.events[0]).toMatchObject({
      type: "answer-correct",
      phase: "practise",
      stepId: "s1",
      answerState: "correct",
      budgetRemaining: 5,
    });
  });

  it("advance after a correct answer: next Step, level 0, pending, budget unchanged", () => {
    // s1 solved, advance -> s2. Expected: stepIndex 1, hintLevel 0, pending,
    // feedback null, budgetRemaining 5, one step-advanced s1 -> s2.
    const solved = correct(practiseStateAt(lesson, "en"), 0).state;
    const out = update(solved, { type: "advance" }, lesson);
    expect(out.result).toEqual({ ok: true });
    expect(out.state).toEqual({
      ...solved,
      stepId: "s2",
      stepIndex: 1,
      hintLevel: 0,
      answerState: "pending",
      feedback: null,
    });
    expect(out.events).toHaveLength(1);
    expect(out.events[0]).toMatchObject({
      type: "step-advanced",
      previousStepId: "s1",
      newStepId: "s2",
      stepId: "s2",
      hintLevel: 0,
      budgetRemaining: 5,
    });
  });

  it("advance on pending or wrong is not-allowed, same state, no events", () => {
    // Input: pending (start) and wrong (hand-built) states + advance.
    const pending = practiseStateAt(lesson, "en");
    const wrong: State = { ...pending, answerState: "wrong", hintLevel: 1 };
    for (const state of [pending, wrong]) {
      const out = update(state, { type: "advance" }, lesson);
      expect(out.state).toBe(state);
      expect(out.events).toEqual([]);
      expect(out.result).toEqual({
        ok: false,
        code: "not-allowed",
        command: "advance",
        phase: "practise",
      });
    }
  });

  it("submit after a correct answer on a non-last Step is step-resolved", () => {
    const solved = correct(practiseStateAt(lesson, "en"), 0).state;
    const out = update(solved, { type: "submit", text: "1", unit: null }, lesson);
    expect(out.state).toBe(solved);
    expect(out.events).toEqual([]);
    expect(out.result).toEqual({
      ok: false,
      code: "step-resolved",
      command: "submit",
      phase: "practise",
    });
  });

  it("last Step correct: problem-ended (completed, 3 solved, 0 tries), Phase stays practise", () => {
    // Solve s1, s2, s3 with advance between. Budget 5, no wrong tries.
    // Expected on s3: events [answer-correct, problem-ended{completed, 3, 0, 0}],
    // phase practise, answerState correct, stepStatus all solved.
    let state = practiseStateAt(lesson, "en");
    state = correct(state, 0).state;
    state = update(state, { type: "advance" }, lesson).state;
    state = correct(state, 1).state;
    state = update(state, { type: "advance" }, lesson).state;
    const out = correct(state, 2);
    expect(out.state.phase).toBe("practise");
    expect(out.state.answerState).toBe("correct");
    expect(out.state.stepStatus).toEqual(["solved", "solved", "solved"]);
    expect(out.events.map((e) => e.type)).toEqual(["answer-correct", "problem-ended"]);
    expect(out.events[1]).toMatchObject({
      type: "problem-ended",
      endReason: "completed",
      stepsSolved: 3,
      stepsRevealed: 0,
      wrongTries: 0,
      phase: "practise",
      stepId: "s3",
    });
  });

  it("after the last Problem ends: submit is problem-ended, snapshot keeps the final state", () => {
    let state = practiseStateAt(lesson, "en");
    for (let i = 0; i < 3; i++) {
      state = correct(state, i).state;
      if (i < 2) state = update(state, { type: "advance" }, lesson).state;
    }
    // Snapshot still holds the final Step (decision l).
    expect(state).toMatchObject({
      phase: "practise",
      problemId: "p1",
      stepId: "s3",
      stepIndex: 2,
      hintLevel: 0,
      budgetRemaining: 5,
      budget: 5,
      answerState: "correct",
      feedback: null,
    });
    const out = update(state, { type: "submit", text: "40", unit: "kg" }, lesson);
    expect(out.state).toBe(state);
    expect(out.events).toEqual([]);
    expect(out.result).toEqual({
      ok: false,
      code: "problem-ended",
      command: "submit",
      phase: "practise",
    });
  });

  it("advance after the last Problem: completed, snapshot nulled, one phase-changed", () => {
    // Problem ended on the only Problem; advance -> completed.
    // Expected: phase completed, all nulls, stepStatus [], language kept, 1 event
    // phase-changed practise -> completed with null common fields except phase.
    let state = practiseStateAt(lesson, "bn");
    for (let i = 0; i < 3; i++) {
      state = correct(state, i).state;
      if (i < 2) state = update(state, { type: "advance" }, lesson).state;
    }
    const out = update(state, { type: "advance" }, lesson);
    expect(out.result).toEqual({ ok: true });
    expect(out.state).toEqual({ language: "bn", phase: "completed", ...NULLS });
    expect(out.events).toHaveLength(1);
    expect(out.events[0]).toMatchObject({
      type: "phase-changed",
      from: "practise",
      to: "completed",
      phase: "completed",
      problemId: null,
      stepId: null,
      stepIndex: null,
      hintLevel: null,
      budgetRemaining: null,
      budget: null,
      answerState: null,
    });
    // Further commands are wrong-phase.
    const again = update(out.state, { type: "advance" }, lesson);
    expect(again.result).toMatchObject({ ok: false, code: "wrong-phase", phase: "completed" });
  });
});

describe("multi-Problem flow", () => {
  // Problem a1: budget 5, Steps s1..s3. Problem a2: budget 3, Steps t1..t3 (same answers).
  const base = makeLesson();
  const [first] = base.problems;
  const multi = makeLesson({
    problems: [
      { ...first, id: "a1", budget: 5 },
      {
        ...first,
        id: "a2",
        budget: 3,
        steps: first.steps.map((s, i) => ({ ...s, id: `t${i + 1}` })),
      },
    ],
  });

  function solveProblem(start: State): State {
    let state = start;
    for (let i = 0; i < 3; i++) {
      state = correct(state, i, multi).state;
      if (i < 2) state = update(state, { type: "advance" }, multi).state;
    }
    return state;
  }

  it("advance to the next Problem: fresh budget, previous Step id carried", () => {
    // a1 solved (Step s3 last). advance -> a2 first Step t1, budget 3 / 3,
    // hint 0, pending, all unresolved. Event: step-advanced s3 -> t1.
    const ended = solveProblem(practiseStateAt(multi, "en"));
    expect(ended.problemId).toBe("a1");
    const out = update(ended, { type: "advance" }, multi);
    expect(out.result).toEqual({ ok: true });
    expect(out.state).toEqual({
      language: "en",
      phase: "practise",
      problemId: "a2",
      stepId: "t1",
      stepIndex: 0,
      hintLevel: 0,
      budgetRemaining: 3,
      budget: 3,
      answerState: "pending",
      feedback: null,
      stepStatus: ["unresolved", "unresolved", "unresolved"],
    });
    expect(out.events).toHaveLength(1);
    expect(out.events[0]).toMatchObject({
      type: "step-advanced",
      previousStepId: "s3",
      newStepId: "t1",
      problemId: "a2",
      budgetRemaining: 3,
      budget: 3,
    });
  });

  it("completes only after the last Problem: phase stays practise, then completed", () => {
    let state = solveProblem(practiseStateAt(multi, "en"));
    state = update(state, { type: "advance" }, multi).state;
    state = solveProblem(state);
    expect(state.phase).toBe("practise");
    expect(state.problemId).toBe("a2");
    const out = update(state, { type: "advance" }, multi);
    expect(out.state.phase).toBe("completed");
    expect(out.events.map((e) => e.type)).toEqual(["phase-changed"]);
  });
});

// ---------------------------------------------------------------------------
// Wrong_Try ladder and budget exhaustion (task 4.3). Budget 5 fixture.
// ---------------------------------------------------------------------------

function wrongTry(state: State, cfg = lesson) {
  return update(state, { type: "submit", text: "1", unit: "kg" }, cfg);
}

describe("advance after a ladder reveal", () => {
  // s1: three wrong tries (B 5 -> 4 -> 3 -> 2, level 3), fourth: B 1, revealed by ladder.
  // advance -> s2, level 0, pending, budget stays 1 (not reset).
  it("moves to the next Step, resets the level, keeps the budget", () => {
    let state = practiseStateAt(lesson, "en");
    for (let i = 0; i < 4; i++) state = wrongTry(state).state;
    expect(state).toMatchObject({ answerState: "revealed", budgetRemaining: 1, hintLevel: 3 });
    const out = update(state, { type: "advance" }, lesson);
    expect(out.result).toEqual({ ok: true });
    expect(out.state).toMatchObject({
      stepId: "s2",
      stepIndex: 1,
      hintLevel: 0,
      budgetRemaining: 1,
      budget: 5,
      answerState: "pending",
      feedback: null,
      stepStatus: ["revealed", "unresolved", "unresolved"],
    });
    expect(out.events.map((e) => e.type)).toEqual(["step-advanced"]);
  });
});

describe("problem ended by budget exhaustion", () => {
  // Budget 5 on one Step: 5 wrong tries -> B 0 on try 5 (levels 1, 2, 3, then try 4 is a
  // ladder reveal, so use a Budget 5 across two Steps: s1 ladder reveal at try 4 (B 1),
  // advance, try 5 on s2: B 0).
  function exhausted(): State {
    let state = practiseStateAt(lesson, "en");
    for (let i = 0; i < 4; i++) state = wrongTry(state).state;
    state = update(state, { type: "advance" }, lesson).state;
    return update(state, { type: "submit", text: "1", unit: null }, lesson).state;
  }

  it("submit is problem-ended; advance completes the Lesson with one phase-changed", () => {
    const state = exhausted();
    expect(state).toMatchObject({ budgetRemaining: 0, phase: "practise", answerState: "revealed" });
    const sub = update(state, { type: "submit", text: "1", unit: "kg" }, lesson);
    expect(sub.state).toBe(state);
    expect(sub.result).toMatchObject({ ok: false, code: "problem-ended" });
    const adv = update(state, { type: "advance" }, lesson);
    expect(adv.state.phase).toBe("completed");
    expect(adv.events.map((e) => e.type)).toEqual(["phase-changed"]);
  });

  it("budget does not reset on advance to the next Problem; the next Problem gets its own", () => {
    const base = makeLesson();
    const [first] = base.problems;
    const multi = makeLesson({
      problems: [
        { ...first, id: "a1", budget: 5 },
        { ...first, id: "a2", budget: 3, steps: first.steps.map((s, i) => ({ ...s, id: `t${i + 1}` })) },
      ],
    });
    let state = practiseStateAt(multi, "en");
    for (let i = 0; i < 4; i++) state = wrongTry(state, multi).state;
    state = update(state, { type: "advance" }, multi).state;
    expect(state.budgetRemaining).toBe(1); // 5 - 4, not reset between Steps
    state = update(state, { type: "submit", text: "1", unit: null }, multi).state;
    expect(state.budgetRemaining).toBe(0);
    const next = update(state, { type: "advance" }, multi);
    expect(next.state).toMatchObject({ problemId: "a2", budgetRemaining: 3, budget: 3 });
  });
});

describe("no hint-shown after correct or revealed", () => {
  it("submit after correct or revealed is step-resolved with no events", () => {
    // Reveal s1 by ladder (4 wrong tries); then s1 is revealed, submitting is step-resolved.
    let revealed = practiseStateAt(lesson, "en");
    for (let i = 0; i < 4; i++) revealed = wrongTry(revealed).state;
    const solved = correct(practiseStateAt(lesson, "en"), 0).state;
    for (const state of [revealed, solved]) {
      const out = wrongTry(state);
      expect(out.state).toBe(state);
      expect(out.events).toEqual([]);
      expect(out.result).toMatchObject({ ok: false, code: "step-resolved" });
    }
  });

  it("a correct answer after wrong tries emits no hint-shown and keeps hintLevel", () => {
    // wrong (B 4, level 1) then correct: events [answer-correct] only, level stays 1, B 4.
    const w = wrongTry(practiseStateAt(lesson, "en")).state;
    const out = correct(w, 0);
    expect(out.events.map((e) => e.type)).toEqual(["answer-correct"]);
    expect(out.state).toMatchObject({ hintLevel: 1, budgetRemaining: 4, answerState: "correct" });
  });
});
