import { describe, expect, test } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "./helpers/css";
// Results and Break-even emphasis, read from the CSS text of trade-checker.css (jsdom has no layout).
// Hand-worked: 1.25rem is 1.25 x 16 = 20px, larger than the 16px base. Colour is never alone, so each key row is bold too.
const css = readTextFile("../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const blocks = cssBlocks(css).filter((b) => b.media === null);
const norm = (s: string): string => s.replace(/\s+/g, " ").trim();
const decl = (selector: string, property: string): string | undefined =>
  blocks
    .filter((b) => norm(b.selector).split(",").map((s) => s.trim()).includes(selector))
    .flatMap((b) => declarationsOf(b.body))
    .find(([p]) => p === property)?.[1];
describe("Results and Break-even emphasis", () => {
  test("every key Results row is bold", () => {
    expect(decl(".trade-output-key dd", "font-weight")).toBe("bold");
    expect(decl(".trade-output-key dt", "font-weight")).toBe("bold");
  });
  test("profit row is green and loss row is red", () => {
    expect(decl(".trade-output-profit dd", "color")).toBe("var(--hh-color-correct)");
    expect(decl(".trade-output-loss dd", "color")).toBe("var(--trade-output-loss)");
    expect(css).toContain("--trade-output-loss: #ff4d4d;");
  });
  test("the R-multiple value is larger than the 1rem base", () => {
    expect(decl(".trade-output-r dd", "font-size")).toBe("1.25rem");
  });
  test("the break-even price is amber, bold and larger", () => {
    expect(decl(".trade-break-even-value", "color")).toBe("#ffc861");
    expect(decl(".trade-break-even-value", "font-weight")).toBe("bold");
    expect(decl(".trade-break-even-value", "font-size")).toBe("1.25rem");
  });
  test("other rows use the muted text colour", () => {
    expect(decl(".trade-output-secondary dd", "color")).toBe("var(--hh-color-muted-text)");
  });
});
