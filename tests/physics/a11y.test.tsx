// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { sharedCatalogues, translate } from "skeleton";
import { Circuit } from "../../apps/physics/src/circuit/circuit";
import { circuitAccessibleName } from "../../apps/physics/src/circuit/circuit-name";
import type { BulbState, Brightness, CircuitModel } from "../../apps/physics/src/circuit/types";
import { KEYS } from "../../apps/physics/src/keys";
import { getRootElement } from "../../apps/physics/src/browser";
import type { PhysicsContent } from "../../apps/physics/src/content-types";
import type { ExploreData } from "../../apps/physics/src/explore/types";
import { makeFixtureContent, markerT } from "../fixtures/physics";
import { answerStep, renderPhysicsApp } from "../helpers/physics-app";
import { strip, walkFiles } from "../helpers/scan";

const thisFile = fileURLToPath(new URL(import.meta.url)).replace(/\\/g, "/");
const repoRoot = thisFile.slice(0, thisFile.lastIndexOf("/tests/") + 1);
const sourceDir = `${repoRoot}apps/physics/src`;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.title = "";
});

function shared(key: string): string {
  return translate(sharedCatalogues, key, "en");
}

function press(name: string): void {
  fireEvent.click(screen.getByRole("button", { name }));
}

function actionName(content: PhysicsContent): string {
  const data = content.lessons.l1.predict.data as ExploreData;
  return translate(content.catalogues, data.actionKey, "en");
}

type PhaseName = "predict" | "observe-before" | "observe-after" | "explain" | "practise" | "completed";

/** Renders Lesson 1 and calls `visit` on the page at each Phase of the route. */
function walkPhases(content: PhysicsContent, visit: (phase: PhaseName) => void): void {
  renderPhysicsApp({ content, startHash: "", strict: false });
  visit("predict");
  fireEvent.click(screen.getAllByRole("radio")[0]);
  press(shared("ui.phase.next"));
  visit("observe-before");
  press(actionName(content));
  visit("observe-after");
  press(shared("ui.phase.next"));
  visit("explain");
  press(shared("ui.phase.start-practise"));
  visit("practise");
  const lesson = content.lessons.l1;
  for (const problem of lesson.problems) {
    for (const step of problem.steps) {
      answerStep(lesson, problem.id, step.id, "en");
      press(shared("ui.practise.advance"));
    }
  }
  visit("completed");
}

function rootElement(): Element {
  const root = document.querySelector(".hh-root");
  if (root === null) throw new Error("no root");
  return root;
}

const NATIVE_CONTROLS = new Set(["button", "input", "select", "a"]);
const CONTROL_ROLES = new Set([
  "button", "link", "checkbox", "radio", "switch", "tab", "menuitem", "option",
  "combobox", "listbox", "slider", "spinbutton", "textbox", "searchbox",
]);

describe("native controls [fixture]", () => {
  it("makes every control a native element with no tabindex above 0 in every Phase", () => {
    let phases = 0;
    walkPhases(makeFixtureContent(), () => {
      phases += 1;
      for (const el of Array.from(rootElement().querySelectorAll("*"))) {
        const tag = el.tagName.toLowerCase();
        const role = el.getAttribute("role");
        if (role !== null) expect(CONTROL_ROLES.has(role), `${tag} has role ${role}`).toBe(false);
        const tabindex = el.getAttribute("tabindex");
        if (tabindex !== null) expect(Number(tabindex), `${tag} tabindex`).toBeLessThanOrEqual(0);
        if (el.hasAttribute("onclick")) expect(NATIVE_CONTROLS.has(tag)).toBe(true);
        if (tag === "textarea" || el.hasAttribute("contenteditable")) {
          throw new Error(`unexpected control ${tag}`);
        }
      }
    });
    expect(phases).toBe(6);
  });

  it("has focusable elements only of native control types in every Phase", () => {
    walkPhases(makeFixtureContent(), () => {
      for (const el of Array.from(rootElement().querySelectorAll("[tabindex]"))) {
        // Headings may take programmatic focus with tabindex -1 only.
        if (!NATIVE_CONTROLS.has(el.tagName.toLowerCase())) expect(el.getAttribute("tabindex")).toBe("-1");
      }
    });
  });
});

