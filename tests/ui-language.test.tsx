// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { AppRoot, LanguageToggle } from "skeleton/react";
import { makeUiEngine } from "./fixtures/ui";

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
