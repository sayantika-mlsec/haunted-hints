import { describe, expect, it } from "vitest";
import { practiseStateAt, update } from "skeleton";
import type { Command, EngineEvent, State } from "skeleton";
import { makeLesson } from "./fixtures/arithmetic";

// Fixture (tests/fixtures/arithmetic.ts):
//   s1: answer 7777.25 kg, tolerance +-0.5, checks m1 (wrongAnswer 100), m2 (wrongAnswer 200).
//   s2: answer 12 (no unit). s3: answer 40 kg, relative 5%.
// "1" kg matches no check and is wrong. "100" kg matches s1-m1. "200" kg matches s1-m2.

type Play = { state: State; outs: ReturnType<typeof update>[] };

function play(lesson: ReturnType<typeof makeLesson>, commands: Command[], from?: State): Play {
  let state = from ?? practiseStateAt(lesson, "en");
  const outs: ReturnType<typeof update>[] = [];
  for (const c of commands) {
    const out = update(state, c, lesson);
    outs.push(out);
    state = out.state;
  }
  return { state, outs };
}

const sub = (text: string): Command => ({ type: "submit", text, unit: "kg" });
const types = (events: EngineEvent[]) => events.map((e) => e.type);

// Every event produced by the tests below, for the name checks at the end.
const seen: EngineEvent[] = [];
function keep(events: EngineEvent[]): EngineEvent[] {
  seen.push(...events);
  return events;
}

describe("event order on the ladder-reveal path", () => {
  // Budget 8, s1. Tries: "1" (B 7, H 1), "1" (B 6, H 2), "1" (B 5, H 3),
  // then the 4th try at H 3 with B 5 -> B 4 > 0, so the ladder reveals (not the budget).
  const lesson = makeLesson({ budget: 8 });
  const three = [sub("1"), sub("1"), sub("1")];

  it("with a matching check: answer-wrong, misconception-matched, step-revealed", () => {
    // 4th try "100" matches s1-m1. B 5 -> 4. Expected events in that order.
    const { outs } = play(lesson, [...three, sub("100")]);
    const events = keep(outs[3].events);
    expect(types(events)).toEqual(["answer-wrong", "misconception-matched", "step-revealed"]);
    expect(events[1]).toMatchObject({ id: "s1-m1", nameKey: "fx.s1.m1.name" });
    expect(events[2]).toMatchObject({ reason: "ladder", revealedStepId: "s1" });
    expect(outs[3].state.budgetRemaining).toBe(4);
  });

  it("without a matching check: answer-wrong, step-revealed, no misconception-matched", () => {
    // 4th try "1" matches nothing. Expected: two events only.
    const { outs } = play(lesson, [...three, sub("1")]);
    const events = keep(outs[3].events);
    expect(types(events)).toEqual(["answer-wrong", "step-revealed"]);
    expect(events[1]).toMatchObject({ reason: "ladder" });
  });
});

describe("event order on the budget-reveal path", () => {
  // Budget 1: the first wrong try gives B 0, so the budget reveals all 3 Steps at once.
  const lesson = makeLesson({ budget: 1 });

  it("with a matching check: answer-wrong, misconception-matched, step-revealed...", () => {
    // "100" matches s1-m1. Expected: answer-wrong, misconception-matched,
    // step-revealed x3 (s1, s2, s3), budget-exhausted, problem-ended.
    const { outs } = play(lesson, [sub("100")]);
    const events = keep(outs[0].events);
    expect(types(events)).toEqual([
      "answer-wrong",
      "misconception-matched",
      "step-revealed",
      "step-revealed",
      "step-revealed",
      "budget-exhausted",
      "problem-ended",
    ]);
    expect(events[2]).toMatchObject({ reason: "budget", revealedStepId: "s1" });
  });

  it("without a matching check: answer-wrong, step-revealed..., no misconception-matched", () => {
    // "1" matches nothing. Expected: same list without misconception-matched.
    const { outs } = play(lesson, [sub("1")]);
    const events = keep(outs[0].events);
    expect(types(events)).toEqual([
      "answer-wrong",
      "step-revealed",
      "step-revealed",
      "step-revealed",
      "budget-exhausted",
      "problem-ended",
    ]);
  });
});

