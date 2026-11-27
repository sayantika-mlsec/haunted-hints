// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { PHYSICS_CONTENT } from "../../apps/physics/problems/content";
import { createEngineOrThrow } from "../../apps/physics/src/catalogues";
import { ProblemCounter } from "../../apps/physics/src/stage/problem-counter";

afterEach(cleanup);

const CONTENT = PHYSICS_CONTENT;
const LESSON = CONTENT.lessons.l1;

describe("ProblemCounter", () => {
  it("shows nothing while problemId is null", () => {
    const engine = createEngineOrThrow(LESSON, CONTENT.catalogues, "en");
    expect(engine.getState().problemId).toBeNull();
    const view = render(<ProblemCounter engine={engine} catalogues={CONTENT.catalogues} lesson={LESSON} />);
    expect(view.container.textContent).toBe("");
  });

  // Hand-worked: the lesson lists three problems [p0, first, p2]. The engine is on the
  // first real problem, which sits at index 1, so X = 1 + 1 = 2 and Y = 3.
  it("shows 'Problem 2 of 3' for the second of three problems", () => {
    const engine = createEngineOrThrow(LESSON, CONTENT.catalogues, "en");
    act(() => {
      for (let i = 0; i < 3; i += 1) engine.nextPhase();
    });
    const first = LESSON.problems[0];
    const three = { ...LESSON, problems: [{ ...first, id: "p0" }, first, { ...first, id: "p2" }] };
    const view = render(<ProblemCounter engine={engine} catalogues={CONTENT.catalogues} lesson={three} />);
    expect(view.container.textContent).toBe("Problem 2 of 3");
  });
});
