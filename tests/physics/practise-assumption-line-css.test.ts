import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 171: on Practise the ideal-battery statement is one small muted line, and the "Assumptions" heading is
// visually hidden but stays in the document and in the accessibility tree. The CSS text is read.
//
// Hand-worked: 0.8125rem x 16px = 13px. The visually-hidden heading is 0.0625rem = 1px high with a -1px margin and a
// clip-path of inset(50%), which clips the heading to a zero-area box. The rule has no display, visibility, opacity or
// hidden attribute, so the heading is still in the accessibility tree. It has no width and no overflow declaration,
// because the Card box rule of header-card-fit-css.test.ts allows neither on a Card selector.
const css = readTextFile("../../apps/physics/src/physics.css", import.meta.url);
const blocks = cssBlocks(css);

const LINE = ".hh-physics-practise .hh-practise > h3:nth-of-type(1) + ul";
const HEADING = ".hh-physics-practise .hh-practise > h3:nth-of-type(1)";
const EXPLORE_NOTE = ".hh-physics-explore .hh-screen__text:nth-of-type(-n + 2)";

function declarations(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks.filter((x) => x.media === null && x.selector === selector)) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

describe("Practise ideal-battery line (Requirement 171)", () => {
  test("one small muted line: 0.8125rem, muted token, no bullet, no bar, no tint", () => {
    const line = declarations(LINE);
    expect(line.get("font-size")).toBe("0.8125rem");
    expect(line.get("color")).toBe("var(--hh-color-muted-text)");
    expect(line.get("list-style")).toBe("none");
    expect(line.get("padding")).toBe("0");
    expect(line.get("border")).toBe("0");
    expect(line.get("background")).toBe("none");
    expect(line.has("border-left")).toBe(false);
    expect(line.has("display")).toBe(false);
  });
  test("the heading is visually hidden by clipping, never by display, visibility or opacity", () => {
    const heading = declarations(HEADING);
    expect(heading.get("position")).toBe("absolute");
    expect(heading.get("height")).toBe("0.0625rem");
    expect(heading.get("margin")).toBe("-0.0625rem");
    expect(heading.get("clip-path")).toBe("inset(50%)");
    expect(heading.get("white-space")).toBe("nowrap");
    for (const p of ["display", "visibility", "opacity", "width", "overflow", "overflow-x", "overflow-y"]) {
      expect(heading.has(p), p).toBe(false);
    }
  });
  test("the rules sit under .hh-physics-practise, and the explore-step note keeps its bar and tint", () => {
    expect(LINE.startsWith(".hh-physics-practise ")).toBe(true);
    expect(HEADING.startsWith(".hh-physics-practise ")).toBe(true);
    const note = declarations(EXPLORE_NOTE);
    expect(note.get("font-size")).toBe("0.875rem");
    expect(note.get("background")).toBe("var(--hh-physics-note-background)");
    expect(note.get("border-left")).toMatch(/var\(--hh-physics-note-accent\)$/);
  });
  test("the folded block and the Assumptions button are unchanged", () => {
    expect(declarations(".hh-physics-practise .hh-practise__fold").get("list-style")).toBe("none");
    expect(declarations(".hh-physics-practise .hh-practise__fold > ul").get("margin")).toBe("0");
    expect(declarations(".hh-physics-assumptions-button").get("font-size")).toBe("0.8125rem");
    expect(blocks.some((b) => b.selector.includes("hh-practise__fold") && declarationsOf(b.body).some(([p]) => p === "display"))).toBe(false);
  });
});
