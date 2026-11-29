// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const tsx = readTextFile("../../apps/trade-checker/ui/warnings-panel.tsx", import.meta.url);
const blocks = cssBlocks(css);

// Group 11 (task 11.6): the card is its own element, and its mark shows the task 11.5 stone sprite.
const MARK = ".trade-verdict-card > .trade-tombstone-mark";

function decls(selector: string): Map<string, string> {
  const block = blocks.find((b) => b.selector === selector);
  expect(block, selector).toBeDefined();
  return new Map(declarationsOf(block!.body));
}

// The mark rule names the custom property, and the property holds the data image.
function svgOf(): string {
  const value = decls(MARK).get("background-image") ?? "";
  expect(value).toBe("var(--trade-stone-sprite-card)");
  const m = /--trade-stone-sprite-card:\s*url\("data:image\/svg\+xml,([^"]*)"\)/.exec(css);
  expect(m, "the custom property is a data image").not.toBeNull();
  return decodeURIComponent(m![1]);
}

// Requirement 110.2. Size hand-worked at 16px per rem: 4rem = 4 x 16 = 64 units, 4.75rem = 4.75 x 16 = 76 units.
describe("Trade verdict drawing (Requirement 110.2, 46.7, 4.8)", () => {
  it("the first mark is a 4rem by 4.75rem box, which is 64 by 76 units", () => {
    const d = decls(MARK);
    expect(d.get("width")).toBe("4rem");
    expect(d.get("height")).toBe("4.75rem");
    expect(4 * 16).toBe(64);
    expect(4.75 * 16).toBe(76);
    expect(d.get("position")).toBe("static");
    expect(svgOf()).toContain('viewBox=\'0 0 64 76\'');
  });

  it("the image has the stone, edge and ground colours", () => {
    const svg = svgOf();
    // Before: #4a4060, #6b5f85 and #2e6b3a (a purple stone with a green ground strip).
    // Now: the old grey stone gradient, its dark edge, the moss and the dark soil (Requirement 140.1).
    expect(svg).toContain("#6e7176");
    expect(svg).toContain("#43464b");
    expect(svg).toContain("#2a2c30");
    expect(svg).toContain("#3f6b3a");
    expect(svg).toContain("#1a1612");
  });

  it("the image holds no text element (the RIP letters are paths)", () => {
    const svg = svgOf();
    expect(svg).not.toMatch(/<text/i);
    expect(svg).not.toMatch(/<tspan/i);
    const visible = svg.replace(/<[^>]*>/g, "");
    expect(visible).toBe("");
    expect(decls(MARK).get("font-size")).toBe("0");
  });

  it("the dagger is removed for the card's mark only", () => {
    expect(decls(MARK + "::before").get("content")).toBe("none");
    // Before: '"\\2020"' (the dagger). After: '""' (the crack layer; Requirement 140.5 removes the dagger, task 11.11).
    expect(decls(".trade-tombstone-mark::before").get("content")).toBe('""');
    const none = blocks.filter((b) => new Map(declarationsOf(b.body)).get("content") === "none");
    expect(none.map((b) => b.selector)).toEqual([MARK + "::before"]);

    document.body.innerHTML =
      '<div class="trade-verdict-card trade-tombstone"><span class="trade-tombstone-mark" aria-hidden="true"></span></div>' +
      '<ul class="trade-tombstones">' +
      '<li class="trade-tombstone"><span class="trade-tombstone-mark" aria-hidden="true"></span></li>' +
      "</ul>";
    const marks = Array.from(document.querySelectorAll(".trade-tombstone-mark"));
    expect(marks.map((m) => m.matches(MARK))).toEqual([true, false]);
  });

  it("the mark span is still aria-hidden and the markup has no text element", () => {
    expect(tsx).toContain('<span className="trade-tombstone-mark" aria-hidden="true" />');
  });
});
