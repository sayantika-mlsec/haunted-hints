// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";

afterEach(() => {
  cleanup();
});

const text = (key: string, language: Language = "en"): string => translate(STATIC_CATALOGUES, key, language);

function renderApp(): void {
  render(<TradeApp applyTitle={vi.fn()} />);
}

function buttonWith(label: string): HTMLButtonElement | null {
  const found = Array.from(document.querySelectorAll("button")).filter((b) => b.textContent === label);
  expect(found.length).toBeLessThanOrEqual(1);
  return found.length === 0 ? null : found[0];
}

function mustButton(label: string): HTMLButtonElement {
  const found = buttonWith(label);
  if (found === null) throw new Error("no button " + label);
  return found;
}

function control(label: string): HTMLInputElement {
  const found = Array.from(document.querySelectorAll("label"))
    .filter((l) => l.textContent === label)
    .map((l) => document.getElementById(l.htmlFor) as HTMLInputElement);
  expect(found).toHaveLength(1);
  return found[0];
}

function edit(labelKey: string, value: string): void {
  fireEvent.change(control(text(labelKey)), { target: { value } });
}

function languageButton(language: Language): HTMLElement {
  const button = document.querySelector<HTMLElement>(`.hh-language button[lang="${language}"]`);
  if (button === null) throw new Error("no language button");
  return button;
}

const start = (): void => {
  fireEvent.click(mustButton(text("trade.learn.start")));
};
const leave = (): void => {
  fireEvent.click(mustButton(text("trade.learn.leave")));
};
const next = (): void => {
  fireEvent.click(mustButton(text("ui.phase.next")));
};

const headingShown = (key: string, language: Language = "en"): boolean =>
  Array.from(document.querySelectorAll("h2")).some((h) => h.textContent === text(key, language));

const learnScreensShown = (): boolean => document.querySelector(".hh-screen, .hh-practise") !== null;

const fieldset = (): HTMLFieldSetElement => document.querySelector("fieldset.trade-form") as HTMLFieldSetElement;

function resetButton(): HTMLButtonElement {
  return mustButton(text("trade.example.reset"));
}

/** Predict, observe, explain, then the practise panel. */
function goToPractise(): void {
  start();
  next();
  next();
  fireEvent.click(mustButton(text("ui.phase.start-practise")));
  expect(headingShown("ui.phase.practise.title")).toBe(true);
}

/** Wrong answers and Advance presses until the problem ends. */
function runToEnd(): void {
  for (let i = 0; i < 20 && fieldset().disabled; i += 1) {
    const advance = buttonWith(text("ui.practise.advance"));
    if (advance !== null) {
      fireEvent.click(advance);
      continue;
    }
    const answer = control(text("ui.practise.answer-label"));
    fireEvent.change(answer, { target: { value: "0.001" } });
    const unit = document.querySelector<HTMLSelectElement>(".hh-select");
    if (unit === null) throw new Error("no unit select");
    fireEvent.change(unit, { target: { value: unit.options[1].value } });
    fireEvent.submit(answer.closest("form") as HTMLFormElement);
  }
  expect(fieldset().disabled).toBe(false);
}

