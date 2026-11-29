// @vitest-environment jsdom
import { StrictMode, useMemo, useReducer } from "react";
import type { Dispatch } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { playCorrect, playSolved, playWarning, playWrong } from "skeleton/tones";
import { analyseTrade } from "../../apps/trade-checker/src/analyse";
import { STATIC_CATALOGUES } from "../../apps/trade-checker/ui/catalogues";
import { formReducer, initialForm } from "../../apps/trade-checker/ui/form-state";
import type { FormAction, FormState } from "../../apps/trade-checker/ui/form-state";
import { toRaw } from "../../apps/trade-checker/ui/read-field";
import { TradeApp } from "../../apps/trade-checker/ui/trade-app";
import { firedIds, hasNewlyFired, useWarningBell } from "../../apps/trade-checker/ui/use-warning-bell";

vi.mock("skeleton/tones", async (importOriginal) => {
  const actual = await importOriginal<typeof import("skeleton/tones")>();
  return {
    ...actual,
    playWrong: vi.fn(),
    playCorrect: vi.fn(),
    playSolved: vi.fn(),
    playWarning: vi.fn(),
  };
});

const bell = (): number => vi.mocked(playWarning).mock.calls.length;
const otherSounds = (): number =>
  vi.mocked(playWrong).mock.calls.length +
  vi.mocked(playCorrect).mock.calls.length +
  vi.mocked(playSolved).mock.calls.length;

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

// Starting example (India stock delivery, account 2000, buy 100, stop 96, target 104, 12 shares):
// all five warnings fire. Working: risk 12 x 4 = 48 = 2.40% of 2000, above 2.
// Position 12 x 100 = 1200 = 60% of 2000, above 50. So risk-of-account and size-of-account fire for the size.
// A huge account (100000000) makes both of those tiny, so exactly those two clear and the other three stay fired.
const HUGE_ACCOUNT = "100000000";
const START_ACCOUNT = "2000";

interface Handle {
  dispatch: Dispatch<FormAction>;
}

function Harness({ handle }: { handle: Handle }): null {
  const [form, dispatchForm] = useReducer(formReducer, undefined, initialForm);
  const analysis = useMemo(() => analyseTrade(toRaw(form)), [form]);
  handle.dispatch = useWarningBell(form, analysis, dispatchForm);
  return null;
}

function mount(strict = false): Handle {
  const handle: Handle = { dispatch: () => undefined };
  render(strict ? <StrictMode><Harness handle={handle} /></StrictMode> : <Harness handle={handle} />);
  return handle;
}

function type(handle: Handle, field: "account" | "sharesOverride", text: string): void {
  act(() => {
    handle.dispatch({ type: "edit", field, text });
  });
}

describe("warning bell: pure helpers", () => {
  it("reads the fired ids of the starting example in WARNING_IDS order", () => {
    const ids = firedIds(analyseTrade(toRaw(initialForm())));
    expect(ids === null ? null : [...ids]).toEqual([
      "risk-of-account",
      "cost-of-target-profit",
      "reward-multiple",
      "size-of-account",
      "cost-of-risk",
    ]);
  });

  it("gives null for an invalid form", () => {
    const form: FormState = { ...initialForm(), account: "abc" };
    expect(firedIds(analyseTrade(toRaw(form)))).toBeNull();
  });

  it("finds a newly fired id only when next holds an id that last lacks", () => {
    expect(hasNewlyFired(new Set(["reward-multiple"]), new Set(["reward-multiple"]))).toBe(false);
    expect(hasNewlyFired(new Set(["reward-multiple"]), new Set())).toBe(false);
    expect(hasNewlyFired(new Set(), new Set(["reward-multiple"]))).toBe(true);
  });
});

