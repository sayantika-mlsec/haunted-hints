import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Requirement 122 / task 10.54: the Trade Learn tab hint lantern is larger. CSS text checks only, jsdom has no layout.
// Hand-worked at a 400px page: the Card is about 320px wide. The lantern is 3.5rem x 16 = 56px wide (4.75rem x 16 = 76px tall)
// and has an 8px margin, so the text has 320 - 56 - 8 = 256px beside it.
const text = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const theme = readTextFile("../../skeleton/theme.css", import.meta.url);
const physics = readTextFile("../../apps/physics/src/physics.css", import.meta.url);
const blocks = cssBlocks(text);

const GHOST = ".trade-learn-section .hh-feedback__hint .hh-ghost";
const HINT = ".trade-learn-section .hh-feedback__hint";

function decls(selector: string): Map<string, string> {
  const found = blocks.filter((b) => b.selector === selector && b.media === null);
  expect(found).toHaveLength(1);
  return new Map(declarationsOf(found[0].body));
}

describe("Trade Learn hint lantern size (Requirement 122)", () => {
  it("sizes the lantern 3.5rem x 4.75rem and floats it to the inline start", () => {
    const d = decls(GHOST);
    expect(d.get("width")).toBe("3.5rem");
    expect(d.get("height")).toBe("4.75rem");
    expect(d.get("float")).toBe("inline-start");
    expect(3.5 * 16).toBe(56);
    expect(4.75 * 16).toBe(76);
    expect(320 - 56 - 8).toBe(256);
  });

  it("makes the hint box contain the float and break long words", () => {
    const d = decls(HINT);
    expect(d.get("display")).toBe("flow-root");
    expect(d.get("overflow-wrap")).toBe("anywhere");
  });

  it("places both rules between the .hh-form rule and the Streak histogram comment", () => {
    const form = text.indexOf(".trade-learn-section .hh-form {");
    const ghost = text.indexOf(GHOST + " {");
    const hint = text.indexOf(HINT + " {");
    const histogram = text.indexOf("/* Streak histogram");
    expect(form).toBeGreaterThanOrEqual(0);
    expect(ghost).toBeGreaterThan(form);
    expect(hint).toBeGreaterThan(form);
    expect(histogram).toBeGreaterThan(ghost);
    expect(histogram).toBeGreaterThan(hint);
  });

  it("matches no selector for the earlier hints", () => {
    expect(blocks.some((b) => b.selector.includes("hh-feedback__earlier-hint"))).toBe(false);
  });

  it("leaves the shared lantern at 1.25rem in theme.css", () => {
    const base = cssBlocks(theme).find((b) => b.selector === ".hh-ghost" && b.media === null);
    expect(base).toBeDefined();
    const d = new Map(declarationsOf(base!.body));
    expect(d.get("width")).toBe("1.25rem");
  });

  it("does not put the Trade Learn rules in the Physics stylesheet", () => {
    expect(physics).not.toContain("trade-learn-section");
  });
});
