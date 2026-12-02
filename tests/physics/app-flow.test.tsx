// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { MissingTranslationError, sharedCatalogues, translate } from "skeleton";
import type { Language } from "skeleton";
import { KEYS } from "../../apps/physics/src/keys";
import type { PhysicsContent } from "../../apps/physics/src/content-types";
import type { ExploreData } from "../../apps/physics/src/explore/types";
import { PHYSICS_CONTENT } from "../../apps/physics/problems/content";
import { makeFixtureContent } from "../fixtures/physics";
import { answerStep, driveLesson, renderPhysicsApp } from "../helpers/physics-app";

let errorSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.title = "";
  window.location.hash = "";
});

// The lesson switch reuses the hh-language classes, so the language buttons are picked out by their lang attribute.
const LANGUAGE_BUTTONS = ".hh-language button[lang]";
function shared(key: string, language: Language): string {
  return translate(sharedCatalogues, key, language);
}

function switchTo(language: Language): void {
  const button = document.querySelector(`.hh-language button[lang="${language}"]`);
  if (button === null) throw new Error("no language button");
  fireEvent.click(button);
}

function clickNamed(name: string): void {
  fireEvent.click(screen.getByRole("button", { name }));
}

function nextButton(): HTMLButtonElement {
  return screen.getByRole("button", { name: shared("ui.phase.next", "en") }) as HTMLButtonElement;
}

function radios(): HTMLInputElement[] {
  return screen.queryAllByRole("radio") as HTMLInputElement[];
}

function sectionCount(): number {
  return document.querySelectorAll(".hh-root section").length;
}

function actionName(content: PhysicsContent, slot: "l1" | "l2", language: Language): string {
  const data = content.lessons[slot].predict.data as ExploreData;
  return translate(content.catalogues, data.actionKey, language);
}

function startLesson2Name(content: PhysicsContent, language: Language): string {
  return translate(content.catalogues, KEYS.completed.startLesson2, language);
}

function render(content: PhysicsContent, startHash: string, strict: boolean) {
  return renderPhysicsApp({ content, startHash, strict });
}

