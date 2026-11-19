import { describe, expect, it } from "vitest";
import { checkParity, displayNumber, practiseStateAt, update } from "skeleton";
import type { AnswerState, EngineEvent, LessonConfig, State } from "skeleton";
import { lightsOut } from "../../apps/physics/src/circuit/lights-out";
import { buildPractiseCircuitModel } from "../../apps/physics/src/practise/practise-circuit-model";
import type { CircuitTable } from "../../apps/physics/src/practise/practise-circuit-model";
import {
  collectStructuralKeys,
  makeFixtureCircuitCase,
  physicsKeyCatalogue,
  walkCommands,
} from "../fixtures/physics";
import { walkSequences } from "../fixtures/arithmetic";

const STATES: AnswerState[] = ["pending", "wrong", "correct", "revealed"];

describe("lightsOut", () => {
  it("gives the four fixed results", () => {
    expect(lightsOut("pending")).toBe("dark");
    expect(lightsOut("wrong")).toBe("flicker");
    expect(lightsOut("correct")).toBe("lit");
    expect(lightsOut("revealed")).toBe("dark");
  });

  it("has all three Bulb_States in its image", () => {
    expect(new Set(STATES.map(lightsOut))).toEqual(new Set(["dark", "flicker", "lit"]));
  });
});

describe("KEYS", () => {
  const keys = collectStructuralKeys();

  it("includes the three ordinals", () => {
    expect(keys).toContain("physics.circuit.bulb-first");
    expect(keys).toContain("physics.circuit.bulb-second");
    expect(keys).toContain("physics.circuit.bulb-third");
  });

  it("has unique leaves that start with physics.", () => {
    expect(new Set(keys).size).toBe(keys.length);
    for (const key of keys) expect(key.startsWith("physics."), key).toBe(true);
  });

  it("has no two keys that differ only by letter case", () => {
    expect(new Set(keys.map((key) => key.toLowerCase())).size).toBe(keys.length);
  });

  it("gives a catalogue that passes checkParity", () => {
    expect(checkParity(physicsKeyCatalogue(keys)).errors).toEqual([]);
  });
});

