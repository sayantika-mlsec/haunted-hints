// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { sharedCatalogues, translate } from "skeleton";
import type { ExploreData } from "../../apps/physics/src/explore/types";
import { KEYS } from "../../apps/physics/src/keys";
import { PHYSICS_CONTENT } from "../../apps/physics/problems/content";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";
import { renderPhysicsApp } from "../helpers/physics-app";

// Four small fixes: sticky Stage on Practise, the Assumptions block scrolls into view, a number and its
// unit never wrap apart, and both pages carry an inline pumpkin favicon.

const NBSP = "\u00a0";
const STAGE_RULE = ".hh-shell__body:has(.hh-physics-practise) > .hh-shell__stage";

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.title = "";
  window.location.hash = "";
  // jsdom has no scrollIntoView. A test that sets one removes it again here.
  delete (HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView;
});

const shared = (key: string): string => translate(sharedCatalogues, key, "en");
const click = (name: string): void => {
  fireEvent.click(screen.getByRole("button", { name }));
};

function goToObserveResult(): void {
  const data = PHYSICS_CONTENT.lessons.l1.predict.data as ExploreData;
  renderPhysicsApp({ content: PHYSICS_CONTENT, startHash: "", strict: false });
  fireEvent.click(screen.getAllByRole("radio")[0]);
  click(shared("ui.phase.next"));
  click(translate(PHYSICS_CONTENT.catalogues, data.actionKey, "en"));
}

function goToPractise(): void {
  goToObserveResult();
  click(shared("ui.phase.next"));
  click(shared("ui.phase.start-practise"));
}

describe("fix 1: the Stage stays in view beside the Practise card", () => {
  const blocks = cssBlocks(readTextFile("../../apps/physics/src/physics.css", import.meta.url));
  const value = (body: string, property: string): string | undefined =>
    declarationsOf(body).find(([p]) => p === property)?.[1];

  it("the Practise Stage rule has position: sticky and top: 1rem and keeps align-self and min-height", () => {
    const rule = blocks.find((b) => b.selector === STAGE_RULE);
    expect(value(rule?.body ?? "", "position")).toBe("sticky");
    expect(value(rule?.body ?? "", "top")).toBe("1rem");
    expect(value(rule?.body ?? "", "align-self")).toBe("flex-start");
    expect(value(rule?.body ?? "", "min-height")).toBe("36.875rem");
  });

  it("position: sticky is set only by that rule, and that rule sits in the two-column media query", () => {
    const sticky = blocks.filter((b) => value(b.body, "position") === "sticky");
    expect(sticky.map((b) => b.selector)).toEqual([STAGE_RULE]);
    expect(sticky[0]?.media).toBe("(min-width: 66.75rem)");
  });
});

describe("fix 2: the opened Assumptions block scrolls into view", () => {
  it("calls scrollIntoView with block nearest on the opened element, once, and does not move focus", () => {
    const calls: Array<{ id: string; hidden: boolean; arg: unknown }> = [];
    HTMLElement.prototype.scrollIntoView = function (this: HTMLElement, arg?: unknown): void {
      // The answer form scrolls on a step change (see ui-practise-form-scroll.test.tsx). Only the Assumptions block counts here.
      if (this.tagName === "FORM") return;
      calls.push({ id: this.id, hidden: this.hasAttribute("hidden"), arg });
    };
    goToPractise();
    const button = screen.getByRole("button", { name: translate(PHYSICS_CONTENT.catalogues, KEYS.assumptions.button, "en") });
    expect(calls).toEqual([]);
    const focusBefore = document.activeElement;
    fireEvent.click(button);
    const controls = button.getAttribute("aria-controls");
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(calls).toEqual([{ id: controls, hidden: false, arg: { block: "nearest" } }]);
    expect(document.activeElement).toBe(focusBefore);
    // Closing it again does not scroll.
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(calls).toHaveLength(1);
  });

  it("does not throw when the method does not exist (jsdom)", () => {
    goToPractise();
    expect((HTMLElement.prototype as { scrollIntoView?: unknown }).scrollIntoView).toBeUndefined();
    const button = screen.getByRole("button", { name: translate(PHYSICS_CONTENT.catalogues, KEYS.assumptions.button, "en") });
    expect(() => fireEvent.click(button)).not.toThrow();
    expect(button.getAttribute("aria-expanded")).toBe("true");
  });
});

