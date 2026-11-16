// @vitest-environment jsdom
import { StrictMode } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { CompletedScreen, ExplainScreen, ObserveScreen, PredictScreen } from "skeleton/react";
import type { SlotContext } from "skeleton/react";
import type { Catalogues, LessonEngine } from "skeleton";
import { makeLesson } from "./fixtures/arithmetic";
import { makeUiEngine, toPractise } from "./fixtures/ui";

afterEach(cleanup);

function entryText(entry: unknown): string {
  return typeof entry === "string" ? entry : (entry as { text: string }).text;
}

function text(catalogues: Catalogues, key: string, lang: "en" | "bn" = "en"): string {
  return entryText(catalogues[lang][key]);
}

const DATA = { marker: "payload", list: [1, 2] };

function setup() {
  const lesson = makeLesson();
  lesson.predict = { keys: ["fx.predict.1", "fx.observe.1", "fx.explain.1"], data: DATA };
  return makeUiEngine({ lesson });
}

function goTo(engine: LessonEngine, phase: "predict" | "observe" | "explain" | "completed") {
  const steps = { predict: 0, observe: 1, explain: 2, completed: 3 }[phase];
  for (let i = 0; i < steps; i += 1) engine.nextPhase();
}

function finish(engine: LessonEngine) {
  toPractise(engine);
  // Budget 5, Step s1 -> s2 -> s3 answered correctly, then advance to completed.
  engine.submit("7777.25", "kg");
  engine.advance();
  engine.submit("12", null);
  engine.advance();
  engine.submit("40", "kg");
  engine.advance();
}

const SCREENS = [
  { name: "predict", Screen: PredictScreen, title: "ui.phase.predict.title", next: "ui.phase.next" },
  { name: "observe", Screen: ObserveScreen, title: "ui.phase.observe.title", next: "ui.phase.next" },
  { name: "explain", Screen: ExplainScreen, title: "ui.phase.explain.title", next: "ui.phase.start-practise" },
] as const;

describe.each(SCREENS)("$name screen", ({ name, Screen, title, next }) => {
  test("heading is an h2 and the region is a labelled section", () => {
    const { engine, catalogues } = setup();
    goTo(engine, name);
    render(<Screen engine={engine} catalogues={catalogues} />);
    const heading = screen.getByRole("heading", { level: 2 });
    expect(heading.tagName).toBe("H2");
    expect(heading.textContent).toBe(text(catalogues, title));
    const region = screen.getByRole("region", { name: text(catalogues, title) });
    expect(region.tagName).toBe("SECTION");
  });

  test("next button label comes from the catalogue", () => {
    const { engine, catalogues } = setup();
    goTo(engine, name);
    render(<Screen engine={engine} catalogues={catalogues} />);
    expect(screen.getByRole("button").textContent).toBe(text(catalogues, next));
  });

  test("one nextPhase call per click", () => {
    const { engine, catalogues } = setup();
    goTo(engine, name);
    const spy = vi.spyOn(engine, "nextPhase");
    render(<Screen engine={engine} catalogues={catalogues} />);
    fireEvent.click(screen.getByRole("button"));
    expect(spy).toHaveBeenCalledTimes(1);
  });

  test("nextDisabled disables the button; default is enabled", () => {
    const { engine, catalogues } = setup();
    goTo(engine, name);
    const view = render(<Screen engine={engine} catalogues={catalogues} />);
    expect((screen.getByRole("button") as HTMLButtonElement).disabled).toBe(false);
    view.rerender(<Screen engine={engine} catalogues={catalogues} nextDisabled />);
    const button = screen.getByRole("button") as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    const spy = vi.spyOn(engine, "nextPhase");
    fireEvent.click(button);
    expect(spy).not.toHaveBeenCalled();
  });

  test("renders nothing in another Phase", () => {
    const { engine, catalogues } = setup();
    goTo(engine, name === "predict" ? "observe" : "predict");
    const view = render(<Screen engine={engine} catalogues={catalogues} />);
    expect(view.container.innerHTML).toBe("");
  });

  test("nextPhase error result keeps the screen for the Phase in the snapshot", () => {
    const { engine, catalogues } = setup();
    goTo(engine, name);
    const before = engine.getState();
    vi.spyOn(engine, "nextPhase").mockReturnValue({
      ok: false,
      code: "wrong-phase",
      command: "nextPhase",
      phase: before.phase,
    } as never);
    render(<Screen engine={engine} catalogues={catalogues} />);
    fireEvent.click(screen.getByRole("button"));
    expect(engine.getState()).toBe(before);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(text(catalogues, title));
  });
});

