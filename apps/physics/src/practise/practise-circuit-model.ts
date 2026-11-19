import { displayNumber } from "skeleton";
import type { LessonConfig, State } from "skeleton";
import type { DecimalsFor } from "skeleton/react";
import { lightsOut } from "../circuit/lights-out";
import type { Arrangement, BulbLabel, BulbModel, CircuitModel } from "../circuit/types";

export interface CircuitTableEntry {
  arrangement: Arrangement;
  bulbs: ({ kind: "given"; givenId: string } | { kind: "unknown" })[];
}

export type CircuitTable = Readonly<Record<string, CircuitTableEntry>>;

/**
 * Circuit model of the Problem at the current State. Returns `null` outside the
 * `practise` Phase. Reads only `phase`, `problemId`, `answerState` and `budgetRemaining`.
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
    return { id: `${problemId}-b${index + 1}`, state: look, brightness: "normal", label };
  });

  return {
    arrangement: entry.arrangement,
    bulbs,
    ammeterText: null,
    batteryLabel: null,
    replayToken: String(budgetRemaining),
  };
}
