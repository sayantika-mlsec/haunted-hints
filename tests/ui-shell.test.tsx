// @vitest-environment jsdom
import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Shell } from "skeleton/react";

afterEach(cleanup);

function renderShell(house?: boolean) {
  return render(
    <Shell
      title="T"
      nav={<span>N</span>}
      toggles={<button type="button">G</button>}
      stage={<p>S</p>}
      card={<p>C</p>}
      stageLabel="Stage label"
      cardLabel="Card label"
      navLabel="Nav label"
      house={house}
    />,
  );
}

describe("Shell", () => {
  test("renders the header slots in order: title, nav, toggles", () => {
    const { container } = renderShell();
    const header = container.querySelector("header");
    const kids = Array.from(header?.children ?? []).map((el) => el.tagName);
    expect(kids).toEqual(["H1", "NAV", "DIV"]);
    expect(header?.lastElementChild?.textContent).toBe("G");
  });

  test("Stage comes before Card in document order", () => {
    renderShell();
    const stage = screen.getByRole("region", { name: "Stage label" });
    const card = screen.getByRole("region", { name: "Card label" });
    // DOCUMENT_POSITION_FOLLOWING (4) means the card follows the stage.
    expect(stage.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(4);
  });

  test("the nav and both regions are labelled", () => {
    renderShell();
    expect(screen.getByRole("navigation", { name: "Nav label" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Stage label" }).textContent).toBe("S");
    expect(screen.getByRole("region", { name: "Card label" }).textContent).toBe("C");
  });

  test("there is exactly one h1 and it keeps the pumpkin class", () => {
    renderShell();
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]?.className).toContain("hh-pumpkin");
  });

  test("the scene strip is hidden from assistive technology and the house is optional", () => {
    const { container, rerender } = renderShell();
    const scene = container.querySelector(".hh-scene");
    expect(scene?.getAttribute("aria-hidden")).toBe("true");
    expect(scene?.className).not.toContain("hh-scene--house");
    rerender(
      <Shell title="T" stage="S" card="C" stageLabel="a" cardLabel="b" house />,
    );
    expect(container.querySelector(".hh-scene")?.className).toContain("hh-scene--house");
  });

  test("the optional slots are left out when not given", () => {
    const { container } = render(<Shell title="T" stage="S" card="C" stageLabel="a" cardLabel="b" />);
    expect(container.querySelector("nav")).toBeNull();
    expect(container.querySelector(".hh-shell__toggles")).toBeNull();
  });

});
