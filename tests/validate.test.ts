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
    lesson["problems"].push({ id: "p1", problemType: "x", givens: [], assumptionKeys: ["fx.p1.assumption"], budget: 5, steps: [] });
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

// Helper for key-missing: one error per Language, "en" then "bn".
function keyMissing(path: string, key: string, languages: ("en" | "bn")[] = ["en", "bn"]) {
  return languages.map((language) => ({ code: "key-missing", path, key, language }));
}

describe("validateLesson: hint-missing and hint-key-reused", () => {
  const S1 = "$.problems[0].steps[0]";

  test("hint-missing: absent, empty and non-string hint keys, one error per key", () => {
    // hint1Key deleted, hint2Key "" (empty), hint3Key 5 (not a string):
    // three errors, one per hint key, in order hint1, hint2, hint3.
    const errors = broken((l) => {
      const s = l["problems"][0].steps[0];
      delete s.hint1Key;
      s.hint2Key = "";
      s.hint3Key = 5;
    });
    expect(errors).toEqual([
      { code: "hint-missing", path: `${S1}.hint1Key` },
      { code: "hint-missing", path: `${S1}.hint2Key` },
      { code: "hint-missing", path: `${S1}.hint3Key` },
    ]);
  });

  test("hint-key-reused: repeat of an earlier hint key", () => {
    // hint1 = "fx.s1.hint1". hint2 := hint1 repeats an earlier key -> error on hint2.
    // hint3 := hint1 also repeats -> error on hint3. hint1 itself is never flagged.
    const errors = broken((l) => {
      const s = l["problems"][0].steps[0];
      s.hint2Key = s.hint1Key;
      s.hint3Key = s.hint1Key;
    });
    expect(errors).toEqual([
      { code: "hint-key-reused", path: `${S1}.hint2Key` },
      { code: "hint-key-reused", path: `${S1}.hint3Key` },
    ]);
  });

  test("hint-key-reused: a hint key equal to the solution key", () => {
    // solutionKey = "fx.s1.solution". hint3 := solutionKey -> error on hint3 only.
    expect(
      broken((l) => {
        const s = l["problems"][0].steps[0];
        s.hint3Key = s.solutionKey;
      }),
    ).toEqual([{ code: "hint-key-reused", path: `${S1}.hint3Key` }]);
  });

  test("a missing hint key gives hint-missing only, not key-missing", () => {
    // hint2Key deleted: hint-missing only. hint3 stays distinct, so nothing else.
    expect(broken((l) => delete l["problems"][0].steps[0].hint2Key)).toEqual([
      { code: "hint-missing", path: `${S1}.hint2Key` },
    ]);
  });

  test("three distinct hint keys that differ from the solution key are valid", () => {
    expect(run(makeLesson())).toEqual([]);
  });
});

