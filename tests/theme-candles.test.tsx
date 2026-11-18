// @vitest-environment jsdom
import { afterEach, describe, expect, test } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { PractisePanel } from "skeleton/react";
import type { LessonEngine, LessonConfig } from "skeleton";
import { decimalsFor, makeUiEngine, toPractise } from "./fixtures/ui";

afterEach(cleanup);

// Submits one wrong value on the current Step. The answer is 1000 away, so it is
// outside the tolerance and costs one wrong try.
function submitWrong(engine: LessonEngine, lesson: LessonConfig): void {
  const state = engine.getState();
  const problem = lesson.problems.find((p) => p.id === state.problemId);
  const step = problem?.steps.find((s) => s.id === state.stepId);
  if (step === undefined) throw new Error("no current step");
  const { value, unit } = step.answer;
  act(() => {
    engine.submit(String(value + 1000), unit);
  });
}

function setup(budget: number, wrong: number) {
  const made = makeUiEngine({ budget });
  toPractise(made.engine);
  const view = render(
    <PractisePanel
      engine={made.engine}
      catalogues={made.catalogues}
      lesson={made.lesson}
      decimalsFor={decimalsFor}
    />,
  );
  for (let i = 0; i < wrong; i++) submitWrong(made.engine, made.lesson);
  const root = view.container;
  const row = root.querySelector(".hh-candles");
  if (row === null) throw new Error("candle row missing");
  return { ...made, root, row };
}

const cases: Array<{ budget: number; wrong: number; note: string }> = [
  // Budget 3, 0 wrong: 3 candles, 0 out, 3 lit.
  { budget: 3, wrong: 0, note: "3 candles, 0 out, 3 lit" },
  // Budget 3, 1 wrong: 3 candles, 1 out, 2 lit.
  { budget: 3, wrong: 1, note: "3 candles, 1 out, 2 lit" },
  // Budget 3, 2 wrong: 3 candles, 2 out, 1 lit.
  { budget: 3, wrong: 2, note: "3 candles, 2 out, 1 lit" },
  // Budget 5, 0 wrong: 5 candles, 0 out, 5 lit.
  { budget: 5, wrong: 0, note: "5 candles, 0 out, 5 lit" },
  // Budget 5, 1 wrong: 5 candles, 1 out, 4 lit.
  { budget: 5, wrong: 1, note: "5 candles, 1 out, 4 lit" },
  // Budget 5, 2 wrong: 5 candles, 2 out, 3 lit.
  { budget: 5, wrong: 2, note: "5 candles, 2 out, 3 lit" },
];

describe("candle row", () => {
  for (const { budget, wrong, note } of cases) {
    describe(`budget ${budget}, ${wrong} wrong (${note})`, () => {
      test("counts match the budget and the wrong tries used", () => {
        const { root } = setup(budget, wrong);
        expect(root.querySelectorAll(".hh-candle")).toHaveLength(budget);
        expect(root.querySelectorAll(".hh-candle--out")).toHaveLength(wrong);
        expect(root.querySelectorAll(".hh-candle--lit")).toHaveLength(budget - wrong);
      });

      test("every out candle comes after every lit candle", () => {
        const { row } = setup(budget, wrong);
        const states = Array.from(row.children).map((c) =>
          c.classList.contains("hh-candle--out") ? "out" : "lit",
        );
        expect(states).toEqual([
          ...Array<string>(budget - wrong).fill("lit"),
          ...Array<string>(wrong).fill("out"),
        ]);
      });

      test("row is hidden, follows .hh-budget, and leaves its text alone", () => {
        const { root, row, engine, catalogues } = setup(budget, wrong);
        expect(row.getAttribute("aria-hidden")).toBe("true");
        const budgetNode = root.querySelector(".hh-budget");
        expect(budgetNode).not.toBeNull();
        expect(budgetNode?.nextElementSibling).toBe(row);
        expect(budgetNode?.nextSibling).toBe(row);
        expect(budgetNode?.childNodes).toHaveLength(1);
        const label = (catalogues.en["ui.budget.label"] as string | { text: string });
        const of = (catalogues.en["ui.budget.of"] as string | { text: string });
        const t = (e: string | { text: string }) => (typeof e === "string" ? e : e.text);
        const remaining = engine.getState().budgetRemaining;
        // Remaining = budget - wrong, shown as "<label> remaining <of> budget".
        expect(remaining).toBe(budget - wrong);
        expect(budgetNode?.textContent).toBe(`${t(label)} ${budget - wrong} ${t(of)} ${budget}`);
      });
    });
  }

  test("a new problem shows all candles lit", () => {
    // Budget 3 with 2 wrong: 2 out. A fresh engine on a new problem: 3 candles, 0 out, 3 lit.
    const spent = setup(3, 2);
    expect(spent.root.querySelectorAll(".hh-candle--out")).toHaveLength(2);
    cleanup();
    const fresh = setup(3, 0);
    expect(fresh.root.querySelectorAll(".hh-candle--out")).toHaveLength(0);
    expect(fresh.root.querySelectorAll(".hh-candle--lit")).toHaveLength(3);
  });
});
