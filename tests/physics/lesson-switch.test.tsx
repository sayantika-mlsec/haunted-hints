// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { translate } from "skeleton";
import type { Language } from "skeleton";
import { KEYS } from "../../apps/physics/src/keys";
import { physicsSubtitle } from "../../apps/physics/src/header/physics-header";
import { PHYSICS_CONTENT } from "../../apps/physics/problems/content";
import { renderPhysicsApp } from "../helpers/physics-app";
afterEach(() => {
  cleanup();
  document.title = "";
});
const catalogues = PHYSICS_CONTENT.catalogues;
function text(key: string, language: Language): string {
  return translate(catalogues, key, language);
}
function subtitle(language: Language, slot: "l1" | "l2"): string {
  return physicsSubtitle((key) => text(key, language), slot);
}
function renderApp(startHash = ""): void {
  renderPhysicsApp({ content: PHYSICS_CONTENT, startHash, strict: false });
}
function switchButton(slot: "l1" | "l2", language: Language = "en"): HTMLElement {
  return screen.getByRole("button", { name: text(KEYS.header.lessonNumber[slot], language) });
}
function pressed(slot: "l1" | "l2", language: Language = "en"): string | null {
  return switchButton(slot, language).getAttribute("aria-pressed");
}
function shownSubtitle(): string {
  return document.querySelector(".hh-shell__subtitle")?.textContent ?? "";
}
function setLanguage(language: Language): void {
  const button = document.querySelector(`.hh-language button[lang="${language}"]`);
  if (button === null) throw new Error("no language button");
  fireEvent.click(button);
}
describe("Physics lesson switch", () => {
  it("renders one button per lesson in a labelled group, with the open lesson active", () => {
    renderApp();
    expect(screen.getByRole("group", { name: "Choose a lesson" })).toBeTruthy();
    expect(pressed("l1")).toBe("true");
    expect(pressed("l2")).toBe("false");
  });
  it("marks Lesson 2 active when the page opens with #lesson-2", () => {
    renderApp("#lesson-2");
    expect(pressed("l1")).toBe("false");
    expect(pressed("l2")).toBe("true");
    expect(document.body.textContent).toContain(subtitle("en", "l2"));
  });
  it("opens the other lesson on click: the subtitle changes and the active mark moves", () => {
    renderApp();
    expect(document.body.textContent).toContain(subtitle("en", "l1"));
    fireEvent.click(switchButton("l2"));
    expect(document.body.textContent).toContain(subtitle("en", "l2"));
    expect(document.body.textContent).not.toContain(text(KEYS.header.lessonTitle.l1, "en"));
    expect(pressed("l1")).toBe("false");
    expect(pressed("l2")).toBe("true");
  });
  it("keeps the language when switching lessons", () => {
    renderApp();
    setLanguage("bn");
    fireEvent.click(switchButton("l2", "bn"));
    expect(document.querySelector(".hh-root")?.getAttribute("lang")).toBe("bn");
    expect(document.body.textContent).toContain(subtitle("bn", "l2"));
    expect(pressed("l2", "bn")).toBe("true");
  });
  it("switches back to Lesson 1, and clicking the active lesson changes nothing", () => {
    renderApp();
    fireEvent.click(switchButton("l2"));
    fireEvent.click(switchButton("l2"));
    expect(pressed("l2")).toBe("true");
    expect(document.body.textContent).toContain(subtitle("en", "l2"));
    fireEvent.click(switchButton("l1"));
    expect(pressed("l1")).toBe("true");
    expect(pressed("l2")).toBe("false");
    expect(document.body.textContent).toContain(subtitle("en", "l1"));
    const before = document.body.innerHTML;
    fireEvent.click(switchButton("l1"));
    expect(document.body.innerHTML).toBe(before);
  });
  it("has the new label key in both languages", () => {
    expect(text(KEYS.header.lessonSwitchLabel, "en")).toBe("Choose a lesson");
    expect(text(KEYS.header.lessonSwitchLabel, "bn")).toBe("পাঠ বেছে নাও");
  });
});