// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AppRoot, LanguageToggle, PractisePanel } from "skeleton/react";
import { decimalsFor, makeUiEngine, toPractise, uiAlphabet } from "./fixtures/ui";

afterEach(cleanup);

function entryText(entry: unknown): string {
  return typeof entry === "string" ? entry : (entry as { text: string }).text;
}

function setup(language: "en" | "bn" = "en") {
  const ui = makeUiEngine({ language });
  const view = render(
    <AppRoot engine={ui.engine}>
      <LanguageToggle engine={ui.engine} catalogues={ui.catalogues} />
    </AppRoot>,
  );
  return { ...ui, view };
}

describe("LanguageToggle", () => {
  test("the group is labelled with ui.language.group", () => {
    const { catalogues } = setup();
    const group = screen.getByRole("group");
    expect(group.getAttribute("aria-label")).toBe(entryText(catalogues.en["ui.language.group"]));
  });

  test("there are exactly two buttons, with lang en and bn", () => {
    setup();
    const buttons = screen.getAllByRole("button");
    expect(buttons.map((b) => b.getAttribute("lang"))).toEqual(["en", "bn"]);
  });

  test("clicking the bn button calls setLanguage once with bn", () => {
    const { engine } = setup();
    const spy = vi.spyOn(engine, "setLanguage");
    fireEvent.click(screen.getAllByRole("button")[1] as HTMLElement);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith("bn");
  });

  test("clicking the en button calls setLanguage once with en", () => {
    const { engine } = setup("bn");
    const spy = vi.spyOn(engine, "setLanguage");
    fireEvent.click(screen.getAllByRole("button")[0] as HTMLElement);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith("en");
  });

  test("clicking the active button still calls setLanguage once", () => {
    const { engine } = setup("en");
    const spy = vi.spyOn(engine, "setLanguage");
    fireEvent.click(screen.getAllByRole("button")[0] as HTMLElement);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  test("aria-pressed is true/false for en and swaps after the switch", () => {
    setup("en");
    const pressed = () => screen.getAllByRole("button").map((b) => b.getAttribute("aria-pressed"));
    // en active: [true, false]; after switching to bn: [false, true].
    expect(pressed()).toEqual(["true", "false"]);
    fireEvent.click(screen.getAllByRole("button")[1] as HTMLElement);
    expect(pressed()).toEqual(["false", "true"]);
  });

  test("active button is primary with the --active class; the other is secondary", () => {
    setup("en");
    const [en, bn] = screen.getAllByRole("button") as HTMLElement[];
    expect(en?.className).toBe("hh-button hh-button--primary hh-language__button hh-language__button--active");
    expect(bn?.className).toBe("hh-button hh-button--secondary hh-language__button");
  });

  test("the check icon is aria-hidden and sits next to the label text", () => {
    const { catalogues } = setup("en");
    const active = screen.getAllByRole("button")[0] as HTMLElement;
    const icon = active.querySelector(".hh-icon");
    expect(icon).not.toBeNull();
    expect(icon?.getAttribute("aria-hidden")).toBe("true");
    expect(icon?.nextElementSibling?.textContent).toBe(entryText(catalogues.en["ui.language.en"]));
    const inactive = screen.getAllByRole("button")[1] as HTMLElement;
    expect(inactive.querySelector(".hh-icon")).toBeNull();
  });

  test("lang on .hh-root changes in the same render as the labels", () => {
    const { catalogues, view } = setup("en");
    const root = view.container.querySelector(".hh-root") as HTMLElement;
    expect(root.getAttribute("lang")).toBe("en");
    expect(screen.getByRole("group").getAttribute("aria-label")).toBe(entryText(catalogues.en["ui.language.group"]));
    fireEvent.click(screen.getAllByRole("button")[1] as HTMLElement);
    // After one click both the attribute and the label are already in bn.
    expect(root.getAttribute("lang")).toBe("bn");
    expect(screen.getByRole("group").getAttribute("aria-label")).toBe(entryText(catalogues.bn["ui.language.group"]));
  });

  test("a language change from outside updates lang and the pressed state", () => {
    const { engine, view } = setup("en");
    act(() => {
      engine.setLanguage("bn");
    });
    expect((view.container.querySelector(".hh-root") as HTMLElement).getAttribute("lang")).toBe("bn");
    expect(screen.getAllByRole("button")[1]?.getAttribute("aria-pressed")).toBe("true");
  });

  test("other State fields are unchanged after the switch", () => {
    const { engine } = setup("en");
    // Before: { language: "en", phase: "predict", ...rest }.
    // After:  { language: "bn", phase: "predict", ...rest } (only language differs).
    const before = engine.getState();
    fireEvent.click(screen.getAllByRole("button")[1] as HTMLElement);
    const after = engine.getState();
    expect(after.language).toBe("bn");
    expect({ ...after, language: "en" }).toEqual(before);
  });

  test("every label comes from the catalogue in both languages", () => {
    const { catalogues } = setup("en");
    const texts = () => screen.getAllByRole("button").map((b) => b.textContent?.replace("\u2713", ""));
    // English: en button "English" (with check), bn button "বাংলা" (from the catalogue).
    expect(texts()).toEqual([
      entryText(catalogues.en["ui.language.en"]),
      entryText(catalogues.en["ui.language.bn"]),
    ]);
    fireEvent.click(screen.getAllByRole("button")[1] as HTMLElement);
    expect(texts()).toEqual([
      entryText(catalogues.bn["ui.language.en"]),
      entryText(catalogues.bn["ui.language.bn"]),
    ]);
  });
});

describe("Feature: shared-ui, Property 8: A Language switch changes text only", () => {
  // Hand-worked, Budget 3, sequence [submit wrong value, advance], language en:
  //   after 1: budget 2 -> "Budget 2 of 3" (en) and "Budget 2 of 3" in bn labels: digit runs ["2","3"] both ways.
  //   Hint 1 is shown; the hint text is "English text for <hintKey>" and becomes
  //   "Bengali text for <hintKey>". Only letters change, so digit runs, tags,
  //   disabled and aria-pressed are the same, except aria-pressed on the two toggle
  //   buttons, which swap together with the language and so are compared by position
  //   after mapping (en pressed <-> bn pressed): see pressedFor below.
  // Each of the 7 x 7 = 49 sequences runs on Budgets 1, 2, 3 and 5 -> 196 sequences.
  // Budget 1 reveals a Step after one wrong submit, so the revealed-Step check runs.
  function digitRuns(root: HTMLElement): string[] {
    return (root.textContent ?? "").match(/[0-9]+/g) ?? [];
  }

  function structure(root: HTMLElement): string[] {
    // The toggle's own check icon moves to the newly active button, so only its buttons are compared.
    const all = Array.from(root.querySelectorAll("*")).filter((el) => el.closest(".hh-language") === null || el.tagName === "BUTTON");
    return all.map((el) => {
      const toggle = el.closest(".hh-language") !== null && el.hasAttribute("aria-pressed");
      return [
        el.tagName,
        el.hasAttribute("disabled") ? "disabled" : "-",
        // The toggle's pressed state follows the Language by design (R7.6); the
        // other aria-pressed attributes must not change.
        toggle ? "toggle" : (el.getAttribute("aria-pressed") ?? "-"),
      ].join("|");
    });
  }

  function pressed(root: HTMLElement): (string | null)[] {
    return Array.from(root.querySelectorAll(".hh-language button")).map((b) => b.getAttribute("aria-pressed"));
  }

  test("all 196 two-command sequences: a switch changes text only", () => {
    // Validates: Requirements 7.6, 11.9, 18.13
    let sequences = 0;
    let switches = 0;
    let revealedChecks = 0;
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
              <LanguageToggle engine={made.engine} catalogues={made.catalogues} />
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
            const label = `budget ${budget} seq [${i},${j}] after command ${n + 1} (${JSON.stringify(command)})`;
            const before = made.engine.getState();
            if (before.phase !== "practise") continue;
            const root = view.container;
            const digitsBefore = digitRuns(root);
            const structureBefore = structure(root);
            const pressedBefore = pressed(root);
            const other = before.language === "en" ? "bn" : "en";
            const submitSpy = vi.spyOn(made.engine, "submit");
            act(() => {
              made.engine.setLanguage(other);
            });
            switches++;
            expect(submitSpy, label).toHaveBeenCalledTimes(0);
            submitSpy.mockRestore();
            expect(root.querySelector(".hh-root")?.getAttribute("lang"), label).toBe(other);
            expect(digitRuns(root), label).toEqual(digitsBefore);
            expect(structure(root), label).toEqual(structureBefore);
            // The toggle's pressed values swap: en/bn -> bn/en.
            expect(pressed(root), label).toEqual([...pressedBefore].reverse());

            const after = made.engine.getState();
            const tt = (key: string) => entryText(made.catalogues[other][key]);
            const feedback = root.querySelector(".hh-feedback")?.textContent ?? "";
            const fb = after.feedback;
            for (const key of [fb?.messageKey, fb?.hintKey, fb?.misconception?.nameKey, fb?.misconception?.reasonKey]) {
              if (key) expect(feedback.includes(tt(key)), `${label}: feedback ${key}`).toBe(true);
            }
            const body = root.textContent ?? "";
            after.stepStatus.forEach((status, k) => {
              const solution = tt(`fx.s${k + 1}.solution`);
              const count = body.split(solution).length - 1;
              expect(count, `${label}: solution s${k + 1}`).toBe(status === "revealed" ? 1 : 0);
              if (status === "revealed") revealedChecks++;
            });
          }
        }
      }
    }
    expect(sequences).toBe(196);
    expect(switches).toBeGreaterThan(0);
    expect(revealedChecks).toBeGreaterThan(0);
  }, 120000);
});
