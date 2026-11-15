import { afterEach, describe, expect, it, vi } from "vitest";
import { createLessonEngine, practiseStateAt, validateLesson } from "skeleton";
import type { EngineEvent, LessonConfig, LessonEngine, State } from "skeleton";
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

describe("createLessonEngine: invalid config", () => {
  it("returns config-invalid with the validator errors unchanged and no engine", () => {
    // Input: fixture lesson with budget 0 (fault 1) and no hint3Key on s1 (fault 2).
    // Expected: errors deep-equal to validateLesson on the same inputs:
    //   [budget-invalid at $.problems[0].budget, hint-missing at ...steps[0].hint3Key].
    const bad = structuredClone(makeLesson()) as unknown as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    bad["problems"][0].budget = 0;
    delete bad["problems"][0].steps[0].hint3Key;
    const direct = validateLesson(bad, catalogues);
    expect(direct).toEqual([
      { code: "budget-invalid", path: "$.problems[0].budget" },
      { code: "hint-missing", path: "$.problems[0].steps[0].hint3Key" },
    ]);
    const r = createLessonEngine(bad as unknown as LessonConfig, catalogues, "en");
    expect(r).toEqual({ ok: false, code: "config-invalid", errors: direct });
    expect("engine" in r).toBe(false);
  });

  it("checks the language before validation", () => {
    // Input: an invalid config AND an unsupported language "fr".
    // Expected: language-unsupported, not config-invalid.
    const r = createLessonEngine({} as unknown as LessonConfig, catalogues, "fr");
    expect(r).toEqual({ ok: false, code: "language-unsupported" });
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

describe("subscribe and subscribeState", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("delivers events synchronously in subscription order and in R11.14 order", () => {
    // Budget 3, practise, s1. Submit "100" kg (matches check s1-m1, wrong).
    // Try 1: budget 3 -> 2, hint 0 -> 1.
    // Expected events: answer-wrong, misconception-matched, hint-shown.
    // Two listeners A, B: delivery is event by event, A before B:
    //   A:answer-wrong, B:answer-wrong, A:misconception-matched, B:..., A:hint-shown, B:...
    const e = make();
    toPractise(e);
    const log: string[] = [];
    e.subscribe((ev) => log.push(`A:${ev.type}`));
    e.subscribe((ev) => log.push(`B:${ev.type}`));
    e.submit("100", "kg");
    // Synchronous: the log is already filled when submit returns.
    expect(log).toEqual([
      "A:answer-wrong",
      "B:answer-wrong",
      "A:misconception-matched",
      "B:misconception-matched",
      "A:hint-shown",
      "B:hint-shown",
    ]);
  });

  it("a Listener reading getState during language-changed sees the new language", () => {
    // Input: setLanguage("bn") while "en". Expected: the Listener reads "bn".
    const e = make("en");
    const seen: string[] = [];
    e.subscribe((ev) => {
      if (ev.type === "language-changed") seen.push(e.getState().language);
    });
    e.setLanguage("bn");
    expect(seen).toEqual(["bn"]);
  });

  it("state subscribers run once per commit, in order, after all events", () => {
    // Submit "100" kg gives 3 events and one commit.
    // Expected log: 3 events, then S1, then S2 (once each).
    const e = make();
    toPractise(e);
    const log: string[] = [];
    e.subscribeState(() => log.push("S1"));
    e.subscribe((ev) => log.push(ev.type));
    e.subscribeState(() => log.push("S2"));
    e.submit("100", "kg");
    expect(log).toEqual(["answer-wrong", "misconception-matched", "hint-shown", "S1", "S2"]);
  });

  it("rejected input gives one state notification and no event", () => {
    // Input: "abc" in practise. Expected: 0 events, 1 state notification.
    const e = make();
    toPractise(e);
    const events: EngineEvent[] = [];
    let notified = 0;
    e.subscribe((ev) => events.push(ev));
    e.subscribeState(() => notified++);
    e.submit("abc", "kg");
    expect(events).toEqual([]);
    expect(notified).toBe(1);
  });

  it("error results and same-language switches notify nobody", () => {
    // Inputs: submit in predict (wrong-phase), setLanguage("fr"), setLanguage("en") while en.
    const e = make("en");
    const events: EngineEvent[] = [];
    let notified = 0;
    e.subscribe((ev) => events.push(ev));
    e.subscribeState(() => notified++);
    expect(e.submit("1", "kg").ok).toBe(false);
    expect(e.setLanguage("fr").ok).toBe(false);
    expect(e.setLanguage("en")).toEqual({ ok: true });
    expect(events).toEqual([]);
    expect(notified).toBe(0);
  });

  it("a throwing Listener is logged and skipped; the rest run and the state stays committed", () => {
    // Listener 1 throws, listener 2 records. Input: setLanguage("bn").
    // Expected: console.error called once (one event, one throw), listener 2 sees the event,
    // a state subscriber still runs, no throw from the command, state language "bn".
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const e = make("en");
    const seen: string[] = [];
    let notified = 0;
    e.subscribe(() => {
      throw new Error("boom");
    });
    e.subscribe((ev) => seen.push(ev.type));
    e.subscribeState(() => notified++);
    expect(e.setLanguage("bn")).toEqual({ ok: true });
    expect(spy).toHaveBeenCalledTimes(1);
    expect(seen).toEqual(["language-changed"]);
    expect(notified).toBe(1);
    expect(e.getState().language).toBe("bn");
  });

  it("a throwing state subscriber is logged and skipped; the rest run and the state stays committed", () => {
    // Subscriber 1 throws, subscriber 2 counts. Input: setLanguage("bn").
    // Expected: console.error once, subscriber 2 runs once, state "bn", no throw.
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const e = make("en");
    let count = 0;
    e.subscribeState(() => {
      throw new Error("boom");
    });
    e.subscribeState(() => count++);
    expect(e.setLanguage("bn")).toEqual({ ok: true });
    expect(spy).toHaveBeenCalledTimes(1);
    expect(count).toBe(1);
    expect(e.getState().language).toBe("bn");
  });

  it("unsubscribing during delivery is safe, and the unsubscribed function is not called later", () => {
    // Listener A unsubscribes itself and B on the first event.
    // Command 1 (setLanguage bn) must not throw; command 2 (setLanguage en) reaches neither.
    const e = make("en");
    let a = 0;
    let b = 0;
    let sa = 0;
    const unsubs: Array<() => void> = [];
    unsubs.push(
      e.subscribe(() => {
        a++;
        unsubs.forEach((u) => u());
      }),
    );
    unsubs.push(e.subscribe(() => b++));
    unsubs.push(
      e.subscribeState(() => {
        sa++;
        unsubs.forEach((u) => u());
      }),
    );
    expect(() => e.setLanguage("bn")).not.toThrow();
    const [aAfter, bAfter, saAfter] = [a, b, sa];
    expect(aAfter).toBe(1);
    expect(saAfter).toBe(0); // removed by A before the state notification started
    e.setLanguage("en");
    expect([a, b, sa]).toEqual([aAfter, bAfter, saAfter]);
  });

  it("destructured subscribe and subscribeState still work", () => {
    // Input: pull both functions off the engine and call them with no `this`.
    const { subscribe, subscribeState, setLanguage } = make("en");
    const events: string[] = [];
    let notified = 0;
    const off1 = subscribe((ev) => events.push(ev.type));
    const off2 = subscribeState(() => notified++);
    setLanguage("bn");
    expect(events).toEqual(["language-changed"]);
    expect(notified).toBe(1);
    off1();
    off2();
    setLanguage("en");
    expect(events).toEqual(["language-changed"]);
    expect(notified).toBe(1);
  });
});
