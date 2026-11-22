import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { DEMO_BUDGET, ENGINE_MESSAGE_KEYS, validateLesson } from "skeleton";
import { SCOPE_NOTE_KEY } from "../../apps/trade-checker/src/keys";
import { buildMinimalLesson, MINIMAL_KEYS } from "../../apps/trade-checker/src/learn/minimal";
import { fakeCatalogues } from "./helpers/fake-catalogues";

const SOURCE = readFileSync(
  fileURLToPath(new URL("../../apps/trade-checker/src/learn/minimal.ts", import.meta.url)),
  "utf8",
);

describe("Minimal_Lesson", () => {
  it("passes validateLesson with the fake catalogues", () => {
    const lesson = buildMinimalLesson();
    expect(validateLesson(lesson, fakeCatalogues(Object.values(MINIMAL_KEYS)))).toEqual([]);
  });

  it("reports at least one error when trade.minimal.hint3 is missing from the catalogues", () => {
    const keys = Object.values(MINIMAL_KEYS).filter((key) => key !== "trade.minimal.hint3");
    expect(validateLesson(buildMinimalLesson(), fakeCatalogues(keys)).length).toBeGreaterThan(0);
  });

  it("has one problem and one step with answer 1, no unit, tolerance 0, no misconceptions", () => {
    const lesson = buildMinimalLesson();
    expect(lesson.problems.length).toBe(1);
    const problem = lesson.problems[0]!;
    expect(problem.id).toBe("minimal");
    expect(problem.assumptionKeys).toEqual([SCOPE_NOTE_KEY]);
    expect(problem.steps.length).toBe(1);
    const step = problem.steps[0]!;
    expect(step.id).toBe("minimal-step");
    expect(step.answer).toEqual({ value: 1, unit: null });
    expect(step.tolerance).toEqual({ kind: "absolute", value: 0 });
    expect(step.misconceptions).toEqual([]);
  });

  it("uses DEMO_BUDGET and holds no literal budget in the source", () => {
    expect(buildMinimalLesson().problems[0]!.budget).toBe(DEMO_BUDGET);
    expect(/budget\s*:\s*\d/.test(SOURCE)).toBe(false);
  });

  it("holds the eight minimal keys under trade.minimal.", () => {
    expect(Object.values(MINIMAL_KEYS).length).toBe(8);
    for (const key of Object.values(MINIMAL_KEYS)) expect(key.startsWith("trade.minimal.")).toBe(true);
  });
});

describe("fakeCatalogues", () => {
  it("holds every key, the engine messages and the scope note in both languages", () => {
    const cat = fakeCatalogues(["trade.x"], { "trade.x": ["a", "b"] });
    for (const lang of ["en", "bn"] as const) {
      for (const key of ["trade.x", SCOPE_NOTE_KEY, ...ENGINE_MESSAGE_KEYS]) {
        expect(Object.prototype.hasOwnProperty.call(cat[lang], key)).toBe(true);
      }
      expect(cat[lang]["trade.x"]).toContain("{a}");
      expect(cat[lang]["trade.x"]).toContain("{b}");
    }
  });
});
