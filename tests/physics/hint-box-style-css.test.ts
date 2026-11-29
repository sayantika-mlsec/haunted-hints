import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Task 9.41: the current hint box matches the reference image. jsdom has no layout, so the CSS text is read.
// Contrast, hand-worked: text #f5f0e8 on #1a1423 is far above 4.5 to 1, and the faint teal rgba(126, 224, 181, 0.07)
// lifts the background by 7% of the gap to teal, so it stays dark. Heading teal #7ee0b5 on it is also far above 4.5 to 1.
// Task 10.30 (Requirement 107): the border is 1px dashed rgba(126, 224, 181, 0.4) on the token --hh-hint-border.

const blocks = cssBlocks(readTextFile("../../apps/physics/src/physics.css", import.meta.url));

function declarations(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks.filter((x) => x.selector === selector && x.media === null)) {
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

describe("Physics current hint box style", () => {
  test("dashed teal border and faint teal background", () => {
    const d = declarations(".hh-physics-practise .hh-feedback__hint");
    expect(d.get("border")).toBe("var(--hh-border-thin) dashed var(--hh-hint-border)");
    expect(d.get("background")).toBe("var(--hh-physics-hint-background)");
    const root = declarations(".hh-root");
    expect(root.get("--hh-physics-hint-background")).toBe("rgba(126, 224, 181, 0.07)");
  });

  test("small uppercase teal heading", () => {
    const d = declarations(".hh-physics-practise .hh-feedback__hint .hh-feedback__heading");
    expect(d.get("text-transform")).toBe("uppercase");
    expect(d.get("color")).toBe("var(--hh-color-correct)");
    expect(d.get("font-size")).toBe("0.75rem");
  });

  test("hint text is upright", () => {
    const d = declarations(".hh-physics-practise .hh-feedback__hint .hh-feedback__text");
    expect(d.get("font-style")).toBe("normal");
  });

  test("the misconception and message boxes stay solid", () => {
    for (const s of [".hh-physics-practise .hh-feedback__misconception", ".hh-physics-practise .hh-feedback__message"]) {
      expect(declarations(s).get("border") ?? "").not.toContain("dashed");
    }
  });
});