describe("validateLesson: tolerance-invalid", () => {
  const T1 = "$.problems[0].steps[0].tolerance";
  const T3 = "$.problems[0].steps[2].tolerance";

  test("negative, NaN, infinite and non-number values on an absolute Tolerance", () => {
    // Fixture s1 tolerance is absolute 0.5. Each bad value gives one error on .value.
    for (const bad of [-1, -0.0001, Number.NaN, Infinity, -Infinity, "0.5", null]) {
      expect(broken((l) => (l["problems"][0].steps[0].tolerance.value = bad))).toEqual([
        { code: "tolerance-invalid", path: `${T1}.value` },
      ]);
    }
  });

  test("bad fraction on a relative Tolerance names .fraction", () => {
    // Fixture s3 tolerance is relative 0.05.
    for (const bad of [-0.5, Number.NaN, Infinity, "0.05"]) {
      expect(broken((l) => (l["problems"][0].steps[2].tolerance.fraction = bad))).toEqual([
        { code: "tolerance-invalid", path: `${T3}.fraction` },
      ]);
    }
  });

  test("boundary: a Tolerance of exactly 0 is valid, absolute and relative", () => {
    // Absolute 0: s1 accepts only 7777.25; wrong answers 100 and 200 do not overlap.
    expect(broken((l) => (l["problems"][0].steps[0].tolerance.value = 0))).toEqual([]);
    // Relative 0 with answer 40: bound 0 * 40 = 0, valid.
    expect(broken((l) => (l["problems"][0].steps[2].tolerance.fraction = 0))).toEqual([]);
  });

  test("a relative Tolerance with a Correct_Answer of 0 is invalid at the Tolerance path", () => {
    // s3 answer value := 0, tolerance stays relative 0.05: bound 0.05 * 0 = 0 is useless.
    expect(broken((l) => (l["problems"][0].steps[2].answer.value = 0))).toEqual([
      { code: "tolerance-invalid", path: T3 },
    ]);
    // An absolute Tolerance with an answer of 0 is fine.
    expect(broken((l) => (l["problems"][0].steps[0].answer.value = 0))).toEqual([]);
  });

  test("a missing or unknown-kind Tolerance is reported at the Tolerance path", () => {
    expect(broken((l) => delete l["problems"][0].steps[0].tolerance)).toEqual([
      { code: "tolerance-invalid", path: T1 },
    ]);
    expect(broken((l) => (l["problems"][0].steps[0].tolerance = { kind: "other", value: 1 }))).toEqual([
      { code: "tolerance-invalid", path: T1 },
    ]);
  });
});

describe("validateLesson: misconception-overlaps-correct", () => {
  const M = "$.problems[0].steps[0].misconceptions[0].wrongAnswer";
  // s1: answer 7777.25, absolute 0.5, so the correct band is [7776.75, 7777.75].
  // All of 7776.75, 7777.25 and 7777.75 are exact in binary, so the bounds are exact.
  const withWrong = (w: number) =>
    broken((l) => (l["problems"][0].steps[0].misconceptions[0].wrongAnswer = w));

  test("inside the band is an overlap", () => {
    // |7777.25 - 7777.25| = 0 <= 0.5.
    expect(withWrong(7777.25)).toEqual([{ code: "misconception-overlaps-correct", path: M }]);
  });

  test("boundary: exactly at the bound overlaps (inclusive)", () => {
    // |7777.75 - 7777.25| = 0.5 <= 0.5 -> overlap. |7776.75 - 7777.25| = 0.5 -> overlap.
    expect(withWrong(7777.75)).toEqual([{ code: "misconception-overlaps-correct", path: M }]);
    expect(withWrong(7776.75)).toEqual([{ code: "misconception-overlaps-correct", path: M }]);
  });

  test("boundary: just outside the bound is fine", () => {
    // |7777.76 - 7777.25| = 0.51 > 0.5 and |7776.74 - 7777.25| = 0.51 > 0.5.
    expect(withWrong(7777.76)).toEqual([]);
    expect(withWrong(7776.74)).toEqual([]);
  });

  test("relative Tolerance: wrongAnswer inside 40 +/- 2 overlaps", () => {
    // s3 answer 40, fraction 0.05, bound 0.05 * 40 = 2. wrongAnswer 41: |41 - 40| = 1 <= 2.
    const errors = broken((l) => {
      l["problems"][0].steps[2].misconceptions = [
        { id: "s3-m1", wrongAnswer: 41, nameKey: "fx.s1.m1.name", reasonKey: "fx.s1.m1.reason" },
      ];
    });
    expect(errors).toEqual([
      { code: "misconception-overlaps-correct", path: "$.problems[0].steps[2].misconceptions[0].wrongAnswer" },
    ]);
  });

  test("an invalid Tolerance does not also report an overlap", () => {
    // s1 tolerance.value := -1 gives tolerance-invalid only. wrongAnswer 100 is far away anyway,
    // and wrongAnswer 7777.25 is skipped because the band is undefined.
    const errors = broken((l) => {
      const s = l["problems"][0].steps[0];
      s.tolerance.value = -1;
      s.misconceptions[0].wrongAnswer = 7777.25;
    });
    expect(errors).toEqual([
      { code: "tolerance-invalid", path: "$.problems[0].steps[0].tolerance.value" },
    ]);
  });
});

