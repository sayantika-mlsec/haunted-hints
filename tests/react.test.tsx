// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { MissingTranslationError, createLessonEngine } from "skeleton";
import type { Catalogues, CommandResult, LessonEngine, State } from "skeleton";
import { useLessonEngine, useTranslate } from "skeleton/react";
import { makeLesson, testCatalogues } from "./fixtures/arithmetic";

afterEach(cleanup);

function makeEngine(language = "en"): LessonEngine {
  const lesson = makeLesson();
  const created = createLessonEngine(lesson, testCatalogues(lesson), language);
  if (!created.ok) throw new Error("fixture engine failed to create");
  return created.engine;
}

function toPractise(engine: LessonEngine): void {
  engine.nextPhase();
  engine.nextPhase();
  engine.nextPhase();
}

/** Wraps an engine and counts subscribe / unsubscribe calls. */
function spyEngine(engine: LessonEngine) {
  const counts = { subscribed: 0, unsubscribed: 0 };
  const wrapped: LessonEngine = {
    ...engine,
    subscribeState: (subscriber) => {
      counts.subscribed += 1;
      const off = engine.subscribeState(subscriber);
      return () => {
        counts.unsubscribed += 1;
        off();
      };
    },
  };
  return { wrapped, counts };
}

interface Probe {
  renders: number;
  last: ReturnType<typeof useLessonEngine> | null;
}

function makeProbe(engine: LessonEngine) {
  const probe: Probe = { renders: 0, last: null };
  function Component({ e = engine }: { e?: LessonEngine }) {
    const binding = useLessonEngine(e);
    probe.renders += 1;
    probe.last = binding;
    return <p data-testid="out">{`${binding.state.phase}:${binding.state.language}`}</p>;
  }
  return { probe, Component };
}

