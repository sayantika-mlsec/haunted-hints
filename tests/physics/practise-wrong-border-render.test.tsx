// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { sharedCatalogues, translate } from "skeleton";
import { DEMO_MISCONCEPTION } from "../../apps/physics/problems/demo-reference";
import { PHYSICS_CONTENT } from "../../apps/physics/problems/content";
import { renderPhysicsApp } from "../helpers/physics-app";
import { readTextFile } from "../helpers/css";

// Requirement 170: which Practise states turn the answer box red. The red border comes from this rule in physics.css:
//   .hh-physics-practise .hh-practise:has(.hh-feedback__hint, .hh-feedback__misconception) input.hh-input
// jsdom has no layout, so the test checks the two classes the rule looks for, inside the same .hh-practise, in each state.
// The CSS text test (practise-wrong-border-css.test.ts) covers the selector itself.
//
// Hand-worked, demo Step parallel-1-s1 (6 Ω and 12 Ω in parallel, answer 6 x 12 / (6 + 12) = 72 / 18 = 4 Ω):
//   1. 18 Ω (the series sum 6 + 12) is a wrong value with a matched misconception: hint 1 and the misconception show. RED.
//   2. 7 Ω is a wrong value that matches no check: hint 1 shows, no misconception. RED.
//   3. "abc" is rejected before any wrong try: hint level is 0, so no hint, and a rejected input has no misconception.
//      Only the message shows. NOT RED.
//   4. 4 Ω is correct: feedback is cleared. NOT RED.
//   5. After the correct answer, Advance starts the next Step: feedback is cleared again. NOT RED.
// So the first two are red and the last three are not.
// Also: a rejected input after one wrong try keeps the hint of level 1, so it stays RED.
// After a reveal (four wrong tries: hints 1, 2, 3, then the reveal) the input is disabled and the revealed feedback has no
// hint. It is RED only where a misconception matched (18 Ω), and plain where none did (7 Ω).
const CONTENT = PHYSICS_CONTENT;
const PANEL_SELECTOR = ".hh-feedback__hint, .hh-feedback__misconception";

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.title = "";
});

function shared(key: string): string {
  return translate(sharedCatalogues, key, "en");
}

function click(name: string): void {
  fireEvent.click(screen.getByRole("button", { name }));
}

function stepUnit(): string {
  const problem = CONTENT.lessons.l2.problems.find((p) => p.id === DEMO_MISCONCEPTION.problemId);
  const unit = problem?.steps.find((s) => s.id === DEMO_MISCONCEPTION.stepId)?.answer.unit;
  if (unit === undefined || unit === null) throw new Error("the demo Step has no unit");
  return unit;
}

function openPractise(): void {
  renderPhysicsApp({ content: CONTENT, startHash: "#lesson-2", strict: false });
  const data = CONTENT.lessons.l2.predict.data as { actionKey: string };
  fireEvent.click(screen.getAllByRole("radio")[0]);
  click(shared("ui.phase.next"));
  click(translate(CONTENT.catalogues, data.actionKey, "en"));
  click(shared("ui.phase.next"));
  click(shared("ui.phase.start-practise"));
}

function submit(typed: string): void {
  const input = document.querySelector("input.hh-input");
  const select = document.querySelector("select.hh-select");
  if (!(input instanceof HTMLInputElement) || !(select instanceof HTMLSelectElement)) throw new Error("no answer form");
  fireEvent.change(input, { target: { value: typed } });
  fireEvent.change(select, { target: { value: stepUnit() } });
  const form = input.closest("form");
  if (form === null) throw new Error("no form");
  fireEvent.submit(form);
}

/** True when the rule above would match this answer box: a hint box or a misconception box sits in the same .hh-practise. */
function isRed(): boolean {
  const input = document.querySelector("input.hh-input");
  const panel = input?.closest(".hh-practise") ?? null;
  expect(panel).not.toBeNull();
  return panel?.querySelector(PANEL_SELECTOR) != null;
}

const MISCONCEPTION_VALUE = "18";
const PLAIN_WRONG_VALUE = "7";

describe("answer box border in five states (Requirement 170)", () => {
  it("1. a wrong value with a misconception is red", () => {
    openPractise();
    expect(isRed()).toBe(false);
    submit(MISCONCEPTION_VALUE);
    expect(document.querySelector(".hh-feedback__misconception")).not.toBeNull();
    expect(document.querySelector(".hh-feedback__hint")).not.toBeNull();
    expect(isRed()).toBe(true);
  });
  it("2. a wrong value with no misconception is red", () => {
    openPractise();
    submit(PLAIN_WRONG_VALUE);
    expect(document.querySelector(".hh-feedback__misconception")).toBeNull();
    expect(document.querySelector(".hh-feedback__hint")).not.toBeNull();
    expect(isRed()).toBe(true);
  });
  it("3. a rejected input before any wrong try is not red", () => {
    openPractise();
    submit("abc");
    expect(document.querySelector(".hh-feedback__message")).not.toBeNull();
    expect(document.querySelector(".hh-feedback__hint")).toBeNull();
    expect(document.querySelector(".hh-feedback__misconception")).toBeNull();
    expect(isRed()).toBe(false);
  });
  it("4. a correct answer is not red", () => {
    openPractise();
    submit(MISCONCEPTION_VALUE);
    expect(isRed()).toBe(true);
    submit("4");
    expect(document.querySelector(".hh-result__correct")).not.toBeNull();
    expect(document.querySelector(".hh-feedback__hint")).toBeNull();
    expect(document.querySelector(".hh-feedback__misconception")).toBeNull();
    expect(isRed()).toBe(false);
  });
  it("5. the next Step is not red", () => {
    openPractise();
    submit(MISCONCEPTION_VALUE);
    submit("4");
    click(shared("ui.practise.advance"));
    expect(document.querySelector(".hh-step-position")?.textContent).toContain(" 2 ");
    expect(isRed()).toBe(false);
  });
  it("a rejected input after one wrong try stays red", () => {
    openPractise();
    submit(PLAIN_WRONG_VALUE);
    submit("abc");
    expect(document.querySelector(".hh-feedback__message")).not.toBeNull();
    expect(document.querySelector(".hh-feedback__hint")).not.toBeNull();
    expect(isRed()).toBe(true);
  });
});

describe("answer box after the answer is revealed (Requirement 170)", () => {
  function reveal(value: string): void {
    openPractise();
    for (let i = 0; i < 4; i += 1) submit(value);
    const input = document.querySelector("input.hh-input");
    expect((input as HTMLInputElement).disabled).toBe(true);
    expect(document.querySelector(".hh-feedback__hint")).toBeNull();
  }
  it("is red where a misconception matched", () => {
    reveal(MISCONCEPTION_VALUE);
    expect(document.querySelector(".hh-feedback__misconception")).not.toBeNull();
    expect(isRed()).toBe(true);
  });
  it("is plain where none matched", () => {
    reveal(PLAIN_WRONG_VALUE);
    expect(document.querySelector(".hh-feedback__misconception")).toBeNull();
    expect(isRed()).toBe(false);
  });
});

describe("the rule text in physics.css", () => {
  it("names exactly the two classes this test checks", () => {
    const css = readTextFile("../../apps/physics/src/physics.css", import.meta.url);
    expect(css).toContain(`.hh-practise:has(${PANEL_SELECTOR}) input.hh-input`);
  });
});