describe("paragraphs and Slot", () => {
  test("paragraphs follow the configured order with translated text", () => {
    const { engine, catalogues } = setup();
    const { container } = render(<PredictScreen engine={engine} catalogues={catalogues} />);
    const texts = Array.from(container.querySelectorAll("p")).map((p) => p.textContent);
    // Configured order: fx.predict.1, fx.observe.1, fx.explain.1.
    expect(texts).toEqual([
      text(catalogues, "fx.predict.1"),
      text(catalogues, "fx.observe.1"),
      text(catalogues, "fx.explain.1"),
    ]);
  });

  test("paragraphs switch to Bengali with the language", () => {
    const { engine, catalogues } = setup();
    engine.setLanguage("bn");
    const { container } = render(<PredictScreen engine={engine} catalogues={catalogues} />);
    expect(container.querySelector("p")?.textContent).toBe(text(catalogues, "fx.predict.1", "bn"));
  });

  test("Slot as nodes renders inside the region", () => {
    const { engine, catalogues } = setup();
    render(
      <PredictScreen engine={engine} catalogues={catalogues}>
        <span data-testid="slot-node">slot</span>
      </PredictScreen>,
    );
    const region = screen.getByRole("region");
    expect(region.contains(screen.getByTestId("slot-node"))).toBe(true);
  });

  test("Slot as a render function gets state, keys and the same data reference", () => {
    const { engine, catalogues } = setup();
    const seen: SlotContext[] = [];
    render(
      <PredictScreen engine={engine} catalogues={catalogues}>
        {(context) => {
          seen.push(context);
          return <span data-testid="slot-fn">fn</span>;
        }}
      </PredictScreen>,
    );
    const context = seen[0] as SlotContext;
    expect(context.state).toBe(engine.getState());
    expect(context.keys).toEqual(["fx.predict.1", "fx.observe.1", "fx.explain.1"]);
    expect(context.data).toBe(DATA);
    expect(context.data).toEqual({ marker: "payload", list: [1, 2] });
    expect(screen.getByTestId("slot-fn")).toBeTruthy();
  });

  test("data is undefined when the config has none", () => {
    const { engine, catalogues } = makeUiEngine();
    const seen: SlotContext[] = [];
    render(
      <PredictScreen engine={engine} catalogues={catalogues}>
        {(context) => {
          seen.push(context);
          return null;
        }}
      </PredictScreen>,
    );
    expect((seen[0] as SlotContext).data).toBeUndefined();
  });
});

// Feature: shared-ui, Property 7: The Slot receives the data value unchanged
// Validates: Requirements 8.4, 8.5
describe("Feature: shared-ui, Property 7: The Slot receives the data value unchanged", () => {
  class Payload {
    constructor(public readonly id: number) {}
  }
  const cyclic: { name: string; self?: unknown } = { name: "loop" };
  cyclic.self = cyclic;

  const VALUES: { label: string; value: unknown }[] = [
    { label: "undefined", value: undefined },
    { label: "null", value: null },
    { label: "0", value: 0 },
    { label: "empty string", value: "" },
    { label: "false", value: false },
    { label: "number", value: 42.5 },
    { label: "string", value: "payload" },
    { label: "array", value: [1, "two", { three: 3 }] },
    { label: "plain object", value: { a: 1, b: [2] } },
    { label: "frozen object", value: Object.freeze({ a: 1 }) },
    { label: "class instance", value: new Payload(7) },
    { label: "cyclic object", value: cyclic },
  ];

  function renderWith(value: unknown) {
    const lesson = makeLesson();
    const keys = ["fx.predict.1", "fx.observe.1"];
    lesson.predict = { keys, data: value };
    const { engine, catalogues } = makeUiEngine({ lesson });
    const seen: SlotContext[] = [];
    const view = render(
      <PredictScreen engine={engine} catalogues={catalogues}>
        {(context) => {
          seen.push(context);
          return <span data-testid="slot-fn">fn</span>;
        }}
      </PredictScreen>,
    );
    return { engine, catalogues, keys, seen, view };
  }

  test.each(VALUES)("render-function Slot gets the $label value unchanged", ({ value }) => {
    const { engine, keys, seen } = renderWith(value);
    // Config data X in -> context.data is Object.is-equal to X out (no copy, no coercion).
    // Keys are the two configured Phase_Content keys; state is the current snapshot.
    expect(seen.length).toBeGreaterThan(0);
    for (const context of seen) {
      expect(Object.is(context.data, value)).toBe(true);
      expect(context.keys).toEqual(keys);
      expect(context.state).toBe(engine.getState());
    }
    expect(screen.getByTestId("slot-fn")).toBeTruthy();
  });

  test.each(VALUES)("node Slot renders inside the region and other content is unchanged ($label)", ({ value }) => {
    const { catalogues, view } = renderWith(value);
    const plain = view.container.querySelector("section") as HTMLElement;
    const baseline = {
      heading: plain.querySelector("h2")?.textContent,
      paragraphs: Array.from(plain.querySelectorAll("p")).map((p) => p.textContent),
      button: plain.querySelector("button")?.textContent,
    };
    cleanup();

    const lesson = makeLesson();
    lesson.predict = { keys: ["fx.predict.1", "fx.observe.1"], data: value };
    const { engine } = makeUiEngine({ lesson });
    render(
      <PredictScreen engine={engine} catalogues={catalogues}>
        <span data-testid="slot-node">slot</span>
      </PredictScreen>,
    );
    const region = screen.getByRole("region");
    expect(region.contains(screen.getByTestId("slot-node"))).toBe(true);
    expect(region.querySelector("h2")?.textContent).toBe(baseline.heading);
    expect(Array.from(region.querySelectorAll("p")).map((p) => p.textContent)).toEqual(baseline.paragraphs);
    expect(region.querySelector("button")?.textContent).toBe(baseline.button);
  });
});

