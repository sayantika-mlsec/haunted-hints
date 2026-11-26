import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

describe("streak histogram style rules", () => {
  it("use no animation, transition or keyframes, so nothing moves under reduced motion", () => {
    const path = fileURLToPath(new URL("../../apps/trade-checker/ui/trade-checker.css", import.meta.url));
    const css = readFileSync(path, "utf8");
    const block = css.slice(css.indexOf("/* Streak histogram"), css.indexOf(".trade-sim-stones-more {"));
    expect(block).toContain(".trade-histogram-bar");
    expect(block).not.toMatch(/animation|transition|@keyframes/);
  });
});
