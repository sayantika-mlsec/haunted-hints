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
    // Hand-worked (Requirement 90): one-line bar = 44px tab + 2*4px padding + 2*1px border = 54px (the CSS has a 1px
    // panel border; the tab's own 2px border is inside its 44px minimum height). Half of that is 27px.
    // The fixed radius 0.875rem = 14px is at most 27px, so it is never capped and does not depend on wrapping.
    // Wrapped to two lines the bar is 44*2 + 8 gap + 8 + 2 = 106px, and the radius stays 14px, so the first tab stays inside.
    const body = ruleBody(".trade-tabs");
    const radius = /border-radius:\s*([^;]+);/.exec(body);
    expect(radius).not.toBeNull();
    expect(radius?.[1]).toBe("0.875rem");
    expect(body).not.toMatch(/999|9999|50%/);
  });

  it("adds no order and no reverse direction to the bar", () => {
    const body = ruleBody(".trade-tabs");
    expect(body).not.toMatch(/\border\s*:|-reverse/);
  });
});
