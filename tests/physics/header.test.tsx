// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { PhysicsHeader } from "../../apps/physics/src/header/physics-header";
import { problemCounter, stepStatus } from "../../apps/physics/src/header/header-model";
import { PHYSICS_CONTENT } from "../../apps/physics/problems/content";
import { createEngineOrThrow } from "../../apps/physics/src/catalogues";

afterEach(cleanup);

describe("problemCounter", () => {
  // Hand-worked: three problems [a, b, c]. With problemId "b", the index is 1,
  // so X = 1 + 1 = 2 and Y = 3 ("Problem 2 of 3"). With problemId null, no counter.
  const problems = [{ id: "a" }, { id: "b" }, { id: "c" }];

  it("is null when problemId is null", () => {
    expect(problemCounter(null, problems)).toBeNull();
  });

  it("is 2 of 3 for the second of three problems", () => {
    expect(problemCounter("b", problems)).toEqual({ current: 2, total: 3 });
  });
});

describe("stepStatus", () => {
  it("marks earlier steps done, the phase current, later steps upcoming", () => {
    expect(stepStatus("predict", "explain")).toBe("done");
    expect(stepStatus("explain", "explain")).toBe("current");
    expect(stepStatus("practise", "explain")).toBe("upcoming");
    expect(stepStatus("practise", "completed")).toBe("done");
  });
});

describe("PhysicsHeader", () => {
  it("shows the name, subtitle and strip, and no counter before practise", () => {
    const lesson = PHYSICS_CONTENT.lessons.l1;
    const engine = createEngineOrThrow(lesson, PHYSICS_CONTENT.catalogues, "en");
    render(<PhysicsHeader engine={engine} catalogues={PHYSICS_CONTENT.catalogues} lesson={lesson} slot="l1" />);
    expect(screen.getByText("Haunted Hints")).toBeTruthy();
    expect(screen.getByText(/Lesson 1/)).toBeTruthy();
    expect(document.querySelectorAll(".hh-physics-steps__item").length).toBe(4);
    expect(document.querySelector(".hh-physics-steps__item--current")?.getAttribute("aria-current")).toBe("step");
    expect(document.querySelector(".hh-physics-header__counter")).toBeNull();
  });
});
