// @vitest-environment jsdom
import { afterEach, describe, expect, test } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { PractisePanel } from "skeleton/react";
import type { Catalogues } from "skeleton";
import { decimalsFor, makeUiEngine, toPractise } from "./fixtures/ui";

// Step s1: answer 7777.25 kg, tolerance 0.5. "8777.25" kg is wrong.
afterEach(cleanup);

function entryText(entry: unknown): string {
  if (typeof entry === "string") return entry;
  return (entry as { text: string }).text;
}

function text(catalogues: Catalogues, key: string, lang: "en" | "bn" = "en"): string {
  return entryText(catalogues[lang][key]);
}

function setup(budget: number) {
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
  const wrong = () =>
    act(() => {
      made.engine.submit("8777.25", "kg");
    });
  const correct = () =>
    act(() => {
      made.engine.submit("7777.25", "kg");
    });
  const advance = () =>
    act(() => {
      void made.engine.advance();
    });
  const lang = (l: "en" | "bn") =>
    act(() => {
      made.engine.setLanguage(l);
    });
  const hintText = (n: number, l: "en" | "bn" = "en") => text(made.catalogues, `fx.s1.hint${n}`, l);
  const earlier = () => document.querySelector(".hh-feedback__earlier");
  const earlierItems = () => Array.from(document.querySelectorAll("p.hh-feedback__earlier-hint"));
  const anyHint = (l: "en" | "bn" = "en") =>
    [1, 2, 3].some((n) => screen.queryByText(hintText(n, l)) !== null);
  return { ...made, wrong, correct, advance, lang, hintText, earlier, earlierItems, anyHint };
}

function inOrder(nodes: HTMLElement[]) {
  for (let k = 1; k < nodes.length; k++) {
    expect(nodes[k - 1]!.compareDocumentPosition(nodes[k]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  }
}

describe("hint stack", () => {
  test("(a) at hint 2, hints 1 and 2 are both shown, in order", () => {
    const f = setup(5);
    f.wrong();
    f.wrong();
    inOrder([screen.getByText(f.hintText(1)), screen.getByText(f.hintText(2))]);
    expect(screen.queryByText(f.hintText(3))).toBeNull();
    expect(f.earlierItems()).toHaveLength(1);
    expect(document.querySelectorAll("p.hh-feedback__hint")).toHaveLength(1);
    expect(document.querySelectorAll(".hh-feedback__level")).toHaveLength(1);
  });

  test("(b) at hint 3, all three hints are shown, in order", () => {
    const f = setup(5);
    f.wrong();
    f.wrong();
    f.wrong();
    inOrder([1, 2, 3].map((n) => screen.getByText(f.hintText(n))));
    expect(f.earlierItems()).toHaveLength(2);
    expect(document.querySelectorAll("p.hh-feedback__hint")).toHaveLength(1);
  });

  test("(c) each earlier hint has its own ghost level", () => {
    const f = setup(5);
    f.wrong();
    f.wrong();
    f.wrong();
    const ghosts = f.earlierItems().map((p) => p.querySelector(".hh-ghost")?.className);
    expect(ghosts).toEqual(["hh-ghost hh-ghost--1", "hh-ghost hh-ghost--2"]);
    const current = document.querySelector("p.hh-feedback__hint .hh-ghost");
    expect(current?.className).toBe("hh-ghost hh-ghost--3");
  });

  test("(d) after a reveal, hints up to the level reached stay and none beyond", () => {
    // Budget 3: wrong -> hint 1, wrong -> hint 2, wrong -> budget out, step shown at level 2.
    const f = setup(3);
    f.wrong();
    f.wrong();
    f.wrong();
    expect(document.querySelector("p.hh-feedback__hint")).toBeNull();
    inOrder([screen.getByText(f.hintText(1)), screen.getByText(f.hintText(2))]);
    expect(screen.queryByText(f.hintText(3))).toBeNull();
    expect(f.earlierItems()).toHaveLength(2);
    expect(f.earlierItems().map((p) => p.querySelector(".hh-ghost")?.className)).toEqual([
      "hh-ghost hh-ghost--1",
      "hh-ghost hh-ghost--2",
    ]);
  });

  test("(d) a reveal after the full ladder keeps all three hints", () => {
    const f = setup(5);
    for (let i = 0; i < 4; i++) f.wrong();
    expect(document.querySelector("p.hh-feedback__hint")).toBeNull();
    inOrder([1, 2, 3].map((n) => screen.getByText(f.hintText(n))));
    expect(f.earlierItems()).toHaveLength(3);
  });

  test("(d) a reveal at level 0 shows no hint", () => {
    const f = setup(1);
    f.wrong();
    expect(f.earlier()).toBeNull();
    expect(f.anyHint()).toBe(false);
  });

  test("(e) no hint after a correct answer and after advance", () => {
    const f = setup(5);
    f.wrong();
    f.wrong();
    f.correct();
    expect(f.anyHint()).toBe(false);
    expect(f.earlier()).toBeNull();
    f.advance();
    expect(f.anyHint()).toBe(false);
    expect(f.earlier()).toBeNull();
  });

  test("(e) no hint after advance from a revealed step", () => {
    const f = setup(5);
    for (let i = 0; i < 4; i++) f.wrong();
    expect(f.earlierItems()).toHaveLength(3);
    f.advance();
    expect(f.anyHint()).toBe(false);
    expect(f.earlier()).toBeNull();
  });

  test("(f) the same in Bengali", () => {
    const f = setup(5);
    f.lang("bn");
    f.wrong();
    f.wrong();
    f.wrong();
    inOrder([1, 2, 3].map((n) => screen.getByText(f.hintText(n, "bn"))));
    expect(f.earlierItems()).toHaveLength(2);
    expect(f.earlierItems().map((p) => p.querySelector(".hh-ghost")?.className)).toEqual([
      "hh-ghost hh-ghost--1",
      "hh-ghost hh-ghost--2",
    ]);
    f.wrong();
    expect(document.querySelector("p.hh-feedback__hint")).toBeNull();
    expect(f.earlierItems()).toHaveLength(3);
    f.advance();
    expect(f.anyHint("bn")).toBe(false);
    expect(f.earlier()).toBeNull();
  });

  test("(f) no hint after a correct answer in Bengali", () => {
    const f = setup(5);
    f.lang("bn");
    f.wrong();
    f.wrong();
    f.correct();
    expect(f.anyHint("bn")).toBe(false);
    expect(f.earlier()).toBeNull();
  });
});