describe("PhysicsApp route [fixture]", () => {
  for (const language of ["en", "bn"] as const) {
    it(`drives both Lessons from predict to completed in ${language}`, () => {
      const content = makeFixtureContent();
      render(content, "", false);
      if (language === "bn") switchTo("bn");
      driveLesson(content, "l1");
      clickNamed(startLesson2Name(content, language));
      expect(document.querySelector(".hh-root")?.getAttribute("lang")).toBe(language);
      driveLesson(content, "l2");
      expect(screen.getAllByRole("button")).toHaveLength(5);
      expect(errorSpy).not.toHaveBeenCalled();
    });
  }

  it("shows exactly one phase section in each Phase", () => {
    const content = makeFixtureContent();
    render(content, "", false);
    expect(sectionCount()).toBe(1);
    fireEvent.click(radios()[0]);
    clickNamed(shared("ui.phase.next", "en"));
    expect(sectionCount()).toBe(1);
    clickNamed(actionName(content, "l1", "en"));
    clickNamed(shared("ui.phase.next", "en"));
    expect(sectionCount()).toBe(1);
    clickNamed(shared("ui.phase.start-practise", "en"));
    expect(sectionCount()).toBe(1);
    expect(document.querySelector("section.hh-practise")).not.toBeNull();
  });

  it("disables Next until a radio is chosen and until the action is pressed", () => {
    const content = makeFixtureContent();
    render(content, "", false);
    expect(nextButton().disabled).toBe(true);
    fireEvent.click(radios()[1]);
    expect(nextButton().disabled).toBe(false);
    fireEvent.click(nextButton());
    expect(nextButton().disabled).toBe(true);
    clickNamed(actionName(content, "l1", "en"));
    expect(nextButton().disabled).toBe(false);
  });

  it("shows the Lesson 2 button only on the completed screen of Lesson 1, with no link", () => {
    const content = makeFixtureContent();
    render(content, "", false);
    const name = startLesson2Name(content, "en");
    expect(screen.queryByRole("button", { name })).toBeNull();
    expect(screen.getAllByRole("button")).toHaveLength(6);
    expect(document.querySelector("a, [href]")).toBeNull();
    driveLesson(content, "l1");
    expect(screen.getByRole("button", { name })).toBeTruthy();
  });

  it("starts Lesson 2 with no option, Next disabled, the current Language and the same nodes", () => {
    const content = makeFixtureContent();
    render(content, "", false);
    switchTo("bn");
    fireEvent.click(radios()[2]);
    clickNamed(shared("ui.phase.next", "bn"));
    clickNamed(actionName(content, "l1", "bn"));
    clickNamed(shared("ui.phase.next", "bn"));
    clickNamed(shared("ui.phase.start-practise", "bn"));
    // Finish Lesson 1 from the practise phase.
    const lesson = content.lessons.l1;
    for (const problem of lesson.problems) {
      for (const step of problem.steps) {
        answerStep(lesson, problem.id, step.id, "bn");
        clickNamed(shared("ui.practise.advance", "bn"));
      }
    }
    const root = document.querySelector(".hh-root");
    const buttons = Array.from(document.querySelectorAll(LANGUAGE_BUTTONS));
    fireEvent.click(screen.getByRole("button", { name: startLesson2Name(content, "bn") }));
    expect(document.querySelector(".hh-root")).toBe(root);
    const after = Array.from(document.querySelectorAll(LANGUAGE_BUTTONS));
    expect(after).toHaveLength(2);
    after.forEach((node, i) => expect(node).toBe(buttons[i]));
    expect(root?.getAttribute("lang")).toBe("bn");
    expect(radios()).toHaveLength(3);
    expect(radios().some((r) => r.checked)).toBe(false);
    const next = screen.getByRole("button", { name: shared("ui.phase.next", "bn") }) as HTMLButtonElement;
    expect(next.disabled).toBe(true);
    // The pressed flag is clear: the observe region is empty after a new choice.
    fireEvent.click(radios()[0]);
    fireEvent.click(next);
    expect(document.querySelector('.hh-slot [aria-live="polite"]')?.textContent).toBe("");
    expect(
      (screen.getByRole("button", { name: shared("ui.phase.next", "bn") }) as HTMLButtonElement).disabled,
    ).toBe(true);
  });

  it("shows only the language buttons and the mute button on the completed screen of Lesson 2", () => {
    const content = makeFixtureContent();
    render(content, "#lesson-2", false);
    driveLesson(content, "l2");
    expect(screen.getAllByRole("button")).toHaveLength(5);
    expect(screen.queryByRole("button", { name: startLesson2Name(content, "en") })).toBeNull();
  });
});

describe("focus after the Lesson swap [fixture]", () => {
  for (const strict of [false, true]) {
    it(`moves focus to the Predict heading (strict ${String(strict)})`, () => {
      const content = makeFixtureContent();
      const focus = vi.spyOn(HTMLElement.prototype, "focus");
      render(content, "", strict);
      driveLesson(content, "l1");
      focus.mockClear();
      clickNamed(startLesson2Name(content, "en"));
      const heading = screen.getByRole("heading", { level: 2, name: shared("ui.phase.predict.title", "en") });
      expect(focus.mock.contexts).toContain(heading);
    });
  }
});

