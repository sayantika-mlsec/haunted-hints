import { describe, expect, it } from "vitest";
import { createLessonEngine, practiseStateAt } from "skeleton";
import type { LessonEngine, State } from "skeleton";
import { makeLesson, testCatalogues } from "./fixtures/arithmetic";

const lesson = makeLesson({ budget: 3 });
const catalogues = testCatalogues(lesson);

function make(language = "en"): LessonEngine {
  const r = createLessonEngine(lesson, catalogues, language);
  if (!r.ok) throw new Error(`create failed: ${r.code}`);
  return r.engine;
}

function toPractise(e: LessonEngine): void {
  e.nextPhase();
  e.nextPhase();
  e.nextPhase();
}

describe("createLessonEngine", () => {
  it.each(["EN", "en-US", "", undefined, null, "fr"])(
    "returns language-unsupported for %j",
    (bad) => {
      // Input: a language value that is not exactly "en" or "bn".
      // Expected: { ok: false, code: "language-unsupported" }, checked before validation.
      const r = createLessonEngine(lesson, catalogues, bad as unknown as string);
      expect(r).toEqual({ ok: false, code: "language-unsupported" });
    },
  );

  it.each(["en", "bn"] as const)("succeeds for %s and reads language from the argument", (lang) => {
    // Input: "en" or "bn". Expected: ok, state.language equals the argument, phase predict.
    const e = make(lang);
    expect(e.getState().language).toBe(lang);
    expect(e.getState().phase).toBe("predict");
  });
});

describe("snapshots", () => {
  it("getState is frozen and the same object until the state changes", () => {
    // Steps: read twice (same object), nextPhase (new object), read twice again.
    const e = make();
    const a = e.getState();
    expect(e.getState()).toBe(a);
    expect(Object.isFrozen(a)).toBe(true);
    e.nextPhase();
    const b = e.getState();
    expect(b).not.toBe(a);
    expect(e.getState()).toBe(b);
    expect(Object.isFrozen(b)).toBe(true);
  });

  it("a held snapshot is deeply frozen and unchanged by later commands", () => {
    // Steps: go to practise, hold snapshot, submit a wrong answer, compare to a clone.
    const e = make();
    toPractise(e);
    const held = e.getState();
    const clone = structuredClone(held);
    e.submit("1", "kg");
    expect(held).toEqual(clone);
    expect(e.getState()).not.toBe(held);
    expect(Object.isFrozen(held.stepStatus)).toBe(true);
  });

  it("caller edits throw or have no effect", () => {
    // Steps: try to change language and push to stepStatus on the frozen snapshot.
    const e = make();
    toPractise(e);
    const s = e.getState() as { language: string; stepStatus: string[] };
    try {
      s.language = "bn";
    } catch {
      /* strict mode throws */
    }
    try {
      s.stepStatus.push("solved");
    } catch {
      /* throws */
    }
    expect(e.getState().language).toBe("en");
    expect(e.getState().stepStatus).toEqual(["unresolved", "unresolved", "unresolved"]);
  });
});

describe("getPhaseContent", () => {
  it("deep-equals the supplied data, and is null in practise and completed", () => {
    // Steps: predict/observe/explain give the lesson content; practise gives null.
    const data = { circuit: [1, 2, { x: "y" }] };
    const withData = makeLesson({ budget: 3 });
    withData.observe = { keys: withData.observe.keys, data };
    const r = createLessonEngine(withData, testCatalogues(withData), "en");
    if (!r.ok) throw new Error("create failed");
    const e = r.engine;
    expect(e.getPhaseContent()).toEqual(withData.predict);
    e.nextPhase();
    expect(e.getPhaseContent()?.data).toEqual(data);
    e.nextPhase();
    expect(e.getPhaseContent()).toEqual(withData.explain);
    e.nextPhase();
    expect(e.getPhaseContent()).toBeNull();
  });
});

describe("playing a lesson through the wrapper", () => {
  it("runs predict to completed", () => {
    // Fixture answers: s1 7777.25 kg, s2 12 (no unit), s3 40 kg. Budget 3.
    // Steps: 3 x nextPhase, correct s1, advance, correct s2, advance, correct s3
    // (problem ends, phase stays practise), advance -> completed.
    const e = make();
    toPractise(e);
    expect(e.getState()).toEqual(practiseStateAt(lesson, "en"));
    expect(e.submit("7777.25", "kg")).toEqual({ ok: true, answer: { kind: "correct" } });
    expect(e.advance()).toEqual({ ok: true });
    expect(e.submit("12", null).ok).toBe(true);
    e.advance();
    e.submit("40", "kg");
    expect(e.getState().phase).toBe("practise");
    expect(e.getState().stepStatus).toEqual(["solved", "solved", "solved"]);
    expect(e.advance()).toEqual({ ok: true });
    expect(e.getState().phase).toBe("completed");
    expect(e.getState().stepId).toBeNull();
  });
});

describe("commits", () => {
  it("error results leave the snapshot object and contents unchanged", () => {
    // Input: submit in predict (wrong-phase). Expected: same object, deep-equal.
    const e = make();
    const before = e.getState();
    const clone = structuredClone(before);
    expect(e.submit("1", "kg")).toEqual({
      ok: false,
      code: "wrong-phase",
      command: "submit",
      phase: "predict",
    });
    expect(e.getState()).toBe(before);
    expect(e.getState()).toEqual(clone);
    expect(e.setLanguage("fr")).toMatchObject({ ok: false, code: "language-unsupported" });
    expect(e.getState()).toBe(before);
  });

  it("a rejected submit commits a new state", () => {
    // Input: "abc" in practise. Expected: ok, rejected, new object, only feedback differs.
    const e = make();
    toPractise(e);
    const before = e.getState();
    const r = e.submit("abc", "kg");
    expect(r).toMatchObject({ ok: true, answer: { kind: "rejected", reason: "not-a-number" } });
    const after = e.getState();
    expect(after).not.toBe(before);
    expect(after.budgetRemaining).toBe(before.budgetRemaining);
    expect(after.feedback?.messageKey).not.toBeNull();
    expect({ ...after, feedback: null }).toEqual({ ...before, feedback: null });
  });

  it("a same-language switch commits nothing", () => {
    // Input: setLanguage("en") while en. Expected: ok, same state object.
    const e = make("en");
    const before = e.getState();
    expect(e.setLanguage("en")).toEqual({ ok: true });
    expect(e.getState()).toBe(before);
  });

  it("a language switch mid-Problem changes only language", () => {
    // Before: en, practise, p1/s1, hintLevel 1, budgetRemaining 2 (of 3), wrong,
    //   feedback { hintKey: fx.s1.hint1, ... }, stepStatus [u,u,u].
    // After setLanguage("bn"): identical except language "bn".
    const e = make("en");
    toPractise(e);
    e.submit("1", "kg"); // wrong: budget 3 -> 2, hint 1
    const before: State = e.getState();
    expect(before.hintLevel).toBe(1);
    expect(before.budgetRemaining).toBe(2);
    expect(e.setLanguage("bn")).toEqual({ ok: true });
    const after = e.getState();
    expect(after.language).toBe("bn");
    expect({ ...after, language: "en" }).toEqual(before);
  });
});