describe("worked example: misconception on a ladder step", () => {
  it("Budget 8, try 2 matches m1: B 7 to 6, H 1 to 2", () => {
    // Try 1: "1" -> B 8 - 1 = 7, H 0 + 1 = 1.
    // Try 2: "100" matches s1-m1 -> B 7 - 1 = 6, H 1 + 1 = 2 (the match adds no extra level).
    // Events: answer-wrong, misconception-matched, hint-shown (level 2).
    const lesson = makeLesson({ budget: 8 });
    const { outs } = play(lesson, [sub("1"), sub("100")]);
    expect(outs[0].state).toMatchObject({ budgetRemaining: 7, hintLevel: 1 });
    const second = outs[1];
    expect(second.state).toMatchObject({ budgetRemaining: 6, hintLevel: 2, answerState: "wrong" });
    const events = keep(second.events);
    expect(types(events)).toEqual(["answer-wrong", "misconception-matched", "hint-shown"]);
    expect(events[2]).toMatchObject({ hintKey: "fx.s1.hint2", hintLevel: 2 });
    expect(second.state.feedback).toEqual({
      hintKey: "fx.s1.hint2",
      misconception: { nameKey: "fx.s1.m1.name", reasonKey: "fx.s1.m1.reason" },
      messageKey: null,
    });
  });

  it("a match never skips or adds a hint level", () => {
    // Budget 8, all tries match a check: "100", "200", "100" -> H 1, 2, 3, B 7, 6, 5.
    const lesson = makeLesson({ budget: 8 });
    const { outs } = play(lesson, [sub("100"), sub("200"), sub("100")]);
    expect(outs.map((o) => o.state.hintLevel)).toEqual([1, 2, 3]);
    expect(outs.map((o) => o.state.budgetRemaining)).toEqual([7, 6, 5]);
  });
});

describe("one misconception-matched per try", () => {
  it("each Wrong_Try emits at most one, with the matching check id", () => {
    // Budget 8. "100" -> s1-m1. "200" -> s1-m2. "1" -> none. "100" -> s1-m1.
    // Expected counts of misconception-matched: 1, 1, 0, 1.
    const lesson = makeLesson({ budget: 8 });
    const { outs } = play(lesson, [sub("100"), sub("200"), sub("1"), sub("100")]);
    const matched = outs.map((o) => keep(o.events).filter((e) => e.type === "misconception-matched"));
    expect(matched.map((m) => m.length)).toEqual([1, 1, 0, 1]);
    expect(matched.flat().map((e) => (e as { id: string }).id)).toEqual([
      "s1-m1",
      "s1-m2",
      "s1-m1",
    ]);
  });

  it("unit-mismatch never matches a check", () => {
    // 100 with "g" (expected kg): unit-mismatch, no misconception even though 100 matches m1.
    const lesson = makeLesson({ budget: 8 });
    const out = update(
      practiseStateAt(lesson, "en"),
      { type: "submit", text: "100", unit: "g" },
      lesson,
    );
    expect(types(keep(out.events))).toEqual(["answer-wrong", "hint-shown"]);
    expect(out.state.feedback?.misconception).toBeNull();
    expect(out.result).toMatchObject({ answer: { reason: "unit-mismatch", misconception: null } });
  });

  it("the result carries the misconception field", () => {
    // "200" matches s1-m2: outcome.misconception = { id, nameKey, reasonKey }.
    const lesson = makeLesson({ budget: 8 });
    const out = update(practiseStateAt(lesson, "en"), sub("200"), lesson);
    expect(out.result).toEqual({
      ok: true,
      answer: {
        kind: "wrong",
        reason: "incorrect-value",
        messageKey: null,
        misconception: { id: "s1-m2", nameKey: "fx.s1.m2.name", reasonKey: "fx.s1.m2.reason" },
      },
    });
  });
});

// R11.14 order, as ranks.
const ORDER = [
  "answer-correct|answer-wrong",
  "misconception-matched",
  "hint-shown|step-revealed",
  "budget-exhausted",
  "step-advanced",
  "problem-ended",
  "phase-changed",
  "language-changed",
];
const rank = (type: string) => ORDER.findIndex((r) => r.split("|").includes(type));