describe("warning bell: input path", () => {
  it("rings nothing on load and nothing on a re-render with no new input", () => {
    const handle = mount();
    expect(bell()).toBe(0);
    cleanup();
    const view = render(<Harness handle={handle} />);
    view.rerender(<Harness handle={handle} />);
    expect(bell()).toBe(0);
  });

  it("rings nothing when an edit keeps every warning fired", () => {
    const handle = mount();
    type(handle, "account", "2100");
    expect(bell()).toBe(0);
  });

  it("rings once when a warning that cleared fires again, and not when it clears", () => {
    const handle = mount();
    type(handle, "account", HUGE_ACCOUNT);
    expect(bell()).toBe(0);
    type(handle, "account", START_ACCOUNT);
    expect(bell()).toBe(1);
  });

  it("rings once when several warnings newly fire in one input", () => {
    const handle = mount();
    type(handle, "account", HUGE_ACCOUNT);
    expect(firedIds(analyseTrade(toRaw({ ...initialForm(), account: HUGE_ACCOUNT })))?.size).toBe(3);
    type(handle, "account", START_ACCOUNT);
    // Two ids (risk-of-account and size-of-account) fire at once: one ring.
    expect(bell()).toBe(1);
  });

  it("does not ring again for a warning that stays fired", () => {
    const handle = mount();
    type(handle, "account", HUGE_ACCOUNT);
    type(handle, "account", START_ACCOUNT);
    type(handle, "account", "2050");
    expect(bell()).toBe(1);
  });

  it("rings nothing while retyping through an invalid value", () => {
    const handle = mount();
    type(handle, "account", "");
    type(handle, "account", "2");
    type(handle, "account", "20");
    type(handle, "account", "200");
    type(handle, "account", START_ACCOUNT);
    expect(bell()).toBe(0);
  });

  it("keeps the last ready set through an invalid value, so a cleared warning still rings when it fires again", () => {
    const handle = mount();
    type(handle, "account", HUGE_ACCOUNT);
    type(handle, "account", "");
    expect(bell()).toBe(0);
    type(handle, "account", START_ACCOUNT);
    expect(bell()).toBe(1);
  });

  it("rings nothing for a zero-shares form and keeps the last ready set", () => {
    const zero: FormState = { ...initialForm(), account: "100", sharesOverride: "" };
    expect(analyseTrade(toRaw(zero)).kind).toBe("zero-shares");
    const handle = mount();
    type(handle, "sharesOverride", "");
    const afterOverride = bell();
    type(handle, "account", "100");
    expect(bell()).toBe(afterOverride);
    type(handle, "account", HUGE_ACCOUNT);
    expect(bell()).toBe(afterOverride);
  });

  it("rings nothing on reset and starts the set again from the loaded example", () => {
    const handle = mount();
    type(handle, "account", HUGE_ACCOUNT);
    act(() => {
      handle.dispatch({ type: "reset" });
    });
    expect(bell()).toBe(0);
    // After reset all five fire, so an edit that keeps them fired is silent.
    type(handle, "account", "2100");
    expect(bell()).toBe(0);
  });

  it("rings nothing on a language action or a run-again action", () => {
    const handle = mount();
    type(handle, "account", HUGE_ACCOUNT);
    act(() => {
      handle.dispatch({ type: "language" });
      handle.dispatch({ type: "run-again" });
    });
    expect(bell()).toBe(0);
  });

  it("rings once for one input under strict mode", () => {
    const handle = mount(true);
    type(handle, "account", HUGE_ACCOUNT);
    type(handle, "account", START_ACCOUNT);
    expect(bell()).toBe(1);
  });

  it("changes a threshold input through the same path", () => {
    const handle = mount();
    act(() => {
      handle.dispatch({ type: "edit-threshold", id: "risk-of-account", text: "100" });
    });
    expect(bell()).toBe(0);
    act(() => {
      handle.dispatch({ type: "edit-threshold", id: "risk-of-account", text: "2" });
    });
    expect(bell()).toBe(1);
  });
});

const text = (key: string, language: Language = "en"): string => translate(STATIC_CATALOGUES, key, language);

function control(label: string): HTMLInputElement {
  const found = Array.from(document.querySelectorAll("label"))
    .filter((l) => l.textContent === label)
    .map((l) => document.getElementById(l.htmlFor) as HTMLInputElement);
  expect(found).toHaveLength(1);
  return found[0];
}

function editAccount(value: string): void {
  fireEvent.change(control(text("trade.field.account")), { target: { value } });
}

describe("warning bell: in the Trade app", () => {
  it("rings nothing on load", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    expect(bell()).toBe(0);
  });

  it("rings once when a typed account makes cleared warnings fire again", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    editAccount(HUGE_ACCOUNT);
    expect(bell()).toBe(0);
    editAccount(START_ACCOUNT);
    expect(bell()).toBe(1);
  });

  it("rings nothing on a language switch or a tab switch", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    editAccount(HUGE_ACCOUNT);
    const bn = document.querySelector<HTMLElement>('.hh-language button[lang="bn"]');
    if (bn === null) throw new Error("no language button");
    fireEvent.click(bn);
    for (const key of ["trade.tabs.simulate", "trade.tabs.learn", "trade.tabs.check"]) {
      fireEvent.click(screen.getByRole("tab", { name: text(key, "bn") }));
    }
    expect(bell()).toBe(0);
  });

  it("rings nothing on the reset button", () => {
    render(<TradeApp applyTitle={vi.fn()} />);
    editAccount(HUGE_ACCOUNT);
    fireEvent.click(screen.getByRole("button", { name: text("trade.inputs.more") }));
    fireEvent.click(screen.getByRole("button", { name: text("trade.example.reset") }));
    expect(bell()).toBe(0);
  });

  it("plays the wrong sound once for one wrong learning answer, and nothing else", () => {
    render(
      <StrictMode>
        <TradeApp applyTitle={vi.fn()} />
      </StrictMode>,
    );
    const press = (label: string): void => {
      fireEvent.click(screen.getByRole("button", { name: label }));
    };
    press(text("trade.learn.start"));
    press(text("ui.phase.next"));
    press(text("ui.phase.next"));
    press(text("ui.phase.start-practise"));
    expect(otherSounds()).toBe(0);
    const answer = control(text("ui.practise.answer-label"));
    fireEvent.change(answer, { target: { value: "-5" } });
    const unit = document.querySelector<HTMLSelectElement>(".hh-select");
    if (unit !== null) fireEvent.change(unit, { target: { value: unit.options[1].value } });
    fireEvent.submit(answer.closest("form") as HTMLFormElement);
    expect(vi.mocked(playWrong).mock.calls.length).toBe(1);
    expect(vi.mocked(playCorrect).mock.calls.length).toBe(0);
    expect(vi.mocked(playSolved).mock.calls.length).toBe(0);
    expect(bell()).toBe(0);
  });
});
