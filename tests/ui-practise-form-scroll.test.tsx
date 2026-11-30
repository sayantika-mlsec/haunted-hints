// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { PractisePanel } from "skeleton/react";
import { decimalsFor, makeUiEngine, toPractise } from "./fixtures/ui";

// On a short laptop screen the answer box opens below the fold. After the prompt takes focus, the answer form is
// scrolled into view by the smallest move. jsdom has no scrollIntoView, so it is set here.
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
  return made;
}

describe("Answer form scroll on a step change", () => {
  test("scrolls the answer form with block nearest after the prompt is focused", () => {
    const calls: string[] = [];
    vi.spyOn(HTMLElement.prototype, "focus").mockImplementation(function (this: HTMLElement) {
      calls.push(`focus:${this.tagName}`);
    });
    HTMLElement.prototype.scrollIntoView = function (this: HTMLElement, arg?: unknown): void {
      calls.push(`scroll:${JSON.stringify(arg)}:${this.tagName}`);
    };
    panel();
    expect(calls).toEqual(["focus:H3", 'scroll:{"block":"nearest"}:FORM']);
  });

  test("scrolls the new answer form when the step changes", () => {
    const scroll = vi.fn();
    HTMLElement.prototype.scrollIntoView = scroll;
    const p = panel();
    act(() => {
      p.engine.submit("7777.25", "kg");
    });
    scroll.mockClear();
    act(() => {
      p.engine.advance();
    });
    expect(scroll.mock.calls).toEqual([[{ block: "nearest" }]]);
    expect(scroll.mock.contexts.map((c) => (c as HTMLElement).tagName)).toEqual(["FORM"]);
  });

  test("skips the scroll when scrollIntoView does not exist (jsdom)", () => {
    expect((HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView).toBeUndefined();
    expect(() => panel()).not.toThrow();
    expect(document.activeElement?.tagName).toBe("H3");
  });
});