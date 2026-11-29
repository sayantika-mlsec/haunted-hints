import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("apps/trade-checker/ui/trade-checker.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

describe("tombstone fits its text", () => {
  it("sets no min-height of 16rem on .trade-tombstone and keeps the Simulate stone size", () => {
    const rule = /(?:^|\})\s*\.trade-tombstone\s*\{([^}]*)\}/.exec(css);
    expect(rule).not.toBeNull();
    expect(rule?.[1]).not.toMatch(/min-height\s*:\s*16rem/);
    expect(rule?.[1]).not.toMatch(/4\.5rem/);
    const sim = /\.trade-sim-stones\s+\.trade-tombstone\s*\{([^}]*)\}/.exec(css);
    expect(sim?.[1]).toMatch(/width\s*:\s*1\.875rem/);
    expect(sim?.[1]).toMatch(/height\s*:\s*2\.375rem/);
  });
});