describe("Learning mode: start, leave, locking", () => {
  it("shows Start and no learning screens on load", () => {
    renderApp();
    expect(mustButton(text("trade.learn.start")).disabled).toBe(false);
    expect(buttonWith(text("trade.learn.leave"))).toBeNull();
    expect(learnScreensShown()).toBe(false);
  });

  it("disables the fieldset and the win-rate input while started, and never the language toggle", () => {
    renderApp();
    expect(fieldset().disabled).toBe(false);
    expect(control(text("trade.edge.win-rate")).disabled).toBe(false);
    start();
    expect(fieldset().disabled).toBe(true);
    expect(resetButton().matches(":disabled")).toBe(true);
    expect(control(text("trade.field.stop")).matches(":disabled")).toBe(true);
    expect(control(text("trade.edge.win-rate")).disabled).toBe(true);
    expect(control(text("trade.edge.win-rate")).closest("fieldset")).toBeNull();
    expect(buttonWith(text("trade.learn.start"))).toBeNull();
    for (const language of ["en", "bn"] as const) {
      expect((languageButton(language) as HTMLButtonElement).disabled).toBe(false);
    }
  });

  it("disables the reset button (found by its accessible name) while started, enables it after Leave and after the problem ends", () => {
    const resetByName = (): HTMLElement => screen.getByRole("button", { name: text("trade.example.reset") });
    // The reset button sits in the More inputs block, closed by default. Open it first.
    const openMore = (): void => {
      fireEvent.click(screen.getByRole("button", { name: text("trade.inputs.more") }));
    };
    renderApp();
    openMore();
    expect(resetByName().matches(":disabled")).toBe(false);
    start();
    expect(resetByName().matches(":disabled")).toBe(true);
    leave();
    expect(resetByName().matches(":disabled")).toBe(false);
    cleanup();
    renderApp();
    openMore();
    goToPractise();
    expect(resetByName().matches(":disabled")).toBe(true);
    runToEnd();
    expect(resetByName().matches(":disabled")).toBe(false);
  });
  it("does not rebuild the engine while started", () => {
    renderApp();
    start();
    next();
    expect(headingShown("ui.phase.observe.title")).toBe(true);
    fireEvent.click(languageButton("bn"));
    expect(headingShown("ui.phase.observe.title", "bn")).toBe(true);
    fireEvent.click(languageButton("en"));
    expect(headingShown("ui.phase.observe.title")).toBe(true);
    expect(fieldset().disabled).toBe(true);
  });

  it("rebuilds the engine on Start and keeps the language", () => {
    renderApp();
    fireEvent.click(languageButton("bn"));
    fireEvent.click(mustButton(text("trade.learn.start", "bn")));
    expect(headingShown("ui.phase.predict.title", "bn")).toBe(true);
  });

  it("rebuilds the engine on Leave", () => {
    renderApp();
    start();
    next();
    expect(headingShown("ui.phase.observe.title")).toBe(true);
    leave();
    expect(learnScreensShown()).toBe(false);
    expect(fieldset().disabled).toBe(false);
    expect(buttonWith(text("trade.learn.leave"))).toBeNull();
    start();
    expect(headingShown("ui.phase.predict.title")).toBe(true);
    expect(headingShown("ui.phase.observe.title")).toBe(false);
  });

  it("enables the controls at the end of the problem without rebuilding the engine", () => {
    renderApp();
    goToPractise();
    runToEnd();
    expect(control(text("trade.edge.win-rate")).disabled).toBe(false);
    expect(resetButton().matches(":disabled")).toBe(false);
    // The same engine: the practise panel with the worked steps is still on screen.
    expect(document.querySelector(".hh-practise")).not.toBeNull();
    expect(document.querySelector(".hh-worked")).not.toBeNull();
    expect(buttonWith(text("trade.learn.start"))).toBeNull();
    expect(buttonWith(text("ui.practise.advance"))).not.toBeNull();
    expect(headingShown("trade.learn.finished-title")).toBe(false);
  });

  it("rebuilds the engine on Start after the problem ended", () => {
    renderApp();
    goToPractise();
    runToEnd();
    fireEvent.click(mustButton(text("ui.practise.advance")));
    expect(headingShown("trade.learn.finished-title")).toBe(true);
    expect(document.querySelector(".trade-finish")?.textContent).toContain(text("trade.learn.final-answers"));
    expect(buttonWith(text("trade.learn.start"))).toBeNull();
    fireEvent.click(mustButton(text("trade.learn.practise-again")));
    expect(headingShown("ui.phase.predict.title")).toBe(true);
    expect(document.querySelector(".hh-practise")).toBeNull();
    expect(fieldset().disabled).toBe(true);
  });

  it("rebuilds the engine when a learning input changes after the problem ended", () => {
    renderApp();
    goToPractise();
    runToEnd();
    edit("trade.field.stop", "95");
    expect(learnScreensShown()).toBe(false);
    start();
    expect(headingShown("ui.phase.predict.title")).toBe(true);
  });

  it("keeps the engine when a non-learning input changes", () => {
    renderApp();
    goToPractise();
    runToEnd();
    edit("trade.edge.win-rate", "40");
    expect(document.querySelector(".hh-practise")).not.toBeNull();
  });
});

describe("Learning mode without a position", () => {
  it("disables Start for an invalid position and keeps the language toggle working", () => {
    renderApp();
    edit("trade.field.stop", "");
    const startButton = mustButton(text("trade.learn.start"));
    expect(startButton.disabled).toBe(true);
    expect(document.body.textContent).toContain(text("trade.learn.unavailable"));
    fireEvent.click(startButton);
    expect(learnScreensShown()).toBe(false);
    fireEvent.click(languageButton("bn"));
    expect(document.querySelector(".hh-root")?.getAttribute("lang")).toBe("bn");
    expect(mustButton(text("trade.learn.start", "bn")).disabled).toBe(true);
    expect(document.body.textContent).toContain(text("trade.learn.unavailable", "bn"));
  });

  it("disables Start when Shares is zero", () => {
    renderApp();
    edit("trade.field.account", "50");
    edit("trade.field.shares-override", "");
    expect(document.querySelector(".trade-zero-shares")).not.toBeNull();
    expect(mustButton(text("trade.learn.start")).disabled).toBe(true);
    expect(document.body.textContent).toContain(text("trade.learn.unavailable"));
    fireEvent.click(languageButton("bn"));
    expect(document.querySelector(".hh-root")?.getAttribute("lang")).toBe("bn");
  });

  it("enables Start again when the position becomes valid", () => {
    renderApp();
    edit("trade.field.stop", "");
    expect(mustButton(text("trade.learn.start")).disabled).toBe(true);
    edit("trade.field.stop", "95");
    expect(mustButton(text("trade.learn.start")).disabled).toBe(false);
    expect(document.body.textContent).not.toContain(text("trade.learn.unavailable"));
  });
});