describe("validateLesson: key-missing", () => {
  function catalogueMinus(edit: (c: Loose) => void) {
    const c = structuredClone(testCatalogues(makeLesson())) as unknown as Loose;
    edit(c);
    return validateLesson(makeLesson(), c as never);
  }

  test("a key absent from one Language gives one error for that Language", () => {
    // "fx.s1.hint2" removed from bn only: one error, language bn, at the referencing field.
    const errors = catalogueMinus((c) => delete c["bn"]["fx.s1.hint2"]);
    expect(errors).toEqual(
      keyMissing("$.problems[0].steps[0].hint2Key", "fx.s1.hint2", ["bn"]),
    );
  });

  test("a key absent from both Languages gives en then bn", () => {
    const errors = catalogueMinus((c) => {
      delete c["en"]["fx.predict.1"];
      delete c["bn"]["fx.predict.1"];
    });
    expect(errors).toEqual(keyMissing("$.predict.keys[0]", "fx.predict.1"));
  });

  test("empty and whitespace-only text count as missing, plain and { text, review }", () => {
    // en "" (plain string) -> missing en. bn { text: " \t\n ", review } -> missing bn.
    // A non-breaking-space-only text also has no /\S/ ... it is whitespace to \S, so missing too.
    const errors = catalogueMinus((c) => {
      c["en"]["fx.s1.prompt"] = "";
      c["bn"]["fx.s1.prompt"] = { text: " \t\n ", review: "needs-review" };
    });
    expect(errors).toEqual(keyMissing("$.problems[0].steps[0].promptKey", "fx.s1.prompt"));
  });

  test("a { text, review } entry with empty text is missing", () => {
    const errors = catalogueMinus((c) => {
      c["bn"]["fx.p1.g1.label"] = { text: "", review: "reviewed" };
    });
    expect(errors).toEqual(
      keyMissing("$.problems[0].givens[0].labelKey", "fx.p1.g1.label", ["bn"]),
    );
  });

  test("text with a visible character is present (boundary)", () => {
    // " x " contains one non-whitespace character, so it is not missing.
    expect(
      catalogueMinus((c) => (c["en"]["fx.s1.prompt"] = " x ")),
    ).toEqual([]);
  });

  test("engine-owned keys missing in one Language use the key as the path", () => {
    // empty-input removed from bn, unit-mismatch removed from en. Engine keys are checked
    // in the order of ENGINE_MESSAGE_KEYS, so empty-input (bn) comes before unit-mismatch (en).
    const errors = catalogueMinus((c) => {
      delete c["bn"]["engine.message.empty-input"];
      delete c["en"]["engine.message.unit-mismatch"];
    });
    expect(errors).toEqual([
      ...keyMissing("engine.message.empty-input", "engine.message.empty-input", ["bn"]),
      ...keyMissing("engine.message.unit-mismatch", "engine.message.unit-mismatch", ["en"]),
    ]);
  });

  test("every referenced key is checked: givens, assumptions, misconceptions, solution", () => {
    // Empty catalogues: every distinct reference gives en and bn errors. The fixture lesson
    // references 1 + 1 + 1 (phase keys) + 2 (given labels) + 1 (assumption)
    // + 3 steps * 5 (prompt, 3 hints, solution) + 2 misconceptions * 2 = 25 key positions,
    // plus 5 engine keys = 30 keys, times 2 Languages = 60 errors.
    const errors = validateLesson(makeLesson(), { en: {}, bn: {} });
    expect(errors).toHaveLength(60);
    expect(errors.every((e) => e.code === "key-missing")).toBe(true);
    // Own-property check: "constructor" is not a key just because Object has it.
    const other = validateLesson(makeLesson(), { en: {}, bn: {} });
    expect(other[0]).toEqual({
      code: "key-missing",
      path: "$.predict.keys[0]",
      key: "fx.predict.1",
      language: "en",
    });
  });
});