describe("useLessonEngine", () => {
  test("first render equals getState", () => {
    const engine = makeEngine();
    const { probe, Component } = makeProbe(engine);
    render(<Component />);
    expect(probe.last?.state).toBe(engine.getState());
    expect(probe.renders).toBe(1);
  });

  test("two components on one engine re-render after a rejected submit and after setLanguage", () => {
    const engine = makeEngine();
    toPractise(engine);
    const a = makeProbe(engine);
    const b = makeProbe(engine);
    render(
      <>
        <a.Component />
        <b.Component />
      </>,
    );
    const beforeA = a.probe.renders;
    const beforeB = b.probe.renders;

    // "abc" is not a number: rejected, but feedback changes, so a new state is committed.
    act(() => {
      engine.submit("abc", "kg");
    });
    expect(a.probe.renders).toBeGreaterThan(beforeA);
    expect(b.probe.renders).toBeGreaterThan(beforeB);
    expect(a.probe.last?.state).toBe(engine.getState());
    expect(b.probe.last?.state).toBe(engine.getState());

    const midA = a.probe.renders;
    const midB = b.probe.renders;
    act(() => {
      engine.setLanguage("bn");
    });
    expect(a.probe.renders).toBeGreaterThan(midA);
    expect(b.probe.renders).toBeGreaterThan(midB);
    expect(a.probe.last?.state.language).toBe("bn");
    expect(b.probe.last?.state.language).toBe("bn");
  });

  test("the snapshot deep-equals getState", () => {
    const engine = makeEngine();
    const { probe, Component } = makeProbe(engine);
    render(<Component />);
    act(() => {
      engine.nextPhase();
    });
    expect(probe.last?.state).toEqual(engine.getState());
    expect(probe.last?.state.phase).toBe("observe");
  });

  test("unmount unsubscribes exactly once and later notifications do not re-render", () => {
    const engine = makeEngine();
    const { wrapped, counts } = spyEngine(engine);
    const { probe, Component } = makeProbe(wrapped);
    const view = render(<Component />);
    expect(counts.subscribed).toBe(1);
    expect(counts.unsubscribed).toBe(0);

    view.unmount();
    expect(counts.unsubscribed).toBe(1);

    const rendersAfterUnmount = probe.renders;
    act(() => {
      engine.nextPhase();
      engine.setLanguage("bn");
    });
    expect(probe.renders).toBe(rendersAfterUnmount);
    expect(counts.unsubscribed).toBe(1);
  });

  test("state changed between render and subscribe re-renders with the latest snapshot", () => {
    const engine = makeEngine();
    let changed = false;
    const racing: LessonEngine = {
      ...engine,
      subscribeState: (subscriber) => {
        if (!changed) {
          changed = true;
          // Runs after the first render, before the real subscription exists.
          engine.setLanguage("bn");
        }
        return engine.subscribeState(subscriber);
      },
    };
    const { probe, Component } = makeProbe(racing);
    render(<Component />);
    expect(probe.last?.state.language).toBe("bn");
    expect(probe.last?.state).toBe(engine.getState());
    expect(probe.renders).toBeGreaterThan(1);
  });

  test("a different engine unsubscribes the old one and subscribes the new one", () => {
    const first = spyEngine(makeEngine("en"));
    const second = spyEngine(makeEngine("bn"));
    const { probe, Component } = makeProbe(first.wrapped);
    const view = render(<Component e={first.wrapped} />);
    expect(first.counts).toEqual({ subscribed: 1, unsubscribed: 0 });

    view.rerender(<Component e={second.wrapped} />);
    expect(first.counts.unsubscribed).toBe(1);
    expect(second.counts.subscribed).toBe(1);
    expect(second.counts.unsubscribed).toBe(0);
    expect(probe.last?.state.language).toBe("bn");
    expect(probe.last?.state).toBe(second.wrapped.getState());
  });

  test("command results, including error codes, come back unchanged", () => {
    const engine = makeEngine();
    const { probe, Component } = makeProbe(engine);
    render(<Component />);

    // Outside practise, submit is a wrong-phase error.
    let r1: CommandResult | undefined;
    act(() => {
      r1 = probe.last?.submit("1", null);
    });
    expect(r1).toEqual({
      ok: false,
      code: "wrong-phase",
      command: "submit",
      phase: "predict",
    });

    let r2: CommandResult | undefined;
    act(() => {
      r2 = probe.last?.setLanguage("EN");
    });
    expect(r2).toMatchObject({ ok: false, code: "language-unsupported" });

    let r3: CommandResult | undefined;
    act(() => {
      r3 = probe.last?.advance();
    });
    expect(r3).toMatchObject({ ok: false, code: "wrong-phase", command: "advance" });

    let r4: CommandResult | undefined;
    act(() => {
      r4 = probe.last?.nextPhase();
    });
    expect(r4).toEqual({ ok: true });
    expect(probe.last?.state.phase).toBe("observe");

    // Same value the engine returns directly for the same command.
    const direct: State = engine.getState();
    expect(probe.last?.state).toBe(direct);
  });

  test("a rejected submit result carries the answer outcome unchanged", () => {
    const engine = makeEngine();
    toPractise(engine);
    const { probe, Component } = makeProbe(engine);
    render(<Component />);
    let result: CommandResult | undefined;
    act(() => {
      result = probe.last?.submit("abc", "kg");
    });
    expect(result).toMatchObject({ ok: true, answer: { kind: "rejected" } });
  });

  test("command functions are stable for one engine", () => {
    const engine = makeEngine();
    const { probe, Component } = makeProbe(engine);
    render(<Component />);
    const first = probe.last;
    act(() => {
      engine.nextPhase();
    });
    expect(probe.last?.submit).toBe(first?.submit);
    expect(probe.last?.setLanguage).toBe(first?.setLanguage);
    vi.restoreAllMocks();
  });
});

describe("useTranslate", () => {
  const cats: Catalogues = {
    en: { unit: "V A \u03A9 W 220 5", only_en: "english only" },
    bn: { unit: "V A \u03A9 W 220 5 \u09AC\u09BE\u0982\u09B2\u09BE", only_en: "  " },
  };

  function View({ engine, k }: { engine: LessonEngine; k: string }) {
    const t = useTranslate(engine, cats);
    return <p data-testid="t">{t(k)}</p>;
  }

  test("renders text exactly as stored, then re-renders on language switch", () => {
    const engine = makeEngine("en");
    const view = render(<View engine={engine} k="unit" />);
    const el = view.getByTestId("t");
    expect(el.textContent).toBe("V A \u03A9 W 220 5");
    act(() => {
      engine.setLanguage("bn");
    });
    expect(view.getByTestId("t").textContent).toBe("V A \u03A9 W 220 5 \u09AC\u09BE\u0982\u09B2\u09BE");
  });

  test("a missing key throws MissingTranslationError naming key and language, with no fallback", () => {
    const engine = makeEngine("bn");
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    let caught: unknown;
    try {
      render(<View engine={engine} k="only_en" />);
    } catch (e) {
      caught = e;
    }
    spy.mockRestore();
    expect(caught).toBeInstanceOf(MissingTranslationError);
    expect(caught).toMatchObject({ key: "only_en", language: "bn" });
  });
});