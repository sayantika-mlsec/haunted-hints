// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { AppRoot, PractisePanel } from "skeleton/react";
import type { Catalogues, LessonConfig } from "skeleton";
import { makeLesson, makeSteps } from "./fixtures/arithmetic";
import { decimalsFor, makeUiEngine, makeUnitLesson, toPractise, uiAlphabet } from "./fixtures/ui";

afterEach(cleanup);

function entryText(entry: unknown): string {
  return typeof entry === "string" ? entry : (entry as { text: string }).text;
}

function text(catalogues: Catalogues, key: string, lang: "en" | "bn" = "en"): string {
  return entryText(catalogues[lang][key]);
}

function setup(budget = 3) {
  const made = makeUiEngine({ budget });
  const view = () =>
    render(
      <PractisePanel
        engine={made.engine}
        catalogues={made.catalogues}
        lesson={made.lesson}
        decimalsFor={decimalsFor}
      />,
    );
  return { ...made, view };
}

describe("PractisePanel shell", () => {
  test("renders nothing outside practise", () => {
    const { view } = setup();
    const { container } = view();
    expect(container.firstChild).toBeNull();
  });

  test("section content and order", () => {
    const { engine, catalogues, view } = setup();
    toPractise(engine);
    view();
    const section = screen.getByRole("region", { name: text(catalogues, "ui.phase.practise.title") });
    const order = [
      text(catalogues, "ui.phase.practise.title"),
      text(catalogues, "ui.budget.label"),
      text(catalogues, "ui.practise.assumptions"),
      text(catalogues, "fx.p1.assumption"),
      text(catalogues, "ui.practise.givens"),
      text(catalogues, "fx.p1.g1.label"),
      text(catalogues, "ui.practise.step-label"),
      text(catalogues, "fx.s1.prompt"),
    ];
    const content = section.textContent ?? "";
    let last = -1;
    for (const part of order) {
      const at = content.indexOf(part, last + 1);
      expect(at, part).toBeGreaterThan(last);
      last = at;
    }
  });

  test("budget is one text node of the shape label 3 / 3", () => {
    // Budget 3, nothing spent: remaining 3, budget 3 -> "<label> 3 / 3".
    const { engine, catalogues, view } = setup(3);
    toPractise(engine);
    view();
    const label = text(catalogues, "ui.budget.label");
    const of = text(catalogues, "ui.budget.of");
    const node = screen.getByText(`${label} 3 ${of} 3`);
    expect(node.childNodes).toHaveLength(1);
    expect(node.className).toBe("hh-budget");
  });

  test("Given_Value uses decimalsFor and the unit string from config", () => {
    // g1 = 5 with 2 decimals -> "5.00", unit "kg".
    const { engine, catalogues, view } = setup();
    toPractise(engine);
    view();
    const item = screen.getByText(text(catalogues, "fx.p1.g1.label")).closest("li");
    expect(item?.textContent).toBe(`${text(catalogues, "fx.p1.g1.label")} 5.00\u00a0kg`);
  });

  test("step position reads 1 / 3 in English and Bengali with Western digits", () => {
    // Three Steps, first Step: "<label> 1 <of> 3".
    const { engine, catalogues, view } = setup();
    toPractise(engine);
    view();
    for (const lang of ["en", "bn"] as const) {
      act(() => {
        engine.setLanguage(lang);
      });
      const shown = `${text(catalogues, "ui.practise.step-label", lang)} 1 ${text(catalogues, "ui.practise.step-of", lang)} 3`;
      expect(screen.getByText(shown)).toBeTruthy();
    }
  });

  test("a lesson without the current Problem id throws an Error naming the id", () => {
    const { engine, catalogues } = setup();
    toPractise(engine);
    const other: LessonConfig = makeLesson({
      problems: [{ ...makeLesson().problems[0]!, id: "missing-p" }],
    });
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      expect(() =>
        render(
          <PractisePanel engine={engine} catalogues={catalogues} lesson={other} decimalsFor={decimalsFor} />,
        ),
      ).toThrow(/p1/);
    } finally {
      spy.mockRestore();
    }
  });

  test("a lesson whose step count differs from stepStatus throws an Error naming both counts", () => {
    // Engine lesson has 3 Steps (stepStatus length 3). The lesson prop keeps
    // Problem p1 but with 2 Steps, so the check names 3 and 2.
    const { engine, catalogues } = setup();
    toPractise(engine);
    const mismatched = makeLesson({ steps: makeSteps().slice(0, 2) });
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const attempt = () =>
        render(
          <PractisePanel
            engine={engine}
            catalogues={catalogues}
            lesson={mismatched}
            decimalsFor={decimalsFor}
          />,
        );
      expect(attempt).toThrow(Error);
      expect(attempt).toThrow(/\b3\b/);
      expect(attempt).toThrow(/\b2\b/);
    } finally {
      spy.mockRestore();
    }
  });

  test("the prompt h3 has tabIndex -1 and holds focus at start and after the Step changes", () => {
    const { engine, catalogues, view } = setup();
    toPractise(engine);
    view();
    const first = screen.getByText(text(catalogues, "fx.s1.prompt"));
    expect(first.tagName).toBe("H3");
    expect(first.tabIndex).toBe(-1);
    expect(document.activeElement).toBe(first);
    // s1 answered correctly (7777.25 kg), then advance to s2.
    act(() => {
      engine.submit("7777.25", "kg");
    });
    act(() => {
      engine.advance();
    });
    const second = screen.getByText(text(catalogues, "fx.s2.prompt"));
    expect(document.activeElement).toBe(second);
  });

  test("a new Problem shows the new Problem's budget as both numbers", () => {
    // p1 budget 3, p2 budget 4. After p1's three Steps are correct and advanced,
    // the budget reads "<label> 4 <of> 4".
    const base = makeLesson();
    const p1 = { ...base.problems[0]!, budget: 3 };
    const p2 = {
      ...base.problems[0]!,
      id: "p2",
      budget: 4,
      steps: makeSteps().map((s, i) => ({ ...s, id: `t${i + 1}` })),
    };
    const made = makeUiEngine({ lesson: makeLesson({ problems: [p1, p2] }) });
    toPractise(made.engine);
    render(
      <PractisePanel
        engine={made.engine}
        catalogues={made.catalogues}
        lesson={made.lesson}
        decimalsFor={decimalsFor}
      />,
    );
    const label = text(made.catalogues, "ui.budget.label");
    const of = text(made.catalogues, "ui.budget.of");
    expect(screen.getByText(`${label} 3 ${of} 3`)).toBeTruthy();
    for (const [answer, unit] of [
      ["7777.25", "kg"],
      ["12", null],
      ["40", "kg"],
    ] as const) {
      act(() => {
        made.engine.submit(answer, unit);
      });
      act(() => {
        made.engine.advance();
      });
    }
    expect(screen.getByText(`${label} 4 ${of} 4`)).toBeTruthy();
  });
});

