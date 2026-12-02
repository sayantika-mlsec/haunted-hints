import { displayNumber } from "skeleton";
import type { LessonConfig, State } from "skeleton";
import type { DecimalsFor } from "skeleton/react";
import { lightsOut } from "../circuit/lights-out";
import type { Arrangement, BulbLabel, BulbModel, CircuitModel } from "../circuit/types";

export interface CircuitTableEntry {
  arrangement: Arrangement;
  bulbs: ({ kind: "given"; givenId: string; nameKey?: string } | { kind: "unknown"; nameKey?: string })[];
  /** Step id to the Given_Value id shown as the battery voltage, or `null` for no label. */
  batteryGivenByStep: Readonly<Record<string, string | null>>;
}

export type CircuitTable = Readonly<Record<string, CircuitTableEntry>>;

/**
 * Circuit model of the Problem at the current State. Returns `null` outside the
 * `practise` Phase. Reads only `phase`, `problemId`, `stepId`, `answerState` and `budgetRemaining`
 * (no `feedback` and no `hintLevel`).
 */
export function buildPractiseCircuitModel(input: {
  state: State;
  lesson: LessonConfig;
  table: CircuitTable;
  decimalsFor: DecimalsFor;
}): CircuitModel | null {
  const { state, lesson, table, decimalsFor } = input;
  if (state.phase !== "practise") return null;

  const problemId = state.problemId;
  if (problemId === null) throw new Error("buildPractiseCircuitModel: state.problemId is null");
  const answerState = state.answerState;
  if (answerState === null) throw new Error("buildPractiseCircuitModel: state.answerState is null");
  const budgetRemaining = state.budgetRemaining;
  if (budgetRemaining === null) {
    throw new Error("buildPractiseCircuitModel: state.budgetRemaining is null");
  }

  const entry = Object.prototype.hasOwnProperty.call(table, problemId) ? table[problemId] : undefined;
  if (entry === undefined) {
    throw new Error(`buildPractiseCircuitModel: problem "${problemId}" is not in the circuit table`);
  }
  const problem = lesson.problems.find((p) => p.id === problemId);
  if (problem === undefined) {
    throw new Error(`buildPractiseCircuitModel: problem "${problemId}" is not in the lesson`);
  }

  const stepId = state.stepId;
  if (stepId === null) throw new Error("buildPractiseCircuitModel: state.stepId is null");
  if (!Object.prototype.hasOwnProperty.call(entry.batteryGivenByStep, stepId)) {
    throw new Error(`buildPractiseCircuitModel: step "${stepId}" is not in the battery map of problem "${problemId}"`);
  }
  const batteryGivenId = entry.batteryGivenByStep[stepId];
  let batteryLabel: string | null = null;
  if (batteryGivenId !== null && batteryGivenId !== undefined) {
    const battery = problem.givens.find((g) => g.id === batteryGivenId);
    if (battery === undefined) {
      throw new Error(
        `buildPractiseCircuitModel: battery given "${batteryGivenId}" for step "${stepId}" is not a given value of problem "${problemId}"`,
      );
    }
    const number = displayNumber(battery.value, decimalsFor(battery.id));
    batteryLabel = battery.unit === null ? number : `${number} ${battery.unit}`;
  }

  const look = lightsOut(answerState);
  const bulbs: BulbModel[] = entry.bulbs.map((bulb, index) => {
    let label: BulbLabel;
    if (bulb.kind === "unknown") {
      label = { kind: "unknown" };
    } else {
      const given = problem.givens.find((g) => g.id === bulb.givenId);
      if (given === undefined) {
        throw new Error(
          `buildPractiseCircuitModel: given "${bulb.givenId}" is not a given value of problem "${problemId}"`,
        );
      }
      const number = displayNumber(given.value, decimalsFor(given.id));
      label = { kind: "text", text: given.unit === null ? number : `${number} ${given.unit}` };
    }
    const model: BulbModel = { id: `${problemId}-b${index + 1}`, state: look, brightness: "normal", label };
    if (bulb.nameKey !== undefined) model.nameKey = bulb.nameKey;
    return model;
  });

  return {
    arrangement: entry.arrangement,
    bulbs,
    ammeterText: null,
    batteryLabel,
    replayToken: String(budgetRemaining),
  };
}
