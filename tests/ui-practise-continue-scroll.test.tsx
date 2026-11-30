// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { PractisePanel } from "skeleton/react";
import { decimalsFor, makeUiEngine, toPractise } from "./fixtures/ui";

// When a step ends, focus moves to the Continue button without the browser centring it, then the
// button is scrolled into view by the smallest move. jsdom has no scrollIntoView, so it is set here.

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView;
});

function panel() {
  const made = makeUiEngine({ budget: 1 });
  toPractise(made.engine);
  render(
    <PractisePanel engine={made.engine} catalogues={made.catalogues} lesson={made.lesson} decimalsFor={decimalsFor} />,
  );
  const advanceName = (made.catalogues.en["ui.practise.advance"] as string | { text: string });
  const name = typeof advanceName === "string" ? advanceName : advanceName.text;
  return { ...made, advance: () => screen.queryByRole("button", { name }) };
}

describe("Continue button focus after a step ends", () => {
  test("focuses with preventScroll, then scrolls it into view with block nearest, in that order", () => {
    const calls: string[] = [];
    const focus = vi.spyOn(HTMLElement.prototype, "focus").mockImplementation(function (this: HTMLElement) {
      calls.push(`focus:${this.className.includes("hh-button") ? "button" : this.tagName}`);
    });
    HTMLElement.prototype.scrollIntoView = function (this: HTMLElement, arg?: unknown): void {
      calls.push(`scroll:${JSON.stringify(arg)}:${this.tagName}`);
    };
    const p = panel();
    focus.mockClear();
    calls.length = 0;
    // A correct answer locks the step, so the Continue button appears.
    act(() => {
      p.engine.submit("7777.25", "kg");
    });
    const button = p.advance();
    expect(button).not.toBeNull();
    const buttonCalls = focus.mock.calls.filter((_, i) => focus.mock.contexts[i] === button);
    expect(buttonCalls).toEqual([[{ preventScroll: true }]]);
    expect(calls.filter((c) => c.startsWith("scroll:"))).toEqual(['scroll:{"block":"nearest"}:BUTTON']);
    const last = calls.filter((c) => c.startsWith("focus:") || c.startsWith("scroll:"));
    expect(last.at(-2)).toMatch(/^focus:/);
    expect(last.at(-1)).toMatch(/^scroll:/);
  });

  test("focus still reaches the button when scrollIntoView does not exist (jsdom)", () => {
    const p = panel();
    expect((HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView).toBeUndefined();
    act(() => {
      p.engine.submit("7777.25", "kg");
    });
    expect(document.activeElement).toBe(p.advance());
  });

  test("the prompt focus on the next step has no options, and only the answer form is scrolled", () => {
    const scroll = vi.fn();
    HTMLElement.prototype.scrollIntoView = scroll;
    const p = panel();
    act(() => {
      p.engine.submit("7777.25", "kg");
    });
    scroll.mockClear();
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    act(() => {
      p.engine.advance();
    });
    expect(focus.mock.calls).toEqual([[]]);
    // The answer form is scrolled into view by the smallest move (ui-practise-form-scroll.test.tsx). Nothing else is.
    expect(scroll.mock.calls).toEqual([[{ block: "nearest" }]]);
    expect(scroll.mock.contexts.map((c) => (c as HTMLElement).tagName)).toEqual(["FORM"]);
  });
});