describe("fix 3: a number and its unit never wrap apart", () => {
  it("Practise givens: the text between the value and the unit is one U+00A0", () => {
    goToPractise();
    const units = document.querySelectorAll(".hh-given__unit");
    expect(units.length).toBeGreaterThan(0);
    for (const unit of Array.from(units)) {
      const value = unit.previousSibling?.previousSibling;
      expect(value instanceof HTMLElement && value.classList.contains("hh-given__value")).toBe(true);
      expect(unit.previousSibling?.textContent).toBe(NBSP);
    }
  });

  it("Observe table: every cell is number, U+00A0, unit, with no normal space", () => {
    goToObserveResult();
    const cells = Array.from(document.querySelectorAll(".hh-physics-results tbody td"));
    expect(cells.length).toBeGreaterThan(0);
    for (const cell of cells) {
      expect(cell.textContent ?? "").toMatch(/^[^\s\u00a0]+\u00a0[^\s\u00a0]+$/);
    }
  });

  it("Observe result line: each number and its unit are joined by U+00A0", () => {
    goToObserveResult();
    const line = document.querySelector("p.hh-physics-result-line");
    const text = line?.textContent ?? "";
    // Hand-worked: a number then a normal space then a unit would match /\d \S/ ; none may remain.
    expect(text).toMatch(/\d\u00a0\S+/);
    expect(text).not.toMatch(/\d [A-Za-zΩ]/);
    const pieces = Array.from(line?.querySelectorAll("span") ?? []).map((s) => s.textContent ?? "");
    const withNumber = pieces.filter((p) => /\d/.test(p));
    expect(withNumber).toHaveLength(2);
    for (const piece of withNumber) expect(piece.trim()).toMatch(/^[^\s\u00a0]+\u00a0[^\s\u00a0]+$/);
  });
});

describe("fix 4: both pages carry an inline pumpkin favicon", () => {
  const theme = readTextFile("../../skeleton/theme.css", import.meta.url);
  const themeUrl = /\.hh-pumpkin::before\s*\{[^}]*url\("(data:image\/svg\+xml,[^"]*)"\)/.exec(theme)?.[1] ?? "";

  it("the pumpkin to copy is found in theme.css", () => {
    expect(themeUrl).toContain("%3Csvg");
  });

  for (const [name, path] of [
    ["physics", "../../apps/physics/index.html"],
    ["trade checker", "../../apps/trade-checker/index.html"],
  ] as const) {
    it(`${name}: one data-URI icon link with the same drawing as the title pumpkin, no external request`, () => {
      const html = readTextFile(path, import.meta.url);
      const links = html.match(/<link\b[^>]*>/g) ?? [];
      expect(links).toHaveLength(1);
      const href = /\bhref="([^"]*)"/.exec(links[0] ?? "")?.[1] ?? "";
      expect(links[0]).toMatch(/\brel="icon"/);
      expect(href.startsWith("data:image/svg+xml,")).toBe(true);
      // Hand-worked: the drawing is the same, so both decode to the same SVG text.
      expect(decodeURIComponent(href)).toBe(decodeURIComponent(themeUrl));
      expect(decodeURIComponent(href)).toContain("xmlns='http://www.w3.org/2000/svg'");
      // No request: the only scheme in the file is data:, and no http:// text is written out.
      expect(html).not.toMatch(/https?:\/\//);
      expect(href).not.toMatch(/^(?:[a-z][a-z0-9+.-]*:)?\/\//i);
    });
  }
});