describe("R11.14 full order across a command", () => {
  it("every command's events are in the specified order", () => {
    // Script A (budget 3): "100" (B 2, H 1), "200" (B 1, H 2), "100" (B 0: exhaustion in one call).
    // Script B (budget 8): correct s1, advance, correct s2, advance, correct s3, advance.
    const a = makeLesson({ budget: 3 });
    const b = makeLesson({ budget: 8 });
    const scriptB = play(b, [
      sub("7777.25"),
      { type: "advance" },
      { type: "submit", text: "12", unit: null },
      { type: "advance" },
      sub("40"),
      { type: "advance" },
    ]);
    const scriptA = play(a, [sub("100"), sub("200"), sub("100")]);
    for (const out of [...scriptA.outs, ...scriptB.outs]) {
      const ranks = keep(out.events).map((e) => rank(e.type));
      expect(ranks.every((r) => r >= 0)).toBe(true);
      expect(ranks).toEqual([...ranks].sort((x, y) => x - y));
    }
    // Script A last command: answer-wrong, misconception-matched, step-revealed x3,
    //   budget-exhausted, problem-ended.
    expect(types(scriptA.outs[2].events)).toEqual([
      "answer-wrong",
      "misconception-matched",
      "step-revealed",
      "step-revealed",
      "step-revealed",
      "budget-exhausted",
      "problem-ended",
    ]);
    // Script B: 3rd correct ends the problem: answer-correct, problem-ended; last advance: phase-changed.
    expect(types(scriptB.outs[4].events)).toEqual(["answer-correct", "problem-ended"]);
    expect(types(scriptB.outs[5].events)).toEqual(["phase-changed"]);
    expect(types(scriptB.outs[1].events)).toEqual(["step-advanced"]);
  });

  it("language-changed comes last and phase events come from their own commands", () => {
    // predict -> observe: phase-changed. setLanguage bn: language-changed. Separate commands.
    const lesson = makeLesson();
    const first = update(
      { ...practiseStateAt(lesson, "en"), phase: "predict" } as State,
      { type: "nextPhase" },
      lesson,
    );
    expect(types(keep(first.events))).toEqual(["phase-changed"]);
    const second = update(first.state, { type: "setLanguage", language: "bn" }, lesson);
    expect(types(keep(second.events))).toEqual(["language-changed"]);
    expect(rank("phase-changed")).toBeLessThan(rank("language-changed"));
  });
});

describe("common fields", () => {
  it("all events of one command share the same common fields, from the final state", () => {
    // Budget 1, "100": final state B 0, H 0, answerState revealed, step s1 (index 0).
    // Every event (answer-wrong ... problem-ended) carries those same values.
    const lesson = makeLesson({ budget: 1 });
    const out = update(practiseStateAt(lesson, "en"), sub("100"), lesson);
    const events = keep(out.events);
    expect(events.length).toBe(7);
    const expected = {
      lessonId: "arithmetic-lesson",
      phase: "practise",
      problemId: "p1",
      stepId: "s1",
      stepIndex: 0,
      hintLevel: 0,
      budgetRemaining: 0,
      budget: 1,
      answerState: "revealed",
    };
    for (const e of events) {
      const { lessonId, phase, problemId, stepId, stepIndex, hintLevel, budgetRemaining, budget, answerState } = e;
      expect({ lessonId, phase, problemId, stepId, stepIndex, hintLevel, budgetRemaining, budget, answerState }).toEqual(expected);
    }
  });
});

describe("event vocabulary", () => {
  it("uses exactly the ten event type names", () => {
    // Collect every type from a play that touches all ten.
    const lesson = makeLesson({ budget: 3 });
    const all: EngineEvent[] = [];
    const run = (state: State, c: Command) => {
      const out = update(state, c, lesson);
      all.push(...out.events);
      return out.state;
    };
    let s: State = { ...practiseStateAt(lesson, "en"), phase: "explain" };
    s = run(s, { type: "nextPhase" }); // phase-changed
    s = run(s, { type: "setLanguage", language: "bn" }); // language-changed
    s = run(s, sub("7777.25")); // answer-correct
    s = run(s, { type: "advance" }); // step-advanced
    s = run(s, sub("100")); // answer-wrong (no match on s2: wrongAnswer not configured)
    s = run(practiseStateAt(lesson, "en"), sub("100")); // misconception-matched, hint-shown
    s = run(s, sub("100")); // hint-shown
    s = run(s, sub("100")); // budget exhausted: step-revealed, budget-exhausted, problem-ended
    seen.push(...all);
    expect([...new Set(all.map((e) => e.type))].sort()).toEqual(
      [
        "answer-correct",
        "answer-wrong",
        "budget-exhausted",
        "hint-shown",
        "language-changed",
        "misconception-matched",
        "phase-changed",
        "problem-ended",
        "step-advanced",
        "step-revealed",
      ].sort(),
    );
  });

  it("no visual, audio or subject term in event type or field names", () => {
    const forbidden = /bulb|light|dim|sound|audio|voltage|resistance|lamp|flicker|glow|colou?r|volume|ohm/i;
    expect(seen.length).toBeGreaterThan(0);
    const names = new Set<string>();
    for (const e of seen) {
      names.add(e.type);
      Object.keys(e).forEach((k) => names.add(k));
    }
    for (const name of names) expect(name).not.toMatch(forbidden);
  });
});