describe("CompletedScreen", () => {
  test("has the heading, the message and no button, and sends no command", () => {
    const { engine, catalogues } = makeUiEngine();
    finish(engine);
    expect(engine.getState().phase).toBe("completed");
    const spies = (["submit", "advance", "nextPhase", "setLanguage"] as const).map((name) =>
      vi.spyOn(engine, name),
    );
    const { container } = render(<CompletedScreen engine={engine} catalogues={catalogues} />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe(
      text(catalogues, "ui.phase.completed.title"),
    );
    expect(container.querySelector("p")?.textContent).toBe(text(catalogues, "ui.phase.completed.message"));
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });

  test("Slot gets { state, keys: [], data: undefined }", () => {
    const { engine, catalogues } = makeUiEngine();
    finish(engine);
    const seen: SlotContext[] = [];
    render(
      <CompletedScreen engine={engine} catalogues={catalogues}>
        {(context) => {
          seen.push(context);
          return null;
        }}
      </CompletedScreen>,
    );
    const context = seen[0] as SlotContext;
    expect(context.state).toBe(engine.getState());
    expect(context.keys).toEqual([]);
    expect(context.data).toBeUndefined();
  });

  test("renders nothing before completion", () => {
    const { engine, catalogues } = makeUiEngine();
    const view = render(<CompletedScreen engine={engine} catalogues={catalogues} />);
    expect(view.container.innerHTML).toBe("");
  });
});

describe.each([
  { mode: "plain", wrap: (node: React.ReactNode) => node },
  { mode: "StrictMode", wrap: (node: React.ReactNode) => <StrictMode>{node}</StrictMode> },
])("phase focus ($mode)", ({ mode, wrap }) => {
  function allScreens(engine: LessonEngine, catalogues: Catalogues) {
    return wrap(
      <>
        <PredictScreen engine={engine} catalogues={catalogues} />
        <ObserveScreen engine={engine} catalogues={catalogues} />
        <ExplainScreen engine={engine} catalogues={catalogues} />
        <CompletedScreen engine={engine} catalogues={catalogues} />
      </>,
    );
  }

  test("first render in predict leaves focus off the heading", () => {
    const { engine, catalogues } = setup();
    render(allScreens(engine, catalogues));
    const heading = screen.getByRole("heading", { level: 2 });
    expect(document.activeElement).not.toBe(heading);
  });

  test("nextPhase moves focus to the Observe heading, then the Explain heading", () => {
    const { engine, catalogues } = setup();
    render(allScreens(engine, catalogues));
    act(() => {
      engine.nextPhase();
    });
    const observe = screen.getByRole("heading", { level: 2 });
    expect(observe.textContent).toBe(text(catalogues, "ui.phase.observe.title"));
    expect(document.activeElement).toBe(observe);
    act(() => {
      engine.nextPhase();
    });
    const explain = screen.getByRole("heading", { level: 2 });
    expect(explain.textContent).toBe(text(catalogues, "ui.phase.explain.title"));
    expect(document.activeElement).toBe(explain);
  });

  test("a screen first rendered in its own Phase moves no focus", () => {
    const { engine, catalogues } = setup();
    goTo(engine, "explain");
    const spy = vi.spyOn(HTMLElement.prototype, "focus");
    render(wrap(<ExplainScreen engine={engine} catalogues={catalogues} />));
    expect(spy).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(document.body);
    spy.mockRestore();
  });

  test(`focus() call count (${mode})`, () => {
    const { engine, catalogues } = setup();
    const spy = vi.spyOn(HTMLElement.prototype, "focus");
    render(allScreens(engine, catalogues));
    // Mount in predict: 0 calls, even with effects run twice under StrictMode.
    expect(spy).toHaveBeenCalledTimes(0);
    act(() => {
      engine.nextPhase();
    });
    // predict -> observe: only the Observe screen focuses, 1 call in total.
    expect(spy).toHaveBeenCalledTimes(1);
    act(() => {
      engine.nextPhase();
    });
    // observe -> explain: only the Explain screen focuses, 2 calls in total.
    expect(spy).toHaveBeenCalledTimes(2);
    spy.mockRestore();
  });
});