import { describe, expect, test } from "vitest";
import { validateLesson } from "skeleton";
import type {
  GivenValue,
  LessonConfig,
  MisconceptionCheck,
  ProblemConfig,
  StepConfig,
} from "skeleton";
import { makeLesson, makeSteps, testCatalogues } from "./fixtures/arithmetic";

// Fixture shape: lesson "arithmetic-lesson" with one problem p1 (budget 5,
// givens g1 and g2, one assumption key, steps s1, s2, s3). Paths start at "$".

type Loose = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

function run(config: unknown) {
  return validateLesson(config, testCatalogues(makeLesson()));
}

// Builds a valid fixture lesson, lets the caller break it, returns the result.
function broken(edit: (lesson: Loose) => void) {
  const lesson = structuredClone(makeLesson()) as unknown as Loose;
  edit(lesson);
  return run(lesson);
}

function twoProblems(): LessonConfig {
  const base = makeLesson();
  const first = base.problems[0] as ProblemConfig;
  const second: ProblemConfig = structuredClone(first);
  second.id = "p2";
  return { ...base, problems: [first, second] };
}

describe("validateLesson: valid config", () => {
  test("the fixture lesson has no errors", () => {
    // Nothing is broken, so the list is empty.
    expect(run(makeLesson())).toEqual([]);
  });

  test("the same step id under different problems is allowed", () => {
    // p1 and p2 both contain steps s1, s2, s3 and givens g1, g2.
    expect(run(twoProblems())).toEqual([]);
  });

  test("null unit is valid on a Correct_Answer and on a Given_Value", () => {
    // Fixture step s2 has answer unit null, given g2 has unit null.
    const lesson = makeLesson();
    expect(lesson.problems[0]?.steps[1]?.answer.unit).toBeNull();
    expect(lesson.problems[0]?.givens[1]?.unit).toBeNull();
    expect(run(lesson)).toEqual([]);
  });
});