describe("hash start [fixture]", () => {
  it("starts Lesson 2 in English for #lesson-2", () => {
    const content = makeFixtureContent();
    render(content, "#lesson-2", false);
    expect(document.querySelector(".hh-root")?.getAttribute("lang")).toBe("en");
    expect(radios()).toHaveLength(3);
    expect(radios().some((r) => r.checked)).toBe(false);
    expect(nextButton().disabled).toBe(true);
  });

  for (const hash of ["", "#", "#lesson-1", "#Lesson-2", "#lesson-2 ", "lesson-2"]) {
    it(`starts Lesson 1 for the hash "${hash}"`, () => {
      const content = makeFixtureContent();
      render(content, hash, false);
      expect(radios()).toHaveLength(4);
    });
  }

  it("calls the reader once in a plain render and at least once in StrictMode", () => {
    const content = makeFixtureContent();
    const plain = render(content, "#lesson-2", false);
    expect(plain.readStartHash).toHaveBeenCalledTimes(1);
    const plainCount = radios().length;
    cleanup();
    const strict = render(content, "#lesson-2", true);
    expect(strict.readStartHash.mock.calls.length).toBeGreaterThanOrEqual(1);
    expect(radios()).toHaveLength(plainCount);
  });

  it("ignores hashchange and leaves the hash unchanged", () => {
    const content = makeFixtureContent();
    window.location.hash = "#lesson-2";
    const handle = render(content, window.location.hash, false);
    expect(window.location.hash).toBe("#lesson-2");
    const before = document.body.innerHTML;
    const calls = handle.readStartHash.mock.calls.length;
    window.location.hash = "";
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    expect(document.body.innerHTML).toBe(before);
    expect(handle.readStartHash.mock.calls.length).toBe(calls);
  });

  it("has only the language buttons, the mute button and Next on the Lesson 1 predict screen", () => {
    const content = makeFixtureContent();
    render(content, "", false);
    const names = screen.getAllByRole("button").map((b) => b.textContent);
    expect(names).toHaveLength(6);
    expect(document.querySelectorAll(LANGUAGE_BUTTONS)).toHaveLength(2);
    expect(document.querySelector("a")).toBeNull();
    expect(document.querySelector("[href]")).toBeNull();
  });
});

describe("Language [fixture]", () => {
  it("sets the document title in English first and in Bengali after the switch", () => {
    const content = makeFixtureContent();
    const handle = render(content, "", false);
    expect(handle.applyTitle).toHaveBeenLastCalledWith(translate(content.catalogues, KEYS.app.title, "en"));
    expect(document.title).toBe(translate(content.catalogues, KEYS.app.title, "en"));
    switchTo("bn");
    expect(handle.applyTitle).toHaveBeenLastCalledWith(translate(content.catalogues, KEYS.app.title, "bn"));
    expect(document.title).toBe(translate(content.catalogues, KEYS.app.title, "bn"));
  });

  it("keeps the same root and language button nodes and follows the Language in lang", () => {
    const content = makeFixtureContent();
    render(content, "", false);
    const root = document.querySelector(".hh-root");
    const buttons = Array.from(document.querySelectorAll(LANGUAGE_BUTTONS));
    switchTo("bn");
    expect(document.querySelector(".hh-root")).toBe(root);
    Array.from(document.querySelectorAll(LANGUAGE_BUTTONS)).forEach((node, i) =>
      expect(node).toBe(buttons[i]),
    );
    expect(root?.getAttribute("lang")).toBe("bn");
    switchTo("en");
    expect(root?.getAttribute("lang")).toBe("en");
  });

  it("keeps the Prediction and the pressed flag across a switch", () => {
    const content = makeFixtureContent();
    render(content, "", false);
    fireEvent.click(radios()[2]);
    switchTo("bn");
    expect(radios().map((r) => r.checked)).toEqual([false, false, true, false]);
    fireEvent.click(screen.getByRole("button", { name: shared("ui.phase.next", "bn") }));
    clickNamed(actionName(content, "l1", "bn"));
    const region = document.querySelector('.hh-slot [aria-live="polite"]');
    const numbers = (region?.textContent ?? "").match(/[0-9]+/g);
    expect((numbers ?? []).length).toBeGreaterThan(0);
    switchTo("en");
    expect((document.querySelector('.hh-slot [aria-live="polite"]')?.textContent ?? "").match(/[0-9]+/g)).toEqual(
      numbers,
    );
    expect(
      (screen.getByRole("button", { name: shared("ui.phase.next", "en") }) as HTMLButtonElement).disabled,
    ).toBe(false);
  });

  it("keeps the other State fields across a mid-lesson switch", () => {
    const content = makeFixtureContent();
    render(content, "", false);
    driveToPractise(content);
    const lesson = content.lessons.l1;
    const step = lesson.problems[0].steps[0];
    // A wrong answer lowers the budget by one.
    const input = document.querySelector("input.hh-input") as HTMLInputElement;
    fireEvent.change(input, { target: { value: String(step.answer.value + 1000) } });
    fireEvent.submit(input.closest("form") as HTMLFormElement);
    const digits = (selector: string): RegExpMatchArray | null =>
      (document.querySelector(selector)?.textContent ?? "").match(/[0-9]+/g);
    const budget = digits(".hh-budget");
    const position = digits(".hh-step-position");
    const bulb = document.querySelector(".hh-bulb");
    switchTo("bn");
    expect(digits(".hh-budget")).toEqual(budget);
    expect(digits(".hh-step-position")).toEqual(position);
    expect(document.querySelector(".hh-bulb")).toBe(bulb);
  });

  it("keeps the Language across the Lesson switch", () => {
    const content = makeFixtureContent();
    render(content, "", false);
    switchTo("bn");
    driveLesson(content, "l1");
    clickNamed(startLesson2Name(content, "bn"));
    expect(document.querySelector(".hh-root")?.getAttribute("lang")).toBe("bn");
    const active = document.querySelector(`${LANGUAGE_BUTTONS}[aria-pressed="true"]`);
    expect(active?.getAttribute("lang")).toBe("bn");
    expect(document.title).toBe(translate(content.catalogues, KEYS.app.title, "bn"));
  });
});

