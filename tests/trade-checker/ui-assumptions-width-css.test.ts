import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const path = fileURLToPath(new URL("../../apps/trade-checker/ui/trade-checker.css", import.meta.url));
const css = readFileSync(path, "utf8");

function rule(selector: string): string {
  const start = css.indexOf(`\n${selector} {`);
  expect(start).toBeGreaterThanOrEqual(0);
  return css.slice(start, css.indexOf("}", start));
}

describe("Assumptions button and Your trade fieldset width", () => {
  // Working: the button has width 100% plus padding 2 x 1rem (16px) and border 2 x 2px.
  // Content-box would make it 100% + 36px wide, 36px wider than the fieldset (auto width).
  // With border-box on both, each outer width is the column width.
  it("both use border-box, so the outer widths match", () => {
    expect(rule(".trade-details-button")).toMatch(/box-sizing:\s*border-box/);
    expect(rule(".trade-form")).toMatch(/box-sizing:\s*border-box/);
  });

  it("the button fills the column and never exceeds it", () => {
    const button = rule(".trade-details-button");
    expect(button).toMatch(/width:\s*100%/);
    expect(button).toMatch(/max-width:\s*100%/);
  });

  it("the fieldset can shrink to the column", () => {
    expect(rule(".trade-form")).toMatch(/min-inline-size:\s*0/);
  });
});
