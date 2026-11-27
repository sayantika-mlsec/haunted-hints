// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "@testing-library/react";
import { PHYSICS_CONTENT } from "../../apps/physics/problems/content";
import { renderPhysicsApp } from "../helpers/physics-app";

afterEach(() => {
  cleanup();
  document.title = "";
});

describe("Physics app header", () => {
  it("renders exactly one element with the app name, as the h1, with the lesson line under it", () => {
    renderPhysicsApp({ content: PHYSICS_CONTENT, startHash: "", strict: false });
    const named = Array.from(document.querySelectorAll("body *")).filter(
      (el) => el.children.length === 0 && (el.textContent ?? "").includes("Haunted Hints"),
    );
    expect(named.length).toBe(1);
    expect(named[0]?.tagName).toBe("H1");
    expect(document.querySelector(".hh-shell__subtitle")?.textContent).toMatch(/Lesson 1/);
    expect(document.querySelectorAll(".hh-physics-steps__item").length).toBe(4);
  });
});