describe("buildPractiseCircuitModel", () => {
  const fixture = makeFixtureCircuitCase();
  const { lesson, table, decimalsFor } = fixture;

  function practiseState(problemId: string, answerState: AnswerState, budgetRemaining: number): State {
    const problem = lesson.problems.find((p) => p.id === problemId);
    if (problem === undefined) throw new Error(`no fixture problem ${problemId}`);
    return {
      language: "en",
      phase: "practise",
      problemId,
      stepId: problem.steps[0].id,
      stepIndex: 0,
      hintLevel: 0,
      budgetRemaining,
      budget: problem.budget,
      answerState,
      feedback: null,
      stepStatus: problem.steps.map(() => "unresolved" as const),
    };
  }

  function build(state: State, tableIn: CircuitTable = table, lessonIn: LessonConfig = lesson) {
    return buildPractiseCircuitModel({ state, lesson: lessonIn, table: tableIn, decimalsFor });
  }

  it("returns null outside practise", () => {
    const base = practiseState("fx-series", "pending", 3);
    const empty: State = {
      language: "en",
      phase: "predict",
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
    for (const phase of ["predict", "observe", "explain", "completed"] as const) {
      expect(build({ ...empty, phase })).toBeNull();
      expect(build({ ...base, phase })).toBeNull();
    }
  });

  // Hand-worked labels. The decimals table gives 1 decimal to fx-parallel-p1 and 0 to every other id.
  //   fx-series: 4 with 0 decimals is "4", then " Ω" gives "4 Ω"; 6 gives "6 Ω".
  //   fx-parallel: a power of 60 with 1 decimal is "60.0", then " W" gives "60.0 W";
  //   3 with 0 decimals and Ω gives "3 Ω".
  it("labels each given bulb with the displayed value and the unit", () => {
    const series = build(practiseState("fx-series", "pending", 3));
    expect(series?.arrangement).toBe("series");
    expect(series?.bulbs.map((b) => b.label)).toEqual([
      { kind: "text", text: "4 \u03A9" },
      { kind: "text", text: "6 \u03A9" },
    ]);
    const parallel = build(practiseState("fx-parallel", "pending", 3));
    expect(parallel?.arrangement).toBe("parallel");
    expect(parallel?.bulbs.map((b) => b.label)).toEqual([
      { kind: "text", text: "60.0 W" },
      { kind: "text", text: "3 \u03A9" },
    ]);
    for (const model of [series, parallel]) {
      for (const bulb of model?.bulbs ?? []) {
        expect(bulb.label.kind).toBe("text");
      }
    }
    const problem = lesson.problems[2];
    expect(parallel?.bulbs[0].label).toEqual({
      kind: "text",
      text: `${displayNumber(problem.givens[0].value, decimalsFor(problem.givens[0].id))} ${problem.givens[0].unit}`,
    });
  });

  it("shows only the number when the unit is null", () => {
    const noUnit: LessonConfig = {
      ...lesson,
      problems: lesson.problems.map((p) => ({
        ...p,
        givens: p.givens.map((g) => ({ ...g, unit: null })),
      })),
    };
    const model = build(practiseState("fx-series", "pending", 3), table, noUnit);
    expect(model?.bulbs.map((b) => b.label)).toEqual([
      { kind: "text", text: "4" },
      { kind: "text", text: "6" },
    ]);
  });

  it("gives ids, normal brightness and the lights-out state to every bulb", () => {
    for (const answerState of STATES) {
      const model = build(practiseState("fx-parallel", answerState, 2));
      expect(model?.bulbs.map((b) => b.id)).toEqual(["fx-parallel-b1", "fx-parallel-b2"]);
      for (const bulb of model?.bulbs ?? []) {
        expect(bulb.state).toBe(lightsOut(answerState));
        expect(bulb.brightness).toBe("normal");
      }
    }
  });

  it("shows the unknown marker kind in every answer state", () => {
    for (const answerState of STATES) {
      const model = build(practiseState("fx-single", answerState, 3));
      expect(model?.arrangement).toBe("single");
      expect(model?.bulbs.map((b) => b.label)).toEqual([{ kind: "unknown" }]);
    }
  });

  it("has no ammeter text in any state", () => {
    for (const problem of lesson.problems) {
      for (const answerState of STATES) {
        expect(build(practiseState(problem.id, answerState, 3))?.ammeterText).toBeNull();
      }
    }
  });

  it("changes the replay token only when the budget changes", () => {
    const three = build(practiseState("fx-series", "pending", 3));
    const threeWrong = build(practiseState("fx-series", "wrong", 3));
    const two = build(practiseState("fx-series", "wrong", 2));
    expect(three?.replayToken).toBe("3");
    expect(threeWrong?.replayToken).toBe("3");
    expect(two?.replayToken).toBe("2");
  });

  it("does not read feedback or hint level", () => {
    const base = practiseState("fx-series", "wrong", 2);
    const other: State = {
      ...base,
      hintLevel: 2,
      feedback: { hintKey: "k", misconception: null, messageKey: "m" },
    };
    expect(build(other)).toEqual(build(base));
  });

  it("throws naming the problem id when it is not in the table", () => {
    const state = { ...practiseState("fx-series", "pending", 3), problemId: "no-such-problem" };
    expect(() => build(state)).toThrow(/no-such-problem/);
  });

  it("throws naming both ids when a given id is not a given value of the problem", () => {
    const badTable: CircuitTable = {
      ...table,
      "fx-series": {
        arrangement: "series",
        bulbs: [{ kind: "given", givenId: "ghost-given" }],
        batteryGivenByStep: { "fx-series-s1": null, "fx-series-s2": null },
      },
    };
    expect(() => build(practiseState("fx-series", "pending", 3), badTable)).toThrow(
      /ghost-given.*fx-series|fx-series.*ghost-given/,
    );
  });

  it("throws naming the field when a practise field is null", () => {
    const base = practiseState("fx-series", "pending", 3);
    expect(() => build({ ...base, problemId: null })).toThrow(/problemId/);
    expect(() => build({ ...base, answerState: null })).toThrow(/answerState/);
    expect(() => build({ ...base, budgetRemaining: null })).toThrow(/budgetRemaining/);
  });
});

// Walk size per Problem: 5 commands at depth 1, 5 x 5 = 25 at depth 2, 5 x 5 x 5 = 125 at depth 3,
// so 5 + 25 + 125 = 155 states. Three Problems give 465 states.
describe("walk over reachable states", () => {
  it(
    "Feature: physics-app, Property 7: Bulb state follows the Answer_State, for every Problem and every reachable state",
    { timeout: 120_000 },
    () => {
      const { lesson, table, decimalsFor } = makeFixtureCircuitCase();
      let checked = 0;
      let practiseChecked = 0;
      const seen = new Set<string>();
      const reasons = new Set<string>();

      for (const problem of lesson.problems) {
        // Put the Problem first so the walk starts on it.
        const ordered: LessonConfig = {
          ...lesson,
          problems: [problem, ...lesson.problems.filter((p) => p.id !== problem.id)],
        };
        const start = practiseStateAt(ordered, "en");
        let visits = 0;
        walkSequences(
          start,
          (state) => walkCommands(state, ordered),
          3,
          (_parent, _command, child, events) => {
            visits += 1;
            checked += 1;
            const model = buildPractiseCircuitModel({ state: child, lesson: ordered, table, decimalsFor });
            if (child.phase !== "practise") {
              expect(model).toBeNull();
              return;
            }
            practiseChecked += 1;
            if (model === null || child.answerState === null || child.problemId === null) {
              throw new Error("practise state gave no model");
            }
            const expected = lightsOut(child.answerState);
            expect(model.bulbs).toHaveLength(table[child.problemId].bulbs.length);
            for (const bulb of model.bulbs) {
              expect(bulb.state).toBe(expected);
              seen.add(bulb.state);
            }
            for (const event of events as EngineEvent[]) {
              if (event.type === "step-revealed") {
                reasons.add(event.reason);
                expect(expected).toBe("dark");
              }
            }
          },
          ordered,
        );
        expect(visits).toBe(155);
      }

      // The fixture budget is 3, so the walk reaches the budget end. The ladder end needs a
      // fourth wrong answer, so it is reached from a state at Hint_Level 3 with budget left.
      const ladderBase = practiseStateAt(lesson, "en");
      const atTop: State = { ...ladderBase, hintLevel: 3, budgetRemaining: 2, budget: 3 };
      const wrong = walkCommands(atTop, lesson)[1];
      const laddered = update(atTop, wrong, lesson);
      const ladderEvents = laddered.events.filter((e) => e.type === "step-revealed");
      expect(ladderEvents.map((e) => (e.type === "step-revealed" ? e.reason : ""))).toEqual(["ladder"]);
      expect(laddered.state.answerState).toBe("revealed");
      const ladderModel = buildPractiseCircuitModel({
        state: laddered.state,
        lesson,
        table,
        decimalsFor,
      });
      expect(ladderModel?.bulbs.every((b) => b.state === "dark")).toBe(true);
      reasons.add("ladder");

      expect(checked).toBe(465);
      expect(practiseChecked).toBeGreaterThan(0);
      expect(seen).toEqual(new Set(["dark", "flicker", "lit"]));
      expect(reasons).toEqual(new Set(["budget", "ladder"]));
    },
  );
});
