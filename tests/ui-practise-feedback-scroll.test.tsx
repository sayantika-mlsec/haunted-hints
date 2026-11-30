// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { PractisePanel } from "skeleton/react";
import { decimalsFor, makeUiEngine, toPractise } from "./fixtures/ui";

// On a short laptop screen the hint after a wrong answer opens below the fold. New feedback on an open step scrolls
// the .hh-feedback region into view by the smallest move, without moving focus. jsdom has no scrollIntoView.
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView;
});

function panel() {
  const made = makeUiEngine({ budget: 3 });
  toPractise(made.engine);
  render(
    <PractisePanel engine={made.engine} catalogues={made.catalogues} lesson={made.lesson} decimalsFor={decimalsFor} />,
  );
  return made;
}
const feedbackScrolls = (scroll: ReturnType<typeof vi.fn>): unknown[] =>
  scroll.mock.contexts
    .map((c, i) => ({ c: c as HTMLElement, arg: scroll.mock.calls[i]?.[0] }))
    .filter(({ c }) => c.classList.contains("hh-feedback"))
    .map(({ arg }) => arg);

describe("Feedback scroll after a wrong answer", () => {
  test("scrolls .hh-feedback with block nearest on each new wrong answer, and does not move focus", () => {
    const scroll = vi.fn();
    HTMLElement.prototype.scrollIntoView = scroll;
    const p = panel();
    expect(feedbackScrolls(scroll)).toEqual([]);
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    act(() => {
      p.engine.submit("8777.25", "kg");
    });
    expect(feedbackScrolls(scroll)).toEqual([{ block: "nearest" }]);
    act(() => {
      p.engine.submit("8777.25", "kg");
    });
    expect(feedbackScrolls(scroll)).toEqual([{ block: "nearest" }, { block: "nearest" }]);
    expect(focus).not.toHaveBeenCalled();
  });

  test("does not scroll .hh-feedback when the step is locked by a correct answer", () => {
    const scroll = vi.fn();
    HTMLElement.prototype.scrollIntoView = scroll;
    const p = panel();
    act(() => {
      p.engine.submit("7777.25", "kg");
    });
    expect(feedbackScrolls(scroll)).toEqual([]);
  });

  test("does not scroll .hh-feedback when the budget runs out and the step is revealed", () => {
    const scroll = vi.fn();
    HTMLElement.prototype.scrollIntoView = scroll;
    const made = makeUiEngine({ budget: 1 });
    toPractise(made.engine);
    render(
      <PractisePanel engine={made.engine} catalogues={made.catalogues} lesson={made.lesson} decimalsFor={decimalsFor} />,
    );
    act(() => {
      made.engine.submit("8777.25", "kg");
    });
    expect(made.engine.getState().answerState).toBe("revealed");
    expect(feedbackScrolls(scroll)).toEqual([]);
  });

  test("skips the scroll when scrollIntoView does not exist (jsdom)", () => {
    const p = panel();
    expect((HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView).toBeUndefined();
    expect(() => {
      act(() => {
        p.engine.submit("8777.25", "kg");
      });
    }).not.toThrow();
  });
});