const OMEGA = "\u03A9";
// Bengali digits for 40: U+09EA U+09E6.
const BN_FORTY = "\u09EA\u09E6";

function formSetup(opts: { budget?: number; unit?: boolean } = {}) {
  const made = opts.unit === true ? makeUiEngine({ lesson: makeUnitLesson() }) : makeUiEngine({ budget: opts.budget });
  toPractise(made.engine);
  render(
    <PractisePanel
      engine={made.engine}
      catalogues={made.catalogues}
      lesson={made.lesson}
      decimalsFor={decimalsFor}
    />,
  );
  const spy = vi.spyOn(made.engine, "submit");
  const input = () => screen.getByLabelText(text(made.catalogues, "ui.practise.answer-label")) as HTMLInputElement;
  const select = () => screen.getByLabelText(text(made.catalogues, "ui.practise.unit-label")) as HTMLSelectElement;
  const form = () => input().closest("form") as HTMLFormElement;
  const button = () =>
    screen.getByRole("button", { name: text(made.catalogues, "ui.practise.submit") }) as HTMLButtonElement;
  const type = (value: string) => fireEvent.change(input(), { target: { value } });
  const pick = (value: string) => fireEvent.change(select(), { target: { value } });
  return { ...made, spy, input, select, form, button, type, pick };
}

