// @vitest-environment jsdom
import { afterEach, describe, expect, test } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  AppRoot,
  CompletedScreen,
  ExplainScreen,
  LanguageToggle,
  ObserveScreen,
  PredictScreen,
  PractisePanel,
} from "skeleton/react";
import type { Catalogues, LessonConfig, LessonEngine } from "skeleton";
import { makeUiEngine, decimalsFor, toPractise } from "./fixtures/ui";

afterEach(cleanup);

function entryText(entry: unknown): string {
  return typeof entry === "string" ? entry : (entry as { text: string }).text;
}

function t(catalogues: Catalogues, key: string, lang: "en" | "bn" = "en"): string {
  return entryText(catalogues[lang][key]);
}

function App({
  engine,
  catalogues,
  lesson,
}: {
  engine: LessonEngine;
  catalogues: Catalogues;
  lesson: LessonConfig;
}) {
  return (
    <AppRoot engine={engine}>
      <LanguageToggle engine={engine} catalogues={catalogues} />
      <PredictScreen engine={engine} catalogues={catalogues} />
      <ObserveScreen engine={engine} catalogues={catalogues} />
      <ExplainScreen engine={engine} catalogues={catalogues} />
      <PractisePanel
        engine={engine}
        catalogues={catalogues}
        lesson={lesson}
        decimalsFor={decimalsFor}
      />
      <CompletedScreen engine={engine} catalogues={catalogues} />
    </AppRoot>
  );
}

function setup() {
  const ui = makeUiEngine();
  const view = render(<App engine={ui.engine} catalogues={ui.catalogues} lesson={ui.lesson} />);
  return { ...ui, view };
}

const NATIVE = new Set([
  "div", "span", "p", "button", "input", "select", "option", "label", "form",
  "section", "h2", "h3", "ul", "li",
]);
const CONTROL_ROLES = /^(button|link|checkbox|radio|textbox|switch|tab|menuitem|combobox|option)$/;

// Walks the phases with the single mounted App and runs a check in each.
function eachPhase(check: (root: HTMLElement, label: string) => void) {
  const { engine, view } = setup();
  const root = view.container;
  check(root, "predict");
  act(() => {
    engine.nextPhase();
  });
  check(root, "observe");
  act(() => {
    engine.nextPhase();
  });
  check(root, "explain");
  act(() => {
    engine.nextPhase();
  });
  check(root, "practise");
  // Step s1 answer 7777.25 kg. 8777.25 is 1000 away (tolerance 0.5): wrong try.
  act(() => {
    engine.submit("8777.25", "kg");
  });
  check(root, "practise-wrong");
  act(() => {
    engine.submit("7777.25", "kg");
  });
  check(root, "practise-correct");
}

describe("live regions", () => {
  test("feedback and result regions are polite before and after feedback", () => {
    const { engine, view } = setup();
    act(() => {
      toPractise(engine);
    });
    const regions = () => ({
      feedback: view.container.querySelector(".hh-feedback"),
      result: view.container.querySelector(".hh-result"),
    });
    const before = regions();
    expect(before.feedback?.getAttribute("aria-live")).toBe("polite");
    expect(before.result?.getAttribute("aria-live")).toBe("polite");
    expect(before.feedback?.textContent).toBe("");

    act(() => {
      engine.submit("8777.25", "kg");
    });
    const wrong = regions();
    expect(wrong.feedback).toBe(before.feedback);
    expect(wrong.feedback?.textContent).not.toBe("");
    expect(wrong.feedback?.getAttribute("aria-live")).toBe("polite");
    expect(wrong.result?.getAttribute("aria-live")).toBe("polite");

    act(() => {
      engine.submit("7777.25", "kg");
    });
    const right = regions();
    expect(right.result).toBe(before.result);
    expect(right.result?.textContent).not.toBe("");
    expect(right.result?.getAttribute("aria-live")).toBe("polite");
    expect(right.feedback?.getAttribute("aria-live")).toBe("polite");
  });
});

describe("labels and names", () => {
  test("input and select have visible labels linked by htmlFor and id", () => {
    const { engine, catalogues, view } = setup();
    act(() => {
      toPractise(engine);
    });
    const input = view.container.querySelector("input") as HTMLInputElement;
    const select = view.container.querySelector("select") as HTMLSelectElement;
    for (const [control, key] of [
      [input, "ui.practise.answer-label"],
      [select, "ui.practise.unit-label"],
    ] as const) {
      expect(control.id).not.toBe("");
      const label = view.container.querySelector(`label[for="${control.id}"]`);
      expect(label).not.toBeNull();
      expect(label?.textContent).toBe(t(catalogues, key));
      expect(label?.textContent?.trim()).not.toBe("");
    }
    expect(screen.getByLabelText(t(catalogues, "ui.practise.answer-label"))).toBe(input);
    expect(screen.getByLabelText(t(catalogues, "ui.practise.unit-label"))).toBe(select);
  });

  test("the Language_Toggle group has an accessible name", () => {
    const { catalogues } = setup();
    const group = screen.getByRole("group", { name: t(catalogues, "ui.language.group") });
    expect(group.getAttribute("aria-label")).toBe(t(catalogues, "ui.language.group"));
    expect(group.getAttribute("aria-label")?.trim()).not.toBe("");
  });
});