describe("validateLesson: one broken config per code", () => {
  test("problems-missing: empty list, absent list", () => {
    // problems = [] -> one error at the lesson root "$".
    expect(broken((l) => (l["problems"] = []))).toEqual([{ code: "problems-missing", path: "$" }]);
    expect(broken((l) => delete l["problems"])).toEqual([{ code: "problems-missing", path: "$" }]);
  });

  test("phase-content-empty: empty keys, absent keys, absent content", () => {
    // predict.keys = [] -> "$.predict"; observe has no keys -> "$.observe";
    // explain is missing -> "$.explain". Field order: predict, observe, explain.
    const errors = broken((l) => {
      l["predict"].keys = [];
      delete l["observe"].keys;
      delete l["explain"];
    });
    expect(errors).toEqual([
      { code: "phase-content-empty", path: "$.predict" },
      { code: "phase-content-empty", path: "$.observe" },
      { code: "phase-content-empty", path: "$.explain" },
    ]);
  });

  test("steps-missing: empty and absent step list", () => {
    expect(broken((l) => (l["problems"][0].steps = []))).toEqual([
      { code: "steps-missing", path: "$.problems[0]" },
    ]);
    expect(broken((l) => delete l["problems"][0].steps)).toEqual([
      { code: "steps-missing", path: "$.problems[0]" },
    ]);
  });

  test("assumptions-missing: empty and absent list", () => {
    expect(broken((l) => (l["problems"][0].assumptionKeys = []))).toEqual([
      { code: "assumptions-missing", path: "$.problems[0]" },
    ]);
    expect(broken((l) => delete l["problems"][0].assumptionKeys)).toEqual([
      { code: "assumptions-missing", path: "$.problems[0]" },
    ]);
  });

  test("budget-invalid: 0, negative, fractional, NaN, string; absent uses the problem path", () => {
    // Valid budget is an integer >= 1. 1 is the boundary and is valid.
    for (const bad of [0, -1, 2.5, Number.NaN, Infinity, "5"]) {
      expect(broken((l) => (l["problems"][0].budget = bad))).toEqual([
        { code: "budget-invalid", path: "$.problems[0].budget" },
      ]);
    }
    expect(broken((l) => (l["problems"][0].budget = 1))).toEqual([]);
    expect(broken((l) => delete l["problems"][0].budget)).toEqual([
      { code: "budget-invalid", path: "$.problems[0]" },
    ]);
  });

  test("id-duplicate: second and later occurrence only", () => {
    // Problems p1, p1, p1 -> errors on index 1 and 2, not index 0.
    const problems = broken((l) => {
      const p = l["problems"][0];
      l["problems"] = [p, structuredClone(p), structuredClone(p)];
    });
    expect(problems.filter((e) => e.code === "id-duplicate")).toEqual([
      { code: "id-duplicate", path: "$.problems[1].id" },
      { code: "id-duplicate", path: "$.problems[2].id" },
    ]);
    // Steps s1, s2, s1 -> error only at index 2.
    expect(
      broken((l) => (l["problems"][0].steps[2].id = "s1")),
    ).toEqual([{ code: "id-duplicate", path: "$.problems[0].steps[2].id" }]);
    // Misconceptions s1-m1, s1-m1 -> error at index 1.
    expect(
      broken((l) => (l["problems"][0].steps[0].misconceptions[1].id = "s1-m1")),
    ).toEqual([{ code: "id-duplicate", path: "$.problems[0].steps[0].misconceptions[1].id" }]);
  });

  test("value-not-finite: answer, given, wrongAnswer; NaN, Infinity, string", () => {
    expect(broken((l) => (l["problems"][0].steps[0].answer.value = Number.NaN))).toEqual([
      { code: "value-not-finite", path: "$.problems[0].steps[0].answer.value" },
    ]);
    expect(broken((l) => (l["problems"][0].givens[1].value = Infinity))).toEqual([
      { code: "value-not-finite", path: "$.problems[0].givens[1].value" },
    ]);
    expect(
      broken((l) => (l["problems"][0].steps[0].misconceptions[1].wrongAnswer = "200")),
    ).toEqual([
      { code: "value-not-finite", path: "$.problems[0].steps[0].misconceptions[1].wrongAnswer" },
    ]);
    // A negative infinity is not finite either.
    expect(broken((l) => (l["problems"][0].givens[0].value = -Infinity))).toEqual([
      { code: "value-not-finite", path: "$.problems[0].givens[0].value" },
    ]);
  });
});

describe("validateLesson: unit-empty", () => {
  // "", "  ", tab, CR, LF all trim to empty. "kg" and " kg " do not.
  const empties = ["", "   ", "\t", "\r\n", " \t\r\n "];

  test("Correct_Answer unit: empty and whitespace-only", () => {
    for (const unit of empties) {
      expect(broken((l) => (l["problems"][0].steps[0].answer.unit = unit))).toEqual([
        { code: "unit-empty", path: "$.problems[0].steps[0].answer.unit" },
      ]);
    }
  });

  test("Given_Value unit: empty and whitespace-only", () => {
    for (const unit of empties) {
      expect(broken((l) => (l["problems"][0].givens[0].unit = unit))).toEqual([
        { code: "unit-empty", path: "$.problems[0].givens[0].unit" },
      ]);
    }
  });

  test("null and symbol units are accepted", () => {
    expect(broken((l) => (l["problems"][0].steps[0].answer.unit = null))).toEqual([]);
    expect(broken((l) => (l["problems"][0].givens[0].unit = null))).toEqual([]);
    expect(broken((l) => (l["problems"][0].givens[0].unit = " kg "))).toEqual([]);
  });
});