describe("AnswerForm", () => {
  test("input attributes, no type number, labels linked by htmlFor and id", () => {
    const f = formSetup();
    const input = f.input();
    expect(input.type).toBe("text");
    expect(input.getAttribute("inputmode")).toBe("decimal");
    expect(input.getAttribute("autocomplete")).toBe("off");
    expect(input.getAttribute("spellcheck")).toBe("false");
    expect(f.form().querySelector('input[type="number"]')).toBeNull();
    for (const [control, key] of [
      [input, "ui.practise.answer-label"],
      [f.select(), "ui.practise.unit-label"],
    ] as const) {
      const label = screen.getByText(text(f.catalogues, key)) as HTMLLabelElement;
      expect(label.tagName).toBe("LABEL");
      expect(label.htmlFor).toBe(control.id);
      expect(control.id).not.toBe("");
    }
  });

  test("options are the empty option then A, kg, m, O on every Step; O is U+03A9", () => {
    // Config order is O, m, kg, A. Sorted by UTF-16: A, kg, m, O.
    const f = formSetup({ unit: true });
    const expected = ["A", "kg", "m", OMEGA];
    const read = () => Array.from(f.select().options).map((o) => [o.value, o.text]);
    const shape = [
      ["", text(f.catalogues, "ui.practise.unit-placeholder")],
      ...expected.map((u) => [u, u]),
    ];
    expect(read()).toEqual(shape);
    const last = f.select().options[4]!;
    expect(last.text).toBe("\u03A9");
    expect(last.text).not.toBe("\u2126");
    // Same list on Step 2 (after s1 answered and advanced).
    act(() => {
      f.engine.submit("7777.25", OMEGA);
    });
    act(() => {
      f.engine.advance();
    });
    expect(read()).toEqual(shape);
    // The last option is submitted exactly.
    f.pick(OMEGA);
    f.type("1");
    fireEvent.submit(f.form());
    expect(f.spy).toHaveBeenLastCalledWith("1", "\u03A9");
  });

  test("empty option submits null; empty text still submits", () => {
    const f = formSetup();
    fireEvent.submit(f.form());
    expect(f.spy).toHaveBeenCalledTimes(1);
    expect(f.spy).toHaveBeenCalledWith("", null);
  });

  test("form submit and button click each call submit once", () => {
    const f = formSetup();
    f.type("7");
    fireEvent.submit(f.form());
    expect(f.spy).toHaveBeenCalledTimes(1);
    fireEvent.click(f.button());
    expect(f.spy).toHaveBeenCalledTimes(2);
    expect(f.spy).toHaveBeenLastCalledWith("7", null);
  });

  test("text and unit stay after a Wrong_Try and a rejected input, and clear on a new Step", () => {
    // s1 answer 7777.25 kg. "8777.25" kg is wrong (1 try spent); "" is rejected.
    const f = formSetup();
    f.pick("kg");
    f.type("8777.25");
    fireEvent.submit(f.form());
    expect(f.input().value).toBe("8777.25");
    expect(f.select().value).toBe("kg");
    f.type("abc");
    fireEvent.submit(f.form());
    expect(f.input().value).toBe("abc");
    expect(f.select().value).toBe("kg");
    f.type("7777.25");
    fireEvent.submit(f.form());
    act(() => {
      f.engine.advance();
    });
    expect(f.input().value).toBe("");
    expect(f.select().value).toBe("");
  });

  test("Bengali-digit and mixed-digit text reach submit unchanged", () => {
    const f = formSetup();
    const mixed = `1${BN_FORTY}2`;
    f.type(BN_FORTY);
    fireEvent.submit(f.form());
    expect(f.spy).toHaveBeenLastCalledWith(BN_FORTY, null);
    f.type(mixed);
    fireEvent.submit(f.form());
    expect(f.spy).toHaveBeenLastCalledWith(mixed, null);
  });

  test("Bengali digits for 40 are correct on Step 3", () => {
    // Unit lesson: s1 7777.25 O, s2 12 m, s3 40 kg (relative 5%).
    // Reach Step 3: submit s1 correct, advance, submit s2 correct, advance.
    // Then type U+09EA U+09E6 (= 40) with unit kg -> correct.
    const f = formSetup({ unit: true });
    act(() => {
      f.engine.submit("7777.25", OMEGA);
    });
    act(() => {
      f.engine.advance();
    });
    act(() => {
      f.engine.submit("12", "m");
    });
    act(() => {
      f.engine.advance();
    });
    f.pick("kg");
    f.type(BN_FORTY);
    fireEvent.submit(f.form());
    expect(f.engine.getState().answerState).toBe("correct");
  });

  test("inputs and button are disabled in correct and revealed", () => {
    const f = formSetup({ budget: 1 });
    expect(f.input().disabled).toBe(false);
    f.type("7777.25");
    f.pick("kg");
    fireEvent.submit(f.form());
    expect(f.engine.getState().answerState).toBe("correct");
    for (const el of [f.input(), f.select(), f.button()]) expect(el.disabled).toBe(true);
  });

  test("inputs and button are disabled when revealed", () => {
    // Budget 5: four wrong tries reveal the Step by the hint ladder with 1 try left, so the form stays on screen.
    // (At budget 0 the form is not shown at all.)
    const f = formSetup({ budget: 5 });
    for (let i = 0; i < 4; i++) {
      f.type("8777.25");
      f.pick("kg");
      fireEvent.submit(f.form());
    }
    expect(f.engine.getState().answerState).toBe("revealed");
    for (const el of [f.input(), f.select(), f.button()]) expect(el.disabled).toBe(true);
  });
});

