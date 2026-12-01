// @vitest-environment jsdom
import { afterEach, describe, expect, test } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { PractisePanel } from "skeleton/react";
import type { LessonEngine, LessonConfig } from "skeleton";
import { decimalsFor, makeUiEngine, toPractise } from "./fixtures/ui";

afterEach(cleanup);

const text = (e: string | { text: string } | undefined): string =>
  typeof e === "string" ? e : (e?.text ?? "");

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

// Budget 5 on Step s1. Each wrong answer raises the hint level by one, so after
// wrong answer N the hint paragraph shows hint N and the Ghost has class hh-ghost--N.
const cases: Array<{ wrong: number; note: string }> = [
  // 1 wrong: hint level 1, class hh-ghost--1.
  { wrong: 1, note: "hint level 1, hh-ghost--1" },
  // 2 wrong: hint level 2, class hh-ghost--2.
  { wrong: 2, note: "hint level 2, hh-ghost--2" },
  // 3 wrong: hint level 3, class hh-ghost--3.
  { wrong: 3, note: "hint level 3, hh-ghost--3" },
];

describe("hint ghost", () => {
  for (const { wrong, note } of cases) {
    describe(`budget 5, ${wrong} wrong (${note})`, () => {
      function setup() {
        const made = makeUiEngine({ budget: 5 });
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
        const hint = view.container.querySelector("p.hh-feedback__hint");
        if (hint === null) throw new Error("hint paragraph missing");
        return { ...made, hint };
      }

      test("ghost has exactly the one level class for this hint", () => {
        const { hint } = setup();
        const ghost = hint.firstElementChild;
        expect(ghost).not.toBeNull();
        const levels = Array.from(ghost?.classList ?? []).filter((c) => c.startsWith("hh-ghost--"));
        expect(levels).toEqual([`hh-ghost--${wrong}`]);
        expect(ghost?.classList.contains("hh-ghost")).toBe(true);
      });

      test("ghost is hidden, empty, has no svg, and comes first", () => {
        const { hint } = setup();
        const ghost = hint.querySelector(".hh-ghost");
        expect(ghost).not.toBeNull();
        expect(ghost?.getAttribute("aria-hidden")).toBe("true");
        expect(ghost?.textContent).toBe("");
        expect(ghost?.querySelector("svg")).toBeNull();
        expect(hint.firstChild).toBe(ghost);
      });

      test("hint paragraph text is level text, label, then hint text", () => {
        const { hint, engine, catalogues } = setup();
        const state = engine.getState();
        expect(state.hintLevel).toBe(wrong);
        const hintKey = state.feedback?.hintKey;
        if (hintKey === null || hintKey === undefined) throw new Error("no hint key");
        const label = text(catalogues.en["ui.feedback.hint-label"]);
        const levelLabel = text(catalogues.en["ui.feedback.hint-level-label"]);
        // Hand-worked: "<level label> <N> <label> <hint text>" with N = the wrong count.
        expect(hint.textContent).toBe(
          `${levelLabel} ${wrong} ${label} ${text(catalogues.en[hintKey])}`,
        );
      });
    });
  }
});
