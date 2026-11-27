import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const path = fileURLToPath(new URL("../../apps/trade-checker/ui/trade-checker.css", import.meta.url));
const css = readFileSync(path, "utf8");

function ruleBody(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  return css.slice(start, css.indexOf("}", start));
}

describe("narrow-screen tab bar corner (Requirement 79)", () => {
  it("uses a fixed rem radius that does not depend on the bar height", () => {
    // Hand-worked: one-line bar = 44px tab + 2*4px padding + 2*2px border = 56px = 3.5rem.
    // The old radius 0.375rem * 8 = 3rem (48px) is capped to half the height, 28px = 1.75rem.
    // Wrapped to two lines the bar is 44*2 + 8 gap + 8 + 4 = 108px, so the full 48px applied.
    // A fixed 1.75rem is 28px on one line and on two lines, so the first tab stays inside.
    const body = ruleBody(".trade-tabs");
    const radius = /border-radius:\s*([^;]+);/.exec(body);
    expect(radius).not.toBeNull();
    expect(radius?.[1]).toBe("1.75rem");
    expect(body).not.toMatch(/999|9999|50%/);
  });

  it("adds no order and no reverse direction to the bar", () => {
    const body = ruleBody(".trade-tabs");
    expect(body).not.toMatch(/\border\s*:|-reverse/);
  });
});

describe("narrow-screen Trade footer alignment (Requirement 79)", () => {
  it("resets the auto start margin only inside a max-width 40rem media query", () => {
    // Hand-worked: below 40rem the three footer paragraphs wrap, one per row.
    // `margin-inline-start: auto` on the last one pushes it to the right edge of its own row.
    // Setting it to 0 in the narrow block puts it at the left edge, like the other lines.
    const media = css.indexOf("@media (max-width: 40rem) {");
    expect(media).toBeGreaterThanOrEqual(0);
    const block = css.slice(media, css.indexOf("\n}\n", media));
    expect(block).toContain(".trade-footer-line p:last-child");
    expect(block).toContain(".trade-sim-footer-line p:last-child");
    expect(block).toMatch(/margin-inline-start:\s*0;/);
    // The wide rule is outside every media query and still auto.
    const wide = css.slice(0, media);
    expect(wide).toMatch(/\.trade-footer-line p:last-child,\s*\.trade-sim-footer-line p:last-child \{\s*margin-inline-start: auto;/);
    expect(css.slice(media + block.length)).not.toMatch(/\.trade-footer-line p:last-child[^{]*\{[^}]*margin-inline-start:\s*0/);
  });
});
