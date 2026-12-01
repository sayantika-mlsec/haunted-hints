import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// The Physics values (physics.css, the misconception box): 1px border in --hh-color-wrong-box-border,
// background --hh-color-wrong-box, padding 1rem 1.125rem, gap 0.375rem, heading in --hh-color-wrong-box-text at
// weight 600, explanation 0.9375rem. The radius is --hh-radius-box (0.875rem). CSS text checks only.
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(css);
const BOX = ".trade-learn-section .hh-feedback__misconception";

function decls(selector: string): Map<string, string> {
  const found = blocks.filter((b) => b.selector === selector && b.media === null);
  expect(found).toHaveLength(1);
  return new Map(declarationsOf(found[0].body));
}

describe("Trade Learn common-mistake box", () => {
  it("has the Physics box values", () => {
    const d = decls(BOX);
    expect(d.get("border")).toBe("var(--hh-border-thin) solid var(--hh-color-wrong-box-border)");
    expect(d.get("background")).toBe("var(--hh-color-wrong-box)");
    expect(d.get("border-radius")).toBe("var(--hh-radius-box)");
    expect(d.get("padding")).toBe("1rem 1.125rem");
    expect(d.get("gap")).toBe("0.375rem");
    expect(d.get("overflow-wrap")).toBe("anywhere");
  });

  it("has no border, background or padding while empty", () => {
    const d = decls(BOX + ":empty");
    expect(d.get("padding")).toBe("0");
    expect(d.get("border")).toBe("0");
    expect(d.get("background")).toBe("transparent");
  });

  it("sets the heading and the explanation", () => {
    const heading = decls(BOX + " .hh-feedback__label,\n" + BOX + " .hh-feedback__name");
    expect(heading.get("color")).toBe("var(--hh-color-wrong-box-text)");
    expect(heading.get("font-weight")).toBe("600");
    expect(decls(BOX + " .hh-feedback__reason").get("font-size")).toBe("0.9375rem");
  });
});