describe("validateLesson: one pass, order, stability, no mutation", () => {
  function manyFaults(): Loose {
    const lesson = structuredClone(makeLesson()) as unknown as Loose;
    lesson["predict"].keys = [];
    const p = lesson["problems"][0];
    p.givens[0].unit = " ";
    p.assumptionKeys = [];
    p.budget = 0;
    p.steps[1].id = "s1";
    p.steps[2].answer.value = Number.NaN;
    lesson["problems"].push({ id: "p1", problemType: "x", givens: [], assumptionKeys: ["k"], budget: 5, steps: [] });
    return lesson;
  }

  test("all faults come back in one pass, in field order", () => {
    // predict (1), p1 given unit (2), assumptions (3), budget (4),
    // step s2 duplicate id (5), step s3 value (6), second problem id (7), its steps (8).
    expect(run(manyFaults())).toEqual([
      { code: "phase-content-empty", path: "$.predict" },
      { code: "unit-empty", path: "$.problems[0].givens[0].unit" },
      { code: "assumptions-missing", path: "$.problems[0]" },
      { code: "budget-invalid", path: "$.problems[0].budget" },
      { code: "id-duplicate", path: "$.problems[0].steps[1].id" },
      { code: "value-not-finite", path: "$.problems[0].steps[2].answer.value" },
      { code: "id-duplicate", path: "$.problems[1].id" },
      { code: "steps-missing", path: "$.problems[1]" },
    ]);
  });

  test("codes and paths are the same on every run", () => {
    const config = manyFaults();
    const first = run(config);
    for (let i = 0; i < 5; i += 1) expect(run(config)).toEqual(first);
  });

  test("the config is deep-equal to its clone afterwards", () => {
    const config = manyFaults();
    const clone = structuredClone(config);
    run(config);
    expect(config).toEqual(clone);
    const valid = makeLesson();
    const validClone = structuredClone(valid);
    run(valid);
    expect(valid).toEqual(validClone);
  });

  test("malformed input never throws", () => {
    // Each input is not a lesson. The validator reports errors and returns.
    for (const bad of [undefined, null, 0, "x", [], {}, { problems: [null, 5, "p"] }, { problems: [{ steps: [null], givens: [7] }] }]) {
      expect(() => run(bad)).not.toThrow();
      expect(run(bad).length).toBeGreaterThan(0);
    }
  });

  test("a non-object config reports problems-missing at the root", () => {
    // $ has no problems, and three phases have no content: 3 + 1 errors.
    const errors = run(null);
    expect(errors.map((e) => e.code)).toEqual([
      "phase-content-empty",
      "phase-content-empty",
      "phase-content-empty",
      "problems-missing",
    ]);
    expect(errors[3]?.path).toBe("$");
  });
});

describe("config types (compile-time)", () => {
  // These run no checks at run time. `npm run typecheck` fails if an
  // expect-error directive below stops producing a type error.
  test("the compiler rejects a missing or mistyped config property", () => {
    const given: GivenValue = { id: "g", labelKey: "k", value: 1, unit: null };
    const check: MisconceptionCheck = { id: "m", wrongAnswer: 1, nameKey: "n", reasonKey: "r" };
    const step: StepConfig = makeSteps()[0] as StepConfig;
    // @ts-expect-error id is required on a Lesson_Config
    const noId: LessonConfig = { predict: { keys: [] }, observe: { keys: [] }, explain: { keys: [] }, problems: [] };
    // @ts-expect-error budget must be a number
    const badBudget: ProblemConfig = { id: "p", problemType: "t", givens: [], assumptionKeys: [], budget: "5", steps: [step] };
    // @ts-expect-error steps is required on a Problem_Config
    const noSteps: ProblemConfig = { id: "p", problemType: "t", givens: [], assumptionKeys: [], budget: 5 };
    // @ts-expect-error unit must be a string or null, not undefined or a number
    const badUnit: GivenValue = { ...given, unit: 5 };
    // @ts-expect-error reasonKey is required on a Misconception_Check
    const noReason: MisconceptionCheck = { id: "m", wrongAnswer: 1, nameKey: "n" };
    // @ts-expect-error a relative Tolerance needs `fraction`, not `value`
    const badTolerance: StepConfig = { ...step, tolerance: { kind: "relative", value: 0.1 } };
    // @ts-expect-error hint3Key is required on a Step_Config
    const { hint3Key: _omitted, ...stepWithoutHint3 } = step; const noHint: StepConfig = stepWithoutHint3;
    void [check, noId, badBudget, noSteps, badUnit, noReason, badTolerance, noHint];
    expect(true).toBe(true);
  });
});