describe("FeedbackPanel", () => {
  const live = () => document.querySelector(".hh-feedback") as HTMLElement;

  function sendWrong(f: ReturnType<typeof formSetup>) {
    // s1 answer is 7777.25 kg, tolerance 0.5, so 8777.25 kg is wrong.
    f.type("8777.25");
    f.pick("kg");
    fireEvent.submit(f.form());
  }

  test("feedback null leaves the Live_Region present and empty", () => {
    const f = formSetup();
    expect(f.engine.getState().feedback).toBeNull();
    expect(live().getAttribute("aria-live")).toBe("polite");
    expect(live().getAttribute("aria-atomic")).toBe("true");
    expect(live().childNodes).toHaveLength(0);
  });

  const rejections: [string, string][] = [
    ["empty-input", ""],
    ["not-a-number", "abc"],
    ["out-of-range", "1e999"],
    ["unit-missing", "7777.25"],
  ];
  test.each(rejections)("%s shows its message, budget and hint level unchanged", (reason, entered) => {
    // Budget 5. One wrong try first: budget 4 / 5, hint level 1.
    // The rejected input then changes neither: still "4 / 5" and "Hint level 1".
    const f = formSetup({ budget: 5 });
    sendWrong(f);
    const budget = `${text(f.catalogues, "ui.budget.label")} 4 ${text(f.catalogues, "ui.budget.of")} 5`;
    const level = `${text(f.catalogues, "ui.feedback.hint-level-label")} 1`;
    expect(screen.getByText(budget)).toBeTruthy();
    expect(screen.getByText(level)).toBeTruthy();
    f.type(entered);
    if (reason !== "unit-missing") f.pick("kg");
    else f.pick("");
    fireEvent.submit(f.form());
    const message = screen.getByText(text(f.catalogues, `engine.message.${reason}`));
    expect(live().contains(message)).toBe(true);
    expect(message.previousElementSibling?.textContent).toBe(text(f.catalogues, "ui.feedback.message-label"));
    expect(screen.getByText(budget)).toBeTruthy();
    expect(screen.getByText(level)).toBeTruthy();
  });

  test("unit-mismatch shows its message with the new hint", () => {
    // 7777.25 with unit m on a kg Step: Wrong_Try, budget 5 -> 4, hint level 1.
    // The unit lesson offers more than one unit, so a real mismatch is possible.
    const u = formSetup({ unit: true });
    u.type("7777.25");
    u.pick("m");
    fireEvent.submit(u.form());
    const message = screen.getByText(text(u.catalogues, "engine.message.unit-mismatch"));
    expect(message.previousElementSibling?.textContent).toBe(text(u.catalogues, "ui.feedback.message-label"));
    expect(screen.getByText(text(u.catalogues, "fx.s1.hint1"))).toBeTruthy();
    expect(u.engine.getState().hintLevel).toBe(1);
  });

  test("aria-describedby points at the message while shown and is absent otherwise", () => {
    const f = formSetup();
    expect(f.input().hasAttribute("aria-describedby")).toBe(false);
    f.type("");
    fireEvent.submit(f.form());
    const message = screen.getByText(text(f.catalogues, "engine.message.empty-input")).closest("p") as HTMLElement;
    expect(f.input().getAttribute("aria-describedby")).toBe(message.id);
    // A plain Wrong_Try has no message, so the attribute is removed.
    f.type("8777.25");
    f.pick("kg");
    fireEvent.submit(f.form());
    expect(f.input().hasAttribute("aria-describedby")).toBe(false);
  });

  test("a matched Misconception_Check shows name and reason in separate elements with the hint", () => {
    // 100 kg matches s1-m1. Wrong_Try 1: hint level 1.
    const f = formSetup();
    f.type("100");
    f.pick("kg");
    fireEvent.submit(f.form());
    const name = screen.getByText(text(f.catalogues, "fx.s1.m1.name"));
    const reason = screen.getByText(text(f.catalogues, "fx.s1.m1.reason"));
    expect(name).not.toBe(reason);
    expect(name.contains(reason)).toBe(false);
    expect(name.previousElementSibling?.textContent).toBe(text(f.catalogues, "ui.feedback.misconception-label"));
    expect(screen.getByText(text(f.catalogues, "fx.s1.hint1"))).toBeTruthy();
  });

  test("hint texts for levels 1, 2, 3 appear in turn", () => {
    // Budget 5: Wrong_Tries 1, 2, 3 show hint1, hint2, hint3 with levels 1, 2, 3.
    const f = formSetup({ budget: 5 });
    for (const n of [1, 2, 3]) {
      sendWrong(f);
      const hint = screen.getByText(text(f.catalogues, `fx.s1.hint${n}`));
      const label = hint.previousElementSibling;
      expect(label?.textContent).toBe(text(f.catalogues, "ui.feedback.hint-label"));
      expect(label?.previousElementSibling?.textContent).toBe(
        `${text(f.catalogues, "ui.feedback.hint-level-label")} ${n}`,
      );
      expect(hint.nextElementSibling).toBeNull();
      if (n > 1) {
        // Hints 1..n are all shown, in order.
        const shown = [1, 2, 3].slice(0, n).map((k) => screen.getByText(text(f.catalogues, `fx.s1.hint${k}`)));
        for (let k = 1; k < shown.length; k++) {
          expect(shown[k - 1]!.compareDocumentPosition(shown[k]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        }
      }
    }
  });

  test("a language switch re-renders each part with no extra submit call", () => {
    // Misconception match at level 1, then en -> bn. Submit count stays 1.
    const f = formSetup();
    f.type("100");
    f.pick("kg");
    fireEvent.submit(f.form());
    expect(f.spy).toHaveBeenCalledTimes(1);
    act(() => {
      f.engine.setLanguage("bn");
    });
    for (const key of [
      "fx.s1.hint1",
      "fx.s1.m1.name",
      "fx.s1.m1.reason",
      "ui.feedback.hint-label",
      "ui.feedback.misconception-label",
    ]) {
      expect(screen.getByText(text(f.catalogues, key, "bn")), key).toBeTruthy();
    }
    expect(screen.queryByText(text(f.catalogues, "fx.s1.m1.name", "en"))).toBeNull();
    expect(f.spy).toHaveBeenCalledTimes(1);
  });
});

describe("Revealed steps, result and Advance", () => {
  const BAD = "8777.25"; // s1 answer is 7777.25 kg, tolerance 0.5, so this is wrong.

  function panel(budget: number) {
    const made = makeUiEngine({ budget });
    toPractise(made.engine);
    render(
      <PractisePanel
        engine={made.engine}
        catalogues={made.catalogues}
        lesson={made.lesson}
        decimalsFor={decimalsFor}
      />,
    );
    const t = (key: string, lang: "en" | "bn" = "en") => text(made.catalogues, key, lang);
    const wrong = () =>
      act(() => {
        made.engine.submit(BAD, "kg");
      });
    const budgetText = (left: number, total: number) =>
      `${t("ui.budget.label")} ${left} ${t("ui.budget.of")} ${total}`;
    const advanceButton = () => screen.queryByRole("button", { name: t("ui.practise.advance") });
    const result = () => document.querySelector(".hh-result") as HTMLElement;
    return { ...made, t, wrong, budgetText, advanceButton, result };
  }

  test("Budget 3: hint 1, hint 2, then s1 revealed with s2 and s3 in the worked list", () => {
    // Budget 3 on s1. Wrong 1: hint 1, 3 - 1 = 2 left -> "2 / 3".
    // Wrong 2: hint 2, 1 left -> "1 / 3".
    // Wrong 3: budget 0 -> s1 solution shown, s2 and s3 revealed with prompts, "0 / 3".
    const p = panel(3);
    p.wrong();
    expect(screen.getByText(p.t("fx.s1.hint1"))).toBeTruthy();
    expect(screen.getByText(p.budgetText(2, 3))).toBeTruthy();
    p.wrong();
    expect(screen.getByText(p.t("fx.s1.hint2"))).toBeTruthy();
    expect(screen.getByText(p.budgetText(1, 3))).toBeTruthy();
    expect(p.advanceButton()).toBeNull();
    p.wrong();
    expect(screen.getByText(p.budgetText(0, 3))).toBeTruthy();
    expect(p.advanceButton()).not.toBeNull();
    // Budget 0: s1, s2 and s3 all sit in the one worked list, each prompt before its solution, each solution once.
    const list = document.querySelector(".hh-worked") as HTMLElement;
    for (const id of ["s1", "s2", "s3"]) {
      const prompt = within(list).getByText(p.t(`fx.${id}.prompt`));
      const solution = within(list).getByText(p.t(`fx.${id}.solution`));
      expect(prompt.compareDocumentPosition(solution) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(screen.getAllByText(p.t(`fx.${id}.solution`))).toHaveLength(1);
    }
  });

  test("budget 0 shows one notice above one list of every revealed step, in step order", () => {
    // Budget 3, three wrong tries on s1: budget 0. Notice once, then s1, s2, s3 in one list.
    // No separate current-step box: no prompt heading, no result box, no step position line.
    const p = panel(3);
    p.wrong();
    expect(screen.queryByText(p.t("ui.practise.no-tries-notice"))).toBeNull();
    p.wrong();
    p.wrong();
    const notice = screen.getByText(p.t("ui.practise.no-tries-notice"));
    expect(notice.textContent).toBe("No tries left. The remaining steps are shown below.");
    const list = document.querySelector(".hh-worked") as HTMLElement;
    expect(notice.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const items = Array.from(list.querySelectorAll("li"));
    expect(items).toHaveLength(3);
    ["s1", "s2", "s3"].forEach((id, i) => {
      expect(items[i]!.textContent).toContain(p.t(`fx.${id}.solution`));
    });
    // The notice is the only content of the live region: no separate box for the current step.
    expect(p.result().textContent).toBe(p.t("ui.practise.no-tries-notice"));
    expect(p.result().querySelector(".hh-revealed")).toBeNull();
    expect(document.querySelector(".hh-prompt")).toBeNull();
    expect(document.querySelector(".hh-step-position")).toBeNull();
    expect(p.advanceButton()).not.toBeNull();
  });
  test("every revealed step box carries a Step n / total label", () => {
    // Budget 3 exhausted: three boxes in one list, labelled "Step 1 / 3", "Step 2 / 3", "Step 3 / 3".
    const p = panel(3);
    for (let i = 0; i < 3; i++) p.wrong();
    const label = (n: number) => `${p.t("ui.practise.step-label")} ${n} ${p.t("ui.practise.step-of")} 3`;
    const labels = Array.from(document.querySelectorAll(".hh-worked .hh-revealed__step")).map((n) => n.textContent);
    expect(labels).toEqual([label(1), label(2), label(3)]);
    cleanup();
    // Budget 5: four wrong tries reveal only s1 by the hint ladder. The current box keeps its layout and gets the label.
    const q = panel(5);
    for (let i = 0; i < 4; i++) q.wrong();
    expect(document.querySelector(".hh-step-position")).not.toBeNull();
    expect(document.querySelector(".hh-result .hh-revealed__step")?.textContent).toBe(
      `${q.t("ui.practise.step-label")} 1 ${q.t("ui.practise.step-of")} 3`,
    );
    expect(document.querySelector(".hh-worked")).toBeNull();
  });
  test("Budget 5: s2 revealed after advance leaves s1 and s3 in the worked list", () => {
    // Four wrong tries on s1: hints 1, 2, 3, then reveal; 5 - 4 = 1 left -> "1 / 5".
    // advance: s2 shows "1 / 5" and no hint. One more wrong: 0 left -> "0 / 5".
    // s2 and s3 are revealed; the list holds s1 and s3 with prompts.
    const p = panel(5);
    for (let i = 0; i < 4; i++) p.wrong();
    expect(screen.getByText(p.budgetText(1, 5))).toBeTruthy();
    act(() => {
      p.engine.advance();
    });
    expect(screen.getByText(p.budgetText(1, 5))).toBeTruthy();
    expect(document.querySelector(".hh-feedback__hint")).toBeNull();
    act(() => {
      p.engine.submit("99", null);
    });
    expect(screen.getByText(p.budgetText(0, 5))).toBeTruthy();
    // Budget 0: the one worked list holds s1, s2 and s3 in step order, each solution once.
    const list = document.querySelector(".hh-worked") as HTMLElement;
    const items = Array.from(list.querySelectorAll("li"));
    expect(items).toHaveLength(3);
    ["s1", "s2", "s3"].forEach((id, i) => {
      expect(within(items[i]!).getByText(p.t(`fx.${id}.prompt`))).toBeTruthy();
      expect(within(items[i]!).getByText(p.t(`fx.${id}.solution`))).toBeTruthy();
    });
    expect(screen.getAllByText(p.t("fx.s2.solution"))).toHaveLength(1);
  });

  test("correct shows the check icon and text in the Live_Region and no revealed content", () => {
    const p = panel(3);
    act(() => {
      p.engine.submit("7777.25", "kg");
    });
    expect(p.result().getAttribute("aria-live")).toBe("polite");
    expect(p.result().textContent).toContain("\u2713");
    expect(p.result().textContent).toContain(p.t("ui.practise.step-correct"));
    expect(screen.queryByText(p.t("fx.s1.solution"))).toBeNull();
    expect(screen.queryByText(p.t("ui.practise.step-revealed"))).toBeNull();
    expect(document.querySelector(".hh-worked")).toBeNull();
  });

  test("pending and wrong show no solution, no answer number and no Advance button", () => {
    const p = panel(3);
    expect(p.result().childNodes).toHaveLength(0);
    for (const _ of [0, 1]) {
      expect(screen.queryByText(p.t("fx.s1.solution"))).toBeNull();
      expect(document.body.textContent).not.toContain("7777.25");
      expect(p.advanceButton()).toBeNull();
      p.wrong();
    }
  });

  test("revealed shows solution, answer label and the number with decimalsFor decimals", () => {
    // Budget 1: one wrong try reveals s1; decimalsFor("s1") = 2 -> "7777.25 kg".
    // Budget 0, so s1 is the first box of the worked list.
    const p = panel(1);
    p.wrong();
    const first = document.querySelector(".hh-worked li") as HTMLElement;
    expect(within(first).getByText(p.t("fx.s1.solution"))).toBeTruthy();
    expect(within(first).getByText(p.t("ui.practise.answer-is"))).toBeTruthy();
    expect(first.textContent).toContain("7777.25");
    expect(first.textContent).toContain("kg");
  });

  test("worked list heading is absent when only the current Step is revealed", () => {
    // Budget 5, s3 reached by advancing: s1 and s2 answered correctly (solved, not revealed).
    // Four wrong tries on s3 reveal it by the hint ladder with 5 - 4 = 1 try left, so the budget-0 list is not used.
    const made = makeUiEngine({ budget: 5 });
    toPractise(made.engine);
    render(
      <PractisePanel
        engine={made.engine}
        catalogues={made.catalogues}
        lesson={made.lesson}
        decimalsFor={decimalsFor}
      />,
    );
    for (const [answer, unit] of [
      ["7777.25", "kg"],
      ["12", null],
    ] as const) {
      act(() => {
        made.engine.submit(answer, unit);
      });
      act(() => {
        made.engine.advance();
      });
    }
    for (let i = 0; i < 4; i++) {
      act(() => {
        made.engine.submit("1", "kg");
      });
    }
    expect(made.engine.getState().answerState).toBe("revealed");
    expect(made.engine.getState().budgetRemaining).toBe(1);
    expect(screen.queryByText(text(made.catalogues, "ui.practise.worked-steps"))).toBeNull();
    // The current Step is shown once, in the result, not repeated in a list.
    expect(screen.getAllByText(text(made.catalogues, "fx.s3.solution"))).toHaveLength(1);
  });

  test("advance is called once per click and an error result shows no message", () => {
    const p = panel(3);
    act(() => {
      p.engine.submit("7777.25", "kg");
    });
    // The stubbed advance returns an error result and changes nothing.
    // The panel adds no message of its own.
    const spy = vi
      .spyOn(p.engine, "advance")
      .mockReturnValue({ ok: false, code: "invalid-command" } as never);
    const before = document.body.textContent;
    fireEvent.click(p.advanceButton() as HTMLElement);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(document.body.textContent).toBe(before);
  });

  test("focus is on Advance after a correct answer and a reveal, and on the prompt after advance", () => {
    const p = panel(1);
    act(() => {
      p.engine.submit("7777.25", "kg");
    });
    expect(document.activeElement).toBe(p.advanceButton());
    act(() => {
      p.engine.advance();
    });
    expect(document.activeElement).toBe(screen.getByText(p.t("fx.s2.prompt")));
    act(() => {
      p.engine.submit("99", null);
    });
    expect(p.engine.getState().answerState).toBe("revealed");
    expect(document.activeElement).toBe(p.advanceButton());
  });

  test("the revealed display re-renders in the other language with no extra submit", () => {
    const p = panel(1);
    p.wrong();
    const spy = vi.spyOn(p.engine, "submit");
    act(() => {
      p.engine.setLanguage("bn");
    });
    expect(screen.getByText(p.t("fx.s1.solution", "bn"))).toBeTruthy();
    expect(screen.getAllByText(p.t("ui.practise.answer-is", "bn")).length).toBeGreaterThan(0);
    expect(screen.queryByText(p.t("fx.s1.solution", "en"))).toBeNull();
    expect(spy).not.toHaveBeenCalled();
  });
});

describe("Feature: shared-ui, Property 4: Submit receives the text exactly as typed", () => {
  // Hand-worked: 8 typed texts x 5 unit choices (empty option, A, kg, m, Ω) = 40 pairs.
  // Each pair gets a fresh render and engine, so the spy count is exactly 1.
  // Expected call: (typed text unchanged, option string, or null for the empty option).
  // Example: "1e3" with "kg" -> submit("1e3", "kg"); "  7  " with "" -> submit("  7  ", null).
  const typedTexts = [
    "",
    "  7  ",
    BN_FORTY,
    `1${BN_FORTY}2`,
    "1e3",
    "-",
    "7".repeat(200),
    " \u09E7 ",
  ];
  const choices = ["", "A", "kg", "m", OMEGA];

  test("every typed text and unit option reaches submit once, unchanged", () => {
    // Validates: Requirements 4.3, 10.6, 10.10, 10.11, 16.4, 18.10
    for (const typed of typedTexts) {
      for (const choice of choices) {
        cleanup();
        const f = formSetup({ unit: true });
        const options = Array.from(f.select().options).map((o) => o.value);
        expect(options).toContain(choice);
        f.type(typed);
        f.pick(choice);
        fireEvent.submit(f.form());
        expect(f.spy).toHaveBeenCalledTimes(1);
        const call = f.spy.mock.calls[0]!;
        expect(call[0] === typed).toBe(true);
        expect(call[1]).toBe(choice === "" ? null : choice);
      }
    }
  });
});

describe("Feature: shared-ui, Property 5: The Practise_Panel mirrors the snapshot", () => {
  // Hand-worked, Budget 3, sequence [submit wrong value, submit wrong value]:
  //   after 1: budget 3 - 1 = 2 -> "<label> 2 <of> 3", hint level 1, no message.
  //   after 2: budget 1 -> "<label> 1 <of> 3", hint level 2.
  // Sequence [submit "", submit correct] on Budget 5:
  //   after 1: rejected (empty-input): budget "5 / 5", hint level 0 (no hint element), message shown.
  //   after 2: correct: budget still "5 / 5", input, unit and submit disabled, Advance present.
  // Sequence [advance, setLanguage bn]: advance on a pending Step is an error and changes
  // nothing; then root lang is "bn" and the budget label is the Bengali text.
  // Each of the 7 x 7 = 49 sequences runs on Budget 3 and Budget 5 -> 98 sequences.
  const BENGALI_DIGITS = /[\u09E6-\u09EF]/;

  function checkPanel(
    made: ReturnType<typeof makeUiEngine>,
    root: HTMLElement,
    label: string,
  ): void {
    const state = made.engine.getState();
    const lang = state.language;
    const tt = (key: string) => text(made.catalogues, key, lang);
    expect(state.phase, label).toBe("practise");
    expect(root.querySelector(".hh-root")?.getAttribute("lang"), label).toBe(lang);
    const body = root.textContent ?? "";
    expect(BENGALI_DIGITS.test(body), `${label}: Western digits only`).toBe(false);

    const budget = `${tt("ui.budget.label")} ${state.budgetRemaining} ${tt("ui.budget.of")} ${state.budget}`;
    expect(root.querySelector(".hh-budget")?.textContent, label).toBe(budget);

    const position = `${tt("ui.practise.step-label")} ${(state.stepIndex ?? -1) + 1} ${tt("ui.practise.step-of")} ${state.stepStatus.length}`;
    expect(root.querySelector(".hh-step-position")?.textContent, label).toBe(position);

    const level = root.querySelector(".hh-feedback__level");
    if (state.feedback?.hintKey) {
      expect(level?.textContent, label).toBe(`${tt("ui.feedback.hint-level-label")} ${state.hintLevel}`);
    } else {
      expect(level, label).toBeNull();
    }

    const message = root.querySelector(".hh-feedback__message");
    if (state.feedback?.messageKey) {
      expect(message?.querySelector(".hh-feedback__text")?.textContent, label).toBe(
        tt(state.feedback.messageKey),
      );
    } else {
      expect(message, label).toBeNull();
    }

    const locked = state.answerState === "correct" || state.answerState === "revealed";
    const input = root.querySelector("input.hh-input") as HTMLInputElement;
    const select = root.querySelector("select.hh-select") as HTMLSelectElement;
    const submit = root.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(input.disabled, label).toBe(locked);
    expect(select.disabled, label).toBe(locked);
    expect(submit.disabled, label).toBe(locked);
    const advance = Array.from(root.querySelectorAll("button")).filter(
      (b) => b.textContent === tt("ui.practise.advance"),
    );
    expect(advance.length, label).toBe(locked ? 1 : 0);
  }

  test("all 98 two-command sequences keep the panel equal to the snapshot", () => {
    // Validates: Requirements 4.4, 9.6, 10.12, 11.2, 11.3, 11.8, 12.1, 12.2, 12.3, 13.4, 13.5, 16.2, 16.3
    let sequences = 0;
    for (const budget of [3, 5]) {
      const probe = makeUiEngine({ budget });
      toPractise(probe.engine);
      const size = uiAlphabet(probe.engine.getState(), probe.lesson).length;
      expect(size).toBe(7);
      for (let i = 0; i < size; i++) {
        for (let j = 0; j < size; j++) {
          cleanup();
          const made = makeUiEngine({ budget });
          toPractise(made.engine);
          const view = render(
            <AppRoot engine={made.engine}>
              <PractisePanel
                engine={made.engine}
                catalogues={made.catalogues}
                lesson={made.lesson}
                decimalsFor={decimalsFor}
              />
            </AppRoot>,
          );
          sequences++;
          const picks = [i, j];
          for (let n = 0; n < 2; n++) {
            const alphabet = uiAlphabet(made.engine.getState(), made.lesson);
            const command = alphabet[picks[n]!]!;
            const beforeBudget = view.container.querySelector(".hh-budget")?.textContent;
            const beforeLevel = view.container.querySelector(".hh-feedback__level")?.textContent ?? null;
            const beforeState = made.engine.getState();
            let rejected = false;
            act(() => {
              if (command.type === "submit") {
                const r = made.engine.submit(command.text, command.unit);
                rejected = r.ok && "answer" in r && r.answer?.kind === "rejected";
              } else if (command.type === "advance") {
                made.engine.advance();
              } else if (command.type === "setLanguage") {
                made.engine.setLanguage(command.language);
              }
            });
            const label = `budget ${budget} seq [${i},${j}] after command ${n + 1} (${JSON.stringify(command)})`;
            checkPanel(made, view.container, label);
            if (rejected) {
              const after = made.engine.getState();
              expect(after.budgetRemaining, label).toBe(beforeState.budgetRemaining);
              expect(after.hintLevel, label).toBe(beforeState.hintLevel);
              if (command.type === "submit" && beforeState.language === after.language) {
                expect(view.container.querySelector(".hh-budget")?.textContent, label).toBe(beforeBudget);
                // A rejected input shows the current hint again, so the level text is unchanged.
                const level = view.container.querySelector(".hh-feedback__level")?.textContent ?? null;
                if ((beforeState.hintLevel ?? 0) > 0) expect(level, label).toBe(beforeLevel);
              }
            }
          }
        }
      }
    }
    expect(sequences).toBe(98);
  });
});

describe("Feature: shared-ui, Property 6: Solution text is shown exactly when its Step is revealed", () => {
  // Hand-worked, Budgets 1, 2, 3 and 5, 7 x 7 = 49 sequences each -> 196 sequences.
  // Budget 1: one wrong try reveals the Step (and the rest), so reveals are reached in 2 commands.
  // Step ids are s1, s2, s3, so stepStatus[i] maps to the keys fx.s<i+1>.prompt and fx.s<i+1>.solution.
  // Example, state stepStatus = [pending, pending, pending], answerState pending:
  //   every solution count is 0 and "7777.25" is absent (Step 1 is not revealed).
  // Example, stepStatus = [revealed, revealed, revealed], current Step 1 revealed:
  //   each solution appears 1 time, s1 prompt 1 time (heading), s2 and s3 prompts in worked items
  //   before their solutions, and "7777.25" is present.
  function count(haystack: string, needle: string): number {
    return haystack.split(needle).length - 1;
  }

  const ran = { revealedSolution: 0, workedList: 0, answerPresent: 0 };

  function checkSolutions(made: ReturnType<typeof makeUiEngine>, root: HTMLElement, label: string): void {
    const state = made.engine.getState();
    const tt = (key: string) => text(made.catalogues, key, state.language);
    const body = root.textContent ?? "";
    const items = Array.from(root.querySelectorAll(".hh-worked > *"));
    state.stepStatus.forEach((status, i) => {
      const id = `s${i + 1}`;
      const solution = tt(`fx.${id}.solution`);
      const prompt = tt(`fx.${id}.prompt`);
      expect(count(body, solution), `${label}: solution ${id}`).toBe(status === "revealed" ? 1 : 0);
      if (status === "revealed") ran.revealedSolution++;
      if (i === state.stepIndex) {
        expect(count(body, prompt), `${label}: current prompt ${id}`).toBe(1);
      } else if (status === "revealed") {
        const item = items.find((el) => (el.textContent ?? "").includes(solution));
        expect(item, `${label}: worked item ${id}`).toBeTruthy();
        const itemText = item!.textContent ?? "";
        expect(count(itemText, prompt), `${label}: worked prompt ${id}`).toBe(1);
        expect(itemText.indexOf(prompt), label).toBeLessThan(itemText.indexOf(solution));
        ran.workedList++;
      }
    });
    expect(body.includes("7777.25"), `${label}: answer number`).toBe(state.stepStatus[0] === "revealed");
    if (state.stepStatus[0] === "revealed") ran.answerPresent++;
    if (state.answerState === "pending" || state.answerState === "wrong") {
      const current = `s${(state.stepIndex ?? 0) + 1}`;
      expect(body.includes(tt(`fx.${current}.solution`)), `${label}: current solution hidden`).toBe(false);
    }
  }

  test("all 196 two-command sequences show solutions exactly for revealed Steps", () => {
    // Validates: Requirements 9.7, 11.10, 13.2, 13.3, 13.6, 18.12
    let sequences = 0;
    ran.revealedSolution = 0;
    ran.workedList = 0;
    ran.answerPresent = 0;
    for (const budget of [1, 2, 3, 5]) {
      const probe = makeUiEngine({ budget });
      toPractise(probe.engine);
      const size = uiAlphabet(probe.engine.getState(), probe.lesson).length;
      expect(size).toBe(7);
      for (let i = 0; i < size; i++) {
        for (let j = 0; j < size; j++) {
          cleanup();
          const made = makeUiEngine({ budget });
          toPractise(made.engine);
          const view = render(
            <AppRoot engine={made.engine}>
              <PractisePanel
                engine={made.engine}
                catalogues={made.catalogues}
                lesson={made.lesson}
                decimalsFor={decimalsFor}
              />
            </AppRoot>,
          );
          sequences++;
          const picks = [i, j];
          for (let n = 0; n < 2; n++) {
            const command = uiAlphabet(made.engine.getState(), made.lesson)[picks[n]!]!;
            act(() => {
              if (command.type === "submit") made.engine.submit(command.text, command.unit);
              else if (command.type === "advance") made.engine.advance();
              else if (command.type === "setLanguage") made.engine.setLanguage(command.language);
            });
            checkSolutions(
              made,
              view.container,
              `budget ${budget} seq [${i},${j}] after command ${n + 1} (${JSON.stringify(command)})`,
            );
          }
        }
      }
    }
    expect(sequences).toBe(196);
    // The property must not pass without testing reveals.
    expect(ran.revealedSolution).toBeGreaterThan(0);
    expect(ran.workedList).toBeGreaterThan(0);
    expect(ran.answerPresent).toBeGreaterThan(0);
  });
});