describe("errors and answers [fixture]", () => {
  it("throws MissingTranslationError for a missing catalogue text and does not catch it", () => {
    const content = makeFixtureContent();
    const en = { ...content.catalogues.en };
    delete en[KEYS.app.title];
    const broken: PhysicsContent = { ...content, catalogues: { en, bn: content.catalogues.bn } };
    expect(() => render(broken, "", false)).toThrow(MissingTranslationError);
  });

  it("shows no Correct_Answer on a practise Step before it is resolved", () => {
    const content = makeFixtureContent();
    render(content, "", false);
    driveToPractise(content);
    const panel = document.querySelector("section.hh-practise");
    expect(panel).not.toBeNull();
    expect(panel?.querySelector(".hh-revealed")).toBeNull();
    expect(panel?.querySelector(".hh-result__correct")).toBeNull();
    expect(panel?.textContent ?? "").not.toContain(shared("ui.practise.answer-is", "en"));
  });
});

describe("PhysicsApp route [content]", () => {
  for (const language of ["en", "bn"] as const) {
    it(`drives both real Lessons from predict to completed in ${language}`, () => {
      render(PHYSICS_CONTENT, "", false);
      if (language === "bn") switchTo("bn");
      driveLesson(PHYSICS_CONTENT, "l1");
      clickNamed(startLesson2Name(PHYSICS_CONTENT, language));
      expect(document.querySelector(".hh-root")?.getAttribute("lang")).toBe(language);
      driveLesson(PHYSICS_CONTENT, "l2");
      expect(screen.getAllByRole("button")).toHaveLength(5);
      expect(errorSpy).not.toHaveBeenCalled();
    });
  }
});
function driveToPractise(content: PhysicsContent): void {
  fireEvent.click(radios()[0]);
  clickNamed(shared("ui.phase.next", "en"));
  clickNamed(actionName(content, "l1", "en"));
  clickNamed(shared("ui.phase.next", "en"));
  clickNamed(shared("ui.phase.start-practise", "en"));
}