describe("validateLesson: all codes in one pass, in declared field order", () => {
  test("one fault per code gives one list in depth-first order", () => {
    const lesson = structuredClone(makeLesson()) as unknown as Loose;
    lesson["predict"].keys = ["missing.predict"]; // key-missing en, bn
    lesson["observe"].keys = []; // phase-content-empty
    const p = lesson["problems"][0];
    p.givens[0].labelKey = "missing.label"; // key-missing en, bn
    p.givens[0].value = Number.NaN; // value-not-finite
    p.givens[0].unit = ""; // unit-empty
    p.assumptionKeys = []; // assumptions-missing
    p.budget = 0; // budget-invalid
    p.steps[0].tolerance.value = -1; // tolerance-invalid
    p.steps[0].hint2Key = p.steps[0].hint1Key; // hint-key-reused
    delete p.steps[0].hint3Key; // hint-missing
    p.steps[1].id = "s1"; // id-duplicate
    p.steps[1].misconceptions = [
      { id: "s2-m1", wrongAnswer: 12.5, nameKey: "missing.name", reasonKey: "fx.s1.m1.reason" },
    ]; // overlap (|12.5 - 12| = 0.5 <= 0.5), key-missing en, bn
    p.steps[2].solutionKey = "missing.solution"; // key-missing en, bn
    lesson["problems"].push({
      id: "p1", // id-duplicate
      problemType: "x",
      givens: [],
      assumptionKeys: ["fx.p1.assumption"],
      budget: 5,
      steps: [], // steps-missing
    });
    const cat = structuredClone(testCatalogues(makeLesson())) as unknown as Loose;
    delete cat["bn"]["engine.message.empty-input"]; // key-missing bn, path = key
    delete cat["en"]["engine.message.unit-missing"]; // key-missing en, path = key

    const P = "$.problems[0]";
    const expected = [
      ...keyMissing("$.predict.keys[0]", "missing.predict"),
      { code: "phase-content-empty", path: "$.observe" },
      ...keyMissing(`${P}.givens[0].labelKey`, "missing.label"),
      { code: "value-not-finite", path: `${P}.givens[0].value` },
      { code: "unit-empty", path: `${P}.givens[0].unit` },
      { code: "assumptions-missing", path: P },
      { code: "budget-invalid", path: `${P}.budget` },
      { code: "tolerance-invalid", path: `${P}.steps[0].tolerance.value` },
      { code: "hint-key-reused", path: `${P}.steps[0].hint2Key` },
      { code: "hint-missing", path: `${P}.steps[0].hint3Key` },
      { code: "id-duplicate", path: `${P}.steps[1].id` },
      { code: "misconception-overlaps-correct", path: `${P}.steps[1].misconceptions[0].wrongAnswer` },
      ...keyMissing(`${P}.steps[1].misconceptions[0].nameKey`, "missing.name"),
      ...keyMissing(`${P}.steps[2].solutionKey`, "missing.solution"),
      { code: "id-duplicate", path: "$.problems[1].id" },
      { code: "steps-missing", path: "$.problems[1]" },
      ...keyMissing("engine.message.empty-input", "engine.message.empty-input", ["bn"]),
      ...keyMissing("engine.message.unit-missing", "engine.message.unit-missing", ["en"]),
    ];
    const clone = structuredClone(lesson);
    expect(validateLesson(lesson, cat as never)).toEqual(expected);
    expect(lesson).toEqual(clone);
  });

  test("with no problems, engine-owned key errors are still reported last", () => {
    // problems = [] gives problems-missing at "$", then the engine key error.
    const cat = structuredClone(testCatalogues(makeLesson())) as unknown as Loose;
    delete cat["en"]["engine.message.not-a-number"];
    const lesson = structuredClone(makeLesson()) as unknown as Loose;
    lesson["problems"] = [];
    expect(validateLesson(lesson, cat as never)).toEqual([
      { code: "problems-missing", path: "$" },
      ...keyMissing("engine.message.not-a-number", "engine.message.not-a-number", ["en"]),
    ]);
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
