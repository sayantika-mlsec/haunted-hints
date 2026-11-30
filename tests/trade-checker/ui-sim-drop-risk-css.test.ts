import { describe, expect, it } from "vitest";
import { cssBlocks, declarationsOf, readTextFile } from "../helpers/css";

// Task 13.2: the CSS of the two drop tiles and the Risk per trade row, read from the CSS text because jsdom has no layout.
// Hand-worked at 400px: the Card is about 320px wide and the Stage panel about 300px. The Risk row holds a label of about 100px
// and a value of about 260px, which is more than 300px together, so the row must wrap. flex-wrap: wrap puts the value on its
// own line. The percent figure holds no space, so a line break can fall only before or after it, never inside it.
const css = readTextFile("../../apps/trade-checker/ui/trade-checker.css", import.meta.url);
const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
const blocks = cssBlocks(css).filter((b) => b.media === null);

function declared(selector: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of blocks) {
    if (!b.selector.split(",").map((s) => s.trim()).includes(selector)) continue;
    for (const [p, v] of declarationsOf(b.body)) out.set(p, v);
  }
  return out;
}

describe("drop tile CSS (Requirement 151.3, 151.7)", () => {
  it("gives the Bad-luck drop figure the wrong text token and the typical drop the default colour", () => {
    expect(declared(".trade-sim-tile-drop-bad .trade-sim-tile-value").get("color")).toBe("var(--hh-color-wrong-text)");
    expect(declared(".trade-sim-tile-drop-typical .trade-sim-tile-value").has("color")).toBe(false);
  });

  it("keeps the shared tile rules: one-line figures, wrapping notes, normal-case labels", () => {
    expect(declared(".trade-sim-tile-value").get("white-space")).toBe("nowrap");
    expect(declared(".trade-sim-tile-note").has("white-space")).toBe(false);
    expect([undefined, "none"]).toContain(declared(".trade-sim-tile-title").get("text-transform"));
  });

  it("no longer holds a rule for the two removed tiles", () => {
    expect(stripped).not.toContain(".trade-sim-tile-loss");
    expect(stripped).not.toContain(".trade-sim-tile-percent");
  });
});

describe("Risk per trade row CSS (Requirement 152.5, 152.6)", () => {
  it("has its own rule that wraps and may shrink", () => {
    const risk = declared(".trade-sim-risk-fact");
    expect(risk.get("display")).toBe("flex");
    expect(risk.get("flex-wrap")).toBe("wrap");
    expect(risk.get("min-width")).toBe("0");
  });

  it("lets the value sentence wrap and does not force it onto one line", () => {
    const value = declared(".trade-sim-risk-value");
    expect(value.get("min-width")).toBe("0");
    expect(value.has("white-space")).toBe(false);
  });

  it("leaves the Win size, Loss size and fact value rules as they were", () => {
    const lists = blocks.map((b) => b.selector.split(",").map((s) => s.trim()));
    expect(lists.some((list) => list.length === 2 && list[0] === ".trade-sim-win-size" && list[1] === ".trade-sim-loss-size")).toBe(true);
    expect(declared(".trade-sim-win-size").get("color")).toBe("var(--hh-color-correct)");
    expect(declared(".trade-sim-loss-size").get("color")).toBe("var(--hh-color-wrong-text)");
    expect(declared(".trade-sim-fact-value").get("font-weight")).toBe("bold");
    expect(declared(".trade-sim-fact-value").get("white-space")).toBe("nowrap");
  });

  it("adds no order, no reverse direction and no motion", () => {
    expect(stripped).not.toMatch(/(^|[\s;{])order\s*:/);
    expect(stripped).not.toMatch(/-reverse/);
    const risk = [declared(".trade-sim-risk-fact"), declared(".trade-sim-risk-value")];
    for (const rule of risk) {
      for (const property of rule.keys()) expect(property).not.toMatch(/animation|transition/);
    }
  });
});