describe("source text of the App [static]", () => {
  const files = walkFiles(sourceDir);

  it("scans at least one file", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it("adds no onKeyDown, onKeyUp or onKeyPress", () => {
    for (const file of files) {
      const { code } = strip(readFileSync(`${sourceDir}/${file}`, "utf8"));
      expect(/\bon[Kk]ey(Down|Up|Press)\b/.test(code), file).toBe(false);
      expect(/\b(keydown|keyup|keypress)\b/i.test(code), file).toBe(false);
    }
  });

  it("sets no autofocus and no positive tabindex", () => {
    for (const file of files) {
      const { code } = strip(readFileSync(`${sourceDir}/${file}`, "utf8"));
      expect(/\bautoFocus\b/i.test(code), file).toBe(false);
      expect(/\btabIndex\s*=\s*\{?\s*"?§?[1-9]/.test(code), file).toBe(false);
    }
  });

  it("adds one live region, in the Observe_Region", () => {
    const withLive: string[] = [];
    let count = 0;
    for (const file of files) {
      const text = readFileSync(`${sourceDir}/${file}`, "utf8");
      const { code } = strip(text);
      const found = code.match(/aria-live/g)?.length ?? 0;
      if (found > 0) withLive.push(file);
      count += found;
      for (const role of ["status", "alert", "log"]) expect(roleValues(text), file).not.toContain(role);
    }
    expect(withLive).toEqual(["explore/observe-slot.tsx"]);
    expect(count).toBe(1);
  });
});

function roleValues(text: string): string[] {
  return Array.from(text.matchAll(/\brole\s*=\s*"([^"]*)"/g)).map((m) => m[1] ?? "");
}

describe("Prediction_Group and Explore_Action [fixture]", () => {
  it("is a fieldset with a legend and named radios in both Lessons", () => {
    for (const hash of ["", "#lesson-2"]) {
      renderPhysicsApp({ content: makeFixtureContent(), startHash: hash, strict: false });
      const fieldset = document.querySelector("fieldset");
      expect(fieldset).not.toBeNull();
      expect(fieldset?.querySelector("legend")?.textContent ?? "").not.toBe("");
      expect(fieldset?.parentElement?.querySelectorAll("fieldset")).toHaveLength(1);
      const radios = Array.from(fieldset?.querySelectorAll("input[type='radio']") ?? []) as HTMLInputElement[];
      expect(radios.length).toBeGreaterThan(0);
      expect(screen.getAllByRole("radio")).toHaveLength(radios.length);
      for (const radio of radios) {
        expect(radio.name).not.toBe("");
        expect(radio.name).toBe(radios[0]?.name);
        expect(radio.labels?.[0]?.textContent ?? "").not.toBe("");
      }
      cleanup();
    }
  });

  it("makes the Explore_Action a native button with an accessible name", () => {
    const content = makeFixtureContent();
    let seen = false;
    walkPhases(content, (phase) => {
      if (phase !== "observe-before") return;
      const action = screen.getByRole("button", { name: actionName(content) });
      expect(action.tagName).toBe("BUTTON");
      expect((action.textContent ?? "").trim()).not.toBe("");
      seen = true;
    });
    expect(seen).toBe(true);
  });

  it("keeps focus on the Explore_Action when it is pressed and sets no autofocus", () => {
    const content = makeFixtureContent();
    walkPhases(content, (phase) => {
      expect(document.querySelector("[autofocus]")).toBeNull();
      if (phase !== "observe-before") return;
      const action = screen.getByRole("button", { name: actionName(content) });
      action.focus();
      const focus = vi.spyOn(HTMLElement.prototype, "focus");
      fireEvent.click(action);
      expect(focus).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(action);
      focus.mockRestore();
    });
  });
});

describe("headings [fixture]", () => {
  it("starts with one h1 and never skips a level in each Phase", () => {
    let phases = 0;
    walkPhases(makeFixtureContent(), () => {
      phases += 1;
      const levels = Array.from(rootElement().querySelectorAll("h1, h2, h3, h4, h5, h6")).map((h) =>
        Number(h.tagName.slice(1)),
      );
      expect(levels[0]).toBe(1);
      expect(levels.filter((level) => level === 1)).toHaveLength(1);
      for (let i = 1; i < levels.length; i += 1) {
        expect(levels[i] ?? 0, `level ${String(i)} of ${levels.join(",")}`).toBeLessThanOrEqual(
          (levels[i - 1] ?? 0) + 1,
        );
      }
    });
    expect(phases).toBe(6);
  });
});

describe("svg and live regions [fixture]", () => {
  it("gives every svg role img, an accessible name and aria-hidden children", () => {
    let svgCount = 0;
    walkPhases(makeFixtureContent(), () => {
      for (const svg of Array.from(rootElement().querySelectorAll("svg"))) {
        svgCount += 1;
        expect(svg.getAttribute("role")).toBe("img");
        expect((svg.getAttribute("aria-label") ?? "").trim()).not.toBe("");
        expect(svg.children.length).toBeGreaterThan(0);
        for (const child of Array.from(svg.children)) expect(child.getAttribute("aria-hidden")).toBe("true");
      }
    });
    expect(svgCount).toBeGreaterThan(0);
  });

  it("has no svg or role img element inside a live region in the observe step or in practise", () => {
    let checked = 0;
    walkPhases(makeFixtureContent(), (phase) => {
      for (const el of Array.from(rootElement().querySelectorAll("svg, [role='img']"))) {
        if (phase.startsWith("observe") || phase === "practise") {
          checked += 1;
          expect(el.closest("[aria-live]")).toBeNull();
        }
      }
    });
    expect(checked).toBeGreaterThan(0);
  });

  it("puts the result inside one Observe_Region in the observe step", () => {
    walkPhases(makeFixtureContent(), (phase) => {
      if (!phase.startsWith("observe")) return;
      const regions = rootElement().querySelectorAll("[aria-live]");
      expect(regions).toHaveLength(1);
      expect(regions[0]?.getAttribute("aria-live")).toBe("polite");
      expect(regions[0]?.querySelector("svg")).toBeNull();
    });
  });
});

describe("getRootElement [fixture]", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("returns the root element of the document", () => {
    const root = document.createElement("div");
    root.id = "root";
    document.body.appendChild(root);
    expect(getRootElement()).toBe(root);
  });

  it("throws when the root element is absent", () => {
    expect(() => getRootElement()).toThrow(/root/);
  });
});

describe("no information by colour alone [fixture]", () => {
  const LOOKS: [BulbState, Brightness][] = [
    ["dark", "normal"],
    ["flicker", "normal"],
    ["lit", "normal"],
    ["lit", "bright"],
  ];

  function lookModel(state: BulbState, brightness: Brightness): CircuitModel {
    return {
      arrangement: "single",
      bulbs: [{ id: "b1", state, brightness, label: { kind: "text", text: "6 \u03A9" } }],
      ammeterText: null,
      batteryLabel: null,
      replayToken: "static",
    };
  }

  it("makes the four bulb looks differ by shape and by name", () => {
    const shapes: string[] = [];
    const names: string[] = [];
    for (const [state, brightness] of LOOKS) {
      const model = lookModel(state, brightness);
      const { container } = render(<Circuit model={model} t={markerT} />);
      const bulb = container.querySelector(".hh-bulb");
      shapes.push(
        Array.from(bulb?.children ?? [])
          .map((c) => `${c.tagName}:${c.getAttribute("class") ?? ""}`)
          .join("|"),
      );
      names.push(circuitAccessibleName(model, markerT));
      expect(container.querySelector("svg")?.getAttribute("aria-label")).toBe(names[names.length - 1]);
      cleanup();
    }
    expect(new Set(shapes).size).toBe(4);
    expect(new Set(names).size).toBe(4);
  });
});

describe("keyboard route [fixture]", () => {
  it("reaches the Completed_Screen with native buttons, radios and forms only", () => {
    const content = makeFixtureContent();
    renderPhysicsApp({ content, startHash: "", strict: false });
    const next = (): HTMLButtonElement => screen.getByRole("button", { name: shared("ui.phase.next") });
    expect(next().tagName).toBe("BUTTON");
    expect(next().disabled).toBe(true);
    fireEvent.click(screen.getAllByRole("radio")[0]);
    expect(next().disabled).toBe(false);
    fireEvent.click(next());
    expect(next().disabled).toBe(true);
    press(actionName(content));
    expect(next().disabled).toBe(false);
    fireEvent.click(next());
    press(shared("ui.phase.start-practise"));
    const form = document.querySelector("form");
    expect(form).not.toBeNull();
    expect(document.querySelector("input.hh-input")?.tagName).toBe("INPUT");
    expect(document.querySelector("select.hh-select")?.tagName).toBe("SELECT");
    const lesson = content.lessons.l1;
    for (const problem of lesson.problems) {
      for (const step of problem.steps) {
        answerStep(lesson, problem.id, step.id, "en");
        press(shared("ui.practise.advance"));
      }
    }
    const lesson2 = translate(content.catalogues, KEYS.completed.startLesson2, "en");
    expect(screen.getByRole("button", { name: lesson2 }).tagName).toBe("BUTTON");
  });
});