describe("icons", () => {
  test("every icon is aria-hidden and has a text sibling with the same meaning", () => {
    const { engine, catalogues, view } = setup();
    // Toggle: the active button's check icon sits beside its language label.
    const toggleIcons = Array.from(view.container.querySelectorAll(".hh-icon"));
    expect(toggleIcons).toHaveLength(1);
    const toggleIcon = toggleIcons[0] as Element;
    expect(toggleIcon.getAttribute("aria-hidden")).toBe("true");
    expect(toggleIcon.nextElementSibling?.textContent).toBe(t(catalogues, "ui.language.en"));

    // Practise: correct result icon beside the correct text.
    act(() => {
      toPractise(engine);
      engine.submit("7777.25", "kg");
    });
    const result = view.container.querySelector(".hh-result") as Element;
    const resultIcon = result.querySelector(".hh-icon") as Element;
    expect(resultIcon.getAttribute("aria-hidden")).toBe("true");
    expect(resultIcon.nextElementSibling?.textContent).toBe(t(catalogues, "ui.practise.step-correct"));

    for (const icon of Array.from(view.container.querySelectorAll(".hh-icon"))) {
      expect(icon.getAttribute("aria-hidden")).toBe("true");
      expect(icon.parentElement?.textContent?.replace(icon.textContent ?? "", "").trim()).not.toBe("");
    }
  });

  test("a revealed Step icon sits beside the revealed text", () => {
    const ui = makeUiEngine({ budget: 1 });
    const view = render(<App engine={ui.engine} catalogues={ui.catalogues} lesson={ui.lesson} />);
    act(() => {
      toPractise(ui.engine);
      // Budget 1: one wrong try reveals the current Step. Budget 0, so it is the first box of the worked list.
      ui.engine.submit("8777.25", "kg");
    });
    const revealed = view.container.querySelector(".hh-worked .hh-revealed") as Element;
    expect(revealed).not.toBeNull();
    const icon = revealed.querySelector(".hh-icon") as Element;
    expect(icon.getAttribute("aria-hidden")).toBe("true");
    expect(icon.nextElementSibling?.textContent).toBe(t(ui.catalogues, "ui.practise.step-revealed"));
  });
});

describe("structure", () => {
  test("no element has a tabIndex above 0", () => {
    eachPhase((root, label) => {
      for (const el of Array.from(root.querySelectorAll<HTMLElement>("*"))) {
        expect(el.tabIndex, `${label}: <${el.tagName}>`).toBeLessThanOrEqual(0);
        const attr = el.getAttribute("tabindex");
        if (attr !== null) expect(Number(attr), label).toBeLessThanOrEqual(0);
      }
    });
  });

  test("native elements only, no role-based div or span controls", () => {
    eachPhase((root, label) => {
      for (const el of Array.from(root.querySelectorAll("*"))) {
        const tag = el.tagName.toLowerCase();
        expect(NATIVE.has(tag), `${label}: unexpected <${tag}>`).toBe(true);
        if (tag === "div" || tag === "span" || tag === "p") {
          const role = el.getAttribute("role");
          expect(role === null || !CONTROL_ROLES.test(role), `${label}: <${tag}> role ${role}`).toBe(true);
          expect(el.hasAttribute("onclick")).toBe(false);
        }
      }
      // Controls are the native kinds.
      for (const el of Array.from(root.querySelectorAll("button"))) {
        expect(["button", "submit"]).toContain((el as HTMLButtonElement).type);
      }
    });
  });

  test("no inline style attribute anywhere", () => {
    eachPhase((root, label) => {
      expect(root.querySelectorAll("[style]").length, label).toBe(0);
    });
  });

  test("headings are h2 and h3 only", () => {
    eachPhase((root, label) => {
      expect(root.querySelectorAll("h1,h4,h5,h6").length, label).toBe(0);
    });
  });
});

describe("keyboard flow", () => {
  test("submit button is type=submit and form submit sends one command", () => {
    const { engine, view } = setup();
    act(() => {
      toPractise(engine);
    });
    const form = view.container.querySelector("form") as HTMLFormElement;
    const submitButton = form.querySelector("button") as HTMLButtonElement;
    expect(submitButton.type).toBe("submit");
    expect(submitButton.disabled).toBe(false);

    // Enter in the input is a form submit. Empty text is rejected, budget stays 5.
    const before = engine.getState();
    fireEvent.submit(form);
    expect(engine.getState().budgetRemaining).toBe(before.budgetRemaining);
    expect(engine.getState().feedback).not.toBeNull();

    // Correct answer locks the form with native disabled attributes.
    fireEvent.change(form.querySelector("input") as HTMLInputElement, {
      target: { value: "7777.25" },
    });
    fireEvent.change(form.querySelector("select") as HTMLSelectElement, {
      target: { value: "kg" },
    });
    fireEvent.submit(form);
    expect(engine.getState().answerState).toBe("correct");
    expect((form.querySelector("input") as HTMLInputElement).disabled).toBe(true);
    expect((form.querySelector("select") as HTMLSelectElement).disabled).toBe(true);
    expect((form.querySelector("button") as HTMLButtonElement).disabled).toBe(true);
  });
});
