// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, test } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { PractisePanel } from "skeleton/react";
import { decimalsFor, makeUiEngine, toPractise } from "./fixtures/ui";

afterEach(cleanup);

const shellCss = readFileSync("skeleton/shell.css", "utf8");
const uiCss = readFileSync("skeleton/src/ui/ui.css", "utf8");

function renderPanel() {
  const made = makeUiEngine({ budget: 3 });
  toPractise(made.engine);
  const view = render(
    <PractisePanel
      engine={made.engine}
      catalogues={made.catalogues}
      lesson={made.lesson}
      decimalsFor={decimalsFor}
    />,
  );
  return { ...made, container: view.container };
}

// The two live regions. Both carry aria-live and a box class in ui.css.
function liveBoxes(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(".hh-feedback, .hh-result"));
}

describe("Practise screen empty boxes (Requirement 20)", () => {
  test("before any answer both live regions are in the document and empty", () => {
    const { container } = renderPanel();
    const boxes = liveBoxes(container);
    expect(boxes.map((b) => b.className).sort()).toEqual(["hh-feedback", "hh-result"]);
    for (const box of boxes) {
      expect(box.getAttribute("aria-live")).toBe("polite");
      expect(box.matches(":empty")).toBe(true);
    }
  });

  test("ui.css gives the feedback box a border, padding and background, and the result wrapper none", () => {
    const feedback = new RegExp("\\.hh-feedback\\s*\\{([^}]*)\\}").exec(uiCss);
    expect(feedback).not.toBeNull();
    expect(feedback?.[1]).toMatch(/border:/);
    expect(feedback?.[1]).toMatch(/padding:/);
    expect(feedback?.[1]).toMatch(/background:/);
    const result = new RegExp("\\.hh-result\\s*\\{([^}]*)\\}").exec(uiCss);
    expect(result).not.toBeNull();
    expect(result?.[1]).toMatch(/border:\s*0/);
    expect(result?.[1]).toMatch(/padding:\s*0/);
    expect(result?.[1]).toMatch(/background:\s*none/);
  });

  test("shell.css hides border, background and padding of each box while :empty", () => {
    for (const cls of [".hh-feedback", ".hh-result"]) {
      const rule = new RegExp(`${cls.replace(".", "\\.")}:empty\\s*[,{]`).test(shellCss);
      expect(rule, cls).toBe(true);
    }
    const block = /\.hh-feedback:empty[^{]*\{([^}]*)\}/.exec(shellCss);
    expect(block).not.toBeNull();
    expect(block?.[1]).toMatch(/border:\s*(0|none)/);
    expect(block?.[1]).toMatch(/background:\s*(none|transparent)/);
    expect(block?.[1]).toMatch(/padding:\s*0/);
  });

  test("a wrong answer fills the feedback region in the same render", () => {
    const { container } = renderPanel();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "99999" } });
    fireEvent.submit(screen.getByRole("textbox").closest("form") as HTMLFormElement);
    const feedback = container.querySelector(".hh-feedback") as HTMLElement;
    expect(feedback.matches(":empty")).toBe(false);
    expect(liveBoxes(container)).toHaveLength(2);
  });

  test("no other visible hh box in the panel has empty text", () => {
    const { container } = renderPanel();
    const live = new Set(liveBoxes(container));
    for (const el of Array.from(container.querySelectorAll<HTMLElement>("[class*='hh-']"))) {
      if (live.has(el)) continue;
      if (el.matches("input, select, textarea")) continue;
      if (el.getAttribute("aria-hidden") === "true") continue;
      if (el.closest("[aria-hidden='true']") !== null) continue;
      if (el.querySelector("svg, img") !== null) continue;
      expect(el.textContent?.trim() ?? "", el.className).not.toBe("");
    }
  });
});
