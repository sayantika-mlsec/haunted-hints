// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const tsx = readTextFile("../../apps/trade-checker/ui/warnings-panel.tsx", import.meta.url);
const blocks = cssBlocks(css);

const MARK = ".trade-tombstones > .trade-tombstone:first-child > .trade-tombstone-mark";

function decls(selector: string): Map<string, string> {
  const block = blocks.find((b) => b.selector === selector);
  expect(block, selector).toBeDefined();
  return new Map(declarationsOf(block!.body));
}

function svgOf(): string {
  const value = decls(MARK).get("background-image") ?? "";
  const m = /^url\("data:image\/svg\+xml,(.*)"\)$/.exec(value);
  expect(m, "background-image is a data image").not.toBeNull();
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
    expect(svg).toContain("#4a4060");
    expect(svg).toContain("#6b5f85");
    expect(svg).toContain("#2e6b3a");
  });

  it("the image holds no text element and no letters as visible text", () => {
    const svg = svgOf();
    expect(svg).not.toMatch(/<text/i);
    expect(svg).not.toMatch(/<tspan/i);
    const visible = svg.replace(/<[^>]*>/g, "");
    expect(visible).toBe("");
    expect(decls(MARK).get("font-size")).toBe("0");
  });

  it("the dagger is removed for the first item's mark only", () => {
    expect(decls(MARK + "::before").get("content")).toBe("none");
    expect(decls(".trade-tombstone-mark::before").get("content")).toBe('"\\2020"');
    const none = blocks.filter((b) => new Map(declarationsOf(b.body)).get("content") === "none");
    expect(none.map((b) => b.selector)).toEqual([MARK + "::before"]);

    document.body.innerHTML =
      '<ul class="trade-tombstones">' +
      '<li class="trade-tombstone"><span class="trade-tombstone-mark" aria-hidden="true"></span></li>' +
      '<li class="trade-tombstone"><span class="trade-tombstone-mark" aria-hidden="true"></span></li>' +
      "</ul>";
    const marks = Array.from(document.querySelectorAll(".trade-tombstone-mark"));
    expect(marks.map((m) => m.matches(MARK))).toEqual([true, false]);
  });

  it("the mark span is still aria-hidden and the markup has no text element", () => {
    expect(tsx).toContain('<span className="trade-tombstone-mark" aria-hidden="true" />');
  });
});